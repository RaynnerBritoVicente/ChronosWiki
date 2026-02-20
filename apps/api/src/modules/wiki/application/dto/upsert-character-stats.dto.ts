import { ApiProperty } from '@nestjs/swagger'
import { IsInt, Min, Max } from 'class-validator'

export class UpsertCharacterStatsDto {
  @ApiProperty({ example: 2, minimum: 1, maximum: 5, description: 'Força (FOR) — aptidão física e combate corpo a corpo' })
  @IsInt() @Min(1) @Max(5)
  forca!: number

  @ApiProperty({ example: 3, minimum: 1, maximum: 5, description: 'Agilidade (AGI) — velocidade, reflexos e furtividade' })
  @IsInt() @Min(1) @Max(5)
  agilidade!: number

  @ApiProperty({ example: 4, minimum: 1, maximum: 5, description: 'Inteligência (INT) — raciocínio, memória e conhecimento' })
  @IsInt() @Min(1) @Max(5)
  inteligencia!: number

  @ApiProperty({ example: 2, minimum: 1, maximum: 5, description: 'Vigor (VIG) — resistência física e pontos de vida' })
  @IsInt() @Min(1) @Max(5)
  vigor!: number

  @ApiProperty({ example: 4, minimum: 1, maximum: 5, description: 'Presença (PRE) — carisma, persuasão e liderança' })
  @IsInt() @Min(1) @Max(5)
  presenca!: number
}
