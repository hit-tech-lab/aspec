# 1. Tiếp nhận yêu cầu

Mục tiêu của bước này: hiểu đúng vấn đề trước khi viết bất cứ thứ gì.

## Tìm hiểu trước khi hỏi
1. Đọc AGENTS.md / CLAUDE.md / README của repo để biết stack, quy ước, cách chạy test.
2. Chạy `aspec list specs` để xem các spec đang có. Nếu yêu cầu liên quan tới spec cũ, đọc `aspec brief` của spec đó; có thể việc này là phần tiếp theo hoặc là sửa một spec đang làm.
3. Tìm code liên quan: các module, bảng dữ liệu, API, test hiện có chạm tới yêu cầu. Ghi lại đường dẫn — chúng sẽ thành [context], `file:` trong task, và căn cứ cho thiết kế.
4. Chỉ hỏi người dùng những gì không tự tìm ra được từ repo.

## Xác định vấn đề thật
Viết được hai câu này thì mới đi tiếp:
- **Ai** gặp vấn đề gì, **khi nào** — đây là `why`.
- Sau khi làm xong, **điều gì quan sát được** sẽ khác — đây là `outcome`.
Nếu yêu cầu chỉ nêu giải pháp ("thêm nút X", "dùng Redis"), hỏi hoặc suy ra vấn đề đằng sau nó. Giải pháp người dùng đề xuất vẫn được tôn trọng, nhưng ghi nó vào [decisions] chứ không để nó thay cho mục tiêu.

## Chọn cấp
Cộng điểm:
| Điều kiện | Điểm |
|---|---|
| Sửa hơn 3 file hoặc mất hơn nửa ngày | +1 |
| Thêm/đổi schema DB, API công khai hoặc kiến trúc | +2 |
| Ảnh hưởng nhiều module hoặc hệ thống bên ngoài | +1 |
| Rủi ro khó đảo ngược (dữ liệu, tiền, bảo mật) | +2 |
| Nhiều người/agent làm song song, hoặc kéo dài nhiều phiên | +2 |

0 → **S**, 1–2 → **M**, 3–5 → **L**, từ 6 → **XL**. Không chắc giữa hai cấp thì chọn cấp cao hơn.

## Câu hỏi làm rõ
Gom tất cả vào một lần hỏi, tối đa khoảng 5 câu, mỗi câu kèm phương án bạn đề xuất để người dùng chỉ cần trả lời "đồng ý" hoặc chọn. Ưu tiên hỏi:
- Phạm vi: phần nào làm trong lần này, phần nào để sau.
- Hành vi ở trường hợp biên mà repo không cho câu trả lời (dữ liệu rỗng, trùng, lỗi giữa chừng).
- Ràng buộc không thấy trong code: hạn chót, hiệu năng, quy định nghiệp vụ, ai được dùng.
- Lựa chọn khó đảo ngược: đổi schema, xóa dữ liệu, thay đổi API đang có người dùng.

Không hỏi những gì tự quyết được theo quy ước của repo (đặt tên, cấu trúc thư mục, thư viện đã dùng).
Câu hỏi chưa có trả lời → [questions] với `open`. Có trả lời → đổi thành `closed` và ghi câu trả lời ngay trong câu hỏi.

## Tạo file
```
aspec new <cấp> > specs/<ID>-<tên-ngắn>.aspec
```
Điền [meta]: `id`, `title` (câu mô tả ngắn, không phải tên kỹ thuật), `level`, `status: draft`, `owner`, `updated`.
