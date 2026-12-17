-- Chỉ backend kết nối bằng vai trò máy chủ được truy cập lịch sử/điểm.
-- Không tạo policy cho truy cập trực tiếp qua Supabase anon/authenticated.
ALTER TABLE "AiInteraction" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LoyaltyEntry" ENABLE ROW LEVEL SECURITY;
