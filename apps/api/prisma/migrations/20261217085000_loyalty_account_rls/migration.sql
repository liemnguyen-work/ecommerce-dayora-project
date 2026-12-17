-- Số dư trên User chỉ được thay đổi qua backend, không qua Data API công khai.
-- Backend dùng kết nối máy chủ, OAuth dùng Supabase Auth riêng, không đọc public.User trực tiếp.
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE "User" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE "User" FROM authenticated;
  END IF;
END $$;
