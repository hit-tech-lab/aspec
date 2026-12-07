# 5. Thực thi

## Đầu mỗi phiên
1. `aspec list specs` — chọn spec có nhóm `dang-lam` hoặc `san-sang`. Spec `cho-duyet` hoặc `nhap` thì chưa được làm.
2. `aspec brief <file>` — nắm mục tiêu, phạm vi, ràng buộc, quyết định. Không đọc cả file.

## Vòng cho từng task
1. `aspec ctx <file>` — nhận task kế tiếp sẵn sàng, kèm yêu cầu, API, dữ liệu, quyết định liên quan. Muốn làm task cụ thể: `aspec ctx <file> <T>`.
2. `aspec set <file> <T> doing`.
3. Làm task: chỉ trong phạm vi task đó. Viết test cho từng tiêu chí `check:`.
4. Kiểm chứng: chạy test và kiểm tra **từng** tiêu chí `check:` của task. Tất cả phải đạt.
5. Đạt hết: `aspec done <file> <T> <ghi chú ngắn: đã kiểm chứng gì>`. Lệnh này cũng in task kế tiếp.
6. Không đạt sau hai lần sửa: `aspec set <file> <T> blocked`, `aspec log <file> <T> blocked <lý do>`, rồi dừng và báo người dùng.

Mỗi lần chỉ làm một task. Không đánh dấu xong khi còn tiêu chí chưa kiểm chứng.

## Khi spec không còn đúng
- Phát hiện thiếu bước, sai file, thiếu trường hợp biên: sửa đúng dòng trong spec, chạy `aspec lint`, rồi làm tiếp.
- Cần đổi [reqs], [api] hoặc [decisions], hoặc phát sinh việc ngoài [scope]: dừng, ghi vào [questions], hỏi người dùng. Không tự mở rộng phạm vi.
- Phát sinh việc mới hợp lý trong phạm vi: thêm task mới (ID tiếp theo), có tiêu chí, có phụ thuộc đúng.

## Đóng spec
Khi mọi task `done`:
1. Kiểm tra từng tiêu chí trong [verify].
2. Đặt `status: done`, cập nhật `updated`.
3. Chuyển file vào `specs/archive/`.
4. Báo người dùng: đã làm gì, tiêu chí nào đã kiểm chứng, còn gì để sau.
