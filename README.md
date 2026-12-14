# Dachsh

App pessoal **PWA** e **100% local-first** de saúde e rotina sob medida para Dachshunds (salsichas).

## Stack
- React 19 + Vite + TypeScript
- Tailwind CSS v4
- Dexie.js (IndexedDB offline-first)
- `vite-plugin-pwa`
- Vitest + `fake-indexeddb`

## Comandos locais

```bash
npm install
npm run dev      # servidor de desenvolvimento
npm test         # testes automatizados (Vitest)
npm run build    # checagem de tipos + build PWA de produção
npm run preview  # prévia local do build de produção
```

## Publicação no GitHub Pages

O workflow [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) já está configurado para rodar os testes, gerar o build PWA com `VITE_BASE_PATH=/<nome-do-repo>/` e publicar automaticamente a cada push na branch `main`.

1. Crie um repositório no GitHub e adicione o remote:
   ```bash
   git remote add origin https://github.com/SEU_USUARIO/SEU_REPO.git
   git push -u origin main --tags
   ```
2. No GitHub, abra **Settings → Pages** e em **Source** selecione **GitHub Actions**.

Veja o plano completo de entregas em [ROADMAP.md](./ROADMAP.md).
