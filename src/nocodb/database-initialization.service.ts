import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { NocoDBService } from './nocodb.service';
import { SYSTEM_TABLE_NAMES } from '../common/system-table-names';
import { NocoFieldDefinition, NocoFieldMeta } from './nocodb.types';
import { andFilters, filterEq } from './nocodb-filter.util';
import { extractNumericId } from '../common/utils/nocodb-utils';
import { configurationId, linkedResourceId } from './resource-relation.util';

/**
 * Field of a system table. The NocoDB v3 Data API keys record values by the
 * field title, so `title` must equal the property name used in the code.
 */
type FieldDefinition = NocoFieldDefinition;

interface TableDefinition {
  tableName: string;
  /** Human-readable name, stored as the table description. */
  title: string;
  fields: FieldDefinition[];
}

/**
 * Auth relations use numeric id fields (`user_id`, `role_id`). NocoDB v3
 * cannot filter link fields by the id of the linked record, which the
 * permission lookups depend on.
 */
export const SYSTEM_TABLE_DEFINITIONS: readonly TableDefinition[] = [
  {
    tableName: SYSTEM_TABLE_NAMES.USERS,
    title: 'Users',
    fields: [
      { title: 'username', type: 'SingleLineText' },
      { title: 'email', type: 'Email' },
      { title: 'password_hash', type: 'LongText' },
      { title: 'is_active', type: 'Checkbox' },
      { title: 'auth_provider', type: 'SingleLineText' },
      { title: 'external_subject', type: 'SingleLineText' },
    ],
  },
  {
    tableName: SYSTEM_TABLE_NAMES.ROLES,
    title: 'Roles',
    fields: [
      { title: 'role_name', type: 'SingleLineText' },
      { title: 'description', type: 'LongText' },
      { title: 'is_system_role', type: 'Checkbox' },
    ],
  },
  {
    tableName: SYSTEM_TABLE_NAMES.USER_ROLES,
    title: 'User Roles',
    fields: [
      { title: 'user_id', type: 'Number' },
      { title: 'role_id', type: 'Number' },
      { title: 'assigned_at', type: 'DateTime' },
    ],
  },
  {
    tableName: SYSTEM_TABLE_NAMES.TABLE_PERMISSIONS,
    title: 'Table Permissions',
    fields: [
      { title: 'role_id', type: 'Number' },
      { title: 'table_name', type: 'SingleLineText' },
      { title: 'can_create', type: 'Checkbox' },
      { title: 'can_read', type: 'Checkbox' },
      { title: 'can_update', type: 'Checkbox' },
      { title: 'can_delete', type: 'Checkbox' },
    ],
  },
  {
    tableName: SYSTEM_TABLE_NAMES.API_RESOURCES,
    title: 'API Resources',
    fields: [
      { title: 'resource_name', type: 'SingleLineText' },
      { title: 'table_name', type: 'SingleLineText' },
      { title: 'enabled', type: 'Checkbox' },
    ],
  },
  {
    tableName: SYSTEM_TABLE_NAMES.API_RESOURCE_FIELDS,
    title: 'API Resource Fields',
    fields: [
      { title: 'source_field', type: 'SingleLineText' },
      { title: 'response_field', type: 'SingleLineText' },
      { title: 'normalization', type: 'SingleLineText' },
      { title: 'default_json', type: 'LongText' },
    ],
  },
  {
    tableName: SYSTEM_TABLE_NAMES.API_RESOURCE_FILTERS,
    title: 'API Resource Filters',
    fields: [
      { title: 'query_param', type: 'SingleLineText' },
      { title: 'source_field', type: 'SingleLineText' },
      { title: 'required', type: 'Checkbox' },
      { title: 'allowed_values_json', type: 'LongText' },
    ],
  },
];

/**
 * Link fields of the schema up to 0.7.x. That schema is not supported: a
 * system table carrying one of them stops the startup.
 */
const LEGACY_LINK_FIELDS: Readonly<Record<string, readonly string[]>> = {
  user_roles: ['user', 'role'],
  table_permissions: ['role'],
};
const LINK_FIELD_TYPES = new Set(['Links', 'LinkToAnotherRecord']);

@Injectable()
export class DatabaseInitializationService implements OnModuleInit {
  private readonly logger = new Logger(DatabaseInitializationService.name);

  constructor(private nocoDBService: NocoDBService) {}

  async onModuleInit() {
    const prefix = this.nocoDBService.getTablePrefix();
    const prefixInfo = prefix ? ` with prefix "${prefix}"` : '';

    this.logger.log(`Starting database initialization${prefixInfo}...`);
    await this.initializeTables();
    this.logger.log('Database initialization completed');
  }

  private async initializeTables() {
    for (const table of SYSTEM_TABLE_DEFINITIONS) {
      const tableId = await this.ensureTableExists(table);
      if (!tableId) {
        this.logger.error(
          `Failed to initialize table ${table.tableName}. Skipping seeding.`,
        );
        return;
      }
    }

    await this.ensureResourceLinks();
    await this.seedDefaultPermissions();
  }

