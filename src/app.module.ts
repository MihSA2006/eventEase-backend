import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserModule } from './user/user.module';

@Module({
  imports: [
    MongooseModule.forRoot('mongodb://admin:password123@localhost:27017/EspaceConnect?authSource=admin'),
    UserModule,
  ],
})
export class AppModule {}