# Cú pháp file .aspec

```
[section]                 // mở mục; // là chú thích tới hết dòng
key: value                // mục meta, goal, context, design
- mục                     // context, verify
+ trong / - ngoài         // scope
ID | cột | cột            // mục dạng bảng; cột cố định theo mục; ô trống = -
  > ...                   // thụt lề dưới một dòng bảng: tiêu chí
  - ...                   // thụt lề dưới task: bước làm
  @ path/File.java#ham    // thụt lề dưới task: file (và hàm) sẽ sửa
ten: A>B: msg ; B>C: msg  // mục flow
```

## Hàng tiêu đề
Mỗi mục dạng bảng có một hàng tiêu đề bắt đầu bằng `//` ngay dưới tên mục, ví dụ:
```
[components]
// id | tên | vai trò | gọi tới (id các thành phần nó phụ thuộc)
C1 | RebalanceJob | Điều phối các bước | C2, C3
```
`aspec new` tạo sẵn các hàng này; `aspec fmt <file>` thêm hàng còn thiếu và chuẩn hóa hàng đã có. Thiếu hàng tiêu đề thì `aspec lint` cảnh báo.

## Các mục và cột

| Mục | Dạng | Cột / khóa |
|---|---|---|
| [meta] | key: value | `id` `title` `level` (S/M/L/XL) `status` `owner` `updated` |
| [goal] | key: value | `why` `outcome` |
| [context] | `- mục`, `key: value` | ràng buộc, stack, `ref:` tài liệu |
| [scope] | `+` / `-` | trong / ngoài phạm vi |
| [reqs] | bảng | `id \| must,should,could \| mô tả`; thụt lề `> WHEN … THEN …` |
| [nfr] | bảng | `id \| perf,sec,a11y,ops,… \| yêu cầu đo được` |
| [design] | key: value | `overview:` và các ghi chú khác |
| [components] | bảng | `id \| tên \| vai trò \| phụ thuộc` |
| [data] | bảng | `entity \| field kiểu cờ, …` (cờ: pk, fk, uniq, null) |
| [api] | bảng | `METHOD /path \| mô tả \| reqs`; thụt lề: xem dưới |
| [flow] | `tên: A>B: msg ; …` | các bước tuần tự |
| [decisions] | bảng | `id \| lựa chọn \| lý do \| phương án đã loại` |
| [risks] | bảng | `id \| high,med,low \| rủi ro \| cách giảm` |
| [phases] | bảng | `id \| tên \| mục tiêu` |
| [tasks] | bảng | `id \| phase \| title \| deps \| reqs \| st`; thụt lề `>` `-` `@` |
| [verify] | `- mục` | tiêu chí hoàn thành chung của cả spec |
| [questions] | bảng | `id \| open,closed \| câu hỏi \| ai trả lời` |
| [log] | bảng | `ngày \| task \| st \| ghi chú` |
| [glossary] | bảng | `thuật ngữ \| nghĩa` |

Trạng thái task (`st`): `todo` `doing` `done` `blocked`. Nhiều ID trong một ô: `T1, T2`.

## Hợp đồng API
```
POST /api/rebalance/runs | Tạo một lần chạy | R1, R6
  < header Idempotency-Key: string, tùy chọn
  < body accountId: uuid, bắt buộc
  < body period: string "YYYY-MM", bắt buộc
  > 202 {runId: uuid, status: "PENDING"}
  ! 400 INVALID_PERIOD · 404 ACCOUNT_NOT_FOUND · 409 RUN_IN_PROGRESS
  - Bearer token, quyền portfolio:write; idempotent theo (accountId, period)
```
- `<` dữ liệu vào, luôn ghi vị trí: `path` `query` `header` `body`.
- `>` phản hồi thành công: `mã {cấu trúc}`.
- `!` các lỗi: `mã TÊN_LỖI`, cách nhau bằng `·`.
- `-` xác thực, quyền, idempotency, giới hạn tần suất.
- `@ api/openapi.yaml#/paths/...` thay cho các dòng trên khi API đã có OpenAPI.

## Task
```
T4 | P1 | Tính lệnh mua/bán từ danh mục cũ sang mới | T2, T3 | R3 | doing
  @ src/main/java/com/itracker/rebalance/OrderPlanner.java#plan
  - qty = (mục tiêu − hiện tại) / giá, chia 100 làm tròn DOWN rồi × 100 (D2)
  > Mã bị loại khỏi danh mục → lệnh bán hết
  > Tổng mua ≤ tiền mặt + tiền bán
```
