# 2. Mục tiêu, phạm vi, yêu cầu

Phần này trả lời **CÁI GÌ**, không trả lời **LÀM SAO**. Không nhắc tới class, bảng hay framework ở đây (trừ ràng buộc trong [context]).

## [goal]
- `why`: vấn đề của ai, xảy ra khi nào, hậu quả gì. Một câu.
- `outcome`: kết quả quan sát được sau khi xong. Đo được hoặc kiểm tra được.

| Chưa tốt | Tốt |
|---|---|
| outcome: Cải thiện trải nghiệm rebalance | outcome: Mỗi kỳ danh mục tự về đúng tỷ trọng mục tiêu, không cần đặt lệnh tay |
| why: Cần tính năng đăng nhập | why: Người dùng không lưu được dự án vì chưa có tài khoản |

## [context]
Những gì agent khác cần biết để không làm sai: stack và phiên bản, thành phần đã có sẵn để dùng lại, quy định nghiệp vụ, giới hạn (hạ tầng, chi phí, hệ thống ngoài). Mỗi dòng một ý. Tài liệu tham khảo dùng `ref:`. Giả định chưa được xác nhận ghi `- Giả định: …`.

## [scope]
- `in:` những gì làm trong spec này.
- `out:` những gì **dễ bị hiểu là có làm** nhưng thực ra không làm. Mục này quan trọng ngang `+`: nó chặn agent làm lan sang việc khác.
Mỗi mục `out:` nếu sẽ làm sau thì ghi spec sẽ làm nó: `out: Giao diện (để ITR-REB-02)`.

## [reqs]
Mỗi yêu cầu là một **hành vi** của hệ thống, nhìn từ bên ngoài.
```
R3 | must | Tính lệnh mua/bán từ danh mục hiện tại sang danh mục mới
  ac: WHEN mã có trong danh mục cũ nhưng không có trong mới THEN bán hết
  ac: WHEN chênh lệch nhỏ hơn 1 lô THEN không đặt lệnh
  ac: THEN tổng tiền mua không vượt tiền mặt + tiền bán
```
- **Mức**: `must` — thiếu thì không giao được; `should` — quan trọng nhưng có thể dời; `could` — làm nếu còn thời gian. Phần lớn nên là `must`; nếu tất cả đều `must` thì xem lại.
- **Tiêu chí `ac:`**: mỗi yêu cầu ít nhất một. Viết dạng `WHEN <tình huống> THEN <kết quả quan sát được>`. Mỗi tiêu chí phải viết được thành một test.
- Một yêu cầu, một hành vi. Có chữ "và" nối hai hành vi khác nhau thì tách làm hai.
- Không viết cách làm: "Lưu vào bảng X", "Dùng cache" thuộc về thiết kế.

### Không bỏ sót trường hợp biên
Với mỗi yêu cầu, tự hỏi lần lượt và thêm tiêu chí cho những trường hợp có ý nghĩa:
- Dữ liệu vào rỗng, thiếu, sai định dạng, quá lớn.
- Gọi lặp lại / trùng lặp / chạy song song.
- Hệ thống ngoài lỗi, chậm, trả dữ liệu lạ.
- Lỗi giữa chừng: cái gì đã thay đổi, cái gì phải được hoàn tác.
- Người không có quyền thực hiện.
- Giới hạn: số lượng lớn nhất, giá trị biên (0, âm, tối đa), múi giờ, làm tròn.

| Tiêu chí chưa tốt | Tiêu chí tốt |
|---|---|
| ac: Xử lý lỗi đúng | ac: WHEN broker trả lỗi ở lệnh thứ 3 THEN dừng, không gửi lệnh 4, run = FAILED, giữ lệnh 1–2 đã khớp |
| > Chạy nhanh | (đưa vào [nfr]) N1 \| perf \| Một lần rebalance 50 mã xong dưới 10 giây |

## [nfr] (cấp XL, hoặc khi thật sự cần)
Yêu cầu phi chức năng phải đo được: con số, ngưỡng, cách đo. Loại thường gặp: `perf`, `sec`, `a11y`, `ops` (giám sát, cảnh báo), `data` (lưu trữ, sao lưu).

## Tự kiểm trước khi sang bước tiếp
- Mọi yêu cầu `must` đều có tiêu chí kiểm chứng được.
- Đọc [scope] thì biết rõ cái gì không làm.
- Không còn chi tiết cách làm lẫn vào [reqs].
- Câu hỏi còn mở đã nằm trong [questions].
