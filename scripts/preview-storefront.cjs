/**
 * Máy chủ xem thử giao diện bằng dữ liệu trong bộ nhớ, không ghi cơ sở dữ liệu hay thanh toán
 * thật.
 */

// Bản xem trước cục bộ dùng dữ liệu tạm, giữ nguyên .env, database, thanh toán và dữ liệu bên ngoài.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');
const { randomUUID } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const ts = require(path.join(root, 'node_modules/typescript'));
require(path.join(root, 'node_modules/reflect-metadata'));
const { plainToInstance } = require(path.join(root, 'node_modules/class-transformer'));
const { validate } = require(path.join(root, 'node_modules/class-validator'));
const { PromotionDto } = require(path.join(root, 'apps/api/dist/promotions/admin-promotions.dto.js'));
const { PromotionsService } = require(path.join(root, 'apps/api/dist/promotions/promotions.service.js'));
const { AdminPromotionsService } = require(path.join(root, 'apps/api/dist/promotions/admin-promotions.service.js'));
const { CatalogService } = require(path.join(root, 'apps/api/dist/catalog/catalog.service.js'));
/**
 * Chuyển dữ liệu TypeScript thành đối tượng trong ngữ cảnh chạy riêng để phục vụ xem thử.
 */
function evaluate(source) {
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const context = { exports: {} }; vm.runInNewContext(code, context); return context.exports;
}
const seed = fs.readFileSync(path.join(root, 'apps/api/prisma/seed.ts'), 'utf8');
const tree = ts.createSourceFile('seed.ts', seed, ts.ScriptTarget.Latest, true);
let sourceItems;
/**
 * Tìm mảng dữ liệu danh mục trong cây cú pháp của tệp seed.
 */
function visit(node) { if (ts.isVariableDeclaration(node) && node.name.getText(tree) === 'items') sourceItems = node.initializer.getText(tree); ts.forEachChild(node, visit); }
visit(tree); if (!sourceItems) throw new Error('Missing seed item array');
const items = evaluate('export const items = ' + sourceItems).items;
const salePrices = evaluate(fs.readFileSync(path.join(root, 'apps/api/prisma/picnic-sale-prices.ts'), 'utf8')).picnicSalePrices;
const categoryNames = { TM: 'Thảm picnic', BL: 'Bình nước và ly', HD: 'Hộp đựng thực phẩm', GN: 'Túi giữ nhiệt', VS: 'Vật dụng vệ sinh', PK: 'Phụ kiện tiện ích' };
const categories = Object.entries(categoryNames).map(([code, name], index) => ({ id: 'preview-category-' + code, code, name, sortOrder: index }));
/**
 * Chuẩn hóa tên thành slug cho dữ liệu xem thử.
 */
const slugify = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const grouped = new Map();
for (const item of items) {
  const name = item.productName ?? item.name;
  if (!grouped.has(name)) grouped.set(name, { id: 'preview-product-' + item.code, slug: slugify(name), name, description: 'Đồ dùng cho chuyến đi trong ngày. Dữ liệu mẫu trong bản xem thử local.', guide: 'Chọn biến thể phù hợp và xem lại thông tin trước khi mua.', material: item.material, status: 'ACTIVE', scenarios: ['PICNIC', 'DATE', 'BEACH'], isFeatured: true, createdAt: new Date('2026-12-01'), category: categories.find(c => c.code === item.code.split('-')[0]), skus: [] });
  const code = 'DAY-' + item.code;
  const sale = salePrices.find(entry => entry.code === code);
  if (sale && sale.price !== item.price) throw new Error('Sale plan base price mismatch: ' + code);
  grouped.get(name).skus.push({ ...item, id: 'preview-sku-' + item.code, code, productId: grouped.get(name).id, price: item.price, salePrice: sale?.salePrice ?? null, stock: 50, reserved: 0, imageUrl: '/products/' + code + '.jpg', imageSource: 'Ảnh sản phẩm có sẵn trong repo', status: 'ACTIVE', unitQty: item.unitQty ?? 1, lengthCm: item.lengthCm ?? null, widthCm: item.widthCm ?? null, heightCm: item.heightCm ?? null, volumeMl: item.volumeMl ?? null, capacityPeople: item.capacityPeople ?? null });
}
const products = [...grouped.values()];
const vouchers = [{ id: 'preview-voucher-dayora10', code: 'DAYORA10', description: 'Giảm 10% cho đơn hàng từ 300.000đ, tối đa 50.000đ.', percentOff: 10, amountOff: null, maxDiscount: 50000, minOrderValue: 300000, usageLimit: 200, perUserLimit: 1, startsAt: new Date('2026-12-01T00:00:00+07:00'), endsAt: new Date('2027-06-30T23:59:59+07:00'), isActive: true, _count: { usages: 0 } },
  { id: 'preview-voucher-picnic50k', code: 'PICNIC50K', description: 'Giảm 50.000đ cho đơn hàng từ 500.000đ.', percentOff: null, amountOff: 50000, maxDiscount: null, minOrderValue: 500000, usageLimit: 100, perUserLimit: 1, startsAt: new Date('2026-12-01'), endsAt: new Date('2027-06-30'), isActive: true, _count: { usages: 0 } }];
