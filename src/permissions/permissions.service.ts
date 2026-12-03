import {
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NocoDBService } from '../nocodb/nocodb.service';
import { andFilters, filterEq, filterIn } from '../nocodb/nocodb-filter.util';
import { CrudAction } from './enums/crud-action.enum';
import { UserPermissions } from './interfaces/permission.interface';
import { extractNumericId, parseCheckbox } from '../common/utils/nocodb-utils';
import { SYSTEM_TABLE_NAMES } from '../common/system-table-names';

/**
 * Default in-memory permission cache TTL (60 seconds). Changes made through
 * the API clear the cache of this instance at once; changes made directly in
 * NocoDB or through another instance take effect after at most this TTL.
 */
export const DEFAULT_PERMISSIONS_CACHE_TTL_SECONDS = 60;
export const PERMISSIONS_CACHE_MAX_ENTRIES = 1000;

@Injectable()
export class PermissionsService {
  private readonly logger = new Logger(PermissionsService.name);
  /**
   * Cached permissions with their expiry time. Expiry is checked on read
   * instead of with timers, which would keep the process alive on shutdown.
   */
  private permissionsCache = new Map<
    number,
    { value: UserPermissions; expiresAt: number }
  >();
  private readonly CACHE_TTL: number;

  constructor(
    private nocoDBService: NocoDBService,
    @Optional() configService?: ConfigService,
  ) {
    this.CACHE_TTL = resolveCacheTtlMs(
      configService?.get<string | number>('PERMISSIONS_CACHE_TTL_SECONDS'),
    );
  }

  async canAnonymousRead(tableName: string): Promise<boolean> {
    const tables = await this.nocoDBService.listTables();
    const rolesTable = await this.nocoDBService.getTableByName(
      SYSTEM_TABLE_NAMES.ROLES,
      tables,
    );
    const permissionsTable = await this.nocoDBService.getTableByName(
      SYSTEM_TABLE_NAMES.TABLE_PERMISSIONS,
      tables,
    );
    if (!rolesTable || !permissionsTable) return false;
    const roles = await this.nocoDBService.list(rolesTable.id, {
      where: filterEq('role_name', 'anonymous'),
      limit: 2,
      page: 1,
    });
    if (roles.list.length === 0) return false;
    if (roles.list.length !== 1) throw new Error('Ambiguous anonymous role');
    const roleId = extractNumericId(roles.list[0]);
    const permissions = await this.nocoDBService.list(permissionsTable.id, {
      where: andFilters(
        filterEq('role_id', roleId),
        filterEq('table_name', tableName),
      ),
      limit: 2,
      page: 1,
    });
    if (permissions.list.length > 1)
      throw new Error('Ambiguous anonymous permissions');
    return parseCheckbox(permissions.list[0]?.can_read) === true;
  }

