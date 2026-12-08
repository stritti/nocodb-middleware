import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AppModule } from './../src/app.module';
import request from 'supertest';
import { NocoDBService } from '../src/nocodb/nocodb.service';
import { NocoFieldDefinition, NocoFieldMeta } from '../src/nocodb/nocodb.types';
// The examples controller is a demo endpoint and not mounted in AppModule;
// it is registered here only to exercise validation and sanitization.
import { ExamplesModule } from '../src/examples/examples.module';

describe('AppController (e2e)', () => {
  let app: INestApplication;
  let validToken: string;

  beforeAll(() => {
    process.env.JWT_SECRET ??= 'test-jwt-secret-for-app-e2e-tests-2026';
    process.env.NOCODB_API_URL ??= 'http://localhost:8080';
    process.env.NOCODB_API_TOKEN ??= 'test-nocodb-token';
    process.env.NOCODB_BASE_ID ??= 'test-base-id';

    const jwtService = new JwtService({
      secret: process.env.JWT_SECRET,
    });

    validToken = jwtService.sign({
      sub: 1,
      role: 'user',
      // PermissionsGuard grants access via scope or NocoDB table permissions
      scope: 'roles:create',
    });
  });

  beforeEach(async () => {
    const metadataFields = new Map<string, NocoFieldMeta[]>();
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule, ExamplesModule],
    })
      .overrideProvider(NocoDBService)
      .useValue({
        getTablePrefix: jest.fn().mockReturnValue(''),
        getBaseId: jest.fn().mockReturnValue('test-base-id'),
        getTableByName: jest.fn((name: string) =>
          Promise.resolve({ id: `id_${name}`, title: name }),
        ),
        getTableMetadata: jest.fn((tableId: string) =>
          Promise.resolve({
            columns: [
              { column_name: 'user' },
              { column_name: 'role' },
              { column_name: 'username' },
              { column_name: 'email' },
              { column_name: 'password_hash' },
              { column_name: 'is_active' },
              { column_name: 'role_name' },
              { column_name: 'description' },
              { column_name: 'is_system_role' },
            ],
            fields: metadataFields.get(tableId) ?? [],
          }),
        ),
        createTable: jest.fn().mockResolvedValue({ id: 'new-table-id' }),
        createColumn: jest.fn((tableId: string, field: NocoFieldDefinition) => {
          const id = `id_${tableId}_${field.title}`;
          const relatedTableId = field.options?.related_table_id;

          if (
            field.type === 'LinkToAnotherRecord' &&
            field.options?.relation_type === 'hm' &&
            typeof relatedTableId === 'string'
          ) {
            metadataFields.set(tableId, [
              ...(metadataFields.get(tableId) ?? []),
              { id, ...field },
            ]);
            metadataFields.set(relatedTableId, [
              ...(metadataFields.get(relatedTableId) ?? []),
              {
                id: `${id}_resource`,
                title: 'resource',
                type: 'LinkToAnotherRecord',
                options: {
                  relation_type: 'bt',
                  related_table_id: tableId,
                },
              },
            ]);
          }

          return Promise.resolve({ id });
        }),
        list: jest.fn().mockResolvedValue({ list: [{ id: 1 }] }),
        listAll: jest.fn().mockResolvedValue([]),
        findOne: jest.fn().mockResolvedValue(null),
        // Echo the persisted payload so tests can assert what was stored
        create: jest.fn((_tableId: string, data: object) =>
          Promise.resolve({ id: 1, ...data }),
        ),
        update: jest.fn().mockResolvedValue({ id: 1 }),
        read: jest.fn().mockResolvedValue({
          id: 1,
          username: 'test-user',
          is_active: true,
        }),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app?.close();
  });

  describe('/ (GET)', () => {
    it('should return the API info', () => {
      return request(app.getHttpServer())
        .get('/')
        .expect(200)
        .expect(({ body }) => {
          expect(body).toEqual(
            expect.objectContaining({
              name: 'NocoDB Middleware API',
              version: expect.any(String),
            }),
          );
        });
    });
  });

  describe('/admin/permissions/roles (Authenticated)', () => {
    it('should return 401 without auth token', () => {
      return request(app.getHttpServer())
        .get('/admin/permissions/roles')
        .expect(401);
    });
  });

  describe('Validation', () => {
    it('should reject invalid POST data', () => {
      return request(app.getHttpServer())
        .post('/admin/permissions/roles')
        .send({ invalid: 'data' })
        .expect(401);
    });
  });

  describe('XSS Sanitization', () => {
    it('should strip HTML from title when creating an example', () => {
      const xssPayload = {
        title: '<script>alert("xss")</script>Hello',
      };

      return request(app.getHttpServer())
        .post('/examples')
        .set('Authorization', `Bearer ${validToken}`)
        .send(xssPayload)
        .expect(201)
        .expect(({ body }) => {
          expect(body.title).toBe('Hello');
        });
    });

    it('should reject empty title', () => {
      return request(app.getHttpServer())
        .post('/examples')
        .set('Authorization', `Bearer ${validToken}`)
        .send({ title: '' })
        .expect(400);
    });

    it('should reject title that is too long', () => {
      const longTitle = 'a'.repeat(101);
      return request(app.getHttpServer())
        .post('/examples')
        .set('Authorization', `Bearer ${validToken}`)
        .send({ title: longTitle })
        .expect(400);
    });

    it('should strip XSS from role description', () => {
      const xssPayload = {
        roleName: 'test-role',
        description: '<img src=x onerror=alert(1)>Role description',
      };

      return request(app.getHttpServer())
        .post('/admin/permissions/roles')
        .set('Authorization', `Bearer ${validToken}`)
        .send(xssPayload)
        .expect(201)
        .expect(({ body }) => {
          expect(body.description).toBe('Role description');
        });
    });
  });
});