const promotions = [{ id: '0d3797d7-c916-4e43-aead-0667f73ad032', title: 'Ưu đãi mùa picnic', subtitle: 'Thêm niềm vui cho chuyến đi, tiết kiệm hơn khi chuẩn bị đủ đồ.', description: 'Một tấm thảm êm, bình nước mát và vài món đồ nhỏ là đủ để bắt đầu một ngày thật vui.\n\nDAYORA gửi bạn mã giảm giá để chuẩn bị cho buổi picnic cùng gia đình, bạn bè. Xem mức giảm và điều kiện của mã ngay bên cạnh, sau đó chọn những món phù hợp với chuyến đi của mình.', terms: 'Nhập mã DAYORA10 tại giỏ hàng hoặc bước thanh toán.\nMỗi đơn sử dụng một mã giảm giá. Xem giá trị đơn tối thiểu, mức giảm tối đa và số lượt dùng tại phần thông tin mã.\nSản phẩm có giá giảm sẽ hiển thị giá mới và giá gốc. Mã giảm giá được áp dụng theo điều kiện khi đặt hàng.\nPhí giao hàng được tính theo địa chỉ khi đặt hàng.', imageUrl: '/home/trip-picnic.jpg', linkUrl: '/san-pham?scenario=PICNIC', voucherId: 'preview-voucher-dayora10', startsAt: new Date('2026-12-01T00:00:00+07:00'), endsAt: new Date('2027-06-30T23:59:59+07:00'), isActive: true, sortOrder: 0 }];
const extraPromotions = evaluate(fs.readFileSync(path.join(root, 'apps/api/prisma/picnic-promotions.ts'), 'utf8')).additionalPicnicPromotions;
for (const proposal of extraPromotions) {
  const { voucherCode, ...content } = proposal;
  const voucher = vouchers.find(row => row.code === voucherCode);
  if (!voucher || !products.some(product => product.category.code === new URL(content.linkUrl, 'http://preview.local').searchParams.get('category'))) throw new Error('Campaign data not linked');
  promotions.push({ ...content, voucherId: voucher.id, startsAt: voucher.startsAt, endsAt: voucher.endsAt, isActive: true });
}
/**
 * Ghép chương trình ưu đãi với voucher tương ứng trong bộ nhớ.
 */
const hydrate = row => row ? { ...row, voucher: vouchers.find(v => v.id === row.voucherId) ?? null } : null;
/**
 * Kiểm tra chương trình đang bật và nằm trong thời gian hiển thị.
 */
