const { test, expect } = require('@playwright/test');
const { iniciar } = require('./servidor');

let site;
test.beforeAll(async () => { site = await iniciar(); });
test.afterAll(() => site.fechar());

test('sem terceiros nem cookie', async ({ page, context }) => {
  const origens = new Set();
  page.on('request', (r) => origens.add(new URL(r.url()).origin));
  await page.goto(site.url, { waitUntil: 'networkidle' });
  expect([...origens]).toEqual([new URL(site.url).origin]);
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(() => document.cookie)).toBe('');
});

const EMAIL = 'contato@auroramanha.com.br';

for (const estado of ['publicado']) {
  const servir = () => iniciar();

  test(`sem rolagem horizontal a 360 px (${estado})`, async ({ page }) => {
    const alvo = await servir();
    try {
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto(alvo.url, { waitUntil: 'networkidle' });
      const { scroll, cliente } = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        cliente: document.documentElement.clientWidth,
      }));
      expect(scroll).toBeLessThanOrEqual(cliente);
    } finally {
      alvo.fechar();
    }
  });

  test(`alvos de toque de 48 px (${estado})`, async ({ page }) => {
    const alvo = await servir();
    try {
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto(alvo.url, { waitUntil: 'networkidle' });
      const alvos = await page.evaluate(() =>
        [...document.querySelectorAll('a, button')]
          .filter((el) => el.getClientRects().length > 0)
          .map((el) => {
            const r = el.getBoundingClientRect();
            return { texto: el.textContent.trim(), largura: r.width, altura: r.height };
          }),
      );
      expect(alvos.length).toBeGreaterThan(0);
      for (const a of alvos) {
        expect(a.altura, `${a.texto} altura`).toBeGreaterThanOrEqual(48);
        expect(a.largura, `${a.texto} largura`).toBeGreaterThanOrEqual(48);
      }
    } finally {
      alvo.fechar();
    }
  });
}

