// Chỉ chạy với PostgreSQL local, giữ dữ liệu demo để PM đối chiếu. Không dùng trên môi trường chung.
const fs=require('node:fs'),assert=require('node:assert/strict');
const root=require('node:path').resolve(__dirname,'..');
if(!process.argv.includes('--run')) { console.log('Kiểm tra API local + Gemini thật, tạo dữ liệu thử ở PostgreSQL local. Chạy với --run khi demo đã cấu hình.'); process.exit(0); }
const local=JSON.parse(fs.readFileSync(root+'/.vscode/ai-purchase-local/env.json','utf8'));
assert.equal(new URL(local.DATABASE_URL).hostname,'127.0.0.1');
Object.assign(process.env,local);
const {PrismaService}=require(root+'/apps/api/dist/prisma/prisma.service.js');
const {hashPassword}=require(root+'/apps/api/dist/auth/password.js');
const db=new PrismaService();
/** Mỗi phiên thử giữ bộ cookie riêng để phân biệt khách vãng lai, người đăng nhập và quản trị viên. */
function client(){const jar=new Map();return async(path,body,extra={})=>{
 const response=await fetch('http://localhost:3000/api'+path,{method:body===undefined?'GET':'POST',headers:{...(jar.size?{Cookie:[...jar].map(([k,v])=>k+'='+v).join('; ')}:{}),...(body===undefined?{}:{'Content-Type':'application/json'}),...extra},...(body===undefined?{}:{body:JSON.stringify(body)})});
 for(const cookie of response.headers.getSetCookie()){const pair=cookie.split(';')[0],i=pair.indexOf('=');jar.set(pair.slice(0,i),pair.slice(i+1));}
 const result=await response.json();return {status:response.status,result};
};}
/** Kiểm tra mã HTTP trước khi dùng dữ liệu phản hồi trong bước tiếp theo. */
async function ok(api,path,body,extra){const response=await api(path,body,extra);assert.ok(response.status<300,path+' HTTP '+response.status+' '+JSON.stringify(response.result));return response.result;}
(async()=>{
 await db.$connect();
 const email='customer.local@dayora.test',email2='other.local@dayora.test',password=local.SEED_ADMIN_PASSWORD;
 for(const [address,name] of [[email,'Khách thử AI'],[email2,'Khách khác']]) await db.user.upsert({where:{email:address},update:{},create:{email:address,fullName:name,passwordHash:await hashPassword(password)}});
 const user=await db.user.findUniqueOrThrow({where:{email}}),user2=await db.user.findUniqueOrThrow({where:{email:email2}});
 const guest=client(),admin=client(),other=client();
 await ok(admin,'/auth/login',{email:local.SEED_ADMIN_EMAIL,password});
 await ok(other,'/auth/login',{email:email2,password});
 const parsed=await ok(guest,'/kits/ai-parse',{text:'3 người đi picnic, ngân sách 700k'});
 assert.ok(parsed.aiInteractionId); assert.equal(parsed.people,3); assert.equal(parsed.budget,700000);
 const source=await db.aiInteraction.findUniqueOrThrow({where:{id:parsed.aiInteractionId}});
 assert.equal(source.userId,null);assert.ok(source.guestSessionId);assert.equal(source.cartAddedAt,null);assert.equal(source.status,'SUCCESS');
 await ok(guest,'/auth/login',{email,password});
 const input={scenario:parsed.scenario,people:parsed.people,budget:parsed.budget,owned:parsed.owned};
 const kit=await ok(guest,'/kits/build',input);assert.equal(kit.complete,true);
 const items=kit.lines.filter(line=>line.sku&&line.quantity>0).map(line=>({skuId:line.sku.id,quantity:line.quantity}));assert.ok(items.length);
 // Chỉ phiên đã hỏi AI mới được gắn mã lượt vào giỏ sau khi đăng nhập.
 const forged=await other('/cart/items/bulk',{items,aiInteractionId:source.id});assert.equal(forged.status,400);
 const cartModel=await db.cart.findUnique({where:{userId:user.id}});if(cartModel)await db.cartItem.deleteMany({where:{cartId:cartModel.id}});
 await ok(guest,'/cart/items',{skuId:items[0].skuId,quantity:1});
 const cart=await ok(guest,'/cart/items/bulk',{items,ruleSetVersion:kit.ruleSetVersion,kitSnapshot:input,aiInteractionId:source.id});
 const aiRows=cart.items.filter(item=>item.aiInteractionId===source.id),manual=cart.items.filter(item=>!item.aiInteractionId);
 assert.equal(aiRows.length,items.length);assert.equal(manual.length,1);
 assert.ok((await db.aiInteraction.findUniqueOrThrow({where:{id:source.id}})).cartAddedAt);
 const expected=[...new Map(cart.items.map(item=>[item.sku.id,{skuId:item.sku.id,unitPrice:item.sku.effectivePrice}])).values()];
 const recipient={name:'Khách demo local',phone:'0900000000',address:'Địa chỉ demo',province:'Hồ Chí Minh',district:'Phường Bến Nghé'};
 const address={province:recipient.province,district:recipient.district};
 const preview=await ok(guest,'/orders/preview',{expected,address});
 const order=await ok(guest,'/orders',{recipient,expected,expectedTotal:preview.total});
 const saved=await db.orderItem.findMany({where:{orderId:order.id}});
 assert.equal(saved.filter(item=>item.aiInteractionId===source.id).length,items.length);assert.equal(saved.filter(item=>item.aiInteractionId===null).length,1);
 /** Tìm đúng lượt tư vấn trong lịch sử quản trị để đối chiếu trạng thái trước và sau thanh toán. */
 async function history(id){const rows=await ok(admin,'/admin/ai-history');const row=rows.find(item=>item.id===id);assert.ok(row);return row;}
 let historyRow=await history(source.id);assert.equal(historyRow.purchases.length,1);assert.equal(historyRow.purchases[0].paymentStatus,'UNPAID');
 const paidOrder=await db.order.findUniqueOrThrow({where:{id:order.id}}),nonce=Date.now();
 const payment={id:'LOCAL-AI-'+nonce,transferType:'in',accountNumber:local.SEPAY_ACCOUNT_NUMBER,transferAmount:paidOrder.total,content:paidOrder.code};
 // Khóa sai phải bị từ chối. Sai số tiền cũng không được đánh dấu đơn đã thanh toán.
 assert.equal((await guest('/payments/sepay/webhook',payment,{Authorization:'Apikey invalid'})).status,401);
 await ok(guest,'/payments/sepay/webhook',{...payment,id:'LOCAL-MISMATCH-'+nonce,transferAmount:paidOrder.total-1},{Authorization:'Apikey '+local.SEPAY_WEBHOOK_KEY});
 assert.equal((await history(source.id)).purchases[0].paymentStatus,'UNPAID');
 // Gửi hai lần cùng mã giao dịch để kiểm tra chỉ một lần thanh toán được ghi nhận.
 await ok(guest,'/payments/sepay/webhook',payment,{Authorization:'Apikey '+local.SEPAY_WEBHOOK_KEY});
 await ok(guest,'/payments/sepay/webhook',payment,{Authorization:'Apikey '+local.SEPAY_WEBHOOK_KEY});
 historyRow=await history(source.id);assert.equal(historyRow.purchases.length,1);assert.equal(historyRow.purchases[0].paymentStatus,'PAID');assert.ok(historyRow.purchases[0].paidAt);
 assert.equal(await db.paymentWebhookEvent.count({where:{txnNo:payment.id}}),1);
 assert.equal((await db.user.findUniqueOrThrow({where:{id:user.id}})).loyaltyPoints,0);
 // Hỏi lại khi đã đăng nhập để kiểm tra quyền xem lịch sử và trường hợp đặt hàng rồi hủy.
 const authenticated=await ok(guest,'/kits/ai-parse',{text:'4 người đi biển, ngân sách 800k'});assert.equal(authenticated.people,4);
 const source2=await db.aiInteraction.findUniqueOrThrow({where:{id:authenticated.aiInteractionId}});assert.equal(source2.userId,user.id);
 const tooMuch=await guest('/cart/items/bulk',{items:[{skuId:items[0].skuId,quantity:99}],aiInteractionId:source2.id});assert.equal(tooMuch.status,400);
 assert.equal((await db.aiInteraction.findUniqueOrThrow({where:{id:source2.id}})).cartAddedAt,null);
 const small=await ok(guest,'/cart/items/bulk',{items:[{skuId:items[0].skuId,quantity:1}],aiInteractionId:source2.id});
 const expected2=small.items.map(item=>({skuId:item.sku.id,unitPrice:item.sku.effectivePrice}));
 const preview2=await ok(guest,'/orders/preview',{address,expected:expected2});
 const order2=await ok(guest,'/orders',{recipient,expected:expected2,expectedTotal:preview2.total});
 await ok(guest,'/orders/'+order2.id+'/cancel',{});
 const cancelled=await history(source2.id);assert.equal(cancelled.purchases[0].status,'CANCELLED');assert.equal(cancelled.purchases[0].paymentStatus,'UNPAID');
 const mine=await ok(guest,'/me/ai-history');assert.ok(mine.some(row=>row.id===source2.id));
 assert.ok(!(await ok(other,'/me/ai-history')).some(row=>row.id===source2.id));
 // Ràng buộc dữ liệu không cho gán khóa nguồn khác với quan hệ AI.
 let inconsistent=false;try{await db.cartItem.create({data:{cartId:cartModel?.id??(await db.cart.findUniqueOrThrow({where:{userId:user.id}})).id,skuId:items[0].skuId,aiSourceKey:'wrong',aiInteractionId:source.id}});}catch{inconsistent=true;}assert.ok(inconsistent);
 const evidence={checkedAt:new Date().toISOString(),database:'PostgreSQL 17 local 127.0.0.1:55432',realGeminiCalls:2,guestToLogin:true,authenticatedSource:true,foreignSourceRejected:true,failedAddDoesNotConvert:true,manualLinesSeparated:true,sourceCopiedToOrder:true,unpaidOrderNotPaid:true,wrongWebhookKeyRejected:true,wrongAmountDoesNotConvert:true,paidFromVerifiedLocalWebhook:true,duplicateWebhookIdempotent:true,cancelledOrderPreserved:true,personalHistoryIsolated:true,databaseSourceConstraint:true,loyaltyBalanceUnchanged:0,orders:[{id:order.id,source:source.id,state:'PAID'},{id:order2.id,source:source2.id,state:'CANCELLED'}],productionDatabaseChanged:false,providerDelivery:'Webhook payload sent locally by test, not a SePay network transaction'};
 fs.mkdirSync(root+'/docs/testing/evidence/ai-purchase-attribution',{recursive:true});fs.writeFileSync(root+'/docs/testing/evidence/ai-purchase-attribution/postgres-local.json',JSON.stringify(evidence,null,2));
 fs.writeFileSync(root+'/.vscode/ai-purchase-local/demo-orders.json',JSON.stringify({order:order.id,source:source.id,order2:order2.id,source2:source2.id,userId:user.id,user2:user2.id}));
 console.log(JSON.stringify(evidence,null,2));
})().catch(error=>{console.error('AI_PURCHASE_LOCAL_FAILED',error.code??error.name,error.message);process.exitCode=1;}).finally(()=>db.$disconnect());
