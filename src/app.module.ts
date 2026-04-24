import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from '@nestjs/config';
import { error } from 'console';
import { UploadModule } from './upload/upload.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { CategoryModule } from './category/category.module';
import { VenueModule } from './venue/venue.module';
import { ReservationModule } from './reservation/reservation.module';
import { ScheduleModule } from '@nestjs/schedule';
import { AdminModule } from './admin/admin.module';
import { WebsocketModule } from './websocket/websocket.module';


const DB_URL = process.env.DB_URL;
if (!DB_URL) {
  throw new Error("DB_URL not defined")
}

@Module({
  imports: [
    MongooseModule.forRoot(DB_URL),
    UserModule,
    AuthModule,
    CategoryModule,
    VenueModule,
    ReservationModule,
    AdminModule,
    WebsocketModule,
    ScheduleModule.forRoot(),
    ConfigModule.forRoot(
      {
        isGlobal: true
      }
    ),
    UploadModule,
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/uploads',
    }),
  ],
})
export class AppModule {}