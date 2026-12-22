/**
 * Máy chủ xem thử Kit Builder bằng dữ liệu riêng, không ghi thanh toán hay dữ liệu thật.
 */

/** Bản xem trước chỉ nghe tại máy local, dùng KitService và bộ tính toán thật với dữ liệu tạm, giữ nguyên môi trường, database và thanh toán. */
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '..');
require('reflect-metadata');
const { KitService } = require(path.join(root, 'apps/api/dist/kit/kit.service.js'));
const { BuildKitDto, AdjustKitDto } = require(path.join(root, 'apps/api/dist/kit/kit.dto.js'));
const { plainToInstance } = require('class-transformer');
const { validate } = require('class-validator');
const scenarios = ['PICNIC', 'DATE', 'BEACH'];
const fields = [['seating', 'shared', 1, 'người'], ['drink_personal', 'per_person', 1, 'bình'], ['food_container', 'per_person', 1, 'hộp'], ['tissue', 'per_person', 10, 'tờ'], ['trash_bag', 'per_person', 1, 'túi']];
const rules = scenarios.flatMap(scenario => fields.map(([useType, mode, perPerson, unit]) => ({ scenario, useType, mode, perPerson, unit, essential: true })));
/**
 * Tạo bộ dữ liệu minh họa theo nhu cầu để kiểm tra giới hạn nút số lượng.
 */
function sample(code, name, useType, price, unit, unitQty = 1, capacityPeople = null) {
  return { id: code, code, useType, price, salePrice: null, unit, unitQty, capacityPeople, stock: 100, reserved: 0, status: 'ACTIVE', product: { name, status: 'ACTIVE', scenarios } };
}
const skus = [sample('DAY-TM-002', 'Thảm picnic gấp gọn 4 người', 'seating', 199000, 'Tấm', 1, 4), sample('DAY-TM-001', 'Thảm picnic gấp gọn 2 người', 'seating', 129000, 'Tấm', 1, 2), sample('DAY-BL-001', 'Bình nước cá nhân 750 ml', 'drink_personal', 139000, 'Bình'), sample('DAY-HD-002', 'Hộp đựng thực phẩm 600 ml', 'food_container', 59000, 'Hộp'), sample('DAY-VS-002', 'Khăn giấy khô gói 100 tờ', 'tissue', 19000, 'Gói', 100), sample('DAY-VS-001', 'Túi thu gom rác 20 lít cuộn 20 túi', 'trash_bag', 29000, 'Cuộn', 20)];
// Mô phỏng ba truy vấn cho bộ quy tắc thứ nhất, danh sách SKU và phí giao cố định 30.000 đồng.
const kit = new KitService({ ruleSet: { findFirst: async () => ({ version: 1, rules }) }, sku: { findMany: async () => skus }, shippingRate: { findUnique: async () => ({ fee: 30000, freeFromValue: null }) } });
/**
 * Gửi phản hồi JSON cho yêu cầu trong bản xem thử.
 */
function reply(res, code, body) { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); }
/**
 * Đọc và chuyển nội dung yêu cầu JSON trong giới hạn dung lượng.
 */
async function body(req) { let raw = ''; for await (const chunk of req) { raw += chunk; if (raw.length > 20000) throw new Error('Dữ liệu quá lớn'); } return raw ? JSON.parse(raw) : {}; }
/**
 * Xử lý các API mô phỏng phục vụ thao tác Kit Builder tại localhost.
 */
async function request(req, res) {
  const url = new URL(req.url, 'http://127.0.0.1:4182');
  try {
    if (req.method === 'GET' && url.pathname === '/health') return reply(res, 200, { status: 'ok', service: 'dayora-kit-minimum-preview', realDatabase: false, externalWrites: false, engine: 'real', fixtures: true });
    if (req.method === 'GET' && url.pathname === '/auth/me') return reply(res, 401, { message: 'Guest local preview' });
    if (req.method === 'GET' && url.pathname === '/cart') return reply(res, 200, { items: [], subtotal: 0, warnings: [] });
    if (req.method === 'GET' && url.pathname === '/kits/options') return reply(res, 200, await kit.options(url.searchParams.get('scenario'), url.searchParams.get('ruleId')));
    if (req.method === 'POST' && ['/kits/build', '/kits/adjust'].includes(url.pathname)) {
      const dto = plainToInstance(url.pathname.endsWith('/adjust') ? AdjustKitDto : BuildKitDto, await body(req));
      if ((await validate(dto, { whitelist: true, forbidNonWhitelisted: true })).length) return reply(res, 400, { message: 'Thông tin bộ chưa hợp lệ.' });
      return reply(res, 201, await kit.build(dto));
    }
    if (url.pathname.startsWith('/kits/ai-')) return reply(res, 503, { message: 'Bản local thử nút giảm không gọi AI thật. Hãy chỉnh thông tin ở form bên dưới.' });
    return reply(res, 403, { message: 'Bản local chỉ thử Kit, không ghi giỏ, đặt hàng hoặc thanh toán.' });
  } catch (error) { const result = error.getResponse?.(); return reply(res, error.getStatus?.() ?? 400, typeof result === 'object' ? result : { message: error.message }); }
}
(async () => {
  process.env.VITE_API_URL = '/api';
  const webRequire = require('node:module').createRequire(path.join(root, 'apps/web/package.json'));
  const { createServer } = await import(pathToFileURL(webRequire.resolve('vite')));
  const server = await createServer({ envDir: false, cacheDir: path.join(root, 'node_modules/.vite-kit-minimum-preview'), root: path.join(root, 'apps/web'), configFile: path.join(root, 'apps/web/vite.config.ts'), server: { host: '127.0.0.1', port: 4182, strictPort: true }, plugins: [{ name: 'kit-minimum-preview',
      /**
       * Gắn các API mô phỏng vào máy chủ phát triển.
       */
      configureServer(server) { server.middlewares.use('/api', (req, res) => { void request(req, res); }); },
      /**
       * Chèn nhãn để nhận biết rõ đây là bản xem thử dùng dữ liệu riêng.
       */
      transformIndexHtml() { return [{ tag: 'script', injectTo: 'body', children: "const b=document.createElement('div');b.textContent='LOCAL THỬ NÚT GIẢM - Dữ liệu mẫu, bộ tính Kit thật - Không ghi dữ liệu website';b.style.cssText='position:fixed;bottom:0;left:0;right:0;z-index:99999;padding:7px 12px;background:#fff0cd;color:#633c0b;text-align:center;font:12px/1.5 system-ui;pointer-events:none';document.body.append(b);document.body.style.paddingBottom='48px';" }]; } }] });
  await server.listen(); console.log('READY http://127.0.0.1:4182/tao-bo?scenario=PICNIC&people=3');
})().catch(error => { console.error(error.message); process.exitCode = 1; });
