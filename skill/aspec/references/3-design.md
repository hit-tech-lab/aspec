# 3. Thiết kế (cấp L, XL)

Phần này trả lời **LÀM SAO** để đạt các yêu cầu. Thiết kế tốt là thiết kế mà người khác đọc xong có thể chia task và làm song song mà không phải đoán.

## Bắt đầu từ code hiện có
Trước khi vẽ gì mới, xác định: thành phần nào đã có và dùng lại được, quy ước kiến trúc của repo (tầng, module, cách gọi DB, cách xử lý lỗi), và chỗ nào cần thay đổi. Thiết kế phải hợp với repo, không phải với một kiến trúc lý tưởng.

## Thứ tự viết
1. **[design] overview**: 1–3 câu mô tả hướng tiếp cận tổng thể. Người duyệt đọc câu này đầu tiên.
2. **[flow]**: luồng chính từ đầu tới cuối. Viết luồng trước giúp lộ ra các thành phần và dữ liệu cần có.
3. **[data]**: dữ liệu cần lưu.
4. **[components]**: ai làm việc gì.
5. **[api]**: hợp đồng với bên ngoài.
6. **[decisions]** và **[risks]**: ghi trong lúc làm các bước trên, không để cuối mới nghĩ.

## [flow]
```
rebalance: Scheduler>RebalanceJob: chạy kỳ ; RebalanceJob>PortfolioSelector: lấy danh mục ; ...
```
- Mỗi bước: ai gọi ai, để làm gì. Dùng đúng tên trong [components].
- Một luồng cho đường chính. Thêm luồng riêng cho đường lỗi quan trọng (ví dụ: lỗi giữa chừng khi đặt lệnh).

## [data]
```
rebalance_run | id uuid pk, account_id uuid, period varchar(7), status varchar(16), created_at timestamptz
```
- Ghi khóa chính, khóa ngoại, unique, cột cho phép null.
- Ràng buộc nghiệp vụ quan trọng nên nằm ở DB (unique, check), và ghi lý do vào [decisions].
- Đổi bảng đang có dữ liệu: ghi rõ cách migration và có tương thích ngược không. Đây thường là rủi ro cần ghi vào [risks].

## [components]
```
C4 | OrderPlanner | So danh mục cũ/mới, sinh lệnh (hàm thuần, không I/O) | C7
```
- Mỗi thành phần một trách nhiệm, mô tả được bằng một câu.
- Phụ thuộc đi một chiều; không có vòng.
- Tách phần logic tính toán khỏi phần I/O khi có thể: dễ test, dễ chia task.
- Ghi cả thành phần có sẵn mà thiết kế dùng tới, kèm "(có sẵn)".

## [api]
Viết hợp đồng đầy đủ trước khi chia task — frontend, backend và test đều dựa vào nó.
- Mỗi trường vào ghi vị trí (`path`, `query`, `header`, `body`), kiểu, bắt buộc hay không, giá trị mặc định.
- Phản hồi thành công với cấu trúc dữ liệu; nhiều mã thành công thì ghi đủ (200 và 202 khác nhau).
- Mọi lỗi có thể xảy ra, mỗi lỗi một mã máy đọc được (`RUN_IN_PROGRESS`), khớp với tiêu chí trong [reqs].
- Xác thực, quyền, idempotency, giới hạn tần suất, phân trang.
- Không đổi hành vi của API đang có người dùng mà không có phương án tương thích; nếu bắt buộc phải đổi, ghi [decisions] và [risks].
- API công khai hoặc nhiều endpoint: viết OpenAPI trong repo và trỏ `file: api/openapi.yaml#/paths/...`.

## [decisions]
```
D2 | BigDecimal, làm tròn xuống theo lô 100 | Không sai số tiền, không vượt số dư | double; làm tròn gần nhất
```
Ghi một quyết định khi: có hơn một cách làm hợp lý, lựa chọn khó đổi về sau, hoặc người đọc sẽ thắc mắc "sao không làm kiểu X". Luôn ghi phương án đã loại — đó là thứ ngăn agent sau quay lại cách đã bị loại.

## [risks]
```
K1 | high | Lỗi giữa chừng: đã bán nhưng chưa mua | Lưu từng lệnh đã khớp, run = FAILED, cho chạy lại phần còn thiếu
```
Rà các nhóm: dữ liệu (mất, sai, migration), tiền/bảo mật, hệ thống ngoài, đồng thời/chạy trùng, hiệu năng, triển khai. Mỗi rủi ro phải có cách giảm cụ thể; cách giảm đó thường trở thành một tiêu chí hoặc một task.

## Tự kiểm trước khi sang bước tiếp
- Mọi yêu cầu `must` đều có chỗ trong thiết kế đáp ứng nó (thành phần, API hoặc luồng).
- Mọi API có đủ vào, ra, lỗi và vị trí từng trường.
- Không có thành phần nào mà chỉ đọc tên không hiểu nó làm gì.
- Rủi ro `high` đều có cách giảm cụ thể.
- `aspec lint` không còn lỗi.