  private async ensureResourceLinks(): Promise<void> {
    const resources = await this.nocoDBService.getTableByName(
      SYSTEM_TABLE_NAMES.API_RESOURCES,
    );
    if (!resources) throw new Error('Missing api_resources table');
    const resourceIds = new Set(
      (await this.nocoDBService.listAll(resources.id)).map((row) =>
        configurationId(row.id),
      ),
    );
    const migrations: {
      tableId: string;
      fieldId: string;
      rowId: number;
      resourceId: number;
      needsLink: boolean;
    }[] = [];

    for (const [tableName, inverseTitle] of [
      [SYSTEM_TABLE_NAMES.API_RESOURCE_FIELDS, 'field_mappings'],
      [SYSTEM_TABLE_NAMES.API_RESOURCE_FILTERS, 'filters'],
    ]) {
      const table = await this.nocoDBService.getTableByName(tableName);
      if (!table)
        throw new Error(`Missing resource configuration table ${tableName}`);
      const isRelation = (
        field: NocoFieldMeta,
        type: 'hm' | 'bt',
        target: string,
      ) =>
        field.type === 'LinkToAnotherRecord' &&
        // NocoDB 2026.11 uses om/mo for junction-backed 1:n relations.
        (field.options?.relation_type === type ||
          field.options?.relation_type === (type === 'hm' ? 'om' : 'mo')) &&
        field.options?.related_table_id === target;
      const parent = await this.nocoDBService.getTableMetadata(resources.id);
      let child = await this.nocoDBService.getTableMetadata(table.id);
      const inverse = parent.fields?.find(
        (field) => field.title === inverseTitle,
      );
      const namedResource = child.fields?.find(
        (field) => field.title === 'resource',
      );
      if (
        (inverse && !isRelation(inverse, 'hm', table.id)) ||
        (namedResource && !isRelation(namedResource, 'bt', resources.id))
      ) {
        throw new Error(`Incompatible resource relation in ${tableName}`);
      }
      if (!inverse) {
        if (
          child.fields?.some((field) => isRelation(field, 'bt', resources.id))
        ) {
          throw new Error(
            `Resource relation in ${tableName} has no matching inverse`,
          );
        }
        // v3 creates belongs-to fields through the inverse has-many relation.
        await this.nocoDBService.createColumn(resources.id, {
          title: inverseTitle,
          type: 'LinkToAnotherRecord',
          options: { relation_type: 'hm', related_table_id: table.id },
        });
        child = await this.nocoDBService.getTableMetadata(table.id);
      }
      const links = (child.fields ?? []).filter((field) =>
        isRelation(field, 'bt', resources.id),
      );
      if (links.length !== 1) {
        throw new Error(
          `Expected exactly one resource relation in ${tableName}`,
        );
      }
      if (links[0].title !== 'resource') {
        await this.nocoDBService.updateColumn(links[0].id, {
          title: 'resource',
        });
      }

      for (const row of await this.nocoDBService.listAll(table.id)) {
        const linkedId =
          row.resource == null ? undefined : linkedResourceId(row.resource);
        const legacyId =
          row.resource_id == null
            ? undefined
            : configurationId(row.resource_id);
        if (
          (linkedId !== undefined && !resourceIds.has(linkedId)) ||
          (legacyId !== undefined && !resourceIds.has(legacyId)) ||
          (linkedId !== undefined &&
            legacyId !== undefined &&
            linkedId !== legacyId)
        ) {
          throw new Error(
            `Invalid or conflicting resource association in ${tableName}, row ${row.id}`,
          );
        }
        if (legacyId !== undefined) {
          migrations.push({
            tableId: table.id,
            fieldId: links[0].id,
            rowId: configurationId(row.id),
            resourceId: legacyId,
            needsLink: linkedId === undefined,
          });
        }
      }
    }

    // Validate both tables first. Link before clearing the retired ID, so an
    // interrupted migration can resume without losing the original association.
    for (const migration of migrations) {
      if (migration.needsLink) {
        await this.nocoDBService.linkRecord(
          migration.tableId,
          migration.fieldId,
          migration.rowId,
          migration.resourceId,
        );
        const linked = await this.nocoDBService.read(
          migration.tableId,
          migration.rowId,
        );
        if (linkedResourceId(linked?.resource) !== migration.resourceId) {
          throw new Error(
            `Resource link was not persisted for ${migration.tableId}, row ${migration.rowId}`,
          );
        }
      }
      const row = await this.nocoDBService.update(
        migration.tableId,
        migration.rowId,
        {
          resource_id: null,
        },
      );
      if (
        linkedResourceId(row.resource) !== migration.resourceId ||
        row.resource_id != null
      ) {
        throw new Error(
          `Resource migration was not persisted for ${migration.tableId}, row ${migration.rowId}`,
        );
      }
    }
    if (migrations.length) {
      this.logger.log(
        `Migrated ${migrations.length} public resource associations to links`,
      );
    }
  }

