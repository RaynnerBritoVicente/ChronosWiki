import { Test, TestingModule } from '@nestjs/testing'
import { PageLinkService } from '../page-link.service'
import { PrismaService } from '../../../../common/database.module'

// ─── Mock do PrismaService ────────────────────────────────────────────────────
const prismaMock = {
  page: {
    findMany: jest.fn(),
  },
  pageLink: {
    deleteMany:   jest.fn(),
    createMany:   jest.fn(),
    findMany:     jest.fn(),
  },
  $transaction: jest.fn((ops: unknown[]) => Promise.all(ops)),
}

describe('PageLinkService', () => {
  let service: PageLinkService

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PageLinkService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile()

    service = module.get<PageLinkService>(PageLinkService)
    jest.clearAllMocks()
  })

  // ─── extractWikiLinks ──────────────────────────────────────────────────────

  describe('extractWikiLinks', () => {
    it('extrai slug de um único link', () => {
      expect(service.extractWikiLinks('Texto [[Marcos Vieira]] fim')).toEqual(['marcos-vieira'])
    })

    it('extrai múltiplos links distintos', () => {
      const result = service.extractWikiLinks('[[Porto de Santos]] e [[Ritual do Limiar]]')
      expect(result).toEqual(['porto-de-santos', 'ritual-do-limiar'])
    })

    it('deduplica links repetidos', () => {
      const result = service.extractWikiLinks('[[Marcos Vieira]] e [[Marcos Vieira]] novamente')
      expect(result).toEqual(['marcos-vieira'])
    })

    it('converte acentos corretamente', () => {
      expect(service.extractWikiLinks('[[Dra. Helena Salavéa]]')).toEqual(['dra-helena-salavea'])
    })

    it('retorna array vazio para conteúdo sem links', () => {
      expect(service.extractWikiLinks('Texto simples sem links.')).toEqual([])
    })

    it('retorna array vazio para string vazia', () => {
      expect(service.extractWikiLinks('')).toEqual([])
    })

    it('aceita slug direto sem conversão', () => {
      expect(service.extractWikiLinks('[[porto-de-santos]]')).toEqual(['porto-de-santos'])
    })

    it('ignora colchetes malformados', () => {
      expect(service.extractWikiLinks('[Incompleto] e [[Completo]]')).toEqual(['completo'])
    })
  })

  // ─── sync ──────────────────────────────────────────────────────────────────

  describe('sync', () => {
    const fromPageId  = 'page-abc'
    const campaignId  = 'campaign-xyz'

    it('chama deleteMany e createMany com os ids corretos', async () => {
      prismaMock.page.findMany.mockResolvedValue([
        { id: 'page-1' },
        { id: 'page-2' },
      ])
      prismaMock.pageLink.deleteMany.mockResolvedValue({})
      prismaMock.pageLink.createMany.mockResolvedValue({})

      await service.sync(fromPageId, campaignId, '[[Marcos Vieira]] e [[Porto de Santos]]')

      expect(prismaMock.page.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            campaignId,
            slug: { in: expect.arrayContaining(['marcos-vieira', 'porto-de-santos']) },
          }),
        }),
      )

      expect(prismaMock.pageLink.deleteMany).toHaveBeenCalledWith({ where: { fromPageId } })
      expect(prismaMock.pageLink.createMany).toHaveBeenCalledWith({
        data: expect.arrayContaining([
          { fromPageId, toPageId: 'page-1' },
          { fromPageId, toPageId: 'page-2' },
        ]),
        skipDuplicates: true,
      })
    })

    it('apenas chama deleteMany quando não há links no conteúdo', async () => {
      prismaMock.pageLink.deleteMany.mockResolvedValue({})

      await service.sync(fromPageId, campaignId, 'Texto sem wiki links')

      expect(prismaMock.page.findMany).not.toHaveBeenCalled()
      expect(prismaMock.pageLink.deleteMany).toHaveBeenCalledWith({ where: { fromPageId } })
      expect(prismaMock.pageLink.createMany).not.toHaveBeenCalled()
    })

    it('não cria links para páginas não encontradas no banco', async () => {
      prismaMock.page.findMany.mockResolvedValue([]) // nenhuma página encontrada
      prismaMock.pageLink.deleteMany.mockResolvedValue({})

      await service.sync(fromPageId, campaignId, '[[Pagina Inexistente]]')

      expect(prismaMock.pageLink.createMany).not.toHaveBeenCalled()
    })
  })

  // ─── getBacklinks ──────────────────────────────────────────────────────────

  describe('getBacklinks', () => {
    it('inclui páginas privadas quando isMaster = true', async () => {
      prismaMock.pageLink.findMany.mockResolvedValue([])

      await service.getBacklinks('page-123', true)

      expect(prismaMock.pageLink.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { toPageId: 'page-123' },
        }),
      )
    })

    it('filtra páginas privadas quando isMaster = false', async () => {
      prismaMock.pageLink.findMany.mockResolvedValue([])

      await service.getBacklinks('page-123', false)

      expect(prismaMock.pageLink.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            toPageId: 'page-123',
            fromPage: { isPrivate: false },
          },
        }),
      )
    })
  })
})
