import { IsString, MinLength, MaxLength, Matches } from 'class-validator'

export class CreateTagDto {
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  name!: string

  /**
   * Cor em hexadecimal — ex: #6366f1
   * Padrão: roxo Chronos
   */
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, { message: 'Cor deve ser um hex válido, ex: #6366f1' })
  color!: string
}
