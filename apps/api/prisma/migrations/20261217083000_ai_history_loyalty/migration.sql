-- Chỉ bổ sung cấu trúc, không thay đổi dữ liệu đơn cũ.
ALTER TABLE "User" ADD COLUMN "loyaltyPoints" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "User" ADD CONSTRAINT "User_loyaltyPoints_nonnegative" CHECK ("loyaltyPoints" >= 0);
ALTER TABLE "Order" ADD COLUMN "loyaltyEligible" BOOLEAN NOT NULL DEFAULT false,
 ADD COLUMN "pointsUsed" INTEGER NOT NULL DEFAULT 0,
 ADD COLUMN "pointsDiscount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD CONSTRAINT "Order_points_valid" CHECK ("pointsUsed" >= 0 AND "pointsDiscount" = "pointsUsed" * 1000 AND "pointsDiscount" <= "subtotal" - "discount");
CREATE TABLE "AiInteraction" (
 "id" TEXT NOT NULL PRIMARY KEY, "userId" TEXT, "guestSessionId" TEXT,
 "kind" TEXT NOT NULL, "question" TEXT NOT NULL, "context" JSONB, "response" JSONB,
 "status" TEXT NOT NULL DEFAULT 'PENDING', "errorMessage" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "AiInteraction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "AiInteraction_userId_createdAt_idx" ON "AiInteraction"("userId", "createdAt");
CREATE INDEX "AiInteraction_guestSessionId_createdAt_idx" ON "AiInteraction"("guestSessionId", "createdAt");
CREATE INDEX "AiInteraction_createdAt_idx" ON "AiInteraction"("createdAt");
CREATE TABLE "LoyaltyEntry" (
 "id" TEXT NOT NULL PRIMARY KEY, "userId" TEXT NOT NULL, "orderId" TEXT NOT NULL,
 "kind" TEXT NOT NULL, "points" INTEGER NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "LoyaltyEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "LoyaltyEntry_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "LoyaltyEntry_kind_points" CHECK (("kind" = 'REDEEM' AND "points" < 0) OR ("kind" IN ('EARN','REFUND') AND "points" > 0))
);
CREATE UNIQUE INDEX "LoyaltyEntry_orderId_kind_key" ON "LoyaltyEntry"("orderId", "kind");
CREATE INDEX "LoyaltyEntry_userId_createdAt_idx" ON "LoyaltyEntry"("userId", "createdAt");
