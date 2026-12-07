# 3. Test case và task

Có hai chỗ ghi điều cần kiểm, mỗi tiêu chí `ac:` phải nằm ít nhất ở một chỗ:
- **`check:` của task** — điều task cần kiểm để biết phần việc của nó đúng.
- **[tests]** — bộ test case nghiệm thu contract và cả spec, gọi qua điểm vào. Chạy toàn bộ trước khi đóng spec.

Kiểm ở chỗ hành vi nằm: logic tính toán (công thức, làm tròn, chia tỷ trọng) ghi ở `check:` của task làm logic đó. [tests] chỉ dành cho điều phải gọi qua điểm vào mới thấy: mã phản hồi và lỗi trong contract, quyền, gọi trùng, message phát ra, và một trường hợp chạy thông suốt để chứng minh các phần đã nối đúng.

## [tests] — test case nghiệm thu
Bắt buộc khi spec có [api] hoặc [flow]; không có thì bỏ mục này, các tiêu chí kiểm bằng `check:`. Test case **không gắn vào task**.
Viết **sau thiết kế**: cần [api] và [flow] để biết đầu vào và kết quả cụ thể. **Xếp theo điểm vào**: test case của cùng một điểm vào đứng liền nhau, theo thứ tự các dòng trong [api].
```
[tests]
// id | covers (R1.1, R2, K1…) | input (given data + entry called) | expected
TC1 | R1, R3, R5 | Account A có danh mục kỳ 2026-12; POST /api/rebalance/runs; GET /api/rebalance/runs/{id} | POST 202; GET → COMPLETED, có orders; holdings của A đã cập nhật
TC2 | R4.1, R5.1, K1 | 4 lệnh; broker lỗi ở lệnh 3; POST /api/rebalance/runs; GET /api/rebalance/runs/{id} | status FAILED; 2 trade_tx đã lưu; phát đúng 1 PUBLISH rebalance.failed có runId
TC3 | R6.1 | Kỳ 2026-11 đã COMPLETED; POST /api/rebalance/runs cùng kỳ | 200 trả runId cũ; số trade_tx không đổi
TC4 | R6 | Run kỳ 2026-12 đang RUNNING; POST /api/rebalance/runs cùng kỳ | 409 RUN_IN_PROGRESS; vẫn chỉ có 1 run của kỳ
```
- Cột 2: tiêu chí test case kiểm. `R6.1` là một tiêu chí; `R6` là mọi tiêu chí của R6; `K1` là rủi ro mà test case chứng minh đã được giảm.
- Đầu vào: dữ liệu có sẵn + lời gọi cụ thể, ghi đúng điểm vào như trong [api]: `POST /api/x {…}`, `CONSUME topic {…}`, `JOB tên chạy`. Điểm vào ghi đầu tiên là điểm vào của test case. Message phát ra ghi ở cột kết quả: `phát PUBLISH topic {…}`. Kết quả: thứ quan sát được (mã HTTP, phản hồi, dữ liệu trong DB, sự kiện). Không viết "đúng", "thành công" chung chung.
### Rút test case cho đủ — đi lần lượt với từng điểm vào trong [api]
1. **Một trường hợp chạy thông suốt**: dữ liệu hợp lệ, đi hết luồng, kiểm kết quả cuối (phản hồi, dữ liệu, message phát ra).
2. **Mỗi lỗi trong `err:`** của điểm vào: đầu vào dựng đúng tình huống ghi sau dấu —, kết quả là đúng mã HTTP và mã lỗi, và không có gì bị thay đổi dở. Lỗi đã kiểm ở `check:` của task dựng điểm vào thì không cần lặp lại ở đây.
3. **Mỗi rủi ro `high`** liên quan tới điểm vào: dựng tình huống rủi ro, kiểm cách giảm có tác dụng (vd. lỗi giữa chừng → giữ lệnh đã khớp).
4. **Gọi lặp / song song** nếu contract nói idempotent hoặc chống trùng.
5. **Sửa điểm vào đang có**: thêm test case cho hành vi thay đổi và cho hành vi cũ phải giữ nguyên.
Không viết test case chỉ để kiểm lại phép tính đã có check ở task logic.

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
- **`check:`** bắt buộc: `tình huống cụ thể → kết quả đo được` — tính ra gì, lưu DB ra sao, gọi lại trả gì. Kiểm một tiêu chí thì ghi `(R3.2)` ở đầu. Không ghi test case (`TC…`) vào check.

  | Mơ hồ (test nào cũng pass được) | Cụ thể |
  |---|---|
  | Lưu dữ liệu đúng | Tạo run kỳ 2026-12 → đọc lại từ DB có status PENDING, đúng accountId |
  | Xử lý lỗi broker | Lệnh 3 lỗi → không gửi lệnh 4, DB còn trade_tx của lệnh 1–2 |
  | Tính lệnh chính xác | Chênh lệch 80 cổ phiếu (dưới 1 lô) → không sinh lệnh |
  | API hoạt động | Kỳ đang RUNNING → 409 RUN_IN_PROGRESS, không tạo run mới |

