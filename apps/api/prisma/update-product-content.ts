
import 'dotenv/config';

import { createHash } from 'node:crypto';
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { isAbsolute, join } from 'node:path';

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

import {
  createContentPreview,
  applyContentPreview,
  validatePreview,
  type ContentPreview,
} from './update-product-content-core.js';

class SafetyError extends Error {}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new SafetyError(`${name} is required`);
  }

  return value;
}

function sha256(value: Buffer | string): string {
  return createHash('sha256')
    .update(value)
    .digest('hex');
}

function json(value: unknown): string {
  return JSON.stringify(value, null, 2) + '\n';
}

function backupFromPreview(preview: ContentPreview) {
  return {
    version: 1,
    target: preview.target,
    capturedAt: preview.createdAt,
    products: preview.products.map((entry) => ({
      id: entry.id,
      slug: entry.slug,
      name: entry.name,
      description: entry.before.description,
      guide: entry.before.guide,
    })),
  };
}

function getDatabaseTarget() {
  const connectionString = requireEnv('DATABASE_URL');
  const environment = requireEnv('CONTENT_TARGET');

  let url: URL;

  try {
    url = new URL(connectionString);
  } catch {
    throw new SafetyError('Invalid database URL');
  }

  if (
    !['postgres:', 'postgresql:'].includes(url.protocol)
  ) {
    throw new SafetyError('Invalid database protocol');
  }

  const username = decodeURIComponent(url.username);
  const database = decodeURIComponent(
    url.pathname.slice(1),
  );
  if (url.hash) {
    throw new SafetyError(
      'Database URL must not contain a fragment',
    );
  }

  const allowedParams = new Set([
    'schema',
    'sslmode',
  ]);

  const seenParams = new Set<string>();

  for (const [key, value] of url.searchParams) {
    if (
      !allowedParams.has(key) ||
      seenParams.has(key)
    ) {
      throw new SafetyError(
        'Unexpected or duplicate database connection option',
      );
    }

    seenParams.add(key);

    if (
      key === 'schema' &&
      value !== 'public'
    ) {
      throw new SafetyError(
        'Database schema must be public',
      );
    }

    if (
      key === 'sslmode' &&
      ![
        'require',
        'verify-ca',
        'verify-full',
      ].includes(value)
    ) {
      throw new SafetyError(
        'Unsafe database SSL mode',
      );
    }
  }
  if (environment === 'local') {
    if (
      url.hostname !== '127.0.0.1' ||
      url.port !== '5546' ||
      username !== 'dayora' ||
      ![
        'dayora_p6_test',
        'dayora_p6_content_test',
      ].includes(database)
    ) {
      throw new SafetyError(
        'Local database identity mismatch',
      );
    }

    return {
      connectionString,
      target: `local:127.0.0.1:5546/${database}`,
      database,
      username,
      environment,
      hostname: url.hostname,
    };
  }

  if (environment !== 'demo') {
    throw new SafetyError(
      'CONTENT_TARGET must be local or demo',
    );
  }

  const projectRef = requireEnv(
    'CONTENT_DEMO_PROJECT_REF',
  );

  if (!/^[a-z0-9]{20}$/.test(projectRef)) {
    throw new SafetyError(
      'Invalid approved Supabase project reference',
    );
  }

  if (
    !['require', 'verify-ca', 'verify-full'].includes(
      url.searchParams.get('sslmode') ?? '',
    )
  ) {
    throw new SafetyError(
      'Supabase demo requires an explicit SSL mode',
    );
  }
  const directConnection =
    url.hostname === `db.${projectRef}.supabase.co` &&
    (url.port === '5432' || url.port === '') &&
    username === 'postgres';

  const sessionPooler =
    url.hostname.endsWith('.pooler.supabase.com') &&
    url.port === '5432' &&
    username === `postgres.${projectRef}`;

  if (
    database !== 'postgres' ||
    (!directConnection && !sessionPooler)
  ) {
    throw new SafetyError(
      'Supabase demo project identity mismatch',
    );
  }

  return {
    connectionString,
    target: `supabase:${projectRef}/postgres`,
    database,
    username,
    environment,
    hostname: url.hostname,
  };
}

type DatabaseTarget = ReturnType<
  typeof getDatabaseTarget
>;

async function verifyDatabase(
  prisma: PrismaClient,
  target: DatabaseTarget,
) {
  const rows = await prisma.$queryRaw<
    {
      database: string;
      username: string;
      schema: string;
      recovery: boolean;
    }[]
  >`
    SELECT
      current_database()::text AS database,
      current_user::text AS username,
      current_schema()::text AS schema,
      pg_is_in_recovery() AS recovery
  `;

  const identity = rows[0];

  if (
    !identity ||
    identity.database !== target.database ||
    identity.schema !== 'public' ||
    identity.recovery ||
    (
      target.environment === 'local' &&
      identity.username !== 'dayora'
    ) ||
    (
      target.environment === 'demo' &&
      identity.username !== 'postgres'
    )
  ) {
    throw new SafetyError(
      'Connected database identity mismatch',
    );
  }

  // Stop rather than risk unexpected trigger side effects.
  const triggers = await prisma.$queryRaw<
    { name: string }[]
  >`
    SELECT t.tgname::text AS name
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = 'Product'
      AND NOT t.tgisinternal
      AND t.tgenabled <> 'D'
  `;

  if (triggers.length > 0) {
    throw new SafetyError(
      'Unexpected Product triggers: stop for review',
    );
  }

  return {
    target: target.target,
    hostname: target.hostname,
    database: identity.database,
    schema: identity.schema,
    verified: true,
  };
}

