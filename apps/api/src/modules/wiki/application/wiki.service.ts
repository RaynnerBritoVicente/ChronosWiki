import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common'
import { CampaignRole } from '@prisma/client'
import slugify from 'slugify'
import { PrismaService } from '../../../common/database.module'
import { PageLinkService } from './page-link.service'
import { CreatePageDto } from './dto/create-page.dto'
import { UpdatePageDto } from './dto/update-page.dto'
import { ListPagesDto } from './dto/list-pages.dto'

// Seleção base para listagens (sem content para performance)
const PAGE_LIST_SELECT = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  coverUrl: true,
  isPrivate: true,
  parentPageId: true,
  createdAt: true,
  updatedAt: true,
  author: {
    select: {
      id: true,
      profile: { select: { displayName: true, avatarUrl: true } },
    },
  },
  tags: {
    select: {
      tag: { select: { id: true, name: true, color: true } },
    },
  },
  _count: { select: { childPages: true, inboundLinks: true } },
} as const

@Injectable()
export class WikiService {
  constructor(
    private prisma: PrismaService,
    private pageLinkService: PageLinkService,
  ) {}

  // ─── Listar páginas da campanha ────────────────────────────────────────────
  async findAll(campaignId: string, dto: ListPagesDto, memberRole: CampaignRole) {
    const isMaster = memberRole === CampaignRole.MASTER

    return this.prisma.page.findMany({
      where: {
        campaignId,
        // Players não veem páginas privadas
        ...(!isMaster && { isPrivate: false }),
        // Filtros opcionais
        ...(dto.search && {
          title: { contains: dto.search, mode: 'insensitive' as const },
        }),
        ...(dto.tagId && {
          tags: { some: { tagId: dto.tagId } },
        }),
        ...(dto.parentPageId !== undefined && {
          parentPageId: dto.parentPageId ?? null,
        }),
      },
      select: PAGE_LIST_SELECT,
      orderBy: { updatedAt: 'desc' },
    })
  }

  // ─── Buscar página por slug ────────────────────────────────────────────────
  async findBySlug(campaignId: string, slug: string, memberRole: CampaignRole) {
    const isMaster = memberRole === CampaignRole.MASTER

    const page = await this.prisma.page.findUnique({
      where: { campaignId_slug: { campaignId, slug } },
      include: {
        author: {
          select: {
            id: true,
            profile: { select: { displayName: true, avatarUrl: true } },
          },
        },
        tags: {
          select: { tag: { select: { id: true, name: true, color: true } } },
        },
        characterStats: true,
        childPages: {
          where: isMaster ? {} : { isPrivate: false },
          select: {
            id: true, title: true, slug: true,
            isPrivate: true, excerpt: true,
            _count: { select: { childPages: true } },
          },
        },
        outboundLinks: {
          include: {
            toPage: {
              select: { id: true, title: true, slug: true, isPrivate: true, excerpt: true },
            },
          },
        },
        _count: { select: { revisions: true, inboundLinks: true } },
      },
    })

    if (!page) throw new NotFoundException('Página não encontrada')
    if (page.isPrivate && !isMaster) throw new ForbiddenException('Página privada')

    return page
  }

  // ─── Criar página ──────────────────────────────────────────────────────────
  async create(campaignId: string, dto: CreatePageDto, authorId: string) {
    const slug = await this.resolveSlug(dto.slug ?? dto.title, campaignId)

    const page = await this.prisma.page.create({
      data: {
        campaignId,
        authorId,
        title: dto.title,
        slug,
        content: dto.content,
        excerpt: dto.excerpt ?? this.generateExcerpt(dto.content),
        coverUrl: dto.coverUrl,
        isPrivate: dto.isPrivate ?? false,
        parentPageId: dto.parentPageId ?? null,
      },
      select: { ...PAGE_LIST_SELECT, content: true },
    })

    // Sincroniza wiki links assíncronamente
    await this.pageLinkService.sync(page.id, campaignId, dto.content)

    return page
  }

