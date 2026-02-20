import { IsInt, Min, Max } from 'class-validator'

/**
 * Atributos base do sistema Ordem Paranormal.
 * Todos os valores entre 1 e 5 (escala padrão do sistema).
 */
export class UpsertCharacterStatsDto {
  @IsInt()
  @Min(1)
  @Max(5)
  forca!: number

  @IsInt()
  @Min(1)
  @Max(5)
  agilidade!: number

  @IsInt()
  @Min(1)
  @Max(5)
  inteligencia!: number

  @IsInt()
  @Min(1)
  @Max(5)
  vigor!: number

  @IsInt()
  @Min(1)
  @Max(5)
  presenca!: number
}
