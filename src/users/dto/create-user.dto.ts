import { IsNotEmpty, MinLength, Matches, Length } from 'class-validator';

export class CreateUserDto {
  @IsNotEmpty()
  firstName!: string;

  @IsNotEmpty()
  lastName!: string;

  @IsNotEmpty()
  @Length(9, 9, { message: 'phone must be exactly 9 digits' })
  @Matches(/^\d{9}$/, { message: 'phone must contain only digits' })
  phone!: string;

  @IsNotEmpty()
  @Length(8, 8, { message: 'dni must be exactly 8 characters' })
  @Matches(/^\d{8}$/, { message: 'dni must contain only digits' })
  dni!: string;

  @MinLength(6)
  password!: string;
}