  // ─── Atualizar página ──────────────────────────────────────────────────────
  async update(
    campaignId: string,
    slug: string,
    dto: UpdatePageDto,
    userId: string,
    memberRole: CampaignRole,
  ) {
    const page = await this.assertPageExists(campaignId, slug)
    this.assertCanEdit(page, userId, memberRole)

    const data: Record<string, unknown> = {}
    if (dto.title !== undefined) data.title = dto.title
    if (dto.content !== undefined) {
      data.content = dto.content
      data.excerpt = dto.excerpt ?? this.generateExcerpt(dto.content)
    }
    if (dto.excerpt !== undefined) data.excerpt = dto.excerpt
    if (dto.coverUrl !== undefined) data.coverUrl = dto.coverUrl
    if (dto.isPrivate !== undefined) data.isPrivate = dto.isPrivate
    if (dto.parentPageId !== undefined) data.parentPageId = dto.parentPageId
    if (dto.slug !== undefined) {
      data.slug = await this.resolveSlug(dto.slug, campaignId, page.id)
    }

    const [updated] = await this.prisma.$transaction([
      this.prisma.page.update({
        where: { id: page.id },
        data,
        select: { ...PAGE_LIST_SELECT, content: true },
      }),
      // Salva snapshot de revisão antes de atualizar
      this.prisma.revision.create({
        data: {
          pageId: page.id,
          authorId: userId,
          title: page.title,
          content: page.content,
        },
      }),
    ])

    // Resincroniza wiki links se o conteúdo mudou
    if (dto.content !== undefined) {
      await this.pageLinkService.sync(page.id, campaignId, dto.content)
    }

    return updated
  }

  // ─── Deletar página ────────────────────────────────────────────────────────
  async remove(campaignId: string, slug: string, userId: string, memberRole: CampaignRole) {
    const page = await this.assertPageExists(campaignId, slug)
    this.assertCanEdit(page, userId, memberRole)

    await this.prisma.page.delete({ where: { id: page.id } })
    return { deleted: true }
  }

  // ─── Backlinks ─────────────────────────────────────────────────────────────
  async getBacklinks(campaignId: string, slug: string, memberRole: CampaignRole) {
    const page = await this.assertPageExists(campaignId, slug)
    const isMaster = memberRole === CampaignRole.MASTER
    return this.pageLinkService.getBacklinks(page.id, isMaster)
  }

  // ─── Histórico de revisões ─────────────────────────────────────────────────
  async getRevisions(campaignId: string, slug: string) {
    const page = await this.assertPageExists(campaignId, slug)

    return this.prisma.revision.findMany({
      where: { pageId: page.id },
      include: {
        author: {
          select: {
            id: true,
            profile: { select: { displayName: true, avatarUrl: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  // ─── Árvore hierárquica da campanha ───────────────────────────────────────
  async getTree(campaignId: string, memberRole: CampaignRole) {
    const isMaster = memberRole === CampaignRole.MASTER

    return this.prisma.page.findMany({
      where: {
        campaignId,
        parentPageId: null, // apenas raízes
        ...(!isMaster && { isPrivate: false }),
      },
      select: {
        id: true,
        title: true,
        slug: true,
        isPrivate: true,
        childPages: {
          where: isMaster ? {} : { isPrivate: false },
          select: {
            id: true,
            title: true,
            slug: true,
            isPrivate: true,
            _count: { select: { childPages: true } },
          },
          orderBy: { title: 'asc' },
        },
      },
      orderBy: { title: 'asc' },
    })
  }

  // ─── Helpers privados ──────────────────────────────────────────────────────

  private async assertPageExists(campaignId: string, slug: string) {
    const page = await this.prisma.page.findUnique({
      where: { campaignId_slug: { campaignId, slug } },
    })
    if (!page) throw new NotFoundException('Página não encontrada')
    return page
  }

  private assertCanEdit(
    page: { authorId: string; isPrivate: boolean },
    userId: string,
    memberRole: CampaignRole,
  ) {
    const isMaster = memberRole === CampaignRole.MASTER
    if (!isMaster && page.authorId !== userId) {
      throw new ForbiddenException('Você não tem permissão para editar esta página')
    }
  }

  private async resolveSlug(
    raw: string,
    campaignId: string,
    excludeId?: string,
  ): Promise<string> {
    const base = slugify(raw, { lower: true, strict: true })
    let slug = base
    let suffix = 1

    while (true) {
      const exists = await this.prisma.page.findUnique({
        where: { campaignId_slug: { campaignId, slug } },
      })
      if (!exists || exists.id === excludeId) break
      slug = `${base}-${suffix++}`
    }

    return slug
  }

  private generateExcerpt(content: string): string {
    // Remove markdown básico e pega os primeiros 160 chars
    return content
      .replace(/#{1,6}\s/g, '')
      .replace(/\*\*|__|\*|_|~~|`{1,3}/g, '')
      .replace(/\[\[([^\]]+)\]\]/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\n+/g, ' ')
      .trim()
      .slice(0, 160)
  }
}
