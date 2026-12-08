import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import * as jwt from 'jsonwebtoken';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { NocoDBService } from '../../src/nocodb/nocodb.service';
import { filterEq } from '../../src/nocodb/nocodb-filter.util';
import { DatabaseInitializationService } from '../../src/nocodb/database-initialization.service';
import { ResourceRegistryService } from '../../src/public-read/resource-registry.service';
import { NocoRecord } from '../../src/nocodb/nocodb.types';

/**
 * Boots the complete middleware (production HTTP pipeline, schema
 * initialization, auth, RBAC) against a real NocoDB in a fresh base.
 */
const JWT_SECRET = 'integration-test-jwt-secret-at-least-32-bytes';
const BOOTSTRAP_TOKEN = 'integration-test-bootstrap-token';
const ADMIN_PASSWORD = 'Integration-Admin-Pw-2026!';

function token(sub: number, roles: string[] = []): string {
  return jwt.sign({ sub, roles }, JWT_SECRET, { expiresIn: '10m' });
}

async function startApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

describe('Middleware against NocoDB v3 (full stack)', () => {
  let app: INestApplication;
  let nocodb: NocoDBService;
  let adminUserId: number;

  beforeAll(async () => {
    Object.assign(process.env, {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      AUTH_PROVIDER: 'local',
      JWT_SECRET,
      BOOTSTRAP_ADMIN_TOKEN: BOOTSTRAP_TOKEN,
      NOCODB_API_URL: process.env.NOCODB_IT_URL,
      NOCODB_API_TOKEN: process.env.NOCODB_IT_TOKEN,
      NOCODB_BASE_ID: process.env.NOCODB_IT_BASE_ID,
      NOCODB_TABLE_PREFIX: 'MW',
      NOCODB_RETRY_COUNT: '0',
      CORS_ORIGINS: 'http://localhost:3000',
    });

    app = await startApp();
    nocodb = app.get(NocoDBService);
  });

  afterAll(async () => {
    await app?.close();
  });

  const http = () => request(app.getHttpServer());

  describe('schema initialization', () => {
    it('creates the system tables with their fields', async () => {
      const expected: Record<string, string[]> = {
        users: ['username', 'email', 'password_hash', 'is_active'],
        roles: ['role_name', 'description', 'is_system_role'],
        user_roles: ['user_id', 'role_id'],
        table_permissions: ['role_id', 'table_name', 'can_read'],
        api_resources: ['resource_name', 'table_name', 'enabled'],
        api_resource_fields: [
          'resource',
          'source_field',
          'response_field',
          'normalization',
          'default_json',
        ],
        api_resource_filters: [
          'resource',
          'query_param',
          'source_field',
          'required',
          'allowed_values_json',
        ],
      };

      for (const [name, fields] of Object.entries(expected)) {
        const table = await nocodb.getTableByName(name);
        expect(table).not.toBeNull();
        expect(table!.title).toBe(`MW${name}`);
        const meta = await nocodb.getTableMetadata(table!.id);
        expect(meta.fields?.map((f) => f.title)).toEqual(
          expect.arrayContaining(fields),
        );
      }
      const resources = (await nocodb.getTableByName('api_resources'))!;
      for (const [name, inverseTitle] of [
        ['api_resource_fields', 'field_mappings'],
        ['api_resource_filters', 'filters'],
      ]) {
        const table = (await nocodb.getTableByName(name))!;
        const meta = await nocodb.getTableMetadata(table.id);
        expect(
          meta.fields?.find((field) => field.title === 'resource'),
        ).toMatchObject({
          type: 'LinkToAnotherRecord',
          options: {
            relation_type: expect.stringMatching(/^(bt|mo)$/),
            related_table_id: resources.id,
          },
        });
        expect(
          meta.fields?.some((field) => field.title === 'resource_id'),
        ).toBe(false);
        const parent = await nocodb.getTableMetadata(resources.id);
        expect(
          parent.fields?.find((field) => field.title === inverseTitle),
        ).toMatchObject({
          options: {
            relation_type: expect.stringMatching(/^(hm|om)$/),
            related_table_id: table.id,
          },
        });
      }
    });

    it('seeds the admin role with full access to the system tables', async () => {
      const roles = await nocodb.getTableByName('roles');
      const admin = await nocodb.findOne(
        roles!.id,
        filterEq('role_name', 'admin'),
      );
      const permissions = await nocodb.getTableByName('table_permissions');
      const adminPermissions = await nocodb.listAll(permissions!.id, {
        where: filterEq('role_id', Number(admin!.id)),
      });

      expect(adminPermissions.map((p) => p.table_name).sort()).toEqual([
        'api_resource_fields',
        'api_resource_filters',
        'api_resources',
        'roles',
        'table_permissions',
        'user_roles',
        'users',
      ]);
      for (const permission of adminPermissions) {
        for (const action of [
          'can_create',
          'can_read',
          'can_update',
          'can_delete',
        ]) {
          expect([true, 1]).toContain(permission[action]);
        }
      }
    });

    it('seeds anonymous without permissions and leaves public configuration empty', async () => {
      const roles = await nocodb.getTableByName('roles');
      const anonymous = await nocodb.findOne(
        roles!.id,
        filterEq('role_name', 'anonymous'),
      );
      expect(anonymous).not.toBeNull();
      const permissions = await nocodb.getTableByName('table_permissions');
      expect(
        await nocodb.listAll(permissions!.id, {
          where: filterEq('role_id', Number(anonymous!.id)),
        }),
      ).toEqual([]);

      for (const name of [
        'api_resources',
        'api_resource_fields',
        'api_resource_filters',
      ]) {
        const table = await nocodb.getTableByName(name);
        expect(await nocodb.count(table!.id)).toBe(0);
      }
    });

    it('is idempotent across restarts', async () => {
      const tablesBefore = await nocodb.listTables();
      const second = await startApp();
      await second.close();

      const tablesAfter = await nocodb.listTables();
      expect(tablesAfter.map((t) => t.title).sort()).toEqual(
        tablesBefore.map((t) => t.title).sort(),
      );

      const permissions = await nocodb.getTableByName('table_permissions');
      expect(await nocodb.count(permissions!.id)).toBe(7);
      const roles = await nocodb.getTableByName('roles');
      expect(
        (await nocodb.listAll(roles!.id)).map((role) => role.role_name).sort(),
      ).toEqual(['admin', 'anonymous']);
    });
  });

  describe('bootstrap and authorization', () => {
    it('creates the first admin with the bootstrap token', async () => {
      const response = await http()
        .post('/api/bootstrap/admin')
        .set('x-bootstrap-token', BOOTSTRAP_TOKEN)
        .send({
          username: 'admin',
          email: 'admin@example.com',
          password: ADMIN_PASSWORD,
        })
        .expect(201);

      expect(response.body).toEqual(
        expect.objectContaining({ success: true, created: true }),
      );
      adminUserId = Number(response.body.userId);
      expect(adminUserId).toBeGreaterThan(0);
    });

    it('authorizes the admin via the role permissions stored in NocoDB', async () => {
      const response = await http()
        .get('/api/admin/permissions/roles')
        .set('Authorization', `Bearer ${token(adminUserId)}`)
        .expect(200);

      expect(
        (response.body.data as Array<{ role_name: string }>)
          .map((r) => r.role_name)
          .sort(),
      ).toEqual(['admin', 'anonymous']);
      expect(response.body.meta).toEqual(
        expect.objectContaining({ itemCount: 2 }),
      );
    });

    it('rejects a token for a user that does not exist', () => {
      return http()
        .get('/api/admin/permissions/roles')
        .set('Authorization', `Bearer ${token(999999)}`)
        .expect(401);
    });

    it('denies a provisioned user without role permissions', async () => {
      const created = await http()
        .post('/api/users')
        .set('Authorization', `Bearer ${token(adminUserId, ['admin'])}`)
        .send({
          username: 'viewer',
          email: 'viewer@example.com',
          password: 'Viewer-Password-2026!',
        })
        .expect(201);

      const viewerId = Number(created.body.userId);
      expect(viewerId).toBeGreaterThan(0);

      await http()
        .get('/api/admin/permissions/roles')
        .set('Authorization', `Bearer ${token(viewerId)}`)
        .expect(403);
    });

    it('grants access after assigning a role with permissions', async () => {
      const admin = `Bearer ${token(adminUserId)}`;

      const role = await http()
        .post('/api/admin/permissions/roles')
        .set('Authorization', admin)
        .send({ roleName: 'auditor', description: 'Read roles' })
        .expect(201);
      const roleId = Number(role.body.id);

      await http()
        .post('/api/admin/permissions/table-permissions')
        .set('Authorization', admin)
        .send({
          roleId,
          tableName: 'roles',
          canCreate: false,
          canRead: true,
          canUpdate: false,
          canDelete: false,
        })
        .expect(201);

      const viewer = await nocodb.findOne(
        (await nocodb.getTableByName('users'))!.id,
        filterEq('username', 'viewer'),
      );
      const viewerId = Number(viewer!.id);

      await http()
        .post('/api/admin/permissions/user-roles/assign')
        .set('Authorization', admin)
        .send({ userId: viewerId, roleId })
        .expect(201);

      await http()
        .get('/api/admin/permissions/roles')
        .set('Authorization', `Bearer ${token(viewerId)}`)
        .expect(200);

      await http()
        .post('/api/admin/permissions/roles')
        .set('Authorization', `Bearer ${token(viewerId)}`)
        .send({ roleName: 'sneaky' })
        .expect(403);

      const roles = await http()
        .get(`/api/admin/permissions/users/${viewerId}/roles`)
        .set('Authorization', admin)
        .expect(200);
      expect(roles.body.data).toEqual([
        expect.objectContaining({ id: roleId, role_name: 'auditor' }),
      ]);
    });
  });

  it('lists external tables by their exact title in the table catalog', async () => {
    await nocodb.createTable('customers', 'Customers', [
      { title: 'name', type: 'SingleLineText' },
    ]);

    const response = await http()
      .get('/api/meta/tables')
      .set('Authorization', `Bearer ${token(adminUserId, ['admin'])}`)
      .expect(200);

    expect(response.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          tableName: 'customers',
          title: 'customers',
        }),
      ]),
    );
    expect(response.body).not.toContainEqual(
      expect.objectContaining({ tableName: 'MWusers' }),
    );
  });

  describe('data API', () => {
    // runs after the catalog test, which creates customers with field 'name'
    const withScope = (scope: string[]) =>
      `Bearer ${jwt.sign({ sub: adminUserId, scope }, JWT_SECRET, { expiresIn: '10m' })}`;

    it('denies a user table without permission (admin role only covers system tables)', () => {
      return http()
        .get('/api/data/customers')
        .set('Authorization', `Bearer ${token(adminUserId)}`)
        .expect(403);
    });

    it.each(['users', 'MWusers'])('hides system table %s', (table) => {
      return http()
        .get(`/api/data/${table}`)
        .set('Authorization', withScope(['*:*']))
        .expect(404);
    });

    it('creates, reads, lists, updates and deletes a record', async () => {
      const auth = withScope(['customers:*']);

      const created = await http()
        .post('/api/data/customers')
        .set('Authorization', auth)
        .send({ name: 'Alice' })
        .expect(201);
      const id = created.body.id as number;
      expect(created.body).toEqual(expect.objectContaining({ name: 'Alice' }));

      await http()
        .get(`/api/data/customers/${id}`)
        .set('Authorization', auth)
        .expect(200)
        .expect(({ body }) => {
          expect(body).toEqual(expect.objectContaining({ id, name: 'Alice' }));
        });

      await http()
        .get('/api/data/customers')
        .query({ limit: 10 })
        .set('Authorization', auth)
        .expect(200)
        .expect(({ body }) => {
          expect(body.list).toEqual(
            expect.arrayContaining([expect.objectContaining({ id })]),
          );
          expect(body.pageInfo.totalRows).toBeGreaterThanOrEqual(1);
        });

      await http()
        .patch(`/api/data/customers/${id}`)
        .set('Authorization', auth)
        .send({ name: 'Alicia' })
        .expect(200)
        .expect(({ body }) => {
          expect(body).toEqual(expect.objectContaining({ id, name: 'Alicia' }));
        });

      await http()
        .delete(`/api/data/customers/${id}`)
        .set('Authorization', auth)
        .expect(204);

      await http()
        .get(`/api/data/customers/${id}`)
        .set('Authorization', auth)
        .expect(404);
    });

    it('answers 404 for updating or deleting a missing record', async () => {
      const auth = withScope(['customers:*']);
      await http()
        .patch('/api/data/customers/999999')
        .set('Authorization', auth)
        .send({ name: 'Ghost' })
        .expect(404);
      await http()
        .delete('/api/data/customers/999999')
        .set('Authorization', auth)
        .expect(404);
    });

    it('answers 400 for a filter NocoDB cannot parse', () => {
      return http()
        .get('/api/data/customers')
        .query({ where: '(name,noSuchOperator,x)' })
        .set('Authorization', withScope(['customers:read']))
        .expect(400);
    });

    it('rejects unknown and read-only fields', async () => {
      const auth = withScope(['customers:create']);
      await http()
        .post('/api/data/customers')
        .set('Authorization', auth)
        .send({ name: 'Bob', isAdmin: true })
        .expect(400);
      await http()
        .post('/api/data/customers')
        .set('Authorization', auth)
        .send({ name: 'Bob', Id: 5 })
        .expect(400);
    });
  });

  describe('public resource links', () => {
    const cleanup: { tableId: string; id: number }[] = [];

    async function create(name: string, fields: Record<string, unknown>) {
      const table = (await nocodb.getTableByName(name))!;
      const row = await nocodb.create(table.id, fields);
      cleanup.push({ tableId: table.id, id: Number(row.id) });
      return row;
    }

    async function unlinkResource(
      tableId: string,
      rowId: number,
      resourceId: number,
    ) {
      const meta = await nocodb.getTableMetadata(tableId);
      const field = meta.fields!.find((column) => column.title === 'resource')!;
      const response = await fetch(
        `${process.env.NOCODB_IT_URL}/api/v3/data/${process.env.NOCODB_IT_BASE_ID}/${tableId}/links/${field.id}/${rowId}`,
        {
          method: 'DELETE',
          headers: {
            'xc-token': process.env.NOCODB_IT_TOKEN!,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ id: String(resourceId) }),
        },
      );
      expect(response.status).toBe(200);
    }

    afterEach(async () => {
      for (const row of cleanup.reverse()) {
        await nocodb.delete(row.tableId, row.id);
      }
      cleanup.length = 0;
    });

    it('migrates numeric resource associations and does not recreate a removed link on restart', async () => {
      const resource = await create('api_resources', {
        resource_name: 'legacy-customers',
        table_name: 'customers',
        enabled: false,
      });
      const rows: { tableId: string; row: NocoRecord }[] = [];
      for (const name of ['api_resource_fields', 'api_resource_filters']) {
        const table = (await nocodb.getTableByName(name))!;
        await nocodb.createColumn(table.id, {
          title: 'resource_id',
          type: 'Number',
        });
        const row = await create(name, { resource_id: Number(resource.id) });
        rows.push({ tableId: table.id, row });
      }

      const initializer = app.get(DatabaseInitializationService);
      await initializer.onModuleInit();
      await initializer.onModuleInit();
      for (const { tableId, row } of rows) {
        const saved = await nocodb.read(tableId, Number(row.id));
        expect(saved).toMatchObject({
          resource_id: null,
          resource: {
            id: resource.id,
            fields: { resource_name: 'legacy-customers' },
          },
        });
        await unlinkResource(tableId, Number(row.id), Number(resource.id));
      }

      await initializer.onModuleInit();
      for (const { tableId, row } of rows) {
        expect(
          (await nocodb.read(tableId, Number(row.id)))?.resource,
        ).toBeNull();
      }
      const resources = (await nocodb.getTableByName('api_resources'))!;
      expect(
        (await nocodb.read(resources.id, Number(resource.id)))?.enabled,
      ).toBeFalsy();
    });

    it('serves the selected mapping and required filter through the public HTTP endpoint', async () => {
      const customer = await create('customers', { name: 'Alice' });
      const resource = await create('api_resources', {
        resource_name: 'public-customers',
        table_name: 'customers',
        enabled: true,
      });
      const field = await create('api_resource_fields', {
        resource: { id: resource.id },
        source_field: 'name',
        response_field: 'label',
        normalization: 'none',
      });
      await create('api_resource_filters', {
        resource: { id: resource.id },
        source_field: 'name',
        query_param: 'name',
        required: true,
        allowed_values_json: '["Alice"]',
      });
      const roles = (await nocodb.getTableByName('roles'))!;
      const anonymous = (await nocodb.findOne(
        roles.id,
        filterEq('role_name', 'anonymous'),
      ))!;
      await create('table_permissions', {
        role_id: Number(anonymous.id),
        table_name: 'customers',
        can_read: true,
        can_create: false,
        can_update: false,
        can_delete: false,
      });

      await http().get('/api/public/public-customers').expect(400);
      const response = await http()
        .get('/api/public/public-customers?name=Alice&page=1&take=1')
        .expect(200);
      expect(response.body).toEqual({
        data: [{ id: Number(customer.id), label: 'Alice' }],
        meta: { page: 1, take: 1, total: 1, pageCount: 1 },
      });

      const fields = (await nocodb.getTableByName('api_resource_fields'))!;
      await unlinkResource(fields.id, Number(field.id), Number(resource.id));
      await expect(
        new ResourceRegistryService(nocodb).resolve('public-customers'),
      ).rejects.toMatchObject({ status: 503 });
    });
  });

  it('serves unprefixed TREE_INFO while system tables keep MW and anonymous permissions stay explicit', async () => {
    // Discard the preceding public-resource test's cached registry snapshot.
    await app.close();
    app = await startApp();
    nocodb = app.get(NocoDBService);

    const table = await nocodb.createTable('TREE_INFO', 'Tree information', [
      { title: 'Name', type: 'SingleLineText' },
      { title: 'InternalNotes', type: 'SingleLineText' },
    ]);
    expect(table.title).toBe('TREE_INFO');
    const tree = await nocodb.create(table.id, {
      Name: 'Eiche',
      InternalNotes: 'not public',
    });
    const resources = (await nocodb.getTableByName('api_resources'))!;
    const fields = (await nocodb.getTableByName('api_resource_fields'))!;
    const resource = await nocodb.create(resources.id, {
      resource_name: 'tree-info',
      table_name: 'TREE_INFO',
      enabled: true,
    });
    await nocodb.create(fields.id, {
      resource: { id: resource.id },
      source_field: 'Name',
      response_field: 'name',
      normalization: 'none',
    });

    await http().get('/api/public/tree-info?page=1&take=1').expect(403);

    const roles = (await nocodb.getTableByName('roles'))!;
    const anonymous = (await nocodb.findOne(
      roles.id,
      filterEq('role_name', 'anonymous'),
    ))!;
    const permissions = (await nocodb.getTableByName('table_permissions'))!;
    await nocodb.create(permissions.id, {
      role_id: Number(anonymous.id),
      table_name: 'TREE_INFO',
      can_read: true,
      can_create: false,
      can_update: false,
      can_delete: false,
    });
    const response = await http()
      .get('/api/public/tree-info?page=1&take=1')
      .expect(200);
    expect(response.body).toEqual({
      data: [{ id: Number(tree.id), name: 'Eiche' }],
      meta: { page: 1, take: 1, total: 1, pageCount: 1 },
    });
    expect(
      (await nocodb.listTables()).some(
        (entry) => entry.title === 'MWTREE_INFO',
      ),
    ).toBe(false);
  });
});
