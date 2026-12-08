import { Logger } from '@nestjs/common';
import {
  DatabaseInitializationService,
  SYSTEM_TABLE_DEFINITIONS,
} from './database-initialization.service';
import { NocoDBService } from './nocodb.service';
import { NocoFieldDefinition, NocoRecord } from './nocodb.types';

interface FakeTable {
  id: string;
  title: string;
  fields: (NocoFieldDefinition & { id?: string })[];
  records: NocoRecord[];
}

/** Minimal in-memory stand-in for the parts of NocoDBService used here. */
function createFakeNocoDB(
  existing: FakeTable[] = [],
  hasManyType: 'hm' | 'om' = 'hm',
) {
  const tables = new Map(existing.map((t) => [t.title, t]));
  const byId = () => new Map([...tables.values()].map((t) => [t.id, t]));
  let nextId = 100;

  const matches = (record: NocoRecord, where: string) =>
    [...where.matchAll(/\((\w+),eq,"?([^")]*)"?\)/g)].every(
      ([, field, value]) => String(record[field]) === value,
    );

  const fake = {
    getTablePrefix: jest.fn(() => ''),
    getTableByName: jest.fn((name: string) =>
      Promise.resolve(tables.get(name) ?? null),
    ),
    getTableMetadata: jest.fn((id: string) => Promise.resolve(byId().get(id)!)),
    createTable: jest.fn(
      (name: string, _title: string, fields: NocoFieldDefinition[]) => {
        const table = { id: `t_${name}`, title: name, fields, records: [] };
        tables.set(name, table);
        return Promise.resolve(table);
      },
    ),
    createColumn: jest.fn((id: string, field: NocoFieldDefinition) => {
      const column = { ...field, id: `c_${id}_${field.title}` };
      byId().get(id)!.fields.push(column);
      if (field.options?.relation_type === 'hm') {
        column.options = {
          ...field.options,
          relation_type: hasManyType,
        };
        const related = byId().get(String(field.options.related_table_id))!;
        related.fields.push({
          id: `c_${related.id}_inverse`,
          title: byId().get(id)!.title,
          type: 'LinkToAnotherRecord',
          options: {
            relation_type: hasManyType === 'hm' ? 'bt' : 'mo',
            related_table_id: id,
          },
        });
      }
      return Promise.resolve({});
    }),
    updateColumn: jest.fn((id: string, field: { title: string }) => {
      const existing = [...tables.values()]
        .flatMap((table) => table.fields)
        .find((column) => column.id === id)!;
      Object.assign(existing, field);
      return Promise.resolve(existing);
    }),
    listAll: jest.fn((id: string) =>
      Promise.resolve([...byId().get(id)!.records]),
    ),
    read: jest.fn((id: string, recordId: number) =>
      Promise.resolve(
        byId()
          .get(id)!
          .records.find((row) => row.id === recordId) ?? null,
      ),
    ),
    linkRecord: jest.fn(
      (id: string, fieldId: string, recordId: number, targetId: number) => {
        const table = byId().get(id)!;
        const field = table.fields.find((column) => column.id === fieldId)!;
        table.records.find((row) => row.id === recordId)![field.title] = {
          id: targetId,
        };
        return Promise.resolve();
      },
    ),
    list: jest.fn((id: string, options: { where?: string }) =>
      Promise.resolve({
        list: byId()
          .get(id)!
          .records.filter((r) => matches(r, options.where ?? '')),
      }),
    ),
    findOne: jest.fn((id: string, where: string) =>
      Promise.resolve(
        byId()
          .get(id)!
          .records.find((r) => matches(r, where)) ?? null,
      ),
    ),
    create: jest.fn((id: string, data: Record<string, unknown>) => {
      const record = { id: nextId++, ...data };
      byId().get(id)!.records.push(record);
      return Promise.resolve(record);
    }),
    update: jest.fn((id: string, recordId: number, data: object) => {
      const record = byId()
        .get(id)!
        .records.find((r) => r.id === recordId)!;
      Object.assign(record, data);
      return Promise.resolve(record);
    }),
    tables,
  };
  return fake;
}

