import { Injectable } from '@nestjs/common'
import { CampaignRole } from '@prisma/client'
import { PrismaService } from '../../../common/database.module'
import { SearchQueryDto, SearchScope } from './dto/search-query.dto'

export interface SearchResults {
  pages: PageResult[]
  tags:  TagResult[]
  total: number
}

interface PageResult {
  id:        string
  title:     string
  slug:      string
  excerpt:   string | null
  isPrivate: boolean
  updatedAt: Date
  matchType: 'title' | 'content'
  tags: { id: string; name: string; color: string }[]
}

interface TagResult {
  id:    string
  name:  string
  color: string
  pageCount: number
}

@Injectable()
export class SearchService {
  constructor(private prisma: PrismaService) {}

  async search(
    campaignId: string,
    dto: SearchQueryDto,
    memberRole: CampaignRole,
  ): Promise<SearchResults> {
    const isMaster = memberRole === CampaignRole.MASTER
    const { q, scope = SearchScope.ALL } = dto

    const [pages, tags] = await Promise.all([
      scope !== SearchScope.TAGS
        ? this.searchPages(campaignId, q, isMaster)
        : Promise.resolve([]),
      scope !== SearchScope.PAGES
        ? this.searchTags(campaignId, q)
        : Promise.resolve([]),
    ])

    return {
      pages,
      tags,
      total: pages.length + tags.length,
    }
  }

  // ─── Busca em páginas ──────────────────────────────────────────────────────
  // Prioridade: título > conteúdo (via union ordenada por relevância)
  private async searchPages(
    campaignId: string,
    q: string,
    isMaster: boolean,
  ): Promise<PageResult[]> {
    const privacyFilter = isMaster ? {} : { isPrivate: false }

    // Busca por título (alta relevância)
    const titleMatches = await this.prisma.page.findMany({
      where: {
        campaignId,
        ...privacyFilter,
        title: { contains: q, mode: 'insensitive' },
      },
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        isPrivate: true,
        updatedAt: true,
        tags: { select: { tag: { select: { id: true, name: true, color: true } } } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 20,
    })

    // Busca por conteúdo (baixa relevância) — exclui já encontrados por título
    const titleMatchIds = new Set(titleMatches.map((p) => p.id))

    const contentMatches = await this.prisma.page.findMany({
      where: {
        campaignId,
        ...privacyFilter,
        id: { notIn: [...titleMatchIds] },
        content: { contains: q, mode: 'insensitive' },
      },
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        isPrivate: true,
        updatedAt: true,
        tags: { select: { tag: { select: { id: true, name: true, color: true } } } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 10,
    })

    const mapTags = (raw: { tag: { id: string; name: string; color: string } }[]) =>
      raw.map((t) => t.tag)

    return [
      ...titleMatches.map((p) => ({
        ...p,
        matchType: 'title' as const,
        tags: mapTags(p.tags),
      })),
      ...contentMatches.map((p) => ({
        ...p,
        matchType: 'content' as const,
        tags: mapTags(p.tags),
      })),
    ]
  }

  // ─── Busca em tags ─────────────────────────────────────────────────────────
  private async searchTags(campaignId: string, q: string): Promise<TagResult[]> {
    const tags = await this.prisma.tag.findMany({
      where: {
        campaignId,
        name: { contains: q, mode: 'insensitive' },
      },
      include: {
        _count: { select: { pages: true } },
      },
      orderBy: { name: 'asc' },
      take: 10,
    })

    return tags.map((t) => ({
      id:        t.id,
      name:      t.name,
      color:     t.color,
      pageCount: t._count.pages,
    }))
  }
}
