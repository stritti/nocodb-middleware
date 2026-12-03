import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { AppController } from './app.controller';
import { NocoDBModule } from './nocodb/nocodb.module';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { PermissionsModule } from './permissions/permissions.module';
import { DataModule } from './data/data.module';
import { TelemetryModule } from './tracing/telemetry.module';
import { PublicReadModule } from './public-read/public-read.module';
import { UserRateLimitGuard } from './nocodb/middleware/rate-limit.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    // Structured JSON logging via Pino; pretty-print in dev, JSON in production
    LoggerModule.forRoot({
      pinoHttp: {
        level:
          process.env.LOG_LEVEL ||
          (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
        transport:
          process.env.NODE_ENV !== 'production'
            ? {
                target: 'pino-pretty',
                options: { colorize: true, singleLine: true },
              }
            : undefined,
        redact: [
          'req.headers.authorization',
          'req.headers.cookie',
          // Defense in depth: NocoDB credentials inside logged Axios errors
          'err.config.headers["xc-token"]',
          'err.config.headers["xc-auth"]',
          '*.config.headers["xc-token"]',
          '*.config.headers["xc-auth"]',
        ],
        autoLogging: {
          ignore: (req) => req.url === '/health',
        },
      },
    }),
    TelemetryModule,
    NocoDBModule,
    AuthModule,
    HealthModule,
    PermissionsModule,
    DataModule,
    PublicReadModule,
  ],
  controllers: [AppController],
  providers: [
    // Every route requires a valid JWT unless marked with @Public().
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    // Per-user rate limit; must come after JwtAuthGuard so request.user is set.
    { provide: APP_GUARD, useFactory: () => new UserRateLimitGuard() },
  ],
})
export class AppModule {}
