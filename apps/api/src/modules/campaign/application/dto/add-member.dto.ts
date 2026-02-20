import { ApiProperty } from '@nestjs/swagger'
import { IsEmail, IsEnum } from 'class-validator'
import { CampaignRole } from '@prisma/client'

export class AddMemberDto {
  @ApiProperty({ example: 'jogador1@chronos.dev', description: 'Email do usuário a convidar' })
  @IsEmail()
  email!: string

  @ApiProperty({ enum: CampaignRole, example: CampaignRole.PLAYER, description: 'Role na campanha' })
  @IsEnum(CampaignRole)
  role!: CampaignRole
}
