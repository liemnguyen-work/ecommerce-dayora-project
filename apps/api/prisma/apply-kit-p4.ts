/**
 * Điểm chạy tác vụ áp dụng dữ liệu Kit Builder từ bản xem trước đã duyệt.
 */

import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import {
  applyKitP4,
  assertApprovedAdminId,
  validatePreview,
  type ApprovedPreview,
} from './apply-kit-p4-core.js';

const APPROVED_PREVIEW_SHA256 =
  'a2bddf31ab907e6eace8a2fbd950735d01bbb8f48eabfb858d81f898dd45e16c';

/**
 * Đọc cấu hình và bản xem trước, gọi nghiệp vụ áp dụng rồi đóng kết nối cơ sở dữ liệu.
 */
async function main() {
  const previewPath = process.env.KIT_PREVIEW_PATH;

  if (!previewPath) {
    throw new Error('KIT_PREVIEW_PATH is required');
  }

  const raw = readFileSync(previewPath);

  const sha = createHash('sha256')
    .update(raw)
    .digest('hex');

  if (sha !== APPROVED_PREVIEW_SHA256) {
    throw new Error('Approved preview SHA256 mismatch');
  }

  const preview = JSON.parse(
    raw.toString('utf8'),
  ) as ApprovedPreview;

  validatePreview(preview);

  if (!process.argv.includes('--apply')) {
    console.log(
      JSON.stringify(
        {
          mode: 'OFFLINE_VALIDATION',
          previewSha256: sha,
          skuChanges: 3,
          productChanges: 2,
          ruleCount: 21,
          databaseConnected: false,
          databaseWritten: false,
        },
        null,
        2,
      ),
    );

    return;
  }

  if (
    process.env.KIT_APPLY_APPROVAL !==
    APPROVED_PREVIEW_SHA256
  ) {
    throw new Error(
      'Explicit apply approval is required',
    );
  }

  const adminId = process.env.KIT_ADMIN_ID;

  if (!adminId) {
    throw new Error(
      'Liêm-approved KIT_ADMIN_ID is required',
    );
  }

  assertApprovedAdminId(adminId);

  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('DATABASE_URL is required');
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  try {
    const result = await prisma.$transaction(
      (tx) => applyKitP4(tx, preview, adminId),
      {
        isolationLevel: 'ReadCommitted',
        maxWait: 10000,
        timeout: 30000,
      },
    );

    console.log(
      JSON.stringify(
        {
          mode: 'APPLIED',
          previewSha256: sha,
          appliedAt: new Date().toISOString(),
          ...result,
          databaseWritten: true,
        },
        null,
        2,
      ),
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
