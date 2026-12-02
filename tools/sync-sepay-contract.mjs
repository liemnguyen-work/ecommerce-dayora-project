import fs from 'node:fs';
import { parseRoutes, parseSchema } from './lib-contract.mjs';

const file = 'docs/API-CONTRACT.md';
let md = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const routes = parseRoutes('apps/api');
const wanted = ['POST /payments/sepay/:orderId', 'POST /payments/sepay/webhook'];
if (!wanted.every((route) => routes.includes(route))) throw new Error('SePay routes missing in controllers');
const model = parseSchema('apps/api').models.PaymentWebhookEvent;
if (!model) throw new Error('PaymentWebhookEvent missing in schema');
const block = /```json contract-data\r?\n([\s\S]*?)\r?\n```/;
const match = md.match(block);
if (!match) throw new Error('Missing contract-data');
const contract = JSON.parse(match[1]);
contract.routes = [...contract.routes.filter((route) => !route.includes('/payments/vnpay/') && !wanted.includes(route)), ...wanted].sort();
contract.models.PaymentWebhookEvent = model;
for (const field of ['referenceCode', 'paidAt', 'responseCode', 'rawPayload']) contract.models.Payment[field] = parseSchema('apps/api').models.Payment[field];
md = md.replace(block, '```json contract-data\n' + JSON.stringify(contract, null, 1) + '\n```');
for (const route of ['GET /payments/vnpay/ipn', 'GET /payments/vnpay/return', 'POST /payments/vnpay/:orderId']) {
  const line = '- `' + route + '`\n';
  md = md.replace(line, '');
}
const anchor = '- `POST /orders/preview`\n';
if (!md.includes(anchor)) throw new Error('Missing route insertion point');
for (const route of wanted) md = md.replace('- `' + route + '`\n', '');
md = md.replace(anchor, anchor + wanted.map((route) => '- `' + route + '`\n').join(''));
md = md.replace('## Thay đổi đã chốt, chưa có trong code: cổng thanh toán SePay', '## Cổng thanh toán SePay');
const old = 'Từ 26/11/2026 nhóm dùng SePay thay VNPay (DECISIONS K12). Bảng route ở trên và khối dữ liệu bên dưới vẫn là của VNPay cho đến khi PR của BD1 (PRJ-P3-BD1-SEPAY) merge; PR đó phải sinh lại hợp đồng bằng công cụ, không sửa tay. Route đích:';
md = md.replace(old, 'Từ 26/11/2026 nhóm dùng SePay theo DECISIONS K12. Các route thanh toán của nhánh này:');
md = md.replace('Bỏ: `POST /payments/vnpay/:orderId`, `GET /payments/vnpay/return`, `GET /payments/vnpay/ipn`. Trạng thái đơn sau thanh toán lấy từ `GET /orders/:id` có sẵn. Bảng `Payment` giữ nguyên: `provider = \'SEPAY\'`, `txnNo` = `id` của SePay.', 'Trạng thái đơn sau thanh toán lấy từ `GET /orders/:id`. `Payment.provider = \'SEPAY\'`, `txnNo` là `id` giao dịch SePay. Giao dịch chưa tìm thấy đơn được lưu trong `PaymentWebhookEvent` theo quyết định D12; lỗi lưu trả 5xx để có thể gửi lại.');
fs.writeFileSync(file, md, 'utf8');
