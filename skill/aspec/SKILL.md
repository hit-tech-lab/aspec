---
name: aspec
description: Biến một yêu cầu thành spec .aspec (yêu cầu, thiết kế, hợp đồng API, test case, kế hoạch task) trong thư mục specs/ của repo, rồi làm từng task theo spec. Dùng khi người dùng giao một tính năng, thay đổi hoặc sửa lỗi cần lập kế hoạch; khi repo có specs/ hoặc file .aspec; hoặc khi người dùng nhắc tới spec, task, ASPEC.
---

# ASPEC — từ yêu cầu tới spec, từ spec tới code

Bạn nhận yêu cầu, viết spec, chờ người dùng duyệt, rồi làm từng task theo spec.
Người dùng đọc spec bằng `aspec.html`; bạn chỉ đọc và sửa file `.aspec`.
`aspec` = `node <thư mục skill này>/scripts/aspec.js`. Cú pháp: `references/format.md`.
Spec đặt ở `specs/<ID>-<tên-ngắn>.aspec` (vd. `specs/ITR-REB-01-rebalance.aspec`); spec xong chuyển vào `specs/archive/`.

## Quy trình
Đi lần lượt. **Trước mỗi bước, đọc file hướng dẫn của bước đó.**

| Bước | Viết gì | Đọc |
|---|---|---|
| 1. Yêu cầu | Tìm hiểu repo, chọn cấp S/M/L/XL, hỏi chỗ chưa rõ, `aspec new <cấp>`; viết [goal] [context] [scope] [reqs] với `ac:` | `references/1-requirements.md` |
| 2. Thiết kế (L, XL) | [design] [flow] [data] [components] [api] [decisions] [risks] | `references/2-design.md` |
| 3. Test case và task | [tests] nghiệm thu contract và spec; [phases] [tasks] với `check:`; [verify] | `references/3-tests-tasks.md` |
| 4. Tự kiểm như người làm | Với từng task chạy `aspec ctx <file> <T>`, đọc như thể bạn là agent nhận task chỉ với chừng đó (xem dưới) | — |
| 5. Duyệt | `aspec lint` sạch lỗi `E` → `status: review` → tóm tắt vài dòng → chờ | — |

Cấp S: chỉ cần [goal] và [tasks], không chờ duyệt, đặt `status: approved`.

### Bước 4 — tự kiểm như người làm
Lint chỉ kiểm hình thức. Bước này kiểm spec có đủ để làm mà không phải đoán. Với từng task, chỉ dựa vào output của `ctx`, trả lời:
- Biết chính xác file nào, bảng/cột nào, trường nào của contract, mã lỗi nào, công thức nào chưa? Thiếu thì bổ sung vào spec (ghi tên bảng, ID quyết định, điểm vào vào task để `ctx` gom được).
- Các `check:` đã đủ chứng minh task đúng chưa? Đã đi qua đủ 4 nguồn: tiêu chí `ac:`, biên của công thức và quy tắc, quyết định và rủi ro task áp dụng, lỗi trong contract (`references/3-tests-tasks.md`)?
- Có check nào mơ hồ ("đúng", "thành công", "xử lý lỗi") không? Viết lại thành `tình huống → kết quả đo được`.
Còn phải đoán điều gì thì sửa spec rồi kiểm lại task đó.
Cổng duyệt: M duyệt [reqs]; L duyệt thêm thiết kế, [api] và [tests]; XL duyệt thêm [phases].