  private async ensureTableExists(
    tableDef: TableDefinition,
  ): Promise<string | null> {
    const prefix = this.nocoDBService.getTablePrefix();
    const fullTableName = `${prefix}${tableDef.tableName}`;

    // Check if table exists
    const existingTable = await this.nocoDBService.getTableByName(
      tableDef.tableName,
    );

    if (existingTable) {
      this.logger.log(
        `Table ${fullTableName} already exists (ID: ${existingTable.id})`,
      );
      await this.assertNoLegacyLinkFields(
        existingTable.id,
        tableDef.tableName,
        fullTableName,
      );
      await this.ensureFieldsExist(
        existingTable.id,
        tableDef.fields,
        fullTableName,
      );
      return existingTable.id;
    }

    this.logger.log(`Creating table ${fullTableName}...`);

    try {
      const response = await this.nocoDBService.createTable(
        tableDef.tableName,
        tableDef.title,
        [...tableDef.fields],
      );

      const tableId = response.id != null ? String(response.id) : null;
      if (tableId) {
        this.logger.log(`Table ${fullTableName} created (ID: ${tableId})`);
      }
      return tableId;
    } catch (error) {
      this.logger.error(`Failed to create table ${fullTableName}`, error);
      return null;
    }
  }

  /**
   * Stops the startup on a legacy table instead of extending it: its role
   * relations live in link fields, so after adding empty numeric fields every
   * user (including admins) would silently lose all permissions.
   */
  private async assertNoLegacyLinkFields(
    tableId: string,
    tableName: string,
    fullTableName: string,
  ) {
    const legacyFields = LEGACY_LINK_FIELDS[tableName];
    if (!legacyFields) return;

    const { fields = [] } = await this.nocoDBService.getTableMetadata(tableId);
    const isLegacy = fields.some(
      (field) =>
        LINK_FIELD_TYPES.has(field.type) && legacyFields.includes(field.title),
    );

    if (isLegacy) {
      throw new Error(
        `Table ${fullTableName} uses the legacy schema of versions up to ` +
          '0.7.x, which is not supported. Delete or rename the old system ' +
          'tables in NocoDB and restart; they are recreated empty.',
      );
    }
  }

  private async ensureFieldsExist(
    tableId: string,
    fields: readonly FieldDefinition[],
    tableName: string,
  ) {
    try {
      const tableMetadata = await this.nocoDBService.getTableMetadata(tableId);
      const existingFields = new Set(
        (tableMetadata.fields ?? []).map((field) => field.title),
      );

      for (const field of fields) {
        if (existingFields.has(field.title)) {
          continue;
        }

        this.logger.log(
          `Creating missing field ${field.title} in ${tableName}...`,
        );
        try {
          await this.nocoDBService.createColumn(tableId, field);
          this.logger.log(`Field ${field.title} created`);
        } catch (err) {
          this.logger.error(
            `Failed to create field ${field.title} in ${tableName}`,
            err,
          );
        }
      }
    } catch (error) {
      this.logger.error(`Error ensuring fields for table ${tableName}:`, error);
    }
  }

  private async seedDefaultPermissions() {
    this.logger.log('Seeding default permissions...');
    try {
      const rolesTable = await this.nocoDBService.getTableByName(
        SYSTEM_TABLE_NAMES.ROLES,
      );
      const permissionsTable = await this.nocoDBService.getTableByName(
        SYSTEM_TABLE_NAMES.TABLE_PERMISSIONS,
      );

      if (!rolesTable || !permissionsTable) return;

      const rolesResult = await this.nocoDBService.list(rolesTable.id, {
        where: filterEq('role_name', 'admin'),
        limit: 1,
      });

      let adminRole = rolesResult.list[0];

      if (!adminRole) {
        adminRole = await this.nocoDBService.create(rolesTable.id, {
          role_name: 'admin',
          description: 'System Administrator',
          is_system_role: true,
        });
      }

      const adminRoleId = extractNumericId(adminRole);
      await this.ensureAdminPermissions(permissionsTable.id, adminRoleId);

      const anonymousRole = await this.nocoDBService.findOne(
        rolesTable.id,
        filterEq('role_name', 'anonymous'),
      );
      if (!anonymousRole) {
        await this.nocoDBService.create(rolesTable.id, {
          role_name: 'anonymous',
          description: 'Public readers; explicit table read grants required',
          is_system_role: true,
        });
      }

      this.logger.log('Default permissions seeded (admin role ensured)');
    } catch (error) {
      this.logger.error('Failed to seed default permissions', error);
    }
  }

  private async ensureAdminPermissions(
    permissionsTableId: string,
    adminRoleId: number,
  ): Promise<void> {
    const protectedTables = Object.values(SYSTEM_TABLE_NAMES);

    for (const tableName of protectedTables) {
      const existing = await this.nocoDBService.findOne(
        permissionsTableId,
        andFilters(
          filterEq('role_id', adminRoleId),
          filterEq('table_name', tableName),
        ),
      );

      const permissionData = {
        role_id: adminRoleId,
        table_name: tableName,
        can_create: true,
        can_read: true,
        can_update: true,
        can_delete: true,
      };

      if (existing?.id) {
        await this.nocoDBService.update(
          permissionsTableId,
          extractNumericId(existing),
          permissionData,
        );
      } else {
        await this.nocoDBService.create(permissionsTableId, permissionData);
      }
    }
  }
}
