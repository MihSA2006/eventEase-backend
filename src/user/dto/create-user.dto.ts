// dto/create-user.dto.ts
import { IsEmail, IsNotEmpty, IsString, MinLength, IsEnum, IsOptional, IsPhoneNumber, Matches } from "class-validator";
import { UserRole } from "../schemas/user.schema";

export class CreateUserDto {
  @IsEmail(
    {},
    {
      message: 'Invalid email format'
    }
  )
  email: string;

  @IsString({
    message: 'Firstname must be a string'
  })
  @IsNotEmpty({
    message: 'Firstname is required'
  })
  firstname: string;

  @IsString({
    message: 'Name must be a string'
  })
  @IsNotEmpty({
    message: 'Name is required'
  })
  name: string;

  @IsString({
    message: 'Username must be a string'
  })
  @IsNotEmpty({
    message: 'Username is required'
  })
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: 'Username can only contain letters, numbers and underscores'
  })
  username: string;

  @IsNotEmpty()
  @MinLength(
    6,
    {
      message: 'Password must be at least 6 characters'
    }
  )
  password: string;

  @IsOptional()
  @IsString({
    message: 'User photo must be a string URL'
  })
  user_photo?: string | null;

  @IsString({
    message: 'Invalid phone number format'
  })
  phone_number: string;

  @IsOptional()
  @IsEnum(UserRole, {
    message: `Role must be either ${UserRole.USER} or ${UserRole.ADMIN}`
  })
  role?: UserRole;
}