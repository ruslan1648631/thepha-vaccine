/**
 * VCC Daily 09:00 AM DTP Outbreak Telegram Alert
 * ส่งสรุปผลการติดตามวัคซีนคอตีบไอกรน แยกสถานพยาบาล (เป้าหมาย / ผลงาน แยกเข็ม + Zero Dose)
 * เข้า Telegram อัตโนมัติทุกวัน เวลา 09:00 น. (UTC+7)
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://ioaclozxoinkbrnbtley.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlvYWNsb3p4b2lua2JybmJ0bGV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI1NDk4NTUsImV4cCI6MjEwODEyNTg1NX0.xY3PVsmdqX2H3M2wvVsbAYgEoHVwuhFwy3Vagx76naM';
const TG_BOT_TOKEN = process.env.TG_BOT_TOKEN || '';
if (!TG_BOT_TOKEN) {
  throw new Error('Missing TG_BOT_TOKEN environment variable (set in GitHub Secrets: DTP_TG_BOT_TOKEN)');
}
const TG_CHAT_ID = process.env.TG_CHAT_ID || '-5333140982';

const HEALTH_FACILITIES = {
  '09491': 'รพ.สต.ตูหยง',
  '09492': 'รพ.สต.ตาแปด',
  '09493': 'รพ.สต.เกาะสะบ้า',
  '09494': 'รพ.สต.ลำไพล',
  '09495': 'รพ.สต.ท่าไทร',
  '09496': 'รพ.สต.ท่าม่วง',
  '09497': 'รพ.สต.พรุชิง',
  '09498': 'รพ.สต.วังใหญ่',
  '09499': 'รพ.สต.สะกอม',
  '09500': 'รพ.สต.ท่าแมงลัก',
  '11915': 'รพ.สต.ทุ่งโดน',
  '15107': 'PCU2',
  '15109': 'PCU1'
};

const DTP_ALIASES = {
  dtp1: ['DTP+HB+Hib1', 'dtp+hb+hib1', 'DTP-HB-Hib1', 'dtp-hb-hib1', 'DTP-HB1', 'dtp-hb1', 'dtphbhib1', 'dtphb1', 'DTP1', 'dtp1'],
  dtp2: ['DTP+HB+Hib2', 'dtp+hb+hib2', 'DTP-HB-Hib2', 'dtp-hb-hib2', 'DTP-HB2', 'dtp-hb2', 'dtphbhib2', 'dtphb2', 'DTP2', 'dtp2'],
  dtp3: ['DTP+HB+Hib3', 'dtp+hb+hib3', 'DTP-HB-Hib3', 'dtp-hb-hib3', 'DTP-HB3', 'dtp-hb3', 'dtphbhib3', 'dtphb3', 'DTP3', 'dtp3'],
  dtp4: ['DTP4', 'dtp4', 'dtphb4', 'dtp+hb+hib4'],
  dtp5: ['DTP5', 'dtp5']
};

async function fetchAll(table, select = '*', extraQuery = '') {
  const all = [];
  const PAGE = 1000;
  let from = 0;
  while (true) {
    const sep = extraQuery ? '&' : '';
    const url = `${SUPABASE_URL}/rest/v1/${table}?select=${encodeURIComponent(select)}${sep}${extraQuery}`;
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        Range: `${from}-${from + PAGE - 1}`
      }
    });
    if (!res.ok) throw new Error(`Supabase fetch ${table} error: ${res.status} ${await res.text()}`);
    const rows = await res.json();
    all.push(...rows);
    if (rows.length < PAGE) break;
    from += PAGE;
  }
  return all;
}

function calcAgeMonths(dobRaw) {
  if (!dobRaw || dobRaw === '-') return -1;
  const s = String(dobRaw).trim();
  let bd = null;
  const dm = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dm) {
    let y = parseInt(dm[3], 10);
    if (y > 2400) y -= 543;
    bd = new Date(y, parseInt(dm[2], 10) - 1, parseInt(dm[1], 10));
  } else {
    const iso = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
    if (iso) {
      let y = parseInt(iso[1], 10);
      if (y > 2400) y -= 543;
      bd = new Date(y, parseInt(iso[2], 10) - 1, parseInt(iso[3], 10));
    } else {
      bd = new Date(s);
    }
  }
  if (!bd || isNaN(bd.getTime())) return -1;
  const bkkNow = new Date(Date.now() + 7 * 3600 * 1000);
  let m = (bkkNow.getUTCFullYear() - bd.getFullYear()) * 12 + (bkkNow.getUTCMonth() - bd.getMonth());
  if (bkkNow.getUTCDate() < bd.getDate()) m--;
  return m;
}

function parseAgeStrToMonths(ageStr) {
  if (!ageStr || ageStr === '-') return -1;
  const s = String(ageStr).trim();
  const ym = s.match(/(\d+)\s*ปี/);
  const mm = s.match(/(\d+)\s*เดือน/);
  if (ym || mm) {
    return (ym ? parseInt(ym[1], 10) * 12 : 0) + (mm ? parseInt(mm[1], 10) : 0);
  }
  return -1;
}

function hasVaccine(row, aliases) {
  const keys = Object.keys(row || {});
  const norm = s => String(s || '').toLowerCase().replace(/[-\s_.+]/g, '');
  const targets = aliases.map(norm);
  for (const k of keys) {
    const nk = norm(k);
    if (targets.some(t => nk === t || (t.length >= 4 && nk.includes(t)) || (nk.length >= 4 && t.includes(nk)))) {
      const v = row[k];
      if (v !== null && v !== undefined) {
        const sv = String(v).trim();
        if (sv && sv !== '-' && sv !== '0' && sv.toLowerCase() !== 'null' && sv.toLowerCase() !== 'false') {
          return true;
        }
      }
    }
  }
  return false;
}

function getThaiTodayStr() {
  const bkk = new Date(Date.now() + 7 * 3600 * 1000);
  const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  return `${bkk.getUTCDate()} ${months[bkk.getUTCMonth()]} ${bkk.getUTCFullYear() + 543}`;
}

function buildTableHtml(grand, facList, thaiDate, pct) {
  const badgeStyle = (p) => {
    const n = Number(p);
    if (n >= 90) return 'background:#dcfce7;color:#15803d;';
    if (n >= 80) return 'background:#fef3c7;color:#b45309;';
    return 'background:#fee2e2;color:#b91c1c;';
  };
  const renderRow = (r, isTotal) => {
    const cov = pct(r.complete, r.targetEval);
    const bg = isTotal ? '#f1f5f9' : '#ffffff';
    const fw = isTotal ? '700' : '500';
    const dCols = ['dtp1', 'dtp2', 'dtp3', 'dtp4', 'dtp5'].map(k => {
      const d = r.doses[k];
      const dp = pct(d.a, d.t);
      return `
        <td style="color:#64748b;border-left:1px solid #e2e8f0;">${d.t.toLocaleString()}</td>
        <td style="font-weight:700;color:#0f172a;">${d.a.toLocaleString()}</td>
        <td>${d.t > 0 ? `<span style="padding:2px 6px;border-radius:6px;font-size:11px;font-weight:700;${badgeStyle(dp)}">${dp}%</span>` : '-'}</td>
      `;
    }).join('');
    return `
      <tr style="background:${bg};font-weight:${fw};border-top:1px solid #e2e8f0;">
        <td style="text-align:left;padding:8px 12px;white-space:nowrap;">${isTotal ? 'รวมทั้งหมด' : `${r.code} : ${r.name}`}</td>
        <td>${r.total.toLocaleString()}</td>
        <td style="color:${r.zeroDose > 0 ? '#991b1b' : '#64748b'};font-weight:700;">${r.zeroDose.toLocaleString()}</td>
        ${dCols}
        <td style="border-left:1px solid #e2e8f0;">${r.complete.toLocaleString()}/${r.targetEval.toLocaleString()}</td>
        <td><span style="padding:3px 8px;border-radius:8px;font-weight:700;${badgeStyle(cov)}">${cov}%</span></td>
      </tr>`;
  };

  return `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Kanit:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 20px;
    background: #f8fafc;
    font-family: 'Kanit', 'Noto Sans Thai', 'Loma', 'Garuda', 'Tlwg Typo', sans-serif;
    color: #0f172a;
    width: 1440px;
  }
  .card {
    background: #ffffff;
    border-radius: 14px;
    border: 1px solid #cbd5e1;
    overflow: hidden;
    box-shadow: 0 4px 16px rgba(15,23,42,0.08);
  }
  .header {
    background: linear-gradient(135deg, #0F4C81 0%, #0D9488 100%);
    color: #ffffff;
    padding: 16px 22px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .header h1 { margin: 0; font-size: 20px; font-weight: 700; }
  .header p { margin: 4px 0 0 0; font-size: 13px; opacity: 0.92; }
  .kpis {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 10px;
    padding: 14px 20px;
    background: #f8fafc;
    border-bottom: 1px solid #e2e8f0;
  }
  .kpi {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 10px 12px;
  }
  .kpi-lbl { font-size: 11.5px; color: #64748b; font-weight: 600; }
  .kpi-val { font-size: 20px; font-weight: 700; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; font-size: 12.5px; text-align: right; }
  th, td { padding: 7px 6px; }
  .th-main th { background: #0F4C81; color: #fff; text-align: center; font-weight: 700; }
  .th-sub th { background: #1e3a5f; color: #e2e8f0; text-align: center; font-size: 11px; }
  .footer {
    padding: 10px 20px;
    font-size: 12px;
    color: #475569;
    background: #f8fafc;
    border-top: 1px solid #e2e8f0;
    display: flex;
    justify-content: space-between;
  }
</style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div>
        <h1>สรุปผลการติดตามวัคซีนคอตีบไอกรน (DTP Outbreak Response) อำเภอเทพา</h1>
        <p>เป้าหมาย / ผลงาน แยกรายเข็ม (DTP1–DTP5) และ Zero Dose แยกตามสถานพยาบาล</p>
      </div>
      <div style="text-align:right;font-size:13px;font-weight:700;">
        ประจำวันที่ ${thaiDate}<br>เวลา 09:00 น.
      </div>
    </div>
    <div class="kpis">
      <div class="kpi" style="border-left:4px solid #0284c7;"><div class="kpi-lbl">เป้าหมายทั้งหมด</div><div class="kpi-val">${grand.total.toLocaleString()} คน</div></div>
      <div class="kpi" style="border-left:4px solid #dc2626;background:#fef2f2;"><div class="kpi-lbl" style="color:#991b1b;">Zero Dose (0 เข็ม)</div><div class="kpi-val" style="color:#991b1b;">${grand.zeroDose.toLocaleString()} คน</div></div>
      <div class="kpi" style="border-left:4px solid #ef4444;"><div class="kpi-lbl">ขาดวัคซีน (เร่งรัด)</div><div class="kpi-val" style="color:#dc2626;">${grand.missed.toLocaleString()} คน</div></div>
      <div class="kpi" style="border-left:4px solid #10b981;"><div class="kpi-lbl">ครบตามเกณฑ์อายุ</div><div class="kpi-val" style="color:#047857;">${grand.complete.toLocaleString()} คน</div></div>
      <div class="kpi" style="border-left:4px solid #f59e0b;"><div class="kpi-lbl">ปฏิเสธวัคซีน</div><div class="kpi-val" style="color:#b45309;">${grand.refused.toLocaleString()} คน</div></div>
      <div class="kpi" style="border-left:4px solid #6366f1;"><div class="kpi-lbl">ความครอบคลุมรวม</div><div class="kpi-val" style="color:#4338ca;">${pct(grand.complete, grand.targetEval)}%</div></div>
    </div>
    <table>
      <thead>
        <tr class="th-main">
          <th rowspan="2" style="text-align:left;padding-left:12px;min-width:205px;">สถานพยาบาล</th>
          <th rowspan="2">เป้าหมาย<br>ทั้งหมด</th>
          <th rowspan="2" style="background:#991b1b;">Zero<br>Dose</th>
          <th colspan="3" style="background:#fef2f2;color:#b91c1c;">DTP1 (2ด.)</th>
          <th colspan="3" style="background:#fff7ed;color:#c2410c;">DTP2 (4ด.)</th>
          <th colspan="3" style="background:#fefce8;color:#a16207;">DTP3 (6ด.)</th>
          <th colspan="3" style="background:#faf5ff;color:#6d28d9;">DTP4 (18ด.)</th>
          <th colspan="3" style="background:#f0f9ff;color:#0369a1;">DTP5 (4ปี)</th>
          <th rowspan="2">ครบเกณฑ์<br>(ได้/เป้า)</th>
          <th rowspan="2">รวม (%)</th>
        </tr>
        <tr class="th-sub">
          <th>เป้า</th><th>ได้</th><th>%</th>
          <th>เป้า</th><th>ได้</th><th>%</th>
          <th>เป้า</th><th>ได้</th><th>%</th>
          <th>เป้า</th><th>ได้</th><th>%</th>
          <th>เป้า</th><th>ได้</th><th>%</th>
        </tr>
      </thead>
      <tbody>
        ${facList.map(r => renderRow(r, false)).join('')}
        ${renderRow(grand, true)}
      </tbody>
    </table>
    <div class="footer">
      <span>ระบบติดตามวัคซีนเด็ก 0–5 ปี (VCC Thepha) • เกณฑ์เป้าหมาย &ge; 90% (เขียว) | 80–89.9% (เหลือง) | &lt; 80% (แดง)</span>
      <span>ข้อมูลตรงจากฐานข้อมูลกลาง</span>
    </div>
  </div>
</body>
</html>`;
}

function renderTablePngWithChrome(htmlContent) {
  const htmlPath = path.join('/tmp', 'dtp_table_report.html');
  const pngPath = path.join('/tmp', 'dtp_table_report.png');
  fs.writeFileSync(htmlPath, htmlContent, 'utf8');
  const chromeBins = ['google-chrome', 'chromium-browser', 'chromium'];
  for (const bin of chromeBins) {
    try {
      execFileSync(bin, [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--hide-scrollbars',
        '--virtual-time-budget=3000',
        `--screenshot=${pngPath}`,
        '--window-size=1480,1150',
        `file://${htmlPath}`
      ], { stdio: 'pipe', timeout: 25000 });
      if (fs.existsSync(pngPath)) return pngPath;
    } catch (e) {}
  }
  return null;
}

async function sendTelegramPhoto(pngPath, caption) {
  const buf = fs.readFileSync(pngPath);
  const form = new FormData();
  form.append('chat_id', TG_CHAT_ID);
  form.append('photo', new Blob([buf], { type: 'image/png' }), 'dtp_summary_thepha.png');
  form.append('caption', caption);
  form.append('parse_mode', 'HTML');
  const res = await fetch(`https://api.telegram.org/bot${TG_BOT_TOKEN}/sendPhoto`, {
    method: 'POST',
    body: form
  });
  const json = await res.json();
  if (!json.ok) throw new Error('Telegram sendPhoto failed: ' + JSON.stringify(json));
  return json;
}

async function sendTelegramMessage(text) {
  const MAX_LEN = 3900;
  const chunks = [];
  if (text.length <= MAX_LEN) {
    chunks.push(text);
  } else {
    const lines = text.split('\n');
    let cur = '';
    for (const line of lines) {
      if ((cur + '\n' + line).length > MAX_LEN && cur.length > 0) {
        chunks.push(cur);
        cur = line;
      } else {
        cur = cur ? cur + '\n' + line : line;
      }
    }
    if (cur) chunks.push(cur);
  }
  for (const chunk of chunks) {
    const res = await fetch(`https://api.telegram.org/bot${TG_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TG_CHAT_ID,
        text: chunk,
        parse_mode: 'HTML',
        disable_web_page_preview: true
      })
    });
    const json = await res.json();
    if (!json.ok) throw new Error('Telegram sendMessage failed: ' + JSON.stringify(json));
  }
}

async function main() {
  console.log('Fetching data from Supabase...');
  const [allDataRows, trackingRows] = await Promise.all([
    fetchAll('data', '*'),
    fetchAll('VCC_tracking', 'ChildId,ChildName,Status,Timestamp', 'order=Timestamp.asc').catch(err => {
      console.warn('Warning fetching VCC_tracking:', err.message);
      return [];
    })
  ]);
  const rawChildren = allDataRows.filter(r => Number(r.type) === 1 || Number(r.type) === 3);
  console.log(`Fetched ${allDataRows.length} rows, ${rawChildren.length} in-area children.`);

  // Build latest refused set from VCC_tracking
  const latestMap = new Map();
  for (const t of trackingRows) {
    const st = String(t.Status || '').trim();
    if (!st || st === '-') continue;
    if (t.ChildId && String(t.ChildId) !== '0') latestMap.set('ID_' + String(t.ChildId).trim(), st);
    if (t.ChildName && t.ChildName !== '-') latestMap.set('NAME_' + String(t.ChildName).trim(), st);
  }
  const refusedSet = new Set();
  latestMap.forEach((st, key) => {
    if (st === 'ปฏิเสธวัคซีน' || st === 'ปฏิเสธ') {
      refusedSet.add(key.replace(/^(ID_|NAME_)/, ''));
    }
  });

  // Use exact same in-area child set as Public Dashboard (excluding 00860 and 11390)
  const makeRow = (code, name) => ({
    code, name, total: 0, targetEval: 0, complete: 0, missed: 0, refused: 0, notDue: 0, zeroDose: 0,
    doses: { dtp1: { t: 0, a: 0 }, dtp2: { t: 0, a: 0 }, dtp3: { t: 0, a: 0 }, dtp4: { t: 0, a: 0 }, dtp5: { t: 0, a: 0 } }
  });

  const facMap = new Map();
  Object.keys(HEALTH_FACILITIES).forEach(c => facMap.set(c, makeRow(c, HEALTH_FACILITIES[c])));
  const grand = makeRow('TOTAL', 'รวมทั้งหมด');

  for (const row of rawChildren) {
    const fCode = String(row.hcode || '').trim().padStart(5, '0');
    if (!fCode || fCode === '00860' || fCode === '11390' || !HEALTH_FACILITIES[fCode]) continue;
    const fac = facMap.get(fCode);

    const cid = String(row.CID || row.cid || '').replace(/\D/g, '').trim();
    const hn = String(row.HN || row.hn || '').trim();
    const fname = String(row.fullname || '').trim();
    const isRefused = (cid && refusedSet.has(cid)) || (hn && refusedSet.has(hn)) || (fname && refusedSet.has(fname));

    let ageM = calcAgeMonths(row.DOB || row.dob || row.birthdate);
    if (ageM < 0 && (row['อายุ'] || row.age)) {
      ageM = parseAgeStrToMonths(row['อายุ'] || row.age);
    }

    const g1 = hasVaccine(row, DTP_ALIASES.dtp1);
    const g2 = hasVaccine(row, DTP_ALIASES.dtp2);
    const g3 = hasVaccine(row, DTP_ALIASES.dtp3);
    const g4 = hasVaccine(row, DTP_ALIASES.dtp4);
    const g5 = hasVaccine(row, DTP_ALIASES.dtp5);
    const d1Due = ageM >= 2, d2Due = ageM >= 4, d3Due = ageM >= 6, d4Due = ageM >= 18, d5Due = ageM >= 48;
    const allDueDone = (!d1Due || g1) && (!d2Due || g2) && (!d3Due || g3) && (!d4Due || g4) && (!d5Due || g5);
    const isZero = d1Due && !g1 && !g2 && !g3 && !g4 && !g5;

    for (const tgt of [fac, grand]) {
      tgt.total++;
      if (!d1Due) {
        tgt.notDue++;
      } else {
        tgt.targetEval++;
        if (isRefused) tgt.refused++;
        else if (allDueDone) tgt.complete++;
        else tgt.missed++;
        if (isZero) tgt.zeroDose++;
        tgt.doses.dtp1.t++; if (g1) tgt.doses.dtp1.a++;
      }
      if (d2Due) { tgt.doses.dtp2.t++; if (g2) tgt.doses.dtp2.a++; }
      if (d3Due) { tgt.doses.dtp3.t++; if (g3) tgt.doses.dtp3.a++; }
      if (d4Due) { tgt.doses.dtp4.t++; if (g4) tgt.doses.dtp4.a++; }
      if (d5Due) { tgt.doses.dtp5.t++; if (g5) tgt.doses.dtp5.a++; }
    }
  }

  const pct = (a, t) => t > 0 ? ((a / t) * 100).toFixed(1) : '0.0';
  const thaiDate = getThaiTodayStr();
  const facList = Array.from(facMap.values()).sort((a, b) => a.code.localeCompare(b.code));

  const caption =
    `🚨 <b>สรุปผลการติดตามวัคซีนคอตีบไอกรน (DTP Outbreak Response) อ.เทพา</b>\n` +
    `🗓 ประจำวันที่ <b>${thaiDate}</b> เวลา 09:00 น.\n` +
    `📊 เป้าหมายทั้งหมด: <b>${grand.total.toLocaleString()}</b> คน | ครบเกณฑ์: <b>${grand.complete.toLocaleString()}/${grand.targetEval.toLocaleString()}</b> (<b>${pct(grand.complete, grand.targetEval)}%</b>)\n` +
    `⚠️ ขาดเร่งรัด: <b>${grand.missed.toLocaleString()}</b> คน | ปฏิเสธ: <b>${grand.refused.toLocaleString()}</b> คน | 🅾️ Zero Dose: <b>${grand.zeroDose.toLocaleString()}</b> คน`;

  // สร้างภาพตาราง HTML -> PNG เพื่อส่งเข้า Telegram ให้ผู้บริหารดูง่าย
  const html = buildTableHtml(grand, facList, thaiDate, pct);
  const pngPath = renderTablePngWithChrome(html);
  if (pngPath) {
    try {
      await sendTelegramPhoto(pngPath, caption);
      console.log('✅ Sent daily DTP Telegram TABLE IMAGE successfully!');
      return;
    } catch (photoErr) {
      console.warn('sendTelegramPhoto failed, falling back to text summary:', photoErr.message);
    }
  }

  // Fallback หากไม่พบ Chrome/Chromium หรือส่งภาพไม่สำเร็จ ให้ส่งข้อความสรุปแทน
  console.warn('Falling back to text summary.');
  await sendTelegramMessage(caption);
  console.log('✅ Sent daily DTP Telegram fallback summary!');
}

main().catch(err => {
  console.error('❌ Error:', err);
  process.exit(1);
});
