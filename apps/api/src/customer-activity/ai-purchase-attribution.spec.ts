/** Đối chiếu chủ sở hữu lượt tư vấn, nguồn từng dòng giỏ và mốc thanh toán trên lịch sử đơn. */

import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CartService } from '../cart/cart.service.js';
import { CartController } from '../cart/cart.controller.js';
import { BulkDto } from '../cart/cart.dto.js';
import { CreateOrderDto } from '../orders/orders.dto.js';
import { CheckoutService } from '../orders/checkout.service.js';
import { aiGuestSession, aiPurchaseInclude, withAiPurchases } from './ai-purchase-history.js';

const source = 'c14385f6-f6e8-4005-aab1-f0e580cb12e9';
const guest = 'a14385f6-f6e8-4005-aab1-f0e580cb12e9';
/** Mô phỏng giao dịch thêm giỏ để kiểm tra việc ghi nguồn AI chỉ khi toàn bộ thao tác thành công. */
function fixture() {
  const tx = {
    aiInteraction: { findFirst: vi.fn().mockResolvedValue({ id: source }), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    cart: { upsert: vi.fn().mockResolvedValue({ id: 'cart', items: [] }) },
    cartItem: { findFirst: vi.fn(), findMany: vi.fn().mockResolvedValue([]), create: vi.fn(), update: vi.fn() },
    sku: { findUnique: vi.fn().mockResolvedValue({ id: 'sku', stock: 50, reserved: 0, status: 'ACTIVE', product: { status: 'ACTIVE' } }) },
    ruleSet: { findFirst: vi.fn().mockResolvedValue({ version: 1 }) },
  };
  const db = { ...tx, $transaction: vi.fn(async (fn: (client: typeof tx) => unknown) => fn(tx)) };
  return { tx, db, service: new CartService(db as never) };
}
describe('Nguồn AI ở bước thêm giỏ', () => {
  it('chỉ chấp nhận AI thành công của chủ tài khoản hoặc đúng cookie Guest', async () => {
    const f=fixture(); await f.service.add('owner',{items:[{skuId:'sku',quantity:1}],aiInteractionId:source},guest);
    expect(f.tx.aiInteraction.findFirst).toHaveBeenCalledWith({where:{id:source,status:'SUCCESS',OR:[{userId:'owner'},{userId:null,guestSessionId:guest}]},select:{id:true}});
    expect(f.tx.cartItem.create).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({aiInteractionId:source,aiSourceKey:source})}));
    expect(f.tx.aiInteraction.updateMany).toHaveBeenCalledWith({where:{id:source,cartAddedAt:null},data:{cartAddedAt:expect.any(Date)}});
  });
  it('không có cookie thì không cho nhận quyền lượt Guest', async () => {
    const f=fixture(); await f.service.add('owner',{items:[{skuId:'sku',quantity:1}],aiInteractionId:source});
    expect(f.tx.aiInteraction.findFirst.mock.calls[0][0].where.OR).toEqual([{userId:'owner'}]);
  });
  it('nguồn không hợp lệ, của người khác hoặc thất bại bị chặn trước khi sửa giỏ', async () => {
    const f=fixture(); f.tx.aiInteraction.findFirst.mockResolvedValue(null);
    await expect(f.service.add('owner',{items:[{skuId:'sku',quantity:1}],aiInteractionId:source})).rejects.toMatchObject({status:400});
    expect(f.tx.cartItem.create).not.toHaveBeenCalled(); expect(f.tx.aiInteraction.updateMany).not.toHaveBeenCalled();
  });
  it('hết tồn không được đánh dấu đã thêm giỏ', async () => {
    const f=fixture(); f.tx.sku.findUnique.mockResolvedValue(null);
    await expect(f.service.add('owner',{items:[{skuId:'sku',quantity:1}],aiInteractionId:source})).rejects.toMatchObject({status:400});
    expect(f.tx.aiInteraction.updateMany).not.toHaveBeenCalled();
  });
  it('cùng SKU nhưng nguồn AI khác dòng thủ công được tách riêng và vẫn cộng tổng tồn', async () => {
    const f=fixture(); f.tx.cartItem.findMany.mockResolvedValue([{id:'manual',quantity:2,kitGroupId:'SINGLE'}] as never);
    await f.service.add('owner',{items:[{skuId:'sku',quantity:1}],aiInteractionId:source});
    expect(f.tx.cartItem.update).not.toHaveBeenCalled(); expect(f.tx.cartItem.create).toHaveBeenCalled();
    f.tx.cartItem.findMany.mockResolvedValue([{id:'manual',quantity:50,kitGroupId:'SINGLE'}] as never);
    await expect(f.service.add('owner',{items:[{skuId:'sku',quantity:1}],aiInteractionId:source})).rejects.toMatchObject({status:400});
  });
  it('mua thủ công không nhận nguồn AI và không gộp vào dòng AI trước đó', async () => {
    const f=fixture(); f.tx.cartItem.findMany.mockResolvedValue([{id:'ai',quantity:2,kitGroupId:'SINGLE',aiSourceKey:source}] as never);
    await f.service.add('owner',{items:[{skuId:'sku',quantity:1}]});
    expect(f.tx.aiInteraction.findFirst).not.toHaveBeenCalled(); expect(f.tx.aiInteraction.updateMany).not.toHaveBeenCalled();
    expect(f.tx.cartItem.update).not.toHaveBeenCalled();
    expect(f.tx.cartItem.create.mock.calls[0][0].data).not.toHaveProperty('aiSourceKey');
    expect(f.tx.cartItem.create.mock.calls[0][0].data).not.toHaveProperty('aiInteractionId');
  });
  it('cùng nguồn và cùng nhóm được cộng vào đúng dòng đã có', async () => {
    const f=fixture(); f.tx.cartItem.findMany.mockResolvedValue([{id:'ai',quantity:2,kitGroupId:'SINGLE',aiSourceKey:source}] as never);
    await f.service.add('owner',{items:[{skuId:'sku',quantity:1}],aiInteractionId:source});
    expect(f.tx.cartItem.update).toHaveBeenCalledWith({where:{id:'ai'},data:{quantity:3}}); expect(f.tx.cartItem.create).not.toHaveBeenCalled();
  });
  it('controller chỉ lấy cookie ở header, không lấy danh tính Guest trong body', async () => {
    const add=vi.fn(); const controller=new CartController({add} as never);
    controller.addBulk({user:{id:'owner'},headers:{cookie:'dayora_ai_session='+guest}},{items:[{skuId:'sku',quantity:1}],aiInteractionId:source});
    expect(add).toHaveBeenCalledWith('owner',expect.objectContaining({aiInteractionId:source}),guest);
    expect(aiGuestSession('not_dayora_ai_session='+guest)).toBeUndefined(); expect(aiGuestSession('dayora_ai_session=bad')).toBeUndefined();
  });
  it('DTO chặn mã AI sai định dạng và cấm truyền trạng thái mua hàng/phiên Guest', async () => {
    const valid={items:[{skuId:'sku',quantity:1}],aiInteractionId:source};
    expect(await validate(plainToInstance(BulkDto,valid))).toHaveLength(0);
    expect((await validate(plainToInstance(BulkDto,{...valid,aiInteractionId:'bad'}))).length).toBeGreaterThan(0);
    expect((await validate(plainToInstance(BulkDto,{...valid,guestSessionId:guest,paid:true}),{whitelist:true,forbidNonWhitelisted:true})).length).toBeGreaterThan(0);
    expect((await validate(plainToInstance(CreateOrderDto,{aiInteractionId:source}),{whitelist:true,forbidNonWhitelisted:true})).some(error=>error.property==='aiInteractionId')).toBe(true);
  });
});

