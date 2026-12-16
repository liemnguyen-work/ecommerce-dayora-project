/**
 * Kiểm tra khả năng truy cập các tuyến triển khai bằng GET hoặc POST với dữ liệu rỗng. Kết quả
 * chỉ phản ánh tuyến có phản hồi, không chứng minh nghiệp vụ đã thành công.
 */

const baseUrl = process.argv[2] ?? 'https://ecommerce-dayora-project.vercel.app';

const routes = [
  ['GET', '/api/health'],
  ['GET', '/api/products'],
  ['GET', '/api/categories'],
  ['POST', '/api/kits/build'],
  ['GET', '/api/kits/options'],
  ['POST', '/api/kits/ai-parse'],
  ['POST', '/api/kits/ai-chat'],
  ['POST', '/api/auth/oauth'],
  ['GET', '/api/reviews/reviewable'],
  ['POST', '/api/payments/sepay/webhook'],
];

const results = [];
let sha;

for (const [method, path] of routes) {
  const route = `${method} ${path}`;
  const options = {
    method,
    signal: AbortSignal.timeout(60_000),
  };

  if (method === 'POST') {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = '{}';
  }

  try {
    const response = await fetch(new URL(path, baseUrl), options);
    const passed = response.status !== 404 && response.status < 500;

    results.push({
      route,
      mã: response.status,
      đạt: passed ? 'Có' : 'Không',
    });

    if (path === '/api/health' && response.ok) {
      const health = await response.json().catch(() => null);
      sha = health?.sha;
    }
  } catch (error) {
    results.push({
      route,
      mã: error instanceof Error ? error.name : 'Lỗi kết nối',
      đạt: 'Không',
    });
  }
}

console.table(results);
console.log(`SHA: ${sha ?? 'Chưa thấy trường sha trong /api/health'}`);

if (results.some((result) => result.đạt === 'Không')) {
  process.exitCode = 1;
}
