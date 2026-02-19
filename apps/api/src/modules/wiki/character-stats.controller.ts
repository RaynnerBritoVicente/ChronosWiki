import { Controller, Get, Put, Delete, Body, Param, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { CampaignMemberGuard } from '../../common/guards/campaign-member.guard'
import { CurrentUser, RequestUser } from '../../common/decorators/current-user.decorator'
import { CurrentMember, RequestCampaignMember } from '../../common/decorators/current-member.decorator'
import { CharacterStatsService } from './character-stats.service'
import { UpsertCharacterStatsDto } from './dto/upsert-character-stats.dto'

/**
 * Sub-recurso de páginas — gerencia a ficha de atributos (Ordem Paranormal).
 * Base: /campaigns/:campaignId/pages/:pageSlug/stats
 */
@ApiTags('Character Stats')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CampaignMemberGuard)
@Controller('campaigns/:campaignId/pages/:pageSlug/stats')
export class CharacterStatsController {
  constructor(private statsService: CharacterStatsService) {}

  // ─── GET /campaigns/:campaignId/pages/:pageSlug/stats ─────────────────────
  @Get()
  findOne(
    @Param('campaignId') campaignId: string,
    @Param('pageSlug') pageSlug: string,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.statsService.findByPage(campaignId, pageSlug, member.role)
  }

  // ─── PUT /campaigns/:campaignId/pages/:pageSlug/stats ─────────────────────
  // Cria ou atualiza (upsert) — idempotente
  @Put()
  upsert(
    @Param('campaignId') campaignId: string,
    @Param('pageSlug') pageSlug: string,
    @Body() dto: UpsertCharacterStatsDto,
    @CurrentUser() user: RequestUser,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.statsService.upsert(campaignId, pageSlug, dto, user.id, member.role)
  }

  // ─── DELETE /campaigns/:campaignId/pages/:pageSlug/stats ──────────────────
  @Delete()
  remove(
    @Param('campaignId') campaignId: string,
    @Param('pageSlug') pageSlug: string,
    @CurrentUser() user: RequestUser,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.statsService.remove(campaignId, pageSlug, user.id, member.role)
  }
}
