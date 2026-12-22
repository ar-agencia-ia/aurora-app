# Aurora: landing

Repo público só da página: HTML e CSS estáticos, sem build e com um único script de terceiro, o Pixel da Meta (medição dos anúncios, com aviso e opção de recusar; `PIXEL_ID` em `index.html`), publicados pelo GitHub Pages a partir de `main`, no domínio `auroramanha.com.br` (DNS na Cloudflare, e-mail `contato@auroramanha.com.br` por Email Routing). Tudo o que é marketing (kit de textos, runbook do piloto, orçamento) fica no repo privado `aurora-marketing`.

- `index.html`: a landing, só informativa ("em breve para Android e iOS"), sem formulário nem coleta de e-mail. O Pixel da Meta (`PIXEL_ID` no script final) mede só a visita à página (`PageView`).
- Tema: a landing é só claro (sem tokens de modo escuro); segue assim até decisão contrária.
- `mcp/autorizar/`: página de consentimento do MCP Premium (usa o cliente Supabase do jsDelivr). Cópia byte a byte de `docs/mcp/autorizar/index.html` do repo `milagre-da-manha`; não edite aqui.
- `fonts/`: Roboto hospedada aqui (licença Apache 2.0).
- `assets/`: ilustrações em aquarela (uma por prática, mais `painel.webp`, a fonte do `og.png`), geradas com Codex CLI e exportadas em WebP. O fundo do hero é um degradê em CSS. `icon.png` é o ícone do app; `og.png` (1200×630) é a imagem de pré-visualização do link.
- `tests/`: provas da landing (`npm install` aqui e `npx playwright test`; `bash tests/landing.sh`; capturas com `CAPTURAS_DIR=<pasta> npx playwright test tests/capturas.spec.js`).

Nunca versione dados de pessoas: `.gitignore` barra `*.csv`, `*.xlsx` e `exports/`.
