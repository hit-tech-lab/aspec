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
| 3. Test case và task | [tests] từ các `ac:`; [phases] [tasks] với `check:`; [verify] | `references/3-tests-tasks.md` |
| 4. Duyệt | `aspec lint` sạch lỗi `E` → `status: review` → tóm tắt vài dòng → chờ | — |
| 5. Thực thi | Vòng `ctx` → viết test → code → kiểm chứng → `done` | `references/4-execution.md` |

Cấp S: chỉ cần [goal] và [tasks], không chờ duyệt, đặt `status: approved` và làm luôn.
Cổng duyệt: M duyệt [reqs]; L duyệt thêm thiết kế, [api] và [tests]; XL duyệt thêm [phases].

## Luật bắt buộc
`aspec lint` báo lỗi khi vi phạm các luật này. Spec còn lỗi `E` thì chưa được đưa duyệt.
1. Mỗi yêu cầu (từ cấp M) có ít nhất một `ac: WHEN … THEN …`. Tiêu chí được đánh số theo thứ tự: `ac` thứ 2 của R3 là **R3.2**.
2. Mỗi task có ít nhất một `check:`. Check kiểm một tiêu chí thì ghi số tiêu chí ở đầu: `check: (R3.2) Chênh lệch dưới 1 lô → không đặt lệnh`.
3. Mỗi tiêu chí `must` phải được kiểm ở đâu đó: bởi một test case trong [tests] hoặc một `check:` ghi số của nó (`should` thiếu thì cảnh báo).
4. Spec có [api] hoặc [flow] thì phải có [tests]. Mỗi test case phải có một task ghi mã của nó trong `check:` (vd. `check: TC1–TC7 pass`).
5. Mỗi điểm vào có ghi dữ liệu (POST, PUT, PATCH, DELETE, CONSUME, JOB) có trong một [flow]: một bước ghi đúng điểm vào, vd. `Client>RebalanceController: POST /api/rebalance/runs`.
6. Mỗi điểm vào trong [api] được ít nhất một test case gọi (cột đầu vào ghi đúng `METHOD /path`, `CONSUME topic` hoặc `JOB tên`); mỗi `PUBLISH topic` được kiểm ở cột kết quả của một test case.
7. Mỗi rủi ro `high` được kiểm: ghi mã rủi ro (K1) vào cột tiêu chí của test case hoặc vào `check: (K1) …`.
8. Mỗi yêu cầu `must` có task thực hiện; phụ thuộc giữa task không có vòng; ID nhắc tới phải tồn tại.
9. Mục dạng bảng có hàng tiêu đề `// …`; chạy `aspec fmt <file>` sau khi thêm mục.

## Test — task nào viết test gì
- **Unit test**: task chỉ có logic (tính toán, kiểm tra, chuyển đổi), không chạm DB hay hệ thống ngoài. Mỗi `check:` là một unit test.
- **Integration test**: task chạm DB, hàng đợi, API ngoài. Mỗi `check:` là một integration test chạy với thành phần thật hoặc bản sandbox của nó.
- **Test e2e**: các test case trong [tests], gọi hệ thống từ một điểm vào như bên ngoài gọi thật. Viết sau thiết kế, từ các `ac:`, xếp theo điểm vào. Task làm điểm vào nào thì chạy test case của điểm vào đó.
Viết test trước khi code; task chỉ `done` khi mọi `check:` đã có test pass.

## Nguyên tắc
- Không viết code khi spec còn `draft` hoặc `review` (trừ cấp S).
- Không đoán: chỗ chưa rõ ghi vào [questions] và hỏi. Buộc phải giả định thì ghi `- Giả định: …` vào [context].
- Spec là nguồn sự thật: phát hiện spec sai thì sửa spec trước, code sau. Thay đổi chạm [reqs], [api], [decisions] hoặc [tests] thì hỏi người dùng.
- Tham chiếu bằng ID và đường dẫn file, không chép code vào spec. Một ý một dòng.
- Viết bằng ngôn ngữ người dùng đang dùng.

## Trạng thái spec
`draft` → `review` (bạn đặt khi tới cổng duyệt) → `approved` (người dùng đồng ý) → `doing` (CLI tự đặt khi task đầu tiên bắt đầu) → `done` (bạn đặt khi mọi task xong và đạt [verify]).

## Lệnh
`list [thư mục]` · `new <S|M|L|XL>` · `fmt <file>` · `lint <file>` · `brief <file>` · `ctx <file> [T]` · `next <file>` · `set <file> <T> <todo|doing|done|blocked>` · `done <file> <T> <ghi chú>` · `log <file> <T> <st> <ghi chú>` · `show <file> <ID>` · `stat <file>`
