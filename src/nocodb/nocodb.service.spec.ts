import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { NocoDBService, TABLE_LIST_CACHE_TTL_MS } from './nocodb.service';
import { Logger } from '@nestjs/common';
import { AxiosError } from 'axios';
import { NocoDBException } from './exceptions/nocodb.exception';
import { PermissionsService } from '../permissions/permissions.service';

describe('NocoDBService', () => {
  let service: NocoDBService;
  let permissions: PermissionsService;
  let configService: ConfigService;
  let mockHttpClient: any;

  beforeEach(async () => {
    mockHttpClient = {
      post: jest.fn(),
      get: jest.fn(),
      patch: jest.fn(),
      delete: jest.fn(),
      defaults: { baseURL: 'http://test-url' },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NocoDBService,
        PermissionsService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              const config: Record<string, string> = {
                'nocodb.apiUrl': 'http://localhost:8080',
                'nocodb.apiToken': 'test-token',
                'nocodb.baseId': 'test-base-id',
                'nocodb.tablePrefix': 'nc_',
              };
              return config[key];
            }),
          },
        },
      ],
    }).compile();

    service = module.get<NocoDBService>(NocoDBService);
    permissions = module.get<PermissionsService>(PermissionsService);
    configService = module.get<ConfigService>(ConfigService);

    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});

    await service.onModuleInit();

    // Inject mock HTTP client so tests don't make real HTTP calls
    (service as any).httpClient = mockHttpClient;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should initialize with config', () => {
    expect(configService.get).toHaveBeenCalledWith('nocodb.apiUrl');
    expect(configService.get).toHaveBeenCalledWith('nocodb.apiToken');
  });

  it('should return correct base ID', () => {
    expect(service.getBaseId()).toBe('test-base-id');
  });

  it('should return correct table prefix', () => {
    expect(service.getTablePrefix()).toBe('nc_');
  });

  const DATA = '/api/v3/data/test-base-id/t1';
  const META = '/api/v3/meta/bases/test-base-id';

  function axiosError(status: number) {
    return new AxiosError(
      `Request failed with status code ${status}`,
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      { status, data: {} } as never,
    );
  }

  describe('create', () => {
    it('wraps the data in fields and returns the record flat', async () => {
      mockHttpClient.post.mockResolvedValue({
        data: { records: [{ id: 5, fields: { name: 'Alice' } }] },
      });

      await expect(service.create('t1', { name: 'Alice' })).resolves.toEqual({
        id: 5,
        name: 'Alice',
      });
      expect(mockHttpClient.post).toHaveBeenCalledWith(`${DATA}/records`, {
        fields: { name: 'Alice' },
      });
    });
  });

  describe('read', () => {
    it('reads a record and returns it flat', async () => {
      mockHttpClient.get.mockResolvedValue({
        data: { id: 1, fields: { name: 'Alice' } },
      });

      await expect(service.read('t1', 1)).resolves.toEqual({
        id: 1,
        name: 'Alice',
      });
      expect(mockHttpClient.get).toHaveBeenCalledWith(`${DATA}/records/1`, {
        params: {},
      });
    });

    it('passes requested fields', async () => {
      mockHttpClient.get.mockResolvedValue({ data: { id: 1, fields: {} } });

      await service.read('t1', 1, { fields: ['name', 'age'] });

      expect(mockHttpClient.get).toHaveBeenCalledWith(`${DATA}/records/1`, {
        params: { fields: 'name,age' },
      });
    });

    it('returns null for a missing record', async () => {
      mockHttpClient.get.mockRejectedValue(axiosError(404));

      await expect(service.read('t1', 99)).resolves.toBeNull();
    });

    it('rethrows other errors', async () => {
      mockHttpClient.get.mockRejectedValue(axiosError(500));

      await expect(service.read('t1', 1)).rejects.toBeInstanceOf(AxiosError);
    });
  });

  describe('update', () => {
    it('patches the collection with id and fields', async () => {
      mockHttpClient.patch.mockResolvedValue({
        data: { records: [{ id: 1, fields: { name: 'Bob' } }] },
      });

      await expect(service.update('t1', 1, { name: 'Bob' })).resolves.toEqual({
        id: 1,
        name: 'Bob',
      });
      expect(mockHttpClient.patch).toHaveBeenCalledWith(`${DATA}/records`, {
        id: 1,
        fields: { name: 'Bob' },
      });
    });

    it('throws a 404 NocoDBException for a missing record', async () => {
      mockHttpClient.patch.mockRejectedValue(axiosError(404));

      const error = await service
        .update('t1', 99, { name: 'x' })
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(NocoDBException);
      expect((error as NocoDBException).getStatus()).toBe(404);
    });
  });

  describe('delete', () => {
    it('deletes by id in the request body', async () => {
      mockHttpClient.delete.mockResolvedValue({ data: {} });

      await service.delete('t1', 1);

      expect(mockHttpClient.delete).toHaveBeenCalledWith(`${DATA}/records`, {
        data: { id: 1 },
      });
    });

    it('throws a 404 NocoDBException for a missing record', async () => {
      mockHttpClient.delete.mockRejectedValue(axiosError(404));

      await expect(service.delete('t1', 99)).rejects.toBeInstanceOf(
        NocoDBException,
      );
    });
  });

  describe('list', () => {
    it('sends v3 page pagination when a page is explicitly requested', async () => {
      mockHttpClient.get.mockResolvedValue({ data: { records: [] } });

      await service.list('t1', { limit: 10, page: 2 });

      expect(mockHttpClient.get).toHaveBeenCalledWith(`${DATA}/records`, {
        params: { page: '2', pageSize: '10' },
      });
    });

    it('passes where, JSON sort, fields and offset paging', async () => {
      mockHttpClient.get.mockResolvedValue({
        data: { records: [{ id: 1, fields: { name: 'Alice' } }] },
      });

      const result = await service.list('t1', {
        where: '(name,eq,"Alice")',
        sort: '-age,id',
        fields: ['name'],
        limit: 10,
        offset: 20,
      });

      expect(result).toEqual({ list: [{ id: 1, name: 'Alice' }] });
      expect(mockHttpClient.get).toHaveBeenCalledWith(`${DATA}/records`, {
        params: {
          where: '(name,eq,"Alice")',
          sort: JSON.stringify([
            { field: 'age', direction: 'desc' },
            { field: 'Id', direction: 'asc' },
          ]),
          fields: 'name',
          limit: '10',
          offset: '20',
        },
      });
    });

    it('adds the total count with withCount', async () => {
      mockHttpClient.get
        .mockResolvedValueOnce({ data: { records: [] } })
        .mockResolvedValueOnce({ data: { count: 42 } });

      const result = await service.list('t1', {
        where: '(a,eq,1)',
        limit: 5,
        withCount: true,
      });

      expect(result.pageInfo).toEqual({ totalRows: 42, pageSize: 5 });
      expect(mockHttpClient.get).toHaveBeenLastCalledWith(`${DATA}/count`, {
        params: { where: '(a,eq,1)' },
      });
    });
  });

  describe('listAll', () => {
    it('loads pages until a page is not full', async () => {
      mockHttpClient.get
        .mockResolvedValueOnce({
          data: { records: [{ id: 1 }, { id: 2 }] },
        })
        .mockResolvedValueOnce({ data: { records: [{ id: 3 }] } });

      const all = await service.listAll('t1', { where: '(a,eq,1)' }, 2);

      expect(all.map((r) => r.id)).toEqual([1, 2, 3]);
      expect(mockHttpClient.get).toHaveBeenNthCalledWith(2, `${DATA}/records`, {
        params: { where: '(a,eq,1)', limit: '2', offset: '2' },
      });
    });
  });

  describe('count', () => {
    it.each([
      undefined,
      null,
      '',
      true,
      -1,
      1.5,
      'invalid',
      '9007199254740992',
    ])(
      'rejects an invalid upstream count (%s) instead of reporting an empty table',
      async (count) => {
        mockHttpClient.get.mockResolvedValue({ data: { count } });

        await expect(service.count('t1')).rejects.toMatchObject({
          status: 502,
        });
      },
    );

    it.each([0, '0', 42, '42'])(
      'preserves valid NocoDB counts (%s)',
      async (count) => {
        mockHttpClient.get.mockResolvedValue({ data: { count } });

        await expect(service.count('t1')).resolves.toBe(Number(count));
      },
    );
  });

  describe('findOne', () => {
    it('returns the first record or null', async () => {
      mockHttpClient.get
        .mockResolvedValueOnce({ data: { records: [{ id: 7, fields: {} }] } })
        .mockResolvedValueOnce({ data: { records: [] } });

      await expect(service.findOne('t1', '(a,eq,1)')).resolves.toEqual({
        id: 7,
      });
      await expect(service.findOne('t1', '(a,eq,2)')).resolves.toBeNull();
    });
  });

  describe('meta API', () => {
    it('reads table metadata from the base', async () => {
      mockHttpClient.get.mockResolvedValue({
        data: { id: 't1', title: 'users', fields: [] },
      });

      await service.getTableMetadata('t1');

      expect(mockHttpClient.get).toHaveBeenCalledWith(`${META}/tables/t1`);
    });

    it('lists the tables of the base', async () => {
      mockHttpClient.get.mockResolvedValue({
        data: { list: [{ id: 't1', title: 'users' }] },
      });

      await expect(service.listBaseTables()).resolves.toEqual([
        { id: 't1', title: 'users' },
      ]);
      expect(mockHttpClient.get).toHaveBeenCalledWith(`${META}/tables`);
    });

    it('finds tables by prefixed title', async () => {
      mockHttpClient.get.mockResolvedValue({
        data: {
          list: [
            { id: 't1', title: 'nc_users' },
            { id: 't2', title: 'users' },
          ],
        },
      });

      await expect(service.getTableByName('users')).resolves.toEqual({
        id: 't1',
        title: 'nc_users',
      });
      await expect(service.tableExists('missing')).resolves.toBe(false);
    });

    it.each(['TREE_INFO', 'nc_orders'])(
      'resolves external table %s by its exact title despite the system prefix',
      async (name) => {
        mockHttpClient.get.mockResolvedValue({
          data: {
            list: [
              { id: 'prefixed', title: `nc_${name}` },
              { id: 'external', title: name },
            ],
          },
        });

        await expect(service.getTableByName(name)).resolves.toEqual({
          id: 'external',
          title: name,
        });
      },
    );

    it('does not silently resolve an external table to a prefixed namesake', async () => {
      mockHttpClient.get.mockResolvedValue({
        data: { list: [{ id: 'other', title: 'nc_TREE_INFO' }] },
      });

      await expect(service.getTableByName('TREE_INFO')).resolves.toBeNull();
    });

    it('falls back to the physical table name of older NocoDB versions', async () => {
      mockHttpClient.get.mockResolvedValue({
        data: { list: [{ id: 't3', title: 'Users', table_name: 'nc_users' }] },
      });

      await expect(service.getTableByName('users')).resolves.toEqual(
        expect.objectContaining({ id: 't3' }),
      );
    });

    it.each([
      [
        'prefixed titles',
        [
          { id: 'roles', title: 'nc_roles' },
          { id: 'permissions', title: 'nc_table_permissions' },
        ],
      ],
      [
        'physical names',
        [
          { id: 'roles', title: 'Roles', table_name: 'nc_roles' },
          {
            id: 'permissions',
            title: 'Permissions',
            table_name: 'nc_table_permissions',
          },
        ],
      ],
    ])(
      'uses one fresh catalog per anonymous check with %s',
      async (_name, tables) => {
        let canRead = true;
        mockHttpClient.get.mockImplementation((path: string) => {
          const responses: Record<string, unknown> = {
            [`${META}/tables`]: { list: tables },
            '/api/v3/data/test-base-id/roles/records': {
              records: [{ id: 7, fields: { role_name: 'anonymous' } }],
            },
            '/api/v3/data/test-base-id/permissions/records': {
              records: [
                {
                  id: 1,
                  fields: {
                    role_id: 7,
                    table_name: 'orders',
                    can_read: canRead,
                  },
                },
              ],
            },
          };
          if (!(path in responses))
            return Promise.reject(new Error(`Unexpected request: ${path}`));
          return Promise.resolve({ data: responses[path] });
        });

        await expect(permissions.canAnonymousRead('orders')).resolves.toBe(
          true,
        );
        expect(
          mockHttpClient.get.mock.calls.filter(
            ([path]: [string]) => path === `${META}/tables`,
          ),
        ).toHaveLength(1);

        canRead = false;
        await expect(permissions.canAnonymousRead('orders')).resolves.toBe(
          false,
        );
        expect(
          mockHttpClient.get.mock.calls.filter(
            ([path]: [string]) => path === `${META}/tables`,
          ),
        ).toHaveLength(2);
      },
    );

    it('creates tables titled with the prefixed name', async () => {
      mockHttpClient.post.mockResolvedValue({ data: { id: 'new' } });

      await service.createTable('users', 'Users', [
        { title: 'username', type: 'SingleLineText' },
      ]);

      expect(mockHttpClient.post).toHaveBeenCalledWith(`${META}/tables`, {
        title: 'nc_users',
        description: 'Users',
        fields: [{ title: 'username', type: 'SingleLineText' }],
      });
    });

    it('creates external tables without applying the system prefix', async () => {
      mockHttpClient.post.mockResolvedValue({ data: { id: 'new' } });

      await service.createTable('TREE_INFO', 'Tree information', [
        { title: 'Name', type: 'SingleLineText' },
      ]);

      expect(mockHttpClient.post).toHaveBeenCalledWith(`${META}/tables`, {
        title: 'TREE_INFO',
        description: 'Tree information',
        fields: [{ title: 'Name', type: 'SingleLineText' }],
      });
    });

    it('creates fields', async () => {
      mockHttpClient.post.mockResolvedValue({ data: { id: 'f1' } });

      await service.createColumn('t1', { title: 'email', type: 'Email' });

      expect(mockHttpClient.post).toHaveBeenCalledWith(
        `${META}/tables/t1/fields`,
        {
          title: 'email',
          type: 'Email',
        },
      );
    });

    it('reuses the table list for lookups within the cache TTL', async () => {
      mockHttpClient.get.mockResolvedValue({
        data: { list: [{ id: 't1', title: 'nc_users' }] },
      });

      await service.getTableByName('users');
      await service.getTableByName('roles');
      await Promise.all([
        service.getTableByName('users'),
        service.getTableByName('users'),
      ]);

      expect(mockHttpClient.get).toHaveBeenCalledTimes(1);
    });

    it('reloads the table list after the TTL and after creating a table', async () => {
      const now = jest.spyOn(Date, 'now').mockReturnValue(1_000);
      mockHttpClient.get.mockResolvedValue({ data: { list: [] } });
      mockHttpClient.post.mockResolvedValue({ data: { id: 'new' } });

      await service.getTableByName('users');
      now.mockReturnValue(1_000 + TABLE_LIST_CACHE_TTL_MS + 1);
      await service.getTableByName('users');
      expect(mockHttpClient.get).toHaveBeenCalledTimes(2);

      await service.createTable('users', 'Users');
      await service.getTableByName('users');
      expect(mockHttpClient.get).toHaveBeenCalledTimes(3);
    });

    it('does not cache a failed table list request', async () => {
      mockHttpClient.get
        .mockRejectedValueOnce(new Error('boom'))
        .mockResolvedValueOnce({
          data: { list: [{ id: 't1', title: 'nc_users' }] },
        });

      await expect(service.getTableByName('users')).rejects.toThrow('boom');
      await expect(service.getTableByName('users')).resolves.toEqual(
        expect.objectContaining({ id: 't1' }),
      );
    });

    it('propagates meta API errors', async () => {
      mockHttpClient.get.mockRejectedValue(new Error('boom'));

      await expect(service.getTableByName('users')).rejects.toThrow('boom');
    });
  });

  describe('Rate Limiting', () => {
    afterEach(() => {
      jest.useRealTimers();
    });

    it('should allow first request to proceed immediately and space subsequent requests by minRequestInterval', async () => {
      jest.useFakeTimers();

      mockHttpClient.post.mockResolvedValue({
        data: { records: [{ id: 1, fields: {} }] },
      });

      const p1 = service.create('t1', {});
      const p2 = service.create('t1', {});

      // First request fires immediately (no delay needed when idle);
      // second is serialized behind it and waits minRequestInterval (200 ms).
      // Advancing by < 200 ms flushes microtasks so p1 runs, but p2 is still queued.
      await jest.advanceTimersByTimeAsync(100);
      expect(mockHttpClient.post).toHaveBeenCalledTimes(1);

      // Advance past the full minRequestInterval — p2 fires now.
      await jest.advanceTimersByTimeAsync(100);
      expect(mockHttpClient.post).toHaveBeenCalledTimes(2);

      await Promise.all([p1, p2]);
    });
  });

  describe('without TelemetryService', () => {
    it('should execute CRUD operations successfully when TelemetryService is not injected', async () => {
      const v3Record = { id: 1, fields: { name: 'Test' } };
      const flat = { id: 1, name: 'Test' };
      mockHttpClient.post.mockResolvedValue({ data: { records: [v3Record] } });
      mockHttpClient.get.mockResolvedValue({ data: v3Record });
      mockHttpClient.patch.mockResolvedValue({ data: { records: [v3Record] } });
      mockHttpClient.delete.mockResolvedValue({});

      // All CRUD methods delegate to this.trace() which falls back to direct fn() call
      await expect(service.create('t1', { name: 'Test' })).resolves.toEqual(
        flat,
      );
      await expect(service.read('t1', 1)).resolves.toEqual(flat);
      await expect(service.update('t1', 1, { name: 'Test' })).resolves.toEqual(
        flat,
      );
      await expect(service.delete('t1', 1)).resolves.toBeUndefined();
    });
  });

  describe('onModuleInit error handling', () => {
    it('should throw when apiUrl is missing', async () => {
      const moduleRef = await Test.createTestingModule({
        providers: [
          NocoDBService,
          {
            provide: ConfigService,
            useValue: {
              get: jest.fn((key: string) => {
                const config: Record<string, string> = {
                  'nocodb.apiToken': 'test-token',
                  'nocodb.baseId': 'test-base-id',
                  'nocodb.tablePrefix': '',
                };
                return config[key];
              }),
            },
          },
        ],
      }).compile();
      const svc = moduleRef.get<NocoDBService>(NocoDBService);
      expect(() => svc.onModuleInit()).toThrow('NocoDB configuration missing');
    });

    it('should throw when baseId is missing', async () => {
      const moduleRef = await Test.createTestingModule({
        providers: [
          NocoDBService,
          {
            provide: ConfigService,
            useValue: {
              get: jest.fn((key: string) => {
                const config: Record<string, string | undefined> = {
                  'nocodb.apiUrl': 'http://localhost:8080',
                  'nocodb.apiToken': 'test-token',
                  'nocodb.baseId': undefined,
                  'nocodb.tablePrefix': '',
                };
                return config[key];
              }),
            },
          },
        ],
      }).compile();
      const svc = moduleRef.get<NocoDBService>(NocoDBService);
      expect(() => svc.onModuleInit()).toThrow('NocoDB BASE_ID missing');
    });
  });

  it('exposes the http client', () => {
    expect(service.getHttpClient()).toBe(mockHttpClient);
  });
});
