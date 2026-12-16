/**
 * Cấu hình Prisma CLI, đường dẫn schema, migration và kết nối dành cho tác vụ dữ liệu.
 */

import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Lệnh quản lý phiên bản dữ liệu dùng DIRECT_URL (cổng Supabase 5432).
// Ứng dụng chạy dùng DATABASE_URL (bộ gom kết nối, cổng 6543).
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: process.env['DIRECT_URL'] ?? process.env['DATABASE_URL'],
  },
});