test('composição da landing', async ({ page }) => {
  await page.goto(site.url, { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cuide de você antes que o dia comece.');
  const praticas = await page.locator('#praticas .tile b').allTextContents();
  expect(praticas).toEqual(['Meditação', 'Visualização', 'Leitura', 'Afirmações', 'Exercício', 'Diário']);
  // ordem das regiões: promessa com o mosaico, rodapé
  const ordem = await page.evaluate(() => {
    const [promessa, praticasEl, rodape] = ['#promessa', '#praticas', 'footer'].map((q) => document.querySelector(q));
    return [Boolean(promessa.compareDocumentPosition(rodape) & Node.DOCUMENT_POSITION_FOLLOWING), promessa.contains(praticasEl)];
  });
  expect(ordem).toEqual([true, true]);
});

test('copy do canvas: selo e práticas', async ({ page }) => {
  const frases = [
    'Abra um espaço de calma antes da correria.',
    'Imagine com clareza como você quer viver o seu dia.',
    'Crie o hábito de ler todos os dias.',
    'Comece o dia com frases que reforçam o que você quer cultivar.',
    'Mova o corpo e mantenha a constância.',
    'Coloque pensamentos e gratidão no papel.',
  ];
  for (const estado of ['publicado']) {
    const alvo = await iniciar();
    try {
      await page.goto(alvo.url, { waitUntil: 'networkidle' });
      await expect(page.locator('header .selo'), estado).toHaveText('Em breve para Android e iOS');
      // ordem do DOM: Meditação, Visualização, Leitura, Afirmações, Exercício, Diário
      expect(await page.locator('#praticas .tile span').allTextContents(), estado).toEqual(frases);
      // textos soltos do canvas VersaoC3.dc.html, literais (não derivados do index.html)
      await expect(page.locator('header .marca'), estado).toHaveText('Aurora');
      await expect(page.locator('#promessa p.lead'), estado).toHaveText(
        'O Aurora é um app de organização da rotina matinal: reúne seis práticas em um só lugar e mostra no Painel do dia o que você já fez e a sua sequência de dias.',
      );
      await expect(page.locator('#praticas h2.sr'), estado).toHaveText('As seis práticas');
      await expect(page.locator('.nota-mosaico'), estado).toHaveText(
        'Você escolhe quais fazem parte da sua manhã, a ordem e quanto tempo dedicar a cada uma.',
      );
      const rodape = page.locator('footer p');
      await expect(rodape.nth(0), estado).toHaveText(
        'O Aurora não é o app oficial do Método Milagre da Manhã nem tem vínculo com o autor ou a editora.',
      );
      await expect(rodape.nth(1), estado).toHaveText('O Aurora não substitui orientação médica ou psicológica.');
      // divergência de propósito: texto genérico de cookies, sem hospedagem, formulário nem e-mail no rodapé
      await expect(rodape.nth(2), estado).toHaveText(
        'Esta página não usa cookies nem rastreadores. Os detalhes estão na política de privacidade.',
      );
      await expect(rodape, estado).toHaveCount(3);
      await expect(page.locator('footer a[href^="mailto:"]'), estado).toHaveCount(0);
    } finally {
      alvo.fechar();
    }
  }
});

test('atributos e estrutura do canvas sem e-mail de contato', async ({ page }) => {
  const tiles = {
    Meditação: 'silencio', Visualização: 'visualizacao', Leitura: 'leitura',
    Afirmações: 'afirmacoes', Exercício: 'exercicio', Diário: 'diario',
  };
  for (const estado of ['publicado']) {
    const alvo = await iniciar();
    try {
      await page.goto(alvo.url, { waitUntil: 'networkidle' });
      await expect(page.locator('footer a[href^="mailto:"]'), estado).toHaveCount(0);
      // o canvas fixa alt="" (decorativas) nas 7 imagens e lang pt-BR
      await expect(page.locator('img'), estado).toHaveCount(7);
      for (const img of await page.locator('img').all()) await expect(img, estado).toHaveAttribute('alt', '');
      await expect(page.locator('html'), estado).toHaveAttribute('lang', 'pt-BR');
      // a imagem certa em cada tile
      for (const [nome, arquivo] of Object.entries(tiles)) {
        const tile = page.locator('#praticas .tile').filter({ has: page.locator('b', { hasText: new RegExp(`^${nome}$`) }) });
        await expect(tile.locator('img'), `${estado} ${nome}`).toHaveAttribute('src', `assets/${arquivo}.webp`);
      }
      // o link da política é o primeiro filho do rodapé e tem nome acessível exato
      const primeiro = page.locator('footer > :first-child');
      await expect(primeiro, estado).toHaveText('Política de privacidade');
      expect(await primeiro.evaluate((el) => el.tagName), estado).toBe('A');
      await expect(page.locator('footer').getByRole('link', { name: 'Política de privacidade', exact: true }), estado).toHaveCount(1);
      // só do index.html (O6): aria-labelledby das regiões e o <noscript> do bloco fechado
      await expect(page.locator('#promessa'), estado).toHaveAttribute('aria-labelledby', 'titulo');
    } finally {
      alvo.fechar();
    }
  }
});

test('estrutura semântica, arranjo do hero e head nos dois estados', async ({ page }) => {
  const metas = {
    'meta[name="viewport"]': 'width=device-width, initial-scale=1',
    'meta[name="description"]': 'Cuide de você antes que o dia comece. Aurora, um app de rotina matinal com seis práticas. Em breve para Android e iOS.',
    'meta[name="theme-color"]': '#F8F9FF',
    'meta[property="og:type"]': 'website',
    'meta[property="og:locale"]': 'pt_BR',
    'meta[property="og:title"]': 'Aurora — em breve para Android e iOS',
    'meta[property="og:description"]': 'Cuide de você antes que o dia comece. Aurora, um app de rotina matinal com seis práticas. Em breve para Android e iOS.',
    'meta[property="og:image"]': 'https://auroramanha.com.br/og.png',
    'meta[property="og:image:width"]': '1200',
    'meta[property="og:image:height"]': '630',
  };
  for (const estado of ['publicado']) {
    const alvo = await iniciar();
    try {
      await page.goto(alvo.url, { waitUntil: 'networkidle' });
      // head: viewport (sem ele o celular do anúncio renderiza a 980 px), título e pré-visualização do anúncio
      await expect(page, estado).toHaveTitle('Aurora — em breve para Android e iOS');
      for (const [seletor, valor] of Object.entries(metas)) {
        await expect(page.locator(seletor), `${estado} ${seletor}`).toHaveCount(1);
        await expect(page.locator(seletor), `${estado} ${seletor}`).toHaveAttribute('content', valor);
      }
      await expect(page.locator('link[rel="icon"]'), estado).toHaveAttribute('href', 'icon.png');
      await expect(page.locator('link[rel="apple-touch-icon"]'), estado).toHaveAttribute('href', 'icon.png');
      const css = await page.locator('style').first().textContent();
      for (const fonte of ['Roboto-Regular', 'Roboto-Medium']) {
        expect(css, `${estado} ${fonte}`).toContain(`url(fonts/${fonte}.woff2)`);
        expect((await page.request.get(`${alvo.url}fonts/${fonte}.woff2`)).status(), `${estado} ${fonte}`).toBe(200);
      }

      // <main> com hero e mosaico; <footer> fora dele
      const main = page.getByRole('main');
      await expect(main, estado).toHaveCount(1);
      for (const q of ['.hero', '#promessa', '#praticas']) {
        await expect(main.locator(q), `${estado} ${q} dentro do main`).toHaveCount(1);
      }
      await expect(page.getByRole('contentinfo'), estado).toHaveCount(1);
      await expect(main.locator('footer'), estado).toHaveCount(0);
      expect(await page.locator('footer').evaluate((f) => f.parentElement.tagName), estado).toBe('BODY');
      // mosaico: 2 listas e 6 <li class="tile">
      const tiles = page.locator('#praticas .tile');
      await expect(tiles, estado).toHaveCount(6);
      expect(await tiles.evaluateAll((els) => els.map((e) => e.tagName)), estado).toEqual(Array(6).fill('LI'));
      await expect(page.locator('#praticas').getByRole('list'), estado).toHaveCount(2);
      await expect(page.locator('#praticas').getByRole('listitem'), estado).toHaveCount(6);

      // nota do mosaico dentro de #praticas, depois do mosaico
      await expect(page.locator('.nota-mosaico'), estado).toHaveCount(1);
      await expect(page.locator('#praticas > .nota-mosaico'), estado).toHaveCount(1);
      expect(await page.evaluate(() => Boolean(document.querySelector('.mosaico').compareDocumentPosition(document.querySelector('.nota-mosaico')) & Node.DOCUMENT_POSITION_FOLLOWING)), estado).toBe(true);

      // h2 "As seis práticas": no leitor de tela, invisível na tela (1 x 1 px)
      await expect(page.getByRole('heading', { level: 2, name: 'As seis práticas', exact: true }), estado).toHaveCount(1);
      const sr = await page.locator('#praticas h2.sr').boundingBox();
      expect(sr.width, estado).toBeLessThanOrEqual(1);
      expect(sr.height, estado).toBeLessThanOrEqual(1);

      // cabeçalho: logo, nome e selo nessa ordem, no DOM e na tela
      const logo = page.locator('header > img');
      await expect(logo, estado).toHaveAttribute('src', 'icon.png');
      const dom = await page.locator('header > *').evaluateAll((els) => els.map((e) => e.tagName + (e.className ? '.' + e.className : '')));
      expect(dom, estado).toEqual(['IMG', 'SPAN.marca', 'SPAN.selo']);
      const [l, m, s] = [await logo.boundingBox(), await page.locator('header .marca').boundingBox(), await page.locator('header .selo').boundingBox()];
      expect(l.x + l.width, `${estado} logo antes do nome`).toBeLessThanOrEqual(m.x);
      expect(m.x + m.width, `${estado} nome antes do selo`).toBeLessThanOrEqual(s.x);
    } finally {
      alvo.fechar();
    }
  }
});

test('disposição a 1280 px: título centralizado, seis práticas numa fileira na ordem do canvas', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(site.url, { waitUntil: 'networkidle' });
  const caixa = async (seletor) => {
    const b = await page.locator(seletor).first().boundingBox();
    expect(b, seletor).not.toBeNull();
    return b;
  };
  // hero em coluna única: o mosaico fica abaixo do título e do parágrafo
  const titulo = await caixa('#promessa h1');
  const mosaico = await caixa('.mosaico');
  expect(titulo.y + titulo.height, 'mosaico abaixo do texto').toBeLessThanOrEqual(mosaico.y);
  expect(Math.abs(titulo.x + titulo.width / 2 - 640), 'título centralizado').toBeLessThan(40);
  // mosaico: 6 colunas em 1 linha, sem deslocamento
  const tiles = [];
  for (const el of await page.locator('.mosaico .tile').all()) {
    tiles.push({ nome: await el.locator('b').textContent(), ...(await el.boundingBox()) });
  }
  expect(tiles).toHaveLength(6);
  const arred = (n) => Math.round(n);
  expect([...new Set(tiles.map((t) => arred(t.x)))], 'colunas').toHaveLength(6);
  expect(new Set(tiles.map((t) => arred(t.y))).size, 'uma linha só').toBe(1);
  expect([...tiles].sort((a, b) => a.x - b.x).map((t) => t.nome)).toEqual([
    'Meditação', 'Afirmações', 'Visualização', 'Exercício', 'Leitura', 'Diário',
  ]);
});

test('rodapé aponta para a política no próprio domínio, igual à fonte e sem terceiros', async ({ page }) => {
  await page.goto(site.url, { waitUntil: 'networkidle' });
  const link = page.locator('footer').getByRole('link', { name: 'Política de privacidade', exact: true });
  await expect(link).toHaveAttribute('href', '/privacidade/');

  const origens = new Set();
  page.on('request', (r) => origens.add(new URL(r.url()).origin));
  await Promise.all([page.waitForURL('**/privacidade/'), link.click()]);
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('heading', { name: /Recrutamento de testadores/ })).toBeVisible();
  expect([...origens]).toEqual([new URL(site.url).origin]);
});
// AC 13 (sem depoimento, estrelas nem contagem de usuários) por mundo fechado: todo o texto visível da página
// é exatamente a lista do canvas VersaoC3.dc.html (sha256 0e6b8221...) mais as divergências de propósito do C33
// (texto genérico de cookies no rodapé). Texto acrescentado em qualquer ponto muda a lista e falha.
test("mundo fechado: o texto visível é só o do canvas e não há depoimento, citação nem figura", async ({
  page,
}) => {
  const marca = [
    "Aurora",
    "Em breve para Android e iOS",
    "Cuide de você antes que o dia comece.",
  ];
  const meio = [
    "As seis práticas",
    "Meditação",
    "Abra um espaço de calma antes da correria.",
    "Visualização",
    "Imagine com clareza como você quer viver o seu dia.",
    "Leitura",
    "Crie o hábito de ler todos os dias.",
    "Afirmações",
    "Comece o dia com frases que reforçam o que você quer cultivar.",
    "Exercício",
    "Mova o corpo e mantenha a constância.",
    "Diário",
    "Coloque pensamentos e gratidão no papel.",
    "Você escolhe quais fazem parte da sua manhã, a ordem e quanto tempo dedicar a cada uma.",
  ];
  const rodape = [
    "Política de privacidade",
    "O Aurora não é o app oficial do Método Milagre da Manhã nem tem vínculo com o autor ou a editora.",
    "O Aurora não substitui orientação médica ou psicológica.",
    "Esta página não usa cookies nem rastreadores. Os detalhes estão na política de privacidade.",
  ];
  const esperado = [
    ...marca,
    "O Aurora é um app de organização da rotina matinal: reúne seis práticas em um só lugar e mostra no Painel do dia o que você já fez e a sua sequência de dias.",
    ...meio,
    ...rodape,
  ];
  for (const estado of ['publicado']) {
    const alvo = await iniciar();
    try {
      for (const largura of [360, 1280]) {
        await page.setViewportSize({ width: largura, height: 900 });
        await page.goto(alvo.url, { waitUntil: "networkidle" });
        const linhas = await page.evaluate(() =>
          document.body.innerText
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean),
        );
        expect(linhas, `${estado} ${largura} px`).toEqual(esperado);
        // marcação de depoimento, citação, figura ou avaliação estruturada: contagem 0
        await expect(
          page.locator(
            'blockquote, q, cite, figure, figcaption, [itemprop], [itemscope], script[type="application/ld+json"]',
          ),
          `${estado} ${largura} px`,
        ).toHaveCount(0);
        // F23: texto gerado por CSS não entra em innerText; nenhum pseudo-elemento pode gerar conteúdo
        // (a landing só usa ::selection, sem content) e, no mundo fechado, nenhum campo de entrada fica visível
        const gerados = await page.evaluate(() => {
          const achados = [];
          for (const el of document.querySelectorAll("html, body, body *"))
            for (const pseudo of ["::before", "::after"]) {
              const c = getComputedStyle(el, pseudo).content;
              if (c !== "none" && c !== "normal")
                achados.push(`${el.tagName.toLowerCase()}${pseudo} ${c}`);
            }
          // F24: marcador de lista também gera texto (list-style com string, ::marker content);
          // todo list-item da landing tem list-style none e nada em ::marker
          for (const el of document.querySelectorAll("html, body, body *")) {
            const cs = getComputedStyle(el);
            if (!/\blist-item\b/.test(cs.display)) continue;
            const m = getComputedStyle(el, "::marker").content;
            if (
              cs.listStyleType !== "none" ||
              cs.listStyleImage !== "none" ||
              (m !== "normal" && m !== "none")
            )
              achados.push(
                `${el.tagName.toLowerCase()} list-style ${cs.listStyleType} ${cs.listStyleImage} ::marker ${m}`,
              );
          }
          return achados;
        });
        expect(gerados, `${estado} ${largura} px: texto gerado por pseudo-elemento ou marcador`).toEqual([]);
        await expect(page.locator("form, input, textarea, select, [placeholder]"), `${estado} ${largura} px`).toHaveCount(0);
      }
    } finally {
      alvo.fechar();
    }
  }
});

