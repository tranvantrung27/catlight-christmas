import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const sourceRoot = resolve(root, 'src') + sep;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = resolve(root, pathname === '/' ? 'index.html' : '.' + pathname);
    const permitted = file === resolve(root, 'index.html') || file.startsWith(sourceRoot);
    const type = types[extname(file)];
    if (permitted && type && (await stat(file)).isFile()) {
      response.writeHead(200, { 'Content-Type': type + '; charset=utf-8' });
      const stream = createReadStream(file);
      stream.on('error', () => response.destroy());
      stream.pipe(response);
      return;
    }
  } catch (error) {
    if (!(error instanceof URIError) && error.code !== 'ENOENT' && error.code !== 'ENOTDIR') {
      console.error(error.message);
    }
  }
  response.writeHead(404).end('Not found');
}).listen(Number(process.env.PORT ?? 4173), '127.0.0.1', function () {
  console.log('Catlight Christmas · http://127.0.0.1:' + this.address().port);
});
