import app from './app.js';
import env from './config/env.js';
import { checkDatabaseHealth, closePool, formatDbError } from './config/db.js';

let server;

const startServer = async () => {
  try {
    await checkDatabaseHealth();
    const dbTarget = env.db.connectionString
      ? 'via DATABASE_URL'
      : `${env.db.database} at ${env.db.host}:${env.db.port}`;
    console.log(`Connected to PostgreSQL (${dbTarget})`);

    server = app.listen(env.port, () => {
      console.log(`Joineazy backend running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to connect to PostgreSQL on startup:', formatDbError(err));
    await closePool().catch(() => {});
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await closePool();
    console.log('Database pool closed. Shutdown complete.');
    process.exit(0);
  } catch (err) {
    console.error('Error during shutdown:', err.message);
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
