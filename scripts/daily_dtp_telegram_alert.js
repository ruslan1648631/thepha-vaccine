/**
 * VCC Daily 09:00 AM DTP Outbreak Telegram Alert
 * ส่งสรุปผลการติดตามวัคซีนคอตีบไอกรน แยกสถานพยาบาล (เป้าหมาย / ผลงาน แยกเข็ม + Zero Dose)
 * เข้า Telegram อัตโนมัติทุกวัน เวลา 09:00 น. (UTC+7)
 */

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://ioaclozxoinkbrnbtley.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlvYWNsb3p4b2lua2JybmJ0bGV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI1NDk4NTUsImV4cCI6MjEwODEyNTg1NX0.xY3PVsmdqX2H3M2wvVsbAYgEoHVwuhFwy3Vagx76naM';
const TG_BOT_TOKEN = process.env.TG_BOT_TOKEN || '8758808567:AAFoP_pRaWcZkWILgPTlHFYXwpwZP2OW1B4';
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

function hasVaccine(row, aliases) {
  const keys = Object.keys(row || {});
  const norm = s => String(s || '').toLowerCase().replace(/[-\s_.+]/g, '');
  const targets = aliases.map(norm);
  for (const k of keys) {
    const nk = norm(k);
    if (targets.some(t => nk === t || (t.length >= 4 && nk.includes(t)))) {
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

  // Deduplicate children by CID or hcode_HN
  const dedup = new Map();
  for (const r of rawChildren) {
    const hc = String(r.hcode || '').trim().padStart(5, '0');
    if (hc === '00860' || hc === '11390') continue;
    const cid = String(r.CID || r.cid || '').replace(/\D/g, '').trim();
    const hn = String(r.HN || r.hn || '').trim();
    const key = cid.length >= 13 ? cid : (hc && hn && hn !== '-' ? `${hc}_${hn}` : `${r.fullname || ''}_${r.DOB || ''}`);
    if (!dedup.has(key)) dedup.set(key, { ...r });
  }

  const makeRow = (code, name) => ({
    code, name, total: 0, targetEval: 0, complete: 0, missed: 0, refused: 0, notDue: 0, zeroDose: 0,
    doses: { dtp1: { t: 0, a: 0 }, dtp2: { t: 0, a: 0 }, dtp3: { t: 0, a: 0 }, dtp4: { t: 0, a: 0 }, dtp5: { t: 0, a: 0 } }
  });

  const facMap = new Map();
  Object.keys(HEALTH_FACILITIES).forEach(c => facMap.set(c, makeRow(c, HEALTH_FACILITIES[c])));
  const grand = makeRow('TOTAL', 'รวมทั้งหมด');

  for (const row of dedup.values()) {
    const fCode = String(row.hcode || '').trim().padStart(5, '0');
    if (!fCode || fCode === '00860' || fCode === '11390' || !HEALTH_FACILITIES[fCode]) continue;
    const fac = facMap.get(fCode);

    const cid = String(row.CID || row.cid || '').replace(/\D/g, '').trim();
    const hn = String(row.HN || row.hn || '').trim();
    const fname = String(row.fullname || '').trim();
    const isRefused = (cid && refusedSet.has(cid)) || (hn && refusedSet.has(hn)) || (fname && refusedSet.has(fname));

    const ageM = calcAgeMonths(row.DOB || row.dob || row.birthdate);
    if (ageM < 0 || ageM >= 72) continue; // เด็ก 0-5 ปี (< 72 เดือน)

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

  let msg = `🚨 <b>สรุปผลการติดตามวัคซีนคอตีบไอกรน (DTP Outbreak Response)</b>\n`;
  msg += `📍 <b>อำเภอเทพา จังหวัดสงขลา</b>\n`;
  msg += `🗓 ประจำวันที่ <b>${thaiDate}</b> เวลา 09:00 น.\n`;
  msg += `─────────────────────────\n`;
  msg += `📊 <b>ภาพรวมทั้งอำเภอ (เป้าหมาย/ผลงาน):</b>\n`;
  msg += `• เป้าหมายทั้งหมด: <b>${grand.total.toLocaleString()}</b> คน (ถึงเกณฑ์ <b>${grand.targetEval.toLocaleString()}</b>)\n`;
  msg += `• ครบเกณฑ์อายุ: <b>${grand.complete.toLocaleString()}</b> คน (<b>${pct(grand.complete, grand.targetEval)}%</b>)\n`;
  msg += `• ขาดวัคซีนเร่งรัด: <b>${grand.missed.toLocaleString()}</b> คน | ปฏิเสธ: <b>${grand.refused.toLocaleString()}</b> คน\n`;
  msg += `• 🅾️ <b>Zero Dose (ไม่เคยได้สักเข็ม): ${grand.zeroDose.toLocaleString()} คน</b>\n\n`;
  msg += `💉 <b>ผลงาน/เป้าหมาย แยกรายเข็ม:</b>\n`;
  msg += `• DTP1: <b>${grand.doses.dtp1.a.toLocaleString()}/${grand.doses.dtp1.t.toLocaleString()}</b> (${pct(grand.doses.dtp1.a, grand.doses.dtp1.t)}%)\n`;
  msg += `• DTP2: <b>${grand.doses.dtp2.a.toLocaleString()}/${grand.doses.dtp2.t.toLocaleString()}</b> (${pct(grand.doses.dtp2.a, grand.doses.dtp2.t)}%)\n`;
  msg += `• DTP3: <b>${grand.doses.dtp3.a.toLocaleString()}/${grand.doses.dtp3.t.toLocaleString()}</b> (${pct(grand.doses.dtp3.a, grand.doses.dtp3.t)}%)\n`;
  msg += `• DTP4: <b>${grand.doses.dtp4.a.toLocaleString()}/${grand.doses.dtp4.t.toLocaleString()}</b> (${pct(grand.doses.dtp4.a, grand.doses.dtp4.t)}%)\n`;
  msg += `• DTP5: <b>${grand.doses.dtp5.a.toLocaleString()}/${grand.doses.dtp5.t.toLocaleString()}</b> (${pct(grand.doses.dtp5.a, grand.doses.dtp5.t)}%)\n`;
  msg += `─────────────────────────\n`;
  msg += `🏥 <b>แยกสถานพยาบาล (ผลงาน/เป้า รายเข็ม):</b>\n`;

  const facList = Array.from(facMap.values()).sort((a, b) => a.code.localeCompare(b.code));
  for (const f of facList) {
    const fCov = pct(f.complete, f.targetEval);
    const icon = Number(fCov) >= 90 ? '🟢' : (Number(fCov) >= 80 ? '🟡' : '🔴');
    msg += `${icon} <b>${f.code} ${f.name}</b> — รวม <b>${fCov}%</b> (Zero: <b>${f.zeroDose}</b>)\n`;
    msg += `   D1:${f.doses.dtp1.a}/${f.doses.dtp1.t}(${pct(f.doses.dtp1.a, f.doses.dtp1.t)}%) D2:${f.doses.dtp2.a}/${f.doses.dtp2.t}(${pct(f.doses.dtp2.a, f.doses.dtp2.t)}%) D3:${f.doses.dtp3.a}/${f.doses.dtp3.t}(${pct(f.doses.dtp3.a, f.doses.dtp3.t)}%) D4:${f.doses.dtp4.a}/${f.doses.dtp4.t}(${pct(f.doses.dtp4.a, f.doses.dtp4.t)}%) D5:${f.doses.dtp5.a}/${f.doses.dtp5.t}(${pct(f.doses.dtp5.a, f.doses.dtp5.t)}%)\n`;
  }

  msg += `─────────────────────────\n`;
  msg += `<i>ส่งอัตโนมัติทุกวัน 09:00 น. • VCC อำเภอเทพา</i>`;

  await sendTelegramMessage(msg);
  console.log('✅ Sent daily DTP Telegram report successfully!');
}

main().catch(err => {
  console.error('❌ Error:', err);
  process.exit(1);
});