const active = row => row.isActive && (!row.startsAt || row.startsAt <= new Date()) && (!row.endsAt || row.endsAt > new Date());
// Các thao tác sau chỉ đọc hoặc sửa dữ liệu trong bộ nhớ của bản xem thử.
const prisma = {
  promotion: {
    // Khi có điều kiện lọc, chỉ liệt kê ưu đãi còn hiệu lực.
    findMany: async ({ where } = {}) => promotions.filter(row => !where || active(row)).map(row => ({ ...row })),
    // Trang chi tiết cần cả ưu đãi đang hoạt động và voucher liên kết.
    findFirst: async ({ where }) => hydrate(promotions.find(row => row.id === where.id && active(row))),
    // Quản trị có thể tìm theo mã kể cả khi chương trình đã tắt.
    findUnique: async ({ where }) => promotions.find(row => row.id === where.id) ?? null,
    // Gán mã mới và giá trị mặc định cho các trường chưa nhập.
    create: async ({ data }) => { const row = { id: randomUUID(), title: '', subtitle: null, description: null, terms: null, imageUrl: null, linkUrl: null, voucherId: null, startsAt: null, endsAt: null, isActive: true, sortOrder: 0, ...Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined)) }; promotions.push(row); return row; },
    // Chỉ cập nhật trường được gửi và báo lỗi nếu mã chương trình không tồn tại.
    update: async ({ where, data }) => { const row = promotions.find(row => row.id === where.id); if (!row) throw Object.assign(new Error('Không tìm thấy khuyến mãi'), { status: 404 }); Object.assign(row, Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined))); return { ...row }; },
  },
  // Tra voucher theo định danh hoặc mã khách nhập.
  voucher: { findUnique: async ({ where }) => vouchers.find(v => v.id === where.id || v.code === where.code) ?? null },
  // Cung cấp các nhóm hàng cho bộ lọc danh mục.
  category: { findMany: async () => categories },
  product: {
    // Trang chi tiết chỉ nhận sản phẩm khớp cả đường dẫn và trạng thái.
    findFirst: async ({ where }) => products.find(p => p.slug === where.slug && p.status === where.status) ?? null,
    // Lọc theo nhóm, chuyến đi và từ khóa. Khi lấy gợi ý, loại sản phẩm đang xem.
    findMany: async ({ where = {} } = {}) => products.filter(p => (!where.category || p.category.code === where.category.code) && (!where.scenarios || p.scenarios.includes(where.scenarios.has)) && (!where.OR || where.OR.some(term => (p.name + ' ' + p.description).toLowerCase().includes((term.name?.contains ?? term.description?.contains ?? '').toLowerCase()))) && (!where.id || !where.id.not || p.id !== where.id.not)),
    // Tra cứu trực tiếp theo đường dẫn hoặc mã sản phẩm.
    findUnique: async ({ where }) => products.find(p => p.slug === where.slug || p.id === where.id) ?? null,
    // Trả tổng số sản phẩm trong bộ dữ liệu mẫu.
    count: async () => products.length,
  },
  // Không tạo doanh số giả cho danh sách bán chạy.
  orderItem: { groupBy: async () => [] },
};
const publicPromotions = new PromotionsService(prisma);
const adminPromotions = new AdminPromotionsService(prisma);
const catalog = new CatalogService(prisma);
// Giỏ tạm phục vụ xem phản hồi thêm hàng, giữ nguyên dữ liệu checkout và thanh toán.
const previewCart = [];
/**
 * Tạo dữ liệu giỏ cùng tổng tiền từ các dòng xem thử trong bộ nhớ.
 */
const cartSnapshot = () => ({ items: previewCart.map(row => ({ ...row, lineTotal: row.quantity * row.sku.effectivePrice })), subtotal: previewCart.reduce((sum, row) => sum + row.quantity * row.sku.effectivePrice, 0), warnings: [] });
const adminUser = { id: 'preview-admin', email: 'preview-admin@dayora.local', fullName: 'Quản trị bản xem thử', role: 'ADMIN', isActive: true };
/**
 * Gửi phản hồi JSON không lưu bộ nhớ đệm cho API xem thử.
 */
function reply(res, code, value) { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(value)); }
/**
 * Đọc JSON đầu vào và từ chối nội dung vượt giới hạn dung lượng.
 */
async function body(req) { let text = ''; for await (const part of req) { text += part; if (text.length > 100000) throw new Error('Dữ liệu quá lớn'); } return text ? JSON.parse(text) : {}; }
/**
 * Điều phối API mô phỏng và từ chối các thao tác ghi dữ liệu thật.
 */
