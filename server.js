import { createApp } from './src/app.js';
import { config } from './src/config.js';
import { startWorker } from './src/notify.js';
import { startMaintenance } from './src/maintenance.js';
import { closeDb } from './src/db.js';

const app = createApp();
const server = app.listen(config.port, config.host, () => {
  console.log(`Cravattino listening on http://${config.host}:${config.port} (${config.isProd ? 'production' : 'development'})`);
  if (!config.isProd) console.log(`Admin (development): ${config.publicUrl}${config.adminPath}/login`);
});
server.headersTimeout = 20_000;
server.requestTimeout = 60_000;
server.keepAliveTimeout = 5_000;
startWorker();
startMaintenance();

function shutdown() { server.close(() => { closeDb(); process.exit(0); }); setTimeout(() => process.exit(1), 10_000).unref(); }
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
process.on('unhandledRejection', (e) => console.error('[unhandledRejection]', e?.message || e));
