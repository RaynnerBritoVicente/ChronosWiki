import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common'
import { CampaignRole } from '@prisma/client'
import { PrismaService } from '../../../common/database.module'
import { CreateTagDto } from './dto/create-tag.dto'
import { UpdateTagDto } from './dto/update-tag.dto'
import { SetPageTagsDto } from './dto/set-page-tags.dto'

@Injectable()
export class TagService {
  constructor(private prisma: PrismaService) {}

  // ─── Listar todas as tags da campanha ─────────────────────────────────────
  async findAll(campaignId: string) {
    return this.prisma.tag.findMany({
      where: { campaignId },
      include: {
        _count: { select: { pages: true } },
      },
      orderBy: { name: 'asc' },
    })
  }

  // ─── Buscar tag por id ─────────────────────────────────────────────────────
  async findOne(campaignId: string, tagId: string) {
    const tag = await this.prisma.tag.findUnique({
      where: { id: tagId },
      include: {
        _count: { select: { pages: true } },
      },
    })

    if (!tag || tag.campaignId !== campaignId) {
      throw new NotFoundException('Tag não encontrada')
    }

    return tag
  }

  // ─── Criar tag ─────────────────────────────────────────────────────────────
  async create(campaignId: string, dto: CreateTagDto, memberRole: CampaignRole) {
    this.assertMaster(memberRole)

    const exists = await this.prisma.tag.findUnique({
      where: { campaignId_name: { campaignId, name: dto.name } },
    })
    if (exists) throw new ConflictException(`Tag "${dto.name}" já existe nesta campanha`)

    return this.prisma.tag.create({
      data: { campaignId, name: dto.name, color: dto.color },
      include: { _count: { select: { pages: true } } },
    })
  }

  // ─── Atualizar tag ─────────────────────────────────────────────────────────
  async update(campaignId: string, tagId: string, dto: UpdateTagDto, memberRole: CampaignRole) {
    this.assertMaster(memberRole)
    const tag = await this.findOne(campaignId, tagId)

    // Verifica conflito de nome se estiver mudando o nome
    if (dto.name && dto.name !== tag.name) {
      const conflict = await this.prisma.tag.findUnique({
        where: { campaignId_name: { campaignId, name: dto.name } },
      })
      if (conflict) throw new ConflictException(`Tag "${dto.name}" já existe nesta campanha`)
    }

    return this.prisma.tag.update({
      where: { id: tagId },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.color !== undefined && { color: dto.color }),
      },
      include: { _count: { select: { pages: true } } },
    })
  }

  // ─── Deletar tag ───────────────────────────────────────────────────────────
  async remove(campaignId: string, tagId: string, memberRole: CampaignRole) {
    this.assertMaster(memberRole)
    await this.findOne(campaignId, tagId) // valida existência e escopo

    await this.prisma.tag.delete({ where: { id: tagId } })
    return { deleted: true }
  }

  // ─── Listar páginas de uma tag ─────────────────────────────────────────────
  async getPages(campaignId: string, tagId: string, isMaster: boolean) {
    await this.findOne(campaignId, tagId) // valida existência e escopo

    return this.prisma.tagsOnPages.findMany({
      where: {
        tagId,
        page: {
          campaignId,
          ...(!isMaster && { isPrivate: false }),
        },
      },
      select: {
        page: {
          select: {
            id: true,
            title: true,
            slug: true,
            excerpt: true,
            isPrivate: true,
            updatedAt: true,
          },
        },
      },
      orderBy: { page: { updatedAt: 'desc' } },
    })
  }

  // ─── Definir tags de uma página (set semântico) ────────────────────────────
  // Substitui completamente — idempotente e previsível
  async setPageTags(
    campaignId: string,
    pageSlug: string,
    dto: SetPageTagsDto,
    memberRole: CampaignRole,
  ) {
    this.assertMaster(memberRole)

    const page = await this.prisma.page.findUnique({
      where: { campaignId_slug: { campaignId, slug: pageSlug } },
    })
    if (!page) throw new NotFoundException('Página não encontrada')

    // Valida que todos os tagIds pertencem à campanha
    if (dto.tagIds.length > 0) {
      const tags = await this.prisma.tag.findMany({
        where: { id: { in: dto.tagIds }, campaignId },
        select: { id: true },
      })

      if (tags.length !== dto.tagIds.length) {
        throw new BadRequestException('Uma ou mais tags não pertencem a esta campanha')
      }
    }

    // Transação: delete-all + bulk-insert
    await this.prisma.$transaction([
      this.prisma.tagsOnPages.deleteMany({ where: { pageId: page.id } }),
      ...(dto.tagIds.length > 0
        ? [
            this.prisma.tagsOnPages.createMany({
              data: dto.tagIds.map((tagId) => ({ pageId: page.id, tagId })),
            }),
          ]
        : []),
    ])

    // Retorna a página com as tags atualizadas
    return this.prisma.page.findUnique({
      where: { id: page.id },
      select: {
        id: true,
        title: true,
        slug: true,
        tags: {
          select: { tag: { select: { id: true, name: true, color: true } } },
        },
      },
    })
  }

  // ─── Helper ────────────────────────────────────────────────────────────────
  private assertMaster(role: CampaignRole) {
    if (role !== CampaignRole.MASTER) {
      throw new ForbiddenException('Gerenciamento de tags é restrito ao Mestre')
    }
  }
}
