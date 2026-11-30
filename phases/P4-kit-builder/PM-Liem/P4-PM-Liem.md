---
tags: [phase/P4, role/PM, guide]
member: Liêm
role: PM
phase: P4
dates: "25/11 – 01/12/2026"
---
# P4 · PM Liêm — Trưởng nhóm kiêm BA

> [!NOTE] Phase: [P4-OVERVIEW](../P4-OVERVIEW.md) (25/11 – 01/12/2026) · Vai trò: [ROLES](../../../docs/ROLES.md) · **Log AI của bạn:** [log cá nhân](../../../docs/ai-logs/liem.md) · Mẫu: [mẫu log](../../../docs/ai-logs/TEMPLATE.md)

**Mục tiêu chung của phase:** Kit Builder nhận 4 nhóm đầu vào, áp R01–R05, giải thích kết quả, cho thay món và kiểm soát ngân sách, đưa bộ vào giỏ có ruleSetVersion.

## 1. Việc của bạn trong phase này
- [ ] Cùng BD2 chốt định mức + danh sách thiết yếu/tùy chọn cho 3 tình huống (RuleSet v1)
- [ ] Viết báo cáo 3.4 Kit Builder (đầu vào, R01–R05, ví dụ tính tay)
- [ ] Kiểm tra ví dụ charter (5 người, 350.000đ → 335.500đ) khớp kết quả hệ thống
- [ ] Cập nhật CHANGELOG nếu đổi quy tắc

> [!TIP] Bạn tự viết phần của mình; AI chỉ giải thích, gợi ý và review. **Việc của bạn là tự làm, tự kiểm tra và tự commit** bằng tài khoản GitHub của bạn. Trước buổi bảo vệ, bạn phải tự giải thích và tự sửa được phần này (GV gọi bất kỳ ai).

## 1b. Tài liệu và prompt cho phần này
- Lộ trình chi tiết phase này: [LP-PM-Liem-P4](../../../docs/learning/PM-Liem/LP-PM-Liem-P4.md) (đọc gì, tiêu chí, tình huống thật, 7 bước prompt, bài tập có commit) · Chung: [LEARNING-PATH](../../../docs/learning/LEARNING-PATH.md), [PITFALLS](../../../docs/learning/PITFALLS.md).

**Prompt riêng cho phần code này** (dùng sau prompt khởi động ở mục 4):
```text
Đây là KIT-RULES-PROPOSAL.md của DAYORA:
<dán>
Giúp tôi giải thích Kit Builder cho người không biết code: đầu vào, quy tắc, đầu ra, 1 ví dụ. Hỏi tôi 3 câu.
```

## 2. File/thư mục bạn phụ trách
- `docs/DECISIONS.md`
- `docs/catalog/KIT-RULES-PROPOSAL.md`
- `docs/report/CH3-kit-builder.md` (chưa có, bạn viết)

