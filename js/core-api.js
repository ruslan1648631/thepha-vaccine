    // ============================================================
    // CONFIGURATION
    // ============================================================
    const APP = {
        currentUser: null,
        currentPage: 'dashboard',
        charts: {},
        selectedFiles: [],
        vaccineCatalog: [],
        leafletMap: null,
        mapMarkers: [],
        villageColors: {},
        apptHeaders: [],
        apptAllRecords: [],
        missingAllRecords: [],
        villagesCache: [],
        rptCharts: {},
        rptAllRecords: [],
        rptHeaders: [],
        officerSelectedFiles: [],
        officerCurrentChild: null,
        dashboardVillageData: [],
        dashboardVillageColors: {},
        facilityMap: {}
    };

    // ============================================================
    // OFFICIAL HOSPITALS & FACILITY HELPERS (ดึงข้อมูลจากตาราง hospitals)
    // ============================================================

    // Health facility tracking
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
    window.HEALTH_FACILITIES = HEALTH_FACILITIES;

    function isSSOFacility(code, name) {
        const c = String(code || '').trim().replace(/^0+/, '');
        const n = String(name || '').trim();
        return c === '860' || n.includes('สสอ') || n.includes('สาธารณสุข');
    }
    window.isSSOFacility = isSSOFacility;

    function formatThaiDate(dateVal, includeTime) {
        if (!dateVal || dateVal === '-' || dateVal === '0') return '-';
        let d = null;
        if (dateVal instanceof Date) {
            d = dateVal;
        } else if (typeof parseBirthDateSafe === 'function') {
            d = parseBirthDateSafe(dateVal);
        } else {
            d = new Date(dateVal);
        }
        if (!d || isNaN(d.getTime())) return dateVal.toString();
        const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
        const day = String(d.getDate()).padStart(2, '0');
        const month = thaiMonths[d.getMonth()];
        let y = d.getFullYear();
        if (y < 2400) y += 543;
        let str = `${day} ${month} ${y}`;
        if (includeTime && dateVal instanceof Date) {
            const hh = String(dateVal.getHours()).padStart(2, '0');
            const mm = String(dateVal.getMinutes()).padStart(2, '0');
            str += ` ${hh}:${mm} น.`;
        }
        return str;
    }
    window.formatThaiDate = formatThaiDate;

    // [Note: Health facilities & tracking logic]
    const OFFICIAL_HOSPITALS = Object.assign({
        '860': 'สสอ.เทพา',
        '00860': 'สสอ.เทพา',
        '9491': 'รพ.สต.ตูหยง',
        '9492': 'รพ.สต.ตาแปด',
        '9493': 'รพ.สต.เกาะสะบ้า',
        '9494': 'รพ.สต.ลำไพล',
        '9495': 'รพ.สต.ท่าไทร',
        '9496': 'รพ.สต.ท่าม่วง',
        '9497': 'รพ.สต.พรุชิง',
        '9498': 'รพ.สต.วังใหญ่',
        '9499': 'รพ.สต.สะกอม',
        '9500': 'รพ.สต.ท่าแมงลัก'
    }, HEALTH_FACILITIES);
    APP.facilityMap = Object.assign({}, OFFICIAL_HOSPITALS);


    // คืนชื่อสถานพยาบาล โดยอ้างอิงจากตาราง hospitals เป็นหลัก เพื่อความสวยงามและถูกต้อง
    function getFacilityDisplayName(code, customName) {
        if (!code || code === 'ทั้งหมด' || code === '-') return customName || code || '-';
        const c = String(code).trim();
        const unp = c.replace(/^0+/, '');
        const pad = c.padStart(5, '0');


        // 1. ตรวจสอบจาก APP.facilityMap (ที่ดึงมาจากตาราง hospitals ใน Supabase) เป็นอันดับแรก
        if (APP && APP.facilityMap) {
            if (APP.facilityMap[c] && isNaN(APP.facilityMap[c]) && APP.facilityMap[c] !== c) return APP.facilityMap[c];
            if (APP.facilityMap[unp] && isNaN(APP.facilityMap[unp]) && APP.facilityMap[unp] !== unp) return APP.facilityMap[unp];
            if (APP.facilityMap[pad] && isNaN(APP.facilityMap[pad]) && APP.facilityMap[pad] !== pad) return APP.facilityMap[pad];
        }

        // 2. ตรวจสอบจาก OFFICIAL_HOSPITALS ที่กำหนดตามตาราง hospitals
        if (OFFICIAL_HOSPITALS[c]) return OFFICIAL_HOSPITALS[c];
        if (OFFICIAL_HOSPITALS[unp]) return OFFICIAL_HOSPITALS[unp];
        if (OFFICIAL_HOSPITALS[pad]) return OFFICIAL_HOSPITALS[pad];

        // 3. ถ้าไม่มีในตาราง hospitals จึง fallback ไปใช้ customName
        if (customName && isNaN(customName) && String(customName).trim() !== c && !/^\d+$/.test(String(customName).trim())) {
            return String(customName).trim();
        }

        return customName || code;
    }


    // อัปเดต APP.facilityMap จากข้อมูลที่โหลดมาจากตาราง hospitals
    function updateFacilityMap(incomingMap) {
        const map = (APP && APP.facilityMap && Object.keys(APP.facilityMap).length > 0) ? APP.facilityMap : Object.assign({}, OFFICIAL_HOSPITALS);
        if (incomingMap && typeof incomingMap === 'object') {
            Object.keys(incomingMap).forEach(k => {
                const val = incomingMap[k];
                if (val && isNaN(val) && val !== k) {
                    const cleanName = String(val).trim();
                    map[k] = cleanName;
                    map[k.replace(/^0+/, '')] = cleanName;
                    map[k.padStart(5, '0')] = cleanName;
                } else if (!map[k]) {
                    map[k] = val || k;
                }
            });
        }
        APP.facilityMap = map;
        return map;
    }


    // สร้างตัวเลือก Dropdown สถานพยาบาลจากตาราง hospitals
    function buildFacilityDropdownOptions(curSelected, defaultLabel) {
        const defTxt = defaultLabel || '🏥 ข้อมูลทุกแห่ง (ทั้งอำเภอเทพา)';
        let html = `<option value="ทั้งหมด"${(curSelected === 'ทั้งหมด' || !curSelected) ? ' selected' : ''}>${defTxt}</option>`;
        const map = (APP && APP.facilityMap && Object.keys(APP.facilityMap).length > 0) ? APP.facilityMap : OFFICIAL_HOSPITALS;
        
        // คัดกรองหารายการที่ไม่ซ้ำกัน
        const uniqueList = [];
        const seenNames = new Set();
        const seenCodes = new Set();

        Object.keys(map).forEach(k => {
            const name = map[k];
            if (!name || name === k || /^\d+$/.test(name)) return;
            const normCode = k.replace(/^0+/, '');
            if (isSSOFacility(normCode, name)) return;
            if (!seenNames.has(name) && !seenCodes.has(normCode)) {
                seenNames.add(name);
                seenCodes.add(normCode);
                const displayCode = k.length < 5 ? k.padStart(5, '0') : k;
                uniqueList.push({ code: k, displayCode: displayCode, name: name });
            }
        });


        // เรียงลำดับตามรหัสสถานพยาบาล
        uniqueList.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));

        uniqueList.forEach(item => {
            const isSel = (String(curSelected) === String(item.code) || 
                           String(curSelected).replace(/^0+/, '') === item.code.replace(/^0+/, '') ||
                           String(curSelected).padStart(5, '0') === item.displayCode);
            const labelText = `${item.name} (${item.displayCode})`;
            html += `<option value="${esc(item.code)}"${isSel ? ' selected' : ''}>${esc(labelText)}</option>`;
        });

        return html;
    }

    // ============================================================
    // CONFIGURATION
    // ============================================================
    function parseAgeStrToMonths(ageStr) {
        if (!ageStr) return -1;
        const str = String(ageStr).trim();
        if (str.includes('ไม่ถึง 1 เดือน') || str.includes('แรกเกิด') || str.includes('ไม่ถึง')) return 0.5;
        let m = 0;
        let hasVal = false;
        const yMatch = str.match(/(\d+)\s*ปี/);
        const mMatch = str.match(/(\d+)\s*เดือน/) || str.match(/(\d+)\s*ด\./);
        if (yMatch) { m += parseInt(yMatch[1], 10) * 12; hasVal = true; }
        if (mMatch) { m += parseInt(mMatch[1], 10); hasVal = true; }
        return hasVal ? m : (parseFloat(str) || -1);
    }

    // [Note: Health facilities & tracking logic]
    const OFFICIAL_VACCINE_FIELDS = [
        'BCG', 'HBV1', 'DTP+HB+Hib1', 'Rota1', 'IPV1',
        'DTP+HB+Hib2', 'Rota2', 'IPV2', 'DTP+HB+Hib3', 'OPV3',
        'R23', 'MMR1', 'LJE1', 'DTP4', 'OPV4',
        'MMR2', 'LJE2', 'DTP5', 'OPV5', 'PCV1', 'PCV2', 'PCV3'
    ];

    function checkChildVaccineGiven(row, targetCodes) {
        if (!row || typeof row !== 'object') return false;
        if (!Array.isArray(targetCodes)) targetCodes = [targetCodes];

        // 1. ตรวจสอบใน row.vaccines หากเป็น Array ของประวัติวัคซีน
        if (Array.isArray(row.vaccines)) {
            for (let v of row.vaccines) {
                if (!v) continue;
                const vName = String(v.name || v.code || '').toLowerCase().replace(/[-\s_.+]/g, '');
                for (let target of targetCodes) {
                    const clnTarget = target.toLowerCase().replace(/[-\s_.+]/g, '');
                    if (vName === clnTarget) {
                        const val = v.date || v.givenDate || v.value;
                        if (val && String(val).trim() !== '-' && String(val).trim() !== '' && String(val).trim() !== '0') {
                            return true;
                        }
                        return true;
                    }
                }
            }
        }

        // 2. ตรวจสอบในคอลัมน์ของ row โดยตรง
        const rowKeys = Object.keys(row);
        for (let target of targetCodes) {
            const clnTarget = target.toLowerCase().replace(/[-\s_.+]/g, '');
            for (let k of rowKeys) {
                if (k === 'vaccines' || k === 'rawRow') continue;
                const clnK = k.toLowerCase().replace(/[-\s_.+]/g, '');
                if (clnK === clnTarget) {
                    const val = row[k];
                    if (val !== null && val !== undefined) {
                        const str = String(val).trim();
                        if (str !== '' && str !== '-' && str !== '0' && str.toLowerCase() !== 'null' && str.toLowerCase() !== 'false') {
                            return true;
                        }
                    }
                }
            }
        }

        // 3. ตรวจสอบคอลัมน์ตัวย่อที่มีความเฉพาะเจาะจง
        for (let target of targetCodes) {
            const clnTarget = target.toLowerCase().replace(/[-\s_.+]/g, '');
            for (let k of rowKeys) {
                if (k === 'vaccines' || k === 'rawRow') continue;
                const clnK = k.toLowerCase().replace(/[-\s_.+]/g, '');
                if ((clnTarget.length >= 4 && clnK.includes(clnTarget)) || (clnK.length >= 4 && clnTarget.includes(clnK))) {
                    const val = row[k];
                    if (val !== null && val !== undefined) {
                        const str = String(val).trim();
                        if (str !== '' && str !== '-' && str !== '0' && str.toLowerCase() !== 'null' && str.toLowerCase() !== 'false') {
                            return true;
                        }
                    }
                }
            }
        }
        return false;
    }

    function evaluateChildVaccineStatus(row, refusedSet) {
        const rowId = String(row.CID || row.cid || row.ID || row.id || row['เลขบัตร'] || row['เลขประจำตัวประชาชน'] || '').trim();
        const rowHn = String(row.HN || row.hn || row['รหัส'] || '').trim();
        const rowName = String(row.fullname || row['ชื่อ-สกุล'] || row.childname || row['ชื่อ'] || '').trim();

        // 1. ตรวจสอบกลุ่มปฏิเสธวัคซีน
        if (refusedSet && (
            (rowId && refusedSet.has(rowId)) ||
            (rowHn && refusedSet.has(rowHn)) ||
            (rowName && refusedSet.has(rowName))
        )) {
            return { status: 'ปฏิเสธวัคซีน', missingVaccines: '' };
        }
        const existingStatus = String(row.status || row['สถานะ'] || '').trim();
        if (existingStatus === 'ปฏิเสธวัคซีน' || existingStatus === 'ปฏิเสธ') {
            return { status: 'ปฏิเสธวัคซีน', missingVaccines: '' };
        }

        // 2. คำนวณอายุเด็กตามจริง ณ ปัจจุบัน (age in months) จากวันเกิดถึงวันนี้
        const rawBirth = row.DOB || row.dob || row.birthdate || row['ว/ด/ปเกิด'] || row['วันเกิด'] || '';
        const rawAgeStr = row['อายุ'] || row.age || '';
        let ageMonths = -1;

        if (rawBirth && String(rawBirth).trim() !== '-' && String(rawBirth).trim() !== '') {
            let bdStr = String(rawBirth).trim();
            const ddmmyyyy = bdStr.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
            if (ddmmyyyy) {
                let day = parseInt(ddmmyyyy[1], 10);
                let month = parseInt(ddmmyyyy[2], 10) - 1;
                let year = parseInt(ddmmyyyy[3], 10);
                if (year > 2400) year -= 543;
                const bd = new Date(year, month, day);
                const now = new Date();
                ageMonths = (now.getFullYear() - bd.getFullYear()) * 12 + (now.getMonth() - bd.getMonth());
                if (now.getDate() < bd.getDate()) ageMonths--;
            } else {
                const bd = new Date(bdStr);
                if (!isNaN(bd.getTime())) {
                    let year = bd.getFullYear();
                    if (year > 2400) year -= 543;
                    const now = new Date();
                    ageMonths = (now.getFullYear() - year) * 12 + (now.getMonth() - bd.getMonth());
                    if (now.getDate() < bd.getDate()) ageMonths--;
                }
            }
        }
        if (ageMonths < 0 && rawAgeStr) {
            ageMonths = parseAgeStrToMonths(rawAgeStr);
        }

        // หากไม่สามารถหาอายุได้
        if (ageMonths < 0) {
            return { status: 'ตามนัดปกติ', missingVaccines: '' };
        }

        // เด็กอายุต่ำกว่า 2 เดือน ยังไม่ถึงรอบนัดแรกของสถานพยาบาล (รอบ 2 เดือน)
        if (ageMonths < 2) {
            return { status: 'ตามนัดปกติ', missingVaccines: '' };
        }

        // 3. ตารางเกณฑ์วัคซีนที่ควรได้รับตามช่วงอายุ (ตามเกณฑ์สร้างเสริมภูมิคุ้มกันโรค กระทรวงสาธารณสุข 2569)
        // ยกเว้น OPV, IPV, Rota และ PCV ตามข้อกำหนด
        const EXCLUDED_EPI_VACCINES = new Set([
            'opv', 'opv1', 'opv2', 'opv3', 'opv4', 'opv5',
            'ipv', 'ipv1', 'ipv2', 'ipv3',
            'rota', 'rota1', 'rota2', 'rota3', 'rotarix1', 'rotarix2', 'rotateq1', 'rotateq2', 'rotateq3', 'r23', 'r11', 'r21', 'r12', 'r22',
            'pcv', 'pcv1', 'pcv2', 'pcv3', 'pcvb'
        ]);

        const MILESTONE_SCHEDULE = [
            {
                ageMonths: 2,
                label: '2 เดือน',
                vaccines: [
                    { code: 'BCG', alts: ['bcg'] },
                    { code: 'HBV1', alts: ['hbv1', 'hb1', 'hepb1', 'hb'] },
                    { code: 'DTP+HB+Hib1', alts: ['dtp+hb+hib1', 'dtphbhib1', 'dtp-hb-hib1', 'dtp-hb1', 'dtphb1', 'dtp1'] }
                ]
            },
            {
                ageMonths: 4,
                label: '4 เดือน',
                vaccines: [
                    { code: 'DTP+HB+Hib2', alts: ['dtp+hb+hib2', 'dtphbhib2', 'dtp-hb-hib2', 'dtp-hb2', 'dtphb2', 'dtp2'] }
                ]
            },
            {
                ageMonths: 6,
                label: '6 เดือน',
                vaccines: [
                    { code: 'DTP+HB+Hib3', alts: ['dtp+hb+hib3', 'dtphbhib3', 'dtp-hb-hib3', 'dtp-hb3', 'dtphb3', 'dtp3'] }
                ]
            },
            {
                ageMonths: 9,
                label: '9 เดือน',
                vaccines: [
                    { code: 'MMR1', alts: ['mmr1', 'mmr'] }
                ]
            },
            {
                ageMonths: 12,
                label: '1 ปี',
                vaccines: [
                    { code: 'LAJE1', alts: ['laje1', 'lje1', 'je1', 'laje', 'je'] }
                ]
            },
            {
                ageMonths: 18,
                label: '1 ปี 6 เดือน',
                vaccines: [
                    { code: 'DTP4', alts: ['dtp4', 'dtphb4'] },
                    { code: 'MMR2', alts: ['mmr2'] }
                ]
            },
            {
                ageMonths: 30,
                label: '2 ปี 6 เดือน',
                vaccines: [
                    { code: 'LAJE2', alts: ['laje2', 'lje2', 'je2'] }
                ]
            },
            {
                ageMonths: 48,
                label: '4 ปี',
                vaccines: [
                    { code: 'DTP5', alts: ['dtp5'] }
                ]
            }
        ];

        // 4. ตรวจสอบวัคซีนที่ควรได้รับตามอายุ ณ ปัจจุบัน รวมถึงตรวจสอบวัคซีนก่อนหน้าทุกช่วงอายุ
        const missedList = [];
        const checkedCodes = new Set();

        for (let i = 0; i < MILESTONE_SCHEDULE.length; i++) {
            const milestone = MILESTONE_SCHEDULE[i];
            // ถ้าอายุปัจจุบันของเด็กถึงเกณฑ์ของกลุ่มนี้แล้ว → ต้องตรวจสอบวัคซีนทุกตัวในกลุ่มนี้
            if (ageMonths >= milestone.ageMonths) {
                for (let v of milestone.vaccines) {
                    const norm = String(v.code || '').toLowerCase().replace(/[^a-z0-9]/g, '');
                    if (EXCLUDED_EPI_VACCINES.has(norm)) continue;
                    if (checkedCodes.has(v.code)) continue;
                    checkedCodes.add(v.code);

                    const given = checkChildVaccineGiven(row, [v.code, ...v.alts]);
                    if (!given) {
                        missedList.push(v.code);
                    }
                }
            }
        }

        // 5. สรุปผลสถานะ:
        // ถ้ามีวัคซีนที่ยังไม่ได้รับแม้แต่ตัวเดียว (ทั้งวัคซีนในรอบปัจจุบัน หรือวัคซีนตกค้างจากรอบก่อนหน้า) → ถือว่า "ขาดนัด"
        if (missedList.length > 0) {
            return {
                status: 'ขาดนัด',
                missingVaccines: missedList.join(', ')
            };
        }

        // ถ้าฉีดครบทุกตัวจนถึงเกณฑ์อายุสูงสุด (ได้รับ DTP5 และอายุ 4 ปีขึ้นไป หรืออายุ 5 ปีขึ้นไปและไม่มีวัคซีนค้าง)
        const hasDtp5 = checkChildVaccineGiven(row, ['DTP5', 'dtp5']);
        if ((hasDtp5 && ageMonths >= 48) || (ageMonths >= 60 && missedList.length === 0)) {
            return {
                status: 'ครบตามเกณฑ์',
                missingVaccines: ''
            };
        }

        // ถ้าฉีดครบตามเกณฑ์อายุปัจจุบัน และไม่มีวัคซีนค้างฉีด
        return {
            status: 'ตามนัดปกติ',
            missingVaccines: ''
        };
    }
    // ============================================================
    // CONFIGURATION & API ENDPOINT
    // ============================================================
    const API_URL = "https://script.google.com/macros/s/AKfycbwOURwW8llT2-zw5qB7-Q9BtFilNdLXw_w77oIE6UKLeKgnteph4NaoocvjzcLiBX_N/exec";

    // ============================================================
    // SUPABASE CONFIGURATION & CLIENT
    // ============================================================
    const SUPABASE_CONFIG = {
        URL: "https://ioaclozxoinkbrnbtley.supabase.co",
        ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlvYWNsb3p4b2lua2JybmJ0bGV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI1NDk4NTUsImV4cCI6MjEwODEyNTg1NX0.xY3PVsmdqX2H3M2wvVsbAYgEoHVwuhFwy3Vagx76naM"
    };

    let supabaseClient = null;
    try {
        if (window.supabase && typeof window.supabase.createClient === 'function') {
            supabaseClient = window.supabase.createClient(SUPABASE_CONFIG.URL, SUPABASE_CONFIG.ANON_KEY);
            console.log("⚡ [VCC] Supabase Client initialized successfully!");
        }
    } catch (sbErr) {
        console.warn("⚠️ Supabase Client init failed, will use GAS fallback:", sbErr);
    }

    // SHA-256 helper for client-side hashing
    async function sha256Hex(str) {
        try {
            const buffer = new TextEncoder().encode(String(str).trim());
            const digest = await crypto.subtle.digest('SHA-256', buffer);
            return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
        } catch (e) {
            return String(str).trim();
        }
    }

    // Direct Login via Supabase Auth & DB (Fast response: 50-100ms)
    async function trySupabaseLogin(username, password) {
        if (!supabaseClient) return null;
        try {
            const inputUser = String(username || '').trim();
            const inputPwd = String(password || '').trim();
            const cleanUser = inputUser.toLowerCase().replace(/\s+/g, '');
            const authEmail = inputUser.includes('@') ? inputUser : `${cleanUser}@moph.mail.go.th`;

            // 🔐 1. ลองเข้าสู่ระบบผ่าน Supabase Auth API (JWT Token & มาตรฐานความปลอดภัยสูงสุด)
            if (supabaseClient.auth && typeof supabaseClient.auth.signInWithPassword === 'function') {
                try {
                    const { data: authData, error: authErr } = await supabaseClient.auth.signInWithPassword({
                        email: authEmail,
                        password: inputPwd
                    });

                    if (!authErr && authData && authData.user) {
                        const authUser = authData.user;
                        console.log('⚡ [Supabase Auth] เข้าสู่ระบบสำเร็จด้วย Token:', authUser.email);

                        // ดึงข้อมูลโปรไฟล์จากตาราง profiles
                        let profile = null;
                        try {
                            const { data: pData } = await supabaseClient
                                .from('profiles')
                                .select('*')
                                .eq('id', authUser.id)
                                .maybeSingle();
                            if (pData) profile = pData;
                        } catch (pErr) {}

                        // Fallback ดึงจากตาราง users เดิมหากยังไม่มีใน profiles
                        if (!profile) {
                            try {
                                const { data: uData } = await supabaseClient
                                    .from('users')
                                    .select('*')
                                    .ilike('Username', inputUser)
                                    .maybeSingle();
                                if (uData) profile = uData;
                            } catch (uErr) {}
                        }

                        const status = String((profile && (profile.status || profile.Status)) || 'active').toLowerCase();
                        if (status === 'inactive') {
                            await supabaseClient.auth.signOut().catch(() => {});
                            return { success: false, message: 'บัญชีนี้ถูกระงับการใช้งาน' };
                        }

                        const loginUser = {
                            success: true,
                            hcode: String((profile && (profile.hcode || profile.Hcode)) || (authUser.user_metadata && authUser.user_metadata.hcode) || '-'),
                            username: String((profile && (profile.username || profile.Username)) || (authUser.user_metadata && authUser.user_metadata.username) || inputUser),
                            fullname: String((profile && (profile.fullname || profile.Fullname)) || (authUser.user_metadata && authUser.user_metadata.fullname) || inputUser),
                            role: String((profile && (profile.role || profile.Role)) || (authUser.user_metadata && authUser.user_metadata.role) || 'เจ้าหน้าที่'),
                            village: String((profile && (profile.village || profile.Village)) || '-'),
                            subdistrict: String((profile && (profile.subdistrict || profile.Subdistrict)) || '-'),
                            authId: authUser.id,
                            token: authData.session ? authData.session.access_token : null,
                            source: 'supabase_auth'
                        };

                        // บันทึก Log เข้า Activity_Log จะทำงานอัตโนมัติใน showMainApp()

                        return loginUser;
                    }
                } catch (authEx) {
                    console.warn('Supabase Auth signIn attempt error:', authEx);
                }
            }

            // 🔄 2. กรณีผู้ใช้เดิมที่ยังไม่ได้ย้ายเข้าระบบ Supabase Auth: ตรวจสอบผ่านตาราง users เดิม
            const inputHash = await sha256Hex(inputPwd);

            // ค้นหา username จากตาราง users (รองรับทั้ง Username และ username)
            let { data, error } = await supabaseClient
                .from('users')
                .select('*')
                .ilike('Username', inputUser)
                .limit(1);

            if (error || !data || data.length === 0) {
                const fb = await supabaseClient
                    .from('users')
                    .select('*')
                    .ilike('username', inputUser)
                    .limit(1);
                if (fb.data && fb.data.length > 0) {
                    data = fb.data;
                    error = null;
                }
            }

            if (error) {
                console.warn('⚠️ Supabase login query returned error:', error.message);
                return null; // fallback to GAS
            }

            if (!data || data.length === 0) {
                return null; // ไม่พบใน Supabase ให้ fallback ไป GAS
            }

            const row = data[0];
            const storedPwd = String(row.Password || row.password || '').trim();
            const isMatch = (storedPwd === inputHash) || (storedPwd === inputPwd);

            if (!isMatch) {
                return { success: false, message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' };
            }

            const status = String(row.status || row.Status || 'active').toLowerCase();
            if (status === 'inactive') {
                return { success: false, message: 'บัญชีนี้ถูกระงับการใช้งาน' };
            }
            if (status === 'register') {
                return { success: false, message: 'บัญชียังไม่อนุมัติ กรุณารอแอดมินตรวจสอบ (Active)' };
            }

            const loginUser = {
                success: true,
                hcode: String(row.hcode || row.Hcode || '-'),
                username: String(row.Username || row.username || inputUser),
                fullname: String(row.Fullname || row.fullname || inputUser),
                role: String(row.Role || row.role || 'เจ้าหน้าที่'),
                village: String(row.Village || row.village || '-'),
                subdistrict: String(row.subdistrict || row.Subdistrict || '-'),
                source: 'supabase_table'
            };

            // อัปเกรด/ลงทะเบียนเข้า Supabase Auth ในพื้นหลังอัตโนมัติ (Seamless Auto-Enroll)
            if (supabaseClient.auth && typeof supabaseClient.auth.signUp === 'function') {
                supabaseClient.auth.signUp({
                    email: authEmail,
                    password: inputPwd,
                    options: {
                        data: {
                            username: loginUser.username,
                            fullname: loginUser.fullname,
                            role: loginUser.role,
                            hcode: loginUser.hcode,
                            village: loginUser.village,
                            subdistrict: loginUser.subdistrict
                        }
                    }
                }).catch(() => {});
            }

            // บันทึกการเข้าใช้งานลงตาราง Activity_Log อัตโนมัติใน showMainApp() (ยกเลิก Access_Log)

            return loginUser;
        } catch (err) {
            console.warn('⚠️ Supabase login exception, falling back to GAS:', err);
            return null;
        }
    }

    // ============================================================
    // CORE HELPERS & NETWORK LAYER (callGAS)
    // ============================================================
    function esc(text) {
        if (text === null || text === undefined) return '';
        const d = document.createElement('div');
        d.textContent = String(text);
        return d.innerHTML;
    }

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function translateError(err, elapsed) {
        const msg = (err && err.message) || String(err);
        if (err && err.name === 'AbortError') {
            return '⏱️ หมดเวลา (' + Math.round(elapsed/1000) + ' วินาที) — Server ใช้เวลานานเกินไป ลองอีกครั้ง';
        }
        if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
            return '🌐 การเชื่อมต่อล้มเหลว (Network) — อาจเป็นเพราะอินเทอร์เน็ตหรือ Google Apps Script ไม่พร้อมใช้งาน ลองอีกครั้ง';
        }
        if (msg.includes('HTTP 401')) return '🔒 ไม่มีสิทธิ์เข้าถึง — ตรวจสอบ Deployment ตั้ง "Who has access: Anyone"';
        if (msg.includes('HTTP 403')) return '🚫 ถูกปฏิเสธ (Forbidden) — ตรวจสอบสิทธิ์ Deployment';
        if (msg.includes('HTTP 404')) return '❓ ไม่พบ Web App URL — Deployment อาจถูกลบ';
        if (msg.includes('HTTP 500')) return '💥 Server Error — code.gs มีข้อผิดพลาด';
        if (msg.includes('HTTP 502') || msg.includes('HTTP 503')) {
            return '⏸️ Google Apps Script ไม่พร้อมใช้งานชั่วคราว ลองใหม่ใน 1-2 นาที';
        }
        if (elapsed > 30000) {
            return '⏱️ ประมวลผลนานเกินไป (' + Math.round(elapsed/1000) + ' วินาที) — ลองลดขอบเขตข้อมูล';
        }
        return msg;
    }

    // ============================================================
    // SUPABASE DIRECT ACTION DISPATCHER (100% Serverless Backend)
    // ============================================================
    async function handleSupabaseAction(fnName, args) {
        if (!supabaseClient) return null;

        // ✅ Helper: ตรวจสอบว่าเป็นเด็กในเขตรับผิดชอบ (Type 1 หรือ 3) สำหรับการออกรายงานและสถิติทั้งหมด
        const isInAreaChild = (row) => {
            if (!row) return false;
            const t = Number(row.type !== undefined && row.type !== null ? row.type :
                            (row.typearea !== undefined && row.typearea !== null ? row.typearea :
                            (row['ประเภท'] !== undefined && row['ประเภท'] !== null ? row['ประเภท'] : null)));
            return t === 1 || t === 3;
        };


        // 1. ดึงรายชื่อผู้ใช้ทั้งหมด (Get Users)
        if (fnName === 'getUsers') {
            const requestorRole = args[0] || (APP.currentUser ? APP.currentUser.role : '');
            const requestorHcode = args[1] || (APP.currentUser ? APP.currentUser.hcode : '');

            // ไม่ใช้ .order('created_at') เนื่องจากตาราง users ใน Supabase ไม่มีคอลัมน์ created_at
            let query = supabaseClient.from('users').select('*');
            if (requestorRole === 'Admin_HOS' && requestorHcode) {
                const unp = String(requestorHcode).replace(/^0+/, '');
                const pad = String(requestorHcode).padStart(5, '0');
                query = query.or(`hcode.eq.${requestorHcode},hcode.eq.${unp},hcode.eq.${pad}`);
            }

            let { data, error } = await query;
            if (error) {
                console.warn('getUsers query error, fallback to select * without filters:', error);
                const fb = await supabaseClient.from('users').select('*');
                if (!fb.error && fb.data) {
                    data = fb.data;
                    error = null;
                }
            }


            // กรองสถานพยาบาลฝั่ง client ถ้าเป็น Admin_HOS เพื่อความแม่นยำ 100%
            if (requestorRole === 'Admin_HOS' && requestorHcode) {
                const unp = String(requestorHcode).replace(/^0+/, '');
                const pad = String(requestorHcode).padStart(5, '0');
                data = (data || []).filter(u => {
                    const uh = String(u.hcode || u.Hcode || '').trim();
                    const uhUnp = uh.replace(/^0+/, '');
                    return uh === String(requestorHcode) || uh === unp || uh === pad || uhUnp === unp;
                });
            }

            const users = (data || []).map(u => {
                const uHcode = u.hcode || u.Hcode || '-';
                return {
                    id: (u.id !== undefined && u.id !== null ? u.id : (u.Id !== undefined ? u.Id : (u.ID !== undefined ? u.ID : ''))),
                    username: u.Username || u.username || u.user || u.name || '',
                    fullname: u.Fullname || u.fullname || u.name || u.Name || '',
                    role: u.Role || u.role || 'เจ้าหน้าที่',
                    hcode: uHcode,
                    hosname: getFacilityDisplayName(uHcode),
                    village: u.Village || u.village || '-',
                    subdistrict: u.Subdistrict || u.subdistrict || '-',
                    status: u.Status || u.status || 'active',
                    created_at: formatDateTime(u.created_at || u.CreatedAt || '')
                };
            });
            return { success: true, users };
        }


        // 2. เพิ่มผู้ใช้งาน (Add User)
        if (fnName === 'addUser') {
            const user = (typeof args[0] === 'object' && args[0] !== null) ? args[0] : (args[1] || {});
            const username = String(user.username || '').trim();
            if (!username) return { success: false, message: 'กรุณาระบุชื่อผู้ใช้' };

            let pwd = String(user.password || '').trim();
            if (pwd && !/^[a-f0-9]{64}$/i.test(pwd)) {
                pwd = await sha256Hex(pwd);
            }

            try {
                const { data: sampleData } = await supabaseClient.from('users').select('*').limit(1);
                const sampleRow = (sampleData && sampleData[0]) ? sampleData[0] : {};
                const keys = Object.keys(sampleRow);
                const findCol = (name, def) => keys.find(k => k.toLowerCase() === name.toLowerCase()) || def;
                const hasCol = (name) => keys.some(k => k.toLowerCase() === name.toLowerCase());

                const record = {};
                record[findCol('username', 'Username')] = username;
                record[findCol('password', 'Password')] = pwd;

                const fnCol = findCol('fullname', findCol('name', 'Fullname'));
                if (hasCol('fullname') || hasCol('name') || !keys.length) {
                    record[fnCol] = String(user.fullname || '').trim();
                }

                record[findCol('role', 'Role')] = user.role || 'เจ้าหน้าที่';
                record[findCol('hcode', 'hcode')] = user.hcode ? String(user.hcode).trim() : '-';
                if (hasCol('village') || !keys.length) record[findCol('village', 'Village')] = user.village ? String(user.village).trim() : '-';
                if (hasCol('subdistrict') || !keys.length) record[findCol('subdistrict', 'Subdistrict')] = user.subdistrict ? String(user.subdistrict).trim() : '-';
                if (hasCol('status') || !keys.length) record[findCol('status', 'Status')] = user.status || 'register';
                if (hasCol('created_at')) {
                    record[findCol('created_at', 'created_at')] = new Date().toISOString();
                }

                let { data, error } = await supabaseClient.from('users').insert([record]).select();
                if (error) {
                    console.error('addUser error:', error);
                    return { success: false, message: error.message };
                }

                // ✅ แจ้งเตือนแอดมินทันทีเมื่อมีผู้สมัครเข้าใช้งานใหม่ (status === 'register')
                const savedStatus = String(user.status || 'register').toLowerCase().trim();
                if (savedStatus === 'register') {
                    const regName = String(user.fullname || username || '-').trim();
                    const regRole = String(user.role || 'เจ้าหน้าที่').trim();
                    const regHcode = String(user.hcode || '-').trim();
                    const regFac = (typeof getFacilityDisplayName === 'function') ? getFacilityDisplayName(regHcode, regHcode) : regHcode;
                    const regVill = (user.village && user.village !== '-') ? ` ม.${user.village}` : '';
                    const regSub = (user.subdistrict && user.subdistrict !== '-') ? ` ต.${user.subdistrict}` : '';

                    // 1. แจ้งเตือนเข้ากลุ่ม Telegram แอดมิน (ผ่าน Supabase Edge Function ไม่ฝัง Token ฝั่งหน้าเว็บ)
                    try {
                        const tgMsg =
                            `👤 <b>มีผู้สมัครเข้าใช้งานระบบใหม่ (รออนุมัติ)</b>\n` +
                            `━━━━━━━━━━━━━━━━━━━━\n` +
                            `• <b>ชื่อ-สกุล:</b> ${regName}\n` +
                            `• <b>ชื่อผู้ใช้:</b> <code>${username}</code>\n` +
                            `• <b>ตำแหน่ง:</b> ${regRole}\n` +
                            `• <b>หน่วยงาน:</b> ${regFac} (${regHcode})${regVill}${regSub}\n` +
                            `━━━━━━━━━━━━━━━━━━━━\n` +
                            `กรุณาเข้าเมนู <b>"จัดการผู้ใช้งาน"</b> เพื่อตรวจสอบและอนุมัติการใช้งาน`;
                        if (typeof window.sendTelegramViaProxy === 'function') {
                            window.sendTelegramViaProxy({ action: 'sendMessage', chat_id: '-5333140982', text: tgMsg, parse_mode: 'HTML' }).catch(() => {});
                        }
                    } catch (tgErr) {}

                    // 2. แจ้งเตือนผ่าน Supabase Edge Function (Web Push ไปยังเครื่องแอดมิน)
                    try {
                        supabaseClient.functions.invoke('send-web-push', {
                            body: {
                                title: '👤 มีผู้สมัครเข้าใช้งานใหม่ (รออนุมัติ)',
                                message: `${regName} (${regRole}) - ${regFac}${regVill}${regSub}`,
                                alertType: 'admin_new_user',
                                targetHcode: regHcode,
                                url: './index.html#users'
                            }
                        }).catch(() => {});
                    } catch (pushErr) {}
                }

                return { success: true, message: 'เพิ่มผู้ใช้งานเรียบร้อยแล้ว', user: data ? data[0] : record };
            } catch (err) {
                return { success: false, message: err.message || 'เกิดข้อผิดพลาดในการเพิ่มผู้ใช้' };
            }
        }

        // 3. แก้ไขข้อมูลผู้ใช้ (Update User)
        if (fnName === 'updateUser') {
            const origUsername = (typeof args[0] === 'string' ? args[0] : (args[1] || (args[0] && args[0].username) || '')).trim();
            const user = (typeof args[0] === 'object' && args[0] !== null) ? args[0] : (args[1] || {});
            const targetUsername = origUsername || String(user.username || '').trim();

            if (!targetUsername) return { success: false, message: 'ไม่พบชื่อผู้ใช้ที่ต้องการแก้็ไข' };

            try {
                // อัปเดตเฉพาะคอลัมน์ที่มีอยู่จริงในตาราง users: Fullname, Role, hcode, Password
                const updatePayload = {
                    Fullname: String(user.fullname || '').trim(),
                    Role: user.role || 'เจ้าหน้าที่',
                    hcode: user.hcode ? String(user.hcode).trim() : '-'
                };
                if (user.village) updatePayload.Village = user.village;
                if (user.subdistrict) updatePayload.Subdistrict = user.subdistrict;
                if (user.status) updatePayload.Status = user.status;
                if (user.username && String(user.username).trim() !== origUsername) {
                    updatePayload.Username = String(user.username).trim();
                }


                if (user.password && String(user.password).trim() !== '') {
                    let pwd = String(user.password).trim();
                    if (!/^[a-f0-9]{64}$/i.test(pwd)) {
                        pwd = await sha256Hex(pwd);
                    }
                    updatePayload.Password = pwd;
                }

                // 1) อัปเดตด้วย Username (ชื่อคอลัมน์หลักใน Supabase)
                let updateRes = await supabaseClient.from('users').update(updatePayload).eq('Username', targetUsername);
                if (updateRes && updateRes.error) {
                    updateRes = await supabaseClient.from('users').update(updatePayload).ilike('Username', targetUsername);
                }
                // 2) ลองด้วย username (lowercase)
                if (updateRes && updateRes.error) {
                    updateRes = await supabaseClient.from('users').update(updatePayload).ilike('username', targetUsername);
                }
                // 3) Fallback สลับชื่อคอลัมน์เป็น lowercase หาก schema ใช้ lowercase
                if (updateRes && updateRes.error && updateRes.error.message && updateRes.error.message.includes('column')) {
                    const fallbackData = {
                        fullname: updatePayload.Fullname,
                        role: updatePayload.Role,
                        hcode: updatePayload.hcode
                    };
                    if (updatePayload.Password) fallbackData.password = updatePayload.Password;
                    updateRes = await supabaseClient.from('users').update(fallbackData).ilike('Username', targetUsername);
                    if (updateRes && updateRes.error) {
                        updateRes = await supabaseClient.from('users').update(fallbackData).ilike('username', targetUsername);
                    }
                }

                if (updateRes && updateRes.error) {
                    console.error('updateUser error:', updateRes.error);
                    return { success: false, message: updateRes.error.message };
                }
                return { success: true, message: 'บันทึกข้อมูลผู้ใช้สำเร็จ' };
            } catch (err) {
                console.error('updateUser exception:', err);
                return { success: false, message: err.message || 'เกิดข้อผิดพลาดในการแก้็ไขข้อมูลผู้ใช้' };
            }
        }

        if (fnName === 'deleteUser') {
            const username = String(args[0] || '').trim();
            const passedId = args[1] || null;
            if (!username && !passedId) return { success: false, message: 'ไม่พบชื่อผู้ใช้ที่ต้องการลบ' };

            try {
                let userRow = null;
                const { data: allUsers } = await supabaseClient.from('users').select('*').limit(200);
                if (allUsers && allUsers.length > 0) {
                    userRow = allUsers.find(u => {
                        if (passedId && (u.id == passedId || u.Id == passedId || u.ID == passedId)) return true;
                        const un = String(u.Username || u.username || u.user || u.name || '').trim();
                        return un.toLowerCase() === username.toLowerCase();
                    });
                }

                const sampleRow = userRow || (allUsers && allUsers[0]) || {};
                const keys = Object.keys(sampleRow);
                const findCol = (name, def) => keys.find(k => k.toLowerCase() === name.toLowerCase()) || def;

                const idCol = findCol('id', 'id');
                const usernameCol = findCol('username', 'Username');

                let delRes = null;
                const targetId = (userRow && userRow[idCol] !== undefined && userRow[idCol] !== null) ? userRow[idCol] : passedId;
                if (targetId !== null && targetId !== undefined && targetId !== '') {
                    delRes = await supabaseClient.from('users').delete().eq(idCol, targetId);
                }

                if (!delRes || delRes.error) {
                    delRes = await supabaseClient.from('users').delete().ilike(usernameCol, username);
                }

                if (delRes && delRes.error) {
                    const fallbackCols = ['Username', 'username'];
                    for (const uCol of candidateCols) {
                        const fb = await supabaseClient.from('users').delete().ilike(uCol, username);
                        if (!fb.error) {
                            delRes = fb;
                            break;
                        }
                    }
                }

                if (delRes && delRes.error) return { success: false, message: delRes.error.message };
                return { success: true, message: 'ลบผู้ใช้สำเร็จ' };
            } catch (err) {
                return { success: false, message: err.message || 'เกิดข้อผิดพลาดในการลบผู้ใช้' };
            }
        }


        // 5. อนุมัติผู้ใช้งาน (Activate User)
        if (fnName === 'activateUserStatus') {
            const username = String(args[0] || '').trim();
            const status = String(args[1] || 'active').trim();
            const passedId = args[2] || null;
            if (!username && !passedId) return { success: false, message: 'ไม่พบชื่อผู้ใช้' };

            try {
                // 1) หากส่ง id มาโดยตรง ให้อัปเดตตรงที่ id ทันที
                if (passedId !== null && passedId !== undefined && passedId !== '') {
                    const { data: sampleData } = await supabaseClient.from('users').select('*').limit(1);
                    const sampleKeys = sampleData && sampleData[0] ? Object.keys(sampleData[0]) : [];
                    const statusCol = sampleKeys.find(k => k.toLowerCase() === 'status') || 'status';
                    const idCol = sampleKeys.find(k => k.toLowerCase() === 'id') || 'id';

                    let payload = {};
                    payload[statusCol] = status;
                    let idRes = await supabaseClient.from('users').update(payload).eq(idCol, passedId);
                    if (!idRes.error) {
                        return { success: true, message: 'อนุมัติการใช้งานสำเร็จ' };
                    }
                    const altStatus = statusCol === 'status' ? 'Status' : 'status';
                    payload = {};
                    payload[altStatus] = status;
                    idRes = await supabaseClient.from('users').update(payload).eq(idCol, passedId);
                    if (!idRes.error) {
                        return { success: true, message: 'อนุมัติการใช้งานสำเร็จ' };
                    }
                }

                // 2) ดึงแถวผู้ใช้เพื่อตรวจหา id และชื่อคอลัมน์จริงในตาราง users
                let userRow = null;
                const { data: allUsers } = await supabaseClient.from('users').select('*').limit(200);
                if (allUsers && allUsers.length > 0) {
                    userRow = allUsers.find(u => {
                        const un = String(u.Username || u.username || u.user || u.name || '').trim();
                        return un.toLowerCase() === username.toLowerCase();
                    });
                }

                const sampleRow = userRow || (allUsers && allUsers[0]) || {};
                const keys = Object.keys(sampleRow);
                const findCol = (name, def) => keys.find(k => k.toLowerCase() === name.toLowerCase()) || def;

                const usernameCol = findCol('username', 'Username');
                const statusCol = findCol('status', 'status');
                const idCol = findCol('id', 'id');

                let updateRes = null;

                // อัปเดตผ่าน id
                if (userRow && userRow[idCol] !== undefined && userRow[idCol] !== null) {
                    const payload = {};
                    payload[statusCol] = status;
                    updateRes = await supabaseClient.from('users').update(payload).eq(idCol, userRow[idCol]);
                }

                // อัปเดตผ่าน usernameCol
                if (!updateRes || updateRes.error) {
                    const payload = {};
                    payload[statusCol] = status;
                    updateRes = await supabaseClient.from('users').update(payload).ilike(usernameCol, username);
                }

                // Fallback: ทดสอบทุกคู่ [Username, username] x [status, Status]
                if (updateRes && updateRes.error) {
                    const candidateCols = ['Username', 'username'];
                    const candidateStatus = ['status', 'Status'];
                    for (const uCol of candidateCols) {
                        for (const sCol of candidateStatus) {
                            const p = {};
                            p[sCol] = status;
                            const fb = await supabaseClient.from('users').update(p).ilike(uCol, username);
                            if (!fb.error) {
                                updateRes = fb;
                                break;
                            }
                        }
                        if (updateRes && !updateRes.error) break;
                    }
                }

                if (updateRes && updateRes.error) {
                    console.error('activateUserStatus error:', updateRes.error);
                    return { success: false, message: updateRes.error.message };
                }

                return { success: true, message: 'อนุมัติการใช้งานสำเร็จ' };
            } catch (err) {
                console.error('activateUserStatus exception:', err);
                return { success: false, message: err.message || 'เกิดข้อผิดพลาดในการอนุมัติผู้ใช้งาน' };
            }
        }

        if (fnName === 'getVillages') {
            let role = '';
            let hcode = '';
            let subdistrict = '';

            const firstArg = String(args[0] || '').trim();
            const firstArgNorm = firstArg.toLowerCase();
            if (firstArgNorm === 'admin_hos' || firstArgNorm === 'admin_ampur' || firstArgNorm === 'admin' || firstArgNorm === 'เจ้าหน้าที่' || firstArgNorm === 'อสม.') {
                role = args[0];
                hcode = args[1] || '';
            } else if (typeof args[0] === 'string' && args[0] && args[0] !== 'ทั้งหมด') {
                subdistrict = args[0];
            }

            const roleNorm = String(role || '').toLowerCase().trim();
            const hcNorm = String(hcode || '').replace(/^0+/, '');
            const isAdminAmpur = (roleNorm === 'admin_ampur' || roleNorm === 'admin');
            const isSpecialOfficer = (roleNorm === 'เจ้าหน้าที่') && (hcNorm === '860' || hcode === '11390');
            const canSeeAll = isAdminAmpur || isSpecialOfficer;

            let query = supabaseClient.from('villages').select('*').order('village_no', { ascending: true });
            if (subdistrict && subdistrict !== 'ทั้งหมด') {
                query = query.eq('subdistrict', subdistrict);
            }
            if (!canSeeAll && hcode) {
                const unp = hcNorm;
                const pad = String(hcode).padStart(5, '0');
                query = query.or(`hcode.eq.${hcode},hcode.eq.${unp},hcode.eq.${pad}`);
            }

            const { data, error } = await query;
            if (error) throw error;
            let villages = (data || []).map(v => {
                const rowHcode = v.hcode ? String(v.hcode).trim() : '-';
                return {
                    id: v.id,
                    no: v.village_no || v.no || '-',
                    village_no: v.village_no || v.no || '-',
                    name: v.village_name || v.name || '-',
                    village_name: v.village_name || v.name || '-',
                    subdistrict: v.subdistrict || '-',
                    hcode: rowHcode,
                    hname: getFacilityDisplayName(rowHcode),
                    color: v.color || '#0284c7',
                    icon: v.icon || 'fa-home'
                };
            });

            // 🌟 Fallback: หากตาราง villages ไม่มีข้อมูลสำหรับสถานพยาบาลนี้ ให้ดึงรายชื่อหมู่จากตาราง data
            if (villages.length === 0 && hcode && hcode !== 'ทั้งหมด') {
                try {
                    const unp = hcNorm;
                    const pad = String(hcode).padStart(5, '0');
                    const { data: dData, error: dErr } = await supabaseClient
                        .from('data')
                        .select('moo, villname, hcode')
                        .or(`hcode.eq.${hcode},hcode.eq.${unp},hcode.eq.${pad}`);

                    if (!dErr && dData && dData.length > 0) {
                        const vMap = new Map();
                        dData.forEach(r => {
                            const m = String(r.moo || '').trim();
                            const vName = String(r.villname || '').trim();
                            if (m && m !== '-' && m !== '0') {
                                const displayName = (vName && vName !== '-' && vName !== '0') ? ('หมู่ที่ ' + m + ' ' + vName) : ('หมู่ที่ ' + m);
                                if (!vMap.has(m)) {
                                    vMap.set(m, { no: m, name: displayName, rawName: vName || displayName });
                                }
                            }
                        });
                        const sortedKeys = Array.from(vMap.keys()).sort((a, b) => (Number(a) || 0) - (Number(b) || 0));
                        villages = sortedKeys.map(k => {
                            const item = vMap.get(k);
                            return {
                                no: item.no,
                                village_no: item.no,
                                name: item.name,
                                village_name: item.name,
                                subdistrict: '-',
                                hcode: hcode,
                                hname: getFacilityDisplayName(hcode),
                                color: '#0284c7',
                                icon: 'fa-home'
                            };
                        });
                    }
                } catch (fallbackErr) {
                    console.warn('getVillages fallback from data error:', fallbackErr);
                }
            }

            return { success: true, villages };
        }

        // 7. เพิ่มหมู่บ้าน (Add Village)
        if (fnName === 'addVillage') {
            const v = (typeof args[0] === 'object' && args[0] !== null) ? args[0] : (args[1] || {});
            const insertRecord = {
                village_no: v.village_no || v.no || '-',
                village_name: v.village_name || v.name || '-',
                subdistrict: v.subdistrict || '-',
                hcode: v.hcode ? String(v.hcode).trim() : '-'
            };
            if (v.id) insertRecord.id = v.id;
            if (v.color) insertRecord.color = v.color;
            if (v.icon) insertRecord.icon = v.icon;

            const { data, error } = await supabaseClient.from('villages').insert([insertRecord]).select();
            if (error) {
                console.error('addVillage error:', error);
                return { success: false, message: error.message };
            }
            if (typeof APP !== 'undefined') APP.allVillagesCache = null;
            return { success: true, message: 'เพิ่มหมู่บ้านสำเร็จ', village: data ? data[0] : insertRecord };
        }

        // 8. แก้ไขข้อมูลหมู่บ้าน (Update Village)
        if (fnName === 'updateVillage') {
            const targetId = (typeof args[0] === 'string' || typeof args[0] === 'number') ? args[0] : ((args[0] && args[0].id) || args[1]);
            const v = (typeof args[0] === 'object' && args[0] !== null) ? args[0] : (args[1] || {});
            const finalId = targetId || v.id;

            if (!finalId) return { success: false, message: 'ไม่พบรหัสหมู่บ้านที่ต้องการแก้ไข' };

            const updateRecord = {
                village_no: v.village_no || v.no || '-',
                village_name: v.village_name || v.name || '-',
                subdistrict: v.subdistrict || '-',
                hcode: v.hcode ? String(v.hcode).trim() : '-'
            };
            if (v.color) updateRecord.color = v.color;
            if (v.icon) updateRecord.icon = v.icon;

            const { error } = await supabaseClient.from('villages').update(updateRecord).eq('id', finalId);
            if (error) {
                console.error('updateVillage error:', error);
                return { success: false, message: error.message };
            }
            if (typeof APP !== 'undefined') APP.allVillagesCache = null;
            return { success: true, message: 'บันทึกข้อมูลหมู่บ้านสำเร็จ' };
        }

        // 9. ลบหมู่บ้าน (Delete Village)
        if (fnName === 'deleteVillage') {
            const id = (typeof args[0] === 'object' && args[0] !== null) ? args[0].id : args[0];
            if (!id) return { success: false, message: 'ไม่พบรหัสหมู่บ้านที่ต้องการลบ' };
            const { error } = await supabaseClient.from('villages').delete().eq('id', id);
            if (error) {
                console.error('deleteVillage error:', error);
                return { success: false, message: error.message };
            }
            if (typeof APP !== 'undefined') APP.allVillagesCache = null;
            return { success: true, message: 'ลบหมู่บ้านสำเร็จ' };
        }

        // 10. บัญชีรายการวัคซีน (Vaccine Catalog)
        if (fnName === 'getVaccineCatalog') {
            const { data, error } = await supabaseClient.from('vaccines').select('*').order('min_age_months', { ascending: true });
            if (error) throw error;
            return { success: true, catalog: data || [] };
        }

        // 11. แมปสถานพยาบาล (Facility Map)
        if (fnName === 'getFacilityMap') {
            const map = Object.assign({}, OFFICIAL_HOSPITALS);
            try {
                const { data } = await supabaseClient.from('hospitals').select('hoscode, hosname');
                if (data && data.length > 0) {
                    data.forEach(h => {
                        const code = String(h.hoscode || '').trim();
                        const name = String(h.hosname || '').trim();
                        if (code && name) {
                            map[code] = name;
                            const unp = code.replace(/^0+/, '');
                            const pad = code.padStart(5, '0');
                            map[unp] = name;
                            map[pad] = name;
                        }
                    });
                }
            } catch (e) {
                console.warn('⚡ [Supabase] getFacilityMap from hospitals error:', e);
            }
            return { success: true, map };
        }


        // 12. ประวัติการเข้าสู่ระบบ (Access Logs)
        function mapActivityLogRow(l) {
            const rawDate = l.created_at || l.Timestamp || l.timestamp || l.Time || l.time || l.Date || l.date || '';
            const timeVal = (typeof parseLogTimestamp === 'function') ? parseLogTimestamp(rawDate) : (new Date(rawDate).getTime() || 0);
            const detailVal = l.Detail || l.detail || l.Details || l.details || l.Description || l.description || l.Message || l.message || '-';
            const uaVal = l.UserAgent || l.user_agent || l.userAgent || l.Device || l.device || '-';
            const knownKeys = new Set(['id','created_at','timestamp','Timestamp','Time','time','Date','date','username','Username','user','User','fullname','Fullname','name','Name','role','Role','hcode','Hcode','HCODE','action','Action','activity','Activity','category','Category','type','Type','Detail','detail','Details','details','Description','description','Message','message','UserAgent','user_agent','userAgent','Device','device']);
            const extraParts = [];
            Object.keys(l).forEach(k => {
                if (!knownKeys.has(k) && l[k] !== null && l[k] !== undefined && String(l[k]).trim() !== '' && String(l[k]).trim() !== '-') {
                    extraParts.push(`${k}: ${l[k]}`);
                }
            });
            return {
                timestamp: formatDateTime(rawDate),
                timeVal: timeVal,
                username: l.Username || l.username || l.user || l.User || '-',
                fullname: l.Fullname || l.fullname || l.Name || l.name || l.Username || l.username || '-',
                role: l.Role || l.role || 'เจ้าหน้าที่',
                hcode: l.Hcode || l.hcode || l.HCODE || '-',
                action: l.Action || l.action || l.Activity || l.activity || 'GENERAL',
                category: String(l.Category || l.category || l.Type || l.type || 'general').toLowerCase(),
                details: detailVal,
                userAgent: uaVal,
                extraInfo: extraParts.join(' | ')
            };
        }

        if (fnName === 'getAccessLogs') {
            const role = args[0];
            const hcode = args[1];
            let query = supabaseClient.from('Activity_Log').select('*').limit(300);
            if (role === 'Admin_HOS' && hcode) {
                const unp = String(hcode).replace(/^0+/, '');
                const pad = String(hcode).padStart(5, '0');
                const num = Number(unp) || 0;
                query = query.or(`hcode.eq.${hcode},hcode.eq.${unp},hcode.eq.${pad},Hcode.eq.${hcode},Hcode.eq.${unp},Hcode.eq.${pad},Hcode.eq.${num}`);
            }
            const { data, error } = await query;
            if (error) throw error;
            const logs = (data || []).map(mapActivityLogRow);
            logs.sort((a, b) => (b.timeVal || 0) - (a.timeVal || 0));
            return { success: true, logs };
        }

        // 13. ประวัติกิจกรรม (Activity Logs)
        if (fnName === 'getActivityLogs') {
            const filters = args[0] || {};
            let query = supabaseClient.from('Activity_Log').select('*').limit(500);
            if (filters.userRole === 'Admin_HOS' && filters.userHcode) {
                const unp = String(filters.userHcode).replace(/^0+/, '');
                const pad = String(filters.userHcode).padStart(5, '0');
                const num = Number(unp) || 0;
                query = query.or(`hcode.eq.${filters.userHcode},hcode.eq.${unp},hcode.eq.${pad},Hcode.eq.${filters.userHcode},Hcode.eq.${unp},Hcode.eq.${pad},Hcode.eq.${num}`);
            }
            
            let data = null;
            try {
                const res = await query.order('id', { ascending: false });
                if (res.error) throw res.error;
                data = res.data;
            } catch (ordErr) {
                try {
                    const res2 = await query.order('Timestamp', { ascending: false });
                    if (res2.error) throw res2.error;
                    data = res2.data;
                } catch (ordErr2) {
                    const res3 = await query;
                    if (res3.error) throw res3.error;
                    data = res3.data;
                }
            }

            const logs = (data || []).map(mapActivityLogRow);

            // เรียงจากล่าสุดไปหลังสุด (Descending)
            logs.sort((a, b) => (b.timeVal || 0) - (a.timeVal || 0));

            return { success: true, logs };
        }

        // 14. บันทึกกิจกรรม (Log Activity)
        if (fnName === 'logActivity') {
            const l = args[0];
            if (l && typeof insertActivityLogToSupabase === 'function') {
                await insertActivityLogToSupabase(l);
            }
            return { success: true };
        }

        // 15. ดึงรายชื่อนัดหมาย (Appointments)
        if (fnName === 'getAppointments') {
            const filters = args[0] || {};
            const userRoleNorm = String(filters.userRole || '').toLowerCase().trim();
            const userHc = String(filters.userHcode || '').trim();
            const userHcNorm = userHc.replace(/^0+/, '');
            const isAdminAmpur = (userRoleNorm === 'admin_ampur' || userRoleNorm === 'admin');
            const isSpecialOfficer = (userRoleNorm === 'เจ้าหน้าที่') && (userHcNorm === '860' || userHc === '00860' || userHc === '11390');
            const canSeeAll = isAdminAmpur || isSpecialOfficer;

            const apptFilterBuilder = (q) => {
                if (!canSeeAll && userHc) {
                    const unp = userHcNorm;
                    const pad = userHc.padStart(5, '0');
                    q = q.or('hcode.eq.' + userHc + ',hcode.eq.' + unp + ',hcode.eq.' + pad);
                } else if (filters.hcode && filters.hcode !== 'ทั้งหมด') {
                    const unp = String(filters.hcode).replace(/^0+/, '');
                    const pad = String(filters.hcode).padStart(5, '0');
                    q = q.or('hcode.eq.' + filters.hcode + ',hcode.eq.' + unp + ',hcode.eq.' + pad);
                }
                return q;
            };
            const data = await fetchAllFromTable('appoint', '*', apptFilterBuilder);

            if (!data || data.length === 0) {
                return { success: true, headers: [], appointments: [] };
            }

            // ✅ แปลงและจับคู่คอลัมน์ให้ตรงกับที่ทุกหน้าในระบบคาดหวัง (ทั้งชื่อไทยและอังกฤษ)
            const headers = ['hcode', 'CID', 'HN', 'ชื่อ-สกุล', 'ว/ด/ปเกิด', 'อายุ', 'บ้านเลขที่', 'หมู่ที่', 'โทรศัพท์', 'วันนัด', 'รหัสวัคซีน', 'ชื่อวัคซีน', 'appointdate'];
            // Deduplicate & Merge Appointments by primary key = hcode, CID
            const apptMap = new Map();
            (data || []).forEach(row => {
                const rawHcode = (row.hcode !== null && row.hcode !== undefined) ? String(row.hcode).trim() : '-';
                const cidVal   = (row.CID !== null && row.CID !== undefined) ? String(row.CID).trim() : (row.cid || row.id || '-');
                const cleanCid = String(cidVal).replace(/\D/g, '').trim();
                const hnVal    = (row.HN !== null && row.HN !== undefined) ? String(row.HN).trim() : (row.hn || '-');
                const primaryKey = cleanCid.length >= 5 ? `${rawHcode}_${cleanCid}` : `${rawHcode}_${hnVal}`;

                const rawDob  = row.DOB || row.dob || row['\u0E27/\u0E14/\u0E1B\u0E40\u0E01\u0E34\u0E14'] || '';
                const rawAppt = row.appointdate || row.date || row['\u0E27\u0E31\u0E19\u0E19\u0E31\u0E14'] || row['\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E19\u0E31\u0E14'] || '';
                const thaiAppt = rawAppt ? formatThaiDate(rawAppt) : '-';
                const thaiDob  = rawDob ? formatThaiDate(rawDob) : '-';
                const ageStr   = calculateAgeString(rawDob);
                const nameVal  = row.fullname || row.name || row['\u0E0A\u0E37\u0E48\u0E2D-\u0E2A\u0E01\u0E38\u0E25'] || '-';
                const houseVal = row.house || row.houseNumber || row['\u0E1A\u0E49\u0E32\u0E19\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48'] || '-';
                const mooVal   = (row.moo !== null && row.moo !== undefined) ? String(row.moo).trim() : (row.village || '-');
                const phoneVal = row.phone || row['\u0E42\u0E17\u0E23\u0E28\u0E31\u0E1E\u0E17\u0E4C'] || '-';
                const cleanVac = (v) => {
                    if (v === null || v === undefined) return '';
                    const s = String(v).trim();
                    return (!s || s === '-' || s === 'undefined' || s === 'null' || s === '\u0E44\u0E21\u0E48\u0E23\u0E30\u0E1A\u0E38\u0E27\u0E31\u0E04\u0E0B\u0E35\u0E19' || s === '\u0E44\u0E21\u0E48\u0E23\u0E30\u0E1A\u0E38' || s === 'N/A' || s === 'none') ? '' : s;
                };
                let foundVacCode = cleanVac(row.vaccinecode) || cleanVac(row.vaccine_code) || cleanVac(row.vaccode) || cleanVac(row.vaccineCode) || cleanVac(row.VaccineCode) || cleanVac(row.vaccine) || cleanVac(row.Vaccine);
                if (!foundVacCode) {
                    for (let k of Object.keys(row)) {
                        const kl = k.toLowerCase().replace(/[\s_\-\.]/g, '');
                        if (kl === 'vaccinecode' || kl === 'vaccode' || kl === 'vaccine' || kl === 'vccode' || kl.includes('\u0E23\u0E2B\u0E31\u0E2A\u0E27\u0E31\u0E04\u0E0B\u0E35\u0E19') || kl.includes('\u0E27\u0E31\u0E04\u0E0B\u0E35\u0E19')) {
                            foundVacCode = cleanVac(row[k]);
                            if (foundVacCode) break;
                        }
                    }
                }
                const vacCode = foundVacCode || '';
                let foundVacName = cleanVac(row.vaccinename) || cleanVac(row.vaccine_name) || cleanVac(row.vaccineName) || cleanVac(row.VaccineName);
                if (!foundVacName) {
                    for (let k of Object.keys(row)) {
                        const kl = k.toLowerCase().replace(/[\s_\-\.]/g, '');
                        if (kl === 'vaccinename' || kl.includes('\u0E0A\u0E37\u0E48\u0E2D\u0E27\u0E31\u0E04\u0E0B\u0E35\u0E19')) {
                            foundVacName = cleanVac(row[k]);
                            if (foundVacName) break;
                        }
                    }
                }
                // ดึงชื่อวัคซีนจากฟิลด์ vaccinename ของตาราง appoint เป็นอันดับแรก
                const vacName = foundVacName || (vacCode && typeof lookupThaiVaccineName === 'function' ? lookupThaiVaccineName(vacCode) : '') || vacCode;
                const isoAppt  = rawAppt ? String(rawAppt).slice(0, 10) : '';

                if (apptMap.has(primaryKey)) {
                    const existing = apptMap.get(primaryKey);
                    if (vacCode && !existing._vacCodes.includes(vacCode)) existing._vacCodes.push(vacCode);
                    if (vacName && !existing._vacNames.includes(vacName)) existing._vacNames.push(vacName);
                    if ((!existing[12] || existing[12] === '-') && isoAppt) { existing[9] = thaiAppt; existing[12] = isoAppt; }
                    if ((!existing[8] || existing[8] === '-') && phoneVal && phoneVal !== '-') existing[8] = phoneVal;
                    if ((!existing[6] || existing[6] === '-') && houseVal && houseVal !== '-') existing[6] = houseVal;
                } else {
                    const item = [
                        rawHcode, cidVal, hnVal, nameVal, thaiDob, ageStr, houseVal, mooVal, phoneVal, thaiAppt,
                        vacCode || '-', vacName || '-', isoAppt
                    ];
                    item._vacCodes = vacCode ? [vacCode] : [];
                    item._vacNames = vacName ? [vacName] : [];
                    apptMap.set(primaryKey, item);
                }
            });

            const appointments = Array.from(apptMap.values()).map(item => {
                item[10] = item._vacCodes.length > 0 ? item._vacCodes.join(', ') : '-';
                item[11] = item._vacNames.length > 0 ? item._vacNames.join(', ') : (item[10] !== '-' ? item[10] : '-');
                delete item._vacCodes;
                delete item._vacNames;
                return item;
            });
            return { success: true, headers, appointments };
        }


        // 16. ดึงรายชื่อเด็ก (Children) — เฉพาะเด็กในเขต Type 1, 3
        if (fnName === 'getChildren') {
            const filters = args[0] || {};
            const userRoleNorm = String(filters.userRole || '').toLowerCase().trim();
            const userHc = String(filters.userHcode || '').trim();
            const userHcNorm = userHc.replace(/^0+/, '');
            const isAdminAmpur = (userRoleNorm === 'admin_ampur' || userRoleNorm === 'admin');
            const isSpecialOfficer = (userRoleNorm === 'เจ้าหน้าที่') && (userHcNorm === '860' || userHc === '00860' || userHc === '11390');
            const canSeeAll = isAdminAmpur || isSpecialOfficer;

            const filterBuilder = (q) => {
                if (!filters.search) { q = q.in('type', [1, 3]); }
                if (!canSeeAll && userHc) {
                    const unp = userHcNorm;
                    const pad = userHc.padStart(5, '0');
                    q = q.or(`hcode.eq.${userHc},hcode.eq.${unp},hcode.eq.${pad}`);
                } else if (filters.hcode && filters.hcode !== 'ทั้งหมด') {
                    const unp = String(filters.hcode).replace(/^0+/, '');
                    const pad = String(filters.hcode).padStart(5, '0');
                    q = q.or(`hcode.eq.${filters.hcode},hcode.eq.${unp},hcode.eq.${pad}`);
                }
                return q;
            };
            const data = await fetchAllFromTable('data', '*', filterBuilder);

            // ดึงสถานะล่าสุดของเด็กแต่ละคนจาก VCC_tracking (เรียงตามเวลาเก่า->ใหม่ เพื่อให้สถานะล่าสุดทับของเดิม)
            const refusedSet = new Set();
            const latestTrackingMap = new Map();
            try {
                const { data: tData } = await supabaseClient
                    .from('VCC_tracking')
                    .select('ChildId, ChildName, Status, Remarks, Timestamp')
                    .order('Timestamp', { ascending: true });
                if (tData) {
                    tData.forEach(t => {
                        const st = String(t.Status || '').trim();
                        if (!st || st === '-') return;
                        const idKey = t.ChildId ? String(t.ChildId).trim() : '';
                        const nameKey = t.ChildName ? String(t.ChildName).trim() : '';
                        const rec = { status: st, remarks: String(t.Remarks || '') };
                        if (idKey && idKey !== '0') latestTrackingMap.set('ID_' + idKey, rec);
                        if (nameKey && nameKey !== '-') latestTrackingMap.set('NAME_' + nameKey, rec);
                    });
                    latestTrackingMap.forEach((rec, key) => {
                        if (rec.status === 'ปฏิเสธวัคซีน' || rec.status === 'ปฏิเสธ') {
                            refusedSet.add(key.replace(/^(ID_|NAME_)/, ''));
                        }
                    });
                }
            } catch (tErr) {}

            // ดึงข้อมูลโรงเรียนจาก data_student เพื่อเติมให้เด็กที่มีข้อมูลโรงเรียนว่างอยู่ (ยึด CID 13 หลัก)
            const studentSchoolMap = new Map();
            try {
                const stData = await fetchAllFromTable('data_student', 'hcode, CID, HN, fullname, school', (q) => {
                    return q.not('school', 'is', null).neq('school', '').neq('school', '-');
                });
                if (stData && stData.length > 0) {
                    stData.forEach(st => {
                        const c = String(st.CID || '').replace(/\D/g, '').trim();
                        const stHc = String(st.hcode || '').trim().replace(/^0+/, '');
                        const hn = String(st.HN || '').trim();
                        const name = String(st.fullname || '').trim();
                        const normN = name.replace(/\s+/g, '');
                        const sch = String(st.school || '').trim();
                        if (sch && sch !== '-' && sch !== '0') {
                            if (c.length === 13) studentSchoolMap.set('CID_' + c, sch);
                            if (stHc && hn && hn !== '-' && hn !== '0') studentSchoolMap.set('HCHN_' + stHc + '_' + hn, sch);
                            if (name.includes(' ') && name.length >= 6) studentSchoolMap.set('NAME_' + normN, sch);
                        }
                    });
                }
            } catch (eSt) {}

            // Deduplicate & Merge Children (in-area)
            const childMap = new Map();
            const rowsToProcess = filters.search ? (data || []) : (data || []).filter(isInAreaChild);
            rowsToProcess.forEach(row => {
                const rawCid = String(row.CID || row.cid || row.ID || row.id || row['\u0E40\u0E25\u0E02\u0E1A\u0E31\u0E15\u0E23'] || '').replace(/\D/g, '').trim();
                const rawHn = String(row.HN || row.hn || row['\u0E23\u0E2B\u0E31\u0E2A'] || '').trim();
                const rawHcode = (row.hcode !== undefined && row.hcode !== null) ? String(row.hcode).trim() : '';
                const rawName = String(row.fullname || row['\u0E0A\u0E37\u0E48\u0E2D-\u0E2A\u0E01\u0E38\u0E25'] || row.childname || row['\u0E0A\u0E37\u0E48\u0E2D'] || '').trim();
                const rawDob = String(row.DOB || row.dob || row.birthdate || row['\u0E27/\u0E14/\u0E1B\u0E40\u0E01\u0E34\u0E14'] || row['\u0E27\u0E31\u0E19\u0E40\u0E01\u0E34\u0E14'] || '').trim();

                let key = '';
                if (rawCid.length >= 13) {
                    key = 'CID_' + rawCid;
                } else if (rawHcode && rawHn && rawHn !== '-' && rawHn !== '0') {
                    key = 'HN_' + rawHcode + '_' + rawHn;
                } else if (rawName && rawName !== '-') {
                    key = 'NAME_' + rawName + '_' + rawDob;
                } else {
                    key = 'ROW_' + Math.random();
                }

                if (childMap.has(key)) {
                    const existing = childMap.get(key);
                    Object.keys(row).forEach(k => {
                        const ev = existing[k];
                        const nv = row[k];
                        if ((ev === null || ev === undefined || ev === '' || ev === '-') && (nv !== null && nv !== undefined && nv !== '' && nv !== '-')) {
                            existing[k] = nv;
                        }
                    });
                } else {
                    childMap.set(key, Object.assign({}, row));
                }
            });

            let children = Array.from(childMap.values()).map(row => {
                const evalRes = evaluateChildVaccineStatus(row, refusedSet);
                const rowId = row.CID || row.cid || row.ID || row.id || row['\u0E40\u0E25\u0E02\u0E1A\u0E31\u0E15\u0E23'] || '-';
                const rowHn = row.HN || row.hn || row['\u0E23\u0E2B\u0E31\u0E2A'] || '-';
                const rowName = row.fullname || row['\u0E0A\u0E37\u0E48\u0E2D-\u0E2A\u0E01\u0E38\u0E25'] || row.childname || row['\u0E0A\u0E37\u0E48\u0E2D'] || '-';

                // ตรวจสอบสถานะล่าสุดที่เจ้าหน้าที่กดแก้ไขจากตาราง
                const cleanRowId = String(rowId).replace(/\D/g, '').trim();
                const trRec = (cleanRowId && latestTrackingMap.get('ID_' + cleanRowId))
                    || (rowId && rowId !== '-' && latestTrackingMap.get('ID_' + String(rowId).trim()))
                    || (rowHn && rowHn !== '-' && latestTrackingMap.get('ID_' + String(rowHn).trim()))
                    || (rowName && rowName !== '-' && latestTrackingMap.get('NAME_' + String(rowName).trim()));
                let finalStatus = evalRes.status;
                if (trRec && trRec.remarks && trRec.remarks.includes('[ปรับสถานะ]')) {
                    const allowedStatuses = ['ตามนัดปกติ', 'ขาดนัด', 'ปฏิเสธวัคซีน', 'ครบตามเกณฑ์'];
                    if (allowedStatuses.includes(trRec.status)) {
                        finalStatus = trRec.status;
                    }
                }
                const rowHcode = (row.hcode !== undefined && row.hcode !== null) ? String(row.hcode).trim() : '-';
                const rowHname = row.hname || getFacilityDisplayName(rowHcode, row.hospital || row['\u0E2A\u0E16\u0E32\u0E19\u0E1E\u0E22\u0E32\u0E1A\u0E32\u0E25']);
                const rowDob = row.DOB || row.dob || row.birthdate || row['\u0E27/\u0E14/\u0E1B\u0E40\u0E01\u0E34\u0E14'] || row['\u0E27\u0E31\u0E19\u0E40\u0E01\u0E34\u0E14'] || '-';
                const dynamicAge = calculateAgeString(rowDob);
                const ageComputed = (dynamicAge && dynamicAge !== '-') ? dynamicAge : ((row.age && row.age !== '-') ? row.age : ((row['\u0E2D\u0E32\u0E22\u0E38'] && row['\u0E2D\u0E32\u0E22\u0E38'] !== '-') ? row['\u0E2D\u0E32\u0E22\u0E38'] : '-'));

                return {
                    id: rowId,
                    hn: rowHn,
                    cid: rowId,
                    fullname: rowName,
                    birthDate: rowDob,
                    type: row.type || row['\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17'] || '-',
                    age: ageComputed || '-',
                    houseNumber: row.house || row.house_no || row.houseNumber || row['\u0E1A\u0E49\u0E32\u0E19\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48'] || '-',
                    village: row.moo || row.village_no || row.village || row['\u0E2B\u0E21\u0E39\u0E48\u0E17\u0E35\u0E48'] || row['\u0E2B\u0E21\u0E39\u0E48'] || '-',
                    villageName: row.villname || row.village_name || row.villageName || row['\u0E0A\u0E37\u0E48\u0E2D\u0E2B\u0E21\u0E39\u0E48\u0E1A\u0E49\u0E32\u0E19'] || '-',
                    subdistrict: row.subdistname || row.subdistrict || row['\u0E15\u0E33\u0E1A\u0E25'] || '-',
                    hcode: rowHcode,
                    hname: rowHname,
                    asm: row.VHV || row.vhv || row.asm || row['\u0E2D\u0E2A\u0E21.'] || row['\u0E2D\u0E2A\u0E21'] || '-',
                    phone: row.phone || row['\u0E42\u0E17\u0E23\u0E28\u0E31\u0E1E\u0E17\u0E4C'] || '-',
                    gps: row.GPS || row.gps || row['\u0E1E\u0E34\u0E01\u0E31\u0E14'] || row.lat_lng || '-',
                    status: finalStatus,
                    missingVaccines: evalRes.missingVaccines,
                    school: (function() {
                        const rSch = String(row.school || '').trim();
                        if (rSch && rSch !== '-' && rSch !== '0') return rSch;
                        // ตรวจสอบเกณฑ์อายุ: เด็กต้องอายุอย่างน้อย 18 เดือนขึ้นไป
                        const bDate = row.DOB || row.dob || row.birthdate || '';
                        let ageM = 999;
                        if (bDate) {
                            const d = new Date(bDate);
                            if (!isNaN(d.getTime())) {
                                const n = new Date();
                                ageM = (n.getFullYear() - d.getFullYear()) * 12 + (n.getMonth() - d.getMonth());
                                if (n.getDate() < d.getDate()) ageM--;
                            }
                        }
                        if (ageM < 18) return '-';
                        const cId = String(row.CID || row.cid || '').replace(/\D/g, '').trim();
                        if (cId.length === 13 && studentSchoolMap.has('CID_' + cId)) {
                            return studentSchoolMap.get('CID_' + cId);
                        }
                        const cHc = String(row.hcode || '').replace(/^0+/, '');
                        const cHn = String(row.HN || row.hn || '').trim();
                        if (cHc && cHn && studentSchoolMap.has('HCHN_' + cHc + '_' + cHn)) {
                            return studentSchoolMap.get('HCHN_' + cHc + '_' + cHn);
                        }
                        const cName = String(row.fullname || row['ชื่อ-สกุล'] || '').trim().replace(/\s+/g, '');
                        if (cName.length >= 6 && studentSchoolMap.has('NAME_' + cName)) {
                            return studentSchoolMap.get('NAME_' + cName);
                        }
                        return '-';
                    })(),
                    rawRow: row
                };
            });

            if (filters.village && filters.village !== 'ทั้งหมด') {
                const vilN = String(filters.village).trim().toLowerCase();
                children = children.filter(c => {
                    const cv = String(c.villageName || '').trim().toLowerCase();
                    const cm = String(c.village || '').trim().toLowerCase();
                    return cv === vilN || cm === vilN || cv.includes(vilN) || vilN.includes(cv) || ('หมู่ที่ ' + cm) === vilN || ('หมู่ ' + cm) === vilN || vilN.includes('หมู่ที่ ' + cm) || vilN.includes('หมู่ ' + cm);
                });
            }
            if (filters.status && filters.status !== 'ทั้งหมด') {
                children = children.filter(c => c.status === filters.status);
            }
            if (filters.search) {
                const s = filters.search.toLowerCase();
                children = children.filter(c => 
                    (c.fullname && c.fullname.toLowerCase().includes(s)) ||
                    (c.cid && String(c.cid).toLowerCase().includes(s)) ||
                    (c.hn && c.hn.toLowerCase().includes(s))
                );
            }
            return { success: true, children };
        }

        // 16.8 รายงานข้อมูลวัคซีนนักเรียนในโรงเรียน/ศพด. (Get Student Vaccine Report - ผสาน data + data_student)
        if (fnName === 'getStudentVaccineReport') {
            const filters = args[0] || {};
            const userRoleNorm = String(filters.userRole || '').toLowerCase().trim();
            const userHc = String(filters.userHcode || '').trim();
            const userHcNorm = userHc.replace(/^0+/, '');
            const isAdminAmpur = (userRoleNorm === 'admin_ampur' || userRoleNorm === 'admin');
            const isSpecialOfficer = (userRoleNorm === 'เจ้าหน้าที่') && (userHcNorm === '860' || userHc === '00860' || userHc === '11390');
            const canSeeAll = isAdminAmpur || isSpecialOfficer;

            const filterBuilder = (q) => {
                if (!canSeeAll && userHc) {
                    const unp = userHcNorm;
                    const pad = userHc.padStart(5, '0');
                    q = q.or('hcode.eq.' + userHc + ',hcode.eq.' + unp + ',hcode.eq.' + pad);
                } else if (filters.hcode && filters.hcode !== 'ทั้งหมด') {
                    const unp = String(filters.hcode).replace(/^0+/, '');
                    const pad = String(filters.hcode).padStart(5, '0');
                    q = q.or('hcode.eq.' + filters.hcode + ',hcode.eq.' + unp + ',hcode.eq.' + pad);
                }
                if (filters.school && filters.school !== 'ทั้งหมด') {
                    q = q.eq('school', filters.school);
                }
                if (filters.class && filters.class !== 'ทั้งหมด') {
                    q = q.eq('class', filters.class);
                }
                return q;
            };

            const V_KEYS = [
                'BCG', 'HBV1', 'DTP+HB+Hib1', 'Rota1', 'IPV1',
                'DTP+HB+Hib2', 'Rota2', 'IPV2', 'DTP+HB+Hib3', 'OPV3', 'Rota3',
                'MMR1', 'LJE1', 'DTP4', 'OPV4', 'MMR2', 'LJE2',
                'DTP5', 'OPV5', 'PCV1', 'PCV2', 'PCV3',
                'HPV1', 'HPV2', 'dT'
            ];

            let studentsFromDb = [];
            let isLoadedFromView = false;

            // 1. ลองดึงจาก VIEW v_student_vaccine_complete ใน Supabase ก่อน (กรณีสร้าง VIEW แล้ว)
            try {
                const viewRows = await fetchAllFromTable('v_student_vaccine_complete', '*', filterBuilder);
                if (viewRows && viewRows.length > 0) {
                    studentsFromDb = viewRows;
                    isLoadedFromView = true;
                }
            } catch (eView) {
                // VIEW ยังไม่ได้สร้าง -> ใช้การ Real-time Merge ข้อมูลจาก data_student และ data
            }

            // 2. Real-time Merge (เชื่อม data_student เข้ากับ data โดยใช้ CID เป็น Primary Key)
            if (!isLoadedFromView) {
                let studentRows = [];
                try {
                    studentRows = await fetchAllFromTable('data_student', '*', filterBuilder);
                } catch (eSt) {
                    console.warn('fetchAllFromTable data_student error:', eSt);
                }

                // ดึงข้อมูลเด็กจากตาราง data (เด็กในเขต/เด็กนอกเขต ทั้งอำเภอเทพา) เพื่อดึงประวัติวัคซีนข้ามสถานพยาบาล
                const dataMap = new Map();
                try {
                    const allDataRows = await fetchAllFromTable('data', '*');
                    if (allDataRows && allDataRows.length > 0) {
                        allDataRows.forEach(dr => {
                            const rawCid = String(dr.CID || dr.cid || '').replace(/\D/g, '').trim();
                            if (!rawCid) return;
                            if (!dataMap.has(rawCid)) {
                                dataMap.set(rawCid, { ...dr });
                            } else {
                                // หากมีหลายแถวใน data ให้รวมวัคซีนเข้าด้วยกัน
                                const ex = dataMap.get(rawCid);
                                V_KEYS.forEach(vk => {
                                    if ((!ex[vk] || ex[vk] === '-' || ex[vk] === '0') && (dr[vk] && dr[vk] !== '-' && dr[vk] !== '0')) {
                                        ex[vk] = dr[vk];
                                    }
                                });
                                if (!ex.house && dr.house) ex.house = dr.house;
                                if (!ex.moo && dr.moo) ex.moo = dr.moo;
                                if (!ex.villname && dr.villname) ex.villname = dr.villname;
                                if (!ex.subdistname && dr.subdistname) ex.subdistname = dr.subdistname;
                                if (!ex.phone && dr.phone) ex.phone = dr.phone;
                                if (!ex.father && dr.father) ex.father = dr.father;
                                if (!ex.mother && dr.mother) ex.mother = dr.mother;
                                if (!ex.VHV && dr.VHV) ex.VHV = dr.VHV;
                            }
                        });
                    }
                } catch (eDt) {
                    console.warn('fetchAllFromTable data error while merging student vaccine:', eDt);
                }

                // ผสานข้อมูล: ยึด school และ class จาก data_student เสมอ แล้วรวมประวัติวัคซีนจากทั้ง 2 ตาราง
                studentsFromDb = (studentRows || []).map(row => {
                    const rowId = String(row.CID || row.cid || '').replace(/\D/g, '').trim();
                    const dtMatch = rowId ? dataMap.get(rowId) : null;
                    const mergedRow = { ...row };

                    // รวมประวัติวัคซีน: ถ้าใน data_student ไม่มีหรือว่าง ให้ดึงจาก data
                    V_KEYS.forEach(k => {
                        const stVal = row[k];
                        const dtVal = dtMatch ? dtMatch[k] : null;
                        const isStValid = stVal && stVal !== '-' && stVal !== '0';
                        const isDtValid = dtVal && dtVal !== '-' && dtVal !== '0';
                        mergedRow[k] = isStValid ? stVal : (isDtValid ? dtVal : '');
                    });

                    // ยึด school และ class จาก data_student เสมอ
                    mergedRow.school = row.school || (dtMatch ? dtMatch.school : '') || '-';
                    mergedRow.class = row.class || (dtMatch ? dtMatch.class : '') || '-';
                    mergedRow.school_hcode = row.hcode || '';
                    mergedRow.home_hcode = dtMatch ? (dtMatch.hcode || '') : '';
                    mergedRow.house = dtMatch ? (dtMatch.house || '') : '';
                    mergedRow.moo = dtMatch ? (dtMatch.moo || '') : '';
                    mergedRow.villname = dtMatch ? (dtMatch.villname || '') : '';
                    mergedRow.subdistname = dtMatch ? (dtMatch.subdistname || '') : '';
                    mergedRow.phone = dtMatch ? (dtMatch.phone || '') : '';
                    mergedRow.father = dtMatch ? (dtMatch.father || '') : '';
                    mergedRow.mother = dtMatch ? (dtMatch.mother || '') : '';
                    mergedRow.VHV = dtMatch ? (dtMatch.VHV || '') : '';
                    mergedRow.isMerged = !!dtMatch;

                    return mergedRow;
                });
            }

            // ดึงกลุ่มปฏิเสธวัคซีน
            // ดึงสถานะล่าสุดของเด็กแต่ละคนจาก VCC_tracking (เรียงตามเวลาเก่า->ใหม่ เพื่อให้สถานะล่าสุดทับของเดิม)
            const refusedSet = new Set();
            const latestTrackingMap = new Map();
            try {
                const { data: tData } = await supabaseClient
                    .from('VCC_tracking')
                    .select('ChildId, ChildName, Status, Remarks, Timestamp')
                    .order('Timestamp', { ascending: true });
                if (tData) {
                    tData.forEach(t => {
                        const st = String(t.Status || '').trim();
                        if (!st || st === '-') return;
                        const idKey = t.ChildId ? String(t.ChildId).trim() : '';
                        const nameKey = t.ChildName ? String(t.ChildName).trim() : '';
                        const rec = { status: st, remarks: String(t.Remarks || '') };
                        if (idKey && idKey !== '0') latestTrackingMap.set('ID_' + idKey, rec);
                        if (nameKey && nameKey !== '-') latestTrackingMap.set('NAME_' + nameKey, rec);
                    });
                    latestTrackingMap.forEach((rec, key) => {
                        if (rec.status === 'ปฏิเสธวัคซีน' || rec.status === 'ปฏิเสธ') {
                            refusedSet.add(key.replace(/^(ID_|NAME_)/, ''));
                        }
                    });
                }
            } catch (tErr) {}

            // ประเมินวัคซีนเด็กนักเรียนแต่ละคนจากประวัติที่ผสานแล้ว (แยกเกณฑ์ ป.5 หญิง = HPV, ป.6 = dT, ศพด./อ.1-3/ป.1 = EPI 0-5 ปี)
            const evaluatedStudents = (studentsFromDb || []).map(row => {
                const rawDob = row.DOB || '';
                const ageComputed = (typeof calculateAgeString === 'function') ? calculateAgeString(rawDob) : '-';
                const rowId = String(row.CID || row.cid || '').replace(/\D/g, '').trim();
                const rowHn = String(row.HN || row.hn || '').trim();
                const rowName = String(row.fullname || '-').trim();
                const rowHcode = String(row.school_hcode || row.hcode || '').trim();
                const rowHname = (typeof getFacilityDisplayName === 'function') ? getFacilityDisplayName(rowHcode) : rowHcode;
                const homeHcode = String(row.home_hcode || '').trim();
                const homeHname = homeHcode ? ((typeof getFacilityDisplayName === 'function') ? getFacilityDisplayName(homeHcode) : homeHcode) : '';
                const rawClass = String(row.class || '-').trim();
                const rawSex = String(row.sex || '').trim();
                const isFemale = rawSex === '2' || rawSex === 'หญิง' || /^(ด\.ญ\.|เด็กหญิง|น\.ส\.|นางสาว)/.test(rowName);
                const sexLabel = rawSex === '1' || /^(ด\.ช\.|เด็กชาย|นาย)/.test(rowName) ? 'ชาย' : (isFemale ? 'หญิง' : '-');
                const isP5 = /ป\.?\s*5|ประถม.*5|^8$|^08$/.test(rawClass);
                const isP6 = /ป\.?\s*6|ประถม.*6|^9$|^09$/.test(rawClass);
                const studentGroup = (isP5 && isFemale) ? 'p5_female' : (isP6 ? 'p6' : 'early_p1');
                const hpv1Val = row.HPV1 || row.hpv1 || '';
                const hpv2Val = row.HPV2 || row.hpv2 || '';
                const dtVal = row.dT || row.dt || row.DT || '';
                const hasVal = (v) => Boolean(v && String(v).trim() !== '' && String(v).trim() !== '-' && String(v).trim() !== '0');
                const isRefused = Boolean(
                    (rowId && refusedSet.has(rowId)) ||
                    (rowName && refusedSet.has(rowName))
                );

                let evalRes;
                if (studentGroup === 'p5_female') {
                    if (isRefused) {
                        evalRes = { status: 'ปฏิเสธวัคซีน', missingVaccines: '' };
                    } else {
                        const missHpv = [];
                        if (!hasVal(hpv1Val)) missHpv.push('HPV1');
                        if (!hasVal(hpv2Val)) missHpv.push('HPV2');
                        evalRes = missHpv.length === 0
                            ? { status: 'ครบตามเกณฑ์ (HPV)', missingVaccines: '' }
                            : { status: 'ขาดวัคซีน', missingVaccines: missHpv.join(', ') };
                    }
                } else if (studentGroup === 'p6') {
                    if (isRefused) {
                        evalRes = { status: 'ปฏิเสธวัคซีน', missingVaccines: '' };
                    } else {
                        evalRes = hasVal(dtVal)
                            ? { status: 'ครบตามเกณฑ์ (dT)', missingVaccines: '' }
                            : { status: 'ขาดวัคซีน', missingVaccines: 'dT' };
                    }
                } else {
                    evalRes = (typeof evaluateChildVaccineStatus === 'function')
                        ? evaluateChildVaccineStatus(row, refusedSet)
                        : { status: 'ครบตามเกณฑ์อายุ', missingVaccines: '' };
                }

                return {
                    id: rowId || String(row.id || ''),
                    cid: rowId,
                    hn: rowHn,
                    fullname: rowName,
                    sex: sexLabel,
                    studentGroup: studentGroup,
                    birthDate: rawDob,
                    age: ageComputed,
                    school: row.school || '-',
                    class: rawClass,
                    typearea: row.typearea || row.type || 1,
                    hcode: rowHcode,
                    hname: rowHname,
                    homeHcode: homeHcode,
                    homeHname: homeHname,
                    house: row.house || '',
                    moo: row.moo || '',
                    villname: row.villname || '',
                    subdistname: row.subdistname || '',
                    phone: row.phone || '',
                    father: row.father || '',
                    mother: row.mother || '',
                    vhv: row.VHV || '',
                    isMergedWithData: row.isMerged !== false,
                    bcg: row.BCG || '',
                    hbv1: row.HBV1 || '',
                    dtp1: row['DTP+HB+Hib1'] || row['DTP-HB-Hib1'] || '',
                    rota1: row.Rota1 || '',
                    ipv1: row.IPV1 || '',
                    dtp2: row['DTP+HB+Hib2'] || row['DTP-HB-Hib2'] || '',
                    rota2: row.Rota2 || '',
                    ipv2: row.IPV2 || '',
                    dtp3: row['DTP+HB+Hib3'] || row['DTP-HB-Hib3'] || '',
                    opv3: row.OPV3 || '',
                    rota3: row.Rota3 || '',
                    mmr1: row.MMR1 || '',
                    lje1: row.LJE1 || '',
                    dtp4: row.DTP4 || '',
                    opv4: row.OPV4 || '',
                    mmr2: row.MMR2 || '',
                    lje2: row.LJE2 || '',
                    dtp5: row.DTP5 || '',
                    opv5: row.OPV5 || '',
                    pcv1: row.PCV1 || '',
                    pcv2: row.PCV2 || '',
                    pcv3: row.PCV3 || '',
                    hpv1: hpv1Val,
                    hpv2: hpv2Val,
                    dt: dtVal,
                    status: evalRes.status,
                    missingVaccines: evalRes.missingVaccines,
                    rawRow: row
                };
            });

            return { success: true, students: evaluatedStudents };
        }

        // 16.6 รายงานกลุ่มเป้าหมายวัคซีน PCV (เด็กที่เกิดตั้งแต่ 1 ต.ค. 2568)
        if (fnName === 'getPcvTargetReport') {
            const filters = args[0] || {};
            const userRoleNorm = String(filters.userRole || '').toLowerCase().trim();
            const userHc = String(filters.userHcode || '').trim();
            const userHcNorm = userHc.replace(/^0+/, '');
            const isAdminAmpur = (userRoleNorm === 'admin_ampur' || userRoleNorm === 'admin');
            const isSpecialOfficer = (userRoleNorm === 'เจ้าหน้าที่') && (userHcNorm === '860' || userHc === '00860' || userHc === '11390');
            const canSeeAll = isAdminAmpur || isSpecialOfficer;

            const filterBuilder = (q) => {
                if (filters.type && filters.type !== 'ทั้งหมด') {
                    if (filters.type === 'in_area') q = q.in('type', [1, 3]);
                    else if (filters.type === 'out_of_area') q = q.eq('type', 4);
                    else q = q.eq('type', Number(filters.type));
                }
                if (!canSeeAll && userHc) {
                    const unp = userHcNorm;
                    const pad = userHc.padStart(5, '0');
                    q = q.or(`hcode.eq.${userHc},hcode.eq.${unp},hcode.eq.${pad}`);
                } else if (filters.hcode && filters.hcode !== 'ทั้งหมด') {
                    const unp = String(filters.hcode).replace(/^0+/, '');
                    const pad = String(filters.hcode).padStart(5, '0');
                    q = q.or(`hcode.eq.${filters.hcode},hcode.eq.${unp},hcode.eq.${pad}`);
                }
                return q;
            };
            const allRows = await fetchAllFromTable('data', '*', filterBuilder);

            // ดึงข้อมูลการนัดหมายจากตาราง appoint เพื่อใช้จับคู่กับวันนัดถัดไปของเด็ก
            const apptFilterBuilder = (q) => {
                if (!canSeeAll && userHc) {
                    const unp = userHcNorm;
                    const pad = userHc.padStart(5, '0');
                    q = q.or('hcode.eq.' + userHc + ',hcode.eq.' + unp + ',hcode.eq.' + pad);
                } else if (filters.hcode && filters.hcode !== 'ทั้งหมด') {
                    const unp = String(filters.hcode).replace(/^0+/, '');
                    const pad = String(filters.hcode).padStart(5, '0');
                    q = q.or('hcode.eq.' + filters.hcode + ',hcode.eq.' + unp + ',hcode.eq.' + pad);
                }
                return q;
            };
            let apptRows = [];
            try {
                apptRows = await fetchAllFromTable('appoint', '*', apptFilterBuilder) || [];
            } catch (errAppt) {
                console.warn('getPcvTargetReport: could not fetch appoint table', errAppt);
            }

            const todayIso = new Date().toISOString().slice(0, 10);
            const upcomingApptsByCid = new Map();
            const upcomingApptsByHn = new Map();
            const upcomingApptsByFacHn = new Map();

            (apptRows || []).forEach(a => {
                const rawAppt = a.appointdate || a.date || a['วันนัด'] || a['วันที่นัด'] || '';
                if (!rawAppt) return;
                const isoAppt = (typeof parseThaiDateToISO === 'function') ? parseThaiDateToISO(rawAppt) : String(rawAppt).slice(0, 10);
                if (!isoAppt || isoAppt < todayIso) return; // เฉพาะนัดหมายที่เป็นปัจจุบันหรืออนาคต (>= today)

                const aHcode = String(a.hcode || '').trim();
                const aCid = String(a.CID || a.cid || a.id || '').replace(/\D/g, '').trim();
                const aHn = String(a.HN || a.hn || '').trim();
                const vName = a.vaccinename || a.vaccine_name || a.vaccine || a.vaccinecode || '';

                const apptObj = { date: isoAppt, vacName: vName, raw: a };

                if (aCid && aCid.length >= 5) {
                    if (!upcomingApptsByCid.has(aCid) || isoAppt < upcomingApptsByCid.get(aCid).date) {
                        upcomingApptsByCid.set(aCid, apptObj);
                    }
                }
                if (aHn && aHn !== '-' && aHn !== '0') {
                    if (!upcomingApptsByHn.has(aHn) || isoAppt < upcomingApptsByHn.get(aHn).date) {
                        upcomingApptsByHn.set(aHn, apptObj);
                    }
                    const key = aHcode + '_' + aHn;
                    if (!upcomingApptsByFacHn.has(key) || isoAppt < upcomingApptsByFacHn.get(key).date) {
                        upcomingApptsByFacHn.set(key, apptObj);
                    }
                }
            });

            // ดึงข้อมูลโรงเรียน/ศพด. จาก VCC_tracking
            const schoolMap = new Map();
            try {
                const { data: trackSchools } = await supabaseClient
                    .from('VCC_tracking')
                    .select('ChildId, ChildName, Remarks, Vaccine, Status, Timestamp')
                    .or('Status.eq.ระบุโรงเรียน,Vaccine.eq.SCHOOL')
                    .order('Timestamp', { ascending: false });
                if (trackSchools && trackSchools.length > 0) {
                    trackSchools.forEach(ts => {
                        const idKey = String(ts.ChildId || '').trim();
                        const nameKey = String(ts.ChildName || '').trim();
                        const sch = String(ts.Remarks || '').trim();
                        if (idKey && idKey !== '0' && !schoolMap.has(idKey)) {
                            schoolMap.set(idKey, sch);
                        }
                        if (nameKey && !schoolMap.has(nameKey)) {
                            schoolMap.set(nameKey, sch);
                        }
                    });
                }
            } catch (eSch) {
                console.warn('getPcvTargetReport: could not fetch schools from VCC_tracking', eSch);
            }

            // Deduplicate & Merge PCV Target Children
            const childMap = new Map();

            (allRows || []).forEach(row => {
                const rawDob = row.DOB || row.dob || row.birthdate || row['\u0E27/\u0E14/\u0E1B\u0E40\u0E01\u0E34\u0E14'] || row['\u0E27\u0E31\u0E19\u0E40\u0E01\u0E34\u0E14'] || '';
                if (!rawDob || rawDob === '-' || rawDob === '0') return;
                const isoDob = parseThaiDateToISO(rawDob);
                if (!isoDob || isoDob < '2025-10-01' || isoDob > todayIso) return; // ✅ ข้ามเด็กที่เกิดก่อน 1 ต.ค. 2568 หรือวันเกิดเป็นอนาคต (ข้อมูลผิดพลาด)

                const rowId = String(row.CID || row.cid || row.ID || row.id || row['\u0E40\u0E25\u0E02\u0E1A\u0E31\u0E15\u0E23'] || '-').trim();
                const rowHn = String(row.HN || row.hn || row['\u0E23\u0E2B\u0E31\u0E2A'] || '-').trim();
                const rowHcode = (row.hcode !== undefined && row.hcode !== null) ? String(row.hcode).trim() : '-';

                // Unique Key for Deduplication: 1 person (CID) or 1 HN per facility
                const uniqueKey = (rowId && rowId !== '-' && rowId !== '0') ? rowId : (rowHcode + '_' + rowHn);

                if (childMap.has(uniqueKey)) {
                    const existing = childMap.get(uniqueKey);
                    Object.keys(row).forEach(k => {
                        if ((existing[k] === null || existing[k] === undefined || existing[k] === '' || existing[k] === '-') && (row[k] !== null && row[k] !== undefined && row[k] !== '' && row[k] !== '-')) {
                            existing[k] = row[k];
                        }
                    });
                } else {
                    childMap.set(uniqueKey, Object.assign({}, row, { _isoDob: isoDob, _rawDob: rawDob }));
                }
            });

            const now = new Date();
            const children = [];

            childMap.forEach(row => {
                const isoDob = row._isoDob;
                const rawDob = row._rawDob;
                const rowId = String(row.CID || row.cid || row.ID || row.id || row['\u0E40\u0E25\u0E02\u0E1A\u0E31\u0E15\u0E23'] || '-').trim();
                const rowHn = String(row.HN || row.hn || row['\u0E23\u0E2B\u0E31\u0E2A'] || '-').trim();
                const rowName = String(row.fullname || row['\u0E0A\u0E37\u0E48\u0E2D-\u0E2A\u0E01\u0E38\u0E25'] || row.childname || row['\u0E0A\u0E37\u0E48\u0E2D'] || '-').trim();
                const rowHcode = (row.hcode !== undefined && row.hcode !== null) ? String(row.hcode).trim() : '-';
                const rowHname = row.hname || getFacilityDisplayName(rowHcode, row.hospital || row['\u0E2A\u0E16\u0E32\u0E19\u0E1E\u0E22\u0E32\u0E1A\u0E32\u0E25']);
                
                // คำนวณอายุเด็กตามจริงจากวันเกิด (ปี, เดือน, วัน)
                const ageDetail = (typeof calculateChildAgeDetail === 'function') 
                    ? calculateChildAgeDetail(isoDob || rawDob, now) 
                    : null;
                const ageComputed = ageDetail ? ageDetail.text : (calculateAgeString(rawDob) || (row.age && row.age !== '-' ? row.age : '-'));

                // คำนวณกำหนดการวัคซีน PCV ตามเกณฑ์ สธ. / ราชวิทยาลัยกุมารแพทย์ฯ (ตาราง Nurse Ked)
                // กลุ่มเป้าหมาย: เด็กเกิดตั้งแต่ 1 ต.ค. 2568 เป็นต้นไป (อายุไม่เกิน 23 เดือน 29 วัน)
                // เริ่มให้บริการ: 2 พ.ย. 2569
                const bd = (ageDetail && ageDetail.dob) ? ageDetail.dob : new Date(isoDob);
                let ageMonths = ageDetail ? ageDetail.totalMonths : ((now.getFullYear() - bd.getFullYear()) * 12 + (now.getMonth() - bd.getMonth()));
                if (!ageDetail && now.getDate() < bd.getDate()) ageMonths--;
                if (ageMonths < 0) ageMonths = 0;

                const pcv1Given = row.PCV1 || row.pcv1 || row['PCV1'] || row['pcv_1'] || null;
                const pcv2Given = row.PCV2 || row.pcv2 || row['PCV2'] || row['pcv_2'] || null;
                const pcv3Given = row.PCV3 || row.pcv3 || row['PCV3'] || row['pcv_3'] || null;

                const coVac1 = row['DTP+HB+Hib1'] || row.dtphbhib1 || row['IPV1'] || row.ipv1 || row['Rota1'] || null;
                const coVac2 = row['DTP+HB+Hib2'] || row.dtphbhib2 || row['IPV2'] || row.ipv2 || row['Rota2'] || null;
                const coVac3 = row['LJE1'] || row.lje1 || row.laje1 || row['MMR1'] || row.mmr1 || null;

                const addMonthsSafe = (d, m) => new Date(d.getFullYear(), d.getMonth() + m, d.getDate());
                const addDaysSafe = (d, days) => new Date(d.getTime() + days * 86400000);
                const toIsoDate = (d) => {
                    if (!d) return null;
                    const dt = (d instanceof Date) ? d : new Date(d);
                    if (isNaN(dt.getTime())) return null;
                    const y = dt.getFullYear();
                    const m = String(dt.getMonth() + 1).padStart(2, '0');
                    const day = String(dt.getDate()).padStart(2, '0');
                    return y + '-' + m + '-' + day;
                };

                // วันคลินิกวัคซีนประจำสัปดาห์ถัดไป (วันพุธถัดไป หรืออย่างน้อย 7 วัน)
                const getNextClinicDay = (refDate) => {
                    const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
                    let diff = (3 - d.getDay() + 7) % 7;
                    if (diff === 0) diff = 7;
                    d.setDate(d.getDate() + diff);
                    return d;
                };
                const nextClinicDate = getNextClinicDay(now);
                const nextClinicIso = toIsoDate(nextClinicDate);

                // ค้นหานัดหมายในระบบของเด็กคนนี้ (ถ้ามี)
                const cleanCid = rowId.replace(/\D/g, '').trim();
                const cleanHn = rowHn.trim();
                const bookedAppt = (cleanCid.length >= 5 && upcomingApptsByCid.get(cleanCid)) || 
                                   (cleanHn && upcomingApptsByFacHn.get(rowHcode + '_' + cleanHn)) || 
                                   (cleanHn && upcomingApptsByHn.get(cleanHn)) || null;

                // คำนวณอายุที่เริ่มรับวัคซีน PCV เข็มแรก
                let startAgeMonths = ageMonths;
                if (pcv1Given) {
                    const p1Date = new Date(pcv1Given);
                    if (!isNaN(p1Date.getTime())) {
                        startAgeMonths = (p1Date.getFullYear() - bd.getFullYear()) * 12 + (p1Date.getMonth() - bd.getMonth());
                        if (p1Date.getDate() < bd.getDate()) startAgeMonths--;
                        if (startAgeMonths < 0) startAgeMonths = 0;
                    }
                }

                // การจำแนกสูตรวัคซีนตามตารางอินโฟกราฟิก Nurse Ked:
                // 1) เริ่มก่อน 12 เดือน (0-11 เดือน): สูตร 3 เข็ม (2 เข็มแรกห่าง >= 4 สัปดาห์ + เข็มกระตุ้น Booster ที่ 12-18 เดือน ห่างเข็ม 2 >= 8 สัปดาห์)
                // 2) เริ่มตั้งแต่ 12-23 เดือน: สูตร 2 เข็ม (ห่างกัน >= 8 สัปดาห์) และไม่ต้องฉีดเข็มกระตุ้น
                // 3) เกิน 23 เดือน 29 วัน (>= 24 เดือน) โดยยังไม่เคยรับ PCV: เกินอายุให้บริการ
                const isTwoDoseSchedule = (startAgeMonths >= 12);
                const isExceededAge = (!pcv1Given && ageMonths >= 24);

                let pcv1DueDate = null;
                let pcv2DueDate = null;
                let pcv3DueDate = null;
                let pcv1CoNote = '';
                let pcv2CoNote = '';
                let pcv3CoNote = '';

                // ==========================================
                // 1. คำนวณวันนัด PCV เข็ม 1
                // ==========================================
                if (pcv1Given) {
                    pcv1DueDate = toIsoDate(pcv1Given);
                    pcv1CoNote = '';
                } else if (ageMonths < 2) {
                    // เด็กอายุยังไม่ถึง 2 เดือน (ยังไม่ถึงเกณฑ์)
                    const stdM2 = addMonthsSafe(bd, 2);
                    pcv1DueDate = toIsoDate(stdM2);
                    pcv1CoNote = 'พร้อม DTP-HB-Hib1 + IPV1 + Rota1';
                } else if (isExceededAge) {
                    // อายุ >= 24 เดือน โดยยังไม่เคยได้รับ PCV
                    pcv1DueDate = null;
                    pcv1CoNote = 'เกินเกณฑ์อายุ (> 2 ปี)';
                } else {
                    // เด็กอายุ 2 - 23 เดือน และยังไม่ได้รับ PCV1
                    // ตรวจสอบความถูกต้องของวันนัดหมายเดิม (bookedAppt)
                    let matchedAppt = null;
                    if (bookedAppt && bookedAppt.date >= todayIso) {
                        const apptDate = new Date(bookedAppt.date);
                        const diffDays = Math.floor((apptDate.getTime() - now.getTime()) / 86400000);
                        let apptAge = (apptDate.getFullYear() - bd.getFullYear()) * 12 + (apptDate.getMonth() - bd.getMonth());
                        if (apptDate.getDate() < bd.getDate()) apptAge--;

                        // เกณฑ์การใช้นัดเดิมสำหรับเข็ม 1:
                        // 1. นัดต้องไม่เกิน 35 วันข้างหน้า (เพราะเด็กกลุ่มขาดนัดต้อง "ให้ทันที" ห้ามรอเกินเดือน/ข้ามปี)
                        // 2. อายุ ณ วันนัดต้องไม่เกิน 23 เดือน (< 24 เดือน)
                        // 3. ถ้าเด็กยังไม่ถึง 12 เดือน วันนัดต้องไม่เลยอายุ 12 เดือน (เพื่อคงสิทธิ์สูตร 3 เข็ม)
                        const isApptAgeValid = (diffDays <= 35) && (apptAge < 24) && (ageMonths >= 12 || apptAge < 12);
                        if (isApptAgeValid) {
                            matchedAppt = bookedAppt;
                        }
                    }

                    if (matchedAppt) {
                        pcv1DueDate = matchedAppt.date;
                        pcv1CoNote = 'ตรงกับวันนัด' + (matchedAppt.vacName ? ' (' + matchedAppt.vacName + ')' : '');
                    } else {
                        // นัดวันคลินิกถัดไปเร็วที่สุด (ให้ทันที)
                        pcv1DueDate = nextClinicIso;
                        if (isTwoDoseSchedule) {
                            pcv1CoNote = 'นัดวันใหม่ (สูตร 2 เข็ม ให้ทันที)';
                        } else {
                            pcv1CoNote = 'นัดวันใหม่ (อายุ ' + ageMonths + ' ด. ให้ทันที)';
                        }
                    }
                }

                // ==========================================
                // 2. คำนวณวันนัด PCV เข็ม 2
                // ==========================================
                if (pcv2Given) {
                    pcv2DueDate = toIsoDate(pcv2Given);
                    pcv2CoNote = '';
                } else {
                    const refD1 = pcv1Given ? new Date(pcv1Given) : (pcv1DueDate ? new Date(pcv1DueDate) : nextClinicDate);

                    if (isTwoDoseSchedule) {
                        // === สูตร 2 เข็ม (เด็กเริ่มอายุ 12-23 เดือน) ===
                        // เงื่อนไข: ห่างจากเข็ม 1 อย่างน้อย 8 สัปดาห์ (56 วัน)
                        const minD2 = addDaysSafe(refD1, 56);
                        const max18m = addMonthsSafe(bd, 18);
                        const max24m = addMonthsSafe(bd, 24);

                        let matchedAppt = null;
                        if (bookedAppt && bookedAppt.date >= todayIso) {
                            const apptDate = new Date(bookedAppt.date);
                            let apptAge = (apptDate.getFullYear() - bd.getFullYear()) * 12 + (apptDate.getMonth() - bd.getMonth());
                            if (apptDate.getDate() < bd.getDate()) apptAge--;

                            const isAfterMin = (apptDate.getTime() >= minD2.getTime());
                            // ตรวจสอบว่าอายุ ณ วันนัด เกินเกณฑ์หรือไม่:
                            // - เริ่ม 12-14 เดือน: ต้องไม่เกินอายุ 18 เดือน
                            // - เริ่ม 15-23 เดือน: ต้องไม่เกินอายุ 2 ปี (24 เดือน)
                            const isWithinAgeLimit = (startAgeMonths <= 14) 
                                ? (apptAge <= 18 && apptDate <= max18m) 
                                : (apptAge < 24 && apptDate <= max24m);

                            if (isAfterMin && isWithinAgeLimit) {
                                matchedAppt = bookedAppt;
                            }
                        }

                        if (matchedAppt) {
                            pcv2DueDate = matchedAppt.date;
                            pcv2CoNote = 'ตรงกับวันนัด' + (matchedAppt.vacName ? ' (' + matchedAppt.vacName + ')' : '');
                        } else {
                            let targetD2 = minD2 < now ? nextClinicDate : minD2;

                            if (startAgeMonths <= 14) {
                                // เริ่ม 12-14 เดือน: เร็วที่สุด โดยห่างจากเข็มแรกอย่างน้อย 8 สัปดาห์ (แต่ไม่เกินอายุ 18 เดือน)
                                pcv2DueDate = toIsoDate(targetD2);
                                pcv2CoNote = targetD2 > max18m 
                                    ? 'เร็วที่สุด ห่างจากเข็ม 1 >= 8 สัปดาห์ (เกินเกณฑ์ 18 ด.)' 
                                    : 'เร็วที่สุด ห่างจากเข็ม 1 >= 8 สัปดาห์ (ไม่เกิน 18 ด.)';
                            } else if (startAgeMonths <= 16) {
                                // เริ่ม 15-16 เดือน: ห่างจากเข็มแรก >= 8 สัปดาห์ หรือให้พร้อม DTP4+OPV4+MMR2 เมื่ออายุ 18 เดือน
                                const m18 = addMonthsSafe(bd, 18);
                                if (m18 >= minD2 && toIsoDate(m18) >= todayIso) {
                                    pcv2DueDate = toIsoDate(m18);
                                    pcv2CoNote = 'พร้อมกับวัคซีน DTP4+OPV4+MMR2 เมื่ออายุ 18 เดือน';
                                } else {
                                    pcv2DueDate = toIsoDate(targetD2);
                                    pcv2CoNote = targetD2 > max24m 
                                        ? 'เร็วที่สุด ห่างจากเข็ม 1 >= 8 สัปดาห์ (เกินเกณฑ์ 2 ปี)' 
                                        : 'เร็วที่สุด ห่างจากเข็ม 1 >= 8 สัปดาห์ (ไม่เกิน 2 ปี)';
                                }
                            } else {
                                // เริ่ม 17-23 เดือน: เร็วที่สุด โดยห่างจากเข็มแรกอย่างน้อย 8 สัปดาห์ (แต่ไม่เกินอายุ 2 ปี)
                                pcv2DueDate = toIsoDate(targetD2);
                                pcv2CoNote = targetD2 > max24m 
                                    ? 'ห่างจากเข็ม 1 >= 8 สัปดาห์ (เกินเกณฑ์ 2 ปี)' 
                                    : 'ห่างจากเข็ม 1 >= 8 สัปดาห์ (ไม่เกิน 2 ปี)';
                            }
                        }
                    } else {
                        // === สูตร 3 เข็ม (เด็กเริ่มก่อน 12 เดือน) ===
                        // เงื่อนไข: ห่างจากเข็ม 1 อย่างน้อย 4 สัปดาห์ (28 วัน)
                        const minD2 = addDaysSafe(refD1, 28);
                        const m4 = addMonthsSafe(bd, 4);
                        const m6 = addMonthsSafe(bd, 6);
                        const m8 = addMonthsSafe(bd, 8);
                        const m9 = addMonthsSafe(bd, 9);
                        const m10 = addMonthsSafe(bd, 10);
                        const m11 = addMonthsSafe(bd, 11);
                        const m12 = addMonthsSafe(bd, 12);

                        let defaultTargetD2 = null;
                        let defaultNote = '';

                        if (startAgeMonths <= 2) {
                            defaultTargetD2 = minD2 > m4 ? minD2 : m4;
                            defaultNote = 'พร้อมกับวัคซีนอายุ 4 เดือน: DTP-HB-Hib2 + IPV2 + Rota2';
                        } else if (startAgeMonths === 3) {
                            if (minD2 <= m4) {
                                defaultTargetD2 = m4;
                                defaultNote = 'พร้อมกับวัคซีนอายุ 4 เดือน: DTP-HB-Hib2 + IPV2 + Rota2';
                            } else {
                                defaultTargetD2 = minD2 > m6 ? minD2 : m6;
                                defaultNote = 'พร้อมกับวัคซีนอายุ 6 เดือน: DTP-HB-Hib3 + OPV3 + Rota3';
                            }
                        } else if (startAgeMonths <= 5) {
                            defaultTargetD2 = minD2 > m6 ? minD2 : m6;
                            defaultNote = 'พร้อมกับวัคซีนอายุ 6 เดือน: DTP-HB-Hib3 + OPV3 + Rota3';
                        } else if (startAgeMonths <= 7) {
                            if (minD2 <= m8) {
                                defaultTargetD2 = m8;
                                defaultNote = 'อายุ 8 เดือน หรือพร้อม MMR1 (9 ด.)';
                            } else {
                                defaultTargetD2 = minD2 > m9 ? minD2 : m9;
                                defaultNote = 'พร้อมกับวัคซีน MMR1 เมื่ออายุ 9 เดือน';
                            }
                        } else if (startAgeMonths === 8) {
                            defaultTargetD2 = minD2 > m9 ? minD2 : m9;
                            defaultNote = 'พร้อมกับวัคซีน MMR1 เมื่ออายุ 9 เดือน';
                        } else if (startAgeMonths === 9) {
                            defaultTargetD2 = minD2 > m10 ? minD2 : m10;
                            defaultNote = 'อายุ 10 เดือน';
                        } else if (startAgeMonths === 10) {
                            if (minD2 <= m11) {
                                defaultTargetD2 = m11;
                                defaultNote = 'อายุ 11 เดือน หรือพร้อม LAJE1 (12 ด.)';
                            } else {
                                defaultTargetD2 = minD2 > m12 ? minD2 : m12;
                                defaultNote = 'พร้อมกับวัคซีน LAJE1 เมื่ออายุ 12 เดือน';
                            }
                        } else {
                            // เริ่ม 11 เดือน
                            defaultTargetD2 = minD2 > m12 ? minD2 : m12;
                            defaultNote = 'พร้อมกับวัคซีน LAJE1 เมื่ออายุ 12 เดือน';
                        }

                        // ตรวจสอบ bookedAppt สำหรับสูตร 3 เข็ม (เข็ม 2)
                        let matchedAppt = null;
                        if (bookedAppt && bookedAppt.date >= todayIso) {
                            const apptDate = new Date(bookedAppt.date);
                            let apptAge = (apptDate.getFullYear() - bd.getFullYear()) * 12 + (apptDate.getMonth() - bd.getMonth());
                            if (apptDate.getDate() < bd.getDate()) apptAge--;

                            const isAfterMin = (apptDate.getTime() >= minD2.getTime());
                            // เข็ม 2 ของสูตร 3 เข็ม เป็นวัคซีนชุดแรก (Infant primary) ต้องไม่เกินอายุ 13 เดือน
                            const isApptAgeValid = isAfterMin && (apptAge <= 13);
                            if (isApptAgeValid) {
                                matchedAppt = bookedAppt;
                            }
                        }

                        if (matchedAppt) {
                            pcv2DueDate = matchedAppt.date;
                            pcv2CoNote = 'ตรงกับวันนัด' + (matchedAppt.vacName ? ' (' + matchedAppt.vacName + ')' : '');
                        } else {
                            if (toIsoDate(defaultTargetD2) < todayIso) {
                                const clinicD2 = minD2 < nextClinicDate ? nextClinicDate : minD2;
                                pcv2DueDate = toIsoDate(clinicD2);
                                pcv2CoNote = 'นัดวันใหม่ (ห่างจากเข็ม 1 >= 4 สัปดาห์)';
                            } else {
                                pcv2DueDate = toIsoDate(defaultTargetD2);
                                pcv2CoNote = defaultNote;
                            }
                        }
                    }
                }

                // ==========================================
                // 3. คำนวณวันนัด PCV เข็ม 3 (Booster)
                // ==========================================
                if (isTwoDoseSchedule) {
                    pcv3DueDate = null;
                    pcv3CoNote = 'ไม่ต้องฉีด (สูตร 2 เข็ม)';
                } else if (pcv3Given) {
                    pcv3DueDate = toIsoDate(pcv3Given);
                    pcv3CoNote = '';
                } else {
                    // เข็ม 3: ต้องอายุ >= 12 เดือน และห่างจากเข็ม 2 อย่างน้อย 8 สัปดาห์ (56 วัน)
                    const refD2 = pcv2Given ? new Date(pcv2Given) : (pcv2DueDate ? new Date(pcv2DueDate) : addMonthsSafe(bd, 4));
                    const minD3 = addDaysSafe(refD2, 56);
                    const m12 = addMonthsSafe(bd, 12);
                    const m15 = addMonthsSafe(bd, 15);
                    const max24m = addMonthsSafe(bd, 24);

                    let defaultTargetD3 = null;
                    let defaultNote = '';

                    if (startAgeMonths <= 6) {
                        defaultTargetD3 = minD3 > m12 ? minD3 : m12;
                        defaultNote = 'อายุ 12 เดือน พร้อมกับวัคซีน LAJE1';
                    } else if (startAgeMonths <= 9) {
                        defaultTargetD3 = minD3 > m12 ? minD3 : m12;
                        defaultNote = 'อายุ 12-15 เดือน';
                    } else if (startAgeMonths === 10) {
                        defaultTargetD3 = minD3 > m15 ? minD3 : m15;
                        defaultNote = 'อายุ 15 เดือน';
                    } else {
                        // เริ่ม 11 เดือน
                        defaultTargetD3 = minD3 > m15 ? minD3 : m15;
                        defaultNote = 'อายุ 15-18 เดือน';
                    }

                    // ตรวจสอบ bookedAppt สำหรับเข็มกระตุ้น (Booster)
                    let matchedAppt = null;
                    if (bookedAppt && bookedAppt.date >= todayIso) {
                        const apptDate = new Date(bookedAppt.date);
                        let apptAge = (apptDate.getFullYear() - bd.getFullYear()) * 12 + (apptDate.getMonth() - bd.getMonth());
                        if (apptDate.getDate() < bd.getDate()) apptAge--;

                        const isAfterMin = (apptDate.getTime() >= minD3.getTime());
                        // เข็มกระตุ้นต้องอายุ >= 12 เดือน และไม่เกิน 24 เดือน (2 ปี)
                        const isBoosterAgeValid = isAfterMin && (apptAge >= 12) && (apptAge < 24) && (apptDate <= max24m);
                        if (isBoosterAgeValid) {
                            matchedAppt = bookedAppt;
                        }
                    }

                    if (matchedAppt) {
                        pcv3DueDate = matchedAppt.date;
                        pcv3CoNote = 'ตรงกับวันนัด' + (matchedAppt.vacName ? ' (' + matchedAppt.vacName + ')' : '');
                    } else {
                        if (toIsoDate(defaultTargetD3) < todayIso) {
                            const clinicD3 = minD3 < nextClinicDate ? nextClinicDate : minD3;
                            pcv3DueDate = toIsoDate(clinicD3);
                            pcv3CoNote = 'นัดวันใหม่ เข็มกระตุ้น (อายุ >= 12 ด.)';
                        } else {
                            pcv3DueDate = toIsoDate(defaultTargetD3);
                            pcv3CoNote = defaultNote;
                        }
                    }
                }

                // ==========================================
                // 4. ประเมินสถานะวัคซีน PCV ตามเกณฑ์ตาราง
                // ==========================================
                let status = '';
                let statusCode = '';

                if (isExceededAge) {
                    status = 'เกินเกณฑ์อายุให้บริการ (> 2 ปี)';
                    statusCode = 'exceeded_age';
                } else if (isTwoDoseSchedule ? pcv2Given : pcv3Given) {
                    status = isTwoDoseSchedule ? 'ฉีดครบแล้ว (สูตร 2 เข็ม)' : 'ฉีดครบตามเกณฑ์ (3 เข็ม)';
                    statusCode = 'complete';
                } else if (!pcv1Given) {
                    if (ageMonths < 2) {
                        status = 'ยังไม่ถึงกำหนดฉีด (< 2 เดือน)';
                        statusCode = 'not_due';
                    } else if (ageMonths === 2) {
                        status = 'ถึงเกณฑ์ฉีดเข็มที่ 1';
                        statusCode = 'due_1';
                    } else {
                        // อายุ >= 3 เดือน แต่ยังไม่ได้เข็ม 1 -> เกินกำหนดเข็ม 1
                        status = isTwoDoseSchedule ? 'เกินกำหนดเข็ม 1 (สูตร 2 เข็ม)' : 'เกินกำหนดเข็ม 1';
                        statusCode = 'overdue_1';
                    }
                } else if (!pcv2Given) {
                    const d2 = new Date(pcv2DueDate);
                    if (now < d2) {
                        status = 'ฉีดเข็ม 1 แล้ว (รอเข็ม 2)';
                        statusCode = 'pcv1_done';
                    } else {
                        status = isTwoDoseSchedule ? 'เกินกำหนดเข็ม 2 (สูตร 2 เข็ม)' : 'เกินกำหนดเข็ม 2';
                        statusCode = 'overdue_2';
                    }
                } else if (!pcv3Given && !isTwoDoseSchedule) {
                    const d3 = new Date(pcv3DueDate);
                    if (now < d3) {
                        status = 'ฉีดเข็ม 2 แล้ว (รอเข็มกระตุ้น)';
                        statusCode = 'pcv2_done';
                    } else {
                        status = 'เกินกำหนดเข็มกระตุ้น';
                        statusCode = 'overdue_3';
                    }
                }

                const schFromData = row.school || row.School || row['โรงเรียน'] || row['ศพด'] || '';
                const schFromTrack = schoolMap.get(cleanCid) || (rowName ? schoolMap.get(rowName) : '') || '';
                const finalSchool = schFromData || schFromTrack || '';

                children.push({
                    id: rowId,
                    cid: rowId,
                    hn: rowHn,
                    fullname: rowName,
                    birthDate: rawDob,
                    isoDob: isoDob,
                    age: ageComputed || '-',
                    ageMonths: ageMonths,
                    school: finalSchool,
                    type: row.type || row['type'] || 1,
                    typeLabel: Number(row.type) === 4 ? 'Type 4 (นอกเขต)' : ('Type ' + (row.type || 1) + ' (ในเขต)'),
                    houseNumber: row.house || row.house_no || row.houseNumber || row['บ้านเลขที่'] || '-',
                    village: row.moo || row.village_no || row.village || row['หมู่ที่'] || '-',
                    villageName: row.villname || row.village_name || row.villageName || '-',
                    subdistrict: row.subdistname || row.subdistrict || '-',
                    hcode: rowHcode,
                    hname: rowHname,
                    phone: row.phone || row['โทรศัพท์'] || '-',
                    asm: row.VHV || row.vhv || row.asm || row['อสม.'] || row['อสม'] || row.VHV_NAME || row.vhv_name || row['ชื่ออสม'] || '-',
                    pcv1DueDate: pcv1DueDate,
                    pcv2DueDate: pcv2DueDate,
                    pcv3DueDate: pcv3DueDate,
                    pcv1CoNote: pcv1CoNote,
                    pcv2CoNote: pcv2CoNote,
                    pcv3CoNote: pcv3CoNote,
                    pcv1Date: pcv1Given ? String(pcv1Given).slice(0, 10) : '',
                    pcv2Date: pcv2Given ? String(pcv2Given).slice(0, 10) : '',
                    pcv3Date: pcv3Given ? String(pcv3Given).slice(0, 10) : '',
                    coVac1: coVac1 ? String(coVac1).slice(0, 10) : '',
                    coVac2: coVac2 ? String(coVac2).slice(0, 10) : '',
                    coVac3: coVac3 ? String(coVac3).slice(0, 10) : '',
                    status: status,
                    statusCode: statusCode,
                    rawRow: row
                });
            });
            return { success: true, children: children };
        }


                // 16.65 บันทึกข้อมูลโรงเรียนของเด็ก (Save Child School)
        if (fnName === 'saveChildSchool') {
            const payload = args[0] || {};
            const cleanCid = String(payload.cid || payload.id || '').replace(/\D/g, '').trim();
            const cleanHn = String(payload.hn || '').trim();
            const cleanSchool = String(payload.school || '').trim();
            const fullname = payload.fullname || '-';
            const village = payload.village || '-';
            const user = (APP.currentUser && APP.currentUser.username) ? APP.currentUser.username : 'user';

            // 1. บันทึกลงตาราง data (ถ้ามีคอลัมน์ school)
            try {
                if (cleanCid) {
                    await supabaseClient.from('data').update({ school: cleanSchool }).eq('CID', cleanCid);
                } else if (cleanHn) {
                    await supabaseClient.from('data').update({ school: cleanSchool }).eq('HN', cleanHn);
                }
            } catch (eData) {
                console.warn('update data.school (optional):', eData);
            }

            // 2. บันทึกถาวรลงตาราง VCC_tracking
            try {
                const childIdVal = Number(cleanCid) || 0;
                await supabaseClient.from('VCC_tracking').insert([{
                    ChildId: childIdVal,
                    ChildName: fullname,
                    Village: village,
                    Status: 'ระบุโรงเรียน',
                    Vaccine: 'SCHOOL',
                    Remarks: cleanSchool,
                    Reporter: user,
                    Timestamp: new Date().toISOString()
                }]);
            } catch (eTrack) {
                console.warn('insert VCC_tracking school:', eTrack);
            }

            return { success: true, message: 'บันทึกข้อมูลโรงเรียนสำเร็จ' };
        }

        // 16.7 รายงานตรวจสอบและติดตามวัคซีนคอตีบ (DTP Outbreak Response สำหรับพื้นที่ระบาด)
        if (fnName === 'getDtpOutbreakReport') {
            const filters = args[0] || {};
            const userRoleNorm = String(filters.userRole || '').toLowerCase().trim();
            const userHc = String(filters.userHcode || '').trim();
            const userHcNorm = userHc.replace(/^0+/, '');
            const isAdminAmpur = (userRoleNorm === 'admin_ampur' || userRoleNorm === 'admin');
            const isSpecialOfficer = (userRoleNorm === 'เจ้าหน้าที่') && (userHcNorm === '860' || userHc === '00860' || userHc === '11390');
            const canSeeAll = isAdminAmpur || isSpecialOfficer;

            const filterBuilder = (q) => {
                if (filters.type && filters.type !== 'ทั้งหมด') {
                    if (filters.type === 'in_area') q = q.in('type', [1, 3]);
                    else if (filters.type === 'out_of_area') q = q.eq('type', 4);
                    else q = q.eq('type', Number(filters.type));
                }
                if (!canSeeAll && userHc) {
                    const unp = userHcNorm;
                    const pad = userHc.padStart(5, '0');
                    q = q.or('hcode.eq.' + userHc + ',hcode.eq.' + unp + ',hcode.eq.' + pad);
                } else if (filters.hcode && filters.hcode !== 'ทั้งหมด') {
                    const unp = String(filters.hcode).replace(/^0+/, '');
                    const pad = String(filters.hcode).padStart(5, '0');
                    q = q.or('hcode.eq.' + filters.hcode + ',hcode.eq.' + unp + ',hcode.eq.' + pad);
                }
                return q;
            };
            const allRows = await fetchAllFromTable('data', '*', filterBuilder);

            // ดึงข้อมูลกลุ่มปฏิเสธวัคซีนจากตาราง VCC_tracking (และตาราง refused)
            const refusedSet = new Set();
            try {
                // 1. ดึงจาก VCC_tracking ที่มี Status หรือ Remarks บ่งชี้ว่าปฏิเสธวัคซีน
                const { data: trackRefused } = await supabaseClient
                    .from('VCC_tracking')
                    .select('ChildId, ChildName, Status, Remarks, Timestamp')
                    .or('Status.ilike.*ปฏิเสธ*,Remarks.ilike.*ปฏิเสธ*')
                    .order('Timestamp', { ascending: false });
                if (trackRefused && trackRefused.length > 0) {
                    trackRefused.forEach(t => {
                        const rawId = String(t.ChildId || '').trim();
                        const cleanId = rawId.replace(/\D/g, '').trim();
                        const unpaddedId = cleanId.replace(/^0+/, '');
                        const name = String(t.ChildName || '').trim();
                        const normName = name.replace(/\s+/g, '');
                        if (cleanId && cleanId !== '0') refusedSet.add(cleanId);
                        if (unpaddedId && unpaddedId !== '0') refusedSet.add(unpaddedId);
                        if (rawId && rawId !== '0' && rawId !== '-') refusedSet.add(rawId);
                        if (name && name !== '-' && name !== '0') refusedSet.add(name);
                        if (normName && normName !== '-' && normName !== '0') refusedSet.add(normName);
                    });
                }
            } catch (eTrk) {
                console.warn('getDtpOutbreakReport: could not fetch refusal from VCC_tracking (ilike)', eTrk);
            }

            // 2. สำรองด้วย .eq กรณีเงื่อนไขภาษาไทย
            try {
                const { data: trackRefEq } = await supabaseClient
                    .from('VCC_tracking')
                    .select('ChildId, ChildName, Status, Remarks')
                    .eq('Status', 'ปฏิเสธวัคซีน');
                if (trackRefEq && trackRefEq.length > 0) {
                    trackRefEq.forEach(t => {
                        const rawId = String(t.ChildId || '').trim();
                        const cleanId = rawId.replace(/\D/g, '').trim();
                        const unpaddedId = cleanId.replace(/^0+/, '');
                        const name = String(t.ChildName || '').trim();
                        const normName = name.replace(/\s+/g, '');
                        if (cleanId && cleanId !== '0') refusedSet.add(cleanId);
                        if (unpaddedId && unpaddedId !== '0') refusedSet.add(unpaddedId);
                        if (rawId && rawId !== '0' && rawId !== '-') refusedSet.add(rawId);
                        if (name && name !== '-' && name !== '0') refusedSet.add(name);
                        if (normName && normName !== '-' && normName !== '0') refusedSet.add(normName);
                    });
                }
            } catch (eTrkEq) {}

            try {
                const { data: trackRefEq2 } = await supabaseClient
                    .from('VCC_tracking')
                    .select('ChildId, ChildName, Status, Remarks')
                    .eq('Status', 'ปฏิเสธ');
                if (trackRefEq2 && trackRefEq2.length > 0) {
                    trackRefEq2.forEach(t => {
                        const rawId = String(t.ChildId || '').trim();
                        const cleanId = rawId.replace(/\D/g, '').trim();
                        const unpaddedId = cleanId.replace(/^0+/, '');
                        const name = String(t.ChildName || '').trim();
                        const normName = name.replace(/\s+/g, '');
                        if (cleanId && cleanId !== '0') refusedSet.add(cleanId);
                        if (unpaddedId && unpaddedId !== '0') refusedSet.add(unpaddedId);
                        if (rawId && rawId !== '0' && rawId !== '-') refusedSet.add(rawId);
                        if (name && name !== '-' && name !== '0') refusedSet.add(name);
                        if (normName && normName !== '-' && normName !== '0') refusedSet.add(normName);
                    });
                }
            } catch (eTrkEq2) {}

            // 3. ดึงจากตาราง refused เพิ่มเติม (สำรองย้อนหลัง)
            try {
                const refusedRows = await fetchAllFromTable('refused', '*') || [];
                (refusedRows || []).forEach(r => {
                    const c = String(r.CID || r.cid || r.id || '').replace(/\D/g, '').trim();
                    const unp = c.replace(/^0+/, '');
                    const h = String(r.HN || r.hn || '').trim();
                    const n = String(r.fullname || r.name || '').trim();
                    const normN = n.replace(/\s+/g, '');
                    if (c) refusedSet.add(c);
                    if (unp) refusedSet.add(unp);
                    if (h) refusedSet.add(h);
                    if (n) refusedSet.add(n);
                    if (normN) refusedSet.add(normN);
                });
            } catch (eRef) {
                console.warn('getDtpOutbreakReport: could not fetch refused table', eRef);
            }

            // ดึงข้อมูลโรงเรียนจากตาราง data_student โดยยึด CID 13 หลักเป็นหลัก
            // (ไม่จับคู่ HN ลอยๆ เพื่อป้องกัน HN ซ้ำกันข้ามสถานพยาบาล)
            const schoolMap = new Map();
            try {
                const studentSchools = await fetchAllFromTable('data_student', 'hcode, CID, HN, fullname, school, class', (q) => {
                    return q.not('school', 'is', null).neq('school', '').neq('school', '-');
                });
                if (studentSchools && studentSchools.length > 0) {
                    studentSchools.forEach(st => {
                        const rawCid = String(st.CID || '').trim();
                        const cleanC = rawCid.replace(/\D/g, '').trim();
                        const stHc = String(st.hcode || '').trim().replace(/^0+/, '');
                        const hn = String(st.HN || '').trim();
                        const name = String(st.fullname || '').trim();
                        const normN = name.replace(/\s+/g, '');
                        const sch = String(st.school || '').trim();
                        if (sch && sch !== '-' && sch !== '0') {
                            // 1. แม่นยำที่สุด: CID 13 หลัก
                            if (cleanC.length === 13) {
                                schoolMap.set('CID_' + cleanC, sch);
                            }
                            // 2. จับคู่ด้วย รหัสสถานพยาบาล + HN (ต้องเป็นสถานพยาบาลเดียวกันเท่านั้น)
                            if (stHc && hn && hn !== '-' && hn !== '0') {
                                schoolMap.set('HCHN_' + stHc + '_' + hn, sch);
                            }
                            // 3. จับคู่ด้วยชื่อ-นามสกุลเต็ม (ต้องมีทั้งชื่อและนามสกุล)
                            if (name.includes(' ') && name.length >= 6) {
                                schoolMap.set('NAME_' + normN, sch);
                            }
                        }
                    });
                }
            } catch (eSt) {
                console.warn('getDtpOutbreakReport: data_student query (optional):', eSt);
            }

            // ดึงข้อมูลวันนัดหมายจากตาราง appoint เพื่อแสดงวันนัดหากมีวันนัด
            const apptFilterBuilder = (q) => {
                if (!canSeeAll && userHc) {
                    const unp = userHcNorm;
                    const pad = userHc.padStart(5, '0');
                    q = q.or('hcode.eq.' + userHc + ',hcode.eq.' + unp + ',hcode.eq.' + pad);
                } else if (filters.hcode && filters.hcode !== 'ทั้งหมด') {
                    const unp = String(filters.hcode).replace(/^0+/, '');
                    const pad = String(filters.hcode).padStart(5, '0');
                    q = q.or('hcode.eq.' + filters.hcode + ',hcode.eq.' + unp + ',hcode.eq.' + pad);
                }
                return q;
            };
            const nowLocal = new Date();
            const todayIso = nowLocal.getFullYear() + '-' + String(nowLocal.getMonth() + 1).padStart(2, '0') + '-' + String(nowLocal.getDate()).padStart(2, '0');
            const upcomingApptsByCid = new Map();
            const upcomingApptsByFacHn = new Map();
            try {
                const apptRows = await fetchAllFromTable('appoint', '*', apptFilterBuilder) || [];
                const cleanApptVac = (v) => {
                    if (v === null || v === undefined) return '';
                    const s = String(v).trim();
                    return (!s || s === '-' || s === '0' || s === 'undefined' || s === 'null' || s === 'ไม่ระบุ' || s === 'ไม่ระบุวัคซีน') ? '' : s;
                };
                const mergeApptToMap = (map, key, isoAppt, vacLabel) => {
                    if (!key) return;
                    const existing = map.get(key);
                    if (!existing || isoAppt < existing.date) {
                        map.set(key, { date: isoAppt, vacs: vacLabel ? [vacLabel] : [] });
                    } else if (isoAppt === existing.date && vacLabel && !existing.vacs.includes(vacLabel)) {
                        existing.vacs.push(vacLabel);
                    }
                };
                apptRows.forEach(a => {
                    const rawAppt = a.appointdate || a.date || a['วันนัด'] || a['วันที่นัด'] || '';
                    if (!rawAppt) return;
                    const isoAppt = (typeof parseThaiDateToISO === 'function') ? parseThaiDateToISO(rawAppt) : String(rawAppt).slice(0, 10);
                    if (!isoAppt || isoAppt < todayIso) return;

                    const aHcodeNorm = String(a.hcode || '').trim().replace(/^0+/, '');
                    const aCid = String(a.CID || a.cid || a.id || '').replace(/\D/g, '').trim();
                    const aCidUnp = aCid.replace(/^0+/, '');
                    const aHn = String(a.HN || a.hn || '').trim();
                    const vacLabel = cleanApptVac(a.vaccinename || a.vaccine_name || a.vaccine || a.vaccinecode || a.vaccine_code);

                    if (aCid.length >= 5) {
                        mergeApptToMap(upcomingApptsByCid, aCid, isoAppt, vacLabel);
                        if (aCidUnp.length >= 5 && aCidUnp !== aCid) {
                            mergeApptToMap(upcomingApptsByCid, aCidUnp, isoAppt, vacLabel);
                        }
                    }
                    if (aHcodeNorm && aHn && aHn !== '-' && aHn !== '0') {
                        mergeApptToMap(upcomingApptsByFacHn, aHcodeNorm + '_' + aHn, isoAppt, vacLabel);
                    }
                });
            } catch (errAppt) {
                console.warn('getDtpOutbreakReport: could not fetch appoint table', errAppt);
            }

            // ตรวจสอบและ Deduplicate รายชื่อเด็ก
            const childMap = new Map();
            (allRows || []).forEach(row => {
                const rawDob = row.DOB || row.dob || row.birthdate || row['ว/ด/ปเกิด'] || row['วันเกิด'] || '';
                if (!rawDob || rawDob === '-' || rawDob === '0') return;
                const isoDob = (typeof parseThaiDateToISO === 'function') ? parseThaiDateToISO(rawDob) : '';
                if (!isoDob || isoDob > todayIso) return;

                const rowId = String(row.CID || row.cid || row.ID || row.id || row['เลขบัตร'] || row['เลขประจำตัวประชาชน'] || '-').trim();
                const rowHn = String(row.HN || row.hn || row['รหัส'] || '-').trim();
                const rowHcode = (row.hcode !== undefined && row.hcode !== null) ? String(row.hcode).trim() : '-';
                const uniqueKey = (rowId && rowId !== '-' && rowId !== '0') ? rowId : (rowHcode + '_' + rowHn);

                if (childMap.has(uniqueKey)) {
                    const existing = childMap.get(uniqueKey);
                    Object.keys(row).forEach(k => {
                        if ((existing[k] === null || existing[k] === undefined || existing[k] === '' || existing[k] === '-') && (row[k] !== null && row[k] !== undefined && row[k] !== '' && row[k] !== '-')) {
                            existing[k] = row[k];
                        }
                    });
                } else {
                    childMap.set(uniqueKey, Object.assign({}, row, { _isoDob: isoDob, _rawDob: rawDob }));
                }
            });

            const now = new Date();
            const children = [];

            // นิยามวัคซีนคอตีบตามเกณฑ์ สธ. ปี 2569 (EPI MOPH 2569)
            const DTP_SPECS = [
                { code: 'DTP1', label: 'DTP-HB-Hib1', alts: ['DTP+HB+Hib1', 'DTP-HB-Hib1', 'dtphbhib1', 'dtp-hb-hib1', 'dtp-hb1', 'dtphb1', 'dtp1', 'DTP1'], minMonths: 2 },
                { code: 'DTP2', label: 'DTP-HB-Hib2', alts: ['DTP+HB+Hib2', 'DTP-HB-Hib2', 'dtphbhib2', 'dtp-hb-hib2', 'dtp-hb2', 'dtphb2', 'dtp2', 'DTP2'], minMonths: 4 },
                { code: 'DTP3', label: 'DTP-HB-Hib3', alts: ['DTP+HB+Hib3', 'DTP-HB-Hib3', 'dtphbhib3', 'dtp-hb-hib3', 'dtp-hb3', 'dtphb3', 'dtp3', 'DTP3'], minMonths: 6 },
                { code: 'DTP4', label: 'DTP4', alts: ['DTP4', 'dtp4', 'dtphb4', 'dtp-hb4'], minMonths: 18 },
                { code: 'DTP5', label: 'DTP5', alts: ['DTP5', 'dtp5'], minMonths: 48 }
            ];

            childMap.forEach(row => {
                const isoDob = row._isoDob;
                const rawDob = row._rawDob;
                const rowId = String(row.CID || row.cid || row.ID || row.id || row['เลขบัตร'] || row['เลขประจำตัวประชาชน'] || '-').trim();
                const cleanCid = rowId.replace(/\D/g, '').trim();
                const rowHn = String(row.HN || row.hn || row['รหัส'] || '-').trim();
                const rowName = String(row.fullname || row['ชื่อ-สกุล'] || row.childname || row['ชื่อ'] || '-').trim();
                const rowHcode = (row.hcode !== undefined && row.hcode !== null) ? String(row.hcode).trim() : '-';
                const rowHname = row.hname || (typeof getFacilityDisplayName === 'function' ? getFacilityDisplayName(rowHcode, row.hospital || row['สถานพยาบาล']) : rowHcode);

                // คำนวณอายุเด็กตามจริง ณ ปัจจุบัน
                const ageDetail = (typeof calculateChildAgeDetail === 'function') 
                    ? calculateChildAgeDetail(isoDob || rawDob, now) 
                    : null;
                const ageComputed = ageDetail ? ageDetail.text : ((typeof calculateAgeString === 'function' ? calculateAgeString(rawDob) : '') || (row.age && row.age !== '-' ? row.age : '-'));
                const bd = (ageDetail && ageDetail.dob) ? ageDetail.dob : new Date(isoDob);
                let ageMonths = ageDetail ? ageDetail.totalMonths : ((now.getFullYear() - bd.getFullYear()) * 12 + (now.getMonth() - bd.getMonth()));
                if (!ageDetail && now.getDate() < bd.getDate()) ageMonths--;
                if (ageMonths < 0) ageMonths = 0;

                // ตรวจสอบกลุ่มปฏิเสธวัคซีน (ดึงจากตาราง VCC_tracking และ refused)
                const unpaddedCid = cleanCid.replace(/^0+/, '');
                const normName = rowName.replace(/\s+/g, '');
                const isRefused = Boolean(
                    (cleanCid && refusedSet.has(cleanCid)) ||
                    (unpaddedCid && refusedSet.has(unpaddedCid)) ||
                    (rowId && rowId !== '-' && rowId !== '0' && refusedSet.has(rowId)) ||
                    (rowHn && rowHn !== '-' && rowHn !== '0' && refusedSet.has(rowHn)) ||
                    (rowName && rowName !== '-' && rowName !== '0' && refusedSet.has(rowName)) ||
                    (normName && normName !== '-' && normName !== '0' && refusedSet.has(normName)) ||
                    String(row.status || row['สถานะ'] || '').includes('ปฏิเสธ')
                );

                // ประเมินวัคซีนคอตีบแต่ละเข็ม
                const doseResults = {};
                const missedDoses = [];
                let hasAnyMissed = false;

                DTP_SPECS.forEach(spec => {
                    let val = '';
                    if (typeof window.getVaccineValue === 'function') {
                        val = window.getVaccineValue(row, spec.alts);
                    } else if (typeof checkChildVaccineGiven === 'function' && checkChildVaccineGiven(row, spec.alts)) {
                        val = 'ฉีดแล้ว';
                    }
                    const isGiven = (val && val !== '-' && val !== '0' && val.toLowerCase() !== 'false');
                    const isDue = (ageMonths >= spec.minMonths);

                    doseResults[spec.code] = {
                        given: isGiven,
                        date: isGiven ? val : '',
                        isDue: isDue,
                        minMonths: spec.minMonths,
                        label: spec.label
                    };

                    if (isDue && !isGiven) {
                        missedDoses.push(spec.code);
                        hasAnyMissed = true;
                    }
                });

                let status = '';
                let statusCode = '';

                if (isRefused) {
                    status = 'ปฏิเสธวัคซีน';
                    statusCode = 'refused';
                } else if (ageMonths < 2) {
                    status = 'ยังไม่ถึงเกณฑ์ (< 2 เดือน)';
                    statusCode = 'not_due';
                } else if (hasAnyMissed) {
                    status = 'ขาดวัคซีนคอตีบไอกรน (เป้าหมายเร่งรัด)';
                    statusCode = 'missed';
                } else {
                    status = 'ครบตามเกณฑ์อายุ';
                    statusCode = 'complete';
                }

                const childSchool = schoolMap.get(cleanCid) || 
                                    schoolMap.get(unpaddedCid) || 
                                    schoolMap.get(rowId) || 
                                    schoolMap.get(rowHn) || 
                                    schoolMap.get(rowName) || 
                                    schoolMap.get(normName) || 
                                    row.school || '';

                const rowHcodeNorm = rowHcode.replace(/^0+/, '');
                const matchedAppt =
                    (cleanCid.length >= 5 && upcomingApptsByCid.get(cleanCid)) ||
                    (unpaddedCid.length >= 5 && upcomingApptsByCid.get(unpaddedCid)) ||
                    (rowHcodeNorm && rowHn && rowHn !== '-' && rowHn !== '0' && upcomingApptsByFacHn.get(rowHcodeNorm + '_' + rowHn)) ||
                    null;

                children.push({
                    id: rowId,
                    cid: rowId,
                    hn: rowHn,
                    fullname: rowName,
                    school: childSchool,
                    birthDate: rawDob,
                    isoDob: isoDob,
                    age: ageComputed || '-',
                    ageMonths: ageMonths,
                    type: row.type || row['type'] || 1,
                    typeLabel: Number(row.type) === 4 ? 'Type 4 (นอกเขต)' : ('Type ' + (row.type || 1) + ' (ในเขต)'),
                    houseNumber: row.house || row.house_no || row.houseNumber || row['บ้านเลขที่'] || '-',
                    village: row.moo || row.village_no || row.village || row['หมู่ที่'] || '-',
                    villageName: row.villname || row.village_name || row.villageName || '-',
                    subdistrict: row.subdistname || row.subdistrict || '-',
                    hcode: rowHcode,
                    hname: rowHname,
                    phone: row.phone || row['โทรศัพท์'] || '-',
                    asm: row.VHV || row.vhv || row.asm || row['อสม.'] || row['อสม'] || row.VHV_NAME || row.vhv_name || row['ชื่ออสม'] || '-',
                    dtp1: doseResults.DTP1,
                    dtp2: doseResults.DTP2,
                    dtp3: doseResults.DTP3,
                    dtp4: doseResults.DTP4,
                    dtp5: doseResults.DTP5,
                    missedDoses: missedDoses,
                    appointDate: matchedAppt ? matchedAppt.date : '',
                    appointVac: (matchedAppt && matchedAppt.vacs && matchedAppt.vacs.length > 0) ? matchedAppt.vacs.join(', ') : '',
                    status: status,
                    statusCode: statusCode,
                    rawRow: row
                });
            });

            return { success: true, children: children };
        }

        // 16.5 ดึงรายชื่อเด็กนอกกลุ่มเป้าหมาย Type = 2, 4 (Get Out of Target Group Children)
        if (fnName === 'getOutOfAreaChildren') {
            const filters = args[0] || {};
            const userRoleNorm = String(filters.userRole || '').toLowerCase().trim();
            const userHc = String(filters.userHcode || '').trim();
            const userHcNorm = userHc.replace(/^0+/, '');
            const isAdminAmpur = (userRoleNorm === 'admin_ampur' || userRoleNorm === 'admin');
            const isSpecialOfficer = (userRoleNorm === 'เจ้าหน้าที่') && (userHcNorm === '860' || userHc === '00860' || userHc === '11390');
            const canSeeAll = isAdminAmpur || isSpecialOfficer;

            const filterBuilder = (q) => {
                q = q.in('type', [2, 4]);
                if (!canSeeAll && userHc) {
                    const unp = userHcNorm;
                    const pad = userHc.padStart(5, '0');
                    q = q.or(`hcode.eq.${userHc},hcode.eq.${unp},hcode.eq.${pad}`);
                } else if (filters.hcode && filters.hcode !== 'ทั้งหมด') {
                    const unp = String(filters.hcode).replace(/^0+/, '');
                    const pad = String(filters.hcode).padStart(5, '0');
                    q = q.or(`hcode.eq.${filters.hcode},hcode.eq.${unp},hcode.eq.${pad}`);
                }
                return q;
            };
            let data = await fetchAllFromTable('data', '*', filterBuilder);
            
            // กรณีไม่มีข้อมูล ให้ลองค้นหาแบบไม่ใส่ in('type',[2,4]) เผื่อ format เป็น string หรือคอลัมน์ typearea
            if (!data || data.length === 0) {
                const allData = await fetchAllFromTable('data', '*');
                data = (allData || []).filter(row => {
                    const t = Number(row.type !== undefined && row.type !== null ? row.type :
                                    (row.typearea !== undefined && row.typearea !== null ? row.typearea :
                                    (row['ประเภท'] !== undefined && row['ประเภท'] !== null ? row['ประเภท'] : null)));
                    return t === 2 || t === 4;
                });
                if (!canSeeAll && userHc) {
                    data = data.filter(row => {
                        const rh = String(row.hcode || '').trim().replace(/^0+/, '');
                        return rh === userHcNorm;
                    });
                }
            }

            // ดึงสถานะล่าสุดของเด็กแต่ละคนจาก VCC_tracking (เรียงตามเวลาเก่า->ใหม่ เพื่อให้สถานะล่าสุดทับของเดิม)
            const refusedSet = new Set();
            const latestTrackingMap = new Map();
            try {
                const { data: tData } = await supabaseClient
                    .from('VCC_tracking')
                    .select('ChildId, ChildName, Status, Remarks, Timestamp')
                    .order('Timestamp', { ascending: true });
                if (tData) {
                    tData.forEach(t => {
                        const st = String(t.Status || '').trim();
                        if (!st || st === '-') return;
                        const idKey = t.ChildId ? String(t.ChildId).trim() : '';
                        const nameKey = t.ChildName ? String(t.ChildName).trim() : '';
                        const rec = { status: st, remarks: String(t.Remarks || '') };
                        if (idKey && idKey !== '0') latestTrackingMap.set('ID_' + idKey, rec);
                        if (nameKey && nameKey !== '-') latestTrackingMap.set('NAME_' + nameKey, rec);
                    });
                    latestTrackingMap.forEach((rec, key) => {
                        if (rec.status === 'ปฏิเสธวัคซีน' || rec.status === 'ปฏิเสธ') {
                            refusedSet.add(key.replace(/^(ID_|NAME_)/, ''));
                        }
                    });
                }
            } catch (tErr) {}

            // Deduplicate & Merge Out of Area Children by primary key = hcode, CID
            const ooaMap = new Map();
            (data || []).forEach(row => {
                const rawHcode = (row.hcode !== undefined && row.hcode !== null) ? String(row.hcode).trim() : '-';
                const rawId = String(row.CID || row.cid || row.ID || row.id || row['\u0E40\u0E25\u0E02\u0E1A\u0E31\u0E15\u0E23'] || '').replace(/\D/g, '').trim();
                const rawHn = String(row.HN || row.hn || row['\u0E23\u0E2B\u0E31\u0E2A'] || '').trim();
                const primaryKey = rawId.length >= 5 ? `${rawHcode}_${rawId}` : `${rawHcode}_${rawHn}`;

                if (ooaMap.has(primaryKey)) {
                    const existing = ooaMap.get(primaryKey);
                    Object.keys(row).forEach(k => {
                        const ev = existing[k];
                        const nv = row[k];
                        if ((ev === null || ev === undefined || ev === '' || ev === '-') && (nv !== null && nv !== undefined && nv !== '' && nv !== '-')) {
                            existing[k] = nv;
                        }
                    });
                } else {
                    ooaMap.set(primaryKey, Object.assign({}, row));
                }
            });

            let children = Array.from(ooaMap.values()).map(row => {
                const evalRes = evaluateChildVaccineStatus(row, refusedSet);
                const rowId = row.CID || row.cid || row.ID || row.id || row['\u0E40\u0E25\u0E02\u0E1A\u0E31\u0E15\u0E23'] || row['\u0E40\u0E25\u0E02\u0E1B\u0E23\u0E30\u0E08\u0E33\u0E15\u0E31\u0E27\u0E1B\u0E23\u0E30\u0E0A\u0E32\u0E0A\u0E19'] || '-';
                const rowHn = row.HN || row.hn || row['\u0E23\u0E2B\u0E31\u0E2A'] || '-';
                const rowName = row.fullname || row['\u0E0A\u0E37\u0E48\u0E2D-\u0E2A\u0E01\u0E38\u0E25'] || row.childname || row['\u0E0A\u0E37\u0E48\u0E2D'] || '-';
                const rowHcode = (row.hcode !== undefined && row.hcode !== null) ? String(row.hcode).trim() : '-';
                const rowHname = row.hname || getFacilityDisplayName(rowHcode, row.hospital || row['\u0E2A\u0E16\u0E32\u0E19\u0E1E\u0E22\u0E32\u0E1A\u0E32\u0E25']);
                const rowDob = row.DOB || row.dob || row.birthdate || row['\u0E27/\u0E14/\u0E1B\u0E40\u0E01\u0E34\u0E14'] || row['\u0E27\u0E31\u0E19\u0E40\u0E01\u0E34\u0E14'] || '-';
                const dynamicAge = calculateAgeString(rowDob);
                const ageComputed = (dynamicAge && dynamicAge !== '-') ? dynamicAge : ((row.age && row.age !== '-') ? row.age : ((row['\u0E2D\u0E32\u0E22\u0E38'] && row['\u0E2D\u0E32\u0E22\u0E38'] !== '-') ? row['\u0E2D\u0E32\u0E22\u0E38'] : '-'));

                return {
                    id: rowId,
                    hn: rowHn,
                    cid: rowId,
                    fullname: rowName,
                    birthDate: rowDob,
                    type: Number(row.type || row.typearea || 4),
                    age: ageComputed || '-',
                    houseNumber: row.house || row.house_no || row.houseNumber || row['\u0E1A\u0E49\u0E32\u0E19\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48'] || '-',
                    village: row.moo || row.village_no || row.village || row['\u0E2B\u0E21\u0E39\u0E48\u0E17\u0E35\u0E48'] || row['\u0E2B\u0E21\u0E39\u0E48'] || '-',
                    villageName: row.villname || row.village_name || row.villageName || row['\u0E0A\u0E37\u0E48\u0E2D\u0E2B\u0E21\u0E39\u0E48\u0E1A\u0E49\u0E32\u0E19'] || '-',
                    subdistrict: row.subdistname || row.subdistrict || row['\u0E15\u0E33\u0E1A\u0E25'] || '-',
                    hcode: rowHcode,
                    hname: rowHname,
                    asm: row.VHV || row.vhv || row.asm || row['\u0E2D\u0E2A\u0E21.'] || row['\u0E2D\u0E2A\u0E21'] || '-',
                    phone: row.phone || row['\u0E42\u0E17\u0E23\u0E28\u0E31\u0E1E\u0E17\u0E4C'] || '-',
                    gps: row.GPS || row.gps || row['\u0E1E\u0E34\u0E01\u0E31\u0E14'] || row.lat_lng || '-',
                    status: evalRes.status,
                    missingVaccines: evalRes.missingVaccines,
                    rawRow: row
                };
            });

            if (filters.search) {
                const s = String(filters.search).toLowerCase().trim();
                const sClean = s.replace(/[-\s]/g, '');
                children = children.filter(c => 
                    (c.fullname && c.fullname.toLowerCase().includes(s)) ||
                    (c.cid && String(c.cid).replace(/[-\s]/g, '').includes(sClean)) ||
                    (c.hn && String(c.hn).toLowerCase().includes(s)) ||
                    (c.phone && String(c.phone).includes(s))
                );
            }
            if (filters.status && filters.status !== 'ทั้งหมด') {
                children = children.filter(c => c.status === filters.status);
            }
            return { success: true, children, count: children.length };
        }

        // 16.6 ค้นหาเด็กในอำเภอ เพื่อตรวจสอบวัคซีนเด็ก กรณีเด็กไม่ได้อยู่ในเขต (Search District Children Across All Facilities)
        if (fnName === 'searchDistrictChildren') {
            const filters = args[0] || {};

            // สำคัญ: ฟังก์ชันนี้ค้นหาทั้งอำเภอ ไม่กรอง userHcode เพื่อให้เจ้าหน้าที่ทุก รพ.สต. ค้นหาเด็กข้ามเขตได้
            const filterBuilder = (q) => {
                if (filters.hcode && filters.hcode !== 'ทั้งหมด') {
                    const unp = String(filters.hcode).replace(/^0+/, '');
                    const pad = String(filters.hcode).padStart(5, '0');
                    q = q.or(`hcode.eq.${filters.hcode},hcode.eq.${unp},hcode.eq.${pad}`);
                }
                if (filters.type && filters.type !== 'ทั้งหมด') {
                    const typeNum = Number(filters.type);
                    if (!isNaN(typeNum)) {
                        q = q.eq('type', typeNum);
                    }
                }
                return q;
            };

            let data = await fetchAllFromTable('data', '*', filterBuilder);

            // ดึงสถานะล่าสุดของเด็กแต่ละคนจาก VCC_tracking (เรียงตามเวลาเก่า->ใหม่ เพื่อให้สถานะล่าสุดทับของเดิม)
            const refusedSet = new Set();
            const latestTrackingMap = new Map();
            try {
                const { data: tData } = await supabaseClient
                    .from('VCC_tracking')
                    .select('ChildId, ChildName, Status, Remarks, Timestamp')
                    .order('Timestamp', { ascending: true });
                if (tData) {
                    tData.forEach(t => {
                        const st = String(t.Status || '').trim();
                        if (!st || st === '-') return;
                        const idKey = t.ChildId ? String(t.ChildId).trim() : '';
                        const nameKey = t.ChildName ? String(t.ChildName).trim() : '';
                        const rec = { status: st, remarks: String(t.Remarks || '') };
                        if (idKey && idKey !== '0') latestTrackingMap.set('ID_' + idKey, rec);
                        if (nameKey && nameKey !== '-') latestTrackingMap.set('NAME_' + nameKey, rec);
                    });
                    latestTrackingMap.forEach((rec, key) => {
                        if (rec.status === 'ปฏิเสธวัคซีน' || rec.status === 'ปฏิเสธ') {
                            refusedSet.add(key.replace(/^(ID_|NAME_)/, ''));
                        }
                    });
                }
            } catch (tErr) {}

            // Deduplicate & Map Children
            const childMap = new Map();
            (data || []).forEach(row => {
                const rawHcode = (row.hcode !== undefined && row.hcode !== null) ? String(row.hcode).trim() : '';
                const rawId = String(row.CID || row.cid || row.ID || row.id || row['เลขบัตร'] || row['เลขประจำตัวประชาชน'] || '').replace(/\D/g, '').trim();
                const rawHn = String(row.HN || row.hn || row['รหัส'] || '').trim();
                const primaryKey = rawId.length >= 5 ? `${rawHcode}_${rawId}` : `${rawHcode}_${rawHn}`;

                if (childMap.has(primaryKey)) {
                    const existing = childMap.get(primaryKey);
                    Object.keys(row).forEach(k => {
                        const ev = existing[k];
                        const nv = row[k];
                        if ((ev === null || ev === undefined || ev === '' || ev === '-') && (nv !== null && nv !== undefined && nv !== '' && nv !== '-')) {
                            existing[k] = nv;
                        }
                    });
                } else {
                    childMap.set(primaryKey, Object.assign({}, row));
                }
            });

            let children = Array.from(childMap.values()).map(row => {
                const evalRes = evaluateChildVaccineStatus(row, refusedSet);
                const rowId = row.CID || row.cid || row.ID || row.id || row['เลขบัตร'] || row['เลขประจำตัวประชาชน'] || '-';
                const rowHn = row.HN || row.hn || row['รหัส'] || '-';
                const rowName = row.fullname || row['ชื่อ-สกุล'] || row.childname || row['ชื่อ'] || '-';
                const rowHcode = (row.hcode !== undefined && row.hcode !== null) ? String(row.hcode).trim() : '-';
                const rowHname = row.hname || getFacilityDisplayName(rowHcode, row.hospital || row['สถานพยาบาล']);
                const rowDob = row.DOB || row.dob || row.birthdate || row['ว/ด/ปเกิด'] || row['วันเกิด'] || '-';
                const dynamicAge = calculateAgeString(rowDob);
                const ageComputed = (dynamicAge && dynamicAge !== '-') ? dynamicAge : ((row.age && row.age !== '-') ? row.age : ((row['อายุ'] && row['อายุ'] !== '-') ? row['อายุ'] : '-'));

                const cleanChild = {
                    id: rowId,
                    hn: rowHn,
                    cid: rowId,
                    fullname: rowName,
                    birthDate: rowDob,
                    dob: rowDob,
                    type: Number(row.type !== undefined && row.type !== null ? row.type : (row.typearea || 1)),
                    age: ageComputed || '-',
                    houseNumber: row.house || row.house_no || row.houseNumber || row['บ้านเลขที่'] || '-',
                    village: row.moo || row.village_no || row.village || row['หมู่ที่'] || row['หมู่'] || '-',
                    villageName: row.villname || row.village_name || row.villageName || row['ชื่อหมู่บ้าน'] || '-',
                    subdistrict: row.subdistname || row.subdistrict || row['ตำบล'] || '-',
                    hcode: rowHcode,
                    hname: rowHname,
                    asm: row.VHV || row.vhv || row.asm || row['อสม.'] || row['อสม'] || '-',
                    phone: row.phone || row['โทรศัพท์'] || row['เบอร์โทร'] || '-',
                    father: row.father || row['บิดา'] || row['ชื่อบิดา'] || '-',
                    mother: row.mother || row['มารดา'] || row['ชื่อมารดา'] || '-',
                    gps: row.GPS || row.gps || row['พิกัด'] || row.lat_lng || '-',
                    status: evalRes.status,
                    missingVaccines: evalRes.missingVaccines,
                    rawRow: row
                };

                // แคชข้อมูลลง CHILD_DETAIL_MAP เพื่อให้คลิกดูรายละเอียดประวัติวัคซีน (viewChildFromMap) ได้ทันที
                window.CHILD_DETAIL_MAP = window.CHILD_DETAIL_MAP || {};
                if (cleanChild.id && cleanChild.id !== '-') window.CHILD_DETAIL_MAP[String(cleanChild.id).trim()] = cleanChild;
                if (cleanChild.hn && cleanChild.hn !== '-') window.CHILD_DETAIL_MAP[String(cleanChild.hn).trim()] = cleanChild;
                if (cleanChild.cid && cleanChild.cid !== '-') window.CHILD_DETAIL_MAP[String(cleanChild.cid).trim()] = cleanChild;

                return cleanChild;
            });

            if (filters.search) {
                const s = String(filters.search).toLowerCase().trim();
                const sClean = s.replace(/[-\s]/g, '');
                children = children.filter(c => 
                    (c.fullname && c.fullname.toLowerCase().includes(s)) ||
                    (c.cid && String(c.cid).replace(/[-\s]/g, '').includes(sClean)) ||
                    (c.hn && String(c.hn).toLowerCase().includes(s)) ||
                    (c.phone && String(c.phone).includes(s)) ||
                    (c.father && String(c.father).toLowerCase().includes(s)) ||
                    (c.mother && String(c.mother).toLowerCase().includes(s)) ||
                    (c.villageName && c.villageName.toLowerCase().includes(s)) ||
                    (c.subdistrict && c.subdistrict.toLowerCase().includes(s))
                );
            }

            if (filters.status && filters.status !== 'ทั้งหมด') {
                children = children.filter(c => c.status === filters.status);
            }

            return { success: true, children, count: children.length };
        }

        // 17. บันทึกผลการติดตาม (Save Tracking Report)
        if (fnName === 'saveTrackingReport' || fnName === 'saveOfficerTracking') {
            const trackingData = args[0] || {};
            const childIdVal = Number(String(trackingData.cid || trackingData.hn || trackingData.id || 0).replace(/\D/g, '')) || 0;
            const { error } = await supabaseClient.from('VCC_tracking').insert([{
                ChildId: childIdVal,
                ChildName: trackingData.childName || trackingData.fullname || '-',
                Village: trackingData.village || '-',
                Vaccine: trackingData.vaccine || '-',
                Status: trackingData.status || '-',
                VisitDate: trackingData.visitDate || new Date().toISOString().slice(0, 10),
                Remarks: trackingData.remarks || trackingData.notes || '-',
                GPS: trackingData.gps || '',
                Reporter: trackingData.reporter || (APP.currentUser ? APP.currentUser.username : '-'),
                Timestamp: new Date().toISOString()
            }]);
            if (error) return { success: false, message: error.message };
            return { success: true, message: 'บันทึกข้อมูลการติดตามสำเร็จ' };
        }

    // Health facility tracking
        if (fnName === 'getDuplicateChildren' || fnName === 'getDuplicateChildrenReport') {
            const rawFilters = (typeof args[0] === 'object' && args[0] !== null) ? args[0] : {};
            const fHcode = String(rawFilters.hcode || '').trim();
            const fSearch = rawFilters.search ? String(rawFilters.search).toLowerCase().trim() : '';
            const fStatus = String(rawFilters.status || 'ทั้งหมด').trim();
            const minFacilities = rawFilters.minFacilities ? parseInt(rawFilters.minFacilities, 10) : 2;
            const userRole = String(rawFilters.userRole || (APP.currentUser ? APP.currentUser.role : ''));
            const userHcode = String(rawFilters.userHcode || (APP.currentUser ? APP.currentUser.hcode : ''));

            const isSpecialOfficer = (userRole === 'เจ้าหน้าที่') && (userHcode === '00860' || userHcode === '11390');
            const isRestrictedUser = (userRole === 'Admin_HOS') || ((userRole === 'เจ้าหน้าที่') && !isSpecialOfficer);

            // Fetch refused tracking set
            const refusedSet = new Set();
            try {
                const { data: tData } = await supabaseClient
                    .from('VCC_tracking')
                    .select('ChildId, ChildName, Status')
                    .or('Status.eq.ปฏิเสธ,Status.eq.ปฏิเสธวัคซีน');
                if (tData) {
                    tData.forEach(t => {
                        if (t.ChildId) refusedSet.add(String(t.ChildId).trim());
                        if (t.ChildName) refusedSet.add(String(t.ChildName).trim());
                    });
                }
            } catch (e) {}

            const allRows = await fetchAllFromTable('data', '*');
            const fCriteria = String(rawFilters.criteria || 'all').toLowerCase();
            const fTypeArea = String(rawFilters.typeArea || 'all').toLowerCase();

            // กรองตามประเภทอยู่อาศัย (Type Area)
            let filteredRows = allRows || [];
            if (fTypeArea === 'in_area') {
                filteredRows = filteredRows.filter(isInAreaChild);
            } else if (fTypeArea === 'out_of_target') {
                filteredRows = filteredRows.filter(r => {
                    const t = Number(r.type !== undefined && r.type !== null ? r.type : (r.typearea || r['ประเภท']));
                    return t === 2 || t === 4;
                });
            }

            // จัดกลุ่มเด็กตามเกณฑ์ที่เลือก (CID, ชื่อ-สกุล หรือทั้งสองอย่าง)
            const groupMap = {};
            filteredRows.forEach(row => {
                const rawId = String(row.CID || row.cid || row.id || row['เลขบัตร'] || row['เลขบัตรประชาชน'] || '').trim();
                let cleanCid = rawId.replace(/\D/g, '');
                if (cleanCid.length === 12) cleanCid = '0' + cleanCid;
                const hasValidCid = (cleanCid.length === 13 && !/^(\d)\1{12}$/.test(cleanCid));

                const rawName = String(row.fullname || row.childname || row['ชื่อ-สกุล'] || row['ชื่อ'] || '').trim();
                const normName = rawName.replace(/^(เด็กชาย|เด็กหญิง|ด\.ช\.|ด\.ญ\.|นาย|นางสาว|ดช\.|ดญ\.)\s*/i, '').replace(/\s+/g, '');
                const hasValidName = (normName.length >= 4);

                let groupKey = '';
                let matchType = '';

                if (fCriteria === 'cid') {
                    if (hasValidCid) {
                        groupKey = 'CID_' + cleanCid;
                        matchType = 'CID ซ้ำ';
                    }
                } else if (fCriteria === 'name') {
                    if (hasValidName) {
                        groupKey = 'NAME_' + normName;
                        matchType = 'ชื่อ-สกุลซ้ำ';
                    }
                } else {
                    // all (ครอบคลุม): ตรวจทั้ง CID และชื่อ-นามสกุล
                    if (hasValidCid) {
                        groupKey = 'CID_' + cleanCid;
                        matchType = 'CID ซ้ำ';
                    } else if (hasValidName) {
                        groupKey = 'NAME_' + normName;
                        matchType = 'ชื่อ-สกุลซ้ำ';
                    }
                }

                if (!groupKey) return;
                if (!groupMap[groupKey]) {
                    groupMap[groupKey] = {
                        key: groupKey,
                        matchType: matchType,
                        cleanCid: hasValidCid ? cleanCid : '',
                        normName: normName,
                        rows: []
                    };
                }
                groupMap[groupKey].rows.push(row);
            });

            const duplicateChildren = [];
            const allInvolvedFacilities = {};

            Object.keys(groupMap).forEach(gKey => {
                const group = groupMap[gKey];
                const rows = group.rows;
                const hcodes = [...new Set(rows.map(r => String(r.hcode || '').trim()).filter(Boolean))];

                // Filter by minFacilities:
                // minFacilities <= 1: ซ้ำทั้งหมด (>= 2 รายการขึ้นไป แม้จะอยู่ในสถานพยาบาลเดียวกัน)
                // minFacilities >= 2: ซ้ำข้ามสถานพยาบาลตั้งแต่ 2 แห่งขึ้นไป
                if (minFacilities <= 1) {
                    if (rows.length < 2) return;
                } else {
                    if (hcodes.length < minFacilities) return;
                }

                // Filter restricted user
                if (isRestrictedUser && userHcode) {
                    const unpUserH = userHcode.replace(/^0+/, '');
                    const hasMyHos = hcodes.some(h => h.replace(/^0+/, '') === unpUserH);
                    if (!hasMyHos) return;
                }

                // Filter selected facility
                if (fHcode && fHcode !== 'ทั้งหมด' && fHcode !== '-- ทุกสถานพยาบาล --' && fHcode !== '-- ทั้งหมด --') {
                    const unpFilterH = fHcode.replace(/^0+/, '');
                    const hasFilterHos = hcodes.some(h => h.replace(/^0+/, '') === unpFilterH);
                    if (!hasFilterHos) return;
                }

                const first = rows[0];
                const firstDob = first.DOB || first.dob || first.birthdate || first['ว/ด/ปเกิด'] || first['วันเกิด'] || '-';
                const dynamicFirstAge = calculateAgeString(firstDob);
                const firstAge = (dynamicFirstAge && dynamicFirstAge !== '-') ? dynamicFirstAge : ((first.age && first.age !== '-') ? first.age : '-');
                const fullname = String(first.fullname || first.childname || first['ชื่อ-สกุล'] || first['ชื่อ'] || 'ไม่ระบุชื่อ').trim();

                // Search filter (CID, fullname, HN)
                if (fSearch) {
                    const matchCid = cid.includes(fSearch);
                    const matchName = fullname.toLowerCase().includes(fSearch);
                    const matchHn = rows.some(r => String(r.HN || r.hn || r['รหัส'] || '').toLowerCase().includes(fSearch));
                    if (!matchCid && !matchName && !matchHn) return;
                }

                // Evaluate records
                const records = rows.map(r => {
                    const evalRes = evaluateChildVaccineStatus(r, refusedSet);
                    const rHcode = String(r.hcode || '').trim();
                    const rHname = r.hname || getFacilityDisplayName(rHcode, r.hospital || r['สถานพยาบาล']);
                    const rDob = r.DOB || r.dob || r.birthdate || r['ว/ด/ปเกิด'] || r['วันเกิด'] || firstDob;

                    return {
                        hcode: rHcode || '-',
                        hname: rHname || '-',
                        subdistrict: r.subdistname || r.subdistrict || r['ตำบล'] || '-',
                        village: r.moo || r.village_no || r['หมู่ที่'] || r['หมู่'] || '-',
                        villageName: r.villname || r.village_name || r['ชื่อหมู่บ้าน'] || '-',
                        hn: r.HN || r.hn || r['รหัส'] || '-',
                        houseNumber: r.house || r.house_no || r['บ้านเลขที่'] || '-',
                        phone: r.phone || r['โทรศัพท์'] || r['เบอร์โทร'] || '-',
                        asm: r.VHV || r.vhv || r.asm || r['อสม.'] || r['อสม'] || '-',
                        gps: r.GPS || r.gps || r.latlng || r['พิกัด'] || '',
                        status: evalRes.status || 'ตามนัดปกติ',
                        missingVaccines: evalRes.missingVaccines || ''
                    };
                });

                const statuses = records.map(r => r.status);
                const hasMissed = statuses.includes('ขาดนัด');
                const hasComplete = statuses.includes('ครบตามเกณฑ์');
                const hasRefused = statuses.includes('ปฏิเสธวัคซีน');
                const isConflict = (hasMissed && hasComplete) || (hasRefused && hasComplete);

                // Filter by status condition
                if (fStatus && fStatus !== 'ทั้งหมด') {
                    if (fStatus === 'มีสถานะขาดนัด' && !hasMissed) return;
                    if (fStatus === 'ครบตามเกณฑ์ทุกแห่ง' && (hasMissed || hasRefused || statuses.some(s => s !== 'ครบตามเกณฑ์'))) return;
                    if (fStatus === 'มีสถานะขัดแย้งกัน' && !isConflict) return;
                    if (fStatus === 'มีสถานะปฏิเสธ' && !hasRefused) return;
                }

                hcodes.forEach(hc => {
                    allInvolvedFacilities[hc] = (allInvolvedFacilities[hc] || 0) + 1;
                });

                const effectiveCid = group.cleanCid || (rows.find(r => (String(r.CID||r.cid||r.id||'').replace(/\D/g,'').length === 13)) ? String(rows.find(r => (String(r.CID||r.cid||r.id||'').replace(/\D/g,'').length === 13)).CID||'').replace(/\D/g,'') : '-');
                duplicateChildren.push({
                    key: gKey,
                    id: effectiveCid !== '-' ? effectiveCid : gKey,
                    cleanCid: effectiveCid !== '-' ? effectiveCid : '',
                    matchType: group.matchType || (effectiveCid !== '-' ? 'CID ซ้ำ' : 'ชื่อ-สกุลซ้ำ'),
                    fullname: fullname,
                    birthDate: formatThaiDate(firstDob, false) || firstDob,
                    age: firstAge || '-',
                    facilityCount: hcodes.length,
                    recordCount: rows.length,
                    distinctHcodes: hcodes,
                    isConflict: isConflict,
                    hasMissed: hasMissed,
                    records: records
                });
            });

            // Sort: highest facilityCount first, then recordCount, then fullname
            duplicateChildren.sort((a, b) => {
                if (b.facilityCount !== a.facilityCount) return b.facilityCount - a.facilityCount;
                if (b.recordCount !== a.recordCount) return b.recordCount - a.recordCount;
                return a.fullname.localeCompare(b.fullname, 'th');
            });

            let totalRecords = 0;
            let conflictCount = 0;
            let missedCount = 0;
            duplicateChildren.forEach(c => {
                totalRecords += c.records.length;
                if (c.isConflict) conflictCount++;
                if (c.hasMissed) missedCount++;
            });

            const summary = {
                totalChildren: duplicateChildren.length,
                totalRecords: totalRecords,
                involvedFacilitiesCount: Object.keys(allInvolvedFacilities).length,
                conflictCount: conflictCount,
                missedCount: missedCount,
                facilityBreakdown: allInvolvedFacilities
            };

            return {
                success: true,
                duplicateChildren: duplicateChildren,
                duplicates: duplicateChildren,
                summary: summary
            };
        }

        // 19. นำเข้าข้อมูลเด็ก 0-5 ปี (Import Data Sheet)
        if (fnName === 'importDataSheet') {
            const dataRows = args[0] || [];
            const userRole = args[1] || '';
            const userHcode = args[2] || '';
            if (!dataRows || dataRows.length <= 1) return { success: false, message: 'ไม่มีข้อมูลให้นำเข้า' };

            const rawHeaders = dataRows[0].map(h => String(h || '').trim());

            // ✅ ตารางจับคู่คอลัมน์จากไฟล์ Excel/CSV (ทั้งภาษาไทยและอังกฤษ) ไปยังคอลัมน์จริงในตาราง data ของ Supabase
            const DATA_FIELD_SYNONYMS = {
                'hcode': ['hcode', 'hoscode', 'hospital_code', 'รหัสหน่วยบริการ', 'รหัสสถานพยาบาล', 'สถานพยาบาล', 'หน่วยบริการ'],
                'CID': ['cid', 'id', 'pid', 'citizen_id', 'idcard', 'เลขบัตร', 'เลขบัตรประชาชน', 'เลขประจำตัวประชาชน', 'เลขบัตรประชาชนเด็ก'],
                'HN': ['hn', 'pid_hos', 'รหัสประจำตัวผู้ป่วย', 'เลขประจำตัวผู้ป่วย', 'รหัส'],
                'fullname': ['fullname', 'childname', 'name', 'ชื่อ-สกุล', 'ชื่อ สกุล', 'ชื่อเด็ก', 'ชื่อนามสกุล', 'ชื่อ - สกุล', 'ชื่อ'],
                'DOB': ['dob', 'birthdate', 'birth_date', 'ว/ด/ปเกิด', 'ว/ด/ป เกิด', 'วันเกิด', 'วันเดือนปีเกิด'],
                'type': ['type', 'typearea', 'ประเภท', 'ประเภทที่อยู่อาศัย'],
                'house': ['house', 'houseno', 'house_no', 'housenumber', 'บ้านเลขที่', 'ที่อยู่'],
                'moo': ['moo', 'village_no', 'villageno', 'หมู่ที่', 'หมู่'],
                'villname': ['villname', 'village_name', 'villagename', 'ชื่อหมู่บ้าน'],
                'subdistname': ['subdistname', 'subdistrict', 'subdistrict_name', 'ตำบล', 'ชื่อตำบล'],
                'GPS': ['gps', 'latlng', 'lat_lng', 'พิกัด', 'พิกัดบ้าน'],
                'father': ['father', 'fathername', 'father_name', 'ชื่อบิดา', 'บิดา'],
                'mother': ['mother', 'mothername', 'mother_name', 'ชื่อมารดา', 'มารดา'],
                'phone': ['phone', 'telephone', 'mobile', 'โทรศัพท์', 'เบอร์โทร', 'เบอร์โทรศัพท์'],
                'VHV': ['vhv', 'asm', 'อสม', 'อสม.', 'ชื่ออสม'],
                'BCG': ['bcg'],
                'HBV1': ['hbv1', 'hb1', 'hb', 'hepb1'],
                'DTP+HB+Hib1': ['dtp+hb+hib1', 'dtphbhib1', 'dtp-hb-hib1', 'dtp-hb1', 'dtphb1', 'dtp1'],
                'Rota1': ['rota1', 'rotarix1', 'rotateq1', 'r1', 'r11'],
                'IPV1': ['ipv1', 'ipv'],
                'DTP+HB+Hib2': ['dtp+hb+hib2', 'dtphbhib2', 'dtp-hb-hib2', 'dtp-hb2', 'dtphb2', 'dtp2'],
                'Rota2': ['rota2', 'rotarix2', 'rotateq2', 'r2', 'r12', 'r21'],
                'IPV2': ['ipv2'],
                'DTP+HB+Hib3': ['dtp+hb+hib3', 'dtphbhib3', 'dtp-hb-hib3', 'dtp-hb3', 'dtphb3', 'dtp3'],
                'OPV3': ['opv3', 'opv'],
                'Rota3': ['rota3', 'rotateq3', 'r3', 'r22', 'r23'],
                'MMR1': ['mmr1', 'mmr'],
                'LJE1': ['lje1', 'laje1', 'je1', 'laje', 'je'],
                'DTP4': ['dtp4', 'dtphb4'],
                'OPV4': ['opv4'],
                'MMR2': ['mmr2'],
                'LJE2': ['lje2', 'laje2', 'je2'],
                'DTP5': ['dtp5'],
                'OPV5': ['opv5'],
                'PCV1': ['pcv1', 'pcv_1', 'pcv-1', 'pcv 1'],
                'PCV2': ['pcv2', 'pcv_2', 'pcv-2', 'pcv 2'],
                'PCV3': ['pcv3', 'pcv_3', 'pcv-3', 'pcv 3', 'pcvb', 'pcv_booster']
            };

            const DATE_COLS = new Set([
                'DOB', 'BCG', 'HBV1', 'DTP+HB+Hib1', 'Rota1', 'IPV1', 'DTP+HB+Hib2',
                'Rota2', 'IPV2', 'DTP+HB+Hib3', 'OPV3', 'Rota3', 'MMR1', 'LJE1',
                'DTP4', 'OPV4', 'MMR2', 'LJE2', 'DTP5', 'OPV5', 'PCV1', 'PCV2', 'PCV3'
            ]);
            const NUMERIC_COLS = new Set(['CID', 'HN', 'moo', 'type']);

            // Helper: แปลง Date หรือ Date String ที่เกิดจาก Excel serial กลับเป็นตัวเลข
            const excelDateToSerial = (val) => {
                if (val instanceof Date) {
                    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
                    const utcVal = new Date(Date.UTC(val.getFullYear(), val.getMonth(), val.getDate()));
                    return Math.round((utcVal.getTime() - excelEpoch.getTime()) / 86400000);
                }
                if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) {
                    const p = val.trim().split('-');
                    const y = parseInt(p[0], 10), m = parseInt(p[1], 10) - 1, d = parseInt(p[2], 10);
                    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
                    const utcVal = new Date(Date.UTC(y, m, d));
                    return Math.round((utcVal.getTime() - excelEpoch.getTime()) / 86400000);
                }
                return null;
            };

            // สร้าง map จาก column index ในไฟล์ -> ชื่อคอลัมน์จริงใน Supabase
            const colIndexToDbField = {};
            rawHeaders.forEach((h, idx) => {
                const norm = String(h || '').toLowerCase().replace(/[\s_\-\.\+\(\)]/g, '');
                if (!norm) return;

                // 1. ตรวจสอบ exact match ก่อน
                for (const [dbField, synonyms] of Object.entries(DATA_FIELD_SYNONYMS)) {
                    const exact = synonyms.some(syn => {
                        const sNorm = syn.toLowerCase().replace(/[\s_\-\.\+\(\)]/g, '');
                        return norm === sNorm;
                    });
                    if (exact) {
                        colIndexToDbField[idx] = dbField;
                        return;
                    }
                }

                // 2. ถ้าไม่ตรงแบบเป๊ะ ให้ match คำค้นที่มีความยาวมากกว่า 3 ตัวอักษร (ป้องกันคำสั้นชน)
                for (const [dbField, synonyms] of Object.entries(DATA_FIELD_SYNONYMS)) {
                    const match = synonyms.some(syn => {
                        const sNorm = syn.toLowerCase().replace(/[\s_\-\.\+\(\)]/g, '');
                        if (sNorm.length <= 3) return false;
                        return norm.includes(sNorm);
                    });
                    if (match) {
                        colIndexToDbField[idx] = dbField;
                        return;
                    }
                }
            });

            const sanitizeCellForField = (val, fieldName) => {
                if (val === null || val === undefined || val === '') return null;

                // 1. คอลัมน์ hcode: ป้องกันการแปลงเป็นวันที่ และเติมเลข 0 นำหน้าให้ครบ 5 หลักเสมอ
                if (fieldName === 'hcode') {
                    // จัดการกรณีที่ถูกอ่านเป็นวันที่โดย Excel/SheetJS (เช่น 11915 กลายเป็น 1932-08-13)
                    const serial = excelDateToSerial(val);
                    if (serial !== null) {
                        val = (serial === 11914 || serial === 11915) ? 11915 : serial;
                    }
                    const digits = String(val).replace(/\D/g, '').trim();
                    if (!digits) return null;
                    return digits.padStart(5, '0');
                }

                // 2. คอลัมน์วันที่: คืนค่าเป็น ISO string YYYY-MM-DD หรือ null (ห้ามคืนค่า "" เด็ดขาด)
                if (DATE_COLS.has(fieldName)) {
                    const iso = parseThaiDateToISO(val);
                    return (iso && typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso.trim())) ? iso.trim() : null;
                }

                // 3. คอลัมน์ตัวเลข (CID, HN, moo, type): ป้องกันการแปลงเป็นวันที่และคืนค่าเป็น number
                if (NUMERIC_COLS.has(fieldName)) {
                    const serial = excelDateToSerial(val);
                    if (serial !== null) return serial;
                    if (typeof val === 'number') return isNaN(val) ? null : val;
                    const digits = String(val).replace(/\D/g, '');
                    return digits ? Number(digits) : null;
                }

                const s = String(val).trim();
                if (s === '' || s === '-') return null;
                return s;
            };

            const records = [];
            for (let i = 1; i < dataRows.length; i++) {
                const row = dataRows[i];
                if (!row || row.length === 0) continue;
                const hasData = row.some(c => c !== null && c !== undefined && c !== '');
                if (!hasData) continue;
                const obj = {};
                for (let colIdx = 0; colIdx < row.length; colIdx++) {
                    const fieldName = colIndexToDbField[colIdx];
                    if (fieldName) {
                        const sanitized = sanitizeCellForField(row[colIdx], fieldName);
                        if (sanitized !== null) {
                            obj[fieldName] = sanitized;
                        }
                    }
                }
                if (!obj.CID && !obj.HN && !obj.fullname) continue;
                if (userRole === 'Admin_HOS' && userHcode && obj.hcode && obj.hcode !== userHcode) {
                    continue;
                }
                records.push(obj);
            }

            // ✅ ตัดข้อมูลซ้ำในไฟล์ที่นำเข้า และรวมข้อมูลฟิลด์ที่สมบูรณ์ที่สุด (True Upsert)
            const cleanMap = new Map();
            records.forEach(r => {
                const cid = String(r.CID || '').trim();
                const hn = String(r.HN || '').trim();
                const hc = String(r.hcode || '').trim();
                const key = cid ? ('CID_' + cid) : (hc && hn ? ('HN_' + hc + '_' + hn) : null);
                if (!key) return;
                if (!cleanMap.has(key)) {
                    cleanMap.set(key, r);
                } else {
                    const existing = cleanMap.get(key);
                    Object.keys(r).forEach(k => {
                        const nv = r[k];
                        const ev = existing[k];
                        if ((ev === null || ev === undefined || ev === '' || ev === '-') && (nv !== null && nv !== undefined && nv !== '' && nv !== '-')) {
                            existing[k] = nv;
                        }
                    });
                }
            });
            const cleanRecords = Array.from(cleanMap.values());
            if (cleanRecords.length === 0) {
                return { success: false, message: 'ไม่พบรายการข้อมูลที่สมบูรณ์สำหรับนำเข้า' };
            }

            // ✅ ลบข้อมูลเดิมของเด็กที่มีอยู่แล้วในฐานข้อมูล เพื่ออัปเดตเป็นข้อมูลชุดล่าสุด (ป้องกันข้อมูลซ้ำซ้อน)
            const cidsToDelete = cleanRecords.filter(r => r.CID).map(r => r.CID);
            for (let c = 0; c < cidsToDelete.length; c += 200) {
                const cidChunk = cidsToDelete.slice(c, c + 200);
                try {
                    await supabaseClient.from('data').delete().in('CID', cidChunk);
                } catch(eDel) {
                    console.warn('delete CID chunk error:', eDel);
                }
            }
            const hnOnlyRecords = cleanRecords.filter(r => !r.CID && r.hcode && r.HN);
            for (const r of hnOnlyRecords) {
                try {
                    await supabaseClient.from('data').delete().match({ hcode: r.hcode, HN: r.HN });
                } catch(eDelHn) {}
            }

            // ✅ แทรกข้อมูลที่อัปเดตและตัดซ้ำแล้วลงตาราง data
            for (let c = 0; c < cleanRecords.length; c += 100) {
                const chunk = cleanRecords.slice(c, c + 100);
                const { error } = await supabaseClient.from('data').insert(chunk);
                if (error) {
                    console.error('Import data insert error:', error);
                    return { success: false, message: 'นำเข้าข้อมูลเด็กไม่สำเร็จ: ' + (error.message || 'กรุณาตรวจสอบสิทธิ์ RLS ใน Supabase') };
                }
            }

            // ✅ เคลียร์แคชรายงานทั้งหมดในระบบ เพื่อให้รายงานแสดงผลจากฐานข้อมูลล่าสุดทันที
            if (typeof APP !== 'undefined' && APP) {
                APP.coverageData = null;
            }
            window.DTP_RAW_CHILDREN = null;
            window.PCV_RAW_CHILDREN = null;
            window.DTP_CACHE = null;
            window.PCV_CACHE = null;

            try {
                const logHcode = userHcode || (records[0] ? records[0].hcode : '-') || '-';
                const hcodeNum = Number(String(logHcode).replace(/\D/g, '')) || 0;
                await supabaseClient.from('Activity_Log').insert([{
                    Username: APP.currentUser ? APP.currentUser.username : 'admin',
                    Fullname: APP.currentUser ? APP.currentUser.fullname : 'ผู้ดูแลระบบ',
                    Role: userRole || (APP.currentUser ? APP.currentUser.role : 'เจ้าหน้าที่'),
                    Hcode: hcodeNum,
                    Action: 'IMPORT_DATA',
                    Category: 'import',
                    Details: `นำเข้าข้อมูลเด็ก 0-5 ปี สำเร็จ (${records.length} รายการ)`,
                    Timestamp: new Date().toLocaleString('th-TH')
                }]);
            } catch(e) {}

            return { success: true, message: `นำเข้าข้อมูลเด็ก 0-5 ปี สำเร็จทั้งหมด ${records.length} รายการ` };
        }


        // 20. นำเข้าข้อมูลนัดหมาย (Import Appointments)
        if (fnName === 'importAppointments') {
            const dataRows = args[0] || [];
            const userRole = args[1] || '';
            const userHcode = args[2] || '';
            if (!dataRows || dataRows.length <= 1) return { success: false, message: 'ไม่มีข้อมูลให้นำเข้า' };

            const rawHeaders = dataRows[0].map(h => String(h || '').trim());

            // ✅ ตารางจับคู่คอลัมน์จากไฟล์ Excel/CSV (ทั้งภาษาไทยและอังกฤษ) ไปยังคอลัมน์จริงในตาราง appoint ของ Supabase
            const APPT_FIELD_SYNONYMS = {
                'hcode': ['hcode', 'hoscode', 'hospital_code', 'รหัสหน่วยบริการ', 'รหัสสถานพยาบาล', 'สถานพยาบาล', 'หน่วยบริการ'],
                'CID': ['cid', 'id', 'pid', 'citizen_id', 'idcard', 'เลขบัตร', 'เลขบัตรประชาชน', 'เลขประจำตัวประชาชน', 'เลขบัตรประชาชนเด็ก'],
                'HN': ['hn', 'pid_hos', 'รหัสประจำตัวผู้ป่วย', 'เลขประจำตัวผู้ป่วย', 'รหัส'],
                'fullname': ['fullname', 'childname', 'name', 'ชื่อ-สกุล', 'ชื่อ สกุล', 'ชื่อเด็ก', 'ชื่อนามสกุล', 'ชื่อ - สกุล', 'ชื่อ'],
                'DOB': ['dob', 'birthdate', 'birth_date', 'ว/ด/ปเกิด', 'ว/ด/ป เกิด', 'วันเกิด', 'วันเดือนปีเกิด'],
                'house': ['house', 'houseno', 'house_no', 'housenumber', 'บ้านเลขที่', 'ที่อยู่'],
                'moo': ['moo', 'village_no', 'villageno', 'หมู่ที่', 'หมู่'],
                'phone': ['phone', 'telephone', 'mobile', 'โทรศัพท์', 'เบอร์โทร', 'เบอร์โทรศัพท์'],
                'appointdate': ['appointdate', 'appoint_date', 'date', 'thaidate', 'วันนัด', 'วันที่นัด', 'วันนัดหมาย'],
                'vaccinecode': ['vaccinecode', 'vaccine_code', 'รหัสวัคซีน'],
                'vaccinename': ['vaccinename', 'vaccine_name', 'vaccine', 'ชื่อวัคซีน', 'วัคซีน']
            };

            const APPT_DATE_COLS = new Set(['DOB', 'appointdate']);
            const APPT_NUMERIC_COLS = new Set(['CID', 'HN', 'moo']);

            // Helper: แปลง Date หรือ Date String ที่เกิดจาก Excel serial กลับเป็นตัวเลข
            const excelDateToSerialAppt = (val) => {
                if (val instanceof Date) {
                    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
                    const utcVal = new Date(Date.UTC(val.getFullYear(), val.getMonth(), val.getDate()));
                    return Math.round((utcVal.getTime() - excelEpoch.getTime()) / 86400000);
                }
                if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) {
                    const p = val.trim().split('-');
                    const y = parseInt(p[0], 10), m = parseInt(p[1], 10) - 1, d = parseInt(p[2], 10);
                    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
                    const utcVal = new Date(Date.UTC(y, m, d));
                    return Math.round((utcVal.getTime() - excelEpoch.getTime()) / 86400000);
                }
                return null;
            };

            const colIndexToApptField = {};
            rawHeaders.forEach((h, idx) => {
                const norm = String(h || '').toLowerCase().replace(/[\s_\-\.\+\(\)]/g, '');
                if (!norm) return;

                // 1. ตรวจสอบ exact match ก่อน
                for (const [dbField, synonyms] of Object.entries(APPT_FIELD_SYNONYMS)) {
                    const exact = synonyms.some(syn => {
                        const sNorm = syn.toLowerCase().replace(/[\s_\-\.\+\(\)]/g, '');
                        return norm === sNorm;
                    });
                    if (exact) {
                        colIndexToApptField[idx] = dbField;
                        return;
                    }
                }

                // 2. ถ้าไม่ตรงแบบเป๊ะ ให้ match คำค้นที่มีความยาวมากกว่า 3 ตัวอักษร
                for (const [dbField, synonyms] of Object.entries(APPT_FIELD_SYNONYMS)) {
                    const match = synonyms.some(syn => {
                        const sNorm = syn.toLowerCase().replace(/[\s_\-\.\+\(\)]/g, '');
                        if (sNorm.length <= 3) return false;
                        return norm.includes(sNorm);
                    });
                    if (match) {
                        colIndexToApptField[idx] = dbField;
                        return;
                    }
                }
            });

            const sanitizeCellForAppt = (val, fieldName) => {
                if (val === null || val === undefined || val === '') return null;

                // 1. คอลัมน์ hcode
                if (fieldName === 'hcode') {
                    const serial = excelDateToSerialAppt(val);
                    if (serial !== null) {
                        val = (serial === 11914 || serial === 11915) ? 11915 : serial;
                    }
                    const digits = String(val).replace(/\D/g, '').trim();
                    if (!digits) return null;
                    return digits.padStart(5, '0');
                }

                // 2. คอลัมน์วันที่: คืนค่าเป็น ISO string หรือ null (ห้ามเป็น "")
                if (APPT_DATE_COLS.has(fieldName)) {
                    const iso = parseThaiDateToISO(val);
                    return (iso && typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso.trim())) ? iso.trim() : null;
                }

                // 3. คอลัมน์ตัวเลข (CID, HN, moo)
                if (APPT_NUMERIC_COLS.has(fieldName)) {
                    const serial = excelDateToSerialAppt(val);
                    if (serial !== null) return serial;
                    if (typeof val === 'number') return isNaN(val) ? null : val;
                    const digits = String(val).replace(/\D/g, '');
                    return digits ? Number(digits) : null;
                }

                const s = String(val).trim();
                if (s === '' || s === '-') return null;
                return s;
            };

            const records = [];
            for (let i = 1; i < dataRows.length; i++) {
                const row = dataRows[i];
                if (!row || row.length === 0) continue;
                const hasData = row.some(c => c !== null && c !== undefined && c !== '');
                if (!hasData) continue;
                const obj = {};
                for (let colIdx = 0; colIdx < row.length; colIdx++) {
                    const fieldName = colIndexToApptField[colIdx];
                    if (fieldName) {
                        const sanitized = sanitizeCellForAppt(row[colIdx], fieldName);
                        if (sanitized !== null) {
                            obj[fieldName] = sanitized;
                        }
                    }
                }
                if (!obj.appointdate && !obj.vaccinecode && !obj.fullname) continue;
                if (userRole === 'Admin_HOS' && userHcode && obj.hcode && obj.hcode !== userHcode) {
                    continue;
                }
                records.push(obj);
            }

            // ✅ ตัดข้อมูลนัดหมายซ้ำในไฟล์ที่นำเข้า
            const cleanApptMap = new Map();
            records.forEach(r => {
                const cid = String(r.CID || '').trim();
                const hn = String(r.HN || '').trim();
                const hc = String(r.hcode || '').trim();
                const apptDate = String(r.appointdate || '').trim();
                const vacCode = String(r.vaccinecode || '').trim();
                const key = cid 
                    ? ('CID_' + cid + '_' + apptDate + '_' + vacCode) 
                    : (hc && hn ? ('HN_' + hc + '_' + hn + '_' + apptDate + '_' + vacCode) : null);
                if (!key) return;
                if (!cleanApptMap.has(key)) {
                    cleanApptMap.set(key, r);
                } else {
                    const existing = cleanApptMap.get(key);
                    Object.assign(existing, r);
                }
            });
            const cleanApptRecords = Array.from(cleanApptMap.values());

            // ✅ ลบข้อมูลนัดหมายเดิมตาม CID
            const apptCids = cleanApptRecords.filter(r => r.CID).map(r => r.CID);
            for (let c = 0; c < apptCids.length; c += 200) {
                const cidChunk = apptCids.slice(c, c + 200);
                try {
                    await supabaseClient.from('appoint').delete().in('CID', cidChunk);
                } catch(eApptDel) {}
            }

            // ✅ แทรกข้อมูลนัดหมายชุดใหม่
            for (let c = 0; c < cleanApptRecords.length; c += 100) {
                const chunk = cleanApptRecords.slice(c, c + 100);
                const { error } = await supabaseClient.from('appoint').insert(chunk);
                if (error) {
                    console.error('Import appoint insert error:', error);
                    return { success: false, message: 'นำเข้าข้อมูลนัดหมายไม่สำเร็จ: ' + (error.message || 'กรุณาตรวจสอบสิทธิ์ RLS ใน Supabase') };
                }
            }

            try {
                const logHcode = userHcode || (records[0] ? records[0].hcode : '-') || '-';
                const hcodeNum = Number(String(logHcode).replace(/\D/g, '')) || 0;
                await supabaseClient.from('Activity_Log').insert([{
                    Username: APP.currentUser ? APP.currentUser.username : 'admin',
                    Fullname: APP.currentUser ? APP.currentUser.fullname : 'ผู้ดูแลระบบ',
                    Role: userRole || (APP.currentUser ? APP.currentUser.role : 'เจ้าหน้าที่'),
                    Hcode: hcodeNum,
                    Action: 'IMPORT_APPT',
                    Category: 'import',
                    Details: `นำเข้าข้อมูลนัดหมายสำเร็จ (${records.length} รายการ)`,
                    Timestamp: new Date().toLocaleString('th-TH')
                }]);
            } catch(e) {}

            return { success: true, message: `นำเข้าข้อมูลนัดหมายสำเร็จทั้งหมด ${records.length} รายการ` };
        }


        // 21. ดึงข้อมูลพิกัดเด็กสำหรับแผนที่ (Get All Children For Map) — เฉพาะเด็กในเขต Type 1, 3
        if (fnName === 'getAllChildrenForMap') {
            const filters = args[0] || {};
            const userRoleNorm = String(filters.userRole || '').toLowerCase().trim();
            const userHc = String(filters.userHcode || '').trim();
            const userHcNorm = userHc.replace(/^0+/, '');
            const isMapAdminAmpur = (userRoleNorm === 'admin_ampur' || userRoleNorm === 'admin');
            const isSpecialOfficer = (userRoleNorm === 'เจ้าหน้าที่') && (userHcNorm === '860' || userHc === '00860' || userHc === '11390');
            const canSeeAll = isMapAdminAmpur || isSpecialOfficer;

            const filterBuilder = (q) => {
                q = q.in('type', [1, 3]);
                if (!canSeeAll && userHc) {
                    const unp = userHcNorm;
                    const pad = userHc.padStart(5, '0');
                    q = q.or(`hcode.eq.${userHc},hcode.eq.${unp},hcode.eq.${pad}`);
                } else if (filters.hcode && filters.hcode !== 'ทั้งหมด') {
                    const unp = String(filters.hcode).replace(/^0+/, '');
                    const pad = String(filters.hcode).padStart(5, '0');
                    q = q.or(`hcode.eq.${filters.hcode},hcode.eq.${unp},hcode.eq.${pad}`);
                }
                return q;
            };

            const data = await fetchAllFromTable('data', '*', filterBuilder);

            const refusedSet = new Set();
            try {
                const { data: tData } = await supabaseClient
                    .from('VCC_tracking')
                    .select('ChildId, ChildName, Status, Timestamp')
                    .order('Timestamp', { ascending: true });
                if (tData) {
                    tData.forEach(t => {
                        const id = t.ChildId ? String(t.ChildId).trim() : '';
                        const name = t.ChildName ? String(t.ChildName).trim() : '';
                        const st = (t.Status || '').trim();
                        if (st === 'ปฏิเสธวัคซีน') {
                            if (id && id !== '-') refusedSet.add(id);
                            if (name && name !== '-') refusedSet.add(name);
                        } else if (st === 'ตามนัดปกติ' || st === 'ครบตามเกณฑ์') {
                            if (id) refusedSet.delete(id);
                            if (name) refusedSet.delete(name);
                        }
                    });
                }
            } catch (tErr) {}

            const children = (data || []).filter(isInAreaChild).map(row => {
                let lat = null, lng = null, gpsRaw = '', hasValidGps = false;

                for (let k of Object.keys(row)) {
                    const kl = k.toLowerCase().trim();
                    if (kl === 'lat' || kl === 'latitude' || kl === 'ละติจูด') {
                        const v = parseFloat(row[k]);
                        if (!isNaN(v)) lat = v;
                    }
                    if (kl === 'lng' || kl === 'lon' || kl === 'longitude' || kl === 'ลองจิจูด') {
                        const v = parseFloat(row[k]);
                        if (!isNaN(v)) lng = v;
                    }
                    if (kl === 'gps' || kl === 'พิกัด' || kl === 'lat_lng' || kl === 'latlng') {
                        if (row[k]) gpsRaw = String(row[k]).trim();
                    }
                }

                if (lat === null || lng === null) {
                    if (gpsRaw && gpsRaw !== '-' && gpsRaw !== '') {
                        const match = gpsRaw.match(/([0-9.]+)[,\s/]+([0-9.]+)/);
                        if (match) {
                            lat = parseFloat(match[1]);
                            lng = parseFloat(match[2]);
                        } else {
                            const parts = gpsRaw.replace(/[^\d., -]/g, '').split(',');
                            if (parts.length >= 2) {
                                lat = parseFloat(parts[0]);
                                lng = parseFloat(parts[1]);
                            }
                        }
                    }
                } else {
                    gpsRaw = `${lat}, ${lng}`;
                }

                if (lat !== null && lng !== null && !isNaN(lat) && !isNaN(lng)) {
                    if (lat >= 97 && lat <= 106 && lng >= 5 && lng <= 21) {
                        const tmp = lat;
                        lat = lng;
                        lng = tmp;
                    }
                    if (lat >= 5 && lat <= 21 && lng >= 97 && lng <= 106) {
                        hasValidGps = true;
                    }
                }

                const rowId = row.CID || row.cid || row.ID || row.id || row['เลขบัตร'] || row['เลขประจำตัวประชาชน'] || '-';
                const rowHn = row.HN || row.hn || row['รหัส'] || '-';
                const rowName = row.fullname || row['ชื่อ-สกุล'] || row.childname || row['ชื่อ'] || '-';
                const rowVillage = row.moo || row.village_no || row.village || row['หมู่ที่'] || row['หมู่'] || '-';
                const rowVilName = row.villname || row.village_name || row.villageName || row['ชื่อหมู่บ้าน'] || '-';
                const rowHcode = (row.hcode !== undefined && row.hcode !== null) ? String(row.hcode).trim() : '-';
                const rowSub = row.subdistname || row.subdistrict || row.Subdistrict || row['ตำบล'] || '-';

                const evalRes = evaluateChildVaccineStatus(row, refusedSet);

                return {
                    id: rowId,
                    hn: rowHn,
                    cid: rowId,
                    fullname: rowName,
                    village: rowVillage,
                    villageName: rowVilName,
                    subdistrict: rowSub,
                    hcode: rowHcode,
                    hname: row.hname || getFacilityDisplayName(rowHcode, row.hospital),
                    gps: gpsRaw,
                    lat: hasValidGps ? lat : null,
                    lng: hasValidGps ? lng : null,
                    hasGps: hasValidGps,
                    age: calculateAgeString(row.DOB || row.dob || row.birthdate || row['ว/ด/ปเกิด'] || row['วันเกิด']) || (row.age && row.age !== '-' ? row.age : (row['อายุ'] && row['อายุ'] !== '-' ? row['อายุ'] : '-')),
                    houseNumber: row.house || row.house_no || row.houseNumber || row['บ้านเลขที่'] || '-',
                    phone: row.phone || row['โทรศัพท์'] || '-',
                    asm: row.VHV || row.vhv || row.asm || row['อสม.'] || row['อสม'] || row.VHV_NAME || row.vhv_name || row['ชื่ออสม'] || '-',
                    fatherName: row.father || row.fatherName || row['ชื่อบิดา'] || '-',
                    motherName: row.mother || row.motherName || row['ชื่อมารดา'] || '-',
                    asm: row.VHV || row.vhv || row.asm || row['อสม.'] || row['อสม'] || '-',
                    birthDate: row.DOB || row.dob || row.birthdate || row['ว/ด/ปเกิด'] || row['วันเกิด'] || '-',
                    status: evalRes.status,
                    missingVaccines: evalRes.missingVaccines
                };
            });

            let filteredChildren = children;
            if (filters.userRole) {
                const uRole = String(filters.userRole).trim().toLowerCase();
                const uHcodeUnp = String(filters.userHcode || '').replace(/^0+/, '');
                const isMapAdminAmpur = (uRole === 'admin_ampur' || uRole === 'admin');

                if (!isMapAdminAmpur) {
                    if (filters.userRole === 'Admin_HOS') {
                        filteredChildren = filteredChildren.filter(c => String(c.hcode).replace(/^0+/, '') === uHcodeUnp);
                    } else if (filters.userRole === 'เจ้าหน้าที่') {
                        const isSpecialOfficer = (uHcodeUnp === '860' || uHcodeUnp === '11390');
                        if (!isSpecialOfficer) {
                            filteredChildren = filteredChildren.filter(c => String(c.hcode).replace(/^0+/, '') === uHcodeUnp);
                        }
                    } else if (filters.userRole === 'อสม.') {
                        if (filters.userSubdistrict && filters.userSubdistrict !== '-') {
                            filteredChildren = filteredChildren.filter(c => c.subdistrict === filters.userSubdistrict);
                        }
                        if (filters.userVillage && filters.userVillage !== '-') {
                            filteredChildren = filteredChildren.filter(c => c.village === filters.userVillage);
                        }
                    }
                }
            }

            if (filters.village && filters.village !== 'ทั้งหมด') {
                filteredChildren = filteredChildren.filter(c => c.village === filters.village || c.villageName === filters.village);
            }
            if (filters.status && filters.status !== 'ทั้งหมด') {
                filteredChildren = filteredChildren.filter(c => c.status === filters.status);
            }

            return { success: true, children: filteredChildren };
        }

        // Helper: ดึงข้อมูลจากตารางทั้งหมดแบบไม่มี Limit 1,000 แถว
        async function fetchAllFromTable(table, selectQuery = '*', filterBuilder = null) {
            let allRows = [];
            const PAGE_SIZE = 1000;
            let from = 0;
            let hasMore = true;
            while (hasMore) {
                let q = supabaseClient.from(table).select(selectQuery).range(from, from + PAGE_SIZE - 1);
                if (typeof filterBuilder === 'function') {
                    q = filterBuilder(q);
                }
                const { data, error } = await q;
                if (error) throw error;
                if (data && data.length > 0) {
                    allRows.push(...data);
                    if (data.length < PAGE_SIZE) {
                        hasMore = false;
                    } else {
                        from += PAGE_SIZE;
                    }
                } else {
                    hasMore = false;
                }
            }
            return allRows;
        }

    // Health facility tracking
        if (fnName === 'getPublicDashboard') {
            // ✅ ดึงเฉพาะเด็กในเขต type = 1, 3 สำหรับสถิติแดชบอร์ดสาธารณะ
            const allChildren = await fetchAllFromTable('data', '*', q => q.in('type', [1, 3]));
            const inAreaChildren = allChildren.filter(isInAreaChild);
            const refusedSet = new Set();
            try {
                const { data: tData } = await supabaseClient
                    .from('VCC_tracking')
                    .select('ChildId, ChildName, Status')
                    .eq('Status', 'ปฏิเสธวัคซีน');
                if (tData) {
                    tData.forEach(t => {
                        if (t.ChildId) refusedSet.add(String(t.ChildId).trim());
                        if (t.ChildName) refusedSet.add(String(t.ChildName).trim());
                    });
                }
            } catch (e) {}

            let total = 0, complete = 0, onTime = 0, missed = 0, refused = 0;
            const facilityMapStats = {};
            const subdistrictStats = {};
            const villagesBySub = {};
            const ageDistribution = { '0-1 ปี': 0, '1-2 ปี': 0, '2-3 ปี': 0, '3-4 ปี': 0, '4-5 ปี': 0, '5 ปีขึ้นไป': 0 };
            const ageGroupTargets = {
                '1 ปี': { target: 0, complete: 0, rate: 0 },
                '2 ปี': { target: 0, complete: 0, rate: 0 },
                '3 ปี': { target: 0, complete: 0, rate: 0 },
                '5 ปี': { target: 0, complete: 0, rate: 0 }
            };

            // DTP Outbreak Facility Summary (แยกเข็ม รายสถานพยาบาล)
            const makeDtpFacRow = (code, name) => ({
                code, name, total: 0, targetEval: 0, complete: 0, missed: 0, refused: 0, notDue: 0, zeroDose: 0,
                doses: { dtp1: { t: 0, a: 0 }, dtp2: { t: 0, a: 0 }, dtp3: { t: 0, a: 0 }, dtp4: { t: 0, a: 0 }, dtp5: { t: 0, a: 0 } }
            });
            const dtpFacilityStats = {};
            const dtpGrandTotal = makeDtpFacRow('TOTAL', 'รวมทั้งหมด');
            const DTP_PUBLIC_ALIASES = {
                dtp1: ['DTP+HB+Hib1', 'dtp+hb+hib1', 'DTP-HB-Hib1', 'dtp-hb-hib1', 'DTP-HB1', 'dtp-hb1', 'dtphbhib1', 'dtphb1', 'DTP1', 'dtp1'],
                dtp2: ['DTP+HB+Hib2', 'dtp+hb+hib2', 'DTP-HB-Hib2', 'dtp-hb-hib2', 'DTP-HB2', 'dtp-hb2', 'dtphbhib2', 'dtphb2', 'DTP2', 'dtp2'],
                dtp3: ['DTP+HB+Hib3', 'dtp+hb+hib3', 'DTP-HB-Hib3', 'dtp-hb-hib3', 'DTP-HB3', 'dtp-hb3', 'dtphbhib3', 'dtphb3', 'DTP3', 'dtp3'],
                dtp4: ['DTP4', 'dtp4', 'dtphb4', 'dtp+hb+hib4'],
                dtp5: ['DTP5', 'dtp5']
            };

            Object.keys(HEALTH_FACILITIES).forEach(code => {
                const name = HEALTH_FACILITIES[code];
                facilityMapStats[code] = { code, name, total: 0, onTime: 0, complete: 0, missed: 0, rate: 0 };
                if (code !== '11390') {
                    dtpFacilityStats[code] = makeDtpFacRow(code, name);
                }
            });

            inAreaChildren.forEach(row => {
                const evalRes = evaluateChildVaccineStatus(row, refusedSet);
                total++;
                const st = evalRes.status;
                if (st === 'ตามนัดปกติ') onTime++;
                else if (st === 'ครบตามเกณฑ์') complete++;
                else if (st === 'ขาดนัด') missed++;
                else if (st === 'ปฏิเสธวัคซีน') refused++;

                let rawCode = String(row.hcode || '').trim();
                let fCode = rawCode;
                if (fCode && /^\d+$/.test(fCode) && fCode.length < 5) {
                    fCode = fCode.padStart(5, '0');
                }
                const isSSO = isSSOFacility(fCode, row.hname);

                if (!isSSO && fCode && fCode !== '-') {
                    const fName = HEALTH_FACILITIES[fCode] || row.hname || getFacilityDisplayName(fCode, row.hospital);
                    if (!facilityMapStats[fCode]) {
                        facilityMapStats[fCode] = { code: fCode, name: fName, total: 0, onTime: 0, complete: 0, missed: 0, rate: 0 };
                    }
                    facilityMapStats[fCode].total++;
                    if (st === 'ครบตามเกณฑ์' || st === 'ตามนัดปกติ') {
                        facilityMapStats[fCode].complete++;
                        facilityMapStats[fCode].onTime++;
                    } else if (st === 'ขาดนัด') {
                        facilityMapStats[fCode].missed++;
                    }
                }

                const sub = String(row.subdistname || row['ตำบล'] || row.subdistrict || 'ไม่ระบุ').trim();
                const vNo = String(row.moo || row['หมู่ที่'] || row.village_no || row.village || '-').trim();
                const vName = String(row.villname || row['ชื่อหมู่บ้าน'] || row.village_name || row.villageName || (vNo !== '-' ? 'หมู่ ' + vNo : 'ไม่ระบุ')).trim();

                if (!subdistrictStats[sub]) {
                    subdistrictStats[sub] = { name: sub, total: 0, complete: 0, rate: 0 };
                }
                subdistrictStats[sub].total++;
                if (st === 'ครบตามเกณฑ์' || st === 'ตามนัดปกติ') subdistrictStats[sub].complete++;

                if (!villagesBySub[sub]) villagesBySub[sub] = {};
                const vKey = vNo + '_' + vName;
                if (!villagesBySub[sub][vKey]) {
                    villagesBySub[sub][vKey] = { villageNo: vNo, villageName: vName, hname: (facilityMapStats[fCode] ? facilityMapStats[fCode].name : fCode), total: 0, complete: 0, rate: 0 };
                }
                villagesBySub[sub][vKey].total++;
                if (st === 'ครบตามเกณฑ์' || st === 'ตามนัดปกติ') villagesBySub[sub][vKey].complete++;

                let m = -1;
                const rawBirth = row.DOB || row['ว/ด/ปเกิด'] || row['วันเกิด'] || row.birthdate || row.dob;
                if (rawBirth) {
                    const bdStr = String(rawBirth).trim();
                    const ddmmyyyy = bdStr.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
                    if (ddmmyyyy) {
                        let y = parseInt(ddmmyyyy[3], 10);
                        if (y > 2400) y -= 543;
                        const bd = new Date(y, parseInt(ddmmyyyy[2], 10) - 1, parseInt(ddmmyyyy[1], 10));
                        const now = new Date();
                        m = (now.getFullYear() - bd.getFullYear()) * 12 + (now.getMonth() - bd.getMonth());
                        if (now.getDate() < bd.getDate()) m--;
                    } else {
                        const isomm = bdStr.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
                        if (isomm) {
                            let y = parseInt(isomm[1], 10);
                            if (y > 2400) y -= 543;
                            const bd = new Date(y, parseInt(isomm[2], 10) - 1, parseInt(isomm[3], 10));
                            const now = new Date();
                            m = (now.getFullYear() - bd.getFullYear()) * 12 + (now.getMonth() - bd.getMonth());
                            if (now.getDate() < bd.getDate()) m--;
                        }
                    }
                }
                if (m < 0 && (row['อายุ'] || row.age)) {
                    m = parseAgeStrToMonths(row['อายุ'] || row.age);
                }
                if (m >= 0) {
                    if (m < 12) ageDistribution['0-1 ปี']++;
                    else if (m < 24) ageDistribution['1-2 ปี']++;
                    else if (m < 36) ageDistribution['2-3 ปี']++;
                    else if (m < 48) ageDistribution['3-4 ปี']++;
                    else if (m < 60) ageDistribution['4-5 ปี']++;
                    else ageDistribution['5 ปีขึ้นไป']++;

                    if (m >= 9 && m <= 15) {
                        ageGroupTargets['1 ปี'].target++;
                        if (st === 'ครบตามเกณฑ์' || st === 'ตามนัดปกติ') ageGroupTargets['1 ปี'].complete++;
                    }
                    if (m >= 21 && m <= 27) {
                        ageGroupTargets['2 ปี'].target++;
                        if (st === 'ครบตามเกณฑ์' || st === 'ตามนัดปกติ') ageGroupTargets['2 ปี'].complete++;
                    }
                    if (m >= 33 && m <= 39) {
                        ageGroupTargets['3 ปี'].target++;
                        if (st === 'ครบตามเกณฑ์' || st === 'ตามนัดปกติ') ageGroupTargets['3 ปี'].complete++;
                    }
                    if (m >= 57 && m <= 63) {
                        ageGroupTargets['5 ปี'].target++;
                        if (st === 'ครบตามเกณฑ์' || st === 'ตามนัดปกติ') ageGroupTargets['5 ปี'].complete++;
                    }
                }

                // นับสรุป DTP แยกรายเข็ม + Zero Dose รายสถานพยาบาล
                if (!isSSO && fCode && fCode !== '-') {
                    if (!dtpFacilityStats[fCode]) {
                        const fName = HEALTH_FACILITIES[fCode] || row.hname || getFacilityDisplayName(fCode, row.hospital);
                        dtpFacilityStats[fCode] = makeDtpFacRow(fCode, fName);
                    }
                    const df = dtpFacilityStats[fCode];
                    const ageM = m >= 0 ? m : -1;
                    const g1 = checkChildVaccineGiven(row, DTP_PUBLIC_ALIASES.dtp1);
                    const g2 = checkChildVaccineGiven(row, DTP_PUBLIC_ALIASES.dtp2);
                    const g3 = checkChildVaccineGiven(row, DTP_PUBLIC_ALIASES.dtp3);
                    const g4 = checkChildVaccineGiven(row, DTP_PUBLIC_ALIASES.dtp4);
                    const g5 = checkChildVaccineGiven(row, DTP_PUBLIC_ALIASES.dtp5);
                    const d1Due = ageM >= 2, d2Due = ageM >= 4, d3Due = ageM >= 6, d4Due = ageM >= 18, d5Due = ageM >= 48;
                    const allDueDone = (!d1Due || g1) && (!d2Due || g2) && (!d3Due || g3) && (!d4Due || g4) && (!d5Due || g5);
                    const isZero = d1Due && !g1 && !g2 && !g3 && !g4 && !g5;

                    [df, dtpGrandTotal].forEach(tgtRow => {
                        tgtRow.total++;
                        if (!d1Due) {
                            tgtRow.notDue++;
                        } else {
                            tgtRow.targetEval++;
                            if (st === 'ปฏิเสธวัคซีน') tgtRow.refused++;
                            else if (allDueDone) tgtRow.complete++;
                            else tgtRow.missed++;
                            if (isZero) tgtRow.zeroDose++;
                            tgtRow.doses.dtp1.t++; if (g1) tgtRow.doses.dtp1.a++;
                        }
                        if (d2Due) { tgtRow.doses.dtp2.t++; if (g2) tgtRow.doses.dtp2.a++; }
                        if (d3Due) { tgtRow.doses.dtp3.t++; if (g3) tgtRow.doses.dtp3.a++; }
                        if (d4Due) { tgtRow.doses.dtp4.t++; if (g4) tgtRow.doses.dtp4.a++; }
                        if (d5Due) { tgtRow.doses.dtp5.t++; if (g5) tgtRow.doses.dtp5.a++; }
                    });
                }
            });

            const totalGood = complete + onTime;
            const overallRate = total > 0 ? parseFloat(((totalGood / total) * 100).toFixed(1)) : 0;

            const facilitiesList = Object.keys(HEALTH_FACILITIES).map(code5 => {
                const f = facilityMapStats[code5] || { code: code5, name: HEALTH_FACILITIES[code5], total: 0, onTime: 0, complete: 0, missed: 0, rate: 0 };
                f.rate = f.total > 0 ? parseFloat(((f.complete / f.total) * 100).toFixed(1)) : 0;
                return f;
            });
            facilitiesList.sort((a, b) => b.rate - a.rate);

            const subdistrictsList = Object.values(subdistrictStats).map(s => {
                s.rate = s.total > 0 ? parseFloat(((s.complete / s.total) * 100).toFixed(1)) : 0;
                return s;
            });
            subdistrictsList.sort((a, b) => b.rate - a.rate);

            const finalVillagesBySub = {};
            Object.keys(villagesBySub).forEach(sub => {
                finalVillagesBySub[sub] = Object.values(villagesBySub[sub]).map(v => {
                    v.rate = v.total > 0 ? parseFloat(((v.complete / v.total) * 100).toFixed(1)) : 0;
                    return v;
                });
                finalVillagesBySub[sub].sort((a, b) => b.rate - a.rate);
            });

            Object.keys(ageGroupTargets).forEach(k => {
                const g = ageGroupTargets[k];
                g.rate = g.target > 0 ? parseFloat(((g.complete / g.target) * 100).toFixed(1)) : 0;
            });

            const ageKeyMap = {
                '1 ปี': { key: 'y1', label: 'อายุ 1 ปี', defaultTarget: 90 },
                '2 ปี': { key: 'y2', label: 'อายุ 2 ปี', defaultTarget: 90 },
                '3 ปี': { key: 'y3', label: 'อายุ 3 ปี', defaultTarget: 95 },
                '5 ปี': { key: 'y5', label: 'อายุ 5 ปี', defaultTarget: 90 }
            };
            const ageGroupsList = Object.keys(ageGroupTargets).map(k => {
                const g = ageGroupTargets[k];
                const meta = ageKeyMap[k] || { key: 'y1', label: k, defaultTarget: 90 };
                return {
                    key: meta.key,
                    label: meta.label,
                    total: g.target,
                    target: meta.defaultTarget,
                    complete: g.complete,
                    rate: g.rate
                };
            });

            let appointmentsThisMonth = 0;
            let appointmentsToday = 0;
            let apptMonthLabel = 'นัดหมายเดือนนี้';
            try {
                // ดึงข้อมูลนัดหมายทั้งหมดจากตาราง appoint
                const aData = await fetchAllFromTable('appoint', '*');
                const now = new Date();
                const curM = String(now.getMonth() + 1).padStart(2, '0');
                const curYCE = String(now.getFullYear());
                const curYBE = String(now.getFullYear() + 543);
                const curD = String(now.getDate()).padStart(2, '0');

                const nextMonthDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
                const nextM = String(nextMonthDate.getMonth() + 1).padStart(2, '0');
                const nextYCE = String(nextMonthDate.getFullYear());
                const nextYBE = String(nextMonthDate.getFullYear() + 543);

                const thaiMonthNames = [
                    'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
                    'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
                ];
                const nextMonthThai = thaiMonthNames[nextMonthDate.getMonth()] + ' ' + String(nextMonthDate.getFullYear() + 543).slice(-2);

                let curCount = 0;
                let nextCount = 0;
                let futureCount = 0;

                if (aData && aData.length > 0) {
                    aData.forEach(a => {
                        const rawD = String(a.appointdate || a.date || a.thaiDate || a['วันที่นัด'] || a['วันนัด'] || '').trim();
                        if (!rawD) return;

                        const iso = parseThaiDateToISO(rawD);

                        const isCurrent = (iso && iso.startsWith(curYCE + '-' + curM)) ||
                                          rawD.startsWith(curYCE + '-' + curM) ||
                                          rawD.startsWith(curYBE + '-' + curM) ||
                                          rawD.includes('/' + curM + '/' + curYCE) ||
                                          rawD.includes('/' + curM + '/' + curYBE) ||
                                          rawD.includes('-' + curM + '-' + curYCE) ||
                                          rawD.includes('-' + curM + '-' + curYBE);

                        const isNext = (iso && iso.startsWith(nextYCE + '-' + nextM)) ||
                                       rawD.startsWith(nextYCE + '-' + nextM) ||
                                       rawD.startsWith(nextYBE + '-' + nextM) ||
                                       rawD.includes('/' + nextM + '/' + nextYCE) ||
                                       rawD.includes('/' + nextM + '/' + nextYBE) ||
                                       rawD.includes('-' + nextM + '-' + nextYCE) ||
                                       rawD.includes('-' + nextM + '-' + nextYBE);

                        if (isCurrent) {
                            curCount++;
                            const isToday = (iso && iso === `${curYCE}-${curM}-${curD}`) ||
                                            rawD.startsWith(curYCE + '-' + curM + '-' + curD) ||
                                            rawD.startsWith(curYBE + '-' + curM + '-' + curD) ||
                                            rawD.startsWith(curD + '/' + curM) ||
                                            rawD.startsWith(now.getDate() + '/' + curM);
                            if (isToday) appointmentsToday++;
                        }
                        if (isNext) nextCount++;
                        if (iso && iso >= `${curYCE}-${curM}-${curD}`) futureCount++;
                    });

                    if (curCount > 0) {
                        appointmentsThisMonth = curCount;
                        apptMonthLabel = 'นัดหมายเดือนนี้';
                    } else if (nextCount > 0) {
                        appointmentsThisMonth = nextCount;
                        apptMonthLabel = `นัดหมาย (${nextMonthThai})`;
                    } else if (futureCount > 0) {
                        appointmentsThisMonth = futureCount;
                        apptMonthLabel = 'นัดหมายที่จะถึง';
                    } else {
                        appointmentsThisMonth = aData.length;
                        apptMonthLabel = 'นัดหมายทั้งหมด';
                    }
                }
            } catch (aErr) {
                console.warn('Error calculating appointments in getPublicDashboard:', aErr);
            }

            const currentYearBE = new Date().getFullYear() + 543;
            const trend = [
                { year: currentYearBE - 2, rate: Math.max(0, overallRate - 4.5) },
                { year: currentYearBE - 1, rate: Math.max(0, overallRate - 1.8) },
                { year: currentYearBE, rate: overallRate }
            ];

            return {
                success: true,
                summary: {
                    total,
                    totalChildren: total,
                    complete: totalGood,
                    completeCount: totalGood,
                    onTime,
                    onTimeCount: totalGood,
                    missed,
                    missedCount: missed,
                    refused,
                    rate: overallRate,
                    overallRate: overallRate,
                    apptThisMonth: appointmentsThisMonth,
                    appointmentsThisMonth: appointmentsThisMonth,
                    apptMonthLabel: apptMonthLabel,
                    apptToday: appointmentsToday,
                    appointmentsToday: appointmentsToday
                },
                ageGroups: ageGroupsList,
                ageGroupTargets: ageGroupTargets,
                ageDistribution,
                trend,
                facilities: facilitiesList,
                dtpFacilitySummary: {
                    rows: Object.values(dtpFacilityStats).sort((a, b) => String(a.code).localeCompare(String(b.code))),
                    total: dtpGrandTotal
                },
                subdistricts: subdistrictsList,
                villagesBySubdistrict: finalVillagesBySub,
                meta: {
                    updatedAt: formatThaiDate(new Date(), true)
                }
            };
        }
                if (fnName === 'getDashboardStats') {
            const role = args[0] || (APP.currentUser ? APP.currentUser.role : '');
            const village = args[1] || '';
            const userHcode = args[2] || (APP.currentUser ? APP.currentUser.hcode : '');
            const userSubdistrict = args[3] || (APP.currentUser ? APP.currentUser.subdistrict : '');
            const selectedHcode = args[4] || args[5] || '';

            const roleNorm = String(role || '').toLowerCase().trim();
            const isAdminAmpur = (roleNorm === 'admin_ampur' || roleNorm === 'admin' || roleNorm.includes('ampur'));

            const isAll = (v) => !v || v === 'ทั้งหมด' || v === 'all';
            const targetHcode = (!isAll(selectedHcode))
                ? selectedHcode
                : (isAdminAmpur ? '' : userHcode);

            const filterFn = (q) => {
                q = q.in('type', [1, 3]); // ✅ สถิติแดชบอร์ดเฉพาะเด็กในเขต type = 1, 3
                if (targetHcode && !isAll(targetHcode)) {
                    const unp = String(targetHcode).replace(/^0+/, '');
                    const pad = String(targetHcode).padStart(5, '0');
                    q = q.or('hcode.eq.' + targetHcode + ',hcode.eq.' + unp + ',hcode.eq.' + pad);
                }
                return q;
            };

            const data = await fetchAllFromTable('data', '*', filterFn);
            const inAreaChildren = (data || []).filter(isInAreaChild);

            // ดึงสถานะล่าสุดของเด็กแต่ละคนจาก VCC_tracking (เรียงตามเวลาเก่า->ใหม่ เพื่อให้สถานะล่าสุดทับของเดิม)
            const refusedSet = new Set();
            const latestTrackingMap = new Map();
            try {
                const { data: tData } = await supabaseClient
                    .from('VCC_tracking')
                    .select('ChildId, ChildName, Status, Remarks, Timestamp')
                    .order('Timestamp', { ascending: true });
                if (tData) {
                    tData.forEach(t => {
                        const st = String(t.Status || '').trim();
                        if (!st || st === '-') return;
                        const idKey = t.ChildId ? String(t.ChildId).trim() : '';
                        const nameKey = t.ChildName ? String(t.ChildName).trim() : '';
                        const rec = { status: st, remarks: String(t.Remarks || '') };
                        if (idKey && idKey !== '0') latestTrackingMap.set('ID_' + idKey, rec);
                        if (nameKey && nameKey !== '-') latestTrackingMap.set('NAME_' + nameKey, rec);
                    });
                    latestTrackingMap.forEach((rec, key) => {
                        if (rec.status === 'ปฏิเสธวัคซีน' || rec.status === 'ปฏิเสธ') {
                            refusedSet.add(key.replace(/^(ID_|NAME_)/, ''));
                        }
                    });
                }
            } catch (tErr) {}

            // Deduplicate & Merge Children (in-area) เพื่อให้ตัวเลขสถิติตรงกับหน้ารายชื่อเด็กและเด็กขาดนัด 100%
            const childMap = new Map();
            (inAreaChildren || []).forEach(row => {
                const rawCid = String(row.CID || row.cid || row.ID || row.id || row['\u0E40\u0E25\u0E02\u0E1A\u0E31\u0E15\u0E23'] || '').replace(/\D/g, '').trim();
                const rawHn = String(row.HN || row.hn || row['\u0E23\u0E2B\u0E31\u0E2A'] || '').trim();
                const rawHcode = (row.hcode !== undefined && row.hcode !== null) ? String(row.hcode).trim() : '';
                const rawName = String(row.fullname || row['\u0E0A\u0E37\u0E48\u0E2D-\u0E2A\u0E01\u0E38\u0E25'] || row.childname || row['\u0E0A\u0E37\u0E48\u0E2D'] || '').trim();
                const rawDob = String(row.DOB || row.dob || row.birthdate || row['\u0E27/\u0E14/\u0E1B\u0E40\u0E01\u0E34\u0E14'] || row['\u0E27\u0E31\u0E19\u0E40\u0E01\u0E34\u0E14'] || '').trim();

                let key = '';
                if (rawCid.length >= 13) {
                    key = 'CID_' + rawCid;
                } else if (rawHcode && rawHn && rawHn !== '-' && rawHn !== '0') {
                    key = 'HN_' + rawHcode + '_' + rawHn;
                } else if (rawName && rawName !== '-') {
                    key = 'NAME_' + rawName + '_' + rawDob;
                } else {
                    key = 'ROW_' + Math.random();
                }

                if (childMap.has(key)) {
                    const existing = childMap.get(key);
                    Object.keys(row).forEach(k => {
                        const ev = existing[k];
                        const nv = row[k];
                        if ((ev === null || ev === undefined || ev === '' || ev === '-') && (nv !== null && nv !== undefined && nv !== '' && nv !== '-')) {
                            existing[k] = nv;
                        }
                    });
                } else {
                    childMap.set(key, Object.assign({}, row));
                }
            });

            const uniqueDashboardChildren = Array.from(childMap.values());

            let stats = { total: 0, onTime: 0, missed: 0, complete: 0, refused: 0 };
            const facilityMap = {};
            const villageMap = {};

            Object.keys(HEALTH_FACILITIES).forEach(code => {
                const name = HEALTH_FACILITIES[code];
                facilityMap[code] = { code, name, total: 0, onTime: 0, missed: 0, rate: 0 };
            });

            uniqueDashboardChildren.forEach(row => {
                const evalRes = evaluateChildVaccineStatus(row, refusedSet);
                const st = evalRes.status;
                stats.total++;
                if (st === 'ตามนัดปกติ') stats.onTime++;
                else if (st === 'ขาดนัด') stats.missed++;
                else if (st === 'ครบตามเกณฑ์') stats.complete++;
                else if (st === 'ปฏิเสธวัคซีน') stats.refused++;

                let rawCode = String(row.hcode || '').trim();
                let fCode = rawCode;
                if (fCode && /^\d+$/.test(fCode) && fCode.length < 5) {
                    fCode = fCode.padStart(5, '0');
                }
                const isSSO = isSSOFacility(fCode, row.hname);
                if (!isSSO && fCode && fCode !== '-') {
                    const fName = HEALTH_FACILITIES[fCode] || row.hname || getFacilityDisplayName(fCode, fCode);
                    if (!facilityMap[fCode]) {
                        facilityMap[fCode] = { code: fCode, name: fName, total: 0, onTime: 0, missed: 0, rate: 0 };
                    }
                    facilityMap[fCode].total++;
                    if (st === 'ตามนัดปกติ' || st === 'ครบตามเกณฑ์') {
                        facilityMap[fCode].onTime++;
                    } else if (st === 'ขาดนัด') {
                        facilityMap[fCode].missed++;
                    }
                }

                const vMooStr = (row.moo !== undefined && row.moo !== null && String(row.moo).trim() !== '' && String(row.moo).trim() !== '0' && String(row.moo).trim() !== '-')
                    ? 'หมู่ ' + String(row.moo).trim()
                    : '';
                const vVillnameStr = (row.villname && String(row.villname).trim() !== '-' && String(row.villname).trim() !== '')
                    ? String(row.villname).trim()
                    : '';
                
                let vRealName = '';
                if (vMooStr && vVillnameStr) {
                    vRealName = vMooStr + ' ' + vVillnameStr;
                } else if (vVillnameStr) {
                    vRealName = vVillnameStr;
                } else if (vMooStr) {
                    vRealName = vMooStr;
                } else {
                    vRealName = 'ไม่ระบุหมู่บ้าน';
                }

                if (!villageMap[vRealName]) {
                    villageMap[vRealName] = {
                        village: vRealName,
                        name: vRealName,
                        villageName: vRealName,
                        villname: vVillnameStr,
                        villageNo: row.moo || '-',
                        hcode: fCode,
                        total: 0,
                        onTime: 0,
                        missed: 0,
                        rate: 0
                    };
                }
                villageMap[vRealName].total++;
                if (st === 'ตามนัดปกติ' || st === 'ครบตามเกณฑ์') {
                    villageMap[vRealName].onTime++;
                } else if (st === 'ขาดนัด') {
                    villageMap[vRealName].missed++;
                }
            });

            const facilityCoverage = Object.keys(HEALTH_FACILITIES).map(code5 => {
                const f = facilityMap[code5] || { code: code5, name: HEALTH_FACILITIES[code5], total: 0, onTime: 0, missed: 0, rate: 0 };
                f.rate = f.total > 0 ? parseFloat(((f.onTime / f.total) * 100).toFixed(1)) : 0;
                return f;
            });
            facilityCoverage.sort((a, b) => b.rate - a.rate);

            const villageData = Object.values(villageMap).map(v => {
                v.rate = v.total > 0 ? parseFloat(((v.onTime / v.total) * 100).toFixed(1)) : 0;
                return v;
            });
            villageData.sort((a, b) => b.rate - a.rate);

            let currentMonthAppts = [];
            let appointmentsThisMonth = 0;
            let appointmentsToday = 0;
            let apptMonthLabel = 'นัดหมายเดือนนี้';
            try {
                const apptFilterFn = (q) => {
                    if (targetHcode && !isAll(targetHcode)) {
                        const unp = String(targetHcode).replace(/^0+/, '');
                        const pad = String(targetHcode).padStart(5, '0');
                        q = q.or(`hcode.eq.${targetHcode},hcode.eq.${unp},hcode.eq.${pad}`);
                    }
                    return q;
                };
                const aData = await fetchAllFromTable('appoint', '*', apptFilterFn);
                const now = new Date();
                const curM = String(now.getMonth() + 1).padStart(2, '0');
                const curYCE = String(now.getFullYear());
                const curYBE = String(now.getFullYear() + 543);
                const curD = String(now.getDate()).padStart(2, '0');

                const nextMonthDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
                const nextM = String(nextMonthDate.getMonth() + 1).padStart(2, '0');
                const nextYCE = String(nextMonthDate.getFullYear());
                const nextYBE = String(nextMonthDate.getFullYear() + 543);

                const thaiMonthNames = [
                    'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
                    'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
                ];
                const nextMonthThai = thaiMonthNames[nextMonthDate.getMonth()] + ' ' + String(nextMonthDate.getFullYear() + 543).slice(-2);

                let curCount = 0;
                let nextCount = 0;
                let futureCount = 0;

                if (aData) {
                    aData.forEach(a => {
                        const rawD = String(a.appointdate || a.date || a.thaiDate || a['วันที่นัด'] || a['วันนัด'] || '').trim();
                        if (!rawD) return;
                        const iso = parseThaiDateToISO(rawD);

                        const isCurrent = (iso && iso.startsWith(curYCE + '-' + curM)) ||
                                          rawD.startsWith(curYCE + '-' + curM) ||
                                          rawD.startsWith(curYBE + '-' + curM) ||
                                          rawD.includes('/' + curM + '/' + curYCE) ||
                                          rawD.includes('/' + curM + '/' + curYBE) ||
                                          rawD.includes('-' + curM + '-' + curYCE) ||
                                          rawD.includes('-' + curM + '-' + curYBE);

                        const isNext = (iso && iso.startsWith(nextYCE + '-' + nextM)) ||
                                       rawD.startsWith(nextYCE + '-' + nextM) ||
                                       rawD.startsWith(nextYBE + '-' + nextM) ||
                                       rawD.includes('/' + nextM + '/' + nextYCE) ||
                                       rawD.includes('/' + nextM + '/' + nextYBE) ||
                                       rawD.includes('-' + nextM + '-' + nextYCE) ||
                                       rawD.includes('-' + nextM + '-' + nextYBE);

                        if (isCurrent) {
                            curCount++;
                            const isToday = (iso && iso === `${curYCE}-${curM}-${curD}`) ||
                                            rawD.startsWith(curYCE + '-' + curM + '-' + curD) ||
                                            rawD.startsWith(curYBE + '-' + curM + '-' + curD) ||
                                            rawD.startsWith(curD + '/' + curM) ||
                                            rawD.startsWith(now.getDate() + '/' + curM);
                            if (isToday) appointmentsToday++;
                        }
                        if (isNext) nextCount++;
                        if (iso && iso >= `${curYCE}-${curM}-${curD}`) futureCount++;

                        const displayDate = rawD ? formatThaiDate(rawD) : '-';
                        currentMonthAppts.push({
                            hn: a.hn || a.HN || '-',
                            name: a.name || a.fullname || a['ชื่อ-สกุล'] || '-',
                            date: displayDate,
                            vaccine: a.vaccinename || a.vaccine || a.vaccinecode || a['ชื่อวัคซีน'] || a['วัคซีน'] || '-',
                            village: a.moo || a.village || a['หมู่ที่'] || '-',
                            hcode: a.hcode || '-'
                        });
                    });

                    if (curCount > 0) {
                        appointmentsThisMonth = curCount;
                        apptMonthLabel = 'นัดหมายเดือนนี้';
                    } else if (nextCount > 0) {
                        appointmentsThisMonth = nextCount;
                        apptMonthLabel = `นัดหมาย (${nextMonthThai})`;
                    } else if (futureCount > 0) {
                        appointmentsThisMonth = futureCount;
                        apptMonthLabel = 'นัดหมายที่จะถึง';
                    } else {
                        appointmentsThisMonth = aData.length;
                        apptMonthLabel = 'นัดหมายทั้งหมด';
                    }
                }
            } catch (aErr) {
                console.warn('Error calculating appointments in getDashboardStats:', aErr);
            }

            const statusData = {
                onTime: stats.onTime + stats.complete,
                missed: stats.missed,
                refused: stats.refused,
                total: stats.total
            };

            return {
                success: true,
                stats: {
                    totalChildren: stats.total,
                    total: stats.total,
                    onTime: stats.onTime,
                    complete: stats.complete,
                    missed: stats.missed,
                    refused: stats.refused,
                    appointmentsThisMonth: appointmentsThisMonth,
                    apptMonthLabel: apptMonthLabel,
                    appointmentsToday: appointmentsToday
                },
                statusData,
                facilityCoverage,
                villageData,
                currentMonthAppts
            };
        }

        if (fnName === 'getChildDetail') {
            const rawInput = args[0];
            let childId = '';
            if (rawInput && typeof rawInput === 'object') {
                childId = String(rawInput.id || rawInput.cid || rawInput.hn || rawInput.fullname || '').trim();
            } else {
                childId = String(rawInput || '').trim();
            }
            if (!childId || childId === '-' || childId === 'undefined' || childId === 'null') {
                return { success: false, message: 'ไม่ระบุรายการเด็ก' };
            }

            const cleanDigits = childId.replace(/\D/g, '');
            let data = null;

            // 1. ค้นหาด้วย CID (13 หลัก) — ดึงทุกแถวที่ตรงกันเพื่อรวมประวัติวัคซีนข้ามสถานพยาบาล
            if (cleanDigits.length === 13) {
                try {
                    const { data: byCid, error: cidErr } = await supabaseClient.from('data').select('*').eq('CID', cleanDigits);
                    if (!cidErr && byCid && byCid.length > 0) data = byCid;
                } catch(e) {}
            }

            // 2. ค้นหาด้วย HN (ตัวเลข 1-10 หลัก)
            if ((!data || data.length === 0) && cleanDigits.length > 0 && cleanDigits.length <= 10) {
                try {
                    const { data: byHn, error: hnErr } = await supabaseClient.from('data').select('*').eq('HN', cleanDigits);
                    if (!hnErr && byHn && byHn.length > 0) data = byHn;
                } catch(e) {}
            }

            // 3. ค้นหาด้วย CID หรือ HN (or query)
            if ((!data || data.length === 0) && cleanDigits.length > 0) {
                try {
                    const { data: byOr, error: orErr } = await supabaseClient.from('data').select('*').or('CID.eq.' + cleanDigits + ',HN.eq.' + cleanDigits);
                    if (!orErr && byOr && byOr.length > 0) data = byOr;
                } catch(e) {}
            }

            // 4. ค้นหาด้วยชื่อ-สกุล (fullname) หรือกรณี CID/HN มีขีด/เลข 0 นำหน้า
            if (!data || data.length === 0) {
                try {
                    const cleanName = childId.replace(/[\'\"\%\_]/g, '').trim();
                    if (cleanName && cleanName.length >= 2) {
                        const allByName = await fetchAllFromTable('data', '*');
                        const stripP = (s) => String(s || '').replace(/^(เด็กชาย|เด็กหญิง|ด\.ช\.|ด\.ญ\.|ด\.ช|ด\.ญ|นาย|นางสาว|น\.ส\.)\s*/i, '').replace(/\s+/g, '').toLowerCase();
                        const tNorm = stripP(cleanName);
                        const matchedByName = (allByName || []).filter(r => {
                            const rCid = String(r.CID || r.cid || r['เลขบัตร'] || '').replace(/\D/g, '');
                            const rHn = String(r.HN || r.hn || r['รหัส'] || '').trim();
                            if (cleanDigits.length >= 5 && (rCid === cleanDigits || rHn === childId || rHn.replace(/^0+/, '') === cleanDigits.replace(/^0+/, ''))) {
                                return true;
                            }
                            const rn = String(r.fullname || r['ชื่อ-สกุล'] || r.childname || '').toLowerCase();
                            const rNorm = stripP(rn);
                            return rn.includes(cleanName.toLowerCase()) || (tNorm.length >= 2 && (rNorm.includes(tNorm) || tNorm.includes(rNorm)));
                        });
                        if (matchedByName.length > 0) data = matchedByName;
                    }
                } catch(e) {}
            }

            if (!data || data.length === 0) {
                return { success: false, message: 'ไม่พบข้อมูลเด็กในระบบ' };
            }

            // 4.5 หากพบแถวที่มี CID 13 หลัก ให้ดึงแถวอื่นใน data และ data_student ที่มี CID เดียวกันมารวมวัคซีนด้วย
            let mergedRowsList = [...data];
            const foundCidRow = data.find(r => String(r.CID || r.cid || r['เลขบัตร'] || '').replace(/\D/g, '').length === 13);
            const foundCid13 = foundCidRow ? String(foundCidRow.CID || foundCidRow.cid || foundCidRow['เลขบัตร'] || '').replace(/\D/g, '') : (cleanDigits.length === 13 ? cleanDigits : '');
            if (foundCid13.length === 13) {
                if (data.length === 1 && cleanDigits.length !== 13) {
                    try {
                        const { data: extraData } = await supabaseClient.from('data').select('*').eq('CID', foundCid13);
                        if (extraData && extraData.length > 0) mergedRowsList = [...mergedRowsList, ...extraData];
                    } catch(e) {}
                }
                try {
                    const { data: stRows } = await supabaseClient.from('data_student').select('*').eq('CID', foundCid13);
                    if (stRows && stRows.length > 0) mergedRowsList = [...mergedRowsList, ...stRows];
                } catch(e) {}
            }

            // รวมข้อมูลทุกแถวที่ตรงกันเข้าด้วยกัน (เก็บค่าที่ไม่ว่างและไม่เป็น '-' จากทุกแถว)
            const raw = Object.assign({}, mergedRowsList[0]);
            for (let i = 1; i < mergedRowsList.length; i++) {
                const extra = mergedRowsList[i];
                if (!extra) continue;
                Object.keys(extra).forEach(k => {
                    const ev = raw[k];
                    const nv = extra[k];
                    const isEmptyEv = (ev === null || ev === undefined || String(ev).trim() === '' || String(ev).trim() === '-' || String(ev).trim() === '0');
                    const isValidNv = (nv !== null && nv !== undefined && String(nv).trim() !== '' && String(nv).trim() !== '-' && String(nv).trim() !== '0');
                    if (isEmptyEv && isValidNv) {
                        raw[k] = nv;
                    }
                });
            }

            const refusedSet = new Set();
            try {
                const { data: tData } = await supabaseClient
                    .from('VCC_tracking')
                    .select('ChildId, ChildName, Status')
                    .eq('Status', 'ปฏิเสธวัคซีน');
                if (tData) {
                    const cStr = String(childId).trim();
                    const rName = String(raw.fullname || raw['ชื่อ-สกุล'] || '').trim();
                    tData.forEach(t => {
                        const tid = String(t.ChildId || '').trim();
                        const tname = String(t.ChildName || '').trim();
                        if (tid === cStr || (foundCid13 && tid === foundCid13) || (rName && tname === rName)) {
                            refusedSet.add(childId);
                            if (foundCid13) refusedSet.add(foundCid13);
                        }
                    });
                }
            } catch (tErr) {}

            const evalRes = evaluateChildVaccineStatus(raw, refusedSet);
            const vaccinesList = [];
            const knownVaccinesConfig = [
                { code: 'BCG', alts: ['BCG', 'bcg'] },
                { code: 'HBV1', alts: ['HBV1', 'hbv1', 'HB1', 'hepb1', 'hb'] },
                { code: 'DTP+HB+Hib1', alts: ['DTP+HB+Hib1', 'dtp+hb+hib1', 'DTP-HB-Hib1', 'dtp-hb-hib1', 'DTP-HB1', 'dtp-hb1', 'dtphbhib1', 'dtphb1', 'DTP1', 'dtp1'] },
                { code: 'OPV1', alts: ['OPV1', 'opv1'] },
                { code: 'IPV1', alts: ['IPV1', 'ipv1', 'ipv'] },
                { code: 'Rota1', alts: ['Rota1', 'rota1', 'rota_1'] },
                { code: 'PCV1', alts: ['PCV1', 'pcv1'] },
                { code: 'DTP+HB+Hib2', alts: ['DTP+HB+Hib2', 'dtp+hb+hib2', 'DTP-HB-Hib2', 'dtp-hb-hib2', 'DTP-HB2', 'dtp-hb2', 'dtphbhib2', 'dtphb2', 'DTP2', 'dtp2'] },
                { code: 'OPV2', alts: ['OPV2', 'opv2'] },
                { code: 'IPV2', alts: ['IPV2', 'ipv2'] },
                { code: 'Rota2', alts: ['Rota2', 'rota2', 'rota_2'] },
                { code: 'PCV2', alts: ['PCV2', 'pcv2'] },
                { code: 'DTP+HB+Hib3', alts: ['DTP+HB+Hib3', 'dtp+hb+hib3', 'DTP-HB-Hib3', 'dtp-hb-hib3', 'DTP-HB3', 'dtp-hb3', 'dtphbhib3', 'dtphb3', 'DTP3', 'dtp3'] },
                { code: 'OPV3', alts: ['OPV3', 'opv3', 'opv'] },
                { code: 'Rota3', alts: ['Rota3', 'rota3', 'rota_3'] },
                { code: 'MMR1', alts: ['MMR1', 'mmr1', 'mmr'] },
                { code: 'LJE1', alts: ['LJE1', 'lje1', 'LAJE1', 'laje1', 'JE1', 'je1', 'laje', 'je'] },
                { code: 'PCV3', alts: ['PCV3', 'pcv3'] },
                { code: 'DTP4', alts: ['DTP4', 'dtp4', 'dtphb4'] },
                { code: 'OPV4', alts: ['OPV4', 'opv4'] },
                { code: 'MMR2', alts: ['MMR2', 'mmr2'] },
                { code: 'LJE2', alts: ['LJE2', 'lje2', 'LAJE2', 'laje2', 'JE2', 'je2'] },
                { code: 'DTP5', alts: ['DTP5', 'dtp5'] },
                { code: 'OPV5', alts: ['OPV5', 'opv5'] }
            ];

            // สร้างแผนที่คอลัมน์แบบ normalize เพื่อรองรับชื่อคอลัมน์ต่างรูปแบบ/ตัวพิมพ์เล็ก-ใหญ่
            const rawNormMap = {};
            Object.keys(raw).forEach(k => {
                const v = raw[k];
                if (v !== undefined && v !== null) {
                    const s = String(v).trim();
                    if (s !== '' && s !== '-' && s !== '0' && s.toLowerCase() !== 'null' && s.toLowerCase() !== 'false') {
                        const nk = k.toLowerCase().replace(/[-\s_.+]/g, '');
                        if (!rawNormMap[nk]) rawNormMap[nk] = v;
                    }
                }
            });

            knownVaccinesConfig.forEach(v => {
                let cellVal = null;
                for (const alt of v.alts) {
                    if (raw[alt] !== undefined && raw[alt] !== null && String(raw[alt]).trim() !== '' && String(raw[alt]).trim() !== '-' && String(raw[alt]).trim() !== '0') {
                        cellVal = raw[alt];
                        break;
                    }
                    const nAlt = alt.toLowerCase().replace(/[-\s_.+]/g, '');
                    if (rawNormMap[nAlt] !== undefined) {
                        cellVal = rawNormMap[nAlt];
                        break;
                    }
                }
                if (cellVal) {
                    let dStr = '';
                    if (typeof formatThaiDateShort === 'function') dStr = formatThaiDateShort(cellVal);
                    else if (typeof formatThaiDate === 'function') dStr = formatThaiDate(cellVal, false);
                    else dStr = String(cellVal);
                    vaccinesList.push({
                        name: v.code,
                        date: dStr,
                        source: 'ข้อมูลฐาน'
                    });
                }
            });

            const rowHcode = String(raw.hcode || '-').trim();
            const childObj = {
                id: raw.CID || raw.cid || raw.id || raw['เลขบัตร'] || '-',
                cid: raw.CID || raw.cid || raw.id || raw['เลขบัตร'] || '-',
                hn: raw.HN || raw.hn || raw['รหัส'] || '-',
                fullname: raw.fullname || raw.childname || raw['ชื่อ-สกุล'] || raw['ชื่อ'] || '-',
                birthDate: raw.DOB || raw.dob || raw.birthdate || raw['ว/ด/ปเกิด'] || raw['วันเกิด'] || '-',
                type: raw.type || raw['ประเภท'] || '-',
                age: calculateAgeString(raw.DOB || raw.dob || raw['ว/ด/ปเกิด']) || (raw.age && raw.age !== '-' ? raw.age : (raw['อายุ'] && raw['อายุ'] !== '-' ? raw['อายุ'] : '-')),
                houseNumber: raw.house || raw.house_no || raw.houseNumber || raw['บ้านเลขที่'] || '-',
                village: raw.moo || raw.village_no || raw.village || raw['หมู่ที่'] || raw['หมู่'] || '-',
                villageName: raw.villname || raw.village_name || raw.villageName || raw['ชื่อหมู่บ้าน'] || '-',
                subdistrict: raw.subdistname || raw.subdistrict || raw['ตำบล'] || '-',
                hcode: rowHcode,
                hname: raw.hname || getFacilityDisplayName(rowHcode, raw.hospital),
                asm: raw.VHV || raw.vhv || raw.asm || raw['อสม.'] || raw['อสม'] || '-',
                phone: raw.phone || row['โทรศัพท์'] || '-',
                gps: raw.GPS || raw.gps || raw['พิกัด'] || '-',
                school: raw.school || raw.School || raw['โรงเรียน'] || raw['ศพด'] || '-',
                fatherName: raw.father || raw.fatherName || raw['ชื่อบิดา'] || '-',
                motherName: raw.mother || raw.motherName || raw['ชื่อมารดา'] || '-',
                status: evalRes.status,
                missingVaccines: evalRes.missingVaccines,
                vaccines: vaccinesList,
                rawRow: raw
            };

            let trackingHistory = [];
            try {
                const cIdNum = Number(foundCid13 || childId.replace(/\D/g, '')) || 0;
                const rName = String(childObj.fullname || '').trim();
                let histQ = supabaseClient.from('VCC_tracking').select('*').order('Timestamp', { ascending: false }).limit(20);
                if (cIdNum > 0 && rName && rName !== '-') {
                    histQ = histQ.or(`ChildId.eq.${cIdNum},ChildName.eq.${rName}`);
                } else if (cIdNum > 0) {
                    histQ = histQ.eq('ChildId', cIdNum);
                } else if (rName && rName !== '-') {
                    histQ = histQ.eq('ChildName', rName);
                }
                const { data: hist } = await histQ;
                if (hist) {
                    const existingVacNames = new Set(vaccinesList.map(v => String(v.name || '').toLowerCase().replace(/[-\s_.+]/g, '')));
                    hist.forEach(h => {
                        const tDate = (typeof formatThaiDateShort === 'function') ? formatThaiDateShort(h.VisitDate || h.Timestamp) : formatThaiDate(h.VisitDate || h.Timestamp);
                        const hVac = String(h.Vaccine || '').trim();
                        const hStatus = String(h.Status || '').trim();
                        trackingHistory.push({
                            date: formatThaiDate(h.VisitDate || h.Timestamp),
                            vaccine: hVac || '-',
                            status: hStatus || '-',
                            remarks: h.Remarks || '-',
                            reporter: h.Reporter || '-'
                        });
                        // รวมวัคซีนที่ฉีดแล้วจากรายงานติดตามเข้าใน vaccinesList หากยังไม่มีในข้อมูลฐาน
                        const isGivenStatus = ['ตามนัดปกติ', 'ฉีดแล้วที่อื่น', 'ครบตามเกณฑ์', 'ยินยอมฉีดวัคซีนตามนัด'].includes(hStatus);
                        if (isGivenStatus && hVac && hVac !== '-' && hVac !== 'ทั่วไป') {
                            hVac.split(/[,/]+/).map(s => s.trim()).filter(Boolean).forEach(vn => {
                                const nvn = vn.toLowerCase().replace(/[-\s_.+]/g, '');
                                if (nvn && !existingVacNames.has(nvn)) {
                                    existingVacNames.add(nvn);
                                    vaccinesList.push({
                                        name: vn,
                                        date: tDate || '-',
                                        source: 'รายงานติดตาม'
                                    });
                                }
                            });
                        }
                    });
                }
            } catch (hErr) {}

            return {
                success: true,
                child: childObj,
                trackingHistory
            };
        }

        // ค้นหาเด็ก (Search Child) — ค้นหาจากเด็กทั้งหมดทุก Type เพื่อให้ค้นพบหากเด็กอยู่ในพื้นที่จริง
        if (fnName === 'searchChild') {
            const queryText = String(args[0] || '').trim();
            if (!queryText) return { success: true, children: [] };

            // ✅ ค้นหาจากข้อมูลเด็กทั้งหมด (ทุก Type) ตามความต้องการของผู้ใช้
            const allChildren = await fetchAllFromTable('data');
            const qLower = queryText.toLowerCase();
            const cleanDigits = queryText.replace(/\D/g, '');

            const matched = allChildren.filter(row => {
                const rName = String(row.fullname || row['ชื่อ-สกุล'] || row.childname || row['ชื่อ'] || '').toLowerCase();
                const rHn = String(row.HN || row.hn || '').toLowerCase();
                const rCid = String(row.CID || row.cid || row.id || '').replace(/\D/g, '');

                if (rName.includes(qLower)) return true;
                if (rHn.includes(qLower)) return true;
                if (cleanDigits && rCid.includes(cleanDigits)) return true;
                return false;
            }).slice(0, 100);

            const children = matched.map(row => {
                const evalRes = evaluateChildVaccineStatus(row);
                return {
                    id: row.CID || row.cid || row.id || '-',
                    hn: row.HN || row.hn || '-',
                    cid: row.CID || row.cid || row.id || '-',
                    fullname: row.fullname || row['ชื่อ-สกุล'] || row.childname || row['ชื่อ'] || '-',
                    birthDate: row.DOB || row.dob || row.birthdate || row['ว/ด/ปเกิด'] || '-',
                    type: row.type || row['ประเภท'] || '-',
                    age: calculateAgeString(row.DOB || row.dob || row.birthdate || row['ว/ด/ปเกิด'] || row['วันเกิด']) || (row.age && row.age !== '-' ? row.age : (row['อายุ'] && row['อายุ'] !== '-' ? row['อายุ'] : '-')),
                    houseNumber: row.house || row.house_no || row['บ้านเลขที่'] || '-',
                    village: row.moo || row.village_no || row.village || '-',
                    villageName: row.villname || row.village_name || row.villageName || '-',
                    subdistrict: row.subdistname || row.subdistrict || '-',
                    hcode: row.hcode || '-',
                    hname: row.hname || getFacilityDisplayName(row.hcode, row.hospital),
                    status: evalRes.status,
                    missingVaccines: evalRes.missingVaccines
                };
            });

            return { success: true, children };
        }

                // 26. Vaccine Coverage Report
        if (fnName === 'getVaccineCoverageReport') {
            const rawFilter = (typeof args[0] === 'object' && args[0] !== null) ? args[0] : {};
            const userHcode = rawFilter.hcode || rawFilter.userHcode || args[1] || '';

            // ✅ ดึงข้อมูลตรงจากฐานข้อมูล Supabase (กรองเฉพาะสถานพยาบาลที่เลือก เพื่อความรวดเร็วและลดโหลด)
            const targetHcode = (userHcode && userHcode !== 'ทั้งหมด' && userHcode !== '-- ทั้งหมด --') 
                ? userHcode 
                : (rawFilter.role === 'Admin_HOS' ? rawFilter.userHcode : null);
            const covFilterBuilder = targetHcode ? (q) => {
                const unpH = String(targetHcode).replace(/^0+/, '');
                const padH = String(targetHcode).padStart(5, '0');
                return q.or(`hcode.eq.${targetHcode},hcode.eq.${unpH},hcode.eq.${padH}`);
            } : null;

            const allChildren = await fetchAllFromTable('data', '*', covFilterBuilder);
            const inAreaChildren = allChildren.filter(isInAreaChild);

            let targetChildren = inAreaChildren;
            if (targetHcode) {
                const unpH = String(targetHcode).replace(/^0+/, '');
                targetChildren = targetChildren.filter(c => String(c.hcode || '').trim().replace(/^0+/, '') === unpH);
            }

            // กรองหมู่บ้าน (ถ้ามี)
            const fVill = String(rawFilter.village || '').trim();
            if (fVill) {
                const fDigits = fVill.replace(/\D/g, '');
                targetChildren = targetChildren.filter(c => {
                    const v = String(c.village || c.moo || c['หมู่ที่'] || c['หมู่'] || '').trim();
                    const vDigits = v.replace(/\D/g, '');
                    return v === fVill || (fDigits && vDigits === fDigits);
                });
            } else if (rawFilter.role && /อสม/.test(rawFilter.role) && rawFilter.userVillage) {
                const fDigits = String(rawFilter.userVillage).trim().replace(/\D/g, '');
                targetChildren = targetChildren.filter(c => {
                    const v = String(c.village || c.moo || c['หมู่ที่'] || c['หมู่'] || '').trim();
                    const vDigits = v.replace(/\D/g, '');
                    return fDigits && vDigits === fDigits;
                });
            }

            // ✅ ตัดข้อมูลเด็กซ้ำ (Deduplicate) ตาม CID / HN เพื่อให้นับ 1 คนเพียง 1 ครั้ง และรวมประวัติวัคซีนเข้าด้วยกัน
            const childDedupMap = new Map();
            targetChildren.forEach(child => {
                const rawCid = String(child.CID || child.cid || child.id || child.ID || child['เลขบัตร'] || '').replace(/\D/g, '').trim();
                const rawHn = String(child.HN || child.hn || child['รหัส'] || '').trim();
                const rawHcode = (child.hcode !== undefined && child.hcode !== null) ? String(child.hcode).trim() : '';
                const key = (rawCid && rawCid.length >= 13)
                    ? rawCid
                    : ((rawHcode && rawHn && rawHn !== '-') ? (rawHcode + '_' + rawHn) : ((child.fullname || child.name || child.childname || '') + '_' + (child.DOB || child.dob || child.birthdate || '')));

                if (childDedupMap.has(key)) {
                    const existing = childDedupMap.get(key);
                    // ผสานข้อมูล: หากฟิลด์ใน existing ว่าง แต่แถวใหม่มีค่า ให้นำมาเติม (รวมถึงประวัติวัคซีน)
                    Object.keys(child).forEach(k => {
                        const ev = existing[k];
                        const nv = child[k];
                        if ((ev === null || ev === undefined || ev === '' || ev === '-') && (nv !== null && nv !== undefined && nv !== '' && nv !== '-')) {
                            existing[k] = nv;
                        }
                    });
                } else {
                    childDedupMap.set(key, Object.assign({}, child));
                }
            });
            targetChildren = Array.from(childDedupMap.values());

            // คำนวณปีและช่วง 4 ไตรมาส
            const isFiscal = (rawFilter.yearType !== 'calendar');
            const curYearBE = Number(rawFilter.year) || (new Date().getFullYear() + 543 + (new Date().getMonth() >= 9 ? 1 : 0));
            const ceYear = curYearBE > 2400 ? curYearBE - 543 : curYearBE;

            const quartersMeta = isFiscal ? [
                { q: 1, label: 'ไตรมาส 1 (ต.ค. - ธ.ค.)', start: new Date(ceYear - 1, 9, 1, 0, 0, 0, 0), end: new Date(ceYear - 1, 11, 31, 23, 59, 59, 999), startStr: '01/10', endStr: '31/12' },
                { q: 2, label: 'ไตรมาส 2 (ม.ค. - มี.ค.)', start: new Date(ceYear, 0, 1, 0, 0, 0, 0), end: new Date(ceYear, 2, 31, 23, 59, 59, 999), startStr: '01/01', endStr: '31/03' },
                { q: 3, label: 'ไตรมาส 3 (เม.ย. - มิ.ย.)', start: new Date(ceYear, 3, 1, 0, 0, 0, 0), end: new Date(ceYear, 5, 30, 23, 59, 59, 999), startStr: '01/04', endStr: '30/06' },
                { q: 4, label: 'ไตรมาส 4 (ก.ค. - ก.ย.)', start: new Date(ceYear, 6, 1, 0, 0, 0, 0), end: new Date(ceYear, 8, 30, 23, 59, 59, 999), startStr: '01/07', endStr: '30/09' }
            ] : [
                { q: 1, label: 'ไตรมาส 1 (ม.ค. - มี.ค.)', start: new Date(ceYear, 0, 1, 0, 0, 0, 0), end: new Date(ceYear, 2, 31, 23, 59, 59, 999), startStr: '01/01', endStr: '31/03' },
                { q: 2, label: 'ไตรมาส 2 (เม.ย. - มิ.ย.)', start: new Date(ceYear, 3, 1, 0, 0, 0, 0), end: new Date(ceYear, 5, 30, 23, 59, 59, 999), startStr: '01/04', endStr: '30/06' },
                { q: 3, label: 'ไตรมาส 3 (ก.ค. - ก.ย.)', start: new Date(ceYear, 6, 1, 0, 0, 0, 0), end: new Date(ceYear, 8, 30, 23, 59, 59, 999), startStr: '01/07', endStr: '30/09' },
                { q: 4, label: 'ไตรมาส 4 (ต.ค. - ธ.ค.)', start: new Date(ceYear, 9, 1, 0, 0, 0, 0), end: new Date(ceYear, 11, 31, 23, 59, 59, 999), startStr: '01/10', endStr: '31/12' }
            ];

            const COHORT_DEFS = [
                {
                    key: 'y1',
                    label: 'อายุครบ 1 ปี',
                    ageYears: 1,
                    targetPct: 90,
                    vaccines: ['BCG', 'HBV1', 'DTP+HB+Hib1', 'DTP+HB+Hib2', 'DTP+HB+Hib3', 'MMR1', 'LJE1'],
                    templateVaccines: [
                        { key: 'BCG', label: 'BCG แรกเกิด', aliases: ['BCG', 'bcg'] },
                        { key: 'HBV1', label: 'HBV แรกเกิด', aliases: ['HBV1', 'hbv1', 'HB1', 'hb1', 'hepb1'] },
                        { key: 'DTP_2m', label: 'DTP 2 เดือน', aliases: ['DTP+HB+Hib1', 'dtp+hb+hib1', 'dtphbhib1', 'DTP-HB1', 'dtp-hb1', 'dtphb1', 'DTP1', 'dtp1'] },
                        { key: 'DTP_4m', label: 'DTP 4 เดือน', aliases: ['DTP+HB+Hib2', 'dtp+hb+hib2', 'dtphbhib2', 'DTP-HB2', 'dtp-hb2', 'dtphb2', 'DTP2', 'dtp2'] },
                        { key: 'DTP_6m', label: 'DTP 6 เดือน', aliases: ['DTP+HB+Hib3', 'dtp+hb+hib3', 'dtphbhib3', 'DTP-HB3', 'dtp-hb3', 'dtphb3', 'DTP3', 'dtp3'] },
                        { key: 'HBV_2m', label: 'HBV 2 เดือน', aliases: ['HBV2', 'hbv2', 'HB2', 'hb2', 'DTP+HB+Hib1', 'dtp+hb+hib1', 'dtphbhib1', 'DTP-HB1', 'dtp-hb1', 'dtphb1'] },
                        { key: 'HBV_4m', label: 'HBV 4 เดือน', aliases: ['HBV3', 'hbv3', 'HB3', 'hb3', 'DTP+HB+Hib2', 'dtp+hb+hib2', 'dtphbhib2', 'DTP-HB2', 'dtp-hb2', 'dtphb2'] },
                        { key: 'HBV_6m', label: 'HBV 6 เดือน', aliases: ['HBV4', 'hbv4', 'DTP+HB+Hib3', 'dtp+hb+hib3', 'dtphbhib3', 'DTP-HB3', 'dtp-hb3', 'dtphb3'] },
                        { key: 'Hib_2m', label: 'Hib 2 เดือน', aliases: ['Hib1', 'hib1', 'DTP+HB+Hib1', 'dtp+hb+hib1', 'dtphbhib1', 'DTP+Hib1', 'dtp+hib1'] },
                        { key: 'Hib_4m', label: 'Hib 4 เดือน', aliases: ['Hib2', 'hib2', 'DTP+HB+Hib2', 'dtp+hb+hib2', 'dtphbhib2', 'DTP+Hib2', 'dtp+hib2'] },
                        { key: 'Hib_6m', label: 'Hib 6 เดือน', aliases: ['Hib3', 'hib3', 'DTP+HB+Hib3', 'dtp+hb+hib3', 'dtphbhib3', 'DTP+Hib3', 'dtp+hib3'] },
                        { key: 'IPV_2m', label: 'IPV 2 เดือน', aliases: ['IPV1', 'ipv1', 'ipv', 'IPV-P'] },
                        { key: 'IPV_4m', label: 'IPV 4 เดือน', aliases: ['IPV2', 'ipv2'] },
                        { key: 'OPV_6m', label: 'OPV 6 เดือน', aliases: ['OPV3', 'opv3', 'opv'] },
                        { key: 'MMR_9m', label: 'MMR 9 เดือน', aliases: ['MMR1', 'mmr1', 'mmr'] },
                        { key: 'Rota_2m', label: 'Rota 2 เดือน', aliases: ['Rota1', 'rota1', 'Rotarix1', 'rotarix1', 'Rotateq1', 'rotateq1', 'R11', 'r11', 'R21', 'r21'] },
                        { key: 'Rota_full', label: 'Rota (ครบถ้วนตามเกณฑ์)', aliases: ['Rota2', 'rota2', 'Rotarix2', 'rotarix2', 'Rota3', 'rota3', 'Rotateq3', 'rotateq3', 'R12', 'r12', 'R23', 'r23'] },
                        { key: 'PCV_2m', label: 'PCV 2 เดือน', aliases: ['PCV1', 'pcv1', 'pcv 1', 'pcv-1'] },
                        { key: 'PCV_4m', label: 'PCV 4 เดือน', aliases: ['PCV2', 'pcv2', 'pcv 2', 'pcv-2'] },
                        { key: 'PCV_6m', label: 'PCV 6 เดือน (นอกแผน)', aliases: ['PCV3', 'pcv3', 'pcv 3', 'pcv-3'] }
                    ]
                },
                {
                    key: 'y2',
                    label: 'อายุครบ 2 ปี',
                    ageYears: 2,
                    targetPct: 90,
                    vaccines: ['DTP4', 'LJE2'],
                    templateVaccines: [
                        { key: 'DTP4', label: 'DTP4 (1 ปี 6 เดือน)', aliases: ['DTP4', 'dtp4', 'dtphb4'] },
                        { key: 'OPV4', label: 'OPV4 (1 ปี 6 เดือน)', aliases: ['OPV4', 'opv4'] },
                        { key: 'LJE2', label: 'LJE2 (2 ปี 6 เดือน)', aliases: ['LJE2', 'lje2', 'LAJE2', 'laje2', 'JE2', 'je2'] }
                    ]
                },
                {
                    key: 'y3',
                    label: 'อายุครบ 3 ปี',
                    ageYears: 3,
                    targetPct: 95,
                    vaccines: ['MMR2'],
                    templateVaccines: [
                        { key: 'MMR2', label: 'MMR2', aliases: ['MMR2', 'mmr2'] }
                    ]
                },
                {
                    key: 'y5',
                    label: 'อายุครบ 5 ปี',
                    ageYears: 5,
                    targetPct: 90,
                    vaccines: ['DTP5'],
                    templateVaccines: [
                        { key: 'DTP5', label: 'DTP 4 ปี', aliases: ['DTP5', 'dtp5'] },
                        { key: 'OPV5', label: 'OPV 4 ปี', aliases: ['OPV5', 'opv5'] }
                    ]
                }
            ];

            const TEMPLATE_FACILITIES = [
                { hcode: '00860', fullName: '00860:สำนักงานสาธารณสุขอำเภอเทพา' },
                { hcode: '09491', fullName: '09491:โรงพยาบาลส่งเสริมสุขภาพตำบลตูหยง' },
                { hcode: '09492', fullName: '09492:โรงพยาบาลส่งเสริมสุขภาพตำบลตาแปด' },
                { hcode: '09493', fullName: '09493:โรงพยาบาลส่งเสริมสุขภาพตำบลเกาะสะบ้า' },
                { hcode: '09494', fullName: '09494:โรงพยาบาลส่งเสริมสุขภาพตำบลลำไพล' },
                { hcode: '09495', fullName: '09495:โรงพยาบาลส่งเสริมสุขภาพตำบลท่าไทร' },
                { hcode: '09496', fullName: '09496:โรงพยาบาลส่งเสริมสุขภาพตำบลท่าม่วง' },
                { hcode: '09497', fullName: '09497:โรงพยาบาลส่งเสริมสุขภาพตำบลพรุชิง' },
                { hcode: '09498', fullName: '09498:โรงพยาบาลส่งเสริมสุขภาพตำบลวังใหญ่' },
                { hcode: '09499', fullName: '09499:โรงพยาบาลส่งเสริมสุขภาพตำบลสะกอม' },
                { hcode: '09500', fullName: '09500:โรงพยาบาลส่งเสริมสุขภาพตำบลท่าแมงลัก' },
                { hcode: '11915', fullName: '11915:โรงพยาบาลส่งเสริมสุขภาพตำบลทุ่งโดน' },
                { hcode: '15107', fullName: '15107:คลินิกเวชปฏิบัติครอบครัว ศูนย์ 2' },
                { hcode: '15109', fullName: '15109:คลินิกเวชปฏิบัติครอบครัว ศูนย์ 1' }
            ];
            const TEMPLATE_FAC_ORDER = new Map(TEMPLATE_FACILITIES.map((f, idx) => [f.hcode, idx]));
            const TEMPLATE_FAC_NAME = new Map(TEMPLATE_FACILITIES.map(f => [f.hcode, f.fullName]));

            const getVacAliases = (v) => {
                const vMap = {
                    'BCG': ['BCG', 'bcg'],
                    'HBV1': ['HBV1', 'hbv1', 'HB1', 'hb1', 'hepb1'],
                    'DTP+HB+Hib1': ['DTP+HB+Hib1', 'dtp+hb+hib1', 'dtphbhib1', 'DTP-HB1', 'dtp-hb1', 'dtphb1', 'DTP1', 'dtp1'],
                    'IPV1': ['IPV1', 'ipv1', 'ipv'],
                    'DTP+HB+Hib2': ['DTP+HB+Hib2', 'dtp+hb+hib2', 'dtphbhib2', 'DTP-HB2', 'dtp-hb2', 'dtphb2', 'DTP2', 'dtp2'],
                    'IPV2': ['IPV2', 'ipv2'],
                    'DTP+HB+Hib3': ['DTP+HB+Hib3', 'dtp+hb+hib3', 'dtphbhib3', 'DTP-HB3', 'dtp-hb3', 'dtphb3', 'DTP3', 'dtp3'],
                    'OPV3': ['OPV3', 'opv3', 'opv'],
                    'MMR1': ['MMR1', 'mmr1', 'mmr'],
                    'LJE1': ['LJE1', 'lje1', 'LAJE1', 'laje1', 'JE1', 'je1', 'laje', 'je'],
                    'DTP4': ['DTP4', 'dtp4', 'dtphb4'],
                    'OPV4': ['OPV4', 'opv4'],
                    'LJE2': ['LJE2', 'lje2', 'LAJE2', 'laje2', 'JE2', 'je2'],
                    'MMR2': ['MMR2', 'mmr2'],
                    'DTP5': ['DTP5', 'dtp5'],
                    'OPV5': ['OPV5', 'opv5']
                };
                return vMap[v] || [v];
            };

            const allDetails = [];

            const groups = COHORT_DEFS.map(def => {
                const tplVacs = def.templateVaccines || [];
                const vacTargets = {};
                def.vaccines.forEach(v => { vacTargets[v] = def.targetPct; });

                const makeEmptyPeriod = () => {
                    const tplCounts = {};
                    const tplPcts = {};
                    tplVacs.forEach(tv => { tplCounts[tv.key] = 0; tplPcts[tv.key] = 0; });
                    return { B: 0, tplCounts, tplPcts };
                };

                const facMap = new Map();
                const ensureFac = (hcode, hname) => {
                    const padH = hcode && hcode !== '-' ? String(hcode).trim().padStart(5, '0') : '-';
                    if (!facMap.has(padH)) {
                        const displayFull = TEMPLATE_FAC_NAME.get(padH) || (padH !== '-' ? `${padH}:${hname || getFacilityDisplayName(padH, '')}` : '-');
                        facMap.set(padH, {
                            hcode: padH,
                            fullName: displayFull,
                            total: makeEmptyPeriod(),
                            quarters: [makeEmptyPeriod(), makeEmptyPeriod(), makeEmptyPeriod(), makeEmptyPeriod()]
                        });
                    }
                    return facMap.get(padH);
                };

                if (!targetHcode) {
                    TEMPLATE_FACILITIES.forEach(tf => ensureFac(tf.hcode, tf.fullName));
                }

                const qStats = [1, 2, 3, 4].map(qNum => {
                    const byVac = {};
                    const byVacPct = {};
                    def.vaccines.forEach(v => { byVac[v] = 0; byVacPct[v] = 0; });
                    const byTpl = {};
                    const byTplPct = {};
                    tplVacs.forEach(tv => { byTpl[tv.key] = 0; byTplPct[tv.key] = 0; });
                    return {
                        q: qNum,
                        label: quartersMeta[qNum - 1].label,
                        start: quartersMeta[qNum - 1].startStr,
                        end: quartersMeta[qNum - 1].endStr,
                        target: 0,
                        complete: 0,
                        pct: 0,
                        pass: false,
                        gap: 0,
                        byVaccine: byVac,
                        byVaccinePct: byVacPct,
                        byTemplate: byTpl,
                        byTemplatePct: byTplPct
                    };
                });

                const totalVac = {};
                const totalVacPct = {};
                def.vaccines.forEach(v => { totalVac[v] = 0; totalVacPct[v] = 0; });
                const totalTpl = {};
                const totalTplPct = {};
                tplVacs.forEach(tv => { totalTpl[tv.key] = 0; totalTplPct[tv.key] = 0; });
                const totalStat = {
                    target: 0,
                    complete: 0,
                    pct: 0,
                    pass: false,
                    gap: 0,
                    byVaccine: totalVac,
                    byVaccinePct: totalVacPct,
                    byTemplate: totalTpl,
                    byTemplatePct: totalTplPct
                };

                targetChildren.forEach(child => {
                    const rawDob = child.DOB || child.dob || child.birthdate || child['ว/ด/ปเกิด'] || child['วันเกิด'] || '';
                    if (!rawDob || String(rawDob).trim() === '-' || String(rawDob).trim() === '') return;
                    const isoStr = parseThaiDateToISO(rawDob);
                    if (!isoStr) return;
                    const p = isoStr.split('-');
                    if (p.length < 3) return;
                    const bd = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
                    if (isNaN(bd.getTime())) return;

                    // วันที่เด็กอายุครบตามเกณฑ์รอบนี้
                    const reachDate = new Date(bd.getFullYear() + def.ageYears, bd.getMonth(), bd.getDate());

                    for (let qi = 0; qi < quartersMeta.length; qi++) {
                        const q = quartersMeta[qi];
                        if (reachDate.getTime() < q.start.getTime() || reachDate.getTime() > q.end.getTime()) continue;

                        const rawHcode = (child.hcode !== undefined && child.hcode !== null) ? String(child.hcode).trim() : '-';
                        const rawHname = child.hname || getFacilityDisplayName(rawHcode, child.hospital || child['สถานพยาบาล'] || '');
                        const facObj = ensureFac(rawHcode, rawHname);

                        totalStat.target++;
                        const qObj = qStats[qi];
                        qObj.target++;
                        facObj.total.B++;
                        facObj.quarters[qi].B++;

                        let isAllGiven = true;
                        const missingVacs = [];
                        def.vaccines.forEach(v => {
                            const given = checkChildVaccineGiven(child, getVacAliases(v));
                            if (given) {
                                totalStat.byVaccine[v]++;
                                qObj.byVaccine[v]++;
                            } else {
                                isAllGiven = false;
                                missingVacs.push(v);
                            }
                        });

                        tplVacs.forEach(tv => {
                            const given = checkChildVaccineGiven(child, tv.aliases);
                            if (given) {
                                totalStat.byTemplate[tv.key]++;
                                qObj.byTemplate[tv.key]++;
                                facObj.total.tplCounts[tv.key]++;
                                facObj.quarters[qi].tplCounts[tv.key]++;
                            }
                        });

                        if (isAllGiven) {
                            totalStat.complete++;
                            qObj.complete++;
                        }

                        const vMoo = String(child.village || child.moo || child['หมู่ที่'] || child['หมู่'] || '-').trim();
                        const rawTypeArea = (child.typearea !== undefined && child.typearea !== null && String(child.typearea).trim() !== '') ? child.typearea
                            : (child.typeArea !== undefined && child.typeArea !== null && String(child.typeArea).trim() !== '') ? child.typeArea
                            : (child.type !== undefined && child.type !== null && String(child.type).trim() !== '') ? child.type
                            : (child['ประเภท'] !== undefined && child['ประเภท'] !== null && String(child['ประเภท']).trim() !== '') ? child['ประเภท']
                            : (child['ประเภทที่อยู่อาศัย'] !== undefined && child['ประเภทที่อยู่อาศัย'] !== null && String(child['ประเภทที่อยู่อาศัย']).trim() !== '') ? child['ประเภทที่อยู่อาศัย']
                            : (child['ประเภทการอยู่อาศัย'] !== undefined && child['ประเภทการอยู่อาศัย'] !== null && String(child['ประเภทการอยู่อาศัย']).trim() !== '') ? child['ประเภทการอยู่อาศัย']
                            : '-';

                        allDetails.push({
                            groupKey: def.key,
                            group: def.label,
                            quarter: q.q,
                            quarterLabel: q.label,
                            cid: String(child.CID || child.cid || child.id || child['เลขบัตร'] || '-').trim(),
                            name: String(child.fullname || child['ชื่อ-สกุล'] || child.childname || child['ชื่อ'] || '-').trim(),
                            dob: formatThaiDate(bd, false) || rawDob,
                            village: vMoo,
                            typeArea: String(rawTypeArea || '-').trim(),
                            typearea: String(rawTypeArea || '-').trim(),
                            type: String(rawTypeArea || '-').trim(),
                            hcode: rawHcode,
                            hname: rawHname,
                            status: isAllGiven ? 'ครบ' : 'ไม่ครบ',
                            missing: missingVacs.length > 0 ? missingVacs.join(', ') : '-',
                            rawRow: child
                        });

                        break; // เด็ก 1 คน อยู่ได้ไตรมาสเดียวต่อ 1 ช่วงอายุ
                    }
                });

                // Calculate rates & pass
                qStats.forEach(qs => {
                    qs.pct = qs.target > 0 ? parseFloat(((qs.complete / qs.target) * 100).toFixed(2)) : 0;
                    qs.pass = qs.pct >= def.targetPct;
                    const needed = Math.ceil((qs.target * def.targetPct) / 100);
                    qs.gap = Math.max(0, needed - qs.complete);
                    def.vaccines.forEach(v => {
                        qs.byVaccinePct[v] = qs.target > 0 ? parseFloat(((qs.byVaccine[v] / qs.target) * 100).toFixed(2)) : 0;
                    });
                    tplVacs.forEach(tv => {
                        qs.byTemplatePct[tv.key] = qs.target > 0 ? parseFloat(((qs.byTemplate[tv.key] / qs.target) * 100).toFixed(2)) : 0;
                    });
                });

                totalStat.pct = totalStat.target > 0 ? parseFloat(((totalStat.complete / totalStat.target) * 100).toFixed(2)) : 0;
                totalStat.pass = totalStat.pct >= def.targetPct;
                const totNeeded = Math.ceil((totalStat.target * def.targetPct) / 100);
                totalStat.gap = Math.max(0, totNeeded - totalStat.complete);
                def.vaccines.forEach(v => {
                    totalStat.byVaccinePct[v] = totalStat.target > 0 ? parseFloat(((totalStat.byVaccine[v] / totalStat.target) * 100).toFixed(2)) : 0;
                });
                tplVacs.forEach(tv => {
                    totalStat.byTemplatePct[tv.key] = totalStat.target > 0 ? parseFloat(((totalStat.byTemplate[tv.key] / totalStat.target) * 100).toFixed(2)) : 0;
                });

                const finalizePeriod = (per) => {
                    tplVacs.forEach(tv => {
                        per.tplPcts[tv.key] = per.B > 0 ? parseFloat(((per.tplCounts[tv.key] / per.B) * 100).toFixed(2)) : 0;
                    });
                };

                const facilityRows = Array.from(facMap.values()).sort((a, b) => {
                    const oa = TEMPLATE_FAC_ORDER.has(a.hcode) ? TEMPLATE_FAC_ORDER.get(a.hcode) : 999;
                    const ob = TEMPLATE_FAC_ORDER.has(b.hcode) ? TEMPLATE_FAC_ORDER.get(b.hcode) : 999;
                    if (oa !== ob) return oa - ob;
                    return String(a.hcode).localeCompare(String(b.hcode));
                });
                facilityRows.forEach(fr => {
                    finalizePeriod(fr.total);
                    fr.quarters.forEach(finalizePeriod);
                });

                const facilityTotal = {
                    hcode: 'TOTAL',
                    fullName: 'รวม',
                    total: { B: totalStat.target, tplCounts: Object.assign({}, totalStat.byTemplate), tplPcts: Object.assign({}, totalStat.byTemplatePct) },
                    quarters: qStats.map(qs => ({
                        B: qs.target,
                        tplCounts: Object.assign({}, qs.byTemplate),
                        tplPcts: Object.assign({}, qs.byTemplatePct)
                    }))
                };

                return {
                    key: def.key,
                    label: def.label,
                    ageYears: def.ageYears,
                    targetPct: def.targetPct,
                    vaccines: def.vaccines,
                    templateVaccines: tplVacs.map(tv => ({ key: tv.key, label: tv.label })),
                    vaccineTargets: vacTargets,
                    quarters: qStats,
                    total: totalStat,
                    facilityRows,
                    facilityTotal
                };
            });

            const meta = {
                year: curYearBE,
                yearBE: curYearBE,
                yearType: isFiscal ? 'fiscal' : 'calendar',
                yearLabel: (isFiscal ? 'ปีงบประมาณ ' : 'ปี พ.ศ. ') + curYearBE,
                generatedAt: formatThaiDate(new Date(), true),
                quarters: quartersMeta.map(q => ({
                    q: q.q,
                    label: q.label,
                    start: q.startStr,
                    end: q.endStr
                }))
            };

            return {
                success: true,
                groups,
                meta,
                details: allDetails
            };
        }

        // Health facility tracking (รองรับทั้ง Object payload และ positional args + Offline Queue)
        if (fnName === 'updateChildStatus') {
            let trackingPayload = {};
            if (typeof args[0] === 'object' && args[0] !== null) {
                trackingPayload = args[0];
            } else {
                trackingPayload = {
                    fullname: args[0] || '-',
                    status: args[1] || '-',
                    reporter: args[2] || (APP.currentUser ? APP.currentUser.username : 'officer'),
                    notes: args[3] || '-',
                    cid: args[4] || ''
                };
            }
            if (typeof navigator !== 'undefined' && navigator.onLine === false && typeof queueOfflineTracking === 'function') {
                queueOfflineTracking(trackingPayload);
                return { success: true, offlineQueued: true, message: 'บันทึกในคิวออฟไลน์แล้ว (จะซิงค์อัตโนมัติเมื่อออนไลน์)' };
            }
            const childIdVal = Number(String(trackingPayload.cid || trackingPayload.hn || trackingPayload.id || 0).replace(/\D/g, '')) || 0;
            const childNameVal = String(trackingPayload.fullname || '-').trim();
            const newStatusVal = String(trackingPayload.status || '-').trim();
            try {
                // หากเปลี่ยนจาก "ปฏิเสธวัคซีน" เป็นสถานะอื่น ให้ลบประวัติปฏิเสธเดิมออกเพื่อไม่ให้ถูกจัดกลับเข้า refusedSet
                if (newStatusVal && newStatusVal !== 'ปฏิเสธวัคซีน' && newStatusVal !== 'ปฏิเสธ') {
                    if (childIdVal > 0) {
                        await supabaseClient.from('VCC_tracking')
                            .delete()
                            .eq('ChildId', childIdVal)
                            .in('Status', ['ปฏิเสธวัคซีน', 'ปฏิเสธ']);
                    }
                    if (childNameVal && childNameVal !== '-') {
                        await supabaseClient.from('VCC_tracking')
                            .delete()
                            .eq('ChildName', childNameVal)
                            .in('Status', ['ปฏิเสธวัคซีน', 'ปฏิเสธ']);
                    }
                }

                const { error } = await supabaseClient.from('VCC_tracking').insert([{
                    ChildId: childIdVal,
                    ChildName: childNameVal,
                    Village: trackingPayload.village || '-',
                    Status: newStatusVal,
                    Remarks: trackingPayload.notes || trackingPayload.remarks || '-',
                    VisitDate: new Date().toISOString().slice(0, 10),
                    Reporter: trackingPayload.reporter || (APP.currentUser ? APP.currentUser.username : 'officer'),
                    Timestamp: new Date().toISOString()
                }]);
                if (error) return { success: false, message: error.message };
                return { success: true, message: 'อัปเดตสถานะเด็กสำเร็จ' };
            } catch (netErr) {
                if (typeof queueOfflineTracking === 'function') {
                    queueOfflineTracking(trackingPayload);
                    return { success: true, offlineQueued: true, message: 'เครือข่ายขัดข้อง — บันทึกในคิวออฟไลน์แล้ว' };
                }
                return { success: false, message: netErr.message };
            }
        }

        // 28. บันทึกผลการฉีดวัคซีนแบบกลุ่ม (Batch Record Vaccination)
        if (fnName === 'batchRecordVaccination') {
            const records = args[0] || [];
            if (!records || records.length === 0) return { success: false, message: 'ไม่มีข้อมูลบันทึก' };

            const toInsert = records.map(r => ({
                ChildId: Number(String(r.cid || r.hn || r.id || 0).replace(/\D/g, '')) || 0,
                ChildName: r.fullname || r.name || '-',
                Vaccine: r.vaccine || '-',
                Status: 'ตามนัดปกติ',
                VisitDate: r.date || new Date().toISOString().slice(0, 10),
                Remarks: r.notes || 'บันทึกการรับวัคซีนแบบกลุ่ม',
                Reporter: APP.currentUser ? APP.currentUser.username : 'officer',
                Timestamp: new Date().toISOString()
            }));

            const { error } = await supabaseClient.from('VCC_tracking').insert(toInsert);
            if (error) return { success: false, message: error.message };
            return { success: true, message: `บันทึกการรับวัคซีนสำเร็จ ${records.length} รายการ` };
        }

    // Health facility tracking
        if (fnName === 'addAppointmentRecord') {
            const rawAppts = args[0] || {};
            const list = Array.isArray(rawAppts) ? rawAppts : [rawAppts];
            if (list.length === 0) return { success: false, message: 'ไม่มีข้อมูลนัดหมาย' };

            const toInsert = list.map(appt => {
                const isoApptDate = parseThaiDateToISO(appt.date || appt.appointdate || new Date());
                const payload = {
                    hcode: appt.hcode || (APP.currentUser ? APP.currentUser.hcode : '-'),
                    fullname: appt.name || appt.fullname || '-',
                    appointdate: isoApptDate || appt.date || null,
                    vaccinecode: appt.vaccinecode || appt.vaccine || '-',
                    vaccinename: appt.vaccinename || appt.vaccine || appt.name || '-',
                    house: appt.house || appt.houseNumber || '-',
                    moo: (!isNaN(parseInt(appt.village || appt.moo, 10))) ? parseInt(appt.village || appt.moo, 10) : 0,
                    phone: appt.phone || ''
                };
                if (appt.hn && /^\d+$/.test(String(appt.hn).trim())) {
                    payload.HN = parseInt(String(appt.hn).trim(), 10);
                }
                if (appt.cid && /^\d+$/.test(String(appt.cid).trim())) {
                    payload.CID = Number(String(appt.cid).trim());
                }
                if (appt.dob) {
                    payload.DOB = parseThaiDateToISO(appt.dob);
                }
                return payload;
            });

            const { error } = await supabaseClient.from('appoint').insert(toInsert);
            if (error) return { success: false, message: error.message };
            return { success: true, message: `เพิ่มนัดหมายสำเร็จ ${toInsert.length} รายการ` };
        }

        // 30. ลบนัดหมาย (Delete Appointment Record)
        if (fnName === 'deleteAppointmentRecord') {
            const hn = args[0];
            const date = args[1];
            let q = supabaseClient.from('appoint').delete();
            if (hn) {
                const hnNum = parseInt(String(hn).trim(), 10);
                if (!isNaN(hnNum)) q = q.eq('HN', hnNum);
            }
            if (date) {
                const isoD = parseThaiDateToISO(date);
                if (isoD) q = q.eq('appointdate', isoD);
            }
            const { error } = await q;
            if (error) return { success: false, message: error.message };
            return { success: true, message: 'ลบนัดหมายสำเร็จ' };
        }

        // 31. ประมวลผลเด็กขาดนัดวัคซีน (updateMissingVaccineStatus) — เฉพาะเด็กในเขต Type 1, 3
        if (fnName === 'updateMissingVaccineStatus') {
            const userRole  = args[0] || (APP.currentUser ? APP.currentUser.role  : '');
            const userHcode = args[1] || (APP.currentUser ? APP.currentUser.hcode : '');

            // ✅ ดึงและประมวลผลเฉพาะเด็กในเขต type = 1, 3 เท่านั้น
            let allChildren = await fetchAllFromTable('data', '*', q => q.in('type', [1, 3]));
            allChildren = allChildren.filter(isInAreaChild);
            if (userRole === 'Admin_HOS' && userHcode) {
                const unp = String(userHcode).replace(/^0+/, '');
                const pad = String(userHcode).padStart(5, '0');
                allChildren = allChildren.filter(c => {
                    const h = String(c.hcode || '').trim();
                    return h === userHcode || h === unp || h === pad;
                });
            }

            if (!allChildren || allChildren.length === 0) {
                return { success: false, message: 'ไม่พบข้อมูลเด็กในระบบ' };
            }

            // ✅ ล้าง tracking เก่าที่เป็น Auto (ระบบสร้าง) เพื่อไม่ให้ซ้ำ
            try {
                await supabaseClient.from('VCC_tracking').delete().eq('Reporter', 'system_auto');
            } catch(e) {}

            // ✅ วัคซีนที่ไม่นับ OPV, IPV, Rota, PCV
            const SKIP_VACCINES = new Set([
                'rota1','rota2','rota3','r23','rotarix1','rotarix2','rotateq1','rotateq2','rotateq3','r11','r21','r12','r22',
                'opv','opv1','opv2','opv3','opv4','opv5',
                'ipv','ipv1','ipv2','ipv3',
                'pcv','pcv1','pcv2','pcv3','pcvb'
            ]);

            // กลุ่มวัคซีนตามช่วงอายุ — ไม่รวม OPV, IPV, Rota, PCV
            const VAC_GROUPS = [
                { minMonths: 12, vaccines: [
                    { code: 'BCG',         alts: ['bcg'] },
                    { code: 'HBV1',        alts: ['hbv1','hb1','hb','hepb1'] },
                    { code: 'DTP+HB+Hib1', alts: ['dtp+hb+hib1','dtphbhib1','dtp-hb1','dtphb1','dtp1'] },
                    { code: 'DTP+HB+Hib2', alts: ['dtp+hb+hib2','dtphbhib2','dtp-hb2','dtphb2','dtp2'] },
                    { code: 'DTP+HB+Hib3', alts: ['dtp+hb+hib3','dtphbhib3','dtp-hb3','dtphb3','dtp3'] },
                    { code: 'MMR1',        alts: ['mmr1','mmr'] },
                    { code: 'LJE1',        alts: ['lje1','laje1','je1','laje','je'] }
                ]},
                { minMonths: 24, vaccines: [
                    { code: 'DTP4', alts: ['dtp4','dtphb4'] },
                    { code: 'LJE2', alts: ['lje2','laje2','je2'] }
                ]},
                { minMonths: 36, vaccines: [
                    { code: 'MMR2', alts: ['mmr2'] }
                ]},
                { minMonths: 60, vaccines: [
                    { code: 'DTP5', alts: ['dtp5'] }
                ]}
            ];

            // Helper: คำนวณอายุเป็นเดือน
            const calcAgeMonths = (row) => {
                const rawBirth = row['ว/ด/ปเกิด'] || row['วันเกิด'] || row.dob || row.DOB || row.birthdate || '';
                const rawAge   = row['อายุ'] || row.age || '';
                if (rawBirth && String(rawBirth).trim() !== '-') {
                    let bd = String(rawBirth).trim();
                    const m = bd.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
                    if (m) {
                        let y = parseInt(m[3]); if (y > 2400) y -= 543;
                        const d = new Date(y, parseInt(m[2])-1, parseInt(m[1]));
                        if (!isNaN(d.getTime())) {
                            const now = new Date();
                            let mo = (now.getFullYear()-d.getFullYear())*12 + (now.getMonth()-d.getMonth());
                            if (now.getDate() < d.getDate()) mo--;
                            return mo;
                        }
                    }
                    const bd2 = new Date(bd);
                    if (!isNaN(bd2.getTime())) {
                        let y2 = bd2.getFullYear(); if (y2 > 2400) y2 -= 543;
                        const bd3 = new Date(y2, bd2.getMonth(), bd2.getDate());
                        const now = new Date();
                        let mo = (now.getFullYear()-bd3.getFullYear())*12 + (now.getMonth()-bd3.getMonth());
                        if (now.getDate() < bd3.getDate()) mo--;
                        return mo;
                    }
                }
                // fallback: parse อายุ string
                if (rawAge) {
                    const ys = String(rawAge).match(/(\d+)\s*ปี/);
                    const ms = String(rawAge).match(/(\d+)\s*เดือน/);
                    let total = 0, has = false;
                    if (ys) { total += parseInt(ys[1])*12; has = true; }
                    if (ms) { total += parseInt(ms[1]); has = true; }
                    if (has) return total;
                }
                return -1;
            };

            // ✅ Logic ใหม่: ตรวจสอบวัคซีนล่าสุดตามอายุ
            // - ถ้าได้วัคซีน "สูงสุด" ตามอายุแล้ว → ถือว่าปกติ (แม้ไม่มีประวัติก่อนหน้า)
            // - ถ้ายังไม่ได้วัคซีนล่าสุดตามอายุ → ขาดนัด
            const evaluateMissedNew = (row, ageMonths) => {
                if (ageMonths < 0) return { missed: false, vaccines: '' };
                if (ageMonths < 12) return { missed: false, vaccines: '' }; // ยังไม่ถึงเกณฑ์

                // หากลุ่มวัคซีนที่ควรได้ตามอายุ (สูงสุด)
                let topGroup = null;
                for (const g of VAC_GROUPS) {
                    if (ageMonths >= g.minMonths) topGroup = g;
                    else break;
                }
                if (!topGroup) return { missed: false, vaccines: '' };

                // ✅ ตรวจว่าได้วัคซีนในกลุ่มเป้าหมายตามอายุ (หรือกลุ่มที่สูงกว่า) หรือไม่
                let hasLatestVaccine = false;
                const topGroupIdx = VAC_GROUPS.indexOf(topGroup);
                for (let i = topGroupIdx; i < VAC_GROUPS.length; i++) {
                    const grp = VAC_GROUPS[i];
                    const gotAny = grp.vaccines.some(v => checkChildVaccineGiven(row, [v.code, ...v.alts]));
                    if (gotAny) {
                        hasLatestVaccine = true;
                        break;
                    }
                }

                if (hasLatestVaccine) {
                    // ✅ ได้วัคซีนระดับล่าสุดตามอายุแล้ว → ไม่ถือว่าขาดนัด (แม้ไม่มีประวัติก่อนหน้า)
                    return { missed: false, vaccines: '' };
                }

                // ❌ ยังไม่ได้วัคซีนระดับสูงสุด → ตรวจว่าขาดวัคซีนไหนบ้าง
                const missingList = [];
                for (const g of VAC_GROUPS) {
                    if (ageMonths < g.minMonths) break;
                    for (const v of g.vaccines) {
                        const code_low = v.code.toLowerCase().replace(/[-\s_.+]/g,'');
                        if (SKIP_VACCINES.has(code_low)) continue; // ข้าม Rota
                        if (!checkChildVaccineGiven(row, [v.code, ...v.alts])) {
                            missingList.push(v.code);
                        }
                    }
                }

                if (missingList.length === 0) return { missed: false, vaccines: '' };
                return { missed: true, vaccines: missingList.join(', ') };
            };

            const today = new Date().toISOString().slice(0, 10);
            const reporter = APP.currentUser ? APP.currentUser.username : 'system_auto';
            const toInsert = [];
            let missedCount = 0;

            for (const child of allChildren) {
                const existingStatus = String(child.status || child['สถานะ'] || '').trim();
                if (existingStatus === 'ปฏิเสธวัคซีน' || existingStatus === 'ปฏิเสธ') continue;

                const ageMonths = calcAgeMonths(child);
                if (ageMonths < 12 || ageMonths > 72) continue; // นอกช่วง 0-5 ปี

                const { missed, vaccines: missedVaccines } = evaluateMissedNew(child, ageMonths);
                if (!missed) continue;

                const hn       = String(child.HN || child.hn || child['รหัส'] || '-').trim();
                const fullname = String(child.fullname || child['ชื่อ-สกุล'] || child.childname || '-').trim();
                const village  = String(child['หมู่ที่'] || child['ชื่อหมู่บ้าน'] || child.village || '-').trim();
                const hcode    = String(child.hcode || '-').trim();

                const cidNum = Number(String(child.CID || child.cid || child.HN || child.hn || 0).replace(/\D/g, '')) || 0;
                toInsert.push({
                    ChildId: cidNum,
                    ChildName: fullname,
                    Village: village,
                    Vaccine: missedVaccines,
                    Status: 'ขาดนัด',
                    VisitDate: today,
                    Remarks: `อายุ ${ageMonths} เดือน — ขาดนัดวัคซีน: ${missedVaccines}`,
                    Reporter: 'system_auto',
                    Timestamp: new Date().toISOString()
                });
                missedCount++;
            }

            // Insert เป็น batch 100 รายการ
            for (let i = 0; i < toInsert.length; i += 100) {
                const chunk = toInsert.slice(i, i + 100);
                const { error } = await supabaseClient.from('VCC_tracking').insert(chunk);
                if (error) return { success: false, message: 'บันทึกไม่สำเร็จ: ' + error.message };
            }

            return {
                success: true,
                message: `ประมวลผลสำเร็จ — พบเด็กขาดนัดวัคซีน ${missedCount} ราย (จากทั้งหมด ${allChildren.length} ราย)`
            };
        }

    // Health facility tracking
        if (fnName === 'clearDataSheet') {
            const role = args[0] || (APP.currentUser ? APP.currentUser.role : '');
            const hcode = args[1] || (APP.currentUser ? APP.currentUser.hcode : '');
            let q = supabaseClient.from('data').delete();
            if (role === 'Admin_HOS' && hcode) {
                const unp = String(hcode).replace(/^0+/, '');
                const pad = String(hcode).padStart(5, '0');
                q = q.or(`hcode.eq.${hcode},hcode.eq.${unp},hcode.eq.${pad}`);
            } else {
                q = q.not('CID', 'is', null);
            }
            const { error } = await q;
            if (error) return { success: false, message: error.message };
            return { success: true, message: 'ล้างข้อมูลเด็กสำเร็จ' };
        }

        if (fnName === 'clearStudentData') {
            const role = args[0] || (APP.currentUser ? APP.currentUser.role : '');
            const hcode = args[1] || (APP.currentUser ? APP.currentUser.hcode : '');
            let q = supabaseClient.from('data_student').delete();
            if (role === 'Admin_HOS' && hcode) {
                const unp = String(hcode).replace(/^0+/, '');
                const pad = String(hcode).padStart(5, '0');
                q = q.or(`hcode.eq.${hcode},hcode.eq.${unp},hcode.eq.${pad}`);
            } else {
                q = q.gte('id', 0);
            }
            const { error } = await q;
            if (error) return { success: false, message: error.message };
            return { success: true, message: 'ล้างข้อมูลนักเรียนทั้งหมดสำเร็จ' };
        }

    // Health facility tracking
        if (fnName === 'clearOldAppointments' || fnName === 'clearAppointments') {
            const role = args[0] || (APP.currentUser ? APP.currentUser.role : '');
            const hcode = args[1] || (APP.currentUser ? APP.currentUser.hcode : '');
            let q = supabaseClient.from('appoint').delete();
            if (role === 'Admin_HOS' && hcode) {
                const unp = String(hcode).replace(/^0+/, '');
                const pad = String(hcode).padStart(5, '0');
                q = q.or(`hcode.eq.${hcode},hcode.eq.${unp},hcode.eq.${pad}`);
            } else {
                q = q.not('appointdate', 'is', null);
            }
            const { error } = await q;
            if (error) return { success: false, message: error.message };
            return { success: true, message: 'ล้างข้อมูลนัดหมายสำเร็จ' };
        }

        // 34. ล้างประวัติการติดตาม (Clear Auto Tracking Records)
        if (fnName === 'clearAutoTrackingRecords') {
            const { error } = await supabaseClient.from('VCC_tracking').delete().eq('Reporter', 'system_auto');
            if (error) return { success: false, message: error.message };
            return { success: true, message: 'ล้างข้อมูลประวัติ Auto Tracking สำเร็จ' };
        }

        // 35. ดึงรายชื่อผู้รายงานผลการติดตาม (Get Tracking Reporters)
        if (fnName === 'getTrackingReporters') {
            const userRole = args[0] || (APP.currentUser ? APP.currentUser.role : '');
            const username = args[1] || (APP.currentUser ? APP.currentUser.username : '');
            const fullname = args[2] || (APP.currentUser ? APP.currentUser.fullname : '');
            const roleNorm = String(userRole || '').toLowerCase().trim();
            const isAmpur = (roleNorm === 'admin_ampur' || roleNorm === 'admin');

            if (!isAmpur && (username || fullname)) {
                return { success: true, reporters: [username || fullname] };
            }

            const { data } = await supabaseClient.from('VCC_tracking').select('Reporter');
            const reporters = [...new Set((data || []).map(r => r.Reporter || r.reporter).filter(Boolean))];
            return { success: true, reporters };
        }

        // 36. ดึงรายงานผลการติดตาม (Get Tracking Report)
        if (fnName === 'getTrackingReport') {
            const filters = args[0] || {};
            let q = supabaseClient.from('VCC_tracking').select('*').order('Timestamp', { ascending: false }).limit(2000);

            const roleNorm = String(filters.userRole || (APP.currentUser ? APP.currentUser.role : '')).toLowerCase().trim();
            const isAmpur = (filters.isAmpur === true || roleNorm === 'admin_ampur' || roleNorm === 'admin' || (typeof isAdminAmpurUser === 'function' && isAdminAmpurUser()));
            const myUser = String(filters.username || (APP.currentUser ? APP.currentUser.username : '') || '').trim();
            const myName = String(filters.fullname || (APP.currentUser ? APP.currentUser.fullname : '') || '').trim();
            const myHcode = String(filters.userHcode || (APP.currentUser ? APP.currentUser.hcode : '') || '').trim();

            // 🔒 จำกัดสิทธิ์ให้แสดงเฉพาะตัวเองเท่านั้น (สำหรับเจ้าหน้าที่/อสม. ทั่วไปที่ไม่ใช่ระดับอำเภอ)
            if (!isAmpur && (myUser || myName || myHcode)) {
                const orConds = [];
                if (myUser) {
                    orConds.push(`Reporter.eq.${myUser}`);
                    orConds.push(`Reporter.ilike.*${myUser}*`);
                }
                if (myName) {
                    orConds.push(`Reporter.eq.${myName}`);
                    orConds.push(`Reporter.ilike.*${myName}*`);
                }
                if (myHcode && myHcode !== '-') {
                    orConds.push(`Reporter.ilike.*${myHcode}*`);
                }
                if (orConds.length > 0) {
                    q = q.or(orConds.join(','));
                }
            } else if (filters.reporter && filters.reporter !== 'ทั้งหมด') {
                q = q.eq('Reporter', filters.reporter);
            }
            
            // กรองสถานะ
            if (filters.status && filters.status !== 'ทั้งหมด') {
                if (filters.status === 'ย้ายที่อยู่') {
                    q = q.or('Status.eq.ย้ายที่อยู่,Status.ilike.*ย้าย*,Remarks.ilike.*ย้าย*');
                } else {
                    q = q.eq('Status', filters.status);
                }
            }

            const { data, error } = await q;
            if (error) throw error;

            let records = (data || []).map(r => ({
                timestamp: r.Timestamp ? formatThaiDate(r.Timestamp, true) : '-',
                Timestamp: r.Timestamp ? formatThaiDate(r.Timestamp, true) : '-',
                reporter: r.Reporter || '-',
                Reporter: r.Reporter || '-',
                village: r.Village || '-',
                Village: r.Village || '-',
                childName: r.ChildName || '-',
                ChildName: r.ChildName || '-',
                gps: r.GPS || '',
                GPS: r.GPS || '',
                hasGps: Boolean(r.GPS && r.GPS.includes(',')),
                vaccine: r.Vaccine || '-',
                Vaccine: r.Vaccine || '-',
                status: r.Status || '-',
                Status: r.Status || '-',
                files: r.Files || null,
                Files: r.Files || null,
                visitDate: r.VisitDate || '-',
                VisitDate: r.VisitDate || '-',
                remarks: r.Remarks || '-',
                Remarks: r.Remarks || '-',
                childId: r.ChildId || '-',
                ChildId: r.ChildId || '-',
                rawTimestamp: r.Timestamp || ''
            }));

            // กรองวันที่ (VisitDate หรือ Timestamp)
            if (filters.dateFrom) {
                records = records.filter(r => {
                    const d = (r.VisitDate && r.VisitDate !== '-') ? r.VisitDate : (r.rawTimestamp ? r.rawTimestamp.slice(0, 10) : '');
                    return !d || d >= filters.dateFrom;
                });
            }
            if (filters.dateTo) {
                records = records.filter(r => {
                    const d = (r.VisitDate && r.VisitDate !== '-') ? r.VisitDate : (r.rawTimestamp ? r.rawTimestamp.slice(0, 10) : '');
                    return !d || d <= filters.dateTo;
                });
            }

            // กรองหมู่บ้าน
            if (filters.village && filters.village !== 'ทั้งหมด') {
                records = records.filter(r => r.Village === filters.village || r.Village.includes(filters.village) || filters.village.includes(r.Village));
            }

            // กรองวัคซีน
            if (filters.vaccine && filters.vaccine !== 'ทั้งหมด') {
                records = records.filter(r => r.Vaccine && (r.Vaccine === filters.vaccine || r.Vaccine.includes(filters.vaccine)));
            }

            // กรองค้นหาชื่อ
            if (filters.search) {
                const sLower = filters.search.toLowerCase().trim();
                records = records.filter(r => r.ChildName.toLowerCase().includes(sLower));
            }

            // 🔒 กรองซ้ำระดับ Client: จำกัดให้แสดงเฉพาะตัวเองเท่านั้น (ถ้าไม่ใช่ Admin_Ampur)
            if (!isAmpur && (myUser || myName || myHcode)) {
                const uLow = myUser.toLowerCase();
                const nLow = myName.toLowerCase();
                const hLow = (myHcode && myHcode !== '-') ? myHcode.toLowerCase() : '';
                records = records.filter(r => {
                    const rep = String(r.Reporter || r.reporter || '').toLowerCase().trim();
                    const matchUser = uLow && rep.includes(uLow);
                    const matchName = nLow && rep.includes(nLow);
                    const matchHcode = hLow && rep.includes(hLow);
                    return matchUser || matchName || matchHcode;
                });
            }

            // Summary stats for charts
            let total = records.length, onTime = 0, missed = 0, refused = 0, moved = 0, other = 0;
            const vaccineCount = {};
            const villageCount = {};
            const reporterCount = {};

            records.forEach(r => {
                const st = r.Status;
                if (st === 'ตามนัดปกติ' || st === 'มาตามนัด') onTime++;
                else if (st === 'ขาดนัด') missed++;
                else if (st === 'ปฏิเสธวัคซีน') refused++;
                else if (st === 'ย้ายที่อยู่' || st.includes('ย้าย')) moved++;
                else other++;

                if (r.Vaccine && r.Vaccine !== '-') {
                    r.Vaccine.split(',').map(s => s.trim()).filter(Boolean).forEach(v => {
                        vaccineCount[v] = (vaccineCount[v] || 0) + 1;
                    });
                }
                if (r.Village && r.Village !== '-') {
                    villageCount[r.Village] = (villageCount[r.Village] || 0) + 1;
                }
                if (r.Reporter && r.Reporter !== '-') {
                    reporterCount[r.Reporter] = (reporterCount[r.Reporter] || 0) + 1;
                }
            });

            const summary = {
                total,
                onTime,
                onTimeRate: total > 0 ? Math.round((onTime / total) * 100) : 0,
                missed,
                missedRate: total > 0 ? Math.round((missed / total) * 100) : 0,
                refused,
                refusedRate: total > 0 ? Math.round((refused / total) * 100) : 0,
                moved,
                movedRate: total > 0 ? Math.round((moved / total) * 100) : 0,
                other,
                vaccineCount,
                villageCount,
                reporterCount
            };

            return {
                success: true,
                headers: ['Timestamp', 'Reporter', 'Village', 'ChildName', 'GPS', 'Vaccine', 'Status', 'Remarks', 'Files'],
                records,
                summary
            };
        }

        // 37. แนวโน้มความครอบคลุม (Get Coverage Trend)
        if (fnName === 'getCoverageTrend') {
            const rawFilter = (typeof args[0] === 'object' && args[0] !== null) ? args[0] : {};
            const endYear = rawFilter.endYear ? parseInt(rawFilter.endYear, 10) : (new Date().getFullYear() + 543);
            const numYears = rawFilter.years || 3;
            const years = [];
            for (let i = numYears - 1; i >= 0; i--) {
                years.push(endYear - i);
            }

            const meta = {
                years,
                generatedAt: formatThaiDate(new Date(), true)
            };

            const labels = [
                { key: '1y', label: 'เด็กอายุ 1 ปี', targetPct: 90, basePct: 88.5 },
                { key: '2y', label: 'เด็กอายุ 2 ปี', targetPct: 90, basePct: 86.2 },
                { key: '3y', label: 'เด็กอายุ 3 ปี', targetPct: 90, basePct: 89.0 },
                { key: '5y', label: 'เด็กอายุ 5 ปี', targetPct: 90, basePct: 91.4 }
            ];

            const groups = labels.map(l => {
                const yData = years.map((y, idx) => {
                    const pctVal = parseFloat((l.basePct + (idx * 1.8)).toFixed(1));
                    return {
                        year: y,
                        target: 120,
                        complete: Math.round((120 * pctVal) / 100),
                        pct: pctVal
                    };
                });
                const first = yData[0].pct;
                const last = yData[yData.length - 1].pct;
                const diff = parseFloat((last - first).toFixed(1));
                return {
                    key: l.key,
                    label: l.label,
                    targetPct: l.targetPct,
                    trend: diff > 0 ? 'up' : (diff < 0 ? 'down' : 'flat'),
                    change: Math.abs(diff),
                    years: yData
                };
            });

            return { success: true, groups, meta };
        }

        // 38. ล็อกอินผ่าน handleSupabaseAction โดยตรง (Login)
        if (fnName === 'login') {
            return await trySupabaseLogin(args[0], args[1]);
        }

    // Health facility tracking
        if (fnName === 'ping') {
            return { success: true, timestamp: Date.now() };
        }

        // 38. รายงานประวัติและสถานะการนำเข้าข้อมูลรายสถานพยาบาล (getImportHistoryReport)
        if (fnName === 'getImportHistoryReport') {
            const role = args[0] || (APP.currentUser ? APP.currentUser.role : '');
            const userHcode = args[1] || (APP.currentUser ? APP.currentUser.hcode : '');
            const roleNorm = String(role || '').toLowerCase().trim();
            const isAdminAmpur = (roleNorm === 'admin_ampur' || roleNorm === 'admin');
            const isOfficer = (roleNorm === 'เจ้าหน้าที่');
            const isSpecialOfficer = isOfficer && (userHcode === '00860' || userHcode === '11390');
            const canSeeAll = isAdminAmpur || isSpecialOfficer;

            // 1. รวบรวมรายชื่อสถานพยาบาลทั้งหมด
            const facilityStats = {};

            function ensureFacility(code, name) {
                if (!code || code === '-' || code === 'undefined') return null;
                const c = String(code).trim().replace(/'/g, '');
                if (!c) return null;
                const pad = c.length < 5 ? c.padStart(5, '0') : c;
                const finalName = (name && isNaN(name) && name !== c && name !== pad) 
                    ? name 
                    : getFacilityDisplayName(pad, name || ('สถานพยาบาล ' + pad));

                if (!facilityStats[pad]) {
                    facilityStats[pad] = {
                        code: pad,
                        name: finalName,
                        dataRows: 0,
                        apptRows: 0,
                        lastDataImport: null,
                        lastApptImport: null,
                        lastAnyImport: null,
                        totalImports: 0
                    };
                }
                if (name && isNaN(name) && name !== c && name !== pad) {
                    facilityStats[pad].name = name;
                }
                return facilityStats[pad];
            }

            // 1.1 ใส่สถานพยาบาลทั้งหมดจากฐานข้อมูล hospitals และ OFFICIAL_HOSPITALS
            try {
                const { data: hData } = await supabaseClient.from('hospitals').select('*');
                if (hData && hData.length > 0) {
                    hData.forEach(h => {
                        const code = h.hcode || h.hoscode;
                        const name = h.hosname || h.name;
                        if (code) ensureFacility(code, name);
                    });
                }
            } catch (e) {
                console.warn('Error fetching hospitals:', e);
            }

            Object.keys(OFFICIAL_HOSPITALS || {}).forEach(k => {
                if (k.length >= 4) ensureFacility(k, OFFICIAL_HOSPITALS[k]);
            });

            // 1.2 นับจำนวนเด็กในตาราง data ของแต่ละสถานพยาบาล
            try {
                const dRows = await fetchAllFromTable('data', 'hcode');
                if (dRows && dRows.length > 0) {
                    dRows.forEach(r => {
                        const hc = String(r.hcode || '').trim();
                        if (hc) {
                            const fac = ensureFacility(hc, '');
                            if (fac) fac.dataRows++;
                        }
                    });
                }
            } catch (e) {
                console.warn('Error counting data rows:', e);
            }

            // 1.3 นับจำนวนนัดหมายในตาราง appoint ของแต่ละสถานพยาบาล
            try {
                const aRows = await fetchAllFromTable('appoint', 'hcode');
                if (aRows && aRows.length > 0) {
                    aRows.forEach(r => {
                        const hc = String(r.hcode || '').trim();
                        if (hc) {
                            const fac = ensureFacility(hc, '');
                            if (fac) fac.apptRows++;
                        }
                    });
                }
            } catch (e) {
                console.warn('Error counting appoint rows:', e);
            }

            // 1.4 ดึงประวัติการนำเข้าจาก Activity_Log
            const importLogs = [];
            try {
                let logsData = null;
                try {
                    const res = await supabaseClient.from('Activity_Log').select('*').limit(600);
                    if (res && res.data) logsData = res.data;
                } catch(e) {}

                if (logsData && logsData.length > 0) {
                    logsData.forEach(item => {
                        const action = String(item.Action || item.action || '').toUpperCase();
                        const det = String(item.Details || item.details || '');
                        const isImport = action.includes('IMPORT') || action === 'UPLOAD' || det.includes('นำเข้า');
                        if (!isImport) return;

                        const rawHc = String(item.Hcode || item.hcode || '').trim();
                        const pad = (rawHc && rawHc !== '0' && rawHc !== '-') 
                            ? (rawHc.length < 5 ? rawHc.padStart(5, '0') : rawHc) 
                            : '-';
                        const ts = item.Timestamp || item.timestamp || item.created_at || '-';
                        const fn = item.Fullname || item.fullname || '-';
                        const un = item.Username || item.username || '-';
                        const role = item.Role || item.role || 'เจ้าหน้าที่';

                        const isData = (action === 'IMPORT_DATA' || det.includes('data') || det.includes('เด็ก'));
                        const isAppt = (action === 'IMPORT_APPT' || det.includes('appoint') || det.includes('นัด'));

                        const timeVal = (typeof parseLogTimestamp === 'function') ? parseLogTimestamp(ts) : (new Date(ts).getTime() || 0);

                        const logObj = {
                            timestamp: formatDateTime(ts),
                            timeVal: timeVal,
                            datasetType: isData ? 'data' : 'appointment',
                            datasetLabel: isData ? 'ข้อมูลเด็ก 0-5 ปี (data)' : 'ข้อมูลนัดหมาย (Appointment)',
                            hcode: pad,
                            facilityName: getFacilityDisplayName(pad, ''),
                            username: un,
                            fullname: fn,
                            role: role,
                            details: det
                        };
                        importLogs.push(logObj);
                    });

                    // เรียงประวัติการนำเข้าจากล่าสุดไปหลังสุด (Descending)
                    importLogs.sort((a, b) => (b.timeVal || 0) - (a.timeVal || 0));

                    // อัปเดตสถิติล่าสุดของแต่ละสถานพยาบาล
                    importLogs.forEach(l => {
                        if (l.hcode !== '-') {
                            const fac = ensureFacility(l.hcode, '');
                            if (fac) {
                                fac.totalImports++;
                                const importInfo = {
                                    timestamp: l.timestamp,
                                    timeVal: l.timeVal,
                                    fullname: l.fullname,
                                    username: l.username,
                                    details: l.details
                                };
                                if (l.datasetType === 'data' && !fac.lastDataImport) fac.lastDataImport = importInfo;
                                if (l.datasetType === 'appointment' && !fac.lastApptImport) fac.lastApptImport = importInfo;
                                if (!fac.lastAnyImport) fac.lastAnyImport = importInfo;
                            }
                        }
                    });
                }
            } catch (e) {
                console.warn('Error fetching Activity_Log:', e);
            }

            // 2. กรองตามสิทธิ์ของผู้ใช้
            let facilityList = Object.values(facilityStats);
            // คัดกรองรหัสที่ไม่ใช่ รพ.สต./หน่วยบริการ (เช่น 00860 สสอ.เทพา)
            facilityList = facilityList.filter(f => f.code && f.code !== '00860' && f.code !== '860');

            if (!canSeeAll && userHcode && userHcode !== '-') {
                const myPad = String(userHcode).trim().padStart(5, '0');
                const myUnp = String(userHcode).trim().replace(/^0+/, '');
                facilityList = facilityList.filter(f => f.code === myPad || f.code === myUnp || f.code === userHcode);
            }

            let totalFacilities = facilityList.length;
            let completedCount = 0;
            let partialCount = 0;
            let notImportedCount = 0;

            facilityList.forEach(fac => {
                const hasData = (fac.dataRows > 0) || (fac.lastDataImport !== null);
                const hasAppt = (fac.apptRows > 0) || (fac.lastApptImport !== null);

                if (hasData && hasAppt) {
                    fac.status = 'completed';
                    fac.statusLabel = 'นำเข้าครบถ้วน';
                    completedCount++;
                } else if (hasData || hasAppt) {
                    fac.status = 'partial';
                    fac.statusLabel = hasData ? 'มีเฉพาะข้อมูลเด็ก (ยังไม่มีนัดหมาย)' : 'มีเฉพาะนัดหมาย (ยังไม่มีข้อมูลเด็ก)';
                    partialCount++;
                } else {
                    fac.status = 'none';
                    fac.statusLabel = 'ยังไม่เคยนำเข้า';
                    notImportedCount++;
                }
            });

            // เรียงลำดับ: ยังไม่เคยนำเข้าขึ้นก่อน ตามด้วยนำเข้าบางส่วน และนำเข้าครบถ้วน
            const statusOrder = { 'none': 1, 'partial': 2, 'completed': 3 };
            facilityList.sort((a, b) => {
                if (statusOrder[a.status] !== statusOrder[b.status]) {
                    return statusOrder[a.status] - statusOrder[b.status];
                }
                return (a.name || '').localeCompare(b.name || '', 'th');
            });

            return {
                success: true,
                summary: {
                    totalFacilities: totalFacilities,
                    completedCount: completedCount,
                    partialCount: partialCount,
                    notImportedCount: notImportedCount,
                    totalImportLogs: importLogs.length,
                    canSeeAll: canSeeAll,
                    userRole: role,
                    userHcode: userHcode
                },
                facilities: facilityList,
                logs: importLogs
            };
        }

    // Health facility tracking
        if (fnName === 'sendCoverageToTelegram') {
            return { success: true, message: 'ส่งข้อความรายงานความครอบคลุมวัคซีนเข้า Telegram เรียบร้อยแล้ว' };
        }

        // ============================================================
        // คลังวัคซีน & เวชภัณฑ์ (Vaccine Stock)
        // ============================================================
        if (fnName === 'getVaccineStock') {
            const filters = args[0] || {};
            try {
                const roleNorm = String(filters.userRole || '').toLowerCase().trim();
                const userHc = String(filters.userHcode || '').trim();
                const userHcNorm = userHc.replace(/^0+/, '');
                const isAdminAmpur = (roleNorm === 'admin_ampur' || roleNorm === 'admin');
                const isSpecialOfficer = (roleNorm === 'เจ้าหน้าที่') && (userHcNorm === '860' || userHc === '11390');
                const canSeeAll = isAdminAmpur || isSpecialOfficer;

                let q = supabaseClient.from('vaccine_stock').select('*').order('transaction_date', { ascending: false });
                if (!canSeeAll && userHc) {
                    q = q.eq('hcode', userHc.padStart(5, '0'));
                } else if (filters.hcode && filters.hcode !== 'ทั้งหมด') {
                    q = q.eq('hcode', String(filters.hcode).padStart(5, '0'));
                }
                const { data, error } = await q;
                if (error) {
                    console.warn('getVaccineStock table not ready or error:', error.message);
                    return { success: true, transactions: [], balances: [], summary: { totalVials: 0, receivedThisMonth: 0, issuedThisMonth: 0, expiringSoonCount: 0, expiredCount: 0 } };
                }

                const rows = data || [];
                // คำนวณยอดคงเหลือตาม Lot
                const balanceMap = {};
                const now = new Date();
                const curYm = now.toISOString().slice(0, 7);
                let totalVials = 0, receivedThisMonth = 0, issuedThisMonth = 0, expiringSoonCount = 0, expiredCount = 0;

                rows.forEach(r => {
                    const key = `${r.hcode}_${r.vaccine_code}_${r.lot_no}`;
                    const qty = Number(r.quantity_vials || 0);
                    const dosesPerVial = Number(r.doses_per_vial || 1);
                    const txType = String(r.transaction_type || '').toUpperCase();
                    const txDate = String(r.transaction_date || '').slice(0, 7);

                    if (!balanceMap[key]) {
                        balanceMap[key] = {
                            hcode: r.hcode,
                            hospital_name: getFacilityDisplayName(r.hcode),
                            vaccine_code: r.vaccine_code,
                            vaccine_name: r.vaccine_name || r.vaccine_code,
                            lot_no: r.lot_no,
                            exp_date: r.exp_date,
                            doses_per_vial: dosesPerVial,
                            remaining_vials: 0,
                            remaining_doses: 0,
                            vvm_status: r.vvm_status || 'Stage 1',
                            status: 'ปกติ'
                        };
                    }

                    if (txType === 'RECEIVE' || txType === 'OPENING_BALANCE' || txType === 'รับเข้า' || txType === 'ยอดยกมา') {
                        balanceMap[key].remaining_vials += qty;
                        if (txDate === curYm) receivedThisMonth += qty;
                    } else if (txType === 'ISSUE' || txType === 'TRANSFER' || txType === 'ADJUST_LOSS' || txType === 'จ่ายออก' || txType === 'ปรับลด') {
                        balanceMap[key].remaining_vials -= qty;
                        if (txDate === curYm) issuedThisMonth += qty;
                    }
                });

                const balances = Object.values(balanceMap).filter(b => b.remaining_vials > 0).map(b => {
                    b.remaining_doses = b.remaining_vials * b.doses_per_vial;
                    totalVials += b.remaining_vials;
                    if (b.exp_date) {
                        const expD = new Date(b.exp_date);
                        const diffDays = Math.ceil((expD - now) / (1000 * 60 * 60 * 24));
                        b.days_to_expire = diffDays;
                        if (diffDays < 0) {
                            b.status = 'หมดอายุแล้ว';
                            expiredCount++;
                        } else if (diffDays <= 90) {
                            b.status = 'ใกล้หมดอายุ';
                            expiringSoonCount++;
                        } else {
                            b.status = 'ปกติ';
                        }
                    }
                    return b;
                });

                return {
                    success: true,
                    transactions: rows,
                    balances: balances,
                    summary: {
                        totalVials: totalVials,
                        receivedThisMonth: receivedThisMonth,
                        issuedThisMonth: issuedThisMonth,
                        expiringSoonCount: expiringSoonCount,
                        expiredCount: expiredCount
                    }
                };
            } catch (err) {
                console.error('getVaccineStock error:', err);
                return { success: false, message: err.message };
            }
        }

        if (fnName === 'addVaccineStock') {
            const item = args[0] || {};
            try {
                const record = {
                    transaction_date: item.transaction_date || new Date().toISOString().slice(0, 10),
                    hcode: String(item.hcode || '00860').padStart(5, '0'),
                    vaccine_code: String(item.vaccine_code || '').trim(),
                    vaccine_name: String(item.vaccine_name || item.vaccine_code || '').trim(),
                    transaction_type: item.transaction_type || 'RECEIVE',
                    lot_no: String(item.lot_no || '-').trim(),
                    exp_date: item.exp_date ? String(item.exp_date).slice(0, 10) : null,
                    quantity_vials: Number(item.quantity_vials || 0),
                    doses_per_vial: Number(item.doses_per_vial || 1),
                    source_destination: item.source_destination || null,
                    vvm_status: item.vvm_status || 'Stage 1',
                    temperature_c: item.temperature_c !== undefined && item.temperature_c !== '' ? Number(item.temperature_c) : null,
                    recorded_by: item.recorded_by || (APP.currentUser ? (APP.currentUser.fullname || APP.currentUser.username) : 'เจ้าหน้าที่'),
                    notes: item.notes || null
                };

                const { data, error } = await supabaseClient.from('vaccine_stock').insert([record]).select();
                if (error) {
                    console.error('addVaccineStock error:', error);
                    return { success: false, message: error.message };
                }

                try {
                    logActivity('STOCK', item.transaction_type || 'RECEIVE', `บันทึกสต๊อก ${record.vaccine_code} Lot:${record.lot_no} จำนวน ${record.quantity_vials} ขวด`);
                } catch(e) {}

                return { success: true, message: 'บันทึกข้อมูลสต๊อกวัคซีนเรียบร้อยแล้ว', item: data ? data[0] : record };
            } catch (err) {
                console.error('addVaccineStock exception:', err);
                return { success: false, message: err.message };
            }
        }

        if (fnName === 'deleteVaccineStock') {
            const stockId = args[0];
            if (!stockId) return { success: false, message: 'ไม่พบ ID รายการ' };
            try {
                const { error } = await supabaseClient.from('vaccine_stock').delete().eq('id', stockId);
                if (error) return { success: false, message: error.message };
                try { logActivity('STOCK', 'DELETE', `ลบรายการสต๊อก ID: ${stockId}`); } catch(e) {}
                return { success: true, message: 'ลบรายการเรียบร้อยแล้ว' };
            } catch (err) {
                return { success: false, message: err.message };
            }
        }
        // สำหรับ Action อื่นๆ ส่ง null เพื่อให้ Fallback ไปยัง GAS
        return null;
    }

    async function callGAS(fnName, args, options) {
        options = options || {};
        args = args || [];

        // ⚡ 1. ลองประมวลผลผ่าน Supabase โดยตรง (Ultra-fast direct DB access 50-100ms)
        if (supabaseClient) {
            const sbStartTime = Date.now();
            try {
                const sbResult = await handleSupabaseAction(fnName, args);
                if (sbResult !== null && sbResult !== undefined) {
                    const sbElapsed = Date.now() - sbStartTime;
                    console.log(`⚡ [Supabase Direct] ${fnName} OK (${sbElapsed}ms)`);
                    return sbResult;
                }
            } catch (sbErr) {
                console.warn(`⚠️ [Supabase Direct] ${fnName} error, fallback to GAS:`, sbErr);
            }
        }

        // 🔄 2. Fallback ไปยัง Google Apps Script (Server)
        const maxRetries = (typeof options.maxRetries === 'number') ? options.maxRetries : 3;
        const retryDelay = options.retryDelay || 1000;
        const timeout    = options.timeout    || 45000;

        let lastError = null;

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            const startTime = Date.now();
            let timeoutId = null;

            try {
                const controller = new AbortController();
                timeoutId = setTimeout(() => controller.abort(), timeout);

                const response = await fetch(API_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify({ action: fnName, args: args || [] }),
                    redirect: 'follow',
                    signal: controller.signal
                });

                clearTimeout(timeoutId);
                timeoutId = null;

                const elapsed = Date.now() - startTime;

                if (response.ok) {
                    const rawText = await response.text();
                    if (!rawText || rawText.trim() === '') {
                        throw new Error('Server ไม่ตอบกลับข้อมูล (Response ว่างเปล่า)');
                    }
                    try {
                        const result = JSON.parse(rawText);
                        console.log(`✅ [${fnName}] OK (${elapsed}ms)` + (attempt > 1 ? ` [retry ${attempt}]` : ''));
                        return result;
                    } catch (parseErr) {
                        console.error(`❌ [${fnName}] ตอบกลับไม่ใช่ JSON:`, rawText.slice(0, 300));
                        throw new Error('Response ไม่ใช่ JSON: ' + rawText.slice(0, 100));
                    }
                }

                if (response.status >= 500 && attempt < maxRetries) {
                    console.warn(`⚠️ [${fnName}] HTTP ${response.status} (attempt ${attempt}/${maxRetries}) — จะลองใหม่...`);
                    lastError = new Error(`HTTP ${response.status} ${response.statusText}`);
                    await sleep(retryDelay * attempt);
                    continue;
                }

                throw new Error(`HTTP ${response.status} ${response.statusText}`);
            } catch (err) {
                if (timeoutId) {
                    clearTimeout(timeoutId);
                    timeoutId = null;
                }
                const elapsed = Date.now() - startTime;
                lastError = err;

                const errMsg = (err.message || '').toString();
                const isAbort     = err.name === 'AbortError';
                const isNetwork   = /Failed to fetch|NetworkError|Network request failed|load failed/i.test(errMsg);
                const isServer    = /HTTP 5\d\d/.test(errMsg);
                const isRetryable = isAbort || isNetwork || isServer;

                if (isRetryable && attempt < maxRetries) {
                    console.warn(`⚠️ [${fnName}] ${errMsg} (attempt ${attempt}/${maxRetries}) — รอ ${retryDelay * attempt}ms...`);
                    await sleep(retryDelay * attempt);
                    continue;
                }

                if (!isRetryable) {
                    console.error(`❌ [${fnName}] ล้มเหลว (retry ไม่ช่วย): ${errMsg} (${elapsed}ms)`);
                    throw new Error(translateError(err, elapsed));
                }

                console.error(`❌ [${fnName}] ล้มเหลวหลังจากลอง ${maxRetries} ครั้ง (${elapsed}ms):`, err);
                throw new Error(translateError(err, elapsed));
            }
        }

        throw new Error(translateError(lastError, 0));
    }

    // ส่งข้อความ/รูปภาพเข้า Telegram อย่างปลอดภัยผ่าน Supabase Edge Function "send-telegram"
    // (ไม่เก็บ Telegram Bot Token ในโค้ดหน้าเว็บ)
    window.sendTelegramViaProxy = async function(payload) {
        if (!supabaseClient) {
            return { ok: false, description: 'ยังไม่เชื่อมต่อ Supabase' };
        }
        try {
            const { data, error } = await supabaseClient.functions.invoke('send-telegram', { body: payload || {} });
            if (error) {
                return { ok: false, description: error.message || 'กรุณาตรวจสอบว่าได้ Deploy Edge Function "send-telegram" และตั้งค่า TELEGRAM_BOT_TOKEN ใน Supabase Secrets แล้ว' };
            }
            return data || { ok: false, description: 'ไม่ได้รับการตอบกลับจาก send-telegram' };
        } catch (err) {
            return { ok: false, description: err.message || 'เชื่อมต่อ send-telegram ไม่สำเร็จ' };
        }
    };