async function request(req, res) {
  const url = new URL(req.url, 'http://127.0.0.1:4181');
  try {
    if (url.pathname === '/health') return reply(res, 200, { status: 'ok', service: 'dayora-promotion-preview', realDatabase: false, externalWrites: false, mode: 'in-memory-preview' });
    if (url.pathname === '/auth/me') return reply(res, 200, adminUser);
    if (req.method === 'GET' && url.pathname === '/cart') return reply(res, 200, cartSnapshot());
    if (req.method === 'POST' && url.pathname === '/cart/items') {
      const data = await body(req);
      const product = products.find(row => row.skus.some(sku => sku.id === data.skuId));
      const source = product?.skus.find(row => row.id === data.skuId);
      if (!source || !Number.isInteger(data.quantity) || data.quantity < 1) return reply(res, 400, { message: 'Món hoặc số lượng chưa hợp lệ trong bản xem thử.' });
      const existing = previewCart.find(row => row.sku.id === source.id);
      if ((existing?.quantity ?? 0) + data.quantity > source.stock - source.reserved) return reply(res, 409, { message: 'Số lượng vượt tồn khả dụng.' });
      if (existing) existing.quantity += data.quantity;
      else previewCart.push({ id: randomUUID(), quantity: data.quantity, kitGroupId: '', sku: { ...source, effectivePrice: source.salePrice ?? source.price, availableStock: source.stock - source.reserved, inStock: true, product: { id: product.id, slug: product.slug, name: product.name } } });
      return reply(res, 201, cartSnapshot());
    }
    if (req.method === 'DELETE' && url.pathname.startsWith('/cart/items/')) {
      const index = previewCart.findIndex(row => row.id === url.pathname.slice('/cart/items/'.length));
      if (index >= 0) previewCart.splice(index, 1);
      return reply(res, 200, cartSnapshot());
    }
    if (req.method === 'GET' && url.pathname === '/categories') return reply(res, 200, await catalog.categories());
    if (req.method === 'GET' && url.pathname === '/products') return reply(res, 200, await catalog.list(Object.fromEntries([...url.searchParams].map(([k, v]) => [k, ['limit','minPrice','maxPrice','capacity'].includes(k) ? Number(v) : v]))));
    if (req.method === 'GET' && /^\/products\/[^/]+\/reviews$/.test(url.pathname)) return reply(res, 200, { items: [], average: 0, total: 0, page: 1 });
    if (req.method === 'GET' && url.pathname.startsWith('/products/')) return reply(res, 200, await catalog.detail(decodeURIComponent(url.pathname.slice(10))));
    if (req.method === 'GET' && url.pathname === '/promotions') return reply(res, 200, await publicPromotions.list());
    if (req.method === 'GET' && url.pathname.startsWith('/promotions/')) return reply(res, 200, await publicPromotions.detail(decodeURIComponent(url.pathname.slice(12))));
    if (req.method === 'GET' && url.pathname === '/admin/promotions') return reply(res, 200, await adminPromotions.list());
    if (req.method === 'GET' && url.pathname === '/admin/vouchers') { const q = url.searchParams.get('q')?.toLowerCase(); return reply(res, 200, { items: vouchers.filter(v => !q || v.code.toLowerCase().includes(q)).map(v => ({ ...v, usedCount: 0, status: 'active' })), total: vouchers.length, page: 1 }); }
    if (req.method === 'POST' && url.pathname === '/admin/promotions' || req.method === 'PATCH' && /^\/admin\/promotions\/[^/]+(?:\/active)?$/.test(url.pathname)) {
      const dto = plainToInstance(PromotionDto, await body(req));
      const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
      if (errors.length) return reply(res, 400, { message: 'Dữ liệu khuyến mãi chưa hợp lệ.' });
      if (req.method === 'POST') return reply(res, 201, await adminPromotions.create(dto));
      return reply(res, 200, await adminPromotions.update(decodeURIComponent(url.pathname.split('/')[3]), dto));
    }
    return reply(res, 403, { message: 'Bản xem thử không mở đặt hàng, thanh toán hoặc sửa dữ liệu thật.' });
  } catch (error) { const result = error.getResponse?.(); return reply(res, error.getStatus?.() ?? error.status ?? 400, typeof result === 'object' ? result : { message: error.message }); }
}
(async () => {
  const detail = await publicPromotions.detail(promotions[0].id);
  if (!detail.voucher?.available || !detail.description) throw new Error('Promotion preview check failed');
  process.env.VITE_API_URL = '/api';
  const webRequire = require('node:module').createRequire(path.join(root, 'apps/web/package.json'));
  const { createServer } = await import(pathToFileURL(webRequire.resolve('vite')));
  const server = await createServer({ envDir: false, cacheDir: path.join(root, 'node_modules/.vite-promotion-local-preview'), root: path.join(root, 'apps/web'), configFile: path.join(root, 'apps/web/vite.config.ts'),
    server: { host: '127.0.0.1', port: 4181, strictPort: true },
    plugins: [{ name: 'promotion-preview-only',
      /**
       * Đăng ký API mô phỏng với máy chủ Vite tại localhost.
       */
      configureServer(server) { server.middlewares.use('/api', (req, res) => { void request(req, res); }); },
      /**
       * Chèn nhãn nhận diện bản xem thử và dành chỗ cho nhãn ở cuối màn hình.
       */
      transformIndexHtml() { return [{ tag: 'script', injectTo: 'body', children: "const b=document.createElement('div');b.textContent='BẢN XEM THỬ LOCAL • Dữ liệu mẫu riêng • Quản trị mẫu • Không thay đổi website thật';b.style.cssText='position:fixed;bottom:0;left:0;right:0;z-index:99999;padding:8px 12px;background:#fff0cd;color:#633c0b;text-align:center;font:12px/1.5 system-ui;pointer-events:none';document.body.append(b);document.body.style.paddingBottom='42px';document.documentElement.style.setProperty('--preview-banner-space','42px');" }]; },
    }],
  });
  await server.listen();
  console.log('READY http://127.0.0.1:4181/uu-dai/' + promotions[0].id + ' | admin /admin?muc=khuyen-mai | sale SKUs ' + salePrices.length + ' | in-memory only');
})().catch(error => { console.error(error.message); process.exitCode = 1; });
