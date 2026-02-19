import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { CurrentUser, RequestUser } from '../../common/decorators/current-user.decorator'
import { CampaignService } from './campaign.service'
import { CreateCampaignDto } from './dto/create-campaign.dto'
import { UpdateCampaignDto } from './dto/update-campaign.dto'
import { AddMemberDto } from './dto/add-member.dto'

@ApiTags('Campaigns')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('campaigns')
export class CampaignController {
  constructor(private campaignService: CampaignService) {}

  // ─── GET /campaigns ────────────────────────────────────────────────────────
  // Lista todas as campanhas do usuário autenticado
  @Get()
  findAll(@CurrentUser() user: RequestUser) {
    return this.campaignService.findAllByUser(user.id)
  }

  // ─── GET /campaigns/:slug ──────────────────────────────────────────────────
  // Retorna campanha por slug com membros e contadores
  @Get(':slug')
  findOne(@Param('slug') slug: string, @CurrentUser() user: RequestUser) {
    return this.campaignService.findBySlug(slug, user.id)
  }

  // ─── POST /campaigns ───────────────────────────────────────────────────────
  // Cria campanha — usuário vira MASTER automaticamente
  @Post()
  create(@Body() dto: CreateCampaignDto, @CurrentUser() user: RequestUser) {
    return this.campaignService.create(dto, user.id)
  }

  // ─── PATCH /campaigns/:campaignId ─────────────────────────────────────────
  // Atualiza campanha — apenas MASTER
  @Patch(':campaignId')
  update(
    @Param('campaignId') campaignId: string,
    @Body() dto: UpdateCampaignDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.campaignService.update(campaignId, dto, user.id)
  }

  // ─── DELETE /campaigns/:campaignId ────────────────────────────────────────
  // Deleta campanha — apenas o dono (ownerId)
  @Delete(':campaignId')
  remove(@Param('campaignId') campaignId: string, @CurrentUser() user: RequestUser) {
    return this.campaignService.remove(campaignId, user.id)
  }

  // ──────────────────────────────────────────────────────────────────────────
  // MEMBROS
  // ──────────────────────────────────────────────────────────────────────────

  // ─── GET /campaigns/:campaignId/members ───────────────────────────────────
  @Get(':campaignId/members')
  listMembers(@Param('campaignId') campaignId: string) {
    return this.campaignService.listMembers(campaignId)
  }

  // ─── POST /campaigns/:campaignId/members ──────────────────────────────────
  // Adiciona membro por email — apenas MASTER
  @Post(':campaignId/members')
  addMember(
    @Param('campaignId') campaignId: string,
    @Body() dto: AddMemberDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.campaignService.addMember(campaignId, dto, user.id)
  }

  // ─── DELETE /campaigns/:campaignId/members/:userId ────────────────────────
  // Remove membro — apenas MASTER
  @Delete(':campaignId/members/:userId')
  removeMember(
    @Param('campaignId') campaignId: string,
    @Param('userId') userId: string,
    @CurrentUser() user: RequestUser,
  ) {
    return this.campaignService.removeMember(campaignId, userId, user.id)
  }
}
