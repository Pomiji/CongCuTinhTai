{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : NaN; };
const f = (x, d = 2) => isFinite(x) ? (+x.toFixed(d)).toLocaleString('vi-VN') : '–';
const LC = window.LC || [];
const store = { get(k, d) { try { const v = localStorage.getItem('scc8000a.' + k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('scc8000a.' + k, v); } catch (e) {} } };

/* ---------- tabs ---------- */
const TABS = ['tra-tai', 'tong-tai'];
function route() {
  const h = location.hash.slice(1); const cur = TABS.includes(h) ? h : 'tra-tai';
  TABS.forEach(t => $('p-' + t).hidden = t !== cur);
  document.querySelectorAll('#tabs a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + cur));
}
addEventListener('hashchange', route); route();
$('load').textContent = LC.length ? '' : 'Không tải được dữ liệu load chart (data.js).';
$('load').hidden = !!LC.length;

/* ---------- lookup core ---------- */
const NAMES = { H: 'Cần chính', HDB: 'Cần chính + superlift', HDB_SY2: 'Cần 114 m + superlift (cột = SL CWT)', HJ: 'Cần hỗn hợp', HJDB: 'Cần hỗn hợp + superlift',
  HJDB_5: 'Cần hỗn hợp + superlift (_5)', HJDB_7: 'Cần hỗn hợp + superlift (_7)', HJDB_9: 'Cần hỗn hợp + superlift (_9)', FJ: 'Jib cố định', FJDB: 'Jib cố định + superlift',
  FJh: 'Jib cố định – Shield (móc chính/phụ)', FJhDB: 'Jib cố định – Shield + superlift', HJFJ: 'Cần hỗn hợp + jib cố định', HJFJDB: 'Cần hỗn hợp + jib cố định + superlift',
  HJFJDB_5: 'HJFJDB_5', HJFJDB_7: 'HJFJDB_7', HJFJDB_9: 'HJFJDB_9', HJFJDB_SY3: 'HJFJDB_SY3', LJ: 'Jib nâng hạ (luffing)', LJDB: 'Jib nâng hạ + superlift', LJDB_Z: 'Jib nâng hạ + superlift (_Z)' };
const FIELDS = [['r', 'Superlift radius (m)'], ['w', 'Superlift counterweight (t)'], ['b', 'Boom length (m)'], ['j', 'Jib length (m)'], ['a', 'Boom to jib angle (°)'], ['g', 'Boom angle (°)']];
const COLNAME = { boom: 'Boom length (m)', jib: 'Jib length (m)', slc: 'Superlift counterweight (t)' };
const cfgs = [...new Set(LC.map(t => t.c))];
const numSort = (a, b) => parseFloat(a) - parseFloat(b);

// resolve a selection object -> {t, ci, msg, notes}
function resolve(s) {
  let cand = LC.filter(t => t.c === s.c), notes = [], used = {};
  if (!cand.length) return { msg: 'KHÔNG CÓ BẢNG' };
  for (const [k, lab] of FIELDS) {
    const vals = [...new Set(cand.map(t => t[k]).filter(v => v !== ''))].sort(numSort);
    if (!vals.length) continue;
    let pick;
    if (k === 'w') {
      const x = n(s.w);
      if (!isFinite(x)) return { msg: 'Nhập Superlift counterweight' };
      const lo = vals.filter(v => parseFloat(v) <= x + 1e-9);
      if (!lo.length) return { msg: 'KHÔNG CÓ BẢNG: SL CWT nhỏ hơn mức nhỏ nhất (' + vals[0] + ' t)' };
      if (x > parseFloat(vals[vals.length - 1]) + 1e-9) return { msg: 'KHÔNG CÓ BẢNG: SL CWT lớn hơn mức lớn nhất (' + vals[vals.length - 1] + ' t)' };
      pick = lo[lo.length - 1];
      if (parseFloat(pick) !== x) notes.push('SL CWT nhập ' + x + ' t → dùng bảng ' + pick + ' t (mức thấp hơn)');
    } else {
      pick = vals.includes(s[k]) ? s[k] : null;
      if (pick === null) return { msg: 'KHÔNG CÓ BẢNG cho ' + lab + ' = ' + (s[k] || '?') };
    }
    used[k] = pick; cand = cand.filter(t => t[k] === pick);
  }
  if (cand.length !== 1) return { msg: 'KHÔNG CÓ BẢNG (' + cand.length + ' bảng khớp)' };
  const t = cand[0];
  let ci;
  if (t.k === 'slc') {
    const x = n(s.col); const lv = t.h.map(parseFloat);
    if (!isFinite(x)) return { t, msg: 'Nhập Superlift counterweight' };
    if (x < lv[0] - 1e-9 || x > lv[lv.length - 1] + 1e-9) return { t, msg: 'KHÔNG CÓ CỘT: SL CWT ngoài dải ' + lv[0] + '–' + lv[lv.length - 1] + ' t' };
    ci = lv.reduce((b, v, i) => v <= x + 1e-9 ? i : b, -1);
    if (lv[ci] !== x) notes.push('SL CWT nhập ' + x + ' t → dùng cột ' + lv[ci] + ' t (mức thấp hơn)');
  } else {
    ci = t.h.indexOf(s.col);
    if (ci < 0) return { t, msg: 'KHÔNG CÓ CỘT ' + COLNAME[t.k] + ' = ' + s.col };
  }
  return { t, ci, used, notes };
}
// capacity at R for table t column ci
function capAt(t, ci, R) {
  const V = t.V[ci], idx = V.map((v, i) => v === null ? -1 : i).filter(i => i >= 0);
  const i0 = idx[0], i1 = idx[idx.length - 1], Rmin = t.R[i0], Rmax = t.R[i1];
  const o = { Rmin, Rmax };
  if (!isFinite(R)) return { ...o, msg: 'Nhập bán kính' };
  if (R < Rmin - 1e-9 || R > Rmax + 1e-9) return { ...o, msg: 'NGOÀI BẢNG TẢI (R cho phép ' + Rmin + '–' + Rmax + ' m)' };
  let k = i0; while (t.R[k] < R - 1e-9) k++;
  const star = i => !!(t.S && t.S[ci] && t.S[ci].includes(i));
  o.R2 = t.R[k]; o.Q2 = V[k]; o.k = k; o.star2 = star(k); o.up = V[k];
  if (k === i0 || Math.abs(t.R[k] - R) < 1e-9) { o.ip = V[k]; o.same = true; }
  else { o.R1 = t.R[k - 1]; o.Q1 = V[k - 1]; o.star1 = star(k - 1); o.ip = Math.round((o.Q1 + (o.Q2 - o.Q1) * (R - o.R1) / (o.R2 - o.R1)) * 100) / 100; }
  o.jump = k > i0 && V[k] > V[k - 1] * 1.1;
  return o;
}

/* ---------- tab 1 UI ---------- */
const sel = JSON.parse(store.get('sel', 'null') || 'null') || { c: 'HJDB_7', r: '16', w: '0', b: '', j: '', a: '', g: '', col: '132', R: '25' };
$('cfg').innerHTML = cfgs.map(c => '<option value="' + esc(c) + '">' + esc(c) + ' – ' + esc(NAMES[c] || '') + '</option>').join('');
$('cfg').value = cfgs.includes(sel.c) ? sel.c : cfgs[0];
$('R').value = sel.R; $('mode').value = store.get('mode', 'up');
$('sf').value = store.get('sf', '1.1'); $('lim').value = store.get('lim', '100'); $('tot').value = store.get('tot', '');

const DG = ["H", "HDB", "HDB_SY2", "HJ", "HJDB_7", "HJDB_9", "FJ", "FJDB", "FJh", "FJhDB", "HJFJ", "HJFJDB", "HJFJDB_5", "HJFJDB_7", "HJFJDB_9", "HJFJDB_SY3", "LJ", "LJDB", "LJDB_Z"];
function drawDiagram() {
  const c = $('cfg').value;
  $('dgName').textContent = c + ' – ' + (NAMES[c] || '');
  $('dg').innerHTML = DG.includes(c)
    ? '<a href="img/' + esc(c) + '.jpg" target="_blank" rel="noopener"><img src="img/' + esc(c) + '.jpg" alt="Sơ đồ tầm với cấu hình ' + esc(c) + '" loading="lazy"></a>'
    : '<p class="note">Load chart PDF không có sơ đồ tầm với cho cấu hình này (trang đầu chương để trống).</p>';
}
function buildFields() {
  sel.c = $('cfg').value;
  drawDiagram();
  let cand = LC.filter(t => t.c === sel.c), html = '';
  for (const [k, lab] of FIELDS) {
    const vals = [...new Set(cand.map(t => t[k]).filter(v => v !== ''))].sort(numSort);
    if (!vals.length) continue;
    if (k === 'w') {
      if (!isFinite(n(sel.w))) sel.w = vals[0];
      html += '<div><label for="fw">' + lab + '</label><input id="fw" data-k="w" type="number" step="1" value="' + esc(sel.w) + '"><span class="note">Có: ' + esc(vals.join(', ')) + '</span></div>';
      const x = n(sel.w), lo = vals.filter(v => parseFloat(v) <= x);
      const pick = lo.length ? lo[lo.length - 1] : vals[0];
      cand = cand.filter(t => t[k] === pick);
    } else {
      if (!vals.includes(sel[k])) sel[k] = vals[0];
      html += '<div><label for="f' + k + '">' + lab + '</label><select id="f' + k + '" data-k="' + k + '">' + vals.map(v => '<option' + (v === sel[k] ? ' selected' : '') + '>' + esc(v) + '</option>').join('') + '</select></div>';
      cand = cand.filter(t => t[k] === sel[k]);
    }
  }
  $('fields').innerHTML = html;
  const t = cand[0];
  if (t && t.k === 'slc') {
    if (!isFinite(n(sel.col))) sel.col = t.h[0];
    $('colbox').innerHTML = '<label for="fcol">' + COLNAME.slc + ' (cột của bảng)</label><input id="fcol" type="number" value="' + esc(sel.col) + '"><span class="note">Cột có: ' + esc(t.h.join(', ')) + ' t</span>';
  } else if (t) {
    if (!t.h.includes(sel.col)) sel.col = t.h[0];
    $('colbox').innerHTML = '<label for="fcol">' + COLNAME[t.k] + ' (cột của bảng)</label><select id="fcol">' + t.h.map(v => '<option' + (v === sel.col ? ' selected' : '') + '>' + esc(v) + '</option>').join('') + '</select>';
  } else $('colbox').innerHTML = '';
}
function readSel() {
  sel.c = $('cfg').value;
  document.querySelectorAll('#fields [data-k]').forEach(e => sel[e.dataset.k] = e.value);
  if ($('fcol')) sel.col = $('fcol').value;
  sel.R = $('R').value;
}
let lastCap = NaN;
function calc1() {
  readSel(); store.set('sel', JSON.stringify(sel)); store.set('mode', $('mode').value);
  const r = resolve(sel), R = n(sel.R), mode = $('mode').value;
  const info = [], warn = [];
  let capTxt = '–', sub = '', cap = NaN;
  if (r.msg) { capTxt = '–'; sub = r.msg; warn.push(r.msg); }
  const t = r.t;
  if (t) {
    info.push(['Trang PDF', t.p.join(', ') + ' (trang in ' + t.p.map(p => p - 3).join(', ') + ')']);
    const P = FIELDS.filter(([k]) => t[k] !== '').map(([k, l]) => l.replace(/ \(.*/, '') + ' ' + t[k]);
    if (P.length) info.push(['Thông số bảng', P.join(' · ')]);
  }
  if (!r.msg) {
    const o = capAt(t, r.ci, R);
    info.push(['Cột', COLNAME[t.k] + ' = ' + t.h[r.ci]], ['R cho phép của cột', o.Rmin + ' – ' + o.Rmax + ' m']);
    r.notes.forEach(x => warn.push(x));
    if (o.msg) { sub = o.msg; warn.push(o.msg); }
    else {
      cap = mode === 'ip' ? o.ip : o.up;
      capTxt = f(cap) + ' t';
      sub = mode === 'ip' ? (o.same ? 'Trùng mốc R = ' + o.R2 + ' m' : 'Nội suy giữa R ' + o.R1 + ' m (' + o.Q1 + ' t) và R ' + o.R2 + ' m (' + o.Q2 + ' t)')
        : 'Tra ở R = ' + o.R2 + ' m' + (o.R2 !== R ? ' (làm tròn lên từ ' + R + ' m)' : '');
      info.push(['Làm tròn lên', f(o.up) + ' t'], ['Nội suy', f(o.ip) + ' t' + (o.ip > o.up ? ' (cao hơn ' + f((o.ip / o.up - 1) * 100, 1) + '%)' : '')]);
      if (o.star2 || (mode === 'ip' && o.star1)) warn.push('Ô có dấu * trong load chart: xem ghi chú điều kiện ở trang PDF ' + t.p.join(', ') + ' trước khi dùng.');
      if (o.jump) warn.push('Giá trị tại R ' + o.R2 + ' m cao hơn mốc trước trên 10% – có thể là vùng giới hạn bền hoặc lỗi in, hãy đối chiếu trang PDF.');
      if (mode === 'ip') warn.push('Nội suy: load chart SANY không ghi rõ cho phép nội suy; đường sức nâng cong nên nội suy có thể cao hơn thực tế. Khi % tải sát giới hạn, dùng giá trị làm tròn lên.');
    }
    // column table
    const V = t.V[r.ci];
    $('colTab').innerHTML = '<thead><tr><th>R (m)</th><th>Sức nâng (t)</th></tr></thead><tbody>' + t.R.map((x, i) => V[i] === null ? '' :
      '<tr' + (isFinite(o.k) && i === o.k ? ' class="hit"' : '') + '><td>' + x + '</td><td>' + V[i] + (t.S && t.S[r.ci] && t.S[r.ci].includes(i) ? '*' : '') + '</td></tr>').join('') + '</tbody>';
  } else $('colTab').innerHTML = '';
  lastCap = cap;
  $('cap').textContent = capTxt; $('capSub').textContent = sub;
  $('info').innerHTML = info.map(([a, b]) => '<dt>' + esc(a) + '</dt><dd>' + esc(b) + '</dd>').join('');
  $('warn').innerHTML = warn.map(esc).join('<br>');
  // load check
  store.set('sf', $('sf').value); store.set('lim', $('lim').value); store.set('tot', $('tot').value);
  const tot = isFinite(n($('tot').value)) ? n($('tot').value) : total2(), sf = n($('sf').value), lim = n($('lim').value);
  const swl = cap / sf, pct = tot / swl * 100;
  $('chk').innerHTML = [['Tổng tải treo', f(tot) + ' t' + (isFinite(n($('tot').value)) ? '' : ' (từ mục 2)')], ['SWL = sức nâng / SF', f(swl) + ' t'], ['% SWL', f(pct, 1) + '%']]
    .map(([a, b]) => '<dt>' + esc(a) + '</dt><dd>' + esc(b) + '</dd>').join('');
  const okk = isFinite(pct) && pct <= lim;
  $('ver').innerHTML = isFinite(pct) ? (okk ? '<span class="ok">ĐẠT</span>' : '<span class="bad">KHÔNG ĐẠT</span>') + ' <span class="note">(giới hạn ' + f(lim, 0) + '% SWL)</span>' : '';
  updatePrintView();
}
function updatePrintView() {
  const now = new Date();
  const pad = v => String(v).padStart(2, '0');
  const dateStr = pad(now.getDate()) + '/' + pad(now.getMonth() + 1) + '/' + now.getFullYear() + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes());
  $('printMeta').textContent = 'Phiếu tính tra tải · Ngày in: ' + dateStr;
  const rows = [];
  const cfgOpt = $('cfg').selectedOptions[0];
  rows.push(['Cấu hình', cfgOpt ? cfgOpt.textContent : $('cfg').value]);
  document.querySelectorAll('#fields [data-k]').forEach(el => {
    const lab = el.id ? document.querySelector('label[for="' + el.id + '"]') : null;
    rows.push([lab ? lab.textContent : el.dataset.k, el.value]);
  });
  if ($('fcol')) {
    const lab = document.querySelector('label[for="fcol"]');
    rows.push([lab ? lab.textContent : 'Cột', $('fcol').value]);
  }
  rows.push(['Bán kính làm việc R (m)', $('R').value]);
  const modeOpt = $('mode').selectedOptions[0];
  rows.push(['Cách tra', modeOpt ? modeOpt.textContent : $('mode').value]);
  $('printParams').innerHTML = rows.map(([a, b]) => '<dt>' + esc(a) + '</dt><dd>' + esc(b) + '</dd>').join('');
  $('printChkMeta').textContent = 'Hệ số an toàn SF: ' + ($('sf').value || '–') + ' · Giới hạn: ' + ($('lim').value || '–') + '% SWL';
}
$('btnPrint').addEventListener('click', () => { updatePrintView(); window.print(); });
addEventListener('beforeprint', updatePrintView);
$('cfg').addEventListener('change', () => { buildFields(); calc1(); });
$('fields').addEventListener('change', e => { readSel(); buildFields(); calc1(); });
$('fields').addEventListener('input', e => { if (e.target.dataset.k === 'w') { readSel(); calc1(); } });
$('colbox').addEventListener('input', calc1); $('colbox').addEventListener('change', calc1);
['R', 'mode', 'tot', 'sf', 'lim'].forEach(id => $(id).addEventListener('input', calc1));

/* ---------- tab 2 ---------- */
const HOOKS = [['800t – 22,5 t', 22.5], ['500t – 11,2 t', 11.2], ['350t – 10,4 t', 10.4], ['180t (2 puli) – 8,4 t', 8.4], ['150t (1 puli) – 4,8 t', 4.8], ['50t – 1,4 t', 1.4], ['18t móc cầu – 1,0 t', 1.0], ['Nhập tay', -1]];
$('hook').innerHTML = HOOKS.map((h, i) => '<option value="' + i + '">' + esc(h[0]) + '</option>').join('');
const T2 = ['w_obj', 'w_rig', 'r_n', 'r_m', 'r_L', 'w_oth', 'w_hook', 'hook'];
T2.forEach(id => { const v = store.get(id, null); if (v !== null) $(id).value = v; });
function hookW() { const h = HOOKS[+$('hook').value]; return h[1] < 0 ? n($('w_hook').value) || 0 : h[1]; }
function total2() {
  const rope = (n($('r_n').value) || 0) * (n($('r_L').value) || 0) * (n($('r_m').value) || 0) / 1000;
  return (n($('w_obj').value) || 0) + hookW() + (n($('w_rig').value) || 0) + rope + (n($('w_oth').value) || 0);
}
function calc2() {
  T2.forEach(id => store.set(id, $(id).value));
  $('hookCus').hidden = HOOKS[+$('hook').value][1] >= 0;
  const rope = (n($('r_n').value) || 0) * (n($('r_L').value) || 0) * (n($('r_m').value) || 0) / 1000;
  const rows = [['Cấu kiện', n($('w_obj').value) || 0], ['Móc', hookW()], ['Dụng cụ treo', n($('w_rig').value) || 0],
    ['Cáp ' + ($('r_n').value || 0) + ' sợi × ' + ($('r_L').value || 0) + ' m × ' + ($('r_m').value || 0) + ' kg/m', rope], ['Khác', n($('w_oth').value) || 0]];
  const tot = total2();
  $('totOut').textContent = f(tot) + ' t';
  $('totTab').innerHTML = '<tbody>' + rows.map(([a, b]) => '<tr><td>' + esc(a) + '</td><td>' + f(b, 3) + ' t</td></tr>').join('') + '<tr class="hit"><td>Tổng</td><td>' + f(tot, 3) + ' t</td></tr></tbody>';
  calc1();
}
T2.forEach(id => $(id).addEventListener('input', calc2));

/* ---------- start ---------- */
if (LC.length) { buildFields(); calc2(); }
window.__test = { resolve, capAt, LC };
}
