const http = require('http');
const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const PIXEL = /var PIXEL_ID = "[^"]*";/;

// Serve a landing do disco. Troca o `PIXEL_ID` em memória (`pixelId` liga o Pixel, sem ele fica desligado).
function iniciar({ pixelId } = {}) {
  const servidor = http.createServer((req, res) => {
    const rota = req.url.split('?')[0];
    const arquivo = path.join(RAIZ, rota.endsWith('/') ? rota + 'index.html' : rota);
    if (!arquivo.startsWith(RAIZ) || !fs.existsSync(arquivo) || fs.statSync(arquivo).isDirectory()) {
      res.writeHead(404);
      return res.end();
    }
    let corpo = fs.readFileSync(arquivo);
    if (arquivo === path.join(RAIZ, 'index.html')) {
      const html = corpo.toString('utf8');
      if (!PIXEL.test(html)) throw new Error('PIXEL_ID não encontrado em index.html');
      corpo = Buffer.from(html.replace(PIXEL, () => `var PIXEL_ID = ${JSON.stringify(pixelId || '')};`));
    }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arquivo)] || 'application/octet-stream' });
    res.end(corpo);
  });
  return new Promise((resolve) => {
    servidor.listen(0, '127.0.0.1', () => {
      resolve({ url: `http://127.0.0.1:${servidor.address().port}/`, fechar: () => servidor.close() });
    });
  });
}

module.exports = { iniciar, RAIZ };