function getPreviewDirectory(): string {
  const directory = requireEnv(
    'CONTENT_PREVIEW_DIR',
  );

  if (!isAbsolute(directory)) {
    throw new SafetyError(
      'Preview directory must be an absolute path',
    );
  }

  return directory;
}

function loadPreview(directory: string) {
  const raw = readFileSync(
    join(directory, 'preview.json'),
  );

  const preview = JSON.parse(
    raw.toString('utf8'),
  ) as ContentPreview;

  validatePreview(preview, preview.target);

  const digest = sha256(raw);

  const savedDigest = readFileSync(
    join(directory, 'preview.sha256'),
    'utf8',
  ).trim();

  if (digest !== savedDigest) {
    throw new SafetyError(
      'Preview SHA256 mismatch',
    );
  }

  const backup = readFileSync(
    join(directory, 'backup.json'),
    'utf8',
  );

  if (backup !== json(backupFromPreview(preview))) {
    throw new SafetyError(
      'Backup does not match reviewed preview',
    );
  }

  return {
    preview,
    digest,
  };
}

function summarize(preview: ContentPreview) {
  const changed = preview.products.filter(
    (entry) =>
      entry.before.description !==
        entry.after.description ||
      entry.before.guide !== entry.after.guide,
  ).length;

  return {
    products: preview.products.length,
    changed,
    unchanged: preview.products.length - changed,
  };
}

async function main() {
  const args = process.argv.slice(2);

  if (
    args.length !== 1 ||
    ![
      '--preview',
      '--validate',
      '--apply',
    ].includes(args[0])
  ) {
    throw new SafetyError(
      'Choose exactly one mode: --preview, --validate or --apply',
    );
  }

  const mode = args[0];
  const directory = getPreviewDirectory();

  if (mode === '--validate') {
    const { preview, digest } =
      loadPreview(directory);

    console.log(json({
      mode: 'OFFLINE_VALIDATION',
      target: preview.target,
      previewSha256: digest,
      ...summarize(preview),
      databaseConnected: false,
      databaseWritten: false,
    }));

    return;
  }

  const target = getDatabaseTarget();

  let approved:
    | ReturnType<typeof loadPreview>
    | undefined;

  if (mode === '--apply') {
    approved = loadPreview(directory);

    validatePreview(
      approved.preview,
      target.target,
    );

    if (
      requireEnv('CONTENT_APPLY_APPROVAL') !==
      approved.digest
    ) {
      throw new SafetyError(
        'Explicit preview SHA256 approval required',
      );
    }

    if (
      target.environment === 'demo' &&
      process.env.CONTENT_DEMO_CONFIRM !==
        target.target
    ) {
      throw new SafetyError(
        'Explicit Supabase demo confirmation required',
      );
    }
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: target.connectionString,
    }),
  });

  try {
    const identity = await verifyDatabase(
      prisma,
      target,
    );

    if (mode === '--preview') {
      const preview = await createContentPreview(
        prisma,
        target.target,
      );

      const raw = json(preview);
      const digest = sha256(raw);

      // A new directory is mandatory:
      // never overwrite an earlier backup.
      mkdirSync(directory, {
        mode: 0o700,
      });

      writeFileSync(
        join(directory, 'backup.json'),
        json(backupFromPreview(preview)),
        { flag: 'wx', mode: 0o600 },
      );

      writeFileSync(
        join(directory, 'preview.json'),
        raw,
        { flag: 'wx', mode: 0o600 },
      );

      writeFileSync(
        join(directory, 'preview.sha256'),
        digest + '\n',
        { flag: 'wx', mode: 0o600 },
      );

      console.log(json({
        mode: 'PREVIEW_ONLY',
        identity,
        directory,
        previewSha256: digest,
        ...summarize(preview),
        databaseWritten: false,
      }));

      return;
    }

    if (!approved) {
      throw new SafetyError(
        'Approved preview is required',
      );
    }

    const result = await applyContentPreview(
      prisma,
      approved.preview,
      target.target,
    );

    console.log(json({
      mode: 'APPLIED',
      identity,
      previewSha256: approved.digest,
      appliedAt: new Date().toISOString(),
      ...result,
      databaseWritten: result.updated > 0,
    }));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  if (error instanceof SafetyError) {
    console.error(`STOP: ${error.message}`);
  } else if (
    error instanceof Error &&
    /^(Product count mismatch|Product identity mismatch|Product changed after preview|Concurrent content change|Invalid preview|Modified or invalid preview|Invalid backup content|Invalid product ID)/.test(
      error.message,
    )
  ) {
    console.error(`STOP: ${error.message}`);
  } else {
    // Avoid printing credentials or raw connection errors.
    console.error(
      'STOP: operation failed. Inspect the error locally without sharing credentials.',
    );
  }

  process.exitCode = 1;
});
