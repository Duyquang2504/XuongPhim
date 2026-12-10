import { spawn } from 'node:child_process';
import { createFixtureServer } from './fixture-server.mjs';

const server = createFixtureServer();
await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});
const apiOrigin = `http://127.0.0.1:${server.address().port}`;
const portIndex = process.argv.indexOf('--port');
const port = portIndex >= 0 ? process.argv[portIndex + 1] : '3000';
console.log(`DEMO: dữ liệu mẫu, không phát phim thật. http://localhost:${port}`);
const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '--port', port], {
  stdio: 'inherit',
  env: { ...process.env, MOVIE_API_BASE_URL: apiOrigin, NGUONC_API_BASE_URL: apiOrigin, SITE_URL: `http://localhost:${port}`, MOVIE_DEMO_MODE: 'true' },
});
let closing = false;
function stop() {
  if (closing) return;
  closing = true;
  child.kill();
  server.close();
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
child.on('error', error => { console.error(error.message); stop(); process.exitCode = 1; });
child.on('exit', code => { server.close(); process.exitCode = code ?? 0; });
