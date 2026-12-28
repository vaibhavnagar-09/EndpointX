import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { rehydrateMonitors, stopAllMonitors } from './services/monitorScheduler.js';

let server;

async function startServer() {
  await connectDB();
  await rehydrateMonitors();

  const app = createApp();
  server = app.listen(env.PORT, () => {
    console.log(
      `[EndpointX] Server running in ${env.NODE_ENV} mode on http://localhost:${env.PORT}`
    );
  });
}

async function shutdown(signal) {
  console.log(`\n[EndpointX] Received ${signal}. Shutting down gracefully...`);
  stopAllMonitors();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer().catch((err) => {
  console.error('[EndpointX] Fatal startup error:', err.message);
  process.exit(1);
});
