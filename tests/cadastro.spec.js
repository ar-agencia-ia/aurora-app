const { test, expect } = require("@playwright/test");
const { iniciar } = require("./servidor");

// A landing é só informativa: não coleta cadastro e não fala em teste.
test("sem formulário, sem botão de entrada e sem texto de teste", async ({
  page,
}) => {
  const alvo = await iniciar();
  try {
    await page.goto(alvo.url, { waitUntil: "networkidle" });
    await expect(page.locator("form, input, textarea, select")).toHaveCount(0);
    await expect(page.locator("[data-entrar]")).toHaveCount(0);
    await expect(page.locator("a[href*='docs.google.com/forms']")).toHaveCount(
      0,
    );
    const html = await page.content();
    expect(html).not.toMatch(
      /web3forms|teste fechado|ClicouEntrar|"track",\s*"Lead"/i,
    );
  } finally {
    alvo.fechar();
  }
});
