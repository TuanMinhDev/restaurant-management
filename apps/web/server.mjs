import { createServer } from 'node:http';
import next from 'next';

const dev = process.argv.includes('--dev');
const port = Number(process.env.WEB_PORT ?? 3100);
const app = next({ dev, dir: import.meta.dirname, port, hostname: 'localhost' });

function appendClientAddress(request) {
  const forwarded = request.headers['x-forwarded-for'];
  const address = request.socket.remoteAddress ?? '';
  request.headers['x-forwarded-for'] = forwarded ? `${forwarded}, ${address}` : address;
}

await app.prepare();
const handle = app.getRequestHandler();
const handleUpgrade = app.getUpgradeHandler();

const server = createServer((request, response) => {
  appendClientAddress(request);
  void handle(request, response);
});
server.on('upgrade', (request, socket, head) => void handleUpgrade(request, socket, head));
server.listen(port, () => console.log(`Web đang chạy tại http://localhost:${port}`));
