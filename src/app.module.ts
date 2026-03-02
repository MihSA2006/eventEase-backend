import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    MongooseModule.forRoot('mongodb://admin:password123@localhost:27017/EspaceConnect?authSource=admin'),
    UserModule,
    AuthModule,
    ConfigModule.forRoot(
      {
        isGlobal: true
      }
    ),
  ],
})
export class AppModule {}