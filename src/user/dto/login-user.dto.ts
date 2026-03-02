import { IsEmail, IsNotEmpty, MinLength } from "class-validator";

export class LoginUserDto {
  @IsEmail(
    {},
    {
      message: 'Email invalid'
    }
  )
  email: string;

  @IsNotEmpty()
  @MinLength(
    6,
    {
      message: 'Password too short'
    }
  )
  password: string;
}