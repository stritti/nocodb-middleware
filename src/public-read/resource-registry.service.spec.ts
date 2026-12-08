import { Test } from '@nestjs/testing';
import { ResourceRegistryService } from './resource-registry.service';
import { NocoDBService } from '../nocodb/nocodb.service';
import { NocoRecord } from '../nocodb/nocodb.types';
import { SYSTEM_TABLES } from '../common/system-table-names';

describe('ResourceRegistryService resource links', () => {
  async function registry(field: NocoRecord, filter?: NocoRecord) {
    const rows: Record<string, NocoRecord[]> = {
      api_resources: [
        {
          id: 7,
          resource_name: 'inventory',
          table_name: 'inventory',
          enabled: true,
        },
      ],
      api_resource_fields: [
        {
          id: 1,
          source_field: 'Name',
          response_field: 'label',
          normalization: 'none',
          ...field,
        },
      ],
      api_resource_filters: filter
        ? [
            {
              id: 1,
              query_param: 'category',
              source_field: 'Category',
              required: true,
              allowed_values_json: '["Tools"]',
              ...filter,
            },
          ]
        : [],
    };
    const tableTitle = (name: string) =>
      SYSTEM_TABLES.has(name) ? `mw_${name}` : name;
    const module = await Test.createTestingModule({
      providers: [
        ResourceRegistryService,
        {
          provide: NocoDBService,
          useValue: {
            getTablePrefix: () => 'mw_',
            getTableByName: (name: string) =>
              Promise.resolve({ id: name, title: tableTitle(name) }),
            getTableMetadata: (id: string) =>
              Promise.resolve({
                id,
                title: tableTitle(id),
                fields: [{ title: 'Name' }, { title: 'Category' }],
              }),
            list: (id: string) => Promise.resolve({ list: rows[id] }),
          },
        },
      ],
    }).compile();
    return module.get(ResourceRegistryService);
  }

  it('resolves mappings and filters selected through belongs-to links without numeric IDs', async () => {
    const service = await registry(
      { resource: { id: 7, fields: { resource_name: 'inventory' } } },
      { resource: { id: '7', fields: { resource_name: 'inventory' } } },
    );
    await expect(service.resolve('inventory')).resolves.toMatchObject({
      fields: [{ source: 'Name', target: 'label', normalization: 'none' }],
      filters: [
        {
          parameter: 'category',
          source: 'Category',
          required: true,
          values: ['Tools'],
        },
      ],
    });
  });

  it.each([
    { resource: null, resource_id: 7 },
    { resource: { id: 999 } },
    { resource: [{ id: 7 }, { id: 8 }] },
    { resource: { id: 7 }, resource_id: 8 },
    { resource: { id: '7x' } },
  ])(
    'fails closed for missing, dangling, multiple or conflicting relations: %j',
    async (field) => {
      const service = await registry(field);
      await expect(service.resolve('inventory')).rejects.toMatchObject({
        status: 503,
      });
    },
  );
});
