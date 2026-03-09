// dto/update-user.dto.ts
import { PartialType } from '@nestjs/mapped-types';
import { CreateUserDto } from './create-user.dto';
import { IsOptional, IsString, IsPhoneNumber, IsEnum, Matches } from 'class-validator';
import { UserRole } from '../schemas/user.schema';

// PartialType rend tous les champs optionnels
export class UpdateUserDto extends PartialType(CreateUserDto) {
  @IsOptional()
  @IsString({
    message: 'Firstname must be a string'
  })
  firstname?: string;

  @IsOptional()
  @IsString({
    message: 'Name must be a string'
  })
  name?: string;

  @IsOptional()
  @IsString({
    message: 'Username must be a string'
  })
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: 'Username can only contain letters, numbers and underscores'
  })
  username?: string;

  @IsOptional()
  @IsString({
    message: 'User photo must be a string URL'
  })
  user_photo?: string | null;

  @IsOptional()
  @IsString({
    message: 'Invalid phone number format'
  })
  phone_number?: string;

  @IsOptional()
  @IsEnum(UserRole, {
    message: `Role must be either ${UserRole.USER} or ${UserRole.ADMIN}`
  })
  role?: UserRole;
}