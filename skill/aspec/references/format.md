# Cú pháp file .aspec

```
[section]                    // mở mục; // là chú thích tới hết dòng
key: value                   // mục meta, goal, context, design
- mục                        // gạch đầu dòng trong context, verify
in: … / out: …               // mục scope: trong / ngoài phạm vi
// id | cột | cột            // hàng tiêu đề, ngay dưới tên mục dạng bảng
ID | cột | cột               // một dòng bảng; ô trống ghi -
  từ-khóa: …                 // dòng con, thụt lề dưới một dòng bảng
ten: A>B: msg ; B>C: msg     // mục flow
```

## Dòng con
Viết thụt lề ngay dưới dòng bảng mà nó thuộc về. Mỗi dòng bắt đầu bằng một từ khóa:

| Từ khóa | Dùng dưới | Ý nghĩa |
|---|---|---|
| `ac:` | yêu cầu | tiêu chí chấp nhận, dạng `WHEN … THEN …`; đánh số theo thứ tự: R3.1, R3.2… |
| `check:` | task | điều task phải kiểm chứng (một test); kiểm tiêu chí nào thì ghi số ở đầu: `(R3.2) …` |
| `step:` | task | một bước làm: công thức, quy tắc, thứ tự |
| `file:` | task, API | file (và `#hàm`) sẽ sửa; với API là đường dẫn OpenAPI |
| `req:` | API | dữ liệu vào: `vị trí tên: kiểu`, vị trí là path/query/header/body |
| `res:` | API | phản hồi thành công: `mã {cấu trúc}` |
| `err:` | API | mỗi lỗi một dòng: `<mã HTTP> <mã lỗi> — <khi nào xảy ra>`, mã lỗi chữ hoặc số; với message/job: `tình huống → cách xử lý` |
| `note:` | mọi nơi | ghi chú: xác thực, quyền, giới hạn… |

## Hàng tiêu đề
Mỗi mục dạng bảng có một hàng tiêu đề bắt đầu bằng `//` ngay dưới tên mục:
```
[components]
// id | name | role | calls (ids of components it depends on)
C1 | RebalanceJob | Điều phối các bước | C2, C3
```
Hàng tiêu đề viết bằng tiếng Anh. `aspec new` tạo sẵn các hàng này. `aspec fmt <file>` thêm hàng còn thiếu và chuẩn hóa hàng đã có; các lệnh CLI ghi file (`set`, `done`, `log`) cũng tự làm việc này.

## Các mục và cột

| Mục | Dạng | Cột / khóa |
|---|---|---|
| [meta] | key: value | `id` `title` `level` (S/M/L/XL) `status` (draft/review/approved/doing/done) `owner` `updated` |
| [goal] | key: value | `why` (vì sao làm) · `outcome` (kết quả quan sát được) |
| [context] | `- mục`, `key: value` | ràng buộc, stack, `Giả định: …`, `ref:` tài liệu |
| [scope] | `in:` / `out:` | trong / ngoài phạm vi |
| [reqs] | bảng | `id \| must,should,could \| yêu cầu`; dòng con `ac:` |
| [nfr] | bảng | `id \| perf,sec,a11y,ops,data \| yêu cầu đo được` |
| [design] | key: value | `overview:` và các ghi chú khác |
| [components] | bảng | `id \| tên \| vai trò \| gọi tới` |
| [data] | bảng | `bảng \| cột kiểu cờ, …` (cờ: pk, fk, uniq, null) |
| [api] | bảng | `điểm vào \| mô tả \| yêu cầu`; điểm vào: `METHOD /path`, `CONSUME topic`, `PUBLISH topic`, `JOB tên`; dòng con `req:` `res:` `err:` `note:` `file:` |
| [flow] | `tên: A>B: msg ; …` | các bước tuần tự; luồng của API ghi dữ liệu bắt đầu bằng `Client>…: METHOD /path` |
| [decisions] | bảng | `id \| lựa chọn \| lý do \| phương án đã loại` |
| [risks] | bảng | `id \| high,med,low \| rủi ro \| cách giảm` |
| [phases] | bảng | `id \| tên \| mục tiêu` |
| [tasks] | bảng | `id \| giai đoạn \| việc cần làm \| cần xong trước \| đáp ứng yêu cầu \| trạng thái`; dòng con `check:` `step:` `file:` |
| [tests] | bảng | `id \| tiêu chí kiểm (R1.1, R2, K1) \| đầu vào (có điểm vào được gọi) \| kết quả mong đợi` — test case nghiệm thu, xếp theo điểm vào, không gắn vào task |
| [verify] | `- mục` | tiêu chí hoàn thành chung của cả spec |
| [questions] | bảng | `id \| open,closed \| câu hỏi \| ai trả lời` |
| [log] | bảng | `ngày \| task \| trạng thái \| ghi chú` |
| [glossary] | bảng | `thuật ngữ \| nghĩa` |

