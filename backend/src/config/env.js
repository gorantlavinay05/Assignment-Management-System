import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const REQUIRED_VARS = [
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
  'JWT_SECRET',
];

export const validateEnv = (sourceEnv = process.env) => {
  const missing = REQUIRED_VARS.filter(
    (key) => !sourceEnv[key] || String(sourceEnv[key]).trim() === ''
  );

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}`
    );
  }

  const dbPort = Number(sourceEnv.DB_PORT);
  if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) {
    throw new Error('Invalid DB_PORT: must be an integer between 1 and 65535');
  }

  const appPort = sourceEnv.PORT ? Number(sourceEnv.PORT) : 5000;
  if (!Number.isInteger(appPort) || appPort < 1 || appPort > 65535) {
    throw new Error('Invalid PORT: must be an integer between 1 and 65535');
  }

  const jwtSecret = String(sourceEnv.JWT_SECRET).trim();
  if (jwtSecret.length < 32) {
    throw new Error('Invalid JWT_SECRET: must be at least 32 characters long');
  }

  const bcryptSaltRounds = sourceEnv.BCRYPT_SALT_ROUNDS
    ? Number(sourceEnv.BCRYPT_SALT_ROUNDS)
    : 12;
  if (
    !Number.isInteger(bcryptSaltRounds) ||
    bcryptSaltRounds < 10 ||
    bcryptSaltRounds > 15
  ) {
    throw new Error(
      'Invalid BCRYPT_SALT_ROUNDS: must be an integer between 10 and 15'
    );
  }

  return {
    nodeEnv: sourceEnv.NODE_ENV || 'development',
    port: appPort,
    corsOrigin: sourceEnv.CORS_ORIGIN || 'http://localhost:5173',
    db: {
      host: String(sourceEnv.DB_HOST).trim(),
      port: dbPort,
      database: String(sourceEnv.DB_NAME).trim(),
      user: String(sourceEnv.DB_USER).trim(),
      password: String(sourceEnv.DB_PASSWORD),
    },
    jwt: {
      secret: jwtSecret,
      expiresIn: sourceEnv.JWT_EXPIRES_IN || '1d',
    },
    auth: {
      bcryptSaltRounds,
      cookieName: sourceEnv.AUTH_COOKIE_NAME || 'joineazy_token',
    },
  };
};

const env = validateEnv(process.env);

export default env;
