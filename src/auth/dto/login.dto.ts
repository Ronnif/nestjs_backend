import { IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @IsNotEmpty()
  @IsString()
  identifier: string; // Puede ser username o dni

  @IsNotEmpty()
  @IsString()
  password: string;
}