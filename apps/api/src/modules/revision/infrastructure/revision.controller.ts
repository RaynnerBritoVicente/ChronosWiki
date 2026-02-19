import { Controller, Get, Post, Param, UseGuards, HttpCode, HttpStatus } from '@nestjs/common'
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger'
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard'
import { CampaignMemberGuard } from '../../../common/guards/campaign-member.guard'
import { CurrentUser, RequestUser } from '../../../common/decorators/current-user.decorator'
import { CurrentMember, RequestCampaignMember } from '../../../common/decorators/current-member.decorator'
import { RevisionService } from '../application/revision.service'

@ApiTags('Revisions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CampaignMemberGuard)
@Controller('campaigns/:campaignId/pages/:pageSlug/revisions')
@ApiParam({ name: 'campaignId', description: 'UUID da campanha' })
@ApiParam({ name: 'pageSlug', description: 'Slug da página', example: 'marcos-vieira' })
export class RevisionController {
  constructor(private revisionService: RevisionService) {}

  @Get()
  @ApiOperation({ summary: 'Listar histórico de revisões', description: 'Retorna metadados das revisões em ordem decrescente (sem o conteúdo). Use GET /:revisionId para o diff completo.' })
  @ApiResponse({ status: 200, description: 'Array de revisões com autor e data.' })
  findAll(@Param('campaignId') campaignId: string, @Param('pageSlug') pageSlug: string, @CurrentMember() member: RequestCampaignMember) {
    return this.revisionService.findAll(campaignId, pageSlug, member.role)
  }

  @Get(':revisionId')
  @ApiOperation({ summary: 'Buscar revisão com conteúdo completo', description: 'Retorna o conteúdo da revisão **mais** o `currentTitle` e `currentContent` da página atual — prontos para montar um diff.' })
  @ApiParam({ name: 'revisionId', description: 'UUID da revisão' })
  @ApiResponse({ status: 200, description: 'Revisão completa com campos de diff.' })
  @ApiResponse({ status: 404, description: 'Revisão não encontrada.' })
  findOne(@Param('campaignId') campaignId: string, @Param('pageSlug') pageSlug: string, @Param('revisionId') revisionId: string, @CurrentMember() member: RequestCampaignMember) {
    return this.revisionService.findOne(campaignId, pageSlug, revisionId, member.role)
  }

  @Post(':revisionId/rollback')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Fazer rollback para uma revisão', description: 'Restaura título e conteúdo da página para o snapshot selecionado. Antes de sobrescrever, salva automaticamente um snapshot do estado atual — o rollback é sempre reversível. Resincroniza PageLinks.' })
  @ApiParam({ name: 'revisionId', description: 'UUID da revisão alvo' })
  @ApiResponse({ status: 200, description: 'Página restaurada com conteúdo completo.' })
  @ApiResponse({ status: 403, description: 'Apenas o autor ou o MASTER podem fazer rollback.' })
  rollback(@Param('campaignId') campaignId: string, @Param('pageSlug') pageSlug: string, @Param('revisionId') revisionId: string, @CurrentUser() user: RequestUser, @CurrentMember() member: RequestCampaignMember) {
    return this.revisionService.rollback(campaignId, pageSlug, revisionId, user.id, member.role)
  }
}
