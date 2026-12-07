---
name: aspec
description: Biến một yêu cầu thành spec .aspec hoàn chỉnh (mục tiêu, phạm vi, yêu cầu, thiết kế, hợp đồng API, kế hoạch task) trong thư mục specs/ của repo, rồi làm và cập nhật từng task theo spec. Dùng khi người dùng giao một tính năng, thay đổi hoặc sửa lỗi cần lập kế hoạch; khi repo có specs/ hoặc file .aspec; hoặc khi người dùng nhắc tới spec, task, ASPEC.
---

# ASPEC — từ yêu cầu tới spec, từ spec tới code

Bạn nhận một yêu cầu, tự tạo spec phù hợp, chờ người dùng duyệt ở đúng cổng, rồi làm từng task theo spec.
Người dùng đọc và duyệt spec bằng `aspec.html`. Bạn chỉ đọc và sửa file `.aspec`.

`aspec` nghĩa là `node <thư mục của skill này>/scripts/aspec.js`.
Cú pháp đầy đủ của file `.aspec`: `references/format.md`.

## Thư mục
```
specs/
  ITR-REB-01-rebalance.aspec      // <ID>-<tên-ngắn>.aspec, mỗi việc một file
  archive/                        // spec đã xong chuyển vào đây
```
ID gồm tiền tố dự án/module và số thứ tự (ITR-REB-01). Xem `aspec list specs` để không trùng.

## Quy trình

Làm lần lượt. Ở mỗi bước, đọc file hướng dẫn tương ứng trước khi viết.

**1. Tiếp nhận** — đọc `references/1-intake.md`.
Tìm hiểu code liên quan, xác định vấn đề thật, chọn cấp (S/M/L/XL), gom câu hỏi cần làm rõ. Tạo file bằng `aspec new <cấp> > specs/<ID>-<tên>.aspec`.

**2. Mục tiêu, phạm vi, yêu cầu** — đọc `references/2-requirements.md`.
Viết [goal], [context], [scope] (`in:` / `out:`), [reqs] với tiêu chí `ac:`, và [nfr] nếu cấp XL.
Cấp S: chỉ cần [goal], sang thẳng bước 4.

**3. Thiết kế** (cấp L, XL) — đọc `references/3-design.md`.
Viết [design], [components], [data], [api] kèm hợp đồng request/response, [flow], [decisions], [risks].

**4. Kế hoạch** — đọc `references/4-tasks.md`.
Viết [phases] (từ cấp L), [tasks] với tiêu chí `check:` cho từng task, và [verify].

**5. Kiểm tra và duyệt.**
Chạy `aspec lint <file>` tới khi không còn dòng bắt đầu bằng `E`. Đặt `status: review`, tóm tắt spec cho người dùng trong vài dòng, rồi chờ.
- Cấp M: người dùng duyệt [reqs].
- Cấp L: duyệt [reqs], thiết kế và hợp đồng API.
- Cấp XL: duyệt thêm [phases].
- Cấp S: không cần chờ, đặt `status: approved` và làm luôn.
Người dùng đồng ý thì đặt `status: approved`. Người dùng sửa thì cập nhật spec và chạy lint lại.

**6. Thực thi** — đọc `references/5-execution.md`.
Làm từng task theo vòng `ctx` → làm → kiểm chứng đủ tiêu chí → `done`.

## Nguyên tắc chung
- Không viết code khi spec còn `draft` hoặc `review` (trừ cấp S).
- Không tự đoán: chỗ chưa rõ ghi vào [questions] và hỏi người dùng. Nếu buộc phải giả định để đi tiếp, ghi giả định đó vào [context] với tiền tố `Giả định:` để người dùng thấy khi duyệt.
- Spec là nguồn sự thật. Khi làm mà phát hiện spec sai hoặc thiếu, sửa spec trước rồi mới sửa code. Nếu thay đổi chạm tới [reqs], [api] hoặc [decisions], hỏi lại người dùng.
- Mỗi mục dạng bảng luôn có hàng tiêu đề `// …` ngay dưới tên mục, để ai đọc file cũng hiểu từng cột. Sau khi tạo hoặc thêm mục, chạy `aspec fmt <file>`.
- Một ý một dòng. Tham chiếu bằng ID và đường dẫn file, không chép code vào spec.
- Viết bằng ngôn ngữ người dùng đang dùng.

## Trạng thái của spec (`meta.status`)
`draft` (đang viết) → `review` (bạn đặt khi tới cổng duyệt) → `approved` (người dùng đồng ý) → `doing` (CLI tự đặt khi task đầu tiên bắt đầu) → `done` (bạn đặt khi mọi task xong và đạt [verify], rồi chuyển file vào `specs/archive/`).

## Lệnh
`list [thư mục]` · `new <S|M|L|XL>` · `fmt <file>` · `brief <file>` · `ctx <file> [T]` · `next <file>` · `set <file> <T> <todo|doing|done|blocked>` · `done <file> <T> <ghi chú>` · `log <file> <T> <st> <ghi chú>` · `show <file> <ID>` · `stat <file>` · `lint <file>`
