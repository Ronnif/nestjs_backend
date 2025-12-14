import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class DeleteImageDto {
  @ApiProperty({ example: 'profile-pictures/1696791234567-image.jpg' })
  @IsNotEmpty()
  @IsString()
  blobName: string;
}