# Dachsh — v1.0.0

App pessoal **PWA** e **100% local-first** de saúde e rotina sob medida para Dachshunds (salsichas).

🌐 **Versão publicada (GitHub Pages):** https://dev-rafaelneves.github.io/dachsh/

## Módulos incluídos
- **Hoje (Rotina Diária):** ações rápidas em 1 toque (refeição, passeio `10/20/30 min`, petisco, água, xixi, cocô e humor), desfazer instantâneo, alertas urgentes de saúde/coluna e linha do tempo editável por data.
- **Peso & Alimentação:** faixa de peso ideal automática por porte (**Kaninchen / Miniatura / Padrão**, editável pelo veterinário), gráfico interativo SVG com zona ideal destacada, barra de ração diária em gramas e histórico de 7 dias.
- **Saúde da Coluna (IVDD):** check-in rápido de mobilidade (`Normal` / `Rígido` / `Desconforto` / `Alerta`), registro de sinais específicos, checklist preventivo diário e guia rápido de emergência com contatos do veterinário e plantão 24h.
- **Carteira de Saúde & Lembretes:** vacinas, vermífugo, antipulgas/carrapatos, medicações e consultas, com badges de vencimento, renovação rápida e exportação **`.ics` (RFC 5545)** para Google Calendar e Apple Agenda.
- **Gastos do Pet:** lançamentos por categoria, seletor mensal/acumulado, comparativo com o mês anterior e distribuição visual por categoria.
- **Documentos & Fotos:** pasta offline no IndexedDB (compressão automática de imagens + PDFs até 6 MB) e visualizador em tela cheia.
- **Resumo pro Vet:** ficha clínica imprimível / salvar em PDF (`@media print`) + cópia em texto para enviar no WhatsApp da clínica.
- **Backup Completo (JSON) & PWA:** exportação e importação com pré-visualização e proteção contra sobrescrita (também disponível na tela de boas-vindas) + modo claro e escuro sem flash.

## Como instalar no celular (PWA Offline)
- **iPhone / iPad (Safari):** abra o link acima, toque em **Compartilhar** e selecione **Adicionar à Tela de Início**.
- **Android (Chrome):** abra o link acima, toque no menu **⋮** e selecione **Instalar aplicativo**.

## Stack
- React 19 + Vite + TypeScript
- Tailwind CSS v4
- Dexie.js (IndexedDB offline-first)
- `vite-plugin-pwa` (Workbox precache)
- Vitest + `fake-indexeddb`

## Comandos locais

```bash
npm install
npm run dev      # servidor de desenvolvimento
npm test         # testes automatizados (29 testes)
npm run build    # checagem de tipos + build PWA de produção
npm run preview  # prévia local do build de produção
```

## Publicação gratuita
- **GitHub Pages (ativo):** workflow [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) roda testes, compila com `VITE_BASE_PATH=/<repo>/` e publica automaticamente a cada push em `main`.
- **Vercel / Netlify:** arquivos [`vercel.json`](./vercel.json) e [`netlify.toml`](./netlify.toml) já configurados para deploy com 1 clique.

Veja o histórico completo de entregas em [ROADMAP.md](./ROADMAP.md).
