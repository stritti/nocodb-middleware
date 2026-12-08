import { TableCatalogService } from './table-catalog.service';
import { NocoDBService } from './nocodb.service';

function serviceWith(prefix: string, titles: string[]) {
  const nocodb = {
    getTablePrefix: () => prefix,
    listTables: jest
      .fn()
      .mockResolvedValue(
        titles.map((title, index) => ({ id: `t${index}`, title })),
      ),
  };
  return new TableCatalogService(nocodb as unknown as NocoDBService);
}

describe('TableCatalogService', () => {
  it('hides renamed system tables by resolved identity', async () => {
    const nocodb = {
      getTablePrefix: () => 'app_',
      listTables: jest.fn().mockResolvedValue([
        {
          id: 'sys_fields',
          title: 'app_inventory',
          table_name: 'app_api_resource_fields',
        },
        { id: 'external', title: 'app_products', table_name: 'nc_products' },
      ]),
    };
    const service = new TableCatalogService(nocodb as unknown as NocoDBService);
    await expect(service.listExternalTables()).resolves.toEqual([
      { id: 'external', tableName: 'app_products', title: 'app_products' },
    ]);
  });

  it('never lists the resource registry, including with a table prefix', async () => {
    const service = serviceWith('app_', [
      'app_api_resources',
      'app_api_resource_fields',
      'app_api_resource_filters',
      'app_inventory',
    ]);
    await expect(service.listExternalTables()).resolves.toEqual([
      { id: 't3', tableName: 'app_inventory', title: 'app_inventory' },
    ]);
  });

  it('lists user tables by name and hides system tables', async () => {
    const service = serviceWith('', ['customers', 'users', 'roles', 'orders']);

    await expect(service.listExternalTables()).resolves.toEqual([
      { id: 't0', tableName: 'customers', title: 'customers' },
      { id: 't3', tableName: 'orders', title: 'orders' },
    ]);
  });

  it('preserves actual external table names while hiding prefixed system tables', async () => {
    const service = serviceWith('app_', [
      'app_customers',
      'app_users',
      'app_user_roles',
    ]);

    await expect(service.listExternalTables()).resolves.toEqual([
      { id: 't0', tableName: 'app_customers', title: 'app_customers' },
    ]);
  });

  it('lists names with spaces and hyphens, which permissions also accept', async () => {
    const service = serviceWith('', ['Customer Orders', 'sales-orders']);

    await expect(service.listExternalTables()).resolves.toEqual([
      { id: 't0', tableName: 'Customer Orders', title: 'Customer Orders' },
      { id: 't1', tableName: 'sales-orders', title: 'sales-orders' },
    ]);
  });

  it('omits tables whose name cannot be used for permissions', async () => {
    const service = serviceWith('', ['customers', 'Report "Q1"', 'a/b']);

    await expect(service.listExternalTables()).resolves.toEqual([
      { id: 't0', tableName: 'customers', title: 'customers' },
    ]);
  });

  it('includes external tables without the system prefix and keeps names distinct', async () => {
    const service = serviceWith('MW', [
      'TREE_INFO',
      'MWTREE_INFO',
      'MWusers',
      'users',
    ]);

    const tables = await service.listExternalTables();

    expect(tables.map((t) => t.tableName)).toEqual([
      'TREE_INFO',
      'MWTREE_INFO',
    ]);
  });

  it('skips malformed table entries', async () => {
    const nocodb = {
      getTablePrefix: () => '',
      listTables: jest
        .fn()
        .mockResolvedValue([{ id: 't0', title: 'ok' }, { id: 't1' }, null]),
    };
    const service = new TableCatalogService(nocodb as unknown as NocoDBService);

    await expect(service.listExternalTables()).resolves.toEqual([
      { id: 't0', tableName: 'ok', title: 'ok' },
    ]);
  });
});
