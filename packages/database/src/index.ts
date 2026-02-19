export { PrismaClient } from '@prisma/client'
export type {
  User,
  Profile,
  Campaign,
  CampaignMember,
  Page,
  PageLink,
  Tag,
  TagsOnPages,
  CharacterStats,
  Revision,
  Media,
  GlobalRole,
  CampaignRole,
} from '@prisma/client'

// Singleton pattern para uso no backend
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
