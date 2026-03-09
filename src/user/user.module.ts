import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { User, UserSchema } from './schemas/user.schema';
import { UploadModule } from 'src/upload/upload.module';

@Module({
  imports: [
    // Enregistre le schéma User dans MongooseModule
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema }
    ]),
    UploadModule,
  ],
  controllers: [UserController],
  providers: [UserService],
})
export class UserModule {}