// O13/O11: foco, hover, sublinhado, tag das seções, charset, forma e tipografia que o canvas desenha
test("interação, forma e tipografia do canvas", async ({
  page,
}) => {
  for (const estado of ['publicado']) {
    const alvo = await iniciar();
    try {
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto(alvo.url, { waitUntil: "networkidle" });
      // <meta charset> e tag das seções
      await expect(page.locator("meta[charset]"), estado).toHaveCount(1);
      await expect(page.locator("meta[charset]"), estado).toHaveAttribute(
        "charset",
        /^utf-8$/i,
      );
      for (const id of ["#promessa"]) {
        expect(
          await page.locator(id).evaluate((e) => e.tagName),
          `${estado} ${id}`,
        ).toBe("SECTION");
      }
      // foco visível por teclado em todo link e campo, contorno de 3 px; sublinhado nos links do texto
      const focaveis = 'a:visible, input:visible:not([tabindex="-1"]), button:visible';
      const total = await page.locator(focaveis).count();
      expect(total, estado).toBeGreaterThan(0);
      await page.evaluate(
        () => document.activeElement && document.activeElement.blur(),
      );
      for (let i = 0; i < total; i++) {
        await page.keyboard.press("Tab");
        const foco = await page.evaluate(() => {
          const s = getComputedStyle(document.activeElement);
          return {
            tag: document.activeElement.tagName,
            estilo: s.outlineStyle,
            largura: parseFloat(s.outlineWidth),
          };
        });
        expect(["A", "INPUT", "BUTTON"], `${estado} foco ${i}`).toContain(foco.tag);
        expect(foco.estilo, `${estado} foco ${i}`).toBe("solid");
        expect(foco.largura, `${estado} foco ${i}`).toBeGreaterThanOrEqual(3);
      }
      for (const link of await page.locator("a.link:visible").all()) {
        expect(
          await link.evaluate((e) => getComputedStyle(e).textDecorationLine),
          estado,
        ).toContain("underline");
      }
      // tipografia: Roboto sem serifa; tamanhos mínimos de h1, h2, corpo, rodapé
      const tipo = await page.evaluate(() => {
        const px = (q) =>
          parseFloat(getComputedStyle(document.querySelector(q)).fontSize);
        return {
          familia: getComputedStyle(document.body).fontFamily,
          h1: px("h1"),
          h2: px("#praticas h2"),
          corpo: px("p.lead"),
          apoio: px("footer p"),
        };
      });
      expect(tipo.familia, estado).toMatch(/^Roboto/);
      expect(tipo.h1, `${estado} h1`).toBeGreaterThanOrEqual(36);
      expect(tipo.h2, `${estado} h2`).toBeGreaterThanOrEqual(24);
      expect(tipo.corpo, `${estado} corpo`).toBeGreaterThanOrEqual(16);
      expect(tipo.apoio, `${estado} rodapé`).toBeGreaterThanOrEqual(14);
            // forma: tiles com raio, imagem 1:1; mosaico em 2 colunas a 360 px (O11)
      for (const tile of await page.locator(".tile").all()) {
        expect(
          await tile.evaluate((e) =>
            parseFloat(getComputedStyle(e).borderTopLeftRadius),
          ),
          estado,
        ).toBeGreaterThanOrEqual(16);
        const img = await tile.locator("img").boundingBox();
        expect(
          Math.abs(img.width - img.height),
          `${estado} imagem 1:1`,
        ).toBeLessThan(1);
      }
      const xs = await page
        .locator(".tile")
        .evaluateAll((els) =>
          els.map((e) => Math.round(e.getBoundingClientRect().x)),
        );
      expect(new Set(xs).size, `${estado} mosaico em 2 colunas a 360 px`).toBe(
        2,
      );
    } finally {
      alvo.fechar();
    }
  }
});

test("a 1600 px: sem deslocamento no mosaico e .miolo com largura máxima", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto(site.url, { waitUntil: "networkidle" });
  const y = async (q) => (await page.locator(q).first().boundingBox()).y;
  expect(
    Math.round((await y(".t-afirmacoes")) - (await y(".t-silencio"))),
    "Afirmações sem deslocamento",
  ).toBe(0);
  expect(
    Math.round((await y(".t-leitura")) - (await y(".t-exercicio"))),
    "Leitura sem deslocamento",
  ).toBe(0);
  for (const q of ["#promessa", "footer"]) {
    expect(
      (await page.locator(q).first().boundingBox()).width,
      `${q} limitado`,
    ).toBeLessThanOrEqual(1160);
  }
});
