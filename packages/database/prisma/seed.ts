import { PrismaClient, GlobalRole, CampaignRole } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding Chronos database...')

  // ─── Master user ──────────────────────────────────────────────────────────
  const master = await prisma.user.upsert({
    where: { email: 'mestre@chronos.dev' },
    update: {},
    create: {
      email: 'mestre@chronos.dev',
      passwordHash: '$2b$10$PLACEHOLDER_HASH', // troque por hash real
      role: GlobalRole.USER,
      profile: {
        create: {
          displayName: 'Mestre Supremo',
          bio: 'Narrador da campanha',
        },
      },
    },
  })

  // ─── Campaign ─────────────────────────────────────────────────────────────
  const campaign = await prisma.campaign.upsert({
    where: { slug: 'ordem-paranormal-prime' },
    update: {},
    create: {
      name: 'Ordem Paranormal — Prime',
      slug: 'ordem-paranormal-prime',
      description: 'A campanha principal. O Outro Lado aguarda.',
      ownerId: master.id,
      members: {
        create: {
          userId: master.id,
          role: CampaignRole.MASTER,
        },
      },
    },
  })

  // ─── Tags ─────────────────────────────────────────────────────────────────
  const tagData = [
    { name: 'NPC', color: '#f59e0b' },
    { name: 'Local', color: '#10b981' },
    { name: 'Ritual', color: '#8b5cf6' },
    { name: 'Artefato', color: '#ef4444' },
    { name: 'Personagem', color: '#3b82f6' },
    { name: 'Organização', color: '#ec4899' },
  ]

  for (const tag of tagData) {
    await prisma.tag.upsert({
      where: { campaignId_name: { campaignId: campaign.id, name: tag.name } },
      update: {},
      create: { ...tag, campaignId: campaign.id },
    })
  }

  // ─── Sample page ──────────────────────────────────────────────────────────
  await prisma.page.upsert({
    where: { campaignId_slug: { campaignId: campaign.id, slug: 'bem-vindo' } },
    update: {},
    create: {
      campaignId: campaign.id,
      authorId: master.id,
      title: 'Bem-vindo ao Chronos',
      slug: 'bem-vindo',
      content: `# Bem-vindo à Wiki da Campanha

Esta é a página inicial da sua campanha de **Ordem Paranormal**.

## Explore o Universo

Use os links dinâmicos para navegar entre páginas: [[Personagens]], [[Locais]], [[Rituais]].

## Dica do Mestre

Páginas marcadas como *privadas* só aparecem para o Mestre.`,
      isPrivate: false,
    },
  })

  console.log('✅ Seed concluído!')
  console.log(`   Campaign: "${campaign.name}" (${campaign.slug})`)
  console.log(`   Master: ${master.email}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
