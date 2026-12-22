// Theo dõi mã lượt tư vấn từ lúc tạo bộ đến khi thêm giỏ và đối chiếu các trạng thái đơn trên lịch sử AI.

import { test, expect, type Page } from '@playwright/test';

// Các ca UI dùng API giả lập, không đại diện cho kiểm tra Gemini/PostgreSQL thật.
const source1='c14385f6-f6e8-4005-aab1-f0e580cb12e9';
const source2='b14385f6-f6e8-4005-aab1-f0e580cb12e9';

/** Giả lập phiên khách hoặc quản trị viên và lưu các yêu cầu thêm bộ để đối chiếu nguồn tư vấn. */
async function fixture(page: Page, authenticated=true, admin=false) {
  let user=authenticated, id=source1, people: number|null=3, failed=false, paid=false;
  const added: Record<string,unknown>[]=[];
  await page.route('**/api/**',async route=>{
    const req=route.request(), path=new URL(req.url()).pathname.slice(4);
    /** Trả dữ liệu JSON và mã HTTP tương ứng với lần gọi API đang kiểm tra. */
    const reply=(value:unknown,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(value)});
    if(path==='/auth/me') return user?reply({id:'owner',role:admin?'ADMIN':'CUSTOMER',fullName:'Khách demo',email:'demo@example.test'}):reply({message:'Guest'},401);
    if(path==='/cart') return reply({items:[],warnings:[],subtotal:0});
    if(path==='/kits/ai-parse') return failed?reply({message:'AI lỗi'},503):reply({scenario:'PICNIC',people,budget:700000,owned:[],note:'Đã hiểu',aiInteractionId:id},201);
    if(path==='/kits/build'||path==='/kits/adjust') return reply({complete:true,ruleSetVersion:1,lines:[{ruleId:'PICNIC:bottle',useType:'drink_personal',essential:true,kind:'ESSENTIAL',required:3,owned:0,toBuy:3,reason:'Cần 3 bình',minimumQuantity:1,quantity:3,lineTotal:300000,sku:{id:'sku1',code:'SKU1',product:{name:'Bình thử'}}}],subtotal:300000,shippingFee:30000,total:330000,overBudget:false,overBy:0,warnings:[]},201);
    if(path==='/cart/items/bulk') {added.push(req.postDataJSON());return reply({items:[],warnings:[],subtotal:0},201);}
    if(path==='/me/ai-history'||path==='/admin/ai-history') return reply([{id:source1,question:'3 người picnic 700k',response:{people:3,budget:700000},status:'SUCCESS',createdAt:'2026-12-22T01:00:00Z',cartAddedAt:'2026-12-22T01:01:00Z',guestSessionId:'guest-demo',user:null,purchases:[{orderId:'order1',code:'DEMO-AI-001',status:paid?'CONFIRMED':'PENDING_PAYMENT',paymentStatus:paid?'PAID':'UNPAID',createdAt:'2026-12-22T01:02:00Z',paidAt:paid?'2026-12-22T01:03:00Z':null},{orderId:'order2',code:'DEMO-CANCELLED',status:'CANCELLED',paymentStatus:'EXPIRED',createdAt:'2026-12-22T01:02:00Z',paidAt:null}]}]);
    return reply([]);
  });
  // login mô phỏng đăng nhập. respond đặt mã lượt tư vấn và số người, đồng thời tắt lỗi AI.
  // fail mô phỏng lỗi khi phân tích chuyến đi. pay chỉ chuyển đơn đầu tiên trong lịch sử sang đã thanh toán.
  return {added,login:()=>{user=true;},respond:(next:string,count:number|null=3)=>{id=next;people=count;failed=false;},fail:()=>{failed=true;},pay:()=>{paid=true;}};
}

