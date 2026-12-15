# Bảng đóng góp thành viên DAYORA

Phục vụ **PRJ-P5-PM-1.3**, lập ngày **11/12/2026**. Bảng đối chiếu [phân công](../../PROJECT_PLAN.md), [vai trò/tài khoản](../ROLES.md), [ROADMAP](../ROADMAP.md), lịch sử Git và AI log đã commit. Đây là bảng bằng chứng để nhóm/reviewer đánh giá, **không phải bảng điểm hoặc tỷ lệ công sức đã được cả nhóm phê duyệt**.

## 1. Mốc nguồn và cách thống kê

- Snapshot: **4f574a2de8270bc7c752f45889d9a59fb9dc5eca** trên nhánh prj/p5-pm-1, trước commit tạo bảng này.
- Phạm vi là lịch sử tích lũy từ gốc đến snapshot, gồm cả công việc P6 đã có trong lịch sử đó; **không phải chỉ commit của P5**.
- Có **674 commit không merge**, **267 merge commit được loại khỏi số đếm**. Mỗi SHA reachable được Git duyệt một lần; không cộng các ref hoặc số lần PM bấm merge.
- Tính theo **Author**, không theo Committer hoặc người mở PR. Gộp các tên Git đã đối chiếu là cùng thành viên; đủ 8 người, không có commit chưa gán trong phạm vi snapshot.
- Không dùng --all: các nhánh cá nhân chưa nhập vào snapshot không được tính; không tự xem thiếu trong snapshot là thành viên chưa làm.
- Main mới hơn tại lúc kiểm tra là 24e29d2decc7dca7edf02d38962635495950193f; bảng này giữ mốc 4f574a2 để chạy lại đúng số liệu. Hai commit .1/.2 ở PR803 được tính dù PR chưa merge main; commit tạo bảng .3 và log còn cục bộ chưa nằm trong mốc.

Lệnh đối chiếu, luôn truyền SHA để không phụ thuộc nhánh hiện tại hoặc stdin:

~~~text
git shortlog -sn --no-merges 4f574a2de8270bc7c752f45889d9a59fb9dc5eca
git log --no-merges --format="%H%x09%aN" 4f574a2de8270bc7c752f45889d9a59fb9dc5eca
git rev-list --count --no-merges 4f574a2de8270bc7c752f45889d9a59fb9dc5eca
~~~

[Script tái hiện](evidence/PRJ-P5-PM-1.3/collect-contributions.mjs) kiểm chéo shortlog với từng commit, đối chiếu mã task theo đúng cột người phụ trách trong ROADMAP, kiểm mã log có thật và lưu hash các nguồn. [Snapshot JSON](evidence/PRJ-P5-PM-1.3/contribution-snapshot.json) có danh sách SHA theo từng thành viên; không xuất email cá nhân hoặc toàn bộ nội dung log.

## 2. Ma trận đóng góp tám thành viên

“Tỷ trọng commit” = số commit của thành viên / 674 × 100, làm tròn hai chữ số. Chỉ là tỷ trọng trong tập commit đã đếm, **không suy ra phần trăm hoàn thành, thời gian, chất lượng hoặc điểm cá nhân**. Tổng số đã làm tròn là 100,01% do sai số làm tròn.

Mã task là các phần việc **được phân công tiêu biểu**, đối chiếu ROADMAP; không đánh dấu tất cả đã hoàn thành chỉ vì có trong bảng. Mã AI log được chép từ file thực, không tự tạo mã AI-P… theo mẫu khi file dùng định dạng khác.

