import { checkDatabaseHealth, formatDbError } from '../config/db.js';

export const getHealth = async (req, res) => {
  const timestamp = new Date().toISOString();

  try {
    const dbHealth = await checkDatabaseHealth();
    res.status(200).json({
      status: 'ok',
      message: 'Joineazy backend is running',
      database: {
        status: 'up',
        latencyMs: dbHealth.latencyMs,
      },
      timestamp,
    });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      message: 'Database connection check failed',
      database: {
        status: 'down',
        error: formatDbError(err),
      },
      timestamp,
    });
  }
};
