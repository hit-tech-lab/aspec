# 1. Yêu cầu

Phần này trả lời **CÁI GÌ**, không trả lời **LÀM SAO**.

## Tìm hiểu trước khi hỏi
1. Đọc AGENTS.md / CLAUDE.md / README để biết stack, quy ước, cách chạy test.
2. `aspec list specs`: việc này có phải phần tiếp theo của một spec cũ không? Nếu có, đọc `aspec brief` của spec đó.
3. Tìm code liên quan (module, bảng, API, test). Ghi lại đường dẫn: chúng thành [context], `file:` của task và căn cứ thiết kế.
4. Chỉ hỏi người dùng điều không tự tìm ra được từ repo.

## Chọn cấp
| Điều kiện | Điểm |
|---|---|
| Sửa hơn 3 file hoặc mất hơn nửa ngày | +1 |
| Thêm/đổi schema DB, API công khai hoặc kiến trúc | +2 |
| Ảnh hưởng nhiều module hoặc hệ thống ngoài | +1 |
| Rủi ro khó đảo ngược (dữ liệu, tiền, bảo mật) | +2 |
| Nhiều người/agent làm song song, hoặc kéo dài nhiều phiên | +2 |

0 → **S**, 1–2 → **M**, 3–5 → **L**, từ 6 → **XL**. Phân vân thì chọn cấp cao hơn.
Tạo file: `aspec new <cấp> > specs/<ID>-<tên-ngắn>.aspec`. ID = tiền tố dự án/module + số (ITR-REB-01), không trùng spec đã có.

## Câu hỏi làm rõ
Gom một lần, tối đa khoảng 5 câu, mỗi câu kèm phương án bạn đề xuất. Ưu tiên: phạm vi lần này; hành vi ở trường hợp biên; ràng buộc không thấy trong code (hạn chót, hiệu năng, quy định nghiệp vụ, quyền); lựa chọn khó đảo ngược (schema, xóa dữ liệu, đổi API đang dùng).
Không hỏi điều tự quyết được theo quy ước repo. Câu chưa trả lời → [questions] `open`; trả lời rồi → `closed`, ghi câu trả lời vào câu hỏi.

## [goal]
- `why`: ai gặp vấn đề gì, khi nào. Yêu cầu chỉ nêu giải pháp ("thêm nút X") thì tìm vấn đề đằng sau; giải pháp đó ghi vào [decisions].
- `outcome`: điều quan sát được sẽ khác khi xong. Không viết "cải thiện trải nghiệm".

## [context] và [scope]
- [context]: stack và phiên bản, thành phần có sẵn để dùng lại, quy định nghiệp vụ, giới hạn. `ref:` cho tài liệu.
- `in:` việc làm trong spec này. `out:` việc **dễ bị hiểu là có làm** nhưng không làm; làm sau thì ghi spec sẽ làm: `out: Giao diện (để ITR-REB-02)`.

## [reqs]
Mỗi yêu cầu là một hành vi nhìn từ bên ngoài. Không nhắc class, bảng, framework.
```
R3 | must | Tính lệnh mua/bán từ danh mục hiện tại sang danh mục mới
  ac: WHEN mã có trong danh mục cũ nhưng không có trong mới THEN bán hết      // R3.1
  ac: WHEN chênh lệch nhỏ hơn 1 lô THEN không đặt lệnh                         // R3.2
  ac: THEN tổng tiền mua không vượt tiền mặt + tiền bán                        // R3.3
```
- Mức: `must` thiếu thì không giao được; `should` có thể dời; `could` làm nếu còn thời gian.
- Mỗi `ac:` là một kết quả quan sát được và viết được thành một test. Thứ tự `ac:` là số của nó (R3.2), nên thêm tiêu chí mới vào cuối, không chèn giữa.
- Có chữ "và" nối hai hành vi thì tách thành hai yêu cầu.

Với mỗi yêu cầu, rà các trường hợp biên và thêm `ac:` cho trường hợp có ý nghĩa: dữ liệu rỗng/thiếu/sai/quá lớn; gọi lặp hoặc song song; hệ thống ngoài lỗi hoặc chậm; lỗi giữa chừng (cái gì đã đổi, cái gì phải hoàn tác); không có quyền; giá trị biên (0, âm, tối đa, múi giờ, làm tròn).

| Chưa tốt | Tốt |
|---|---|
| ac: Xử lý lỗi đúng | ac: WHEN broker lỗi ở lệnh thứ 3 THEN dừng, không gửi lệnh 4, run = FAILED, giữ lệnh 1–2 đã khớp |
| ac: Chạy nhanh | [nfr] N1 \| perf \| Rebalance 50 mã xong dưới 10 giây |

[nfr] (cấp XL hoặc khi cần): phải đo được — con số, ngưỡng. Loại: `perf` `sec` `a11y` `ops` `data`.

## Xong bước này khi
Mọi `must` có `ac:` kiểm tra được; đọc [scope] biết rõ cái gì không làm; câu hỏi mở nằm trong [questions].
