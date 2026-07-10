import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { BlogModule } from './blog/blog.module';
import { UploadModule } from './upload/upload.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { HeroModule } from './hero/hero.module';
import { AdminModule } from './admin/admin.module';
import { AppController } from './app.controller';

@Module({
  controllers: [AppController],
  imports: [
    // Global config from .env
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // MongoDB connection
    MongooseModule.forRoot(process.env.MONGO_URL || '', {
      dbName: 'MksDB',
    }),

    // Rate limiting
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 minute
        limit: 30,  // 30 requests per minute globally
      },
    ]),

    // Feature modules
    AuthModule,
    AdminModule,
    BlogModule,
    UploadModule,
    AnalyticsModule,
    HeroModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule { }
