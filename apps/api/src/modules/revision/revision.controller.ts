import { Controller, Get, Post, Param, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { CampaignMemberGuard } from '../../common/guards/campaign-member.guard'
import { CurrentUser, RequestUser } from '../../common/decorators/current-user.decorator'
import { CurrentMember, RequestCampaignMember } from '../../common/decorators/current-member.decorator'
import { RevisionService } from './revision.service'

/**
 * Sub-recurso de páginas para histórico e rollback.
 * Base: /campaigns/:campaignId/pages/:pageSlug/revisions
 */
@ApiTags('Revisions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CampaignMemberGuard)
@Controller('campaigns/:campaignId/pages/:pageSlug/revisions')
export class RevisionController {
  constructor(private revisionService: RevisionService) {}

  // ─── GET /campaigns/:campaignId/pages/:pageSlug/revisions ─────────────────
  // Lista o histórico de revisões (sem conteúdo, para performance)
  @Get()
  findAll(
    @Param('campaignId') campaignId: string,
    @Param('pageSlug') pageSlug: string,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.revisionService.findAll(campaignId, pageSlug, member.role)
  }

  // ─── GET /campaigns/:campaignId/pages/:pageSlug/revisions/:revisionId ─────
  // Retorna revisão completa com conteúdo + conteúdo atual para diff
  @Get(':revisionId')
  findOne(
    @Param('campaignId') campaignId: string,
    @Param('pageSlug') pageSlug: string,
    @Param('revisionId') revisionId: string,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.revisionService.findOne(campaignId, pageSlug, revisionId, member.role)
  }

  // ─── POST /campaigns/:campaignId/pages/:pageSlug/revisions/:revisionId/rollback
  // Restaura a página para o conteúdo da revisão selecionada.
  // Salva snapshot do estado atual antes de sobrescrever — reversível.
  @Post(':revisionId/rollback')
  rollback(
    @Param('campaignId') campaignId: string,
    @Param('pageSlug') pageSlug: string,
    @Param('revisionId') revisionId: string,
    @CurrentUser() user: RequestUser,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.revisionService.rollback(
      campaignId,
      pageSlug,
      revisionId,
      user.id,
      member.role,
    )
  }
}
