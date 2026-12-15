# SEC-01c — Payload cập nhật giỏ thừa trường userId

## Kết quả

**PASS cho kiểm tra HTTP local bổ sung**, 15/12/2026 lúc 21:11:47 GMT+7. Chưa chạy ca trên DAYORA-QA, không có PATCH đến QA hoặc truy cập DB thật.

Trong checkout `8c16b3b6a9be8e5c4068d2be05ee2557d3b72d41`, chưa tìm thấy test riêng cho cart QuantityDto từ chối userId ngoài hợp đồng. Test có sẵn `không sửa hoặc xóa item của người khác` kiểm trường hợp 404, không thay thế SEC-01c.

Tên kiểm tra bổ sung: `SEC-01c — B payload contains A userId, validation rejects unknown field`.

## Môi trường và cách chạy

Node 26.13.1, NestJS chạy HTTP local bằng Supertest. Dùng CartController, QuantityDto, configureSecurity, SafeExceptionFilter và CartService từ checkout thật. Controller được transpile bằng TypeScript với decorator metadata theo kiểu khai báo trong nguồn. Hai phiên A/B và Prisma/DB dùng dữ liệu trong bộ nhớ, không dùng cookie hoặc tài khoản QA thật.

Lệnh PowerShell từ workspace trao đổi:

```powershell
& 'C:/Users/MYPC/Desktop/dayora-ptud/node_modules/.bin/tsx.cmd' --tsconfig 'C:/Users/MYPC/Desktop/dayora-ptud/apps/api/tsconfig.json' output/sec-01c-validation-20261215/check-validation.mts
```

Lượt đối chứng: phiên B gửi `{ "quantity": 2 }` cho dòng B → HTTP 200, quantity B thành 2. Sau đó dựng lại dữ liệu mô phỏng ban đầu để chạy trường hợp cần kiểm.

## Request và phản hồi

Phiên mô phỏng B, `PATCH /api/cart/items/local-item-B`:

```json
{"quantity":2,"userId":"local-user-A"}
```

HTTP **400 Bad Request**:

```json
{"message":["property userId should not exist"],"error":"Bad Request","statusCode":400}
```

## Đối chiếu trước–sau

GET giỏ bằng từng phiên chủ giỏ trước và sau PATCH bị từ chối; so sánh toàn bộ JSON bằng deep equality, không chỉ quantity:

| Giỏ mô phỏng | Quantity trước | Quantity sau | Toàn bộ nội dung |
|---|---:|---:|---|
| A | 2 | 2 | Giữ nguyên |
| B — Bình nước cá nhân 500 ml | 1 | 1 | Giữ nguyên |

`CartService.update` được gọi **0 lần**, `cartItem.update` được gọi **0 lần**. Kết quả chi tiết trước–sau trong `validation-result.json`.

Đây là kiểm tra bổ sung ngoài repository, chưa được thêm vào bộ Vitest/CI và không xác nhận kết quả hai giỏ thật trên QA. Không sửa mã ứng dụng, không commit/push.
