import { Controller, Get, Put, Delete, Body, Param, UseGuards, HttpCode, HttpStatus } from '@nestjs/common'
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger'
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard'
import { CampaignMemberGuard } from '../../../common/guards/campaign-member.guard'
import { CurrentUser, RequestUser } from '../../../common/decorators/current-user.decorator'
import { CurrentMember, RequestCampaignMember } from '../../../common/decorators/current-member.decorator'
import { CharacterStatsService } from '../application/character-stats.service'
import { UpsertCharacterStatsDto } from '../application/dto/upsert-character-stats.dto'

@ApiTags('Character Stats')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CampaignMemberGuard)
@Controller('campaigns/:campaignId/pages/:pageSlug/stats')
@ApiParam({ name: 'campaignId', description: 'UUID da campanha' })
@ApiParam({ name: 'pageSlug', description: 'Slug da página de personagem', example: 'marcos-vieira' })
export class CharacterStatsController {
  constructor(private statsService: CharacterStatsService) {}

  @Get()
  @ApiOperation({ summary: 'Buscar ficha de atributos', description: 'Retorna os atributos FOR/AGI/INT/VIG/PRE do personagem da página.' })
  @ApiResponse({ status: 200, description: 'Ficha de atributos do personagem.' })
  @ApiResponse({ status: 404, description: 'Página não encontrada ou sem ficha de personagem.' })
  findOne(@Param('campaignId') campaignId: string, @Param('pageSlug') pageSlug: string, @CurrentMember() member: RequestCampaignMember) {
    return this.statsService.findByPage(campaignId, pageSlug, member.role)
  }

  @Put()
  @ApiOperation({ summary: 'Criar ou atualizar ficha (upsert)', description: 'Idempotente — cria a ficha se não existir, atualiza se já existir. Todos os 5 atributos são obrigatórios (1–5).' })
  @ApiResponse({ status: 200, description: 'Ficha criada ou atualizada.' })
  @ApiResponse({ status: 403, description: 'PLAYER tentou editar página de outro autor.' })
  upsert(@Param('campaignId') campaignId: string, @Param('pageSlug') pageSlug: string, @Body() dto: UpsertCharacterStatsDto, @CurrentUser() user: RequestUser, @CurrentMember() member: RequestCampaignMember) {
    return this.statsService.upsert(campaignId, pageSlug, dto, user.id, member.role)
  }

  @Delete()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remover ficha de personagem', description: 'Remove os atributos sem deletar a página.' })
  @ApiResponse({ status: 200, description: '`{ deleted: true }`' })
  @ApiResponse({ status: 404, description: 'Página sem ficha de personagem.' })
  remove(@Param('campaignId') campaignId: string, @Param('pageSlug') pageSlug: string, @CurrentUser() user: RequestUser, @CurrentMember() member: RequestCampaignMember) {
    return this.statsService.remove(campaignId, pageSlug, user.id, member.role)
  }
}
