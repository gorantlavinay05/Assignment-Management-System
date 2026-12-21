import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const REQUIRED_BASE_VARS = ['JWT_SECRET'];
const REQUIRED_DB_VARS = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const VALID_SAME_SITE = new Set(['lax', 'strict', 'none']);

const parseBooleanFlag = (value, name) => {
  if (value === undefined || value === null || String(value).trim() === '') {
    return undefined;
  }
  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'true') return true;
  if (normalized === 'false') return false;
  throw new Error(`Invalid ${name}: must be "true" or "false"`);
};

const parseCorsOrigins = (rawOrigin) => {
  const source = rawOrigin && String(rawOrigin).trim() !== ''
    ? String(rawOrigin)
    : 'http://localhost:5173';
  const origins = source
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (origins.length === 0) {
    throw new Error('Invalid CORS_ORIGIN: provide at least one origin');
  }
  return origins;
};

export const validateEnv = (sourceEnv = process.env) => {
  const nodeEnv = sourceEnv.NODE_ENV ? String(sourceEnv.NODE_ENV).trim() : 'development';
  const rawDatabaseUrl = sourceEnv.DATABASE_URL
    ? String(sourceEnv.DATABASE_URL).trim()
    : '';
  const hasDatabaseUrl = rawDatabaseUrl !== '';

  const requiredVars = hasDatabaseUrl
    ? REQUIRED_BASE_VARS
    : [...REQUIRED_DB_VARS, ...REQUIRED_BASE_VARS];

  const missing = requiredVars.filter(
    (key) => !sourceEnv[key] || String(sourceEnv[key]).trim() === ''
  );

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}`
    );
  }

  let dbConfig;
  const explicitSsl = parseBooleanFlag(sourceEnv.DB_SSL, 'DB_SSL');

  if (hasDatabaseUrl) {
    let parsedUrl;
    try {
      parsedUrl = new URL(rawDatabaseUrl);
    } catch {
      throw new Error('Invalid DATABASE_URL: must be a valid PostgreSQL connection URL');
    }
    if (!['postgres:', 'postgresql:'].includes(parsedUrl.protocol)) {
      throw new Error('Invalid DATABASE_URL: protocol must be postgres:// or postgresql://');
    }
    const urlRequiresSsl = parsedUrl.searchParams.get('sslmode') === 'require';
    dbConfig = {
      connectionString: rawDatabaseUrl,
      ssl: explicitSsl ?? (urlRequiresSsl || nodeEnv === 'production'),
    };
  } else {
    const dbPort = Number(sourceEnv.DB_PORT);
    if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) {
      throw new Error('Invalid DB_PORT: must be an integer between 1 and 65535');
    }
    dbConfig = {
      host: String(sourceEnv.DB_HOST).trim(),
      port: dbPort,
      database: String(sourceEnv.DB_NAME).trim(),
      user: String(sourceEnv.DB_USER).trim(),
      password: String(sourceEnv.DB_PASSWORD),
      ssl: explicitSsl ?? nodeEnv === 'production',
    };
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

  const rawSameSite = sourceEnv.COOKIE_SAME_SITE
    ? String(sourceEnv.COOKIE_SAME_SITE).trim().toLowerCase()
    : nodeEnv === 'production'
      ? 'none'
      : 'lax';

  if (!VALID_SAME_SITE.has(rawSameSite)) {
    throw new Error('Invalid COOKIE_SAME_SITE: must be "lax", "strict", or "none"');
  }

  const corsOrigins = parseCorsOrigins(sourceEnv.CORS_ORIGIN);

  return {
    nodeEnv,
    port: appPort,
    corsOrigin: corsOrigins[0],
    corsOrigins,
    db: dbConfig,
    jwt: {
      secret: jwtSecret,
      expiresIn: sourceEnv.JWT_EXPIRES_IN || '1d',
    },
    auth: {
      bcryptSaltRounds,
      cookieName: sourceEnv.AUTH_COOKIE_NAME || 'joineazy_token',
      cookieSameSite: rawSameSite,
    },
  };
};

const env = validateEnv(process.env);

export default env;