| Thành viên | Vai trò | Trách nhiệm chính theo phân công | Task PRJ tiêu biểu | Commit không merge | Mã minh chứng AI log tiêu biểu | Tỷ trọng commit |
|---|---|---|---|---:|---|---:|
| Liêm | PM — Trưởng nhóm/BA | Yêu cầu, kế hoạch, điều phối, báo cáo và kiểm chứng | PRJ-P3-PM-1; PRJ-P4-PM-1; PRJ-P5-PM-1 | **78** | [liem.md](../ai-logs/liem.md): LIEM-20261211-P5ACCESS-N7Q-001; LIEM-20261211-P5PROTECT-J4S-001 | **11,57%** |
| Đạt | PD — UI/UX | Luồng, design system, đối chiếu giao diện, nguồn tài nguyên và usability | PRJ-P4-PD-1; PRJ-P5-PD-1 | **48** | [dat.md](../ai-logs/dat.md): DAT-20261122-P3-001; DAT-20261206-7C41D9B3-001 | **7,12%** |
| Thành | FD1 — Frontend khách hàng | Catalog, Builder, giỏ/checkout, tài khoản và tích hợp API khách | PRJ-P4-FD1-1; PRJ-P5-FD1-1; PRJ-P6-FD1-2 | **99** | [thanh.md](../ai-logs/thanh.md): thanh-20261210-home-footer-01; thanh-20261210-home-knowledge-01 | **14,69%** |
| Phúc | FD2 — Frontend quản trị | Màn hình quản trị, bảng dữ liệu/biểu mẫu, quy tắc và dashboard | PRJ-P4-FD2-1; PRJ-P5-FD2-1; PRJ-P6-FD2-1 | **52** | [phuc.md](../ai-logs/phuc.md): P4-FD2-1-LOG-01; P4-FD2-1-LOG-02 | **7,72%** |
| Hoàn | BD1 — Backend khách hàng/giao dịch | Auth, phân quyền dùng chung, catalog, engine, checkout và thanh toán | PRJ-P2-BD1-2; PRJ-P4-BD1-1; PRJ-P5-BD1-1; PRJ-P6-BD1-3 | **193** | [hoan.md](../ai-logs/hoan.md): hoan-20261209-locked-cookie-01; hoan-20261209-idor-01 | **28,64%** |
| Châu | BD2 — Backend quản trị/dữ liệu | Schema/seed, API admin, KitService, RuleSet, dashboard và bảo mật chung | PRJ-P4-BD2-1; PRJ-P5-BD2-1; PRJ-P5-BD2-2 | **106** | [chau.md](../ai-logs/chau.md): chau-20261205-h3p8-02; chau-20261209-customer-only-01 | **15,73%** |
| Ngọc | QA — Kiểm thử | Test plan/case, lỗi, kiểm tra lại và chương báo cáo kiểm thử | PRJ-P3-QA-1; PRJ-P4-QA-1; PRJ-P5-QA-1 | **50** | [ngoc.md](../ai-logs/ngoc.md): ngoc-20261207-b27e-01; ngoc-20261207-d3c8-01 | **7,42%** |
| Kiệt | DO — DevOps | Môi trường, CI/deploy, proxy, cấu hình mẫu và RUNBOOK | PRJ-P3-DO-1; PRJ-P4-DO-1; PRJ-P5-DO-1 | **48** | [kiet.md](../ai-logs/kiet.md): KIET-20261201-C7D2-001; mục PRJ-P5-DO-1 | **7,12%** |
| **Tổng** | **8 thành viên** | | | **674** | Mỗi người có mã/mục đã đối chiếu trong file nguồn | **100,01% do làm tròn** |

Đường dẫn docs/AI-LOG/members/ nêu trong đề không có tại snapshot. Nguồn đang dùng là **docs/ai-logs/<thành-viên>.md**, theo quy tắc repo; không tạo bản log thứ hai hoặc chép lại log của thành viên khác.

Riêng mục PRJ-P5-DO-1 của Kiệt dùng mã task làm tên mục, chưa có mã phiên riêng trong heading. Phúc có trường “Mã log” trong nội dung. Bảng giữ đúng cách ghi gốc; không tự chuẩn hóa thành mã chưa tồn tại. Việc mã log có thật không tự chứng minh mọi tuyên bố/test trong log đã được kiểm tra độc lập.

## 3. Gộp danh tính Git và phân biệt người viết với người tích hợp

