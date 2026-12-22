/** Kiểm tra tích, đổi và hoàn điểm trên PostgreSQL trong một giao dịch sẽ được hoàn tác. */

const path=require('path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
if (!process.argv.includes('--run')) { console.log('Kiểm tra PostgreSQL bằng dữ liệu tạm rồi rollback. Chạy với --run sau khi build API.'); process.exit(0); }
require(path.join(root,'node_modules/dotenv')).config({path:path.join(root,'apps/api/.env'),quiet:true});
const {PrismaService}=require(path.join(root,'apps/api/dist/prisma/prisma.service.js'));
const {earnPoints,redeemPoints,refundPoints}=require(path.join(root,'apps/api/dist/loyalty/loyalty.js'));
const db=new PrismaService(); const userId=crypto.randomUUID(), marker='ROLLBACK_LOYALTY_VERIFICATION';
(async()=>{
 let evidence;
 try {
  await db.$transaction(async tx=>{
   await tx.user.create({data:{id:userId,email:'loyalty-check-'+userId+'@example.test',fullName:'Kiểm thử điểm (hoàn tác)',passwordHash:'TEST_ONLY_NOT_A_LOGIN_HASH'}});
   const base={userId,recipientName:'Khách thử',recipientPhone:'0900000000',address:'Địa chỉ kiểm thử',shippingZone:'HCM_INNER',shippingFee:0};
   // Gọi tích điểm hai lần cho cùng một đơn. Tiền hàng sau giảm còn 302.000 đồng nên chỉ cộng 3 điểm.
   const earnedOrder=await tx.order.create({data:{...base,code:crypto.randomUUID(),subtotal:350000,discount:48000,total:302000,loyaltyEligible:true,status:'COMPLETED',paymentStatus:'PAID',shippingStatus:'DELIVERED'}});
   await earnPoints(tx,earnedOrder);await earnPoints(tx,earnedOrder);
   assert.equal((await tx.user.findUnique({where:{id:userId}})).loyaltyPoints,3);
   // Đổi 2 điểm để giảm 2.000 đồng trên đơn mới, số dư phải còn 1 điểm.
   const usedOrder=await tx.order.create({data:{...base,code:crypto.randomUUID(),subtotal:200000,total:198000,loyaltyEligible:true,pointsUsed:2,pointsDiscount:2000}});
   await redeemPoints(tx,userId,usedOrder.id,2);
   assert.equal((await tx.user.findUnique({where:{id:userId}})).loyaltyPoints,1);
   // Mô phỏng yêu cầu hoàn bị gửi lặp. Tổng các bút toán phải khớp số dư sau một lần hoàn.
   await refundPoints(tx,usedOrder);await refundPoints(tx,usedOrder);
   const balance=(await tx.user.findUnique({where:{id:userId}})).loyaltyPoints;
   const entries=await tx.loyaltyEntry.findMany({where:{userId},select:{kind:true,points:true}});
   assert.equal(balance,3);assert.equal(entries.length,3);assert.equal(entries.reduce((sum,e)=>sum+e.points,0),balance);
   evidence={realPostgres:true,earnedOnce:3,redeemed:2,refundedOnce:2,balance,ledger:entries};
   // Chủ động làm giao dịch thất bại để hủy dữ liệu thử. Mọi lỗi khác vẫn phải được báo ra ngoài.
   throw Error(marker);
  },{timeout:15000});
 }catch(e){if(e.message!==marker)throw e;}
 assert.equal(await db.user.count({where:{id:userId}}),0);
 assert.equal(await db.order.count({where:{userId}}),0);
 console.log(JSON.stringify({...evidence,rolledBack:true,noTestDataPersisted:true},null,2));
})().catch(e=>{console.error('LOYALTY_DB_CHECK_FAILED',e.name,e.code??'');process.exitCode=1}).finally(()=>db.$disconnect());
