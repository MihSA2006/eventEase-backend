import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from '@nestjs/config';
import { error } from 'console';


const DB_URL = process.env.DB_URL;
if (!DB_URL) {
  throw new Error("DB_URL not defined")
}

@Module({
  imports: [
    MongooseModule.forRoot(DB_URL),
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