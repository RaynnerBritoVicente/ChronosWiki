import { ApiProperty } from '@nestjs/swagger'
import { IsEmail, IsString } from 'class-validator'

export class LoginDto {
  @ApiProperty({ example: 'mestre@chronos.dev' })
  @IsEmail()
  email!: string

  @ApiProperty({ example: 'chronos123' })
  @IsString()
  password!: string
}
