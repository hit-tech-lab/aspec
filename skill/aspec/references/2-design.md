# 2. Thiết kế (cấp L, XL)

Phần này trả lời **LÀM SAO**. Thiết kế đủ khi người khác đọc xong chia được task và viết được test case mà không phải đoán.
Bắt đầu từ code hiện có: thành phần dùng lại được, quy ước kiến trúc của repo (tầng, cách gọi DB, cách xử lý lỗi). Thiết kế phải hợp với repo.

## Thứ tự viết
1. **[design]** `overview:` 1–3 câu về hướng tiếp cận. Người duyệt đọc câu này đầu tiên.
2. **[flow]** luồng chính, rồi luồng lỗi quan trọng. Viết luồng trước làm lộ ra thành phần và dữ liệu.
3. **[data]**, **[components]**, **[api]**.
4. **[decisions]** và **[risks]**: ghi ngay khi gặp, không để cuối.

## [flow]
```
rebalance: Scheduler>RebalanceJob: chạy kỳ ; RebalanceJob>PortfolioSelector: lấy danh mục ; …
```
Mỗi bước: ai gọi ai, để làm gì; dùng đúng tên trong [components].
Cần những luồng nào:
- Mỗi điểm vào hệ thống một luồng: lịch chạy, sự kiện, và **mỗi API ghi dữ liệu** (POST/PUT/PATCH/DELETE). Bước đầu ghi đúng endpoint: `tao-run: Client>RebalanceController: POST /api/rebalance/runs ; …` — lint kiểm điều này. API chỉ đọc đơn giản không cần luồng.
- Mỗi đường lỗi có rủi ro `high` hoặc làm thay đổi dữ liệu dở dang: một luồng riêng (vd. `loi-giua-chung: …` broker lỗi ở lệnh 3).
- Một luồng chỉ đi một đường; rẽ nhánh thì tách luồng.

## [data]
```
rebalance_run | id uuid pk, account_id uuid, period varchar(7), status varchar(16)
```
Ghi khóa, unique, cột null. Ràng buộc nghiệp vụ quan trọng nên nằm ở DB. Đổi bảng đang có dữ liệu: ghi cách migration vào [risks].

## [components]
```
C4 | OrderPlanner | So danh mục cũ/mới, sinh lệnh (hàm thuần, không I/O) | C7
```
Mỗi thành phần một trách nhiệm. Phụ thuộc một chiều, không vòng. Tách logic tính toán khỏi I/O — phần logic có unit test riêng, phần I/O có integration test riêng. Thành phần có sẵn ghi "(có sẵn)".

## [api] — API, message, job
Mọi chỗ bên ngoài kích hoạt hệ thống hoặc nhận kết quả từ nó. Hợp đồng đầy đủ trước khi chia task; test case và task đều xếp theo các dòng này.
| Loại | Dòng | `req:` vị trí |
|---|---|---|
| API HTTP | `POST /api/rebalance/runs` | path · query · header · body |
| Nhận message | `CONSUME rebalance.requested` | key · header · payload |
| Phát message | `PUBLISH rebalance.failed` | key · header · payload |
| Job theo lịch | `JOB rebalance-monthly` | config |
Với CONSUME và JOB: `res:` là kết quả xử lý, `err:` là cách xử lý lỗi (thử lại, DLQ, trạng thái lỗi). PUBLISH không cần `err:`.

```
POST /api/rebalance/runs | Tạo một lần chạy | R1, R6
  req: body period: string "YYYY-MM", bắt buộc
  res: 202 {runId: uuid, status: "PENDING"}
  err: 400 INVALID_PERIOD — thiếu period hoặc không đúng dạng YYYY-MM
  err: 409 RUN_IN_PROGRESS — kỳ này đang có run PENDING hoặc RUNNING
  note: Bearer token, quyền portfolio:write
```
- Trường vào ghi vị trí (path/query/header/body), kiểu, bắt buộc, mặc định.
- **Mỗi lỗi một dòng**: `err: <mã HTTP> <mã lỗi> — <khi nào xảy ra>`. Mã lỗi là chữ hoặc số tùy quy ước của repo (`RUN_IN_PROGRESS`, `10023`), có thể bỏ trống. Ví dụ: `err: 409 RUN_IN_PROGRESS — kỳ này đang có run PENDING hoặc RUNNING`. Dấu `—` có thể thay bằng ` - `. Thiếu phần "khi nào" thì lint báo lỗi. Mỗi lỗi quan trọng sẽ thành một test case.
- **Sửa API đang có** cũng phải ghi vào [api] (đầy đủ hợp đồng mới), kèm `note:` nói rõ thay đổi gì. Không đổi hành vi đang có người dùng mà không có phương án tương thích; bắt buộc đổi thì ghi [decisions] và [risks].
- Nhiều endpoint: viết OpenAPI trong repo, trỏ `file: api/openapi.yaml#/paths/...`.

## [decisions] và [risks]
```
D2 | BigDecimal, làm tròn xuống theo lô 100 | Không sai số tiền | double; làm tròn gần nhất
K1 | high | Lỗi giữa chừng: đã bán nhưng chưa mua | Lưu từng lệnh đã khớp, run = FAILED
```
Ghi quyết định khi có hơn một cách hợp lý hoặc khó đổi về sau; luôn ghi phương án đã loại. Rủi ro nào cũng có cách giảm cụ thể — cách giảm đó sẽ thành một `check:` hoặc một test case.

## Xong bước này khi
Mọi `must` có chỗ đáp ứng trong thiết kế; mọi API có đủ vào, ra, lỗi; rủi ro `high` có cách giảm; `aspec lint` không lỗi.
