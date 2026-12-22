/** Giả lập webhook tại localhost cho buổi duyệt, không có route bỏ qua thanh toán trong ứng dụng. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const index=process.argv.indexOf('--order'),orderId=index>=0?process.argv[index+1]:undefined;
if(!orderId||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)) {
  console.log('Dùng: node scripts/demo-ai-payment-local.cjs --order <ORDER_ID trong URL /don-hang/...>');process.exit(1);
}
const file=path.join(root,'.vscode/ai-purchase-local/env.json');
const local=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):process.env;
let connection;try{connection=new URL(local.DATABASE_URL);}catch{console.error('Thiếu cấu hình database local.');process.exit(1);}
// Kiểm tra máy chủ cơ sở dữ liệu trước khi mở kết nối, tránh ghi nhầm vào môi trường dùng chung.
if(!['127.0.0.1','localhost','[::1]'].includes(connection.hostname)||!local.SEPAY_WEBHOOK_KEY||!local.SEPAY_ACCOUNT_NUMBER) {
  console.error('Chỉ cho phép database localhost có khóa và tài khoản webhook thử riêng.');process.exit(1);
}
Object.assign(process.env,{DATABASE_URL:local.DATABASE_URL,DIRECT_URL:local.DATABASE_URL});
const {PrismaService}=require(path.join(root,'apps/api/dist/prisma/prisma.service.js'));
const db=new PrismaService();
/** Đọc số tiền và mã chuyển khoản từ đơn đang chờ, gửi thông báo thử rồi kiểm tra lại trạng thái trong cơ sở dữ liệu. */
(async()=>{
  const order=await db.order.findUnique({where:{id:orderId}});
  if(!order)throw Error('Không tìm thấy đơn trong database local.');
  if(order.paymentStatus==='PAID'){console.log('Đơn local đã được thanh toán, không gửi thêm giao dịch.');return;}
  if(order.status!=='PENDING_PAYMENT'||order.paymentStatus!=='UNPAID'||order.total<=0)throw Error('Chọn đơn local còn chờ thanh toán và tổng tiền lớn hơn 0.');
  const response=await fetch('http://localhost:3000/api/payments/sepay/webhook',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Apikey '+local.SEPAY_WEBHOOK_KEY},body:JSON.stringify({id:'LOCAL-DEMO-'+require('node:crypto').randomUUID(),accountNumber:local.SEPAY_ACCOUNT_NUMBER,transferType:'in',transferAmount:order.total,content:order.code})});
  if(!response.ok)throw Error('API local từ chối webhook (HTTP '+response.status+'). Kiểm tra API đang dùng đúng cấu hình demo.');
  // Phản hồi HTTP thành công chưa đủ để kết luận đơn đã được ghi nhận thanh toán.
  const checked=await db.order.findUniqueOrThrow({where:{id:orderId}});
  if(checked.paymentStatus!=='PAID')throw Error('Chưa ghi nhận thanh toán. Xem trạng thái đối soát của đơn local.');
  console.log('Đã giả lập thanh toán cho đơn local '+checked.code+'. Tải lại trang đơn và lịch sử AI. Không có chuyển tiền thật.');
})().catch(error=>{console.error('LOCAL_PAYMENT_FAILED: '+error.message);process.exitCode=1;}).finally(()=>db.$disconnect());