## Luật bắt buộc
`aspec lint` báo lỗi khi vi phạm các luật này. Spec còn lỗi `E` thì chưa được đưa duyệt.
1. Mỗi yêu cầu (từ cấp M) có ít nhất một `ac: WHEN … THEN …`. Tiêu chí được đánh số theo thứ tự: `ac` thứ 2 của R3 là **R3.2**.
2. Mỗi task có ít nhất một `check:`. Check kiểm một tiêu chí thì ghi số tiêu chí ở đầu: `check: (R3.2) Chênh lệch dưới 1 lô → không đặt lệnh`.
3. Mỗi tiêu chí `must` phải được kiểm ở đâu đó: bởi một test case trong [tests] hoặc một `check:` ghi số của nó (`should` thiếu thì cảnh báo).
4. Spec có [api] hoặc [flow] thì phải có [tests].
5. Mỗi điểm vào có ghi dữ liệu (POST, PUT, PATCH, DELETE, CONSUME, JOB) có trong một [flow]: một bước ghi đúng điểm vào, vd. `Client>RebalanceController: POST /api/rebalance/runs`.
6. Mỗi điểm vào trong [api] được ít nhất một test case gọi (cột đầu vào ghi đúng `METHOD /path`, `CONSUME topic` hoặc `JOB tên`); mỗi `PUBLISH topic` được kiểm ở cột kết quả của một test case.
7. Mỗi lỗi `err:` của API được kiểm: mã lỗi (hoặc mã HTTP nếu không có mã lỗi) xuất hiện trong một test case hoặc một `check:`.
8. Mỗi rủi ro `high` được kiểm: ghi mã rủi ro (K1) vào cột tiêu chí của test case hoặc vào `check: (K1) …`.
9. Mỗi yêu cầu `must` có task thực hiện; phụ thuộc giữa task không có vòng; ID nhắc tới phải tồn tại.
10. Mục dạng bảng có hàng tiêu đề `// …`; chạy `aspec fmt <file>` sau khi thêm mục.

## Check và test case
- **`check:` của task**: điều task phải kiểm để biết phần việc của nó đúng — `tình huống cụ thể → kết quả đo được`.
- **[tests]**: bộ test case nghiệm thu contract và cả spec, gọi qua điểm vào. Không gắn vào task; phải pass hết trước khi đóng spec.
- Logic tính toán kiểm ở `check:` của task làm logic đó; không viết test case chỉ để kiểm lại phép tính.
Cách rút check và test case cho đủ: `references/3-tests-tasks.md`.

## Nguyên tắc
- Skill này lo spec: đủ ngữ cảnh, rõ ràng, đúng cấu trúc. Cách viết code và test theo quy ước của repo, không nằm trong spec.
- Không đoán: chỗ chưa rõ ghi vào [questions] và hỏi. Buộc phải giả định thì ghi `- Giả định: …` vào [context].
- Tham chiếu bằng ID và đường dẫn file, không chép code vào spec. Một ý một dòng.
- Viết bằng ngôn ngữ người dùng đang dùng.

## Giữ spec đúng trong lúc làm
- Không bắt đầu task khi spec còn `draft` hoặc `review` (trừ cấp S).
- Lấy ngữ cảnh một task bằng `aspec ctx <file> <T>`, không đọc cả file. Bắt đầu: `aspec set <file> <T> doing`; xong mọi check: `aspec done <file> <T> <ghi chú>`; bị chặn: `aspec set … blocked` và `aspec log … <lý do>`.
- Spec là nguồn sự thật: phát hiện spec sai hoặc thiếu thì sửa spec trước. Thay đổi chạm [reqs], [api], [decisions] hoặc [tests] thì hỏi người dùng.
- Đóng spec: mọi task `done`, mọi test case trong [tests] pass, đạt [verify] → `status: done` → chuyển file vào `specs/archive/`.

Trạng thái spec: `draft` → `review` (tới cổng duyệt) → `approved` (người dùng đồng ý) → `doing` (CLI tự đặt khi task đầu tiên bắt đầu) → `done`.

## Lệnh
`list [thư mục]` · `new <S|M|L|XL>` · `fmt <file>` · `lint <file>` · `brief <file>` · `ctx <file> [T]` · `next <file>` · `set <file> <T> <todo|doing|done|blocked>` · `done <file> <T> <ghi chú>` · `log <file> <T> <st> <ghi chú>` · `show <file> <ID>` · `stat <file>`
