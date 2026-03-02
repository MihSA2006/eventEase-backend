import { IsEmail, IsNotEmpty, IsString, MinLength } from "class-validator";

export class CreateUserDto {
  @IsEmail(
    {},
    {
      message: 'Email invalid'
    }
  )
  email: string;

  @IsString(
    {
      message: 'Firstname invalid'
    }
  )
  firstname: string;

  @IsNotEmpty()
  @MinLength(
    6,
    {
      message: 'Password too short'
    }
  )
  password: string;
}