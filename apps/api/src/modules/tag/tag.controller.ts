import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Put,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { CampaignMemberGuard } from '../../common/guards/campaign-member.guard'
import { CurrentMember, RequestCampaignMember } from '../../common/decorators/current-member.decorator'
import { CampaignRole } from '@prisma/client'
import { TagService } from './tag.service'
import { CreateTagDto } from './dto/create-tag.dto'
import { UpdateTagDto } from './dto/update-tag.dto'
import { SetPageTagsDto } from './dto/set-page-tags.dto'

@ApiTags('Tags')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CampaignMemberGuard)
@Controller('campaigns/:campaignId')
export class TagController {
  constructor(private tagService: TagService) {}

  // ──────────────────────────────────────────────────────────────────────────
  // TAGS
  // ──────────────────────────────────────────────────────────────────────────

  // ─── GET /campaigns/:campaignId/tags ──────────────────────────────────────
  @Get('tags')
  findAll(@Param('campaignId') campaignId: string) {
    return this.tagService.findAll(campaignId)
  }

  // ─── GET /campaigns/:campaignId/tags/:tagId ───────────────────────────────
  @Get('tags/:tagId')
  findOne(
    @Param('campaignId') campaignId: string,
    @Param('tagId') tagId: string,
  ) {
    return this.tagService.findOne(campaignId, tagId)
  }

  // ─── POST /campaigns/:campaignId/tags ─────────────────────────────────────
  // Apenas MASTER
  @Post('tags')
  create(
    @Param('campaignId') campaignId: string,
    @Body() dto: CreateTagDto,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.tagService.create(campaignId, dto, member.role)
  }

  // ─── PATCH /campaigns/:campaignId/tags/:tagId ─────────────────────────────
  // Apenas MASTER
  @Patch('tags/:tagId')
  update(
    @Param('campaignId') campaignId: string,
    @Param('tagId') tagId: string,
    @Body() dto: UpdateTagDto,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.tagService.update(campaignId, tagId, dto, member.role)
  }

  // ─── DELETE /campaigns/:campaignId/tags/:tagId ────────────────────────────
  // Apenas MASTER
  @Delete('tags/:tagId')
  remove(
    @Param('campaignId') campaignId: string,
    @Param('tagId') tagId: string,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.tagService.remove(campaignId, tagId, member.role)
  }

  // ─── GET /campaigns/:campaignId/tags/:tagId/pages ─────────────────────────
  // Retorna páginas associadas à tag (players não veem privadas)
  @Get('tags/:tagId/pages')
  getPages(
    @Param('campaignId') campaignId: string,
    @Param('tagId') tagId: string,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    const isMaster = member.role === CampaignRole.MASTER
    return this.tagService.getPages(campaignId, tagId, isMaster)
  }

  // ──────────────────────────────────────────────────────────────────────────
  // ASSOCIAÇÃO TAGS ↔ PÁGINAS
  // ──────────────────────────────────────────────────────────────────────────

  // ─── PUT /campaigns/:campaignId/pages/:pageSlug/tags ──────────────────────
  // Define o conjunto completo de tags da página (set semântico, apenas MASTER)
  @Put('pages/:pageSlug/tags')
  setPageTags(
    @Param('campaignId') campaignId: string,
    @Param('pageSlug') pageSlug: string,
    @Body() dto: SetPageTagsDto,
    @CurrentMember() member: RequestCampaignMember,
  ) {
    return this.tagService.setPageTags(campaignId, pageSlug, dto, member.role)
  }
}
