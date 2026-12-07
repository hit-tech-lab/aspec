#!/usr/bin/env node
// ASPEC CLI
// node aspec.js <cmd> <file.aspec> [args]
//   brief            tóm tắt spec: mục tiêu, phạm vi, ràng buộc, quyết định, kiểm chứng
//   ctx <T>          gói ngữ cảnh cho 1 task: task + phụ thuộc + yêu cầu + API/dữ liệu/quyết định liên quan
//   done <T> <ghi chú...>  đặt task = done và ghi log trong 1 lệnh
//   lint             lỗi/cảnh báo, mỗi dòng 1 vấn đề (exit 1 nếu có lỗi)
//   next             task kế tiếp có thể làm (deps đã done)
//   show <ID>        dòng nguồn của 1 id + các dòng con
//   set <T> <st>     đổi trạng thái task: todo|doing|done|blocked
//   log <T> <st> <ghi chú...>  thêm 1 dòng vào [log]
//   stat             tiến độ 1 dòng
//   new <S|M|L|XL>   in mẫu spec theo cấp
//   fmt              thêm/chuẩn hóa hàng tiêu đề cho mọi mục dạng bảng
//   list [thư mục]   liệt kê mọi spec trong thư mục (mặc định specs/), kể cả archive/
const fs = require('fs');
const path = require('path');
const A = require(path.join(__dirname, 'aspec-core.js'));
const [cmd, file, ...args] = process.argv.slice(2);
const die = (m) => { console.error(m); process.exit(2); };
if (cmd === 'new') { process.stdout.write(A.template((file || 'S').toUpperCase())); process.exit(0); }
if (cmd === 'list') {
  const root = file || 'specs', out = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (e.name.endsWith('.aspec')) out.push(f); } };
  if (!fs.existsSync(root)) die('no dir ' + root); walk(root);
  const GV = { review: 'cho-duyet', ready: 'san-sang', doing: 'dang-lam', closing: 'cho-dong', draft: 'nhap', done: 'xong' };
  out.sort().forEach((f) => { const ar = /(^|[\\/])archive[\\/]/.test(path.relative(root, f)), d = A.parse(fs.readFileSync(f, 'utf8')), s = A.stats(d), e = A.lint(d, { archived: ar }).filter((x) => x.sev === 'err').length;
    console.log([d.meta.id || '?', d.level, GV[A.group(d, ar)], s.done + '/' + s.total, e ? 'E' + e : 'OK', d.meta.title || '', path.relative(root, f)].join(' | ')); });
  if (!out.length) console.log('(trống)'); process.exit(0);
}
if (!cmd || !file) die('usage: aspec <brief|ctx|next|done|set|log|show|stat|lint|fmt|new|list> <file.aspec|dir> [args]');
let src = fs.readFileSync(file, 'utf8');
const doc = A.parse(src);
const archived = /(^|[\\/])archive[\\/]/.test(file);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const L = (r) => [doc.lines[r.line].trim()].concat(r.sub.map((x) => '  ' + doc.lines[x.line].trim()));
const out = (a) => console.log(a.join('\n'));
const task = (id) => A.rows(doc, 'tasks').find((t) => t.id === id) || die('no task ' + id);
switch (cmd) {
  case 'fmt': {
    const out2 = A.fmt(src); if (out2 !== src) fs.writeFileSync(file, out2);
    console.log(out2 === src ? 'đã chuẩn, không đổi gì' : 'đã thêm/chuẩn hóa hàng tiêu đề'); break;
  }
  case 'brief': {
    const m = doc.meta, s = A.stats(doc), g = doc.sec.goal || { kv: {}, items: [] }, c = doc.sec.context, sc = doc.sec.scope, v = doc.sec.verify;
    const o = [`${m.id || '?'} ${m.title || ''} | L=${doc.level} status=${m.status || '-'} | ${s.done}/${s.total} done`];
    if (g.kv.why) o.push('why: ' + g.kv.why); if (g.kv.outcome) o.push('outcome: ' + g.kv.outcome);
    if (c) { c.items.forEach((i) => o.push('ctx: ' + i.text)); Object.entries(c.kv).forEach(([k, x]) => o.push('ctx ' + k + ': ' + x)); }
    if (sc) sc.items.forEach((i) => o.push((i.k === 'in' ? 'in: ' : 'out: ') + i.text));
    A.rows(doc, 'decisions').forEach((d) => o.push(`${d.id}: ${d.choice}`));
    if (v) o.push('done khi: ' + v.items.map((i) => i.text).join(' ; '));
    const open = A.rows(doc, 'questions').filter((q) => q.st !== 'closed'); if (open.length) o.push('OPEN: ' + open.map((q) => q.id + ' ' + q.q).join(' ; '));
    out(o); break;
  }
  case 'ctx': {
    const id = args[0] || (A.next(doc)[0] || {}).id; if (!id) die('no task ready');
    const c = A.context(doc, id); if (!c) die('no task ' + id);
    const o = [A.HEADERS.tasks, ...L(c.task)];
    if (c.phase) o.push(`phase: ${c.phase.id} ${c.phase.name} — ${c.phase.goal}`);
    if (c.deps.length) o.push('deps: ' + c.deps.map((d) => `${d.id} ${d.st || 'todo'}`).join(', '));
    [['reqs', c.reqs], ['api', c.apis], ['components', c.comps], ['data', c.data], ['decisions', c.decisions], ['risks', c.risks], ['tests', c.tests]].forEach(([n, g]) => { if (!g.length) return; o.push('', `[${n}]`, A.HEADERS[n]); g.forEach((r) => { let i = 0; o.push(...L(r).map((x) => (n === 'reqs' && /^\s+ac:/.test(x) ? `${x}   // ${r.id}.${++i}` : x))); }); });
    out(o); break;
  }
  case 'done': {
    const [id, ...note] = args; task(id);
    src = A.setTask(src, id, 'done');
    src = A.appendTo(src, 'log', `${today()} | ${id} | done | ${note.join(' ') || '-'}`);
    fs.writeFileSync(file, A.fmt(src)); const n = A.next(A.parse(src))[0];
    console.log(`${id} -> done, logged` + (n ? ` | next: ${n.id} ${n.title}` : ' | no task ready')); break;
  }
  case 'lint': {
    const out = A.lint(doc, { archived });
    out.forEach((x) => console.log(`${x.sev === 'err' ? 'E' : 'W'} L${x.line == null ? '-' : x.line + 1} ${x.msg}`));
    if (!out.length) console.log('OK');
    process.exit(out.some((x) => x.sev === 'err') ? 1 : 0);
  }
  case 'next': {
    const n = A.next(doc);
    if (!n.length) { const s = A.stats(doc); console.log(s.done === s.total ? 'ALL DONE' : 'NONE READY (blocked/deps)'); break; }
    n.slice(0, +(args[0] || 1)).forEach((t) => { console.log(`${t.id} [${t.st || 'todo'}] ${t.title} | reqs:${t.reqs || '-'}`); t.sub.forEach((x) => console.log(`  ${x.k} ${x.text}`)); });
    break;
  }
  case 'show': {
    const id = args[0] || die('show <ID>');
    for (const s of Object.values(doc.sec)) for (const r of s.rows) if (r.id === id) {
      console.log(doc.lines[r.line].trim()); r.sub.forEach((x) => console.log('  ' + doc.lines[x.line].trim()));
      process.exit(0);
    }
    die('not found ' + id);
  }
  case 'set': {
    const [id, st] = args; if (!A.TASK_ST.includes(st)) die('st: ' + A.TASK_ST.join('|'));
    task(id); const before = doc.meta.status;
    src = A.setTask(src, id, st);
    fs.writeFileSync(file, A.fmt(src)); console.log(`${id} -> ${st}` + (A.parse(src).meta.status !== before ? ' (spec status -> doing)' : '')); break;
  }
  case 'log': {
    const [id, st, ...note] = args;
    src = A.appendTo(src, 'log', `${today()} | ${id || '-'} | ${st || '-'} | ${note.join(' ') || '-'}`);
    fs.writeFileSync(file, A.fmt(src)); console.log('logged'); break;
  }
  case 'stat': {
    const s = A.stats(doc), e = A.lint(doc, { archived }).filter((x) => x.sev === 'err').length;
    console.log(`${doc.meta.id || '?'} L=${doc.level} ${s.done}/${s.total} done, doing ${s.doing}, blocked ${s.blocked}, lint-errors ${e}`);
    break;
  }
  default: die('unknown cmd ' + cmd);
}
