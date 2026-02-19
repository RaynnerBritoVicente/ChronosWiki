# 📖 Chronos Wiki — Domain & Data TechSpec

## 1. Visão geral

Este documento descreve a modelagem de domínio e estrutura de dados da aplicação  **Chronos Wiki** , uma wiki narrativa dedicada a campanhas de RPG, com suporte a:

* conteúdo em Markdown
* links dinativos estilo wiki
* grafo de conexões entre páginas
* hierarquia estrutural
* versionamento
* permissões por campanha

A arquitetura adotada é um  **monólito modular com DDD tático e Clean Architecture pragmática** .

---

# 2. Contextos de domínio

## 👤 Identity

Responsável por autenticação, perfil e permissões globais.

## 🌌 Campaign

Representa o universo narrativo onde a wiki existe.

## 📚 Wiki

Gerenciamento de páginas, hierarquia e grafo narrativo.

## 🏷️ Tag

Sistema de categorização de conteúdo.

## 📜 Revision

Histórico de alterações das páginas.

## 🖼️ Media

Upload e gerenciamento de imagens.

---

# 3. Modelagem de dados

## 👤 User

Representa uma conta autenticada no sistema.

<pre class="overflow-visible! px-0!" data-start="1163" data-end="1281"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>User
</span><span>- id (UUID, PK)</span><span>
</span><span>- email (unique)</span><span>
</span><span>- password_hash</span><span>
</span><span>- role (ADMIN, MASTER, PLAYER)</span><span>
</span><span>- created_at</span><span>
</span><span>- updated_at</span><span>
</span></span></code></div></div></pre>

### Responsabilidades

* autenticação
* autorização global
* ownership de campanhas

---

## 👤 Profile

Informações públicas do usuário.

<pre class="overflow-visible! px-0!" data-start="1421" data-end="1501"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>Profile
</span><span>- id (UUID, PK)</span><span>
</span><span>- userId (FK → User)</span><span>
</span><span>- display_name</span><span>
</span><span>- avatar_url</span><span>
</span></span></code></div></div></pre>

### Motivação

Separação entre identidade e dados de exibição.

---

## 🌌 Campaign

Representa o universo narrativo.

<pre class="overflow-visible! px-0!" data-start="1621" data-end="1709"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>Campaign
</span><span>- id (UUID, PK)</span><span>
</span><span>- name</span><span>
</span><span>- description</span><span>
</span><span>- ownerId (FK → User)</span><span>
</span><span>- created_at</span><span>
</span></span></code></div></div></pre>

---

## 👥 CampaignMember

Define participação de usuários na campanha.

<pre class="overflow-visible! px-0!" data-start="1784" data-end="1914"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>CampaignMember
- campaignId (FK → Campaign)
- userId (FK → User)
- role (MASTER, PLAYER)

PK composta (campaignId, userId)
</span></span></code></div></div></pre>

### Motivação

* evitar duplicidade
* lookup natural
* semântica correta de membership

---

## 📚 Page

Entidade central do sistema.

<pre class="overflow-visible! px-0!" data-start="2050" data-end="2285"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>Page
</span><span>- id (UUID, PK)</span><span>
</span><span>- campaignId (FK → Campaign)</span><span>
</span><span>- authorId (FK → User)</span><span>

</span><span>- title</span><span>
</span><span>- slug</span><span>
</span><span>- content (Markdown)</span><span>

</span><span>- is_private (Boolean)</span><span>
</span><span>- parent_page_id (FK → Page, nullable)</span><span>

</span><span>- created_at</span><span>
</span><span>- updated_at</span><span>

Unique: (campaignId, slug)
</span></span></code></div></div></pre>

### Responsabilidades

* armazenamento de conteúdo
* estrutura hierárquica
* ponto de origem do grafo narrativo

---

## 🔗 PageLink (grafo narrativo)

Representa conexões wiki entre páginas.

<pre class="overflow-visible! px-0!" data-start="2479" data-end="2579"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>PageLink
- fromPageId (FK → Page)
- toPageId (FK → Page)

PK composta (fromPageId, toPageId)
</span></span></code></div></div></pre>

### Motivação

Permitir:

* backlinks
* navegação contextual
* mapa mental
* análise de importância
* visualização de grafo

---

## 🏷️ Tag

Categorias de conteúdo por campanha.

<pre class="overflow-visible! px-0!" data-start="2760" data-end="2831"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>Tag
</span><span>- id (UUID, PK)</span><span>
</span><span>- campaignId (FK → Campaign)</span><span>
</span><span>- name</span><span>
</span><span>- color</span><span>
</span></span></code></div></div></pre>

---

## 🏷️ PageTag (pivot)

Relacionamento muitos-para-muitos.

<pre class="overflow-visible! px-0!" data-start="2898" data-end="2982"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>PageTag
- pageId (FK → Page)
- tagId (FK → Tag)

PK composta (pageId, tagId)
</span></span></code></div></div></pre>

---

## 📜 Revision

Histórico de alterações das páginas.

