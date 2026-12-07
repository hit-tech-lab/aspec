# ASPEC — Spec cho team và AI

ASPEC biến một yêu cầu thành spec có cấu trúc (mục tiêu, phạm vi, yêu cầu, thiết kế, điểm vào — API, message, job —, test case, kế hoạch task), để agent làm theo từng task và người duyệt theo dõi được tiến độ. `aspec lint` bắt buộc mỗi tiêu chí chấp nhận, mỗi điểm vào và mỗi rủi ro cao đều có test.

- **Agent** đọc và sửa file `.aspec` qua skill `aspec` và CLI.
- **Người** đọc, duyệt và theo dõi spec bằng `aspec.html`.

## Cấu trúc

```
aspec.html             trang xem/sửa spec (được build ra, mở thẳng bằng trình duyệt)
skill/aspec/           skill cho agent
  SKILL.md             quy trình từ yêu cầu tới spec, các cổng duyệt
  references/          hướng dẫn từng bước: yêu cầu, thiết kế, test case và task, thực thi, cú pháp
  scripts/aspec.js     CLI: list · brief · ctx · set · done · log · lint · new
  scripts/aspec-core.js bộ đọc và kiểm tra spec, dùng chung cho CLI và trang
specs/                 spec ví dụ (iTracker) — mỗi việc một file, xong thì chuyển vào specs/archive/
vendor/elk.bundled.js  thư viện xếp đồ thị ELK, để trang chạy được khi không có mạng
viewer/src.html        mã nguồn của trang
build.py               build aspec.html từ viewer/, skill/ và specs/
```

## Dùng với agent

Claude Code: chép `skill/aspec/` vào `.claude/skills/aspec/` của repo dự án.
Agent không hỗ trợ skill: dán nội dung `skill/aspec/SKILL.md` vào `AGENTS.md` và giữ `skill/aspec/` trong repo.

Sau đó giao yêu cầu như bình thường. Agent tự tạo spec trong `specs/`, dừng ở cổng duyệt theo cấp của việc, rồi làm từng task.

```
node skill/aspec/scripts/aspec.js list specs
node skill/aspec/scripts/aspec.js ctx specs/ITR-REB-01-rebalance.aspec
```

## Xem spec

Mở `aspec.html` bằng Chrome hoặc Edge, bấm **Thư mục specs** và chọn thư mục `specs/` của dự án. Trang tự cập nhật khi file thay đổi và lưu lại khi sửa trong ô **Nguồn**. Trình duyệt khác mở được ở chế độ chỉ đọc.

## Build

Sau khi sửa `viewer/src.html`, `skill/` hoặc `specs/`:

```
python3 build.py
```
