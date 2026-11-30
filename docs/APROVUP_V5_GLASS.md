# AprovUp V5 - Glass Experience

Design system oficial da interface a partir da V5.0.

## V5.1 - Dock com Conferência e fotos reais

- Dock: **Conferência** (`/social-media/diretoria`) entrou no lugar de **Pronto para Postar**, logo depois do Calendário editorial, para Diretoria e Social Media. Pronto para Postar continua acessível onde é usado: tela de Social Media (por cliente), Entregas da Semana e navegação de análises.
- A Conferência acende como item ativo; o item Social Media não acende nessa rota (`excludePrefixes`).
- Separadores do Dock calculados pelos módulos que cada perfil realmente vê (início, social, produção, gestão).
- Vidro de navegação (Dock e cabeçalho): borda luminosa em degradê, mais desfoque e reflexo no topo. Cards de conteúdo com material mais espesso e desfoque limitado a 18 px.
- Fundos com **fotos reais** em alta resolução (`public/backgrounds`: 2560x1600, 1440x900 e miniatura 480x300). Telas comuns e celulares baixam a versão de 1440 px.
- Novo padrão **Automático**: foto clara no tema claro (Horizonte) e foto escura no tema escuro (Entardecer).
- Fotos sempre recebem um véu mínimo (40% no claro, 35% no escuro), seguindo o guia de materiais da Apple.
- Os ids `horizonte` e `arquitetura` da V5.0 foram mantidos e agora são fotos: quem já tinha escolhido um deles continua com a escolha.
- Migração única: na V5.0 o padrão `aurora` ficava gravado ao mexer em qualquer ajuste. Um `aurora` salvo sem versão (`v`) passa a `auto` uma única vez; escolhas feitas a partir da V5.1 são gravadas com `v: 2` e respeitadas, inclusive Aurora.
- Tela Aparência agrupada em Fotos e Abstratos, com crédito de cada foto.

### Camadas

| Camada | O que é | Material |
| --- | --- | --- |
| L0 Ambiente | foto ou abstrato | véu mínimo para leitura |
| L1 Navegação | Dock e cabeçalho | vidro líquido (`--g-nav`, `--g-rim`) |
| L2 Conteúdo | cards das telas | vidro espesso (`--g-surface`) |
| L3 Flutuante | menus, popovers, modais | quase sólido (`--g-surface-strong`) |

### Créditos das fotos

Licenças Unsplash e Pexels: uso gratuito, inclusive comercial, sem obrigação de atribuição. Os créditos ficam aqui por cortesia.

| Fundo | Autor | Origem |
| --- | --- | --- |
| Entardecer | Alex Gruber | Unsplash `photo-1660912365270-893732a26745` |
| Horizonte | Pexels | Pexels 46253 |
| Refúgio | Clay Banks | Unsplash `photo-1771610947362-ade3a22642f2` |
| Floresta | Pexels | Pexels 9754 |
| Cidade à noite | Pexels | Pexels 2197889 |
| Arquitetura | Ivan Henwood | Unsplash `photo-1761145189183-99f762da962b` |

As imagens foram baixadas e redimensionadas pelo script de instalação da V5.1 (`APROVUP-V5-1-GLASS-DOCK-FOTOS.ps1`). Para trocar uma foto, substitua os três arquivos do mesmo nome (`id.jpg`, `id-1440.jpg`, `id-thumb.jpg`) e atualize esta tabela.

## Fase 1 (V5.0)

- `src/app/aprovup-glass.css`: tokens claro/escuro, planos de fundo, superfícies de vidro, dock, cabeçalho, acessibilidade e responsivo. Escopo: `.aprovup-app-shell.ap-glass` (app da agência).
- `src/components/theme/appearance.ts`: preferências de aparência no navegador (fundo, intensidade do vidro, escurecimento, reduzir transparência, reduzir animações).
- `src/components/theme/AprovUpBackdrop.tsx`: plano de fundo atrás da interface.
- `src/components/layout/AppDockFrame.tsx` + `AppSidebar.tsx` + `AppSidebarNav.tsx`: menu lateral flutuante (Dock), recolhível, com tooltips e menu de configurações.
- `AppHeader.tsx` / `AppHeaderClient.tsx`: cabeçalho de vidro com o nome da agência e o atalho para Aparência.
- `/configuracoes/aparencia`: tela de aparência (vale só para o usuário, neste navegador).

Nada muda em banco, permissões, rotas existentes, integrações ou regras de negócio.
As telas internas herdam o vidro pelos tokens (`bg-white` de primeiro nível vira vidro fosco; cards aninhados ficam mais leves; menus, popovers e modais ficam quase sólidos).

## Regras do design system

- Vidro só em superfícies de primeiro nível. Conteúdo aninhado não recebe desfoque.
- Vidro líquido só na navegação (Dock e cabeçalho). Conteúdo usa material espesso.
- Texto nunca fica direto sobre foto sem véu: fotos e imagem própria recebem véu mínimo.
- "Reduzir transparência" deixa tudo sólido e o fundo neutro.
- Destaque da marca: degradê `#2F6DF6` → `#3B2BD0` (logo AprovUp).

## Próximas fases

2. Painéis por perfil (Social Media, Design, Audiovisual e Diretoria), conforme a proposta V5.1 no canvas.
3. Módulos operacionais (clientes, Social Media, Design, Audiovisual, Kanban, calendários).
4. Aprovações públicas e Pronto para Postar.
5. CRM e Finanças no mesmo shell.
6. Retirar do `aprovup-theme.css` (V2) o que a V5 já substituiu.
