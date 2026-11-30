# AprovUp V5.0 - Glass Experience

Design system oficial da interface a partir da V5.0.

## Fase 1 (esta entrega)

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
- Texto nunca fica direto sobre foto sem véu: imagem própria recebe escurecimento mínimo.
- "Reduzir transparência" deixa tudo sólido e o fundo neutro.
- Destaque da marca: degradê `#2F6DF6` → `#3B2BD0` (logo AprovUp).

## Próximas fases

2. Dashboard de operação em bento grid.
3. Módulos operacionais (clientes, Social Media, Design, Audiovisual, Kanban, calendários).
4. Aprovações públicas e Pronto para Postar.
5. CRM e Finanças no mesmo shell.
6. Retirar do `aprovup-theme.css` (V2) o que a V5 já substituiu.