## 3. Kiến thức cần học (theo thứ tự)
| # | Chủ đề | Vì sao bạn cần | Học ở đâu | Tự kiểm tra: làm được thì đạt |
|---|---|---|---|---|
| 1 | Quy tắc nghiệp vụ R01–R05 | Linh hồn của đề tài | [Tài liệu](https://www.atlassian.com/agile/project-management/user-stories) | Tính tay ví dụ thảm 5 người |
| 2 | Làm tròn lên (ceil) | Đồ dùng chung | [Tài liệu](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/ceil) | ceil(5/4) = 2 |

Cách học nhanh: đọc tài liệu 20 phút → hỏi AI bằng prompt số 1 bên dưới → tự làm bài tự kiểm tra → ghi AI-LOG.

## 4. Làm việc với AI của bạn
Dùng AI nào cũng được (ChatGPT, Claude, Gemini...). Copy prompt, thay phần `<...>`. **Không dán file `.env`, mật khẩu, key vào AI.**

### 1. Khởi động phiên (dùng đầu mỗi buổi)
```text
Bạn là trợ giảng lập trình kiên nhẫn. Tôi là Liêm, vai trò Trưởng nhóm kiêm BA trong dự án DAYORA
(website bán đồ picnic trong ngày, đồ án môn Phát triển ứng dụng TMĐT - UEH).
Stack: React + TypeScript + Tailwind (frontend), NestJS + Prisma + PostgreSQL Supabase (backend), SePay Test mode.
Tôi chưa có nền tảng lập trình. Phase hiện tại: P4 - Kit Builder.
Việc của tôi: <dán mục 1 ở trên>.
Quy tắc: giải thích đơn giản, có ví dụ đời thường; mỗi lần chỉ dạy một ý; hỏi lại để kiểm tra tôi hiểu;
không viết code thay tôi khi tôi chưa yêu cầu; nếu không chắc thì nói không chắc.
Bắt đầu bằng việc hỏi tôi đã biết gì về <chủ đề đầu tiên ở mục 3>.
```

### 2. Hiểu code trước khi commit hoặc review
```text
Đây là diff/đoạn code của task <mã task> trong dự án DAYORA:
<dán diff hoặc file>
1) Tóm tắt code làm gì trong 3 câu.
2) Giải thích từng khối, như cho người mới.
3) Chỉ ra 2 chỗ có thể sai hoặc thiếu kiểm tra.
4) Hỏi tôi 3 câu; chỉ khi tôi trả lời đúng mới coi như tôi đã hiểu.
```

### 3. Kiểm tra quy tắc bằng ví dụ
```text
Đây là quy tắc R01–R04 và định mức RuleSet v1 của DAYORA:
<dán>
Tính tay bộ kit cho: picnic, 5 người, ngân sách 350.000đ, đã có túi giữ nhiệt. Trình bày từng bước theo quy tắc, để tôi so với kết quả hệ thống.
```

### 4. Phản biện quy tắc
```text
Đóng vai khách hàng khó tính và giảng viên, tìm 5 tình huống mà quy tắc R01–R05 cho kết quả vô lý hoặc chưa định nghĩa. Đề xuất cách xử lý.
```

### 5. Luyện bảo vệ (cuối phase)
```text
Đóng vai giảng viên chấm đồ án. Dựa trên phần tôi phụ trách ở phase P4 (<dán mục 1 và file ở mục 2>),
hỏi tôi 5 câu, mỗi câu tôi trả lời trong 20 giây. Sau đó ra 1 yêu cầu sửa code đơn giản
và 1 yêu cầu nâng cao đúng kiểu GV (thêm field, thêm filter, đổi business rule, sửa lỗi Service...).
Chấm và chỉ ra chỗ tôi cần học thêm.
```

### 6. Ghi nhật ký AI sau buổi làm việc
```text
Dựa trên cuộc trò chuyện này, soạn một mục nhật ký theo mẫu docs/ai-logs/TEMPLATE.md của nhóm.
Chỉ dùng thông tin có trong cuộc trò chuyện. Không tự điền Phản biện, Quyết định của nhóm, Người kiểm tra: để trống ghi "<tự điền>".
<dán mẫu từ docs/ai-logs/TEMPLATE.md>
```
Sau đó **tự viết** các phần còn trống bằng lời của bạn và **nối thêm vào cuối** log cá nhân theo [quy tắc ghi log](../../../docs/ai-logs/ai-logging-rules.md). Không sửa mục cũ.

## 5. Minh chứng cần có trước khi kết thúc phase
- [ ] RuleSet v1 được chốt
- [ ] CH3-kit-builder.md
- [ ] Bảng tính tay ví dụ charter
- [ ] Ít nhất 1 mục AI-LOG thật trong [log cá nhân](../../../docs/ai-logs/liem.md)
- [ ] Commit/PR mang tên tài khoản GitHub của bạn (xem [ROLES](../../../docs/ROLES.md))

## 6. Câu hỏi GV có thể hỏi — tự trả lời được thì đạt
1. Giải thích R02 với thảm khác sức chứa.
2. Kit vượt ngân sách thì hệ thống làm gì (R04)?

## Liên kết
[REQUIREMENTS](../../../REQUIREMENTS.md) · [ARCHITECTURE](../../../docs/ARCHITECTURE.md) · [DECISIONS](../../../docs/DECISIONS.md) · [DESIGN-SYSTEM](../../../docs/DESIGN-SYSTEM.md) · [PROJECT](../../../PROJECT.md)