  /**
   * Load all permissions for a user
   */
  async getUserPermissions(userId: number): Promise<UserPermissions> {
    const cached =
      this.CACHE_TTL > 0 ? this.permissionsCache.get(userId) : undefined;
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    try {
      const usersTable = await this.nocoDBService.getTableByName(
        SYSTEM_TABLE_NAMES.USERS,
      );
      if (!usersTable) {
        this.logger.warn('Users table not found');
        return this.createEmptyPermissions(userId, 'unknown');
      }

      const user = await this.nocoDBService.read(usersTable.id, userId);
      const username = (user?.username as string | undefined) ?? 'unknown';

      const userRolesTable = await this.nocoDBService.getTableByName(
        SYSTEM_TABLE_NAMES.USER_ROLES,
      );
      if (!userRolesTable) {
        this.logger.warn('User_roles table not found');
        return this.createEmptyPermissions(userId, username);
      }

      const userRoles = await this.nocoDBService.listAll(userRolesTable.id, {
        where: filterEq('user_id', userId),
        fields: ['role_id'],
      });

      const roleIds = [
        ...new Set(
          userRoles
            .map((ur) => Number(ur.role_id))
            .filter((id) => Number.isInteger(id) && id > 0),
        ),
      ];

      if (roleIds.length === 0) {
        this.logger.warn(`User ${userId} has no assigned roles`);
        return this.createEmptyPermissions(userId, username);
      }

      const rolesTable = await this.nocoDBService.getTableByName(
        SYSTEM_TABLE_NAMES.ROLES,
      );
      if (!rolesTable) {
        this.logger.warn('Roles table not found');
        return this.createEmptyPermissions(userId, username);
      }

      const roles = await this.nocoDBService.listAll(rolesTable.id, {
        where: filterIn('id', roleIds),
      });

      const roleNames = roles.map(
        (r) => (r.role_name as string | undefined) ?? '',
      );

      // Assignments of deleted roles remain in user_roles (and their rows in
      // table_permissions); only roles that still exist may grant access.
      const existingRoleIds = new Set(roles.map((r) => Number(r.id)));
      const activeRoleIds = roleIds.filter((id) => existingRoleIds.has(id));

      if (activeRoleIds.length === 0) {
        this.logger.warn(`User ${userId} has no existing roles`);
        return this.createEmptyPermissions(userId, username);
      }

      const permissionsTable = await this.nocoDBService.getTableByName(
        SYSTEM_TABLE_NAMES.TABLE_PERMISSIONS,
      );
      if (!permissionsTable) {
        this.logger.warn('Table_permissions table not found');
        return this.createEmptyPermissions(userId, username);
      }

      const permissionRecords = await this.nocoDBService.listAll(
        permissionsTable.id,
        { where: filterIn('role_id', activeRoleIds) },
      );

      const permissionsMap = new Map<string, Set<CrudAction>>();

      for (const perm of permissionRecords) {
        const tableName = perm.table_name as string | undefined;
        if (!tableName || !existingRoleIds.has(Number(perm.role_id))) continue;

        if (!permissionsMap.has(tableName)) {
          permissionsMap.set(tableName, new Set());
        }

        const actions = permissionsMap.get(tableName)!;

        if (parseCheckbox(perm.can_create) === true)
          actions.add(CrudAction.CREATE);
        if (parseCheckbox(perm.can_read) === true) actions.add(CrudAction.READ);
        if (parseCheckbox(perm.can_update) === true)
          actions.add(CrudAction.UPDATE);
        if (parseCheckbox(perm.can_delete) === true)
          actions.add(CrudAction.DELETE);
      }

      const userPermissions: UserPermissions = {
        userId,
        username,
        roles: roleNames.filter(Boolean),
        permissions: permissionsMap,
      };

      this.cachePermissions(userId, userPermissions);

      return userPermissions;
    } catch (error) {
      this.logger.error(`Error loading permissions for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Stores permissions, first dropping expired entries and, if the cache is
   * full, the oldest ones (a Map iterates in insertion order). Re-inserting
   * moves a user to the end.
   */
  private cachePermissions(userId: number, value: UserPermissions): void {
    if (this.CACHE_TTL <= 0) {
      return;
    }
    const now = Date.now();
    for (const [id, entry] of this.permissionsCache) {
      if (entry.expiresAt <= now) this.permissionsCache.delete(id);
    }
    this.permissionsCache.delete(userId);
    while (this.permissionsCache.size >= PERMISSIONS_CACHE_MAX_ENTRIES) {
      const oldest = this.permissionsCache.keys().next().value as number;
      this.permissionsCache.delete(oldest);
    }
    this.permissionsCache.set(userId, {
      value,
      expiresAt: now + this.CACHE_TTL,
    });
  }

  /**
   * Check if a user can perform a specific action on a table
   */
  async canUserPerformAction(
    userId: number,
    tableName: string,
    action: CrudAction,
  ): Promise<boolean> {
    const userPermissions = await this.getUserPermissions(userId);

    const tablePermissions = userPermissions.permissions.get(tableName);

    if (!tablePermissions) {
      return false;
    }

    return tablePermissions.has(action);
  }

  /**
   * Set permissions for a role on a table (upsert) and return the stored
   * record. Clears the permission cache because grants may have changed.
   */
  async setTablePermissions(
    roleId: number,
    tableName: string,
    permissions: Partial<Record<CrudAction, boolean>>,
  ): Promise<unknown> {
    try {
      const permissionsTable = await this.nocoDBService.getTableByName(
        SYSTEM_TABLE_NAMES.TABLE_PERMISSIONS,
      );

      if (!permissionsTable) {
        throw new NotFoundException('Table_permissions table not found');
      }

      const existing = await this.nocoDBService.findOne(
        permissionsTable.id,
        andFilters(
          filterEq('role_id', roleId),
          filterEq('table_name', tableName),
        ),
      );

      const permissionData = {
        role_id: roleId,
        table_name: tableName,
        can_create: permissions[CrudAction.CREATE] ?? false,
        can_read: permissions[CrudAction.READ] ?? false,
        can_update: permissions[CrudAction.UPDATE] ?? false,
        can_delete: permissions[CrudAction.DELETE] ?? false,
      };

      const result = existing
        ? await this.nocoDBService.update(
            permissionsTable.id,
            extractNumericId(existing),
            permissionData,
          )
        : await this.nocoDBService.create(permissionsTable.id, permissionData);

      this.logger.log(
        `Permissions set for role ${roleId} on table ${tableName}`,
      );

      this.permissionsCache.clear();

      return result;
    } catch (error) {
      this.logger.error('Error setting table permissions:', error);
      throw error;
    }
  }

  /**
   * Clear cache
   */
  clearCache(userId?: number): void {
    if (userId) {
      this.permissionsCache.delete(userId);
    } else {
      this.permissionsCache.clear();
    }
  }

  private createEmptyPermissions(
    userId: number,
    username: string,
  ): UserPermissions {
    return {
      userId,
      username,
      roles: [],
      permissions: new Map(),
    };
  }
}

/**
 * `PERMISSIONS_CACHE_TTL_SECONDS`: non-negative number of seconds; `0`
 * disables the cache. Missing or invalid values use the default.
 */
export function resolveCacheTtlMs(value: string | number | undefined): number {
  if (value === undefined || value === '') {
    return DEFAULT_PERMISSIONS_CACHE_TTL_SECONDS * 1000;
  }
  const seconds = Number(value);
  return Number.isFinite(seconds) && seconds >= 0
    ? seconds * 1000
    : DEFAULT_PERMISSIONS_CACHE_TTL_SECONDS * 1000;
}
