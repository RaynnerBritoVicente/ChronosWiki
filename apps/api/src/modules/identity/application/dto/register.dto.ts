import { ApiProperty } from '@nestjs/swagger'
import { IsEmail, IsString, MinLength, MaxLength } from 'class-validator'

export class RegisterDto {
  @ApiProperty({ example: 'mestre@chronos.dev', description: 'Email único do usuário' })
  @IsEmail()
  email!: string

  @ApiProperty({ example: 'chronos123', minLength: 8, maxLength: 72, description: 'Senha com no mínimo 8 caracteres' })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string

  @ApiProperty({ example: 'Rafael (Mestre)', minLength: 2, maxLength: 50, description: 'Nome exibido no perfil' })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  displayName!: string
}
