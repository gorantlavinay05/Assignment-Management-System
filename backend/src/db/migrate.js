import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closePool, formatDbError, getClient } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MIGRATIONS_DIR = path.resolve(__dirname, '../../../database/migrations');

const BASELINE_TABLE_MAP = {
  '001_create_users_table.sql': 'users',
  '002_create_groups_table.sql': 'groups',
  '003_create_group_members_table.sql': 'group_members',
  '004_create_assignments_table.sql': 'assignments',
  '005_create_assignment_targets_table.sql': 'assignment_targets',
  '006_create_submission_confirmations_table.sql': 'submission_confirmations',
};

const sha256 = (content) =>
  crypto.createHash('sha256').update(content, 'utf8').digest('hex');

const loadMigrationFiles = async () => {
  const entries = await fs.readdir(MIGRATIONS_DIR, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.sql'))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));

  const migrations = [];
  for (const filename of files) {
    const fullPath = path.join(MIGRATIONS_DIR, filename);
    const sql = await fs.readFile(fullPath, 'utf8');
    migrations.push({
      filename,
      sql,
      checksum: sha256(sql),
    });
  }
  return migrations;
};

const getExistingPublicTables = async (client) => {
  const { rows } = await client.query(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`
  );
  return new Set(rows.map((row) => row.table_name));
};

const ensureSchemaMigrationsTable = async (client) => {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      filename VARCHAR(255) NOT NULL UNIQUE,
      checksum VARCHAR(64) NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
};

const getAppliedMigrations = async (client) => {
  const { rows } = await client.query(
    `SELECT filename, checksum, applied_at
     FROM schema_migrations
     ORDER BY filename ASC`
  );
  return new Map(rows.map((row) => [row.filename, row]));
};

export const getMigrationStatus = async () => {
  const client = await getClient();
  try {
    const migrations = await loadMigrationFiles();
    const existingTables = await getExistingPublicTables(client);
    const hasTrackingTable = existingTables.has('schema_migrations');
    const appliedMap = hasTrackingTable
      ? await getAppliedMigrations(client)
      : new Map();

    const report = migrations.map((migration) => {
      const recorded = appliedMap.get(migration.filename);
      if (recorded) {
        const checksumMatch = recorded.checksum === migration.checksum;
        return {
          filename: migration.filename,
          state: checksumMatch ? 'applied' : 'checksum_mismatch',
          appliedAt: recorded.applied_at,
        };
      }

      const baselineTable = BASELINE_TABLE_MAP[migration.filename];
      if (baselineTable && existingTables.has(baselineTable)) {
        return {
          filename: migration.filename,
          state: 'needs_reconciliation',
          appliedAt: null,
        };
      }

      return {
        filename: migration.filename,
        state: 'pending',
        appliedAt: null,
      };
    });

    return { hasTrackingTable, migrations: report };
  } finally {
    client.release();
  }
};

export const runMigrations = async () => {
  const client = await getClient();
  const summary = [];

  try {
    const migrations = await loadMigrationFiles();
    await ensureSchemaMigrationsTable(client);

    const existingTables = await getExistingPublicTables(client);
    const appliedMap = await getAppliedMigrations(client);

    for (const migration of migrations) {
      const recorded = appliedMap.get(migration.filename);
      if (recorded) {
        if (recorded.checksum !== migration.checksum) {
          throw new Error(
            `Checksum mismatch for already-applied migration: ${migration.filename}`
          );
        }
        summary.push({ filename: migration.filename, action: 'skipped (applied)' });
        continue;
      }

      const baselineTable = BASELINE_TABLE_MAP[migration.filename];
      if (baselineTable && existingTables.has(baselineTable)) {
        await client.query('BEGIN');
        try {
          await client.query(
            `INSERT INTO schema_migrations (filename, checksum)
             VALUES ($1, $2)
             ON CONFLICT (filename) DO NOTHING`,
            [migration.filename, migration.checksum]
          );
          await client.query('COMMIT');
        } catch (err) {
          await client.query('ROLLBACK');
          throw err;
        }
        summary.push({
          filename: migration.filename,
          action: `reconciled (existing table "${baselineTable}")`,
        });
        continue;
      }

      await client.query('BEGIN');
      try {
        await client.query(migration.sql);
        await client.query(
          `INSERT INTO schema_migrations (filename, checksum)
           VALUES ($1, $2)`,
          [migration.filename, migration.checksum]
        );
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }

      summary.push({ filename: migration.filename, action: 'applied' });
    }

    return summary;
  } finally {
    client.release();
  }
};

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectRun) {
  const command = process.argv[2] || 'up';

  (async () => {
    try {
      if (command === 'status') {
        const status = await getMigrationStatus();
        console.log(
          `schema_migrations table: ${status.hasTrackingTable ? 'present' : 'not yet created'}`
        );
        for (const item of status.migrations) {
          const ts = item.appliedAt ? ` (${item.appliedAt.toISOString()})` : '';
          console.log(`- ${item.filename}: ${item.state}${ts}`);
        }
      } else if (command === 'up') {
        const results = await runMigrations();
        for (const item of results) {
          console.log(`- ${item.filename}: ${item.action}`);
        }
      } else {
        console.error(`Unknown migration command: ${command}`);
        process.exitCode = 1;
      }
    } catch (err) {
      console.error('Migration error:', formatDbError(err));
      process.exitCode = 1;
    } finally {
      await closePool().catch(() => {});
    }
  })();
}
