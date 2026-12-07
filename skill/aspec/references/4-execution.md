# 4. Thực thi

## Đầu mỗi phiên
1. `aspec list specs` — chọn spec ở nhóm đang làm hoặc sẵn sàng. Spec chờ duyệt hoặc nháp thì chưa được làm.
2. `aspec brief <file>` — nắm mục tiêu, phạm vi, quyết định. Không đọc cả file.

## Vòng cho từng task
1. `aspec ctx <file> [T]` — task kế tiếp kèm yêu cầu, API, dữ liệu, quyết định, rủi ro và test case liên quan.
2. `aspec set <file> <T> doing`.
3. **Viết test trước** cho từng `check:` — unit test nếu điều cần kiểm chỉ là logic, integration test nếu chạm DB/hệ thống ngoài. `ctx` có in contract của điểm vào mà task dựng: làm đúng request, response, lỗi trong đó.
4. Viết code tới khi các test đó pass. Chỉ làm trong phạm vi task.
5. Kiểm chứng **từng** `check:`. Thiếu một cái là chưa xong.
6. `aspec done <file> <T> <đã kiểm chứng gì>` — lệnh này in luôn task kế tiếp.
7. Không đạt sau hai lần sửa: `aspec set <file> <T> blocked`, `aspec log <file> <T> blocked <lý do>`, dừng và báo người dùng.

Mỗi lần một task.

## Viết test cho check — không được làm cho pass bằng mọi giá
- **Không giả (mock) thứ mà check nói tới.** Check về DB thì test với DB thật (vd. Testcontainers); check về message thì kiểm message thật sự được phát. Chỉ giả hệ thống bên ngoài không điều khiển được (broker, dịch vụ của bên thứ ba).
- **Kiểm đúng giá trị ghi trong check**, không chỉ "không lỗi" hay "khác null".
- **Không sửa check hay nới điều kiện kiểm để test pass.** Test fail mà spec đúng thì sửa code; spec sai thì sửa spec và báo người dùng.
- Ghi chú khi `done` nêu test nào kiểm check nào (vd. `OrderPlannerTest#skipsBelowLot → R3.2`).

## Khi spec không còn đúng
- Thiếu bước, sai file, thiếu trường hợp biên trong phạm vi: sửa đúng dòng trong spec (thêm `check:` hoặc test case nếu cần), chạy `aspec lint`, làm tiếp.
- Test case trong [tests] sai vì thiết kế đổi, hoặc cần đổi [reqs], [api], [decisions], hoặc phát sinh việc ngoài [scope]: dừng, ghi [questions], hỏi người dùng.
- Việc mới hợp lý trong phạm vi: thêm task (ID kế tiếp) có check và phụ thuộc đúng.

## Đóng spec
Mọi task `done` → **viết và chạy toàn bộ test case trong [tests]** (mỗi test case một test gọi qua điểm vào, đúng đầu vào và kết quả đã ghi; có thể viết dần khi điểm vào đã xong) → tất cả pass → kiểm từng mục [verify] → `status: done`, cập nhật `updated` → chuyển file vào `specs/archive/` → báo người dùng đã làm gì, kiểm chứng gì, còn gì để sau.
