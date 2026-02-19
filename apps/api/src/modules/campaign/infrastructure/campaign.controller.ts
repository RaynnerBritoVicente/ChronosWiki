import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, HttpCode, HttpStatus } from '@nestjs/common'
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger'
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard'
import { CurrentUser, RequestUser } from '../../../common/decorators/current-user.decorator'
import { CampaignService } from '../application/campaign.service'
import { CreateCampaignDto } from '../application/dto/create-campaign.dto'
import { UpdateCampaignDto } from '../application/dto/update-campaign.dto'
import { AddMemberDto } from '../application/dto/add-member.dto'

@ApiTags('Campaigns')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('campaigns')
export class CampaignController {
  constructor(private campaignService: CampaignService) {}

  @Get()
  @ApiOperation({ summary: 'Listar campanhas do usuário', description: 'Retorna todas as campanhas onde o usuário autenticado é membro (MASTER ou PLAYER), com seu role em cada uma.' })
  @ApiResponse({ status: 200, description: 'Lista de campanhas com contadores de páginas e membros.' })
  findAll(@CurrentUser() user: RequestUser) {
    return this.campaignService.findAllByUser(user.id)
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Buscar campanha por slug', description: 'Retorna a campanha com membros detalhados. Apenas membros têm acesso.' })
  @ApiParam({ name: 'slug', example: 'ordem-paranormal-prime' })
  @ApiResponse({ status: 200, description: 'Campanha encontrada com lista de membros.' })
  @ApiResponse({ status: 403, description: 'Usuário não é membro desta campanha.' })
  @ApiResponse({ status: 404, description: 'Campanha não encontrada.' })
  findOne(@Param('slug') slug: string, @CurrentUser() user: RequestUser) {
    return this.campaignService.findBySlug(slug, user.id)
  }

  @Post()
  @ApiOperation({ summary: 'Criar campanha', description: 'O usuário criador é automaticamente adicionado como MASTER.' })
  @ApiResponse({ status: 201, description: 'Campanha criada.' })
  @ApiResponse({ status: 409, description: 'Slug já existe (gerado com sufixo automático se não fornecido).' })
  create(@Body() dto: CreateCampaignDto, @CurrentUser() user: RequestUser) {
    return this.campaignService.create(dto, user.id)
  }

  @Patch(':campaignId')
  @ApiOperation({ summary: 'Atualizar campanha', description: 'Atualiza name, description, coverUrl ou slug. Requer role MASTER.' })
  @ApiParam({ name: 'campaignId', description: 'UUID da campanha' })
  @ApiResponse({ status: 200, description: 'Campanha atualizada.' })
  @ApiResponse({ status: 403, description: 'Apenas o MASTER pode editar.' })
  update(@Param('campaignId') campaignId: string, @Body() dto: UpdateCampaignDto, @CurrentUser() user: RequestUser) {
    return this.campaignService.update(campaignId, dto, user.id)
  }

  @Delete(':campaignId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deletar campanha', description: 'Remove a campanha e todos os dados associados (cascade). Apenas o dono (ownerId) pode deletar.' })
  @ApiParam({ name: 'campaignId', description: 'UUID da campanha' })
  @ApiResponse({ status: 200, description: '`{ deleted: true }`' })
  @ApiResponse({ status: 403, description: 'Apenas o dono pode deletar.' })
  remove(@Param('campaignId') campaignId: string, @CurrentUser() user: RequestUser) {
    return this.campaignService.remove(campaignId, user.id)
  }

  // ── Membros ────────────────────────────────────────────────────────────────

  @Get(':campaignId/members')
  @ApiOperation({ summary: 'Listar membros da campanha' })
  @ApiParam({ name: 'campaignId', description: 'UUID da campanha' })
  @ApiResponse({ status: 200, description: 'Lista de membros com perfil e role.' })
  listMembers(@Param('campaignId') campaignId: string) {
    return this.campaignService.listMembers(campaignId)
  }

  @Post(':campaignId/members')
  @ApiOperation({ summary: 'Adicionar membro por email', description: 'Convida um usuário existente para a campanha pelo email. Requer role MASTER.' })
  @ApiParam({ name: 'campaignId', description: 'UUID da campanha' })
  @ApiResponse({ status: 201, description: 'Membro adicionado.' })
  @ApiResponse({ status: 404, description: 'Usuário com este email não encontrado.' })
  @ApiResponse({ status: 409, description: 'Usuário já é membro.' })
  addMember(@Param('campaignId') campaignId: string, @Body() dto: AddMemberDto, @CurrentUser() user: RequestUser) {
    return this.campaignService.addMember(campaignId, dto, user.id)
  }

  @Delete(':campaignId/members/:userId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remover membro', description: 'Remove um membro da campanha. O dono (ownerId) não pode ser removido. Requer role MASTER.' })
  @ApiParam({ name: 'campaignId', description: 'UUID da campanha' })
  @ApiParam({ name: 'userId', description: 'UUID do usuário a remover' })
  @ApiResponse({ status: 200, description: '`{ removed: true }`' })
  @ApiResponse({ status: 403, description: 'Não é possível remover o dono da campanha.' })
  removeMember(@Param('campaignId') campaignId: string, @Param('userId') userId: string, @CurrentUser() user: RequestUser) {
    return this.campaignService.removeMember(campaignId, userId, user.id)
  }
}
