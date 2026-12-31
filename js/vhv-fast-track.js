
    /* ============================================================
       VHV FAST-TRACK: อสม. บันทึกผลติดตามแบบรวดเร็วบนมือถือ
       ============================================================ */
    async function loadVhvFastTrackPage() {
        const page = document.getElementById('vhvFastTrackPage');
        page.classList.add('active');
        showLoading();

        try {
            // ตรวจสอบสิทธิ์ผู้ใช้งาน
            const isAmpur = isAdminAmpurUser() || isSpecialOfficerUser();
            const userRole = APP.currentUser.role || 'เจ้าหน้าที่';
            const userHcode = APP.currentUser.hcode || APP.currentUser.facility || '';
            const userVillage = (APP.currentUser.village && APP.currentUser.village !== '-') ? APP.currentUser.village.trim() : '';
            const isVHV = (userRole === 'อสม.' || userRole === 'VHV' || (!isAdminAmpurUser() && !isAdminHOSUser() && userRole !== 'เจ้าหน้าที่'));

            // ✅ ดึงรายชื่อหมู่บ้านเฉพาะของสถานพยาบาลที่รับผิดชอบ
            const vRes = await callGAS('getVillages', [userRole, userHcode]);
            let villages = (vRes.success ? vRes.villages : []).map(v => v.name || v.village_name || v);

            // ถ้าเป็น อสม. และมีหมู่บ้านประจำตัว ให้กรองให้เหลือเฉพาะหมู่บ้านตนเอง (เทียบเลขหมู่แบบตรงตัว)
            if (isVHV && userVillage) {
                const uDigits = String(userVillage).replace(/\D/g, '').replace(/^0+/, '');
                const matched = villages.filter(v => {
                    const vDigits = String(v).replace(/\D/g, '').replace(/^0+/, '');
                    if (uDigits && vDigits) return vDigits === uDigits;
                    return v === userVillage;
                });
                villages = matched.length > 0 ? matched : [userVillage];
            }

            // บันทึกหมู่บ้านที่ได้รับอนุญาตไว้ใน global scope เพื่อใช้ตรวจสอบสิทธิ์ในฟังก์ชันอื่น
            window._currentAllowedVillages = villages;

            // ค่าเริ่มต้น URL param (เปิดจากลิงก์เฉพาะหมู่บ้าน)
            const urlParams = new URLSearchParams(window.location.search);
            const presetMoo = urlParams.get('moo') || userVillage || (villages.length > 0 ? villages[0] : '');

            hideLoading();

            const villageOpts = villages.map(v =>
                `<option value="${esc(v)}" ${v === presetMoo ? 'selected' : ''}>${esc(v)}</option>`
            ).join('');

            // ปิดการเปลี่ยนหมู่บ้านหากเป็น อสม. ที่มีหมู่บ้านประจำตัว
            const isMooDisabled = isVHV && userVillage ? 'disabled style="background:#f1f5f9; cursor:not-allowed; flex:1; padding:10px; border-radius:8px; border:1px solid #d1d5db; font-size:14px;"' : 'style="flex:1; padding:10px; border-radius:8px; border:1px solid #d1d5db; font-size:14px;"';

            page.innerHTML = `
            <div class="page-title"><i class="fas fa-mobile-alt"></i> อสม. บันทึกผลติดตามวัคซีน</div>
            <div style="max-width:520px; margin:0 auto; padding:0 8px 80px;">

              <!-- SHARE LINK BOX (เจ้าหน้าที่เท่านั้น) -->
              ${!isVHV ? `
              <div class="section-card" style="background:#f0fdf4; border:1px solid #bbf7d0; margin-bottom:16px;">
                <h4 style="color:#16a34a; margin-bottom:8px;"><i class="fas fa-share-alt"></i> ลิงก์เปิดบนมือถือ อสม. (ในเขตสถานพยาบาล)</h4>
                <p style="font-size:13px; color:#374151; margin-bottom:10px;">คัดลอกลิงก์ส่งให้ อสม. แต่ละหมู่บ้าน — เปิดแล้วล็อกอินด้วยบัญชี อสม. ได้เลย</p>
                <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                  <select id="linkMooSelect" style="flex:1; min-width:160px; padding:8px; border-radius:8px; border:1px solid #d1d5db;">
                    <option value="">-- เลือกหมู่บ้าน --</option>
                    ${villageOpts}
                  </select>
                  <button onclick="copyVhvLink()" style="background:#16a34a; color:#fff; border:none; padding:9px 16px; border-radius:8px; cursor:pointer; font-size:13px; font-weight:600; white-space:nowrap;">
                    <i class="fas fa-copy"></i> คัดลอกลิงก์
                  </button>
                </div>
                <div id="vhvLinkDisplay" style="margin-top:8px; font-size:12px; color:#6b7280; word-break:break-all;"></div>
              </div>` : ''}

              <!-- STEP 1: ค้นหาเด็ก -->
              <div class="section-card">
                <h4 style="margin-bottom:12px;"><i class="fas fa-search" style="color:#0284c7;"></i> ค้นหาเด็กที่ต้องติดตาม</h4>
                <div style="display:flex; gap:8px; margin-bottom:10px;">
                  <select id="ft_moo" ${isMooDisabled}>
                    ${!isVHV || !userVillage ? '<option value="">-- ทุกหมู่บ้านในเขตรับผิดชอบ --</option>' : ''}
                    ${villageOpts}
                  </select>
                </div>
                <div style="display:flex; gap:8px;">
                  <input id="ft_search" type="text" placeholder="ชื่อ-สกุล / เลขบัตร / HN"
                    style="flex:1; padding:10px 14px; border-radius:8px; border:1px solid #d1d5db; font-size:14px;">
                  <button onclick="doFastTrackSearch()" style="background:#0284c7; color:#fff; border:none; padding:10px 16px; border-radius:8px; cursor:pointer; font-size:14px;">
                    <i class="fas fa-search"></i>
                  </button>
                </div>
                <div id="ft_searchResult" style="margin-top:12px;"></div>
              </div>

              <!-- STEP 2: บันทึกผล (ซ่อนจนกว่าจะเลือกเด็ก) -->
              <div id="ft_recordCard" style="display:none;">
                <div class="section-card" style="border:2px solid #0284c7;">
                  <div id="ft_childInfo" style="background:#f0f9ff; border-radius:8px; padding:12px; margin-bottom:14px; font-size:14px; line-height:1.8;"></div>

                  <!-- ปุ่มสถานะ Fast-Tap -->
                  <h4 style="margin-bottom:10px; font-size:14px; color:#374151;"><i class="fas fa-hand-pointer" style="color:#f59e0b;"></i> เลือกผลการติดตาม</h4>
                  <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:14px;">
                    <button class="ft-status-btn" data-status="ฉีดแล้วที่อื่น"
                      onclick="selectFastStatus(this)"
                      style="padding:14px 8px; border-radius:10px; border:2px solid #d1fae5; background:#f0fdf4; color:#15803d; font-size:14px; font-weight:700; cursor:pointer; transition:all 0.2s;">
                      <i class="fas fa-check-circle" style="display:block; font-size:22px; margin-bottom:4px;"></i>
                      ฉีดแล้วที่อื่น
                    </button>
                    <button class="ft-status-btn" data-status="นัดมา รพ.สต."
                      onclick="selectFastStatus(this)"
                      style="padding:14px 8px; border-radius:10px; border:2px solid #bfdbfe; background:#eff6ff; color:#1d4ed8; font-size:14px; font-weight:700; cursor:pointer; transition:all 0.2s;">
                      <i class="fas fa-calendar-plus" style="display:block; font-size:22px; margin-bottom:4px;"></i>
                      นัดมา รพ.สต.
                    </button>
                    <button class="ft-status-btn" data-status="ปฏิเสธวัคซีน"
                      onclick="selectFastStatus(this)"
                      style="padding:14px 8px; border-radius:10px; border:2px solid #fee2e2; background:#fef2f2; color:#dc2626; font-size:14px; font-weight:700; cursor:pointer; transition:all 0.2s;">
                      <i class="fas fa-times-circle" style="display:block; font-size:22px; margin-bottom:4px;"></i>
                      ปฏิเสธวัคซีน
                    </button>
                    <button class="ft-status-btn" data-status="ย้ายที่อยู่"
                      onclick="selectFastStatus(this)"
                      style="padding:14px 8px; border-radius:10px; border:2px solid #fde68a; background:#fffbeb; color:#92400e; font-size:14px; font-weight:700; cursor:pointer; transition:all 0.2s;">
                      <i class="fas fa-truck-moving" style="display:block; font-size:22px; margin-bottom:4px;"></i>
                      ย้ายที่อยู่
                    </button>
                  </div>
                  <input type="hidden" id="ft_selectedStatus">

                  <!-- รายละเอียดเพิ่มเติมตามสถานะ -->
                  <div id="ft_extraFields" style="display:none; margin-bottom:12px;"></div>

                  <input type="text" id="ft_vhvName" placeholder="ชื่อ อสม. ผู้บันทึก"
                    value="${esc(APP.currentUser.fullname || APP.currentUser.name || '')}"
                    ${isVHV ? 'readonly style="width:100%; padding:10px 14px; border-radius:8px; border:1px solid #d1d5db; font-size:14px; margin-bottom:10px; box-sizing:border-box; background:#f1f5f9; cursor:not-allowed;"' : 'style="width:100%; padding:10px 14px; border-radius:8px; border:1px solid #d1d5db; font-size:14px; margin-bottom:10px; box-sizing:border-box;"'}>
                  <textarea id="ft_remark" rows="2" placeholder="หมายเหตุเพิ่มเติม (ไม่บังคับ)"
                    style="width:100%; padding:10px 14px; border-radius:8px; border:1px solid #d1d5db; font-size:14px; resize:vertical; box-sizing:border-box;"></textarea>

                  <button onclick="submitFastTrack()"
                    style="width:100%; margin-top:12px; background:linear-gradient(135deg,#0284c7,#0369a1); color:#fff; border:none; padding:14px; border-radius:10px; font-size:16px; font-weight:700; cursor:pointer; box-shadow:0 2px 8px rgba(2,132,199,0.4);">
                    <i class="fas fa-paper-plane"></i> บันทึกผลการติดตาม
                  </button>
                </div>
              </div>

              <!-- ประวัติที่บันทึกวันนี้ -->
              <div class="section-card" style="margin-top:0;">
                <h4 style="margin-bottom:10px; font-size:14px;"><i class="fas fa-history" style="color:#7c3aed;"></i> บันทึกของวันนี้ (เฉพาะเขตรับผิดชอบ)</h4>
                <div id="ft_todayLog" style="font-size:13px; color:#6b7280;">กำลังโหลด...</div>
              </div>

            </div>`;

            // โหลดประวัติวันนี้
            loadFastTrackTodayLog();

        } catch(err) {
            hideLoading();
            page.innerHTML = `<div class="error-message">เกิดข้อผิดพลาด: ${esc(err.message)}</div>`;
        }
    }

    window.copyVhvLink = function() {
        const moo = document.getElementById('linkMooSelect').value;
        if (!moo) return Swal.fire('แจ้งเตือน', 'กรุณาเลือกหมู่บ้านก่อน', 'warning');
        const base = window.location.href.split('?')[0].split('#')[0];
        const link = `${base}?moo=${encodeURIComponent(moo)}#vhvFastTrack`;
        navigator.clipboard.writeText(link).then(() => {
            document.getElementById('vhvLinkDisplay').textContent = '✅ คัดลอกแล้ว: ' + link;
            Swal.fire({ icon: 'success', title: 'คัดลอกลิงก์แล้ว', text: `ลิงก์สำหรับ ${moo}`, timer: 2000, showConfirmButton: false });
        });
    };

    let _ftSelectedChild = null;

    function extractMooDigits(val) {
        const s = String(val || '').trim();
        if (!s || s === '-') return '';
        const m = s.match(/^(?:หมู่ที่|หมู่|ม\.)?\s*0*(\d+)/i);
        if (m) return m[1];
        const m2 = s.match(/(?:หมู่ที่|หมู่|ม\.)\s*0*(\d+)/i);
        if (m2) return m2[1];
        if (/^\d+$/.test(s)) return s.replace(/^0+/, '') || '0';
        return '';
    }

    function isSameVillageAndArea(c, userHcode, userVillage, userSubdist, allowedVillages) {
        const uHcodeNorm = String(userHcode || '').trim().replace(/^0+/, '');
        const cHcode = String(c.hcode || '').trim();
        const cHcodeNorm = cHcode.replace(/^0+/, '');
        if (uHcodeNorm && uHcodeNorm !== '-' && cHcodeNorm && cHcodeNorm !== '-') {
            if (cHcodeNorm !== uHcodeNorm) return false;
        }

        const uSubNorm = String(userSubdist || '').replace(/^(ต\.|ตำบล)\s*/i, '').trim();
        const cSubNorm = String(c.subdistrict || c.subdistname || '').replace(/^(ต\.|ตำบล)\s*/i, '').trim();
        if (uSubNorm && uSubNorm !== '-' && cSubNorm && cSubNorm !== '-') {
            if (cSubNorm !== uSubNorm && !cSubNorm.includes(uSubNorm) && !uSubNorm.includes(cSubNorm)) return false;
        }

        const uMooDigits = extractMooDigits(userVillage);
        const cMooDigits = extractMooDigits(c.village || c.moo || '');
        const cVillName = String(c.villageName || c.villname || '').trim();
        const cVillNameDigits = extractMooDigits(cVillName);

        if (userVillage) {
            if (uMooDigits) {
                if (cMooDigits && cMooDigits === uMooDigits) return true;
                if (cVillNameDigits && cVillNameDigits === uMooDigits) return true;
                return false;
            }
            return cVillName === userVillage || cVillName.includes(userVillage) || userVillage.includes(cVillName);
        }

        if (allowedVillages && allowedVillages.length > 0) {
            return allowedVillages.some(v => {
                const vDigits = extractMooDigits(v);
                if (vDigits && cMooDigits) return vDigits === cMooDigits;
                return v === cVillName || (cVillName && (cVillName.includes(v) || v.includes(cVillName)));
            });
        }
        return true;
    }

    window.doFastTrackSearch = async function() {
        const moo = document.getElementById('ft_moo') ? document.getElementById('ft_moo').value.trim() : '';
        const q   = document.getElementById('ft_search') ? document.getElementById('ft_search').value.trim() : '';
        const el  = document.getElementById('ft_searchResult');
        if (!q && !moo) {
            return Swal.fire('แจ้งเตือน', 'กรุณาเลือกหมู่บ้านหรือพิมพ์ชื่อเด็กเพื่อค้นหา', 'warning');
        }
        el.innerHTML = '<div style="color:#6b7280; font-size:13px; padding:10px 0;"><i class="fas fa-spinner fa-spin"></i> กำลังค้นหาข้อมูล...</div>';
        
        try {
            const isAmpur = isAdminAmpurUser() || isSpecialOfficerUser();
            const userRole = APP.currentUser.role || 'เจ้าหน้าที่';
            const userHcode = APP.currentUser.hcode || '';
            const userVillage = (APP.currentUser.village && APP.currentUser.village !== '-') ? APP.currentUser.village.trim() : '';
            const userSubdist = (APP.currentUser.subdistrict && APP.currentUser.subdistrict !== '-') ? APP.currentUser.subdistrict.trim() : '';
            const isVHV = (userRole === 'อสม.' || userRole === 'VHV' || (!isAdminAmpurUser() && !isAdminHOSUser() && userRole !== 'เจ้าหน้าที่'));
            const allowedVillages = window._currentAllowedVillages || [];

            let results = [];
            if (q) {
                // ค้นหาจากข้อมูลเด็กในพื้นที่/ทั้งหมดอย่างแม่นยำ
                const sRes = await callGAS('searchChild', [q]);
                results = (sRes && sRes.success) ? (sRes.children || []) : [];
                if (moo && results.length > 0) {
                    const selMooDigits = extractMooDigits(moo);
                    results = results.filter(c => {
                        const vName = String(c.villageName || c.villname || '').trim();
                        const vMooDigits = extractMooDigits(c.village || c.moo || '');
                        if (selMooDigits && vMooDigits) return vMooDigits === selMooDigits;
                        return vName === moo || vName.includes(moo) || moo.includes(vName);
                    });
                }
            } else if (moo) {
                // กรณีเลือกเฉพาะหมู่บ้าน ดึงรายชื่อเด็กในหมู่บ้านนั้น (กรอง hcode ด้วยหากไม่ใช่ระดับอำเภอ)
                const allData = await fetchAllFromTable('data', '*', !isAmpur && userHcode && userHcode !== '-' ? (qb => {
                    const unp = userHcode.replace(/^0+/, '');
                    const pad = userHcode.padStart(5, '0');
                    return qb.or(`hcode.eq.${userHcode},hcode.eq.${unp},hcode.eq.${pad}`);
                }) : null);
                const selMooDigits = extractMooDigits(moo);
                results = (allData || []).filter(c => {
                    const vName = String(c.villname || c.villageName || '').trim();
                    const vMooDigits = extractMooDigits(c.moo || c.village || '');
                    if (selMooDigits && vMooDigits) return vMooDigits === selMooDigits;
                    return vName === moo || vName.includes(moo) || moo.includes(vName);
                });
            }

            // ✅ กรองความปลอดภัย: แสดงเฉพาะเด็กในสถานพยาบาล ตำบล และหมู่บ้านที่ตนเองรับผิดชอบ
            if (!isAmpur) {
                results = results.filter(c => {
                    if (isVHV && userVillage) {
                        return isSameVillageAndArea(c, userHcode, userVillage, userSubdist, allowedVillages);
                    }
                    return isSameVillageAndArea(c, userHcode, '', userSubdist, allowedVillages);
                });
            }

            if (!results || !results.length) {
                el.innerHTML = '<div style="color:#dc2626; padding:10px; font-size:13px; background:#fef2f2; border-radius:8px; border:1px solid #fee2e2;"><i class="fas fa-exclamation-circle"></i> ไม่พบข้อมูลเด็กตามเงื่อนไขที่ค้นหา (หรือเด็กอยู่นอกเขตรับผิดชอบ)</div>';
                return;
            }

            el._results = results;
            el.innerHTML = results.slice(0, 30).map((c, i) => {
                const name = c.fullname || c.childName || '-';
                const age  = c.age || calcAge(c.birthDate || c.DOB);
                const vill = c.villageName || c.villname || (c.village ? 'หมู่ ' + c.village : '') || (c.moo ? 'หมู่ ' + c.moo : '-');
                const hn   = c.hn || c.HN || '-';
                return `
                <div onclick="selectFastChild(${i})" data-idx="${i}"
                  style="padding:10px 12px; border-radius:8px; background:#f8fafc; border:1px solid #e2e8f0; margin-bottom:6px; cursor:pointer; transition:all 0.2s;"
                  onmouseover="this.style.background='#e0f2fe'; this.style.borderColor='#bae6fd';" 
                  onmouseout="this.style.background='#f8fafc'; this.style.borderColor='#e2e8f0';">
                  <div style="font-weight:700; font-size:14px; color:#0f172a;">👶 ${esc(name)}</div>
                  <div style="font-size:12px; color:#64748b; margin-top:2px;">
                    อายุ: <b>${age}</b> &nbsp;|&nbsp; ${esc(vill)} &nbsp;|&nbsp; HN: ${esc(hn)}
                  </div>
                </div>`;
            }).join('');
        } catch(err) {
            console.error('doFastTrackSearch error:', err);
            el.innerHTML = `<div style="color:#dc2626; font-size:13px; padding:8px;">ผิดพลาด: ${esc(err.message)}</div>`;
        }
    };

    window.selectFastChild = function(idx) {
        const el = document.getElementById('ft_searchResult');
        const c  = el && el._results ? el._results[idx] : null;
        if (!c) return;
        _ftSelectedChild = c;
        document.getElementById('ft_recordCard').style.display = 'block';
        
        const name = c.fullname || c.childName || '-';
        const rawDob = c.birthDate || c.DOB || '-';
        const dob  = (rawDob && rawDob !== '-' && typeof formatDate === 'function') ? formatDate(rawDob) : rawDob;
        const age  = c.age || calcAge(c.birthDate || c.DOB);
        const vill = c.villageName || c.villname || (c.village ? 'หมู่ ' + c.village : '') || (c.moo ? 'หมู่ ' + c.moo : '-');
        const hno  = c.houseNumber || c.house_no || c.house || '-';
        const cid  = c.cid || c.CID || c.id || '-';
        const hn   = c.hn || c.HN || '-';

        document.getElementById('ft_childInfo').innerHTML = `
            <div style="font-size:15px; font-weight:700; color:#0369a1; margin-bottom:4px;">👶 ${esc(name)}</div>
            <div style="font-size:13px; color:#334155; line-height:1.7;">
                <b>วันเกิด:</b> ${esc(dob)} &nbsp;|&nbsp; <b>อายุ:</b> ${age}<br>
                <b>หมู่บ้าน:</b> ${esc(vill)} &nbsp;|&nbsp; <b>บ้านเลขที่:</b> ${esc(hno)}<br>
                <b>เลขบัตร ปชช.:</b> ${esc(cid)} &nbsp;|&nbsp; <b>HN:</b> ${esc(hn)}
            </div>`;

        // reset สถานะ
        document.querySelectorAll('.ft-status-btn').forEach(b => { b.style.boxShadow = ''; b.style.transform = ''; });
        document.getElementById('ft_selectedStatus').value = '';
        document.getElementById('ft_extraFields').style.display = 'none';
        document.getElementById('ft_recordCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    window.selectFastStatus = function(btn) {
        document.querySelectorAll('.ft-status-btn').forEach(b => { b.style.boxShadow = ''; b.style.transform = 'scale(1)'; });
        btn.style.boxShadow = '0 0 0 3px #0284c7';
        btn.style.transform = 'scale(1.04)';
        const status = btn.dataset.status;
        document.getElementById('ft_selectedStatus').value = status;
        
        // แสดงฟิลด์เพิ่มเติมตามสถานะ
        const extra = document.getElementById('ft_extraFields');
        if (status === 'นัดมา รพ.สต.') {
            extra.style.display = 'block';
            extra.innerHTML = `<label style="font-size:13px; color:#374151; display:block; margin-bottom:4px; font-weight:600;"><i class="fas fa-calendar-day"></i> วันที่นัดมา รพ.สต.</label>
                <input type="date" id="ft_appointDate" style="width:100%; padding:9px; border-radius:8px; border:1px solid #d1d5db; font-size:14px; box-sizing:border-box;"
                    min="${new Date().toISOString().split('T')[0]}">`;
        } else if (status === 'ย้ายที่อยู่') {
            extra.style.display = 'block';
            extra.innerHTML = `<label style="font-size:13px; color:#374151; display:block; margin-bottom:4px; font-weight:600;"><i class="fas fa-map-marker-alt"></i> ย้ายไปอยู่ที่ไหน</label>
                <input type="text" id="ft_newAddr" placeholder="เช่น ย้ายไป อ.หาดใหญ่ จ.สงขลา (ถ้าทราบ)"
                style="width:100%; padding:9px; border-radius:8px; border:1px solid #d1d5db; font-size:14px; box-sizing:border-box;">`;
        } else if (status === 'ปฏิเสธวัคซีน') {
            extra.style.display = 'block';
            extra.innerHTML = `<label style="font-size:13px; color:#374151; display:block; margin-bottom:4px; font-weight:600;"><i class="fas fa-comment-dots"></i> สาเหตุที่ปฏิเสธ</label>
                <input type="text" id="ft_refuseReason" placeholder="เช่น ผู้ปกครองกังวลผลข้างเคียง, ติดธุระต่างจังหวัด"
                style="width:100%; padding:9px; border-radius:8px; border:1px solid #d1d5db; font-size:14px; box-sizing:border-box;">`;
        } else {
            extra.style.display = 'none';
        }
    };

    window.submitFastTrack = async function() {
        if (!_ftSelectedChild) return Swal.fire('แจ้งเตือน', 'กรุณาเลือกเด็กก่อน', 'warning');
        const status = document.getElementById('ft_selectedStatus').value;
        if (!status) return Swal.fire('แจ้งเตือน', 'กรุณาแตะเลือกผลการติดตามอย่างน้อย 1 รายการ', 'warning');

        const c = _ftSelectedChild;
        const vhvName = document.getElementById('ft_vhvName').value.trim() || (APP.currentUser.fullname || APP.currentUser.name || 'อสม.');
        let remark = document.getElementById('ft_remark').value.trim();

        // รวม extra fields เข้า remark
        if (status === 'นัดมา รพ.สต.') {
            const d = document.getElementById('ft_appointDate');
            if (d && d.value) remark = (remark ? remark + ' | ' : '') + 'นัดวันที่ ' + d.value;
        } else if (status === 'ย้ายที่อยู่') {
            const d = document.getElementById('ft_newAddr');
            if (d && d.value) remark = (remark ? remark + ' | ' : '') + 'ย้ายไป: ' + d.value;
        } else if (status === 'ปฏิเสธวัคซีน') {
            const d = document.getElementById('ft_refuseReason');
            if (d && d.value) remark = (remark ? remark + ' | ' : '') + 'สาเหตุ: ' + d.value;
        }

        const childIdVal = Number(String(c.cid || c.CID || c.id || 0).replace(/\D/g, '')) || 0;
        const childNameVal = c.fullname || c.childName || '-';
        const villVal = String(c.villageName || c.villname || c.village || c.moo || '-').trim();

        const record = {
            ChildId:   childIdVal,
            ChildName: childNameVal,
            Village:   villVal,
            Vaccine:   'FOLLOWUP',
            Status:    status,
            VisitDate: new Date().toISOString().slice(0, 10),
            Remarks:   remark || '-',
            Reporter:  vhvName,
            Timestamp: new Date().toISOString()
        };

        showLoading('กำลังบันทึกข้อมูล...');
        try {
            const { error } = await supabaseClient.from('VCC_tracking').insert([record]);
            hideLoading();
            if (error) throw error;
            if (typeof logActivity === 'function') {
                logActivity('SUBMIT_TRACKING', 'edit', `อสม. บันทึกผลติดตาม: ${childNameVal} (${status})`);
            }

            await Swal.fire({ 
                icon: 'success', 
                title: '✅ บันทึกสำเร็จ',
                html: `<b>${esc(childNameVal)}</b><br>สถานะ: <b style="color:#0284c7;">${esc(status)}</b><br>ผู้บันทึก: ${esc(vhvName)}`,
                timer: 2500, 
                showConfirmButton: false 
            });

            // รีเซ็ต
            _ftSelectedChild = null;
            document.getElementById('ft_recordCard').style.display = 'none';
            document.getElementById('ft_searchResult').innerHTML = '';
            document.getElementById('ft_search').value = '';
            document.getElementById('ft_remark').value = '';
            document.querySelectorAll('.ft-status-btn').forEach(b => { b.style.boxShadow = ''; b.style.transform = ''; });
            document.getElementById('ft_selectedStatus').value = '';
            loadFastTrackTodayLog();
        } catch(err) {
            hideLoading();
            console.error('submitFastTrack error:', err);
            Swal.fire('ผิดพลาด', 'ไม่สามารถบันทึกได้: ' + err.message, 'error');
        }
    };

    async function loadFastTrackTodayLog() {
        const el = document.getElementById('ft_todayLog');
        if (!el) return;
        try {
            const today = new Date().toISOString().slice(0, 10);
            const { data, error } = await supabaseClient.from('VCC_tracking')
                .select('ChildId, ChildName, Village, Status, Remarks, Reporter, VisitDate, Timestamp')
                .order('Timestamp', { ascending: false })
                .limit(100);
            if (error) throw error;

            const userRole = APP.currentUser.role || 'เจ้าหน้าที่';
            const userHcode = String(APP.currentUser.hcode || '').trim().replace(/^0+/, '');
            const userVillage = (APP.currentUser.village && APP.currentUser.village !== '-') ? APP.currentUser.village.trim() : '';
            const userSubdist = (APP.currentUser.subdistrict && APP.currentUser.subdistrict !== '-') ? APP.currentUser.subdistrict.replace(/^(ต\.|ตำบล)\s*/i, '').trim() : '';
            const isVHV = (userRole === 'อสม.' || userRole === 'VHV' || (!isAdminAmpurUser() && !isAdminHOSUser() && userRole !== 'เจ้าหน้าที่'));
            const isAmpur = isAdminAmpurUser() || isSpecialOfficerUser();
            const allowedVillages = window._currentAllowedVillages || [];

            let filteredData = data || [];

            // ✅ กรองสิทธิ์แสดงข้อมูลเฉพาะสถานพยาบาล หมู่บ้าน และตำบลที่ อสม./เจ้าหน้าที่รับผิดชอบเท่านั้น
            if (!isAmpur) {
                const uMooDigits = extractMooDigits(userVillage);
                const myName = String(APP.currentUser.fullname || APP.currentUser.name || '').trim();
                const myUser = String(APP.currentUser.username || '').trim();

                filteredData = filteredData.filter(r => {
                    const rVill = String(r.Village || '').trim();
                    const rRep = String(r.Reporter || '').trim();

                    // 1. เคสที่ตนเองเป็นผู้บันทึก -> แสดงเสมอ
                    const isMyRecord = (myName && rRep === myName) || (myUser && (rRep === myUser || rRep.includes(myUser)));
                    if (isMyRecord) return true;

                    // 2. ป้องกันการปนเปื้อนจาก รพ.สต. อื่น (เช่น Reporter เป็น น09496 / น09499 / รพ.สต.อื่น)
                    const repHcodeMatch = rRep.match(/(?:น|u|รพ\.?สต\.?)\s*0*(\d{4,5})/i);
                    if (repHcodeMatch && userHcode && userHcode !== '-') {
                        const repHcodeNorm = repHcodeMatch[1].replace(/^0+/, '');
                        if (repHcodeNorm !== userHcode) return false;
                    }

                    // 3. ถ้าเป็น อสม. ที่มีหมู่บ้านประจำ: ต้องตรงเลขหมู่บ้านแบบตรงตัว (เช่น 1 ไม่ตรงกับ 12) และไม่ขัดแย้งกับตำบล
                    if (isVHV && userVillage) {
                        const rMooDigits = extractMooDigits(rVill);
                        if (uMooDigits) {
                            if (!rMooDigits || rMooDigits !== uMooDigits) return false;
                            // หากในชื่อหมู่บ้านมีคำที่ไม่ตรงกับหมู่บ้านในเขตรับผิดชอบ และไม่ตรงกับตำบลตนเอง ให้ตัดออก
                            if (userSubdist && rVill.includes('ต.') && !rVill.includes(userSubdist)) return false;
                            if (allowedVillages.length > 0 && rVill.length > 3 && !/^\d+$/.test(rVill)) {
                                const matchesAllowed = allowedVillages.some(av => {
                                    const avDigits = extractMooDigits(av);
                                    return (avDigits && avDigits === rMooDigits) || rVill.includes(av) || av.includes(rVill);
                                });
                                if (!matchesAllowed) return false;
                            }
                            return true;
                        }
                        return rVill && (rVill === userVillage || rVill.includes(userVillage));
                    }

                    // 4. ถ้าเป็น เจ้าหน้าที่ หรือ อสม.ทั่วไป: เห็นเฉพาะหมู่บ้านในสถานพยาบาลตนเอง
                    const rMooDigits = extractMooDigits(rVill);
                    return allowedVillages.some(v => {
                        const vDigits = extractMooDigits(v);
                        if (vDigits && rMooDigits) return vDigits === rMooDigits;
                        return v === rVill || rVill.includes(v) || v.includes(rVill);
                    });
                });
            }

            // กรองของวันนี้ หรือแสดง 15 รายการล่าสุดในสิทธิ์ของตนเอง
            const todayData = filteredData.filter(r => (r.VisitDate === today || (r.Timestamp && r.Timestamp.startsWith(today))));
            const displayData = todayData.length > 0 ? todayData : filteredData.slice(0, 15);

            if (!displayData || !displayData.length) { 
                el.innerHTML = '<div style="color:#9ca3af; font-size:13px; text-align:center; padding:12px;">ยังไม่มีการบันทึกในหมู่บ้าน/สถานพยาบาลของท่าน</div>'; 
                return; 
            }

            const statusColors = { 
                'ฉีดแล้วที่อื่น': '#16a34a', 
                'นัดมา รพ.สต.': '#1d4ed8', 
                'ปฏิเสธวัคซีน': '#dc2626', 
                'ย้ายที่อยู่': '#92400e',
                'ตามนัดปกติ': '#16a34a' 
            };

            const headerNotice = todayData.length > 0 ? '' : '<div style="color:#64748b; font-size:11px; margin-bottom:6px; font-style:italic;">(ประวัติล่าสุดในเขตรับผิดชอบ)</div>';

            el.innerHTML = headerNotice + displayData.map(r => {
                const stColor = statusColors[r.Status] || '#0284c7';
                return `
                <div style="display:flex; align-items:center; gap:8px; padding:8px 0; border-bottom:1px solid #f1f5f9;">
                    <span style="display:inline-block; background:${stColor}18; color:${stColor}; border:1px solid ${stColor}44; border-radius:6px; padding:3px 8px; font-size:11px; font-weight:700; white-space:nowrap;">${esc(r.Status||'-')}</span>
                    <div style="flex:1; overflow:hidden;">
                        <div style="font-weight:600; font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(r.ChildName||'-')}</div>
                        <div style="font-size:11px; color:#9ca3af;">
                            ${r.Village && r.Village !== '-' ? esc(r.Village) + ' | ' : ''}อสม. ${esc(r.Reporter||'-')} 
                            ${r.Remarks && r.Remarks !== '-' ? '| ' + esc(r.Remarks.substring(0,35)) : ''}
                        </div>
                    </div>
                </div>`;
            }).join('');
        } catch(e) { 
            console.warn('loadFastTrackTodayLog error:', e);
            el.innerHTML = '<div style="color:#9ca3af; font-size:13px; text-align:center; padding:12px;">ยังไม่มีประวัติการบันทึก</div>'; 
        }
    }

    /* ============================================================
       JHCIS FEEDBACK: ส่งออกรายชื่อย้ายที่อยู่/ปฏิเสธ → JHCIS
       ============================================================ */
    async function loadJhcisFeedbackPage() {
        const page = document.getElementById('jhcisFeedbackPage');
        page.classList.add('active');
        showLoading('กำลังรวบรวมข้อมูล...');

        try {
            // ดึงจาก VCC_tracking ที่มี Status หรือ Remarks บ่งชี้ว่าย้ายที่อยู่ หรือปฏิเสธวัคซีน
            const { data: trackRows, error: te } = await supabaseClient.from('VCC_tracking')
                .select('ChildId, ChildName, Village, Status, Remarks, Reporter, VisitDate, Timestamp')
                .or('Status.ilike.*ย้าย*,Status.ilike.*ปฏิเสธ*,Remarks.ilike.*ย้าย*,Remarks.ilike.*ปฏิเสธ*')
                .order('Timestamp', { ascending: false })
                .limit(1000);
            if (te) throw te;

            // ดึงข้อมูลเด็กจากตาราง data เพื่อเอา HN, DOB, ที่อยู่, เบอร์โทร
            const cids = [...new Set((trackRows || []).map(r => r.ChildId).filter(id => id && id > 0))];
            let childMap = {};
            if (cids.length) {
                for (let i = 0; i < cids.length; i += 100) {
                    const chunk = cids.slice(i, i + 100);
                    const { data: cRows } = await supabaseClient.from('data').select('*').in('CID', chunk);
                    (cRows || []).forEach(c => { 
                        const k = String(c.CID).trim();
                        childMap[k] = c; 
                    });
                }
            }

            hideLoading();

            const isAmpur = isAdminAmpurUser() || isSpecialOfficerUser();
            const userRole = APP.currentUser.role || 'เจ้าหน้าที่';
            const userHcode = APP.currentUser.hcode || '';
            const userVillage = (APP.currentUser.village && APP.currentUser.village !== '-') ? APP.currentUser.village.trim() : '';
            const isVHV = (userRole === 'อสม.' || userRole === 'VHV' || (!isAdminAmpurUser() && !isAdminHOSUser() && userRole !== 'เจ้าหน้าที่'));
            const allowedVillages = window._currentAllowedVillages || [];

            let rows = (trackRows || []).map(r => {
                const cidStr = String(r.ChildId || '').trim();
                const child = childMap[cidStr] || {};
                let st = r.Status;
                if (String(r.Status).includes('ย้าย') || String(r.Remarks).includes('ย้าย')) st = 'ย้ายที่อยู่';
                else if (String(r.Status).includes('ปฏิเสธ') || String(r.Remarks).includes('ปฏิเสธ')) st = 'ปฏิเสธวัคซีน';
                return {
                    ...r,
                    Status: st,
                    fullname: r.ChildName || child.fullname || '-',
                    CID: cidStr,
                    HN: child.HN || '-',
                    VHV: r.Reporter || '-',
                    TrackDate: r.VisitDate || (r.Timestamp ? r.Timestamp.slice(0, 10) : '-'),
                    _child: child
                };
            });

            // ✅ กรองสิทธิ์แสดงเฉพาะข้อมูลเด็กในสถานพยาบาลหรือหมู่บ้านที่ตนเองรับผิดชอบ
            if (!isAmpur) {
                rows = rows.filter(r => {
                    const c = r._child || {};
                    const cHcode = String(c.hcode || '').trim();
                    const cVill = String(r.Village || c.villname || c.village || '').trim();
                    if (isVHV && userVillage) {
                        return cVill && (cVill === userVillage || cVill.includes(userVillage) || userVillage.includes(cVill));
                    }
                    const matchHcode = (userHcode && userHcode !== '-') ? (cHcode === userHcode || cHcode === userHcode.replace(/^0+/, '') || cHcode === userHcode.padStart(5, '0')) : true;
                    const matchVill = allowedVillages.some(v => v === cVill || cVill.includes(v) || v.includes(cVill));
                    return matchHcode || matchVill;
                });
            }

            page.innerHTML = `
            <div class="page-title"><i class="fas fa-file-export"></i> ส่งออกรายชื่อย้าย/ปฏิเสธ → ปรับปรุงใน JHCIS</div>
            <div style="max-width:900px; margin:0 auto; padding:0 8px 60px;">

              <!-- คำอธิบาย -->
              <div class="section-card" style="background:#fffbeb; border:1px solid #fde68a;">
                <h4 style="color:#92400e; margin-bottom:8px;"><i class="fas fa-info-circle"></i> วัตถุประสงค์</h4>
                <ul style="font-size:13px; color:#374151; margin:0; padding-left:18px; line-height:1.9;">
                  <li>รวบรวมรายชื่อเด็ก <b>ย้ายที่อยู่ออกนอกพื้นที่</b> หรือ <b>ปฏิเสธวัคซีน</b> ที่ อสม./เจ้าหน้าที่บันทึกจากการลงพื้นที่</li>
                  <li>ส่งออกเป็น <b>Excel</b> เพื่อให้เวชระเบียน <b>จำหน่าย / เปลี่ยน Type</b> ใน JHCIS</li>
                  <li>เป้าหมายความครอบคลุมวัคซีนจะได้ไม่ถูกดึงให้ลดลงโดยไม่จำเป็น</li>
                </ul>
              </div>

              <!-- Filter -->
              <div class="section-card">
                <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:flex-end;">
                  <div>
                    <label style="font-size:12px; color:#6b7280; display:block; margin-bottom:4px;">ประเภท</label>
                    <select id="fb_statusFilter" onchange="renderFeedbackTable()" style="padding:8px 12px; border-radius:8px; border:1px solid #d1d5db; font-size:13px;">
                      <option value="">ทั้งหมด</option>
                      <option value="ย้ายที่อยู่">ย้ายที่อยู่</option>
                      <option value="ปฏิเสธวัคซีน">ปฏิเสธวัคซีน</option>
                    </select>
                  </div>
                  <div>
                    <label style="font-size:12px; color:#6b7280; display:block; margin-bottom:4px;">ตั้งแต่วันที่</label>
                    <input type="date" id="fb_dateFrom" onchange="renderFeedbackTable()" style="padding:8px; border-radius:8px; border:1px solid #d1d5db; font-size:13px;">
                  </div>
                  <div style="margin-left:auto; display:flex; gap:8px;">
                    <button onclick="exportFeedbackExcel()"
                      style="background:#16a34a; color:#fff; border:none; padding:9px 16px; border-radius:8px; cursor:pointer; font-size:13px; font-weight:600;">
                      <i class="fas fa-file-excel"></i> Export Excel
                    </button>
                    <button onclick="exportFeedbackPdf()"
                      style="background:#0284c7; color:#fff; border:none; padding:9px 16px; border-radius:8px; cursor:pointer; font-size:13px; font-weight:600;">
                      <i class="fas fa-print"></i> พิมพ์รายงาน
                    </button>
                  </div>
                </div>
              </div>

              <!-- Summary Pills -->
              <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
                <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:10px; padding:10px 18px; text-align:center; min-width:130px;">
                  <div style="font-size:22px; font-weight:800; color:#92400e;" id="fb_countMove">0</div>
                  <div style="font-size:11px; color:#78350f;">ย้ายที่อยู่</div>
                </div>
                <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:10px; padding:10px 18px; text-align:center; min-width:130px;">
                  <div style="font-size:22px; font-weight:800; color:#dc2626;" id="fb_countRefuse">0</div>
                  <div style="font-size:11px; color:#991b1b;">ปฏิเสธวัคซีน</div>
                </div>
                <div style="background:#f0f9ff; border:1px solid #bae6fd; border-radius:10px; padding:10px 18px; text-align:center; min-width:130px;">
                  <div style="font-size:22px; font-weight:800; color:#0284c7;" id="fb_countTotal">0</div>
                  <div style="font-size:11px; color:#0369a1;">รวมทั้งหมด</div>
                </div>
              </div>

              <!-- Table -->
              <div class="section-card" style="overflow-x:auto; padding:8px;">
                <table id="fb_table" style="width:100%; border-collapse:collapse; font-size:13px;">
                  <thead>
                    <tr style="background:#f1f5f9; color:#374151;">
                      <th style="padding:8px 10px; text-align:left; white-space:nowrap;">#</th>
                      <th style="padding:8px 10px; text-align:left; white-space:nowrap;">ชื่อ-สกุล เด็ก</th>
                      <th style="padding:8px 10px; text-align:left; white-space:nowrap;">อายุ</th>
                      <th style="padding:8px 10px; text-align:left; white-space:nowrap;">ที่อยู่</th>
                      <th style="padding:8px 10px; text-align:left; white-space:nowrap;">เลขบัตร / HN</th>
                      <th style="padding:8px 10px; text-align:center; white-space:nowrap;">ประเภท</th>
                      <th style="padding:8px 10px; text-align:left; white-space:nowrap;">รายละเอียด</th>
                      <th style="padding:8px 10px; text-align:left; white-space:nowrap;">อสม. ผู้บันทึก</th>
                      <th style="padding:8px 10px; text-align:left; white-space:nowrap;">วันที่บันทึก</th>
                      <th style="padding:8px 10px; text-align:center; white-space:nowrap;">การดำเนินการ JHCIS</th>
                    </tr>
                  </thead>
                  <tbody id="fb_tbody"></tbody>
                </table>
              </div>

            </div>`;

            page._rows = rows;
            window._fbRows = rows;
            renderFeedbackTable();

        } catch(err) {
            hideLoading();
            console.error('loadJhcisFeedbackPage error:', err);
            page.innerHTML = `<div class="error-message">เกิดข้อผิดพลาด: ${esc(err.message)}</div>`;
        }
    }

    window.renderFeedbackTable = function() {
        const rows = window._fbRows || [];
        const statusF = document.getElementById('fb_statusFilter') ? document.getElementById('fb_statusFilter').value : '';
        const dateF   = document.getElementById('fb_dateFrom')     ? document.getElementById('fb_dateFrom').value     : '';

        const filtered = rows.filter(r => {
            if (statusF && r.Status !== statusF) return false;
            if (dateF   && (r.TrackDate || '') < dateF) return false;
            return true;
        });

        const countMove   = filtered.filter(r => r.Status === 'ย้ายที่อยู่').length;
        const countRefuse = filtered.filter(r => r.Status === 'ปฏิเสธวัคซีน').length;
        if (document.getElementById('fb_countMove'))   document.getElementById('fb_countMove').textContent   = countMove;
        if (document.getElementById('fb_countRefuse')) document.getElementById('fb_countRefuse').textContent = countRefuse;
        if (document.getElementById('fb_countTotal'))  document.getElementById('fb_countTotal').textContent  = filtered.length;

        const statusStyles = {
            'ย้ายที่อยู่':   { bg: '#fffbeb', color: '#92400e', border: '#fde68a' },
            'ปฏิเสธวัคซีน': { bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
        };
        const tbody = document.getElementById('fb_tbody');
        if (!tbody) return;
        tbody.innerHTML = filtered.map((r, i) => {
            const c   = r._child || {};
            const st  = statusStyles[r.Status] || { bg: '#f8fafc', color: '#374151', border: '#e2e8f0' };
            const jhcisAction = r.Status === 'ย้ายที่อยู่'
                ? '📋 จำหน่ายออก (Discharge)<br><span style="font-size:10px; color:#9ca3af;">เปลี่ยนสถานะ discharge=Y</span>'
                : '✏️ บันทึกปฏิเสธ<br><span style="font-size:10px; color:#9ca3af;">เพิ่มในกลุ่มปฏิเสธวัคซีน</span>';
            const ageStr = c.DOB ? calcAge(c.DOB) : '-';
            const addrStr = `หมู่ ${esc(r.Village || c.moo || c.villname || '-')} ${esc(c.houseNumber ? 'บ้านเลขที่ '+c.houseNumber : '')} ${esc(c.tel ? '☎ '+c.tel : '')}`;
            return `<tr style="border-bottom:1px solid #f1f5f9;">
                <td style="padding:8px 10px; color:#9ca3af;">${i+1}</td>
                <td style="padding:8px 10px; font-weight:600; white-space:nowrap;">${esc(r.fullname || c.fullname || '-')}</td>
                <td style="padding:8px 10px; white-space:nowrap;">${ageStr}</td>
                <td style="padding:8px 10px; font-size:12px;">${addrStr}</td>
                <td style="padding:8px 10px; font-size:12px; white-space:nowrap;">${esc(r.CID || '-')}<br>HN: ${esc(r.HN || '-')}</td>
                <td style="padding:8px 10px; text-align:center;">
                    <span style="display:inline-block; background:${st.bg}; color:${st.color}; border:1px solid ${st.border}; border-radius:6px; padding:3px 8px; font-size:11px; font-weight:700; white-space:nowrap;">${esc(r.Status)}</span>
                </td>
                <td style="padding:8px 10px; font-size:12px; color:#374151; max-width:180px;">${esc(r.Remarks || '-')}</td>
                <td style="padding:8px 10px; font-size:12px; white-space:nowrap;">${esc(r.VHV || '-')}</td>
                <td style="padding:8px 10px; font-size:12px; white-space:nowrap;">${esc(r.TrackDate || '-')}</td>
                <td style="padding:8px 10px; font-size:12px; color:#374151; text-align:center; line-height:1.6;">${jhcisAction}</td>
            </tr>`;
        }).join('') || '<tr><td colspan="10" style="text-align:center; color:#9ca3af; padding:20px;">ไม่พบข้อมูล</td></tr>';
    };

    window.exportFeedbackExcel = function() {
        const rows = window._fbRows || [];
        const statusF = document.getElementById('fb_statusFilter') ? document.getElementById('fb_statusFilter').value : '';
        const dateF   = document.getElementById('fb_dateFrom')     ? document.getElementById('fb_dateFrom').value     : '';
        const filtered = rows.filter(r => {
            if (statusF && r.Status !== statusF) return false;
            if (dateF   && (r.TrackDate || '') < dateF) return false;
            return true;
        });
        if (!filtered.length) return Swal.fire('แจ้งเตือน', 'ไม่มีข้อมูลที่จะส่งออก', 'warning');

        const sheetData = [
            ['#', 'ชื่อ-สกุลเด็ก', 'วันเกิด', 'อายุ', 'เลขบัตร', 'HN', 'หมู่บ้าน', 'บ้านเลขที่', 'โทรศัพท์', 'ประเภท', 'รายละเอียด', 'อสม.ผู้บันทึก', 'วันที่บันทึก', 'การดำเนินการ JHCIS'],
            ...filtered.map((r, i) => {
                const c = r._child || {};
                const jhcisAct = r.Status === 'ย้ายที่อยู่' ? 'จำหน่ายออก (discharge=Y)' : 'บันทึกกลุ่มปฏิเสธวัคซีน';
                return [
                    i+1, 
                    r.fullname || c.fullname || '', 
                    c.DOB || '', 
                    c.DOB ? calcAge(c.DOB) : '', 
                    r.CID || '', 
                    r.HN || '', 
                    r.Village || c.moo || c.villname || '', 
                    c.houseNumber || '', 
                    c.tel || '', 
                    r.Status || '', 
                    r.Remarks || '', 
                    r.VHV || '', 
                    r.TrackDate || '', 
                    jhcisAct
                ];
            })
        ];
        try {
            const wb = XLSX.utils.book_new();
            const ws = XLSX.utils.aoa_to_sheet(sheetData);
            ws['!cols'] = [5,25,12,8,16,10,14,12,14,12,25,18,12,25].map(w => ({ wch: w }));
            XLSX.utils.book_append_sheet(wb, ws, 'JHCIS_Feedback');
            const fname = `JHCIS_Feedback_${new Date().toISOString().slice(0,10)}.xlsx`;
            XLSX.writeFile(wb, fname);
            Swal.fire({ icon: 'success', title: 'ส่งออก Excel สำเร็จ', text: fname, timer: 2500, showConfirmButton: false });
        } catch(e) { Swal.fire('ผิดพลาด', 'ไม่สามารถ export ได้: ' + e.message, 'error'); }
    };

    window.exportFeedbackPdf = function() {
        window.print();
    };


    /* ============================================================
       PROGRESSIVE WEB APP (PWA) & SERVICE WORKER ENGINE
       ============================================================ */
    let deferredPwaPrompt = null;
    let newSwWorker = null;

    // A. จัดการ Event การติดตั้งแอป (PWA Install Prompt)
    window.addEventListener('beforeinstallprompt', (e) => {
        // ป้องกันไม่ให้เบราว์เซอร์แสดง default prompt อัตโนมัติ
        e.preventDefault();
        deferredPwaPrompt = e;

        // แสดงปุ่มติดตั้งแอปทั้งในหน้า Dashboard สาธารณะ และ Topbar ของผู้ใช้
        const topbarBtn = document.getElementById('pwaInstallBtn');
        const publicBtn = document.getElementById('publicPwaInstallBtn');
        if (topbarBtn) topbarBtn.style.display = 'inline-flex';
        if (publicBtn) publicBtn.style.display = 'inline-flex';

        console.log('💡 PWA Install prompt พร้อมใช้งาน');
    });

    // B. ฟังก์ชันกดเพื่อติดตั้งแอป VCC
    window.triggerPwaInstall = async function() {
        if (deferredPwaPrompt) {
            // แสดง Prompt ให้ผู้ใช้กดยืนยันติดตั้ง
            deferredPwaPrompt.prompt();
            const { outcome } = await deferredPwaPrompt.userChoice;
            console.log(`PWA install choice: ${outcome}`);
            if (outcome === 'accepted') {
                const topbarBtn = document.getElementById('pwaInstallBtn');
                const publicBtn = document.getElementById('publicPwaInstallBtn');
                if (topbarBtn) topbarBtn.style.display = 'none';
                if (publicBtn) publicBtn.style.display = 'none';
            }
            deferredPwaPrompt = null;
        } else {
            // กรณีเปิดในแอปอยู่แล้ว หรือเบราว์เซอร์เช่น iOS Safari
            const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
            if (isStandalone) {
                if (typeof Swal !== 'undefined') {
                    Swal.fire({
                        icon: 'info',
                        title: 'เปิดใช้งานในแอปแล้ว',
                        text: 'ท่านกำลังใช้งาน VCC ผ่าน Progressive Web App อยู่แล้ว',
                        confirmButtonText: 'ตกลง',
                        confirmButtonColor: '#0284c7'
                    });
                } else {
                    alert('ท่านกำลังใช้งาน VCC ผ่านแอปอยู่แล้ว');
                }
            } else {
                // คำแนะนำสำหรับ iOS Safari หรือเดสก์ท็อปที่กดยกเลิกไปก่อนหน้า
                const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
                if (isIOS) {
                    if (typeof Swal !== 'undefined') {
                        Swal.fire({
                            icon: 'info',
                            title: 'วิธีติดตั้งบน iPhone / iPad',
                            html: '<div style="text-align:left; font-size:14px; line-height:1.8;">1. แตะปุ่ม <b>แชร์ (Share)</b> <i class="fas fa-arrow-up-from-bracket"></i> ที่แถบเครื่องมือล่างสุดของ Safari<br>2. เลื่อนลงแล้วเลือก <b>"เพิ่มไปยังหน้าจอโฮม" (Add to Home Screen)</b> <i class="fas fa-plus-square"></i><br>3. แตะ <b>"เพิ่ม" (Add)</b> ที่มุมขวาบน</div>',
                            confirmButtonText: 'เข้าใจแล้ว',
                            confirmButtonColor: '#0284c7'
                        });
                    } else {
                        alert('วิธีติดตั้งบน iOS: แตะปุ่มแชร์ใน Safari แล้วเลือก "เพิ่มไปยังหน้าจอโฮม" (Add to Home Screen)');
                    }
                } else {
                    if (typeof Swal !== 'undefined') {
                        Swal.fire({
                            icon: 'info',
                            title: 'วิธีติดตั้งแอป VCC',
                            html: '<div style="text-align:left; font-size:14px; line-height:1.8;">หากปุ่มติดตั้งไม่ปรากฏอัตโนมัติ:<br>• <b>คอมพิวเตอร์ (Chrome/Edge):</b> คลิกไอคอนรูปคอมพิวเตอร์/ลูกศรลง <i class="fas fa-download"></i> ที่แถบกรอก URL ด้านบนขวา<br>• <b>Android (Chrome):</b> แตะเมนู 3 จุด <b>⋮</b> ที่มุมขวาบน แล้วเลือก <b>"ติดตั้งแอป" (Install app)</b> หรือ <b>"เพิ่มลงในหน้าจอหลัก"</b></div>',
                            confirmButtonText: 'ตกลง',
                            confirmButtonColor: '#0284c7'
                        });
                    } else {
                        alert('คลิกไอคอนติดตั้งแอปที่แถบ URL หรือเมนูของเบราว์เซอร์เพื่อติดตั้ง');
                    }
                }
            }
        }
    };

    // C. เมื่อติดตั้งแอปสำเร็จ
    window.addEventListener('appinstalled', () => {
        console.log('🎉 ติดตั้งแอป VCC ลงเครื่องเรียบร้อยแล้ว');
        const topbarBtn = document.getElementById('pwaInstallBtn');
        const publicBtn = document.getElementById('publicPwaInstallBtn');
        if (topbarBtn) topbarBtn.style.display = 'none';
        if (publicBtn) publicBtn.style.display = 'none';
        deferredPwaPrompt = null;

        if (typeof Swal !== 'undefined') {
            const Toast = Swal.mixin({
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 4000,
                timerProgressBar: true
            });
            Toast.fire({
                icon: 'success',
                title: 'ติดตั้งแอป VCC สำเร็จ! เปิดใช้งานจากหน้าจอโฮมได้ทันที'
            });
        }
    });

    // D. ลงทะเบียน Service Worker และตรวจสอบเวอร์ชันอัปเดต
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js?v=1.2', { scope: './' })
                .then(reg => {
                    console.log('✅ VCC Service Worker ลงทะเบียนสำเร็จ Scope:', reg.scope);
                    if (typeof updatePwaPushButtonUI === 'function') {
                        setTimeout(updatePwaPushButtonUI, 300);
                    }

                    // ตรวจจับเมื่อมี Service Worker ตัวใหม่รออัปเดต
                    reg.addEventListener('updatefound', () => {
                        newSwWorker = reg.installing;
                        if (newSwWorker) {
                            newSwWorker.addEventListener('statechange', () => {
                                if (newSwWorker.state === 'installed' && navigator.serviceWorker.controller) {
                                    // มีอัปเดตใหม่พร้อมทำงาน
                                    showPwaUpdateToast();
                                }
                            });
                        }
                    });
                })
                .catch(err => {
                    console.warn('⚠️ Service Worker Registration failed:', err);
                });

            // เมื่อ Service Worker คอนโทรลเลอร์เปลี่ยน (หลัง skipWaiting) ให้รีโหลดหน้าจอเพื่อใช้เวอร์ชันใหม่
            let refreshing = false;
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                if (!refreshing) {
                    refreshing = true;
                    window.location.reload();
                }
            });
        });
    }

    // E. แสดงการแจ้งเตือนเมื่อมีอัปเดตระบบใหม่ (PWA Update Prompt)
    function showPwaUpdateToast() {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: 'มีอัปเดตระบบเวอร์ชันใหม่',
                text: 'ระบบได้ดาวน์โหลดส่วนปรับปรุงล่าสุดแล้ว ต้องการรีโหลดเพื่อใช้งานทันทีหรือไม่?',
                icon: 'info',
                showCancelButton: true,
                confirmButtonText: '<i class="fas fa-sync-alt"></i> อัปเดตทันที',
                cancelButtonText: 'ไว้ภายหลัง',
                confirmButtonColor: '#0284c7',
                cancelButtonColor: '#94a3b8'
            }).then(result => {
                if (result.isConfirmed) {
                    if (newSwWorker) {
                        newSwWorker.postMessage({ type: 'SKIP_WAITING' });
                    } else {
                        window.location.reload();
                    }
                }
            });
        }
    }

    // F. ตรวจจับสถานะ Online / Offline
    window.addEventListener('online', () => {
        console.log('🌐 เชื่อมต่ออินเทอร์เน็ตแล้ว');
        if (typeof Swal !== 'undefined') {
            const Toast = Swal.mixin({
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3000
            });
            Toast.fire({
                icon: 'success',
                title: 'เชื่อมต่ออินเทอร์เน็ตแล้ว'
            });
        }
    });

    window.addEventListener('offline', () => {
        console.warn('📡 ขาดการเชื่อมต่ออินเทอร์เน็ต — เข้าสู่โหมดออฟไลน์');
        if (typeof Swal !== 'undefined') {
            const Toast = Swal.mixin({
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 5000,
                timerProgressBar: true
            });
            Toast.fire({
                icon: 'warning',
                title: 'ออฟไลน์: ระบบกำลังใช้ไฟล์แคชในเครื่อง'
            });
        }
    });

    // G. ระบบจัดการ True Web Push Notification (PWA)
    const VCC_VAPID_PUBLIC_KEY = 'BC-6rlvIFHLo6N0HvaqM8rlna2U7Ok7qeHGzk27TWuLZa8GzYde2N2iFGXL1hRfThwSJw87BThTCi4sbzC3o1EM';

    function urlBase64ToUint8Array(base64String) {
        const padding = '='.repeat((4 - base64String.length % 4) % 4);
        const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);
        for (let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
    }

    async function getCurrentPushSubscription() {
        if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
        try {
            const reg = await navigator.serviceWorker.ready;
            return await reg.pushManager.getSubscription();
        } catch (e) {
            return null;
        }
    }

    window.updatePwaPushButtonUI = async function() {
        const btn = document.getElementById('pwaPushBtn');
        const lbl = document.getElementById('pwaPushBtnLabel');
        if (!btn) return;
        const sub = await getCurrentPushSubscription();
        if (sub && Notification.permission === 'granted') {
            btn.style.background = '#dcfce7';
            btn.style.color = '#15803d';
            btn.style.borderColor = '#86efac';
            if (lbl) lbl.textContent = 'เปิดแจ้งเตือนแล้ว';
        } else if (typeof Notification !== 'undefined' && Notification.permission === 'denied') {
            btn.style.background = '#fee2e2';
            btn.style.color = '#b91c1c';
            btn.style.borderColor = '#fca5a5';
            if (lbl) lbl.textContent = 'ถูกบล็อกแจ้งเตือน';
        } else {
            btn.style.background = '#f1f5f9';
            btn.style.color = '#475569';
            btn.style.borderColor = '#cbd5e1';
            if (lbl) lbl.textContent = 'แจ้งเตือน';
        }
    };

    async function upsertPushSubscriptionToSupabase(sub, prefs) {
        if (!supabaseClient || !sub) return;
        const json = sub.toJSON();
        const u = APP.currentUser || {};
        const payload = {
            endpoint: json.endpoint,
            p256dh: (json.keys && json.keys.p256dh) || '',
            auth: (json.keys && json.keys.auth) || '',
            username: u.username || '-',
            fullname: u.fullname || u.name || '-',
            role: u.role || 'เจ้าหน้าที่',
            hcode: u.hcode || '-',
            village: u.village || '-',
            subdistrict: u.subdistrict || '-',
            notify_appt: prefs.notify_appt !== false,
            notify_dtp: prefs.notify_dtp !== false,
            notify_missed: prefs.notify_missed !== false,
            user_agent: navigator.userAgent.slice(0, 250),
            updated_at: new Date().toISOString()
        };
        const { error } = await supabaseClient
            .from('push_subscriptions')
            .upsert(payload, { onConflict: 'endpoint' });
        if (error) throw error;
    }

    window.openPwaPushSettingsModal = async function() {
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
        const supported = ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);

        if (!supported) {
            return Swal.fire({
                icon: 'info',
                title: 'อุปกรณ์ยังไม่รองรับ Web Push',
                html: isIOS && !isStandalone
                    ? '<div style="text-align:left;font-size:13.5px;line-height:1.7;">สำหรับ <b>iPhone / iPad (iOS 16.4+)</b> กรุณา:<br>1. กดปุ่ม <b>แชร์ (Share)</b> ด้านล่างของ Safari<br>2. เลือก <b>"เพิ่มไปยังหน้าจอโฮม" (Add to Home Screen)</b><br>3. เปิดแอป VCC จากหน้าจอโฮม แล้วกดปุ่มแจ้งเตือนอีกครั้งครับ</div>'
                    : 'เบราว์เซอร์นี้ยังไม่รองรับ Web Push Notification (แนะนำใช้ Google Chrome / Microsoft Edge หรือเปิดผ่าน HTTPS)'
            });
        }

        const existingSub = await getCurrentPushSubscription();
        let savedPrefs = { notify_appt: true, notify_dtp: true, notify_missed: true };
        if (existingSub && supabaseClient) {
            try {
                const { data } = await supabaseClient
                    .from('push_subscriptions')
                    .select('notify_appt, notify_dtp, notify_missed')
                    .eq('endpoint', existingSub.endpoint)
                    .limit(1);
                if (data && data.length > 0) savedPrefs = data[0];
            } catch (e) {}
        }

        const isAdmin = (typeof isAdminAmpurUser === 'function' && isAdminAmpurUser()) || (typeof isAdminHOSUser === 'function' && isAdminHOSUser());
        const statusHtml = existingSub && Notification.permission === 'granted'
            ? '<span style="background:#dcfce7;color:#15803d;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:600;"><i class="fas fa-check-circle"></i> เปิดใช้งานอยู่</span>'
            : '<span style="background:#f1f5f9;color:#64748b;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:600;"><i class="fas fa-bell-slash"></i> ยังไม่ได้เปิดรับแจ้งเตือน</span>';

        const res = await Swal.fire({
            title: '<i class="fas fa-bell" style="color:#0284c7;"></i> ตั้งค่าการแจ้งเตือน PWA Push',
            html: `
                <div style="text-align:left;font-family:Kanit,sans-serif;font-size:13.5px;line-height:1.6;">
                    <div style="display:flex;justify-content:space-between;align-items:center;background:#f8fafc;padding:10px 12px;border-radius:8px;border:1px solid #e2e8f0;margin-bottom:12px;">
                        <span>สถานะอุปกรณ์นี้:</span>
                        ${statusHtml}
                    </div>
                    <div style="font-weight:600;color:#1e293b;margin-bottom:8px;">เลือกหัวข้อที่ต้องการรับแจ้งเตือนอัตโนมัติ (09:00 น. ทุกวัน):</div>
                    <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:6px;cursor:pointer;">
                        <input type="checkbox" id="pushPrefAppt" ${savedPrefs.notify_appt !== false ? 'checked' : ''} style="width:16px;height:16px;accent-color:#0284c7;">
                        <span><strong>📅 แจ้งเตือนนัดหมายพรุ่งนี้</strong><br><small style="color:#64748b;">สรุปจำนวนเด็กนัดรับวัคซีนวันพรุ่งนี้ในเขตรับผิดชอบ</small></span>
                    </label>
                    <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:6px;cursor:pointer;">
                        <input type="checkbox" id="pushPrefDtp" ${savedPrefs.notify_dtp !== false ? 'checked' : ''} style="width:16px;height:16px;accent-color:#dc2626;">
                        <span><strong>🚨 สรุปแผนเร่งรัดวัคซีนคอตีบ (DTP) ประจำวัน</strong><br><small style="color:#64748b;">แจ้งเตือนยอดเด็กค้างฉีด DTP1–DTP5 ที่ต้องเร่งรัดติดตาม</small></span>
                    </label>
                    <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:10px;cursor:pointer;">
                        <input type="checkbox" id="pushPrefMissed" ${savedPrefs.notify_missed !== false ? 'checked' : ''} style="width:16px;height:16px;accent-color:#f59e0b;">
                        <span><strong>⚠️ แจ้งเตือนเด็กขาดนัดรับวัคซีน</strong><br><small style="color:#64748b;">แจ้งเตือนจำนวนเด็กขาดนัดวัคซีนตามเกณฑ์อายุ</small></span>
                    </label>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
                        <button type="button" onclick="testLocalPushNotification()" style="flex:1;padding:7px 10px;background:#e0f2fe;color:#0369a1;border:1px solid #bae6fd;border-radius:6px;cursor:pointer;font-size:12px;font-weight:600;">
                            <i class="fas fa-vial"></i> ทดสอบเด้งแจ้งเตือนบนเครื่องนี้
                        </button>
                        ${isAdmin ? `
                        <button type="button" onclick="sendBroadcastPushFromAdmin()" style="flex:1;padding:7px 10px;background:#fef3c7;color:#92400e;border:1px solid #fde68a;border-radius:6px;cursor:pointer;font-size:12px;font-weight:600;">
                            <i class="fas fa-paper-plane"></i> ส่ง Push ถึงทุกเครื่อง (Edge Function)
                        </button>` : ''}
                    </div>
                </div>
            `,
            showCancelButton: true,
            showDenyButton: !!existingSub,
            confirmButtonText: existingSub ? '<i class="fas fa-save"></i> บันทึกการตั้งค่า' : '<i class="fas fa-bell"></i> เปิดรับการแจ้งเตือน',
            denyButtonText: '<i class="fas fa-bell-slash"></i> ปิดแจ้งเตือน',
            cancelButtonText: 'ปิดหน้าต่าง',
            confirmButtonColor: '#0284c7',
            denyButtonColor: '#ef4444',
            preConfirm: () => ({
                notify_appt: document.getElementById('pushPrefAppt').checked,
                notify_dtp: document.getElementById('pushPrefDtp').checked,
                notify_missed: document.getElementById('pushPrefMissed').checked
            })
        });

        if (res.isDenied) {
            await unsubscribePwaPush();
        } else if (res.isConfirmed) {
            await subscribePwaPush(res.value);
        }
    };

    window.subscribePwaPush = async function(prefs) {
        try {
            showLoading('กำลังตั้งค่าการแจ้งเตือน...');
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
                hideLoading();
                updatePwaPushButtonUI();
                return Swal.fire('ไม่อนุญาตการแจ้งเตือน', 'กรุณากดอนุญาต (Allow) การแจ้งเตือนในตั้งค่าเบราว์เซอร์เพื่อรับ Web Push', 'warning');
            }
            const reg = await navigator.serviceWorker.ready;
            let sub = await reg.pushManager.getSubscription();
            if (!sub) {
                sub = await reg.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array(VCC_VAPID_PUBLIC_KEY)
                });
            }
            await upsertPushSubscriptionToSupabase(sub, prefs || { notify_appt: true, notify_dtp: true, notify_missed: true });
            hideLoading();
            updatePwaPushButtonUI();
            Swal.fire({ icon: 'success', title: 'เปิดรับการแจ้งเตือนสำเร็จ!', text: 'ระบบจะแจ้งเตือนนัดหมายพรุ่งนี้, สรุป DTP และเด็กขาดนัดให้อัตโนมัติ', timer: 2500, showConfirmButton: false });
        } catch (err) {
            hideLoading();
            console.error('subscribePwaPush error:', err);
            Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถเปิดรับแจ้งเตือนได้: ' + (err.message || err), 'error');
        }
    };

    window.unsubscribePwaPush = async function() {
        try {
            showLoading('กำลังปิดการแจ้งเตือน...');
            const sub = await getCurrentPushSubscription();
            if (sub) {
                if (supabaseClient) {
                    await supabaseClient.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
                }
                await sub.unsubscribe();
            }
            hideLoading();
            updatePwaPushButtonUI();
            Swal.fire({ icon: 'info', title: 'ปิดการแจ้งเตือนแล้ว', timer: 1800, showConfirmButton: false });
        } catch (err) {
            hideLoading();
            Swal.fire('ผิดพลาด', err.message, 'error');
        }
    };

    window.testLocalPushNotification = async function() {
        try {
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
                return Swal.fire('แจ้งเตือน', 'กรุณากดอนุญาตการแจ้งเตือนก่อนทดสอบ', 'warning');
            }
            const reg = await navigator.serviceWorker.ready;
            await reg.showNotification('🔔 ทดสอบแจ้งเตือน VCC เทพา', {
                body: 'ระบบพร้อมรับการแจ้งเตือนนัดหมายพรุ่งนี้, แผนเร่งรัด DTP และเด็กขาดนัดแล้ว',
                icon: './icons/icon-192.png',
                badge: './icons/icon-192.png',
                tag: 'vcc-test-push',
                vibrate: [200, 100, 200],
                data: { url: './index.html#dtpReport' }
            });
        } catch (err) {
            Swal.fire('ทดสอบไม่สำเร็จ', err.message, 'error');
        }
    };

    window.sendBroadcastPushFromAdmin = async function() {
        const { value: formVal } = await Swal.fire({
            title: 'ส่ง Web Push ทันที (Admin)',
            html: `
                <div style="text-align:left;font-size:13px;">
                    <label style="font-weight:600;">ประเภทการแจ้งเตือน</label>
                    <select id="adminPushType" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-bottom:10px;">
                        <option value="appt">📅 แจ้งเตือนนัดหมายพรุ่งนี้</option>
                        <option value="dtp">🚨 สรุปแผนเร่งรัดวัคซีนคอตีบ (DTP)</option>
                        <option value="missed">⚠️ แจ้งเตือนเด็กขาดนัดรับวัคซีน</option>
                        <option value="general">📢 ประกาศทั่วไป</option>
                    </select>
                    <label style="font-weight:600;">หัวข้อแจ้งเตือน</label>
                    <input id="adminPushTitle" value="แจ้งเตือนติดตามวัคซีน — อ.เทพา" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;margin-bottom:10px;">
                    <label style="font-weight:600;">ข้อความ</label>
                    <textarea id="adminPushMsg" rows="3" placeholder="พิมพ์ข้อความแจ้งเตือน..." style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:6px;"></textarea>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: 'ส่ง Push ทันที',
            cancelButtonText: 'ยกเลิก',
            preConfirm: () => ({
                alertType: document.getElementById('adminPushType').value,
                title: document.getElementById('adminPushTitle').value.trim(),
                message: document.getElementById('adminPushMsg').value.trim()
            })
        });
        if (!formVal || !formVal.message) return;

        const targetUrlMap = {
            appt: './index.html#appointments',
            dtp: './index.html#dtpReport',
            missed: './index.html#missing',
            general: './index.html'
        };

        showLoading('กำลังส่ง Web Push...');
        try {
            const { data, error } = await supabaseClient.functions.invoke('send-web-push', {
                body: {
                    title: formVal.title,
                    message: formVal.message,
                    alertType: formVal.alertType,
                    url: targetUrlMap[formVal.alertType] || './index.html'
                }
            });
            hideLoading();
            if (error) throw error;
            Swal.fire('ส่งสำเร็จ', `ส่งแจ้งเตือนสำเร็จ ${data.sent || 0} เครื่อง (ล้มเหลว ${data.failed || 0})`, 'success');
        } catch (err) {
            hideLoading();
            Swal.fire('ไม่สามารถเรียก Edge Function ได้', 'กรุณาตรวจสอบว่าได้ Deploy Supabase Edge Function "send-web-push" และตั้งค่า VAPID Secrets แล้ว (' + err.message + ')', 'warning');
        }
    };