Trạng thái task: `todo` `doing` `done` `blocked`. Nhiều ID trong một ô: `T1, T2`.

## Hợp đồng API
```
POST /api/rebalance/runs | Tạo một lần chạy | R1, R6
  req: header Idempotency-Key: string, tùy chọn
  req: body accountId: uuid, bắt buộc
  req: body period: string "YYYY-MM", bắt buộc
  res: 202 {runId: uuid, status: "PENDING"}
  err: 400 INVALID_PERIOD — thiếu period hoặc không đúng dạng YYYY-MM
  err: 404 ACCOUNT_NOT_FOUND — accountId không tồn tại
  err: 409 RUN_IN_PROGRESS — kỳ này đang có run PENDING hoặc RUNNING
  note: Bearer token, quyền portfolio:write; idempotent theo (accountId, period)
```
API đã có OpenAPI: thay các dòng trên bằng `file: api/openapi.yaml#/paths/...`.

Message và job viết cùng mục [api]:
```
CONSUME rebalance.requested | Nhận yêu cầu rebalance từ hệ thống khác | R1
  req: key accountId
  req: payload {accountId: uuid, period: "YYYY-MM"}
  res: tạo run như POST /api/rebalance/runs
  err: Payload sai định dạng → đẩy vào DLQ rebalance.requested.dlq
  err: Lỗi tạm thời (DB, mạng) → thử lại 3 lần rồi đẩy vào DLQ
JOB rebalance-monthly | Chạy rebalance mỗi kỳ | R1
  req: config cron: ${itracker.rebalance.cron}
  res: mỗi account một run của kỳ
  err: run FAILED → PUBLISH rebalance.failed
```

## Task
```
T4 | P1 | Tính lệnh mua/bán từ danh mục cũ sang mới | T2, T3 | R3 | doing
  file: src/main/java/com/itracker/rebalance/OrderPlanner.java#plan
  step: qty = (mục tiêu − hiện tại) / giá, chia 100 làm tròn DOWN rồi × 100 (D2)
  check: (R3.1) Mã bị loại khỏi danh mục → lệnh bán hết
  check: (R3.3) Tổng mua ≤ tiền mặt + tiền bán
```

## Test case
```
TC2 | R4.1, R5.1, K1 | 4 lệnh; broker lỗi ở lệnh 3; POST /api/rebalance/runs; GET /api/rebalance/runs/{id} | status FAILED; 2 trade_tx đã lưu
```
`R4.1` là tiêu chí `ac:` thứ nhất của R4; `R6` là mọi tiêu chí của R6; `K1` là rủi ro. Cột đầu vào ghi đúng điểm vào được gọi (`POST /api/x`, `CONSUME topic`, `JOB tên`). Test case không gắn vào task; chạy toàn bộ trước khi đóng spec.

File cũ dùng ký hiệu (`>` `-` `@` `<` `!` `+`) vẫn đọc được; `aspec fmt` đổi chúng sang từ khóa.
