import { ApiProperty } from '@nestjs/swagger'
import { IsString, MinLength, MaxLength, Matches } from 'class-validator'

export class CreateTagDto {
  @ApiProperty({ example: 'NPC', minLength: 1, maxLength: 40, description: 'Nome da tag' })
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  name!: string

  @ApiProperty({ example: '#f59e0b', description: 'Cor em hexadecimal (#rrggbb)' })
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, { message: 'Cor deve ser um hex válido, ex: #6366f1' })
  color!: string
}