<pre class="overflow-visible! px-0!" data-start="3043" data-end="3151"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>Revision
</span><span>- id (UUID, PK)</span><span>
</span><span>- pageId (FK → Page)</span><span>
</span><span>- authorId (FK → User)</span><span>
</span><span>- content_snapshot</span><span>
</span><span>- created_at</span><span>
</span></span></code></div></div></pre>

### Estratégia

Snapshot completo ao salvar.

Motivos:

* simplicidade
* previsibilidade
* sem necessidade de diff engine

---

# 4. Arquitetura de wiki links

## 4.1 Sintaxe suportada

<pre class="overflow-visible! px-0!" data-start="3338" data-end="3364"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>[[Nome da Página]]</span><span>
</span></span></code></div></div></pre>

---

## 4.2 Pipeline de persistência

Ao salvar página:

<pre class="overflow-visible! px-0!" data-start="3423" data-end="3571"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>1.</span><span> Persist page content
</span><span>2.</span><span> Extrair wiki links via regex
</span><span>3.</span><span> Resolver slug das páginas destino
</span><span>4.</span><span> Remover links antigos
</span><span>5.</span><span> Inserir novos links
</span></span></code></div></div></pre>

### Regex base

<pre class="overflow-visible! px-0!" data-start="3589" data-end="3610"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>\</span><span>[\[(.*?)\]</span><span>\]
</span></span></code></div></div></pre>

---

## 4.3 Estratégia de sincronização

<pre class="overflow-visible! px-0!" data-start="3653" data-end="3753"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>PageLinkRepository.sync(pageId, links)

→ </span><span>delete</span><span></span><span>where</span><span> fromPageId </span><span>=</span><span> pageId
→ bulk </span><span>insert</span><span></span><span>new</span><span>
</span></span></code></div></div></pre>

### Benefícios

* idempotência
* simplicidade
* consistência

---

# 5. Modelo de navegação

## Hierarquia estrutural

Baseada em:

<pre class="overflow-visible! px-0!" data-start="3886" data-end="3908"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>parent_page_id</span><span>
</span></span></code></div></div></pre>

Permite:

* árvore navegável
* breadcrumbs
* organização por contexto

---

## Grafo contextual

Baseado em:

<pre class="overflow-visible! px-0!" data-start="4020" data-end="4036"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>PageLink</span><span>
</span></span></code></div></div></pre>

Permite:

* backlinks
* navegação narrativa
* descoberta emergente

---

## Estratégia híbrida

O sistema combina:

* árvore → organização
* grafo → narrativa

Esse modelo é central para a experiência Chronos.

---

# 6. Permissões

## Regras globais

| Role   | Acesso            |
| ------ | ----------------- |
| ADMIN  | global            |
| MASTER | campanha completa |
| PLAYER | restrito          |

---

## Regra de privacidade de página

<pre class="overflow-visible! px-0!" data-start="4438" data-end="4491"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>if</span><span></span><span>page.is_private</span><span></span><span>&&</span><span></span><span>role</span><span></span><span>!=</span><span></span><span>MASTER</span><span>
  </span><span>→</span><span></span><span>deny</span><span>
</span></span></code></div></div></pre>

---

## Escopo de queries

Todas queries de domínio devem respeitar:

<pre class="overflow-visible! px-0!" data-start="4563" data-end="4598"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>campaignId</span><span> = contexto atual
</span></span></code></div></div></pre>

---

# 7. Estrutura de módulos (NestJS)

Arquitetura monolítica modular.

<pre class="overflow-visible! px-0!" data-start="4674" data-end="4739"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>modules</span><span>/</span><span>

</span><span>identity</span><span>/</span><span>
campaign</span><span>/</span><span>
wiki</span><span>/</span><span>
tag</span><span>/</span><span>
revision</span><span>/</span><span>
media</span><span>/</span><span>
</span></span></code></div></div></pre>

Dentro de cada módulo:

<pre class="overflow-visible! px-0!" data-start="4765" data-end="4814"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>application/
</span><span>domain</span><span>/
infra/
presentation/
</span></span></code></div></div></pre>

Uso pragmático — sem excesso de abstração.

---

# 8. Estratégia de Markdown

## Escolha

Markdown puro + extensões:

* GFM
* parser de wiki links

## Motivação

* simplicidade
* previsibilidade
* evolução incremental
* segurança

---

# 9. Estratégia de upload

Fluxo:

<pre class="overflow-visible! px-0!" data-start="5087" data-end="5140"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs"></div></div></div><div class="overflow-y-auto p-4" dir="ltr"><code class="whitespace-pre!"><span><span>Client</span><span> → Nest media </span><span>module</span><span> → Cloudinary → URL
</span></span></code></div></div></pre>

Markdown armazena apenas a URL.

Restrição:

* apenas imagens

---

# 10. Considerações finais de design

O sistema é conceitualmente estruturado como:

### ⭐ Wiki estruturada

(parent tree)

### ⭐ Wiki conectada

(link graph)

Essa combinação permite evolução futura para:

* mapas mentais
* timeline narrativa
* visualização de relações
* ranking de relevância de páginas