### Rút check cho đủ — đi lần lượt qua 4 nguồn
1. **Tiêu chí `ac:`** của các yêu cầu task đáp ứng: tiêu chí nào thuộc phần việc của task là một check, ghi số `(R3.2)`.
2. **Biên của công thức và quy tắc** trong `step:`: 0, âm, rỗng, tối đa, đúng ngưỡng và sát ngưỡng, làm tròn. Vd. chênh lệch 100 cổ phiếu (đúng 1 lô) và 99 cổ phiếu.
3. **Quyết định và rủi ro** task áp dụng (`theo D2`, `giảm K1`): mỗi cái một check chứng minh đã làm đúng, ghi mã nếu là rủi ro `(K1)`.
4. **Lỗi trong contract** nếu task dựng điểm vào: mỗi dòng `err:` là một check (hoặc một test case).
Task không phải điểm vào và không có tiêu chí riêng (vd. migration) vẫn có check cho thứ nó tạo ra: `Migration chạy trên DB trống → có bảng rebalance_run với unique (account_id, period)`.
- **`file:`** và **`step:`** (từ cấp L): file sẽ sửa; bước chỉ ghi điều không tự suy ra được (công thức, quy tắc, `theo D2`, `giảm K1`).
- Nhắc API, quyết định, rủi ro bằng ID hoặc đúng đường dẫn để `aspec ctx` gom ngữ cảnh.

Quy tắc chia:
1. Một phiên làm xong: thường 1–5 file; quá ~8 bước hoặc ~4 check thì tách.
2. Tự kiểm chứng được bằng check của chính nó, không chờ task sau.
3. Thứ tự theo phụ thuộc thật: dữ liệu → logic → tích hợp → API → giao diện. Task độc lập để song song.
4. Tách logic thuần khỏi I/O: task logic có unit test, task I/O có integration test.
   Điểm vào mỏng (vd. API chỉ đọc) có thể gộp cả logic vào một task; điểm vào kích hoạt nhiều bước xử lý thì các bước là task riêng, task dựng điểm vào làm sau cùng. Title của task dựng điểm vào ghi điểm vào trong ngoặc, vd. `API tạo lần chạy rebalance (POST /api/rebalance/runs)`, để `aspec ctx` đưa contract của nó vào ngữ cảnh.
5. Không có task mơ hồ ("Refactor", "Hoàn thiện", "Viết test" chung chung). Test đơn vị và tích hợp đi kèm từng task.

## [verify]
Tiêu chí hoàn thành chung, kiểm một lần trước khi đóng. Viết bằng lời, không viết câu lệnh.
```
- Code đúng chuẩn format/lint của repo
- Toàn bộ unit test và integration test pass
- Mọi test case trong [tests] pass
```

## Xong bước này khi
`aspec lint` không còn `E`: mọi tiêu chí `must` có chỗ kiểm, mọi task có check, mọi lỗi trong contract có chỗ kiểm, [tests] có khi cần. Sau đó làm bước tự kiểm như người làm (SKILL.md, bước 4).
