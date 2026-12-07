# 3. Test case và task

Mỗi tiêu chí `ac:` phải được kiểm ở đúng một tầng phù hợp. Bước này quyết định tầng nào kiểm tiêu chí nào.

## Tiêu chí nào kiểm ở đâu
| Tiêu chí cần… | Kiểm bằng | Viết ở |
|---|---|---|
| chỉ logic (tính toán, kiểm tra dữ liệu, làm tròn) | unit test | `check: (R3.2) …` của task logic |
| DB, hàng đợi, API ngoài (ràng buộc DB, broker lỗi, ghi rồi đọc) | integration test | `check: (R5.1) …` của task chạm hệ thống đó |
| đi qua API hoặc cả luồng (mã HTTP, trạng thái cuối, nhiều thành phần cùng chạy) | test e2e | test case trong [tests] |

Một tiêu chí có thể được kiểm ở cả hai tầng (unit cho logic, e2e cho kết quả cuối) nhưng không bắt buộc. Lint chỉ yêu cầu mỗi tiêu chí `must` có ít nhất một chỗ kiểm.

## [tests] — test case e2e
Bắt buộc khi spec có [api] hoặc [flow]; không có thì bỏ mục này, các tiêu chí kiểm bằng `check:`.
Viết **sau thiết kế**: cần [api] và [flow] để biết đầu vào và kết quả cụ thể.
```
[tests]
// id | kiểm tiêu chí (R1.1, R2…) | đầu vào | kết quả mong đợi
TC1 | R1.2 | Kỳ 2026-12 chưa có danh mục; POST /api/rebalance/runs {period: "2026-12"}; GET /api/rebalance/runs/{id} | POST 202; GET → status SKIPPED; không có trade_tx
TC2 | R4.1, R5.1, K1 | 4 lệnh; broker sandbox lỗi ở lệnh 3; POST /api/rebalance/runs; GET /api/rebalance/runs/{id} | status FAILED; 2 trade_tx đã lưu; có 1 sự kiện RebalanceFailed
TC3 | R6 | Kỳ 2026-11 đã COMPLETED; POST /api/rebalance/runs cùng kỳ | Trả run cũ; số trade_tx không đổi
```
- Cột 2: tiêu chí test case kiểm. `R6.1` là một tiêu chí; `R6` là mọi tiêu chí của R6; `K1` là rủi ro mà test case chứng minh đã được giảm.
- Đầu vào: dữ liệu có sẵn + lời gọi cụ thể, ghi đúng `METHOD /path` như trong [api] (lint dựa vào đó để biết API nào đã có test). Kết quả: thứ quan sát được (mã HTTP, phản hồi, dữ liệu trong DB, sự kiện). Không viết "đúng", "thành công" chung chung.
- Rà lần lượt: mỗi endpoint trong [api] có ít nhất một test case thành công và một test case cho lỗi quan trọng (mã lỗi trong `err:`); mỗi luồng trong [flow] có ít nhất một test case đi hết luồng; mỗi rủi ro `high` có test case hoặc check ghi mã của nó.
- **Sửa API hoặc luồng đang có**: thêm test case cho hành vi thay đổi và cho hành vi cũ phải giữ nguyên (chống hồi quy).
- Ưu tiên tiêu chí `must`, trường hợp biên, và cách giảm của rủi ro `high`.

## [phases] (từ cấp L)
Mỗi giai đoạn là một mốc kiểm tra được, không phải một tầng kỹ thuật.
Chưa tốt: `P1 Database · P2 Service · P3 Controller`. Tốt: `P1 Tính đúng lệnh (chưa giao dịch thật) · P2 Giao dịch và lưu tài sản · P3 Chạy tự động theo kỳ`.

## [tasks]
```
T4 | P1 | Tính lệnh mua/bán từ danh mục cũ sang mới | T2, T3 | R3 | todo
  file: src/main/java/com/itracker/rebalance/OrderPlanner.java#plan
  step: qty = (mục tiêu − hiện tại) / giá, chia 100 làm tròn DOWN rồi × 100 (D2)
  check: (R3.1) Mã bị loại khỏi danh mục → lệnh bán hết
  check: (R3.2) Chênh lệch 80 cổ phiếu → không sinh lệnh
```
- **title**: câu mô tả kết quả cho người đọc, không dùng tên hàm/class.
- **`check:`** bắt buộc: điều kiểm tra được, mỗi check một test. Kiểm một tiêu chí thì ghi `(R3.2)` ở đầu. Check riêng của task (migration chạy được, hàm trả đúng kiểu) không cần số.
- **`file:`** và **`step:`** (từ cấp L): file sẽ sửa; bước chỉ ghi điều không tự suy ra được (công thức, quy tắc, `theo D2`, `giảm K1`).
- Nhắc API, quyết định, rủi ro bằng ID hoặc đúng đường dẫn để `aspec ctx` gom ngữ cảnh.

Quy tắc chia:
1. Một phiên làm xong: thường 1–5 file; quá ~8 bước hoặc ~4 check thì tách.
2. Tự kiểm chứng được bằng check của chính nó, không chờ task sau.
3. Thứ tự theo phụ thuộc thật: dữ liệu → logic → tích hợp → API → giao diện. Task độc lập để song song.
4. Tách logic thuần khỏi I/O: task logic có unit test, task I/O có integration test.
5. Không có task mơ hồ ("Refactor", "Hoàn thiện", "Viết test" chung chung). Test đơn vị và tích hợp đi kèm từng task.
6. **Task e2e**: khi có [tests], thêm một task sau các task dựng API/luồng:
   ```
   T10 | P3 | Thực hiện test e2e theo [tests] | T8, T9 | R1, R4, R5, R6 | todo
     check: Mọi test case trong [tests] pass
   ```
   Nhiều nhóm test case làm ở nhiều phiên thì tách nhiều task e2e, mỗi task ghi test case nó chạy: `check: TC1–TC3 pass`.

## [verify]
Tiêu chí hoàn thành chung, kiểm một lần trước khi đóng. Viết bằng lời, không viết câu lệnh.
```
- Code đúng chuẩn format/lint của repo
- Toàn bộ unit, integration và e2e test pass
```

## Xong bước này khi
`aspec lint` không còn `E`: mọi tiêu chí `must` có chỗ kiểm, mọi task có check, [tests] có khi cần và có task chạy.
