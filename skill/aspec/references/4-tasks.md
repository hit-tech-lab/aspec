# 4. Kế hoạch và chia task

Task tốt là task một agent nhận được là làm được ngay, làm xong trong một phiên, và tự biết chắc mình đã làm đúng.

## [phases] (từ cấp L)
Giai đoạn là một mốc có giá trị kiểm tra được, không phải một tầng kỹ thuật.
| Chưa tốt | Tốt |
|---|---|
| P1 Database · P2 Service · P3 Controller | P1 Tính toán đúng lệnh (chưa giao dịch thật) · P2 Giao dịch và lưu tài sản · P3 Chạy tự động theo kỳ |
Mỗi giai đoạn khi xong phải có thứ chạy được hoặc kiểm tra được.

## Quy tắc chia task
1. **Một phiên làm xong.** Thường chạm 1–5 file. Cần nhiều hơn khoảng 8 bước hoặc 4 tiêu chí thì tách.
2. **Kiểm chứng độc lập.** Task xong phải chứng minh được bằng tiêu chí của chính nó, không phải chờ task sau.
3. **Thứ tự theo phụ thuộc thật**: dữ liệu → logic → tích hợp → API → giao diện. Ghi [deps] đủ và đúng; task không phụ thuộc nhau thì để song song được.
4. **Mỗi task gắn với yêu cầu** qua cột `reqs`. Mọi yêu cầu `must` phải có ít nhất một task.
5. **Logic thuần tách khỏi I/O**: tính toán một task, gọi DB/API ngoài một task. Dễ test và dễ làm song song.
6. **Không có task mơ hồ**: "Refactor", "Hoàn thiện", "Sửa lỗi phát sinh", "Viết test" (test đi kèm từng task, không tách riêng).
7. **Rủi ro được xử lý bằng task hoặc tiêu chí**: cách giảm trong [risks] phải hiện ra ở đâu đó trong [tasks].

## Viết một task
```
T4 | P1 | Tính lệnh mua/bán từ danh mục cũ sang mới | T2, T3 | R3 | todo
  file: src/main/java/com/itracker/rebalance/OrderPlanner.java#plan
  step: Giá trị mục tiêu = tổng tài sản × tỷ trọng
  step: qty = (mục tiêu − hiện tại) / giá, chia 100 làm tròn DOWN rồi × 100 (D2)
  check: Mã bị loại khỏi danh mục → lệnh bán hết
  check: Chênh lệch dưới 1 lô → không đặt lệnh
  check: Tổng mua ≤ tiền mặt + tiền bán
```
- **title**: câu mô tả kết quả cho người đọc. Không dùng tên hàm/class làm title.
- **`check:` tiêu chí kiểm chứng** — bắt buộc, ít nhất một. Mỗi tiêu chí là một điều kiểm tra được và nên có test tương ứng. Lấy từ tiêu chí của [reqs] liên quan, cộng các trường hợp biên riêng của task. Task chỉ được coi là xong khi mọi tiêu chí đều đã được kiểm chứng.
- **`file:`** (từ cấp L): file sẽ tạo hoặc sửa, thêm `#hàm` khi biết rõ.
- **`step:`** (từ cấp L): chỉ ghi điều không tự suy ra được từ code — công thức, quy tắc nghiệp vụ, thứ tự xử lý, chỗ cần tuân theo một quyết định (`theo D2`) hoặc rủi ro (`giảm K1`). Không ghi "viết code", "viết test".
- Nhắc tới quyết định, rủi ro, API bằng ID hoặc đúng đường dẫn để `aspec ctx` gom được ngữ cảnh.

## Ví dụ chia task
Yêu cầu: "Rebalance danh mục định kỳ".

**Chưa tốt**
```
T1 | - | Làm backend rebalance | - | R1, R2, R3, R4, R5 | todo
T2 | - | Viết test | T1 | - | todo
T3 | - | Hoàn thiện và sửa lỗi | T2 | - | todo
```
Quá lớn, không kiểm chứng riêng được, test tách khỏi code, task cuối không có điểm kết thúc.

**Tốt**
```
T1 | P1 | Tạo bảng lưu lịch sử rebalance | - | R5 | todo
T2 | P1 | Lấy danh mục được chọn cho kỳ | T1 | R1 | todo
T3 | P1 | Tính tỷ trọng mục tiêu cho từng mã | - | R2 | todo
T4 | P1 | Tính lệnh mua/bán từ danh mục cũ sang mới | T2, T3 | R3 | todo
T5 | P2 | Đặt lệnh qua broker: bán trước, mua sau | T4 | R4 | todo
...
```
Mỗi task một kết quả, có tiêu chí riêng, T1 và T3 làm song song được.

## [verify]
Tiêu chí hoàn thành chung của cả spec, kiểm tra một lần trước khi đóng. Viết bằng lời, không viết câu lệnh — cách chạy là việc của agent theo môi trường của repo.
```
[verify]
- Code đúng chuẩn format/lint của repo
- Toàn bộ unit test và integration test pass
- Chạy thử một kỳ với broker sandbox: holding khớp tỷ trọng, lệch dưới 1 lô
```

## Tự kiểm trước khi chuyển sang duyệt
- Mọi yêu cầu `must` có task; mọi task có ít nhất một `check:`.
- Không có vòng phụ thuộc; task đầu tiên không phụ thuộc gì.
- Không task nào mơ hồ hoặc quá lớn.
- `aspec lint <file>` không còn lỗi.
