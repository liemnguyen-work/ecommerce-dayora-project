-- Chỉ bổ sung nguồn tư vấn. Dữ liệu cũ không tự nhận nguồn AI.
ALTER TABLE "AiInteraction" ADD COLUMN "cartAddedAt" TIMESTAMP(3);
ALTER TABLE "CartItem" ADD COLUMN "aiInteractionId" TEXT, ADD COLUMN "aiSourceKey" TEXT NOT NULL DEFAULT '';
ALTER TABLE "OrderItem" ADD COLUMN "aiInteractionId" TEXT;
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_aiInteractionId_fkey" FOREIGN KEY ("aiInteractionId") REFERENCES "AiInteraction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_aiInteractionId_fkey" FOREIGN KEY ("aiInteractionId") REFERENCES "AiInteraction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_ai_source_matches" CHECK ("aiSourceKey" = COALESCE("aiInteractionId", ''));
DROP INDEX "CartItem_cartId_skuId_kitGroupId_key";
CREATE UNIQUE INDEX "CartItem_cart_sku_group_source_key" ON "CartItem"("cartId", "skuId", "kitGroupId", "aiSourceKey");
CREATE INDEX "CartItem_aiInteractionId_idx" ON "CartItem"("aiInteractionId");
CREATE INDEX "OrderItem_aiInteractionId_idx" ON "OrderItem"("aiInteractionId");
-- Không thêm bảng công khai, giữ nguyên RLS và quyền của các bảng hiện có.
