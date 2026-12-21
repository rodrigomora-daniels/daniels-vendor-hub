/* DHC Budget & Replenishment engine — port of Budget_V13 "Analisys" formulas.
   Pure function: runEngine(input, params) -> {cols, rows}. Works in browser and Node.
   Row i of L3M data (Excel row 10+i) <-> Analisys row 7+i. Column letters match the PPA export.
   Every formula below is annotated with the Excel column it reproduces. */
(function (root) {
  'use strict';
  const CI = s => { let n = 0; for (const ch of s) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  const num = v => (typeof v === 'number' && isFinite(v)) ? v : (v === null || v === undefined || v === '' ? 0 : (isNaN(+v) ? 0 : +v));
  const isNum = v => typeof v === 'number' && isFinite(v);
  const blank = v => v === null || v === undefined || v === '';
  const serial = iso => { if (blank(iso)) return 0; if (typeof iso === 'number') return iso; const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso); if (!m) return 0; return (Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(1899, 11, 30)) / 864e5; };
  const fromSerial = s => new Date(Date.UTC(1899, 11, 30) + s * 864e5);
  const eomSerial = s => { const d = fromSerial(s); return serial(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).toISOString().slice(0, 10)); };
  const daysInMonth = s => { const d = fromSerial(s); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); };
  const median = a => { const s = a.filter(isNum).sort((x, y) => x - y); const n = s.length; if (!n) return 0; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };

  const C = {}; ['A', 'E', 'G', 'M', 'P', 'Q', 'S', 'T', 'U', 'V', 'AG', 'BM', 'BO', 'BR', 'BX', 'BY', 'CA', 'CC', 'CE', 'CG', 'CI', 'CK', 'CM', 'CO', 'CQ', 'CW', 'DG', 'DH', 'DL', 'DO', 'DV', 'DW', 'DX', 'EE'].forEach(k => C[k] = CI(k));

  // run date from the PPA header text "Run Date: MM/DD/YYYY hh:mm:ss"  (Analisys!FH2: MID(B4,11,2) month, MID(B4,14,2) day, MID(B4,17,4) year)
  function parseRunDate(txt) {
    const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(txt || '');
    if (!m) return null;
    return serial(m[3] + '-' + m[1] + '-' + m[2]);
  }

  // Factor G row 60: MEDIAN of month-over-month growth for the 4 reference years, per calendar month.
  //   hist = { years: { 2022:[12 monthly merch sales], 2023:[...], 2024:[...], 2025:[...] }, sales2021Dec: number }
  function factorG(hist) {
    const ys = Object.keys(hist.years).map(Number).sort();
    const mom = {}; let prev = hist.dec2021;
    ys.forEach(y => { const a = hist.years[y]; mom[y] = a.map((v, i) => { const p = i === 0 ? prev : a[i - 1]; return p ? v / p - 1 : 0; }); prev = a[11]; });
    return Array.from({ length: 12 }, (_, m) => median(ys.map(y => mom[y][m])));
  }

  function search(hay, needle) { return hay.indexOf(needle.toUpperCase()) >= 0; }

  function productType(l, lists) {
    const raw = ((blank(l[C.P]) ? '' : String(l[C.P])) + ' ' + (blank(l[C.Q]) ? '' : String(l[C.Q]))).toUpperCase();
    const d = ' ' + raw.replace(/[\/\-&().,]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
    const g = ' ' + ((blank(l[C.E]) ? '' : String(l[C.E])) + ' ' + (blank(l[C.G]) ? '' : String(l[C.G]))).toUpperCase() + ' ';
    const cost = num(l[C.BR]);
    const src = { d, g, raw };
    const any = arr => arr.some(([t, v]) => search(src[v], t));
    const main = any(lists.main);
    const accessory = any(lists.accessory) || (cost < 35 && !main);
    const setc = any(lists.setc);
    return accessory ? 'ACCESSORY' : (setc ? 'SET_COMPONENT' : 'MAIN_PRODUCT');
  }

  /* input: { runtext, l3m:[rows from Excel row 10], prof:[[A,EE]...], l30d:[[A,EE,T,U]...] }
     params: { factorMoM:[12], wois:{KEY:{max,avg}}, tier:{map:{'AAA':'A',...}, days:{A,B,C,N}, }, categories:{dept:main}, lists }  */
  function runEngine(input, params, opt) {
    opt = opt || {}; const fix = Object.assign({ gmPoints: true }, opt.fix || {});
    const asof = opt.asof || parseRunDate(input.runtext) || serial(new Date().toISOString().slice(0, 10));
    const month = fromSerial(asof).getUTCMonth() + 1;
    const eom = eomSerial(asof), daysRem = eom - asof + 1, pctRem = daysRem / daysInMonth(asof);
    const f = params.factorMoM;
    const g0 = f[month - 1], g1 = f[month % 12], g2 = f[(month + 1) % 12];
    const L3 = input.l3m.filter(r => !blank(r[C.A]));
    const prof = new Map(), l30 = new Map(), l3idx = new Map();
    input.prof.forEach(r => { if (!blank(r[0])) prof.set(String(r[0]), r[1]); });
    input.l30d.forEach(r => { if (!blank(r[0])) l30.set(String(r[0]), r); });
    L3.forEach(r => l3idx.set(String(r[C.A]), r));

    // group averages of weekly units (DX) — AVERAGEIFS over rows where L3M!DX is not blank
    const gAvg = new Map(), eAvg = new Map(); let allSum = 0, allN = 0;
    L3.forEach(l => { if (blank(l[C.DX])) return; const x = num(l[C.DX]); allSum += x; allN++;
      const g = blank(l[C.G]) ? null : String(l[C.G]).toLowerCase(), e = blank(l[C.E]) ? '' : String(l[C.E]).toLowerCase();
      if (g !== null) { const o = gAvg.get(g) || [0, 0]; o[0] += x; o[1]++; gAvg.set(g, o); } { const o = eAvg.get(e) || [0, 0]; o[0] += x; o[1]++; eAvg.set(e, o); } });
    // NOTE: Excel keys the dept fallback on E for every row with blank G; rows with G use the group.
    const avgAll = allN ? allSum / allN : 0;

    const maxS = Math.max(0, ...L3.map(l => num(l[C.S]))), maxT = Math.max(0, ...L3.map(l => num(l[C.T]))), maxU = Math.max(0, ...L3.map(l => num(l[C.U])));
    const wkey = e => String(blank(e) ? '' : e).trim().slice(0, 20).trim().toUpperCase();
    const woi = k => params.wois[k] || params.wois['OTHERS'] || { max: 0, avg: 0 };
    const td = params.tier.days;
    const out = [];

    L3.forEach(l => {
      const o = {};
      const S = num(l[C.S]), T = num(l[C.T]), U = num(l[C.U]), V = num(l[C.V]), BO = serial(l[C.BO]), BR = num(l[C.BR]), BX = serial(l[C.BX]), BY = serial(l[C.BY]);
      const CA = num(l[C.CA]), CC = num(l[C.CC]), CE = num(l[C.CE]), CG = num(l[C.CG]), CIq = num(l[C.CI]), CK = num(l[C.CK]), CM = num(l[C.CM]), CQ = num(l[C.CQ]);
      const CW = num(l[C.CW]), DG = num(l[C.DG]), DH = num(l[C.DH]), DL = num(l[C.DL]), DO = num(l[C.DO]), DV = num(l[C.DV]), DW = num(l[C.DW]), DX = num(l[C.DX]), AG = num(l[C.AG]);
      const M = blank(l[C.M]) ? '' : String(l[C.M]);
      const key = String(l[C.A]);
      o.A = l[C.A]; o.buyer = blank(l[CI('C')]) ? '' : String(l[CI('C')]); o.dept = blank(l[C.E]) ? '' : String(l[C.E]); o.group = blank(l[C.G]) ? '' : String(l[C.G]); o.vendor = blank(l[CI('I')]) ? '' : String(l[CI('I')]); o.desc = (blank(l[C.P]) ? '' : String(l[C.P])) + (blank(l[C.Q]) ? '' : ' ' + String(l[C.Q])); o.D = M;
      o.S = S; o.T = T; o.U = U; o.V = V; o.BR = BR; o.CW = CW; o.DG = DG; o.DX = DX; o.DV = DV; o.DW = DW; o.DL = DL; o.DO = DO; o.CC = CC; o.CE = CE; o.CG = CG; o.CA = CA; o.CI = CIq; o.CK = CK; o.CM = CM; o.CQ = CQ; o.age = BO ? Math.round(asof - BO) : null; o.lastSold = BX ? Math.round(asof - BX) : null;
      o.EC = DG * BR; o.ED = CW - DH; o.EE = o.ED * BR; o.EF = CC + CE + CG + CIq + CK + CM + num(l[C.CO]);
      // EG New
      const age = asof - BO;
      o.EG = (age <= 60 && ((BY === 0 && age <= 60) || asof - BY <= 30) && (BX === 0 || asof - BX <= 30)) ? 'New' : '';
      // EH / EI / EJ ABC lookups (value of the PPA "EE" Pareto column); fall back to Sls Vol (BM)
      const bm = blank(l[C.BM]) ? '' : String(l[C.BM]);
      const look = v => (v === undefined) ? bm : (blank(v) ? '0' : String(v));
      o.EH = look(l3idx.has(key) ? l3idx.get(key)[C.EE] : undefined);
      o.EI = look(prof.has(key) ? prof.get(key) : undefined);
      o.EJ = look(l30.has(key) ? l30.get(key)[1] : undefined);
      o.EK = o.EJ + o.EH + o.EI;
      o.EL = o.EG === 'New' ? 'N' : (params.tier.map[o.EK] || 'C');
      // WOI
      o.FX = (DX === 0 && CW > 0) ? CW / 10 : (DX > 0 ? CW / DX : 0);
      o.FY = (DX === 0 && DG > 0) ? DG / 10 : (DX > 0 ? DG / DX : 0);
      const wk = wkey(l[C.E]), w = woi(wk);
      o.FZ = w.max;
      o.EM = (o.FX > 2.5 * o.FZ && o.EL === 'A') ? 'B' : (o.FX > 2.5 * o.FZ && o.EL === 'B') ? 'C' : (o.FX > o.FZ && o.EL === 'C') ? 'D' : o.EL;
      // EN sub-ABC
      let ga = 0;
      if (!blank(l[C.G])) { const x = gAvg.get(String(l[C.G]).toLowerCase()); ga = x ? x[0] / x[1] : 0; }
      else { const x = eAvg.get((blank(l[C.E]) ? '' : String(l[C.E])).toLowerCase()); ga = x ? x[0] / x[1] : 0; }
      ga = +ga.toPrecision(14);
      o.EN = o.EG === 'New' ? 'New' : (DX > ga ? 'Top' : (DX < 0.5 * ga ? 'Low' : 'Average'));
      o.EV = DV * daysRem;
      o.EO = DG < o.EV ? 'OOS' : 'IS';
      o.EP = DG + CE < o.EV ? 'OOS' : 'IS';
      o.EQ = (AG + CC) > DV * 45 ? 'OS' : ' ';
      o.ER = o.EQ === 'OS' ? Math.abs(DV * 45 - (AG + CC)) : ' ';
      o.ES = DW === 0 ? '' : (DW >= DV ? 0 : (DV / DW - 1));
      const mx = Math.max(0, DV, DW);
      o.ET = o.EG === 'New' ? mx * td.N : o.EL === 'A' ? mx * td.A : o.EL === 'B' ? mx * td.B : o.EL === 'C' ? mx * td.C : '';
      o.EU = o.ET === '' ? 0 : o.ET * BR;
      o.EW = (DG + CC) - daysRem * DV;
      o.EX = (DG + CC) < o.EV ? Math.abs((DG + CC) - o.EV) : 0;
      o.EY = o.EX * BR;
      o.EZ = o.ET === '' ? '' : Math.max(0, o.ET - (o.EW + CE));
      o.FA = o.EZ === '' ? 0 : o.EZ * BR;
      // COGS projection
      o.FB = DO - U / 3;
      o.FC = DV * 30; o.FD = DL * 30;
      let gm30; { const r = l30.get(key); let q = NaN; if (r) { const t = num(r[2]), u = num(r[3]); q = t === 0 ? NaN : u / t; } if (isNaN(q)) q = T === 0 ? NaN : U / T; gm30 = isNaN(q) ? 0 : q; }
      o.FE = o.FD * (1 - gm30);
      const gr = DO === 0 ? 0 : o.FD / DO - 1;
      o.FF = gr > 1 ? 1 : gr;
      const base = o.FB * o.FF + o.FB;
      o.FG = base <= 0 ? 0 : Math.min(base, o.FE);
      const p = (x, g) => { const v = x * g + x; return v <= 0 ? 0 : v; };
      o.FH = p(o.FG, g0); o.FI = p(o.FH, g1); o.FJ = p(o.FI, g2);
      o.FK = (DG + CC) * BR;
      o.FL = o.FH * pctRem - o.FK;
      o.FM = o.FL < 0 ? 0 : o.FL;
      o.FN = Math.max(0, -o.FL) + CE * BR;
      o.FO = o.FN - o.FI; o.FP = Math.abs(o.FO < 0 ? o.FO : 0);
      o.FQ = Math.max(0, o.FO) + CG * BR; o.FR = o.FQ - o.FJ; o.FS = Math.abs(o.FR < 0 ? o.FR : 0);
      const sb = blank(l[C.DO]) ? o.FD : (DO + o.FD) / 2;
      o.FT = sb * g0 + sb; o.FU = o.FT * g1 + o.FT; o.FV = o.FU * g2 + o.FU;
      o.FW = o.FH === 0 ? 0 : o.FK / o.FH;
      o.GA = mx * 7 * BR * w.avg;
      o.GB = o.FZ - o.FY;
      o.GC = o.GA - o.EC;
      // slow movers
      const ageSku = asof - BO;
      let gd;
      if (M !== 'AB' && ageSku > 365 && o.FY > o.FZ) gd = 'Very Aged Slow Mover';
      else if (M !== 'AB' && ageSku > 180 && o.FY > 0.8 * o.FZ) gd = 'Medium Slow Mover';
      else if (M !== 'AB' && ageSku > 90 && o.FY > 0) gd = 'Early Slow Mover';
      else if (o.FY > 1.5 * o.FZ) gd = DX === 0 ? 'Very Aged Slow Mover' : 'Medium Slow Mover';
      else if (o.FY > o.FZ) gd = DX < 0.5 * avgAll ? 'Medium Slow Mover' : 'Early Slow Mover';
      else gd = 'Not a Slow Moving';
      o.GD = gd;
      o.GE = gd === 'Very Aged Slow Mover' ? (M !== 'AB' ? '\uD83D\uDEA8 Discontinued - Immediate Action' : '\uD83D\uDD34 CRITICAL - High Priority') : gd === 'Medium Slow Mover' ? '\u26A0\uFE0F Watchlist - Monitor' : gd === 'Early Slow Mover' ? '\uD83D\uDFE1 Low Risk - Review' : '\u2705 OK';
      o.GF = (o.FC + DG) === 0 ? '' : o.FC / (o.FC + DG);
      o.GG = S === 0 ? 0 : o.FC / (S / 3);
      o.GH = o.GG > 1.3 ? 'Yes' : 'No';
      o.GI = ((fix.gmPoints ? V > 30 : V > 0.3) && BR > 100) ? 'Yes' : 'No';       // NOTE: V is in percentage points in the PPA export (12.3 = 12.3%) -> threshold 0.3 means 0.3%
      const cd = o.EL === 'C' || o.EL === 'D';
      o.GJ = ((!cd && o.FY >= 2 && o.FY <= 8) || (cd && o.FX >= 2 && o.FX <= 8)) ? 'Yes' : 'No';
      o.GK = ((!cd && DG > 1) || (cd && CW > 1)) ? 'Yes' : 'No';
      o.GL = BR < 30 ? 'Yes' : 'No';
      const lg = gd.toLowerCase();
      o.GM = ((lg.includes('medium') || lg.includes('early') || lg.includes('high')) && num(o.GF) < 0.1) ? 'No' : 'Yes';
      o.GN = o.EN === 'Top' ? 'Yes' : 'No';
      o.GO = ((fix.gmPoints ? V > 30 : V > 0.3) && o.EL !== 'A' && o.EL !== 'B' && o.EL !== 'N' && o.GL === 'No') ? 'Yes' : '';
      o.GP = (o.GG > 1.2 && o.GI === 'Yes' && o.GJ === 'Yes' && o.GK === 'Yes' && o.GM === 'Yes' && o.GL === 'No') ? 'Yes' : '';
      o.GQ = (M !== 'AB' && CW > 0 && (DG - DH > 0 || CW === 1)) ? 'Yes' : '';
      o.GR = (CA + CC + CE + CG + CIq + CK + CM) * BR;
      o.GS = Math.round(100 * (0.45 * (maxS ? S / maxS : 0) + 0.25 * (maxT ? T / maxT : 0) + 0.3 * (maxU ? U / maxU : 0)) * 100) / 100;
      o.GU = (params.categories && params.categories[(blank(l[C.E]) ? '' : String(l[C.E])).trim().toLowerCase()]) || 'UNMAPPED';
      o.GV = params.lists ? productType(l, params.lists) : '';
      o.GW = o.FB * 12;
      o.GX = CQ === 0 ? '' : o.GW / CQ;
      out.push(o);
    });
    // GT rank (RANK.EQ desc)
    const sorted = out.map(o => o.GS).sort((a, b) => b - a);
    const rk = new Map(); sorted.forEach((v, i) => { if (!rk.has(v)) rk.set(v, i + 1); });
    out.forEach(o => o.GT = rk.get(o.GS));
    return { fix, asof, daysRem, pctRem, g: [g0, g1, g2], rows: out };
  }


  /* ---------- CSV loading (PPA "Profit Performance" exports) ---------- */
  function parseCsv(text) {
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else if (ch !== '\r') cur += ch;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  const DATE_RE = /^(\d{2})\/(\d{2})\/(\d{4})$/;
  const NUM_RE = /^-?\d[\d,]*\.?\d*$|^-?\.\d+$/;
  function cell(v, colIdx) {
    if (v === undefined || v === null) return null;
    v = String(v).trim();
    if (v === '') return null;
    const m = DATE_RE.exec(v); if (m) return m[3] + '-' + m[1] + '-' + m[2];
    if (colIdx >= C.S && NUM_RE.test(v)) return +v.replace(/,/g, '');
    return v;
  }
  // returns {runtext, header, rows (with INDEX prepended so Excel column letters apply), totals}
  function readPPA(text) {
    const all = parseCsv(text);
    const hi = all.findIndex(r => r[0] === 'Buyer#');
    if (hi < 0) throw new Error('This file does not look like a PPA Profit Performance export (header "Buyer#" not found).');
    const pre = all.slice(0, hi).map(r => r[0] || '');
    const runtext = pre.find(x => /Run Date:/i.test(x)) || '';
    const header = ['INDEX'].concat(all[hi]);
    const rows = [], totals = null;
    let tot = null;
    for (let i = hi + 1; i < all.length; i++) {
      const r = all[i]; if (!r.length || (r.length === 1 && r[0] === '')) continue;
      const sku = (r[10] || '').trim();            // CSV col K = SKU  (Excel L)
      if (!sku) continue;
      if (/^\d(\.\d+)?E\+\d+$/i.test(sku)) throw new Error('The SKU column came through in scientific notation (e.g. ' + sku + '), so digits were lost. This happens when the CSV is re-saved from Excel. Upload the original CSV exported from Infinity (you can delete the top rows in a text editor, not in Excel).');
      if (/^Totl/i.test(r[0] || '') || /^Totals/i.test(r[4] || '')) { tot = r; continue; }
      const out = [sku].concat(r.map((v, j) => cell(v, j + 1)));
      while (out.length < CI('EE') + 1) out.push(null);
      rows.push(out);
    }
    return { runtext, header, rows, tot, pre };
  }
  // cumulative-share Pareto class (A <=24%, B <=50%, C rest) of rows sorted desc by column `m` — matches the workbook's EE column
  function pareto(rows, m, cuts) {
    cuts = cuts || [0.24, 0.5];
    const vals = rows.map(r => typeof r[m] === 'number' ? r[m] : null);
    const tot = vals.reduce((s, v) => s + (v || 0), 0);
    const idx = rows.map((_, i) => i).sort((a, b) => (vals[b] === null ? -1e18 : vals[b]) - (vals[a] === null ? -1e18 : vals[a]) || a - b);
    const cls = new Array(rows.length); let cum = 0;
    idx.forEach(i => { cum += tot ? (vals[i] || 0) / tot : 0; cls[i] = cum <= cuts[0] ? 'A' : cum <= cuts[1] ? 'B' : 'C'; });
    return cls;
  }
  function prepareInputs(l3mText, l30dText) {
    const a = readPPA(l3mText), b = readPPA(l30dText);
    const T = C.T, U = C.U, EE = C.EE;
    const cT = pareto(a.rows, T), cU = pareto(a.rows, U);
    a.rows.forEach((r, i) => { r[EE] = cT[i]; });
    const c30 = pareto(b.rows, T);
    const warn = [];
    const rd1 = parseRunDate(a.runtext), rd2 = parseRunDate(b.runtext);
    if (!rd1) warn.push('Run date not found in the L3M file header.');
    if (rd1 && rd2 && rd1 !== rd2) warn.push('The L3M and L30D files have different run dates (' + a.runtext.trim() + ' vs ' + b.runtext.trim() + '). Load both from the same day.');
    const mm = (a.header[C.CC] || '').slice(0, 3).toUpperCase();
    if (rd1) { const mon = fromSerial(rd1).toUTCString().slice(8, 11).toUpperCase(); if (mm !== mon) warn.push('CHECK: the first on-order month column is "' + a.header[C.CC] + '" but the run date is in ' + mon + '. Review the PPA export.'); }
    const layoutBad = [[C.BR, 'Unit Cost'], [C.DX, 'Avg Wkly # Sls (Last 3 mths)'], [C.DV, 'Avg Daily # Sls (Last 30 days)'], [C.CQ, 'Total OH Cost'], [C.T, 'Sales $'], [C.BO, 'SKU Created']].filter(([i, n]) => a.header[i] !== n);
    if (layoutBad.length) warn.push('The L3M column layout changed (' + layoutBad.map(x => x[1]).join(', ') + ' not where expected).');
    if (b.header[C.DL] !== 'Avg Daily $ Sls (Last 30 days)') warn.push('The L30D column layout changed.');
    return { runtext: a.runtext, header: a.header, l3m: a.rows, prof: a.rows.map((r, i) => [r[0], cU[i]]), l30d: b.rows.map((r, i) => [r[0], c30[i], r[T], r[U]]), warn };
  }


  /* ---------- compact snapshot (what gets stored): only the columns the engine reads ---------- */
  const NEED = ['A', 'C', 'E', 'G', 'I', 'M', 'P', 'Q', 'S', 'T', 'U', 'V', 'AG', 'BM', 'BO', 'BR', 'BX', 'BY', 'CA', 'CC', 'CE', 'CG', 'CI', 'CK', 'CM', 'CO', 'CQ', 'CW', 'DG', 'DH', 'DL', 'DO', 'DV', 'DW', 'DX', 'EE'];
  function compact(prep) {
    const idx = NEED.map(CI), l30 = new Map(prep.l30d.map(r => [String(r[0]), r])), pf = new Map(prep.prof.map(r => [String(r[0]), r[1]]));
    const r4 = v => typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v;
    return { v: 1, runtext: prep.runtext, warn: prep.warn || [], hdrCC: prep.header ? prep.header[C.CC] : null, need: NEED,
      rows: prep.l3m.map(r => idx.map(i => r4(r[i] === undefined ? null : r[i]))),
      prof: prep.l3m.map(r => pf.has(String(r[0])) ? pf.get(String(r[0])) : null),
      l30: prep.l3m.map(r => { const x = l30.get(String(r[0])); return x ? [x[1], r4(x[2]), r4(x[3])] : null; }) };
  }
  function expand(pl) {
    const idx = pl.need.map(CI);
    const l3m = pl.rows.map(a => { const r = new Array(CI('EE') + 1).fill(null); idx.forEach((i, k) => r[i] = a[k]); return r; });
    const prof = [], l30d = [];
    l3m.forEach((r, i) => { prof.push([r[0], pl.prof[i]]); if (pl.l30[i]) l30d.push([r[0], pl.l30[i][0], pl.l30[i][1], pl.l30[i][2]]); });
    return { runtext: pl.runtext, l3m, prof, l30d, warn: pl.warn };
  }

  const api = { compact, expand, prepareInputs, readPPA, parseCsv, pareto, runEngine, factorG, parseRunDate, serial, productType, CI };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BudgetEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