function serviceFor(fake: ReturnType<typeof createFakeNocoDB>) {
  return new DatabaseInitializationService(fake as unknown as NocoDBService);
}

describe('DatabaseInitializationService', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('creates all system tables with their fields', async () => {
    const fake = createFakeNocoDB();

    await serviceFor(fake).onModuleInit();

    for (const definition of SYSTEM_TABLE_DEFINITIONS) {
      const table = fake.tables.get(definition.tableName);
      expect(table?.fields.map((f) => f.title)).toEqual(
        expect.arrayContaining(definition.fields.map((f) => f.title)),
      );
    }
  });

  it('keys relations by numeric id fields', () => {
    const fieldsOf = (name: string) =>
      SYSTEM_TABLE_DEFINITIONS.find((t) => t.tableName === name)!.fields;

    expect(fieldsOf('user_roles')).toEqual(
      expect.arrayContaining([
        { title: 'user_id', type: 'Number' },
        { title: 'role_id', type: 'Number' },
      ]),
    );
    expect(fieldsOf('table_permissions')).toEqual(
      expect.arrayContaining([{ title: 'role_id', type: 'Number' }]),
    );
  });

  it.each(['hm', 'om'] as const)(
    'initializes empty resource configuration with %s relations and no anonymous grants',
    async (hasManyType) => {
      const fake = createFakeNocoDB([], hasManyType);
      await serviceFor(fake).onModuleInit();
      for (const tableName of [
        'api_resources',
        'api_resource_fields',
        'api_resource_filters',
      ]) {
        expect(fake.tables.get(tableName)?.records).toEqual([]);
      }
      expect(fake.tables.get('api_resource_fields')?.fields).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            title: 'resource',
            type: 'LinkToAnotherRecord',
          }),
          { title: 'response_field', type: 'SingleLineText' },
          { title: 'default_json', type: 'LongText' },
        ]),
      );
      const anonymous = fake.tables
        .get('roles')!
        .records.find((record) => record.role_name === 'anonymous');
      expect(anonymous).toBeDefined();
      expect(
        fake.tables
          .get('table_permissions')!
          .records.filter((record) => record.role_id === anonymous?.id),
      ).toEqual([]);
    },
  );

  it('adds only the missing fields to an existing table', async () => {
    const fake = createFakeNocoDB([
      {
        id: 't_users',
        title: 'users',
        fields: [{ title: 'username', type: 'SingleLineText' }],
        records: [],
      },
    ]);

    await serviceFor(fake).onModuleInit();

    expect(fake.createTable).not.toHaveBeenCalledWith(
      'users',
      expect.anything(),
      expect.anything(),
    );
    expect(fake.createColumn).not.toHaveBeenCalledWith(
      't_users',
      expect.objectContaining({ title: 'username' }),
    );
    expect(fake.createColumn).toHaveBeenCalledWith(
      't_users',
      expect.objectContaining({ title: 'password_hash' }),
    );
  });

  function legacyConfiguration(hasManyType: 'hm' | 'om' = 'hm') {
    return createFakeNocoDB(
      [
        {
          id: 't_api_resources',
          title: 'api_resources',
          fields: [{ title: 'resource_name', type: 'SingleLineText' }],
          records: [{ id: 7, resource_name: 'inventory', enabled: false }],
        },
        ...['api_resource_fields', 'api_resource_filters'].map((name) => ({
          id: `t_${name}`,
          title: name,
          fields: [{ title: 'resource_id', type: 'Number' }],
          records: [{ id: 1, resource_id: '7' }],
        })),
      ],
      hasManyType,
    );
  }

  it.each(['hm', 'om'] as const)(
    'migrates existing associations once with %s relations and does not restore an unlinked resource',
    async (hasManyType) => {
      const fake = legacyConfiguration(hasManyType);
      await serviceFor(fake).onModuleInit();

      for (const name of ['api_resource_fields', 'api_resource_filters']) {
        const row = fake.tables.get(name)!.records[0];
        expect(row).toMatchObject({ resource: { id: 7 }, resource_id: null });
        row.resource = null;
      }

      await serviceFor(fake).onModuleInit();
      for (const name of ['api_resource_fields', 'api_resource_filters']) {
        expect(fake.tables.get(name)!.records[0].resource).toBeNull();
        expect(
          fake.tables
            .get(name)!
            .fields.filter((field) => field.title === 'resource'),
        ).toHaveLength(1);
      }
      expect(fake.tables.get('api_resources')!.records[0].enabled).toBe(false);
    },
  );

  it.each(['bt', 'mo'])(
    'rejects duplicate %s resource relations without migrating records',
    async (belongsToType) => {
      const fake = legacyConfiguration(belongsToType === 'bt' ? 'hm' : 'om');
      const createColumn = fake.createColumn.getMockImplementation()!;
      fake.createColumn.mockImplementation(async (id, field) => {
        const result = await createColumn(id, field);
        if (field.options?.relation_type === 'hm') {
          fake.tables.get('api_resource_fields')!.fields.push({
            id: 'duplicate_resource',
            title: 'other_resource',
            type: 'LinkToAnotherRecord',
            options: {
              relation_type: belongsToType,
              related_table_id: 't_api_resources',
            },
          });
        }
        return result;
      });

      await expect(serviceFor(fake).onModuleInit()).rejects.toThrow(
        'Expected exactly one resource relation',
      );
      expect(fake.tables.get('api_resource_fields')!.records[0]).toEqual({
        id: 1,
        resource_id: '7',
      });
    },
  );

  it('resumes initialization after NocoDB created an om/mo relation before a startup failure', async () => {
    const fake = legacyConfiguration('om');
    await fake.createColumn('t_api_resources', {
      title: 'field_mappings',
      type: 'LinkToAnotherRecord',
      options: {
        relation_type: 'hm',
        related_table_id: 't_api_resource_fields',
      },
    });

    await serviceFor(fake).onModuleInit();

    expect(
      fake.tables
        .get('api_resources')!
        .fields.filter((field) => field.title === 'field_mappings'),
    ).toHaveLength(1);
    expect(
      fake.tables
        .get('api_resource_fields')!
        .fields.filter((field) => field.title === 'resource'),
    ).toHaveLength(1);
    expect(fake.tables.get('api_resource_fields')!.records[0]).toMatchObject({
      resource: { id: 7 },
      resource_id: null,
    });
  });

  it('validates all legacy associations before migrating any records', async () => {
    const fake = legacyConfiguration();
    fake.tables.get('api_resource_filters')!.records[0].resource_id = 999;

    await expect(serviceFor(fake).onModuleInit()).rejects.toThrow(/resource/i);
    expect(fake.tables.get('api_resource_fields')!.records[0]).toEqual({
      id: 1,
      resource_id: '7',
    });
  });

  it('resumes a migration interrupted after linking but before clearing the legacy ID', async () => {
    const fake = legacyConfiguration();
    fake.update.mockRejectedValueOnce(new Error('Interrupted'));
    await expect(serviceFor(fake).onModuleInit()).rejects.toThrow(
      'Interrupted',
    );
    expect(fake.tables.get('api_resource_fields')!.records[0]).toMatchObject({
      resource: { id: 7 },
      resource_id: '7',
    });

    await serviceFor(fake).onModuleInit();
    expect(fake.tables.get('api_resource_fields')!.records[0]).toMatchObject({
      resource: { id: 7 },
      resource_id: null,
    });
  });

  it('rejects conflicting numeric and linked associations without overwriting them', async () => {
    const fake = legacyConfiguration();
    fake.tables.get('api_resources')!.records.push({
      id: 8,
      resource_name: 'other',
    });
    const row = fake.tables.get('api_resource_fields')!.records[0];
    row.resource = { id: 8, fields: { resource_name: 'other' } };

    await expect(serviceFor(fake).onModuleInit()).rejects.toThrow(/resource/i);
    expect(row).toMatchObject({ resource_id: '7', resource: { id: 8 } });
  });

  it('refuses an incompatible resource field instead of creating a second relation', async () => {
    const fake = legacyConfiguration();
    fake.tables.get('api_resource_fields')!.fields.push({
      title: 'resource',
      type: 'SingleLineText',
    });

    await expect(serviceFor(fake).onModuleInit()).rejects.toThrow(/resource/i);
    expect(fake.tables.get('api_resource_fields')!.records[0].resource_id).toBe(
      '7',
    );
  });

  it('propagates relation creation failures instead of reporting successful initialization', async () => {
    const fake = createFakeNocoDB();
    fake.createColumn.mockRejectedValueOnce(
      new Error('Relation creation failed'),
    );

    await expect(serviceFor(fake).onModuleInit()).rejects.toThrow(
      'Relation creation failed',
    );
  });

  describe('legacy schema with link fields (versions up to 0.7.x)', () => {
    it.each([
      ['user_roles', 'user', 'Links'],
      ['user_roles', 'role', 'LinkToAnotherRecord'],
      ['table_permissions', 'role', 'Links'],
    ])(
      'refuses to start when %s has the link field %s (%s)',
      async (table, field, type) => {
        const fake = createFakeNocoDB([
          {
            id: `t_${table}`,
            title: table,
            fields: [{ title: field, type }],
            records: [],
          },
        ]);

        await expect(serviceFor(fake).onModuleInit()).rejects.toThrow(
          `Table ${table} uses the legacy schema of versions up to 0.7.x, ` +
            'which is not supported. Delete or rename the old system ' +
            'tables in NocoDB and restart; they are recreated empty.',
        );
        // the legacy table is not modified
        expect(fake.createColumn).not.toHaveBeenCalledWith(
          `t_${table}`,
          expect.anything(),
        );
        expect(fake.create).not.toHaveBeenCalled();
      },
    );

    it('also refuses a legacy table that numeric fields were added to', async () => {
      const fake = createFakeNocoDB([
        {
          id: 't_user_roles',
          title: 'user_roles',
          fields: [
            { title: 'user', type: 'Links' },
            { title: 'user_id', type: 'Number' },
            { title: 'role_id', type: 'Number' },
          ],
          records: [],
        },
      ]);

      await expect(serviceFor(fake).onModuleInit()).rejects.toThrow(
        /legacy schema/,
      );
    });
  });

  it('seeds the admin role with full access to the system tables', async () => {
    const fake = createFakeNocoDB();

    await serviceFor(fake).onModuleInit();

    const admin = fake.tables
      .get('roles')!
      .records.find((r) => r.role_name === 'admin')!;
    const permissions = fake.tables.get('table_permissions')!.records;

    expect(permissions.map((p) => p.table_name).sort()).toEqual([
      'api_resource_fields',
      'api_resource_filters',
      'api_resources',
      'roles',
      'table_permissions',
      'user_roles',
      'users',
    ]);
    expect(permissions).toEqual(
      permissions.map(() =>
        expect.objectContaining({
          role_id: admin.id,
          can_create: true,
          can_read: true,
          can_update: true,
          can_delete: true,
        }),
      ),
    );
  });

  it('does not duplicate the seed on restart', async () => {
    const fake = createFakeNocoDB();

    await serviceFor(fake).onModuleInit();
    await serviceFor(fake).onModuleInit();

    expect(fake.tables.get('roles')!.records).toHaveLength(2);
    expect(fake.tables.get('table_permissions')!.records).toHaveLength(7);
    expect(fake.createTable).toHaveBeenCalledTimes(
      SYSTEM_TABLE_DEFINITIONS.length,
    );
  });

  it('skips seeding when a table cannot be created', async () => {
    const fake = createFakeNocoDB();
    fake.createTable.mockRejectedValueOnce(new Error('NocoDB unavailable'));

    await serviceFor(fake).onModuleInit();

    expect(fake.create).not.toHaveBeenCalled();
  });
});