describe('Liên kết đơn và trạng thái thanh toán', () => {
  it('tạo đơn sao chép nguồn từng dòng từ DB, không gán cho dòng thủ công', async () => {
    const sku={id:'sku',code:'SKU',unit:'Bình',color:'Xanh',price:100000,salePrice:null,effectivePrice:100000,product:{name:'Bình'}};
    const lines=[{id:'line-ai',skuId:'sku',quantity:1,kitGroupId:'SINGLE',lineTotal:100000,sku},{id:'line-manual',skuId:'sku',quantity:1,kitGroupId:'SINGLE',lineTotal:100000,sku}];
    const tx={cartItem:{findMany:vi.fn().mockResolvedValue([{...lines[0],aiInteractionId:source},lines[1]]),deleteMany:vi.fn().mockResolvedValue({count:1})},shippingRate:{findUnique:vi.fn().mockResolvedValue({fee:20000,freeFromValue:null})},order:{create:vi.fn().mockResolvedValue({id:'order',total:220000,status:'PENDING_PAYMENT'})},orderStatusLog:{create:vi.fn()},$executeRaw:vi.fn().mockResolvedValue(1)};
    const db={...tx,$transaction:vi.fn(async(fn:(client:typeof tx)=>unknown)=>fn(tx))};
    const preview={lines,zone:'HCM_INNER',subtotal:200000,shippingFee:20000,total:220000,warnings:[],voucher:null};
    // Cố định kết quả tính tiền để kiểm tra riêng việc chép nguồn AI từ giỏ sang từng dòng đơn.
    const checkout=new CheckoutService(db as never,{preview:async()=>preview} as never);
    await checkout.create('owner',{recipient:{name:'Khách',phone:'0900000000',address:'Địa chỉ',province:'Hồ Chí Minh'},expected:[{skuId:'sku',unitPrice:100000}],expectedTotal:220000});
    const saved=tx.order.create.mock.calls[0][0].data.items.create;
    expect(saved[0].aiInteractionId).toBe(source); expect(saved[1]).not.toHaveProperty('aiInteractionId');
  });
  it('chỉ công khai trạng thái và mã đơn liên quan, lọc chủ sở hữu với lịch sử cá nhân', () => {
    const include=aiPurchaseInclude('owner');
    expect(include.orderItems.where).toEqual({order:{userId:'owner'}});
    expect(JSON.stringify(include)).not.toContain('recipientPhone');
    expect(aiPurchaseInclude().orderItems).not.toHaveProperty('where');
  });
  it('gom nhiều dòng thành một đơn, không coi đơn chưa trả là mua thành công', () => {
    const order={id:'o',code:'CODE',status:'PENDING_PAYMENT',paymentStatus:'UNPAID',createdAt:new Date(),statusLogs:[]};
    const row=withAiPurchases({id:source,orderItems:[{order},{order}]});
    expect(row.purchases).toHaveLength(1); expect(row.purchases[0]).toMatchObject({orderId:'o',paymentStatus:'UNPAID',paidAt:null});
    expect(row).not.toHaveProperty('orderItems');
  });
  it('mốc trả tiền lấy từ log máy chủ, vẫn hiển thị trạng thái hủy khi tiền đến muộn', () => {
    const paid=new Date(); const order={id:'o',code:'CODE',status:'CANCELLED',paymentStatus:'PAID',createdAt:new Date(),statusLogs:[{createdAt:paid}]};
    expect(withAiPurchases({orderItems:[{order}]}).purchases[0]).toMatchObject({status:'CANCELLED',paymentStatus:'PAID',paidAt:paid});
  });
});