/** Gửi mô tả chuyến picnic và đợi giao diện cho phép hỏi tiếp, kể cả khi AI trả lỗi. */
async function ask(page:Page) {
  await page.getByLabel('Kể mình nghe kế hoạch của bạn').fill('3 người picnic 700k');
  await page.getByRole('button',{name:'Điền giúp tôi',exact:true}).click();
  await expect(page.getByRole('button',{name:'Điền giúp tôi',exact:true})).toBeEnabled();
}

/** Chờ nút thêm bộ sẵn sàng rồi nhấn để kiểm tra chuyển hướng đăng nhập hoặc yêu cầu ghi giỏ. */
async function add(page:Page) {
  const button=page.getByRole('button',{name:'Đưa bộ vào giỏ',exact:true});
  await expect(button).toBeEnabled(); await button.click();
}
test('nguồn phản hồi mới nhất đi theo bộ vào giỏ, AI lỗi không thay nguồn đã chấp nhận',async({page})=>{
  const f=await fixture(page);await page.goto('/tao-bo');await ask(page);
  f.respond(source2);await ask(page);f.fail();await ask(page);
  await expect(page.locator('#kit-ai-error')).toBeVisible();await add(page);
  await expect.poll(()=>f.added.length).toBe(1);expect(f.added[0].aiInteractionId).toBe(source2);
});
test('bổ sung số người bằng nút vẫn giữ nguồn AI ban đầu',async({page})=>{
  const f=await fixture(page);f.respond(source1,null);await page.goto('/tao-bo');await ask(page);
  await page.getByRole('region',{name:'Bổ sung thông tin chuyến đi'}).getByRole('button',{name:'4',exact:true}).click();
  await add(page);await expect.poll(()=>f.added.length).toBe(1);expect(f.added[0].aiInteractionId).toBe(source1);
});
test('Guest giữ nguồn qua đăng nhập và chỉ ghi thêm giỏ khi API thành công',async({page})=>{
  const f=await fixture(page,false);await page.goto('/tao-bo');await ask(page);await add(page);
  await expect(page).toHaveURL(/dang-nhap/);expect(f.added).toHaveLength(0);
  const pending=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('dayora:pending-kit')!));expect(pending.aiInteractionId).toBe(source1);
  f.login();await page.goto('/tao-bo');await expect.poll(()=>f.added.length).toBe(1);expect(f.added[0].aiInteractionId).toBe(source1);
  expect(await page.evaluate(()=>sessionStorage.getItem('dayora:pending-kit'))).toBeNull();
});
test('Làm mới rồi tạo thủ công không mang nguồn AI cũ',async({page})=>{
  const f=await fixture(page);await page.goto('/tao-bo');await ask(page);
  await page.getByRole('button',{name:'Xem thông tin đã hiểu'}).click();await page.getByRole('button',{name:'Làm mới',exact:true}).click();
  await page.getByRole('button',{name:'Picnic ăn nhẹ',exact:true}).click();
  await page.getByLabel('Số người',{exact:true}).fill('3');await page.getByLabel('Số người',{exact:true}).blur();
  await add(page);await expect.poll(()=>f.added.length).toBe(1);expect(f.added[0]).not.toHaveProperty('aiInteractionId');
});
test('Admin xem đủ mốc giỏ, đơn, thanh toán và trạng thái hết hạn trên hai kích thước',async({page},info)=>{
  const f=await fixture(page,true,true);await page.goto('/admin?muc=lich-su-ai');
  const history=page.getByRole('region',{name:'Từ tư vấn đến mua hàng'});
  await expect(history).toContainText('Đã thêm vào giỏ:');await expect(history).toContainText('DEMO-AI-001');await expect(history).toContainText('Chưa thanh toán');
  await expect(history).toContainText('Đã hết hạn thanh toán - Đơn đã hủy');f.pay();await page.getByRole('button',{name:'Tải lại',exact:true}).click();
  await expect(history).toContainText('Đã thanh toán:');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await history.screenshot({path:info.outputPath('ai-purchase-history-mock.png')});
});
