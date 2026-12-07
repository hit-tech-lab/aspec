# 4. Thực thi

## Đầu mỗi phiên
1. `aspec list specs` — chọn spec ở nhóm đang làm hoặc sẵn sàng. Spec chờ duyệt hoặc nháp thì chưa được làm.
2. `aspec brief <file>` — nắm mục tiêu, phạm vi, quyết định. Không đọc cả file.

## Vòng cho từng task
1. `aspec ctx <file> [T]` — task kế tiếp kèm yêu cầu, API, dữ liệu, quyết định, rủi ro và test case liên quan.
2. `aspec set <file> <T> doing`.
3. **Viết test trước** cho từng `check:` — unit test nếu task chỉ có logic, integration test nếu task chạm DB/hệ thống ngoài. Check là test case (`TC…`): mỗi test case một test e2e, gọi đúng điểm vào với đúng đầu vào, so với kết quả đã ghi.
4. Viết code tới khi các test đó pass. Chỉ làm trong phạm vi task.
5. Kiểm chứng **từng** `check:`. Thiếu một cái là chưa xong.
6. `aspec done <file> <T> <đã kiểm chứng gì>` — lệnh này in luôn task kế tiếp.
7. Không đạt sau hai lần sửa: `aspec set <file> <T> blocked`, `aspec log <file> <T> blocked <lý do>`, dừng và báo người dùng.

Mỗi lần một task.

## Khi spec không còn đúng
- Thiếu bước, sai file, thiếu trường hợp biên trong phạm vi: sửa đúng dòng trong spec (thêm `check:` hoặc test case nếu cần), chạy `aspec lint`, làm tiếp.
- Test case e2e sai vì thiết kế đổi, hoặc cần đổi [reqs], [api], [decisions], hoặc phát sinh việc ngoài [scope]: dừng, ghi [questions], hỏi người dùng.
- Việc mới hợp lý trong phạm vi: thêm task (ID kế tiếp) có check và phụ thuộc đúng.

## Đóng spec
Mọi task `done` → kiểm từng mục [verify] → `status: done`, cập nhật `updated` → chuyển file vào `specs/archive/` → báo người dùng đã làm gì, kiểm chứng gì, còn gì để sau.