| Thành viên | Author trong Git và số commit tại snapshot | Căn cứ gộp |
|---|---|---|
| Liêm | liemnguyen-work: 53; liemnguyen31241023460-cell: 25 → **78** | ROLES ghi hai tài khoản cùng Liêm; GitHub commit mẫu xác nhận tài khoản cũ |
| Đạt | Dattran-ueh: **48** | Tài khoản trong ROLES và GitHub commit mẫu |
| Thành | thanhnguyen31241022712-UEH: **99** | Tài khoản trong ROLES và GitHub commit mẫu |
| Phúc | hngphc61: **52** | Tài khoản trong ROLES và GitHub commit mẫu |
| Hoàn | Vũ Văn Hoàn: **193** | GitHub commit mẫu liên kết Author này với Hoan1604 trong ROLES |
| Châu | nbchau571: 92; Nguyễn Châu: 14 → **106** | GitHub commit cũ liên kết Nguyễn Châu với bchau571; ROLES ghi bchau571 là tài khoản cũ của cùng người |
| Ngọc | Nguyen Thi Khanh Ngoc: **50** | GitHub commit mẫu liên kết với ngocnguyen31241024603 trong ROLES |
| Kiệt | TuanKiet-coder1: 42; Mã Tuấn Kiệt: 6 → **48** | GitHub commit cũ và mới cùng tài khoản TuanKiet-coder1 |

Không sửa Author, tạo .mailmap mới hoặc viết lại lịch sử để làm bảng. [Đối chiếu GitHub và PR](evidence/PRJ-P5-PM-1.3/github-evidence.json) lưu nguồn xác nhận các tên mẫu.

Ví dụ PR777 do Liêm mở trên nhánh review, nhưng commit [c31417c](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/c31417c7e8fca54b14daf7b0164509e87deff834) vẫn có Author nbchau571. Commit này được tính cho **Châu**, không chuyển sang Liêm vì người mở hoặc merge PR là PM. Công việc tích hợp/review của PM có thể không xuất hiện trong số commit không merge; đây là giới hạn của phép đếm.

## 4. Commit, sản phẩm công việc và PR tiêu biểu

Các ví dụ dưới đây chứng minh có artifact liên quan; không thay thế đánh giá toàn bộ phần việc của mỗi người. Một số ví dụ thuộc P6 vì bảng là thống kê tích lũy đến snapshot.

| Thành viên | Commit và phần thay đổi đã đối chiếu | PR / review quan sát được |
|---|---|---|
| Liêm | [4f574a2](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/4f574a2de8270bc7c752f45889d9a59fb9dc5eca): chương bảo mật, T34, bằng chứng kiểm tra và log | [PR803](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/803) đang Draft/Open, chưa có review trong lượt kiểm tra; **chưa merge** |
| Đạt | [ad78dd6](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/ad78dd6a12944095fe4a7597c23eb1574088f2c9): docs/report/ux/P4-kit.md về usability Kit Builder | [PR761](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/761): Liêm Approved đúng head trước merge |
| Thành | [a618f65](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/a618f65f6b1f69a6d63f98c1e8bed492c4f0138f): HomeSections, SiteFooter và CSS, có log cùng commit | [PR794](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/794): Liêm Approved đúng head trước merge |
| Phúc | [896d895](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/896d8958e4ad07fe610a5f23fea4742fc83fe221): Pager dùng chung trong AdminPage | [PR792](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/792): Liêm Approved đúng head trước merge |
| Hoàn | [44b1e3e](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/44b1e3eaa3e35624d6a73e857a71095ebb4129f0): phí giao theo cấu hình, cập nhật API/engine, giao diện và test liên quan | [PR800](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/800): Liêm Approved đúng head trước merge |
| Châu | [c31417c](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/c31417c7e8fca54b14daf7b0164509e87deff834): thống nhất AuthRateLimit, common re-export | [PR777](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/777): Ngọc Approved đúng head trước merge; Liêm mở PR hộ |
| Ngọc | [4cee73e](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/4cee73ebab33eb1a23f26bc80e839c8257f12730): CH4-kiem-thu.md và AI log | [PR765](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/765): Liêm Approved đúng head trước merge |
| Kiệt | [8096362](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/80963628f84a68b34f4afd31ada80c3b36f8027f): Express trust proxy trong main.ts | [PR789](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/789): Liêm Approved đúng head trước merge |

