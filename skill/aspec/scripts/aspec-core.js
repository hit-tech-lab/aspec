/* ASPEC core: parser + lint + helpers. Works in browser (window.ASpec) and Node (require). */
(function (root) {
  'use strict';
  var COLS = {
    reqs: ['id', 'pri', 'text'],
    nfr: ['id', 'kind', 'text'],
    components: ['id', 'name', 'role', 'deps'],
    data: ['entity', 'fields'],
    api: ['sig', 'io', 'reqs'],
    decisions: ['id', 'choice', 'why', 'alt'],
    risks: ['id', 'lvl', 'risk', 'fix'],
    questions: ['id', 'st', 'q', 'who'],
    phases: ['id', 'name', 'goal'],
    tasks: ['id', 'phase', 'title', 'deps', 'reqs', 'st'],
    log: ['date', 'task', 'st', 'note'],
    tests: ['id', 'covers', 'input', 'expect'],
    glossary: ['term', 'def']
  };
  // Sub-line keywords (indented under a table row) and the internal kind they map to.
  var KW = { ac: '>', check: '>', res: '>', step: '-', note: '-', file: '@', req: '<', err: '!' };
  var KW_OUT = {
    tasks: { '>': 'check', '-': 'step', '@': 'file', '<': 'req', '!': 'err' },
    api: { '<': 'req', '>': 'res', '!': 'err', '-': 'note', '@': 'file' },
    reqs: { '>': 'ac', '-': 'note', '@': 'file', '<': 'req', '!': 'err' }
  };
  function kwFor(sec, k) { return (KW_OUT[sec] || KW_OUT.reqs)[k] || 'note'; }
  // Header row written under every table section so a file explains itself.
  var HEADERS = {
    reqs: '// id | priority (must/should/could) | requirement — sub-lines: ac: WHEN … THEN …',
    nfr: '// id | kind (perf/sec/a11y/ops/data) | measurable requirement',
    components: '// id | name | role | calls (ids of components it depends on)',
    data: '// table | column type flags (pk/fk/uniq/null), …',
    api: '// entry: METHOD /path · CONSUME topic · PUBLISH topic · JOB name | description | reqs — sub-lines: req: location name: type · res: result · err: <http status> <error code> — when it happens (one per line) · note: · file: OpenAPI/AsyncAPI',
    flow: '// flow name: A>B: message ; B>C: …',
    decisions: '// id | choice | why | rejected alternatives',
    risks: '// id | level (high/med/low) | risk | mitigation',
    questions: '// id | open/closed | question | who answers',
    phases: '// id | name | goal',
    tasks: '// id | phase | title | depends on | reqs | status (todo/doing/done/blocked) — sub-lines: check: · step: · file: path#method',
    tests: '// acceptance test cases — run all before closing the spec · id | covers (R1.1, R2, K1…) | input (given data + entry called) | expected',
    log: '// date | task | status | note',
    glossary: '// term | meaning'
  };
  var KV = ['meta', 'goal', 'context', 'design', 'flow', 'verify', 'scope'];
  var LEVELS = ['S', 'M', 'L', 'XL'];
  // Sections each level must have (cumulative). "design*" = at least one of components|data|api.
  var REQUIRED = {
    S: ['meta', 'goal', 'tasks'],
    M: ['context', 'scope', 'reqs'],
    L: ['design*', 'decisions', 'risks', 'phases', 'verify'],
    XL: ['nfr', 'flow', 'questions', 'log']
  };
  var TASK_ST = ['todo', 'doing', 'done', 'blocked'];
  var DOC_ST = ['draft', 'review', 'approved', 'doing', 'done'];

  function required(level) {
    var out = [], i = LEVELS.indexOf(level);
    if (i < 0) i = 0;
    for (var k = 0; k <= i; k++) out = out.concat(REQUIRED[LEVELS[k]]);
    return out;
  }
  function list(v) {
    if (!v) return [];
    return String(v).split(/[,\s]+/).map(function (s) { return s.trim(); })
      .filter(function (s) { return s && s !== '-' && s !== '—'; });
  }

  function parse(src) {
    var lines = String(src || '').split(/\r?\n/);
    var doc = { sec: {}, order: [], lines: lines };
    var cur = null, last = null;
    function sec(name, line) {
      if (!doc.sec[name]) { doc.sec[name] = { name: name, line: line, kv: {}, items: [], rows: [] }; doc.order.push(name); }
      return doc.sec[name];
    }
    lines.forEach(function (raw, i) {
      var rt = raw.trim();
      if (cur && !cur.seen && rt && !/^\[[a-zA-Z]+\]\s*$/.test(rt)) { cur.seen = true; if (rt.indexOf('//') === 0) cur.header = rt; }
      var line = raw.replace(/(^|\s)\/\/.*$/, '');
      if (!line.trim()) return;
      var h = line.match(/^\s*\[([a-zA-Z]+)\]\s*$/);
      if (h) { cur = sec(h[1].toLowerCase(), i); last = null; return; }
      if (!cur) cur = sec('meta', i);
      var t = line.trim();
      if (/^\s/.test(line) && last) {
        var km = t.match(/^(ac|check|res|step|note|file|req|err)\s*:\s*(.*)$/i);
        if (km) { last.sub.push({ k: KW[km[1].toLowerCase()], kw: km[1].toLowerCase(), text: km[2], line: i }); return; }
        if (/^[>\-*@<!]/.test(t)) { last.sub.push({ k: t[0] === '*' ? '-' : t[0], text: t.replace(/^[>\-*@<!]\s*/, ''), line: i, legacy: true, sec: cur.name }); doc.legacy = true; return; }
      }
      if (cur.name === 'scope') {
        var sm = t.match(/^(in|out)\s*:\s*(.*)$/i);
        if (sm) { cur.items.push({ k: sm[1].toLowerCase(), text: sm[2], line: i }); return; }
        if (/^[+\-]\s/.test(t)) { cur.items.push({ k: t[0] === '+' ? 'in' : 'out', text: t.slice(2).trim(), line: i, legacy: true }); doc.legacy = true; return; }
      }
      if (/^[-*]\s/.test(t)) { cur.items.push({ k: 'li', text: t.slice(2).trim(), line: i }); last = null; return; }
      var cols = COLS[cur.name];
      if (cols) {
        var cells = t.split('|').map(function (c) { return c.trim(); });
        var row = { line: i, cells: cells, sub: [] };
        cols.forEach(function (c, j) { row[c] = cells[j] === undefined ? '' : cells[j]; });
        if (cells.length > cols.length) row.extra = cells.slice(cols.length).join(' | ');
        // Old format had a verify column before st.
        if (cur.name === 'tasks' && cells.length >= 7) { row.verify = cells[5]; row.st = cells[6]; row.legacy = true; row.extra = cells.length > 7 ? cells.slice(7).join(' | ') : undefined; }
        cur.rows.push(row); last = row; return;
      }
      var kv = t.match(/^([a-zA-Z_][\w-]*)\s*:\s*(.*)$/);
      if (kv) {
        var key = kv[1].toLowerCase();
        if (cur.name === 'flow') { cur.rows.push({ line: i, name: kv[1], steps: parseFlow(kv[2]), sub: [] }); last = null; return; }
        cur.kv[key] = kv[2]; cur.kvLine = cur.kvLine || {}; cur.kvLine[key] = i; return;
      }
      cur.items.push({ k: 'p', text: t, line: i });
    });
    doc.meta = (doc.sec.meta && doc.sec.meta.kv) || {};
    doc.level = (doc.meta.level || 'S').toUpperCase();
    return doc;
  }
  function parseFlow(s) {
    return s.split(';').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) {
      var m = x.match(/^([^>:]+?)\s*>\s*([^:]+?)\s*:\s*(.*)$/);
      return m ? { a: m[1], b: m[2], msg: m[3] } : { a: '', b: '', msg: x };
    });
  }
  function rows(doc, name) { return (doc.sec[name] && doc.sec[name].rows) || []; }
  function has(doc, name) {
    var s = doc.sec[name];
    return !!s && (s.rows.length || s.items.length || Object.keys(s.kv).length);
  }

  function lint(doc, opts) {
    opts = opts || {};
    var out = [];
    function add(sev, msg, line) { out.push({ sev: sev, msg: msg, line: line == null ? null : line }); }
    var m = doc.meta;
    if (!m.id) add('err', 'meta: thiếu id', 0);
    if (!m.title) add('err', 'meta: thiếu title', 0);
    if (LEVELS.indexOf((m.level || '').toUpperCase()) < 0) add('err', 'meta.level phải là S|M|L|XL', 0);
    if (m.status && DOC_ST.indexOf(m.status) < 0) add('warn', 'meta.status không hợp lệ: ' + m.status, doc.sec.meta && doc.sec.meta.kvLine && doc.sec.meta.kvLine.status);
    required(doc.level).forEach(function (r) {
      if (r === 'design*') { if (!has(doc, 'components') && !has(doc, 'data') && !has(doc, 'api')) add('err', 'Cấp ' + doc.level + ' cần ít nhất một trong [components] [data] [api]'); }
      else if (!has(doc, r)) add('err', 'Cấp ' + doc.level + ' cần mục [' + r + ']');
    });
    var g = doc.sec.goal;
    if (g && !g.kv.why && !g.kv.outcome && !g.items.length) add('warn', '[goal] nên có why: và outcome:', g.line);
    // ids
    var ids = {};
    ['reqs', 'nfr', 'components', 'decisions', 'risks', 'questions', 'phases', 'tasks', 'tests'].forEach(function (n) {
      rows(doc, n).forEach(function (r) {
        if (!r.id) { add('err', '[' + n + '] dòng thiếu id', r.line); return; }
        if (ids[r.id]) add('err', 'Trùng id ' + r.id, r.line);
        ids[r.id] = n;
      });
    });
    var lvlIdx = LEVELS.indexOf(doc.level);
    rows(doc, 'reqs').forEach(function (r) {
      if (!r.text) add('err', r.id + ': thiếu nội dung yêu cầu', r.line);
      if (r.pri && ['must', 'should', 'could'].indexOf(r.pri) < 0) add('warn', r.id + ': pri nên là must|should|could', r.line);
      var ac = r.sub.filter(function (s) { return s.k === '>'; });
      if (lvlIdx >= 1 && !ac.length) add('err', r.id + ': cần ít nhất 1 tiêu chí chấp nhận (dòng con "ac: WHEN … THEN …")', r.line);
    });
    var tasks = rows(doc, 'tasks'), tmap = {};
    tasks.forEach(function (t) { tmap[t.id] = t; });
    var phases = {}; rows(doc, 'phases').forEach(function (p) { phases[p.id] = 1; });
    var hasPhases = rows(doc, 'phases').length > 0;
    tasks.forEach(function (t) {
      if (!t.title) add('err', t.id + ': thiếu title', t.line);
      if (t.title && !/\s/.test(t.title.trim()) && /[.(_#]|[a-z][A-Z]/.test(t.title)) add('warn', t.id + ': title nên là câu mô tả cho người đọc; tên hàm/file để ở dòng con "file: …"', t.line);
      if (!t.sub.some(function (x) { return x.k === '>'; })) add('err', t.id + ': cần ít nhất 1 tiêu chí kiểm chứng (dòng con "check: …")', t.line);
      if (t.legacy) add('warn', t.id + ': cột verify đã bỏ — chuyển thành tiêu chí "check: …" và xóa cột', t.line);
      if (t.st && TASK_ST.indexOf(t.st) < 0) add('err', t.id + ': st phải là ' + TASK_ST.join('|'), t.line);
      if (hasPhases && t.phase && t.phase !== '-' && !phases[t.phase]) add('err', t.id + ': phase ' + t.phase + ' không tồn tại', t.line);
      list(t.deps).forEach(function (d) { if (!tmap[d]) add('err', t.id + ': phụ thuộc ' + d + ' không tồn tại', t.line); });
      list(t.reqs).forEach(function (q) { if (ids[q] !== 'reqs' && ids[q] !== 'nfr') add('warn', t.id + ': tham chiếu ' + q + ' không phải yêu cầu', t.line); });
      if (lvlIdx >= 2 && !t.sub.length) add('warn', t.id + ': cấp ' + doc.level + ' nên có chi tiết task (file: …, step: …)', t.line);
      if (t.st === 'done') list(t.deps).forEach(function (d) { if (tmap[d] && tmap[d].st !== 'done') add('warn', t.id + ' đã done nhưng ' + d + ' chưa done', t.line); });
    });
    var cyc = cycle(tasks, tmap);
    if (cyc) add('err', 'Vòng phụ thuộc: ' + cyc.join(' → '), tmap[cyc[0]].line);
    if (tasks.length) {
      rows(doc, 'reqs').forEach(function (r) {
        if (r.pri === 'could') return;
        if (!tasks.some(function (t) { return list(t.reqs).indexOf(r.id) >= 0; })) add('warn', r.id + ': chưa có task nào thực hiện', r.line);
      });
    }
    // Test cases and acceptance-criteria coverage.
    var tests = rows(doc, 'tests'), acs = acList(doc), acIds = {}; acs.forEach(function (a) { acIds[a.id] = 1; });
    var refOk = function (r) { return /\./.test(r) ? acIds[r] : ids[r] === 'reqs' || ids[r] === 'nfr' || (r[0] === 'K' && ids[r] === 'risks'); };
    tests.forEach(function (t) {
      if (!t.covers || t.covers === '-') add('err', t.id + ': ghi tiêu chí mà test case kiểm (vd. R6.1)', t.line);
      refs(t.covers).forEach(function (r) { if (!refOk(r)) add('err', t.id + ': tiêu chí ' + r + ' không tồn tại', t.line); });
      if (!t.input || t.input === '-') add('err', t.id + ': thiếu đầu vào', t.line);
      if (!t.expect || t.expect === '-') add('err', t.id + ': thiếu kết quả mong đợi', t.line);
    });
    var needTests = rows(doc, 'api').some(function (a) { return ENTRY.test(a.sig); }) || rows(doc, 'flow').length > 0;
    if (needTests && !tests.length) add('err', 'Spec có [api] hoặc [flow] nên cần mục [tests] với test case cho từng điểm vào', (doc.sec.api || doc.sec.flow).line);

    tasks.forEach(function (t) { t.sub.forEach(function (x) { if (x.k === '>') refs(x.text).forEach(function (r) { if (!refOk(r)) add('warn', t.id + ': check trỏ tới tiêu chí ' + r + ' không tồn tại', x.line); }); });
      if (tcIds(checkText(t)).length) add('warn', t.id + ': check không ghi test case (TC…) — test case là nghiệm thu của cả spec, chạy khi đóng spec; check ghi điều task cần kiểm', t.line); });
    if (tasks.length) {
      var cov = coverage(doc);
      acs.forEach(function (a) { if (a.req.pri === 'could') return; var c = cov[a.id];
        if (!c.tests.length && !c.checks.length) add(a.req.pri === 'must' ? 'err' : 'warn', a.id + ' chưa được kiểm ở đâu — thêm test case trong [tests] hoặc ghi (' + a.id + ') vào check: của task', a.line); });
    }
    // Every write endpoint is drawn in a flow; every endpoint is called by a test case; every high risk is tested.
    apiCover(doc).forEach(function (c) { if (!apiRe(c.api.sig)) return;
      if (c.write && !c.flows.length) add('err', c.api.sig + ': điểm vào có ghi dữ liệu phải có trong một [flow] — thêm luồng có bước "…: ' + c.api.sig + '"', c.api.line);
      if (!c.tests.length) add('err', c.api.sig + (isOut(c.api.sig) ? ': chưa có test case nào kiểm message này — ghi "' + c.api.sig + '" vào cột kết quả mong đợi của test case' : ': chưa có test case nào gọi điểm vào này — thêm test case có "' + c.api.sig + '" ở cột đầu vào'), c.api.line); });
    var rc = riskCover(doc);
    rows(doc, 'risks').forEach(function (r) { if (r.lvl === 'high' && !rc[r.id].tests.length && !rc[r.id].checks.length) add('err', r.id + ' (rủi ro high) chưa được kiểm — ghi ' + r.id + ' vào cột tiêu chí của một test case hoặc vào check: (' + r.id + ') của task', r.line); });
    var cmap = {}; rows(doc, 'components').forEach(function (c) { cmap[c.id] = 1; });
    rows(doc, 'components').forEach(function (c) { list(c.deps).forEach(function (d) { if (!cmap[d]) add('warn', c.id + ': phụ thuộc ' + d + ' không tồn tại', c.line); }); });
    rows(doc, 'api').forEach(function (a) {
      if (lvlIdx < 2 || !ENTRY.test(a.sig)) return;
      var k = function (c) { return a.sub.some(function (x) { return x.k === c; }); }, http = /^(GET|POST|PUT|PATCH|DELETE)\s/i.test(a.sig), msg = /^(CONSUME|PUBLISH)\s/i.test(a.sig);
      if (http && (tests.length || tasks.length)) errItems(a).forEach(function (e) { if (!e.status) return; var c = errCover(doc, e, a); if (!c.tests.length && !c.checks.length) add('err', a.sig + ': lỗi ' + e.status + (e.code ? ' ' + e.code : '') + ' chưa được kiểm — thêm test case hoặc check: … → ' + e.status + (e.code ? ' ' + e.code : ''), e.line); });
      if (http) errItems(a).forEach(function (e) { if (e.status && !e.when) add('err', a.sig + ': lỗi ' + e.status + (e.code ? ' ' + e.code : '') + ' chưa ghi khi nào xảy ra — viết: err: <mã HTTP> <mã lỗi> — <khi nào xảy ra>, mỗi lỗi một dòng', e.line); });
      if (!k('@') && http && (!k('>') || !k('!'))) add('err', 'API ' + a.sig + ': cần phản hồi (res: 200 …) và lỗi (err: 4xx …), hoặc trỏ tới OpenAPI (file: api/openapi.yaml#…)', a.line);
      if (!k('@') && !http && !/^PUBLISH/i.test(a.sig) && (!k('>') || !k('!'))) add('err', a.sig + ': cần kết quả (res: …) và cách xử lý lỗi (err: thử lại, DLQ, trạng thái lỗi…)', a.line);
      if (!k('@') && (/^(POST|PUT|PATCH)\s/i.test(a.sig) || msg) && !k('<')) add('warn', a.sig + ': nên mô tả dữ liệu vào (req: ' + (msg ? 'payload' : 'body') + ' tên: kiểu)', a.line);
      a.sub.forEach(function (x) { if (x.k !== '<') return; var ok = http ? /^(path|query|header|body|cookie)\s/i : msg ? /^(key|header|payload)\s/i : /^(param|config)\s|^/i;
        if (!ok.test(x.text)) add('warn', a.sig + ': ghi rõ vị trí trường "' + x.text.split(':')[0] + '" — ' + (http ? 'path | query | header | body' : 'key | header | payload'), x.line); });
    });
    if (doc.legacy) add('warn', 'Còn dùng ký hiệu cũ (> - @ < ! + -) — chạy: aspec fmt <file> để đổi sang từ khóa', null);
    Object.keys(HEADERS).forEach(function (n) { var x = doc.sec[n]; if (x && x.rows.length && !x.header) add('warn', '[' + n + '] thiếu hàng tiêu đề — chạy: aspec fmt <file>', x.line); });
    rows(doc, 'decisions').forEach(function (d) { if (!d.why) add('warn', d.id + ': quyết định cần lý do (why)', d.line); });
    rows(doc, 'risks').forEach(function (r) { if (!r.fix) add('warn', r.id + ': rủi ro cần cách giảm thiểu', r.line); });
    var st = (m.status || '').toLowerCase(), sx = stats(doc), sl = doc.sec.meta && doc.sec.meta.kvLine ? doc.sec.meta.kvLine.status : 0;
    if ((st === 'draft' || st === 'review' || !st) && (sx.doing || sx.done)) add('warn', 'status = ' + (st || 'trống') + ' nhưng đã có task đang làm/xong — spec chưa được duyệt', sl);
    if (st === 'done' && sx.done < sx.total) add('warn', 'status = done nhưng còn ' + (sx.total - sx.done) + ' task chưa xong', sl);
    if (opts.archived && st !== 'done') add('warn', 'File nằm trong archive/ nhưng status chưa là done', sl);
    if (!opts.archived && st !== 'done' && sx.total && sx.done === sx.total) add('warn', 'Mọi task đã xong — kiểm tra các tiêu chí trong [verify] rồi đặt status: done', sl);
    var open = rows(doc, 'questions').filter(function (q) { return q.st !== 'closed'; });
    if (open.length && ['approved', 'doing', 'done'].indexOf(m.status) >= 0) add('warn', 'Còn ' + open.length + ' câu hỏi mở nhưng status = ' + m.status, open[0].line);
    return out;
  }
  function cycle(tasks, tmap) {
    var state = {}, stack = [];
    function dfs(id) {
      state[id] = 1; stack.push(id);
      var deps = list(tmap[id].deps);
      for (var i = 0; i < deps.length; i++) {
        var d = deps[i]; if (!tmap[d]) continue;
        if (state[d] === 1) return stack.slice(stack.indexOf(d)).concat(d);
        if (!state[d]) { var r = dfs(d); if (r) return r; }
      }
      state[id] = 2; stack.pop(); return null;
    }
    for (var i = 0; i < tasks.length; i++) if (tasks[i].id && !state[tasks[i].id]) { var r = dfs(tasks[i].id); if (r) return r; }
    return null;
  }
  // Next runnable tasks: not done/blocked, all deps done. "doing" first.
  function next(doc) {
    var tasks = rows(doc, 'tasks'), tmap = {};
    tasks.forEach(function (t) { tmap[t.id] = t; });
    var ready = tasks.filter(function (t) {
      if (t.st === 'done' || t.st === 'blocked') return false;
      return list(t.deps).every(function (d) { return tmap[d] && tmap[d].st === 'done'; });
    });
    ready.sort(function (a, b) { return (b.st === 'doing') - (a.st === 'doing'); });
    return ready;
  }
  // Acceptance criteria get ids R<n>.<i> by their order under the requirement.
  function acList(doc) {
    var out = [];
    rows(doc, 'reqs').forEach(function (r) { r.sub.filter(function (x) { return x.k === '>'; }).forEach(function (x, i) { out.push({ id: r.id + '.' + (i + 1), req: r, text: x.text, line: x.line }); }); });
    return out;
  }
  function refs(s) { return (String(s || '').match(/\b[RNK]\d+(?:\.\d+)?\b/g) || []); }
  // Endpoints: "POST /api/x/{id}" matches "POST /api/x/123" but not "POST /api/x/{id}/y".
  // Entry points in [api]: HTTP "METHOD /path", "CONSUME topic", "PUBLISH topic", "JOB name".
  var ENTRY = /^(GET|POST|PUT|PATCH|DELETE|CONSUME|PUBLISH|JOB)\s+(\S+)/i;
  function apiRe(sig) {
    var m = String(sig).match(ENTRY); if (!m) return null;
    if (!/^(GET|POST|PUT|PATCH|DELETE)$/i.test(m[1])) return new RegExp('\\b' + m[1].toUpperCase() + '\\s+' + m[2].replace(/[.*+?^$()|[\]\\{}]/g, '\\$&') + '(?![\\w.-])');
    var path = m[2].split(/(\{[^}]*\})/).map(function (p) { return /^\{/.test(p) ? '(?:\\{[^}]*\\}|[^\\s/?{}]+)' : p.replace(/[.*+?^$()|[\]\\]/g, '\\$&'); }).join('');
    return new RegExp('\\b' + m[1].toUpperCase() + '\\s+' + path + '(?![\\w/{-])');
  }
  // "err: 400 INVALID_PERIOD — period thiếu hoặc sai dạng" → {status, code, when}. Old "400 A · 404 B" lists still split.
  // "err: 400 INVALID_PERIOD — when …" → {status, code, when}. The code is any token (INVALID_PERIOD, 10023, E-1001) or absent.
  function errItems(a) {
    var out = [];
    a.sub.filter(function (x) { return x.k === '!'; }).forEach(function (x) {
      x.text.split(/\s+·\s+/).forEach(function (t) {
        var parts = t.split(/\s+[—–]\s+|\s+-\s+/), head = parts.shift().trim(), when = parts.join(' — ').trim();
        var m = head.match(/^(\d{3})(?:\s+(\S+))?\s*$/);
        if (m) out.push({ status: m[1], code: m[2] || '', when: when, raw: t, line: x.line });
        else out.push({ status: '', code: '', when: when ? head + ' — ' + when : head, raw: t, line: x.line });
      });
    });
    return out;
  }
  // Where an HTTP error is verified: a test case or task check that mentions its code (or its status when there is no code).
  function errCover(doc, e, api) {
    var key = e.code || e.status, re = new RegExp('(^|[^\\w])' + String(key).replace(/[.*+?^$()|[\]\\{}]/g, '\\$&') + '(?![\\w])'), ar = api ? apiRe(api.sig) : null;
    var tasks = rows(doc, 'tasks'), own = ar ? tasks.filter(function (t) { return ar.test(t.title + ' \n ' + t.sub.map(function (x) { return x.text; }).join(' \n ')); }) : [];
    return { tests: rows(doc, 'tests').filter(function (t) { return (!ar || ar.test(t.input)) && (re.test(t.expect) || re.test(t.input)); }).map(function (t) { return t.id; }),
      checks: (own.length ? own : tasks).filter(function (t) { return re.test(checkText(t)); }).map(function (t) { return t.id; }) };
  }
  function isWrite(sig) { return /^(POST|PUT|PATCH|DELETE|CONSUME|JOB)\s/i.test(sig); }
  function isOut(sig) { return /^PUBLISH\s/i.test(sig); }
  // "TC1–TC3, TC7" → TC1 TC2 TC3 TC7
  function tcIds(s) {
    var out = [], m, re = /\bTC(\d+)(?:\s*[–-]\s*TC(\d+))?\b/g; s = String(s || '');
    while ((m = re.exec(s))) { var a = +m[1], b = m[2] ? +m[2] : a; for (var i = a; i <= b && i - a < 500; i++) out.push('TC' + i); }
    return out;
  }
  function checkText(t) { return t.sub.filter(function (x) { return x.k === '>'; }).map(function (x) { return x.text; }).join(' \n '); }
  // Test case → tasks that run it (task check mentions its id).
  function testRunners(doc) {
    var out = {}; rows(doc, 'tests').forEach(function (c) { out[c.id] = []; });
    rows(doc, 'tasks').forEach(function (t) { tcIds(checkText(t)).forEach(function (c) { if (out[c] && out[c].indexOf(t.id) < 0) out[c].push(t.id); }); });
    return out;
  }
  // The entry point a test case exercises: the first [api] signature found in its input (PUBLISH: in input or expected).
  function testEntry(doc, c) {
    var best = null, at = Infinity;
    rows(doc, 'api').forEach(function (a) { var re = apiRe(a.sig); if (!re || isOut(a.sig)) return; var m = re.exec(c.input); if (m && m.index < at) { at = m.index; best = a; } });
    return best;
  }
  // Which flows and test cases mention each endpoint; which test cases / checks verify each risk.
  function apiCover(doc) {
    var flows = rows(doc, 'flow'), tests = rows(doc, 'tests');
    return rows(doc, 'api').map(function (a) { var re = apiRe(a.sig);
      return { api: a, write: isWrite(a.sig), flows: re ? flows.filter(function (f) { return f.steps.some(function (x) { return re.test(x.msg); }); }).map(function (f) { return f.name; }) : [],
        tests: re ? tests.filter(function (t) { return re.test(t.input) || (isOut(a.sig) && re.test(t.expect)); }).map(function (t) { return t.id; }) : [],
        tasks: re ? rows(doc, 'tasks').filter(function (t) { return re.test(t.title + ' \n ' + t.sub.map(function (x) { return x.text; }).join(' \n ')); }).map(function (t) { return t.id; }) : [] }; });
  }
  function riskCover(doc) {
    var out = {};
    rows(doc, 'risks').forEach(function (r) { out[r.id] = { tests: [], checks: [] }; });
    rows(doc, 'tests').forEach(function (t) { refs(t.covers).forEach(function (r) { if (out[r]) out[r].tests.push(t.id); }); });
    rows(doc, 'tasks').forEach(function (t) { t.sub.forEach(function (x) { if (x.k === '>') refs(x.text).forEach(function (r) { if (out[r] && out[r].checks.indexOf(t.id) < 0) out[r].checks.push(t.id); }); }); });
    return out;
  }
  function isTestRunner(t) { return tcIds(checkText(t)).length > 0; }
  // Which test cases and task checks verify each acceptance criterion. "R6" covers every criterion of R6.
  function coverage(doc) {
    var cov = {}, acs = acList(doc);
    acs.forEach(function (a) { cov[a.id] = { tests: [], checks: [] }; });
    var hit = function (r, fn) { acs.forEach(function (a) { if (a.id === r || a.req.id === r) fn(cov[a.id]); }); };
    rows(doc, 'tests').forEach(function (t) { refs(t.covers).forEach(function (r) { hit(r, function (c) { if (c.tests.indexOf(t.id) < 0) c.tests.push(t.id); }); }); });
    rows(doc, 'tasks').forEach(function (t) { t.sub.forEach(function (x) { if (x.k === '>') refs(x.text).forEach(function (r) { hit(r, function (c) { c.checks.push({ task: t.id, text: x.text }); }); }); }); });
    return cov;
  }
  // Everything one task needs, found by following IDs and names it mentions.
  function context(doc, id) {
    var tasks = rows(doc, 'tasks'), t = tasks.filter(function (x) { return x.id === id; })[0];
    if (!t) return null;
    var txt = [t.title].concat(t.sub.map(function (x) { return x.text; })).join(' \n ');
    var ids = {}; (txt.match(/\b[A-Z]{1,3}\d+\b/g) || []).concat(list(t.reqs), tcIds(checkText(t))).forEach(function (x) { ids[x] = 1; });
    var has = function (w) { return w && txt.indexOf(w) >= 0; };
    var tm = {}; tasks.forEach(function (x) { tm[x.id] = x; });
    var reqIds = list(t.reqs);
    var comps = rows(doc, 'components').filter(function (c) { return ids[c.id] || has(c.name); });
    var cn = comps.map(function (c) { return c.name; });
    var mentions = function (s) { return cn.some(function (n) { return String(s).indexOf(n) >= 0; }); };
    return {
      task: t,
      phase: rows(doc, 'phases').filter(function (p) { return p.id === t.phase; })[0] || null,
      deps: list(t.deps).map(function (d) { return tm[d] || { id: d, st: '?', title: '' }; }),
      reqs: rows(doc, 'reqs').concat(rows(doc, 'nfr')).filter(function (r) { return ids[r.id]; }),
      apis: (function () { var all = rows(doc, 'api'), named = all.filter(function (a) { var re = apiRe(a.sig); return re && re.test(txt); });
        return named.length ? named : all.filter(function (a) { return list(a.reqs).some(function (q) { return reqIds.indexOf(q) >= 0; }) || has(a.sig.replace(/^\w+\s+/, '')); }); })(),
      comps: comps,
      data: rows(doc, 'data').filter(function (d) { return has(d.entity); }),
      decisions: rows(doc, 'decisions').filter(function (d) { return ids[d.id] || mentions(d.choice + ' ' + d.why); }),
      risks: rows(doc, 'risks').filter(function (r) { return ids[r.id]; }),
      tests: rows(doc, 'tests').filter(function (c) { return ids[c.id]; })
    };
  }
  // Display group: done > closing > doing > ready > review > draft.
  function group(doc, archived) {
    var st = (doc.meta.status || '').toLowerCase(), s = stats(doc);
    if (archived || st === 'done') return 'done';
    if (s.total && s.done === s.total) return 'closing';
    if (st === 'doing' || (st === 'approved' && (s.doing || s.done))) return 'doing';
    if (st === 'approved') return 'ready';
    if (st === 'review') return 'review';
    return 'draft';
  }
  function setMeta(src, key, value) {
    var doc = parse(src), lines = String(src).split(/\r?\n/), m = doc.sec.meta;
    if (m && m.kvLine && m.kvLine[key] != null) { lines[m.kvLine[key]] = key + ': ' + value; return lines.join('\n'); }
    var at = m ? m.line : -1; if (at < 0) { lines.unshift('[meta]', key + ': ' + value); return lines.join('\n'); }
    lines.splice(at + 1, 0, key + ': ' + value); return lines.join('\n');
  }
  // Starting work on an approved spec moves it to doing.
  function setTask(src, id, st) {
    var doc = parse(src), t = rows(doc, 'tasks').filter(function (x) { return x.id === id; })[0]; if (!t) return src;
    src = setCell(src, t.line, 'st', st, 'tasks');
    if ((st === 'doing' || st === 'done') && (doc.meta.status || '').toLowerCase() === 'approved') src = setMeta(src, 'status', 'doing');
    return src;
  }
  function stats(doc) {
    var t = rows(doc, 'tasks'), c = { total: t.length, todo: 0, doing: 0, done: 0, blocked: 0 };
    t.forEach(function (x) { c[TASK_ST.indexOf(x.st) >= 0 ? x.st : 'todo']++; });
    return c;
  }
  // Replace one cell of a table row in source text; returns new source.
  function setCell(src, line, col, value, sectionName) {
    var lines = String(src).split(/\r?\n/), raw = lines[line];
    var ind = raw.match(/^\s*/)[0];
    var cm = raw.match(/(\s+\/\/.*)$/), comment = cm ? cm[1] : '';
    var body = comment ? raw.slice(0, raw.length - comment.length) : raw;
    var cells = body.trim().split('|').map(function (c) { return c.trim(); });
    var idx = COLS[sectionName].indexOf(col);
    if (sectionName === 'tasks' && col === 'st' && cells.length >= 7) idx = 6;
    while (cells.length <= idx) cells.push('-');
    cells[idx] = value;
    lines[line] = ind + cells.join(' | ') + comment;
    return lines.join('\n');
  }
  // Append a line at end of a section (creating it if missing).
  function appendTo(src, name, text) {
    var doc = parse(src), lines = String(src).split(/\r?\n/), s = doc.sec[name];
    if (!s) { while (lines.length && !lines[lines.length - 1].trim()) lines.pop(); lines.push('', '[' + name + ']', text); return lines.join('\n') + '\n'; }
    var end = s.line;
    for (var i = s.line + 1; i < lines.length; i++) { if (/^\s*\[[a-zA-Z]+\]\s*$/.test(lines[i])) break; if (lines[i].trim()) end = i; }
    lines.splice(end + 1, 0, text);
    return lines.join('\n');
  }

  var TPL = {
    S: '[meta]\nid: FIX-01\ntitle: Mô tả ngắn việc cần làm\nlevel: S\nstatus: draft\nowner: \nupdated: {{today}}\n\n[goal]\nwhy: Vì sao cần làm\noutcome: Thế nào là xong\n\n[tasks]\n// id | phase | title | deps | reqs | st — thụt lề: > tiêu chí kiểm chứng · - bước · @ file#hàm\nT1 | - | Việc cần làm | - | - | todo\n  > Tiêu chí để biết task đã đúng\n',
    M: '\n[context]\n- Stack / thư viện chính\n- Ràng buộc quan trọng\nref: đường/dẫn/tài-liệu.md\n\n[scope]\n+ Trong phạm vi\n- Ngoài phạm vi\n\n[reqs]\n// id | must|should|could | mô tả\nR1 | must | Người dùng có thể ...\n  > WHEN ... THEN ...\n',
    L: '\n[design]\noverview: Hướng tiếp cận trong 1–2 câu\n\n[components]\n// id | tên | vai trò | phụ thuộc\nC1 | Service | Vai trò | -\n\n[data]\n// entity | field kiểu cờ, ...\nentity | id uuid pk, name text\n\n[api]\n// METHOD /path | mô tả | reqs — thụt lề: < path|query|header|body tên: kiểu · > mã {phản hồi} · ! mã LỖI · @ OpenAPI\nPOST /api/x | Mô tả ngắn | R1\n  < body field: kiểu, bắt buộc\n  > 200 {id: uuid}\n  ! 400 INVALID_INPUT — field thiếu hoặc sai kiểu\n  ! 404 NOT_FOUND — không tìm thấy x theo id\n\n[decisions]\n// id | lựa chọn | lý do | phương án bị loại\nD1 | Lựa chọn | Lý do | Phương án khác\n\n[risks]\n// id | high|med|low | rủi ro | cách giảm\nK1 | med | Rủi ro | Cách giảm\n\n[flow]\n// tên: A>B: thông điệp ; B>C: ...\ntao-x: Client>Controller: POST /api/x ; Controller>Service: xử lý ; Service>DB: lưu\n\n[tests]\nTC1 | R1.1 | Dữ liệu có sẵn; POST /api/x {field: giá trị cụ thể} | 200; dữ liệu đã lưu trong DB\n\n[phases]\n// id | tên | mục tiêu\nP1 | Nền tảng | Mục tiêu giai đoạn\n\n[verify]\n- Code đúng chuẩn format/lint của repo\n- Toàn bộ test pass\n',
    XL: '\n[nfr]\n// id | perf|sec|a11y|ops | yêu cầu đo được\nN1 | perf | p95 < 300ms\n\n[questions]\n// id | open|closed | câu hỏi | ai trả lời\nQ1 | open | Câu hỏi còn mở? | PO\n\n[log]\n// ngày | task | st | ghi chú\n{{today}} | - | - | Khởi tạo spec\n'
  };
  // Put the standard header row under every table section (replaces an existing header-like comment).
  function fmt(src) {
    var doc = parse(src), lines = String(src).split(/\r?\n/), names = Object.keys(HEADERS).filter(function (n) { return doc.sec[n]; });
    var ind = function (l) { return l.match(/^\s*/)[0]; };
    doc.order.forEach(function (n) { var x = doc.sec[n];
      x.rows.forEach(function (r) { r.sub.forEach(function (u) { if (u.legacy) lines[u.line] = ind(lines[u.line]) + kwFor(n, u.k) + ': ' + u.text; }); });
      if (n === 'scope') x.items.forEach(function (it) { if (it.legacy) lines[it.line] = ind(lines[it.line]) + it.k + ': ' + it.text; });
    });
    names.sort(function (a, b) { return doc.sec[b].line - doc.sec[a].line; });
    names.forEach(function (n) {
      var at = doc.sec[n].line, j = at + 1;
      while (j < lines.length && !lines[j].trim()) j++;
      var t = j < lines.length ? lines[j].trim() : '';
      if (t.indexOf('//') === 0 && (t.indexOf('|') >= 0 || (n === 'flow' && t.indexOf('>') >= 0))) lines[j] = HEADERS[n];
      else lines.splice(at + 1, 0, HEADERS[n]);
    });
    return lines.join('\n');
  }
  function template(level) {
    var i = LEVELS.indexOf(level), s = '';
    for (var k = 0; k <= i; k++) s += TPL[LEVELS[k]];
    var d = new Date(), today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    s = s.replace(/level: S/, 'level: ' + level).replace(/\{\{today\}\}/g, today);
    if (i >= 2) s = s.replace('T1 | - | Việc cần làm | - | - | todo', 'T1 | P1 | Việc cần làm | - | - | todo\n  @ duong/dan/File.java#ham\n  - Bước làm');
    if (i >= 1) s = s.replace(/(T1 \| [^|]+\| Việc cần làm \| - \| )- \| todo/, '$1R1 | todo').replace('  > Tiêu chí để biết task đã đúng', '  > (R1.1) Tiêu chí để biết task đã đúng');
    if (i >= 2) s = s.replace('  > (R1.1) Tiêu chí để biết task đã đúng\n', '  > (R1.1) Tiêu chí để biết task đã đúng\nT2 | P1 | API tạo x (POST /api/x) | T1 | R1 | todo\n  > Request hợp lệ → 200, x được lưu vào DB và đọc lại đúng các trường\n  > Thiếu field → 400 INVALID_INPUT, không lưu gì\n  > id không tồn tại → 404 NOT_FOUND\n');
    return fmt(s);
  }

  var API = { COLS: COLS, LEVELS: LEVELS, REQUIRED: REQUIRED, TASK_ST: TASK_ST, DOC_ST: DOC_ST, KV: KV,
    parse: parse, lint: lint, next: next, stats: stats, rows: rows, list: list, required: required,
    setCell: setCell, appendTo: appendTo, template: template, context: context, group: group, setMeta: setMeta, setTask: setTask, fmt: fmt, errItems: errItems, errCover: errCover, HEADERS: HEADERS, KW: KW, acList: acList, coverage: coverage, isTestRunner: isTestRunner, apiCover: apiCover, riskCover: riskCover, testEntry: testEntry, testRunners: testRunners, tcIds: tcIds, ENTRY: ENTRY };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ASpec = API;
})(typeof window !== 'undefined' ? window : this);
