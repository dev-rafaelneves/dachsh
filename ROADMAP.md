# Roadmap do Projeto — Dachsh

Plano faseado para construir o **Dachsh** (PWA mobile-first, 100% local-first, feito sob medida para saúde e rotina de Dachshunds).

- [x] **Fase 1 — Fundação, Identidade Visual & Onboarding** *(concluída)*
  - Setup Vite + React + TypeScript + Tailwind CSS + Dexie (IndexedDB) + `vite-plugin-pwa`
  - Design System Dachsh (creme, caramelo, terracota, verde-sálvia, modo claro/escuro, ilustrações SVG)
  - Navegação mobile-first (bottom bar) + desktop (sidebar)
  - Banco local Dexie preparado para 1 salsicha principal + opção discreta multi-pet
  - Onboarding de 1 tela + botão "Testar com dados de exemplo"
  - Tela de Configurações (perfil, tema, gestão de pets)
- [x] **Fase 2 — Rotina Diária ("Hoje") + Peso & Alimentação** *(concluída)*
  - Ações rápidas de 1 toque (passeio com presets 10/20/30 min, refeição, petisco, água, xixi/cocô, humor), desfazer instantâneo e linha do tempo editável por data
  - Faixa de peso ideal automática por porte (Kaninchen / Miniatura / Padrão, editável) + gráfico interativo SVG de evolução + meta diária em gramas com histórico de 7 dias
  - Testes automatizados (`Vitest` + `fake-indexeddb`) cobrindo helpers e persistência local
- [x] **Fase 3 — Saúde da Coluna (IVDD) & Carteira de Saúde** *(concluída)*
  - Check-in de mobilidade (`Normal` / `Rígido` / `Desconforto` / `Alerta`), registro de sinais específicos, checklist preventivo diário e guia rápido de emergência com contatos do veterinário
  - Carteira de saúde com 5 categorias (vacinas, vermífugo, antipulgas, medicações e consultas), renovação rápida e histórico completo
  - Alertas destacados na tela Hoje, badge de vencimentos na navegação e exportação `.ics` (RFC 5545) para Google/Apple Agenda
  - Testes automatizados (`Vitest` + `fake-indexeddb`) cobrindo alertas, `.ics` e persistência local
- [x] **Fase 4 — Documentos/Fotos, Gastos & Resumo pro Vet** *(concluída)*
  - Upload local offline no IndexedDB (fotos com compressão automática + PDFs até 6 MB), filtros por categoria e visualizador em tela cheia
  - Gastos do pet por categoria, seletor mensal/acumulado, comparativo com mês anterior e distribuição visual
  - "Resumo pro Vet" imprimível / salvar em PDF (`@media print`) + cópia em texto para WhatsApp, acessível em 1 toque
  - Testes automatizados (`Vitest` + `fake-indexeddb`) cobrindo gastos, documentos e resumo veterinário
- [x] **Fase 5 — Backup JSON, Polimento PWA & Qualidade** *(concluída — v1.0.0)*
  - Exportar e importar backup completo em JSON (incluindo fotos e PDFs) com validação, pré-visualização, confirmação segura e restauração também no onboarding
  - Indicador discreto de modo offline, guia de instalação PWA (iOS Safari / Android Chrome), atalho `Esc` nos modais, foco acessível `:focus-visible` e otimização de chunks do bundle
  - Testes automatizados de round-trip completo (`Vitest` + `fake-indexeddb`), QA desktop + mobile (`390x844`) e publicação `v1.0.0` no GitHub Pages