Bảy PR mẫu đã merge ở trên có commit merge **hai parent** trong Git; mô tả đúng là merge commit. Không ghi cả nhóm luôn dùng Rebase and merge. Các review là dữ liệu GitHub đã quan sát, không tự suy đã nghiệm thu mọi hành vi trong PR hoặc mọi PR của dự án đều được kiểm như vậy. Metadata PR được chụp ở thời điểm đối chiếu, có thể đổi sau đó.

## 5. Nhận xét tổng hợp của PM để review

Bảng ghi nhận lịch sử có Author được gán cho đủ tám thành viên, cùng phần việc và log có thể mở đối chiếu. Trong ảnh chụp Git, Hoàn có số commit nhiều nhất (193/674, khoảng 28,64%); bảy người còn lại có 481/674 commit. Số liệu cho thấy commit được phân bố giữa các thành viên, nhưng không đo đầy đủ khối lượng code, độ khó, thiết kế, kiểm thử tay, review hay vận hành.

Đóng góp frontend, backend, QA, thiết kế và điều phối khác nhau về loại artifact. Không dùng số commit để kết luận ai làm tốt hơn, ai “gánh nhóm”, hoặc cào bằng tỷ lệ hoàn thành. Các bằng chứng hiện có chưa đủ để chứng nhận mọi người đều tự gõ toàn bộ code, không sao chép hoặc đã hiểu tất cả nội dung; phần hiểu biết cần được kiểm qua review/giải thích/bảo vệ thực tế, không được xác nhận thay bằng bảng Git.

Mức hoàn thành và tỷ lệ công sức chính thức **chưa chốt trong tài liệu này**. Nhóm/reviewer cần đối chiếu thêm task đã nghiệm thu, diff và sản phẩm thực tế, lỗi còn mở, phần phối hợp ngoài Git và khả năng giải thích của từng người trước khi ký bảng đánh giá cá nhân. Nội dung phân công hoặc tự khai trong AI log không tự trở thành kết quả đã được reviewer xác nhận.

## 6. Cách kiểm lại và giới hạn snapshot

Chạy từ repo root:

~~~text
node docs/report/evidence/PRJ-P5-PM-1.3/collect-contributions.mjs 4f574a2de8270bc7c752f45889d9a59fb9dc5eca <đường-dẫn-JSON-ngoài-repo>
~~~

Script kiểm 674 SHA duy nhất, tổng tám người bằng 674 và số theo từng Author khớp git shortlog. Tên/mã log được kiểm trên blob đúng SHA, không lấy bản đang sửa cục bộ. JSON có hash log tám người, đường dẫn/dòng của mã mẫu và file đổi trong tám commit ví dụ.

Phép đếm không gộp hai SHA chỉ vì patch giống nhau: cherry-pick/rebase có thể tạo nhiều SHA cho một phần công việc. Không bao quát nhánh chưa tích hợp, thay đổi chưa commit, thiết kế ngoài repo, mọi review hoặc deployment thực tế. Không lấy số mục AI log làm số giờ hay điểm năng lực.

Lượt này chỉ tổng hợp tài liệu và kiểm chứng dữ liệu Git/GitHub; không chạy lại test chức năng hoặc thay kết quả QA. [Hướng dẫn bằng chứng](evidence/PRJ-P5-PM-1.3/README.md) nêu riêng dữ liệu Git bất biến tại snapshot và metadata PR được đọc qua API.

**Trạng thái:** bảng có đủ tám dòng, số commit và mã log thực đã đối chiếu; sẵn sàng review bước .3. Chưa có reviewer phê duyệt bảng đóng góp, chưa chốt điểm/phần trăm công sức hoặc thực hiện bước .4 của P5.
