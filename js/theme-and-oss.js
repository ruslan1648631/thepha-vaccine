// ============================================================
    // THEME CUSTOMIZATION
    // ============================================================
    
    // THEME CUSTOMIZATION
    // ============================================================
    
    // โหลดสีธีมที่บันทึกไว้เมื่อเปิดหน้าเว็บ (ค่าเริ่มต้น: ธีมสาธารณสุขทางการ คมชัดสูง)
    function loadSavedTheme() {
        const themeVer = localStorage.getItem('vcc_theme_ver');
        if (themeVer !== 'moph_v1') {
            localStorage.setItem('vcc_theme_ver', 'moph_v1');
            localStorage.setItem('vcc_theme_c1', '#0F4C81');
            localStorage.setItem('vcc_theme_c2', '#0D9488');
            applyTheme('#0F4C81', '#0D9488');
            return;
        }
        const c1 = localStorage.getItem('vcc_theme_c1');
        const c2 = localStorage.getItem('vcc_theme_c2');
        if (c1 && c2) {
            applyTheme(c1, c2);
        } else {
            applyTheme('#0F4C81', '#0D9488');
        }
    }


    // เปิดหน้าต่างเลือกสี
    window.openThemePicker = function() {
        Swal.fire({
            title: 'เลือกธีมระบบงานสาธารณสุข',
            html: `
                <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: 15px;">
                    <button onclick="applyTheme('#0F4C81', '#0D9488')" style="width: 48px; height: 48px; border-radius: 50%; border: 3px solid #0F4C81; background: linear-gradient(135deg, #0F4C81, #0D9488); cursor: pointer; box-shadow: 0 4px 10px rgba(0,0,0,0.18); transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" title="สาธารณสุขทางการ (MOPH Navy & Teal - ค่าเริ่มต้น)"></button>
                    <button onclick="applyTheme('#047857', '#059669')" style="width: 48px; height: 48px; border-radius: 50%; border: 3px solid #fff; background: linear-gradient(135deg, #047857, #059669); cursor: pointer; box-shadow: 0 4px 10px rgba(0,0,0,0.18); transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" title="เขียวกระทรวงสาธารณสุข (MOPH Emerald)"></button>
                    <button onclick="applyTheme('#0284C7', '#0369A1')" style="width: 48px; height: 48px; border-radius: 50%; border: 3px solid #fff; background: linear-gradient(135deg, #0284C7, #0369A1); cursor: pointer; box-shadow: 0 4px 10px rgba(0,0,0,0.18); transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" title="ฟ้าสาธารณสุข (Clinical Blue)"></button>
                    <button onclick="applyTheme('#1E3A8A', '#2563EB')" style="width: 48px; height: 48px; border-radius: 50%; border: 3px solid #fff; background: linear-gradient(135deg, #1E3A8A, #2563EB); cursor: pointer; box-shadow: 0 4px 10px rgba(0,0,0,0.18); transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" title="น้ำเงินราชการ (Official Royal Blue)"></button>
                    <button onclick="applyTheme('#334155', '#1E293B')" style="width: 48px; height: 48px; border-radius: 50%; border: 3px solid #fff; background: linear-gradient(135deg, #334155, #1E293B); cursor: pointer; box-shadow: 0 4px 10px rgba(0,0,0,0.18); transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" title="เทาเข้มทางการ (Dark Slate)"></button>
                </div>
                <div style="margin-top: 15px; font-size: 13px; color: #475569;">ธีมทุกชุดออกแบบให้ตัวอักษรคมชัด อ่านง่ายทั้งบนคอมพิวเตอร์และมือถือ</div>
            `,
            showConfirmButton: false,
            showCloseButton: true
        });
    };


    // ใช้สีธีมสาธารณสุขทางการ (High-Contrast, Mobile-Friendly)
    window.applyTheme = function(color1, color2) {
        localStorage.setItem('vcc_theme_ver', 'moph_v1');
        localStorage.setItem('vcc_theme_c1', color1);
        localStorage.setItem('vcc_theme_c2', color2);

        let styleEl = document.getElementById('dynamic-theme');
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'dynamic-theme';
            document.head.appendChild(styleEl);
        }

        styleEl.innerHTML = `
            /* ============================================================ */
            /* Official Public Health High-Contrast Theme (MOPH Standard)   */
            /* ============================================================ */
            body, .main-content, #coveragePage, .public-body {
                background: #F1F5F9 !important;
                color: #0F172A !important;
            }

            /* Background Gradients */
            .login-page::before,
            .login-header .icon-wrapper,
            .btn-login,
            .user-avatar,
            .modern-modal .modal-header h3 .icon-wrapper,
            .modern-modal .modal-footer .btn-import {
                background: linear-gradient(135deg, ${color1} 0%, ${color2} 100%) !important;
            }

            /* Topbar (Desktop) */
            .top-bar {
                background: #FFFFFF !important;
                border-bottom: 2px solid #E2E8F0 !important;
                box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06) !important;
                color: #0F172A !important;
            }
            .top-bar-title {
                color: #0F172A !important;
                font-weight: 700 !important;
            }
            .user-name {
                color: #0F172A !important;
                font-weight: 700 !important;
            }
            .user-role {
                color: #475569 !important;
                font-weight: 500 !important;
            }

            /* Topbar (Mobile - สีเข้มตัวอักษรขาวคมชัด) */
            @media (max-width: 768px) {
                .top-bar {
                    background: linear-gradient(135deg, ${color1} 0%, ${color2} 100%) !important;
                    border-bottom: none !important;
                    color: #FFFFFF !important;
                }
                .top-bar .top-bar-title,
                .top-bar .user-name,
                .menu-toggle {
                    color: #FFFFFF !important;
                }
                .top-bar .user-role {
                    color: rgba(255, 255, 255, 0.9) !important;
                }
                .top-bar .logout-btn {
                    background: rgba(255, 255, 255, 0.18) !important;
                    color: #FFFFFF !important;
                    border: 1px solid rgba(255, 255, 255, 0.4) !important;
                }
            }

            /* Sidebar - Official Deep Navy Slate */
            .sidebar {
                background: #0F2942 !important;
                color: #F8FAFC !important;
                border-right: 1px solid #1E3A5F !important;
                box-shadow: 4px 0 18px rgba(15, 23, 42, 0.18) !important;
            }
            .sidebar-header {
                background: rgba(0, 0, 0, 0.14) !important;
                border-bottom: 1px solid rgba(255, 255, 255, 0.14) !important;
                box-shadow: none !important;
                padding: 20px 16px 16px !important;
            }
            .sidebar-header .s-icon {
                background: #FFFFFF !important;
                color: ${color1} !important;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2) !important;
                border-radius: 12px !important;
            }
            .sidebar-header h3 {
                color: #FFFFFF !important;
                font-weight: 700 !important;
            }
            .sidebar-header h4 {
                color: #CBD5E1 !important;
                font-weight: 500 !important;
                font-size: 13px !important;
            }
            .sidebar-header p {
                color: #94A3B8 !important;
            }
            .menu-section {
                color: #93C5FD !important;
                font-size: 11px !important;
                font-weight: 700 !important;
                letter-spacing: 0.6px !important;
            }
            .menu-item {
                color: #E2E8F0 !important;
                border-radius: 10px !important;
                margin: 3px 10px !important;
                padding: 10px 14px !important;
                font-weight: 500 !important;
            }
            .menu-item:hover {
                background: rgba(255, 255, 255, 0.12) !important;
                color: #FFFFFF !important;
                transform: translateX(3px) !important;
            }
            .menu-item.active {
                background: #FFFFFF !important;
                color: #0F2942 !important;
                font-weight: 700 !important;
                box-shadow: 0 3px 10px rgba(0, 0, 0, 0.2) !important;
                border-left: 4px solid ${color2} !important;
            }
            .menu-item i {
                color: #93C5FD !important;
            }
            .menu-item.active i, .menu-item:hover i {
                color: ${color1} !important;
            }

            /* Text & Icons */
            .page-title {
                color: #0F172A !important;
                font-weight: 700 !important;
            }
            .page-title i,
            .stat-icon.blue,
            .chart-card h4 i,
            .map-container h4 i,
            .tracking-card h3 i,
            .rpt-table-title i,
            .rpt-filter-card h4 i,
            .pull-to-refresh {
                color: ${color1} !important;
            }

            /* Action Buttons */
            .btn-search-child, .btn-filter, .btn-rpt-search, .btn-submit, .rpt-count-tag, .rpt-mini-bar, .swal2-confirm {
                background: linear-gradient(135deg, ${color1} 0%, ${color2} 100%) !important;
                color: #FFFFFF !important;
                border: none !important;
                box-shadow: 0 3px 10px rgba(15, 76, 129, 0.25) !important;
            }

            /* Cards - Clean Clinical White with Crisp Border */
            .stat-card, .chart-card, .map-container, .data-table, .rpt-table-card, .rpt-filter-card, .cv-header-card, .cv-card, .section-card {
                background: #FFFFFF !important;
                border-radius: 14px !important;
                border: 1px solid #CBD5E1 !important;
                box-shadow: 0 2px 10px rgba(15, 23, 42, 0.05) !important;
            }
            .stat-card:hover {
                transform: translateY(-2px) !important;
                box-shadow: 0 6px 18px rgba(15, 23, 42, 0.1) !important;
            }

            /* 4 Stat Cards (Official Clinical High-Contrast) */
            .stat-card.blue {
                background: #FFFFFF !important;
                border-top: 4px solid #0F4C81 !important;
                border-left: 1px solid #CBD5E1 !important;
            }
            .stat-card.blue .stat-icon {
                background: #E0F2FE !important;
                color: #0F4C81 !important;
                border-radius: 12px !important;
            }
            .stat-card.green {
                background: #FFFFFF !important;
                border-top: 4px solid #059669 !important;
                border-left: 1px solid #CBD5E1 !important;
            }
            .stat-card.green .stat-icon {
                background: #DCFCE7 !important;
                color: #047857 !important;
                border-radius: 12px !important;
            }
            .stat-card.orange {
                background: #FFFFFF !important;
                border-top: 4px solid #D97706 !important;
                border-left: 1px solid #CBD5E1 !important;
            }
            .stat-card.orange .stat-icon {
                background: #FEF3C7 !important;
                color: #B45309 !important;
                border-radius: 12px !important;
            }
            .stat-card.red {
                background: #FFFFFF !important;
                border-top: 4px solid #DC2626 !important;
                border-left: 1px solid #CBD5E1 !important;
            }
            .stat-card.red .stat-icon {
                background: #FEE2E2 !important;
                color: #B91C1C !important;
                border-radius: 12px !important;
            }

            .stat-info h3 { color: #334155 !important; font-weight: 600 !important; font-size: 13.5px !important; }
            .stat-info .number { color: #0F172A !important; font-weight: 800 !important; font-size: 32px !important; }
            .stat-info .sub { color: #475569 !important; font-weight: 500 !important; font-size: 12.5px !important; }

            /* Filter Bar & Inputs (คมชัดสูงบนมือถือ) */
            .filter-bar {
                background: #FFFFFF !important;
                border-radius: 14px !important;
                padding: 16px 18px !important;
                border: 1px solid #CBD5E1 !important;
                box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04) !important;
            }
            .filter-group label, .form-group label {
                color: #1E293B !important;
                font-weight: 600 !important;
            }
            .filter-group input, .filter-group select, .form-group input, .form-group select, .form-group textarea {
                background: #FFFFFF !important;
                border: 1.5px solid #94A3B8 !important;
                border-radius: 10px !important;
                color: #0F172A !important;
                font-weight: 500 !important;
            }
            .form-group input:focus, .form-group select:focus, .form-group textarea:focus,
            .filter-group input:focus, .filter-group select:focus {
                border-color: ${color1} !important;
                box-shadow: 0 0 0 3px ${color1}25 !important;
            }

            /* Buttons */
            .btn-reset, #rptResetBtn {
                background: #E2E8F0 !important;
                color: #1E293B !important;
                border: 1px solid #CBD5E1 !important;
                border-radius: 10px !important;
                font-weight: 600 !important;
            }
            .btn-reset:hover, #rptResetBtn:hover {
                background: #CBD5E1 !important;
                color: #0F172A !important;
            }

            /* Data Tables */
            .data-table th, table.dataTable thead th {
                background: #E2E8F0 !important;
                color: #0F172A !important;
                font-weight: 700 !important;
                border-bottom: 2px solid #94A3B8 !important;
            }
            .data-table td, table.dataTable tbody td {
                border-bottom: 1px solid #E2E8F0 !important;
                color: #0F172A !important;
            }
            .data-table tr:hover td, table.dataTable tbody tr:hover td {
                background: #F1F5F9 !important;
            }

            /* Bottom Nav Mobile */
            .bottom-nav {
                background: #FFFFFF !important;
                border-top: 2px solid #CBD5E1 !important;
                box-shadow: 0 -2px 10px rgba(15, 23, 42, 0.08) !important;
            }
            .bottom-nav-item {
                color: #475569 !important;
                font-weight: 600 !important;
            }
            .bottom-nav-item.active {
                color: ${color1} !important;
                font-weight: 700 !important;
            }

            /* Modals */
            .modal-content, .modern-modal .modal-content {
                background: #FFFFFF !important;
                border-radius: 16px !important;
                border: 1px solid #CBD5E1 !important;
                box-shadow: 0 16px 40px rgba(15, 23, 42, 0.25) !important;
            }
            .modal-header, .modern-modal .modal-header {
                background: #F8FAFC !important;
                border-bottom: 1px solid #E2E8F0 !important;
                border-radius: 16px 16px 0 0 !important;
            }
            .modal-header h3, .modern-modal .modal-header h3 {
                color: #0F172A !important;
            }

            /* User Avatar */
            .user-avatar {
                background: linear-gradient(135deg, ${color1} 0%, ${color2} 100%) !important;
                color: #FFFFFF !important;
                box-shadow: 0 2px 8px rgba(15, 76, 129, 0.25) !important;
            }
        `;

        // ปิด Modal (ถ้าเปิดอยู่)
        if (Swal.isVisible()) Swal.close();
    };


    // ============================================================
    // OSS - ONE STOP SERVICE PAGE
    // ============================================================
    window.loadOssPage = async function() {
        const page = document.getElementById('ossPage');
        if (!page) return;
        page.innerHTML = '';
        page.classList.add('active');

        page.innerHTML = `
        <div class="page-title"><i class="fas fa-concierge-bell"></i> OSS — บริการค้นหาและจัดการเด็กทุกอย่างจากจุดเดียว</div>
        <div style="background:#fff;border-radius:16px;box-shadow:0 2px 12px rgba(0,0,0,.07);padding:24px;margin-bottom:20px;">
          <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
            <input type="text" id="ossSearchInput" placeholder="พิมพ์ชื่อ-สกุล, เลขบัตร 13 หลัก, หรือ HN..." style="flex:1;min-width:220px;padding:10px 16px;border:1px solid #d1d5db;border-radius:10px;font-size:15px;">
            <button onclick="doOssSearch()" class="btn-search-child" style="padding:10px 24px;font-size:15px;"><i class="fas fa-search"></i> ค้นหา</button>
            <button onclick="document.getElementById('ossSearchInput').value='';document.getElementById('ossResultArea').innerHTML='<div style=text-align:center;color:#aaa;padding:40px>พิมพ์ชื่อเพื่อค้นหา</div>';" style="padding:10px 18px;background:#f1f5f9;border:none;border-radius:10px;cursor:pointer;"><i class="fas fa-times"></i> ล้าง</button>
          </div>
          <div style="margin-top:10px;font-size:12.5px;color:#64748b;">
            <i class="fas fa-lightbulb" style="color:#f59e0b;"></i> ค้นหาครอบคลุมทุกสถานพยาบาล และทุก Type (1, 2, 3, 4)
          </div>
        </div>
        <div id="ossResultArea" style="min-height:200px;">
          <div style="text-align:center;color:#aaa;padding:40px;">พิมพ์ชื่อเพื่อค้นหา</div>
        </div>`;

        setTimeout(function() {
            const inp = document.getElementById('ossSearchInput');
            if (inp) inp.addEventListener('keydown', function(e) { if (e.key === 'Enter') doOssSearch(); });
        }, 100);
    };

    window.doOssSearch = async function() {
        const kw = (document.getElementById('ossSearchInput') || {}).value || '';
        if (!kw.trim() || kw.trim().length < 2) {
            return Swal.fire('แจ้งเตือน', 'กรุณาพิมพ์อย่างน้อย 2 ตัวอักษร', 'warning');
        }
        const area = document.getElementById('ossResultArea');
        area.innerHTML = '<div style="text-align:center;padding:30px;color:#64748b;"><i class="fas fa-spinner fa-spin fa-2x"></i><div style="margin-top:10px;">กำลังค้นหา...</div></div>';

        try {
            const isAmpur = isAdminAmpurUser() || isSpecialOfficerUser();
            const userHcode = APP.currentUser ? APP.currentUser.hcode : '';

            let query = supabaseClient.from('data').select('hcode,CID,HN,fullname,DOB,type,moo,villname,subdistname,house,phone');
            if (!isAmpur && userHcode) query = query.eq('hcode', userHcode);

            const { data: allData, error } = await query.limit(2000);
            if (error) throw error;

            const kwLower = kw.trim().toLowerCase();
            const matched = (allData || []).filter(function(row) {
                const name = String(row.fullname || '').toLowerCase();
                const cid = String(row.CID || '').toLowerCase();
                const hn = String(row.HN || '').toLowerCase();
                return name.includes(kwLower) || cid.includes(kwLower) || hn.includes(kwLower);
            });

            if (matched.length === 0) {
                area.innerHTML = '<div style="text-align:center;color:#ef4444;padding:40px;"><i class="fas fa-search fa-2x" style="margin-bottom:12px;display:block;"></i>ไม่พบข้อมูลเด็กที่ตรงกับ &ldquo;' + esc(kw) + '&rdquo;</div>';
                return;
            }

            area.innerHTML = '<div style="margin-bottom:12px;color:#64748b;font-size:13px;"><i class="fas fa-check-circle" style="color:#10b981;"></i> พบ <strong>' + matched.length + '</strong> รายการ</div>' +
                '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px;">' +
                matched.map(function(row) {
                    const age = ossCalcAge(row.DOB);
                    const hosName = esc(getFacilityDisplayName(row.hcode));
                    const pid = esc(String(row.CID || row.HN || '-'));
                    const firstName = esc((row.fullname || 'U')[0]);
                    const fullname = esc(row.fullname || '-');
                    const villname = esc(row.villname || '-');
                    const moo = row.moo || '-';
                    const typeNum = row.type || '-';
                    const cidStr = String(row.CID || row.HN || '');
                    const hcodeStr = String(row.hcode || '');
                    return '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:18px;box-shadow:0 2px 8px rgba(0,0,0,.05);">' +
                        '<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">' +
                        '<div style="width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,#E8846A,#F4A490);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:16px;">' + firstName + '</div>' +
                        '<div><div style="font-weight:600;color:#0f172a;">' + fullname + '</div>' +
                        '<div style="font-size:12px;color:#64748b;">' + hosName + ' | หมู่ ' + moo + '</div></div></div>' +
                        '<div style="font-size:12.5px;color:#475569;display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;margin-bottom:14px;">' +
                        '<div><i class="fas fa-id-card" style="width:14px;color:#94a3b8;"></i> ' + pid + '</div>' +
                        '<div><i class="fas fa-birthday-cake" style="width:14px;color:#94a3b8;"></i> ' + age + '</div>' +
                        '<div><i class="fas fa-home" style="width:14px;color:#94a3b8;"></i> ' + villname + '</div>' +
                        '<div><i class="fas fa-tag" style="width:14px;color:#94a3b8;"></i> Type ' + typeNum + '</div>' +
                        '</div>' +
                        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                        '<button onclick="viewChildFromMap(\'' + cidStr.replace(/'/g, "\\'") + '\',\'' + (row.fullname||'').replace(/'/g, "\\'") + '\')" style="flex:1;padding:7px 10px;background:#0284c7;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:12px;min-width:80px;"><i class="fas fa-history"></i> ประวัติวัคซีน</button>' +
                        '<button onclick="ossGoTrack(\'' + cidStr.replace(/'/g, "\\'") + '\',\'' + (row.fullname||'').replace(/'/g, "\\'") + '\',\'' + hcodeStr + '\',\'' + moo + '\')" style="flex:1;padding:7px 10px;background:#10b981;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:12px;min-width:80px;"><i class="fas fa-clipboard-check"></i> บันทึกติดตาม</button>' +
                        '</div>' +
                        '</div>';
                }).join('') +
                '</div>';
        } catch(e) {
            area.innerHTML = '<div style="color:#ef4444;padding:20px;">เกิดข้อผิดพลาด: ' + esc(e.message) + '</div>';
        }
    };

    window.ossGoTrack = function(childId, childName, hcode, moo) {
        navigateTo('trackingForm');
        setTimeout(function() {
            const inp = document.querySelector('#trackingSearchInput') || document.querySelector('.search-input');
            if (inp) { inp.value = childName; inp.dispatchEvent(new Event('input')); }
        }, 800);
    };

    function ossCalcAge(dob) {
        try {
            if (!dob) return '-';
            let d = new Date(dob);
            if (isNaN(d.getTime())) return '-';
            const now = new Date();
            let y = now.getFullYear() - d.getFullYear();
            let m = now.getMonth() - d.getMonth();
            if (m < 0) { y--; m += 12; }
            if (y === 0) return m + ' เดือน';
            return y + ' ปี ' + m + ' เดือน';
        } catch(e) { return '-'; }
    }

    // ============================================================
    // EDIT TRACKING RECORD MODAL
    // ============================================================
    window.onDeleteTrackingClick = async function(btn) {
        try {
            let itemStr = decodeURIComponent(btn.getAttribute('data-item') || '');
            let item = JSON.parse(itemStr);
            if (!item) return;

            let res = await Swal.fire({
                title: 'ยืนยันการลบรายการติดตาม?',
                html: '<div style="text-align:left;font-size:0.95rem;color:#475569;line-height:1.6;">' +
                        '<p><strong>ชื่อเด็ก:</strong> ' + (item.ChildName || '-') + '</p>' +
                        '<p><strong>ผู้บันทึก:</strong> ' + (item.Reporter || '-') + '</p>' +
                        '<p><strong>วันที่:</strong> ' + (formatDate(item.Timestamp) || '-') + '</p>' +
                        '<p style="color:#ef4444;margin-top:8px;">คำเตือน: ข้อมูลนี้จะถูกลบออกจากฐานข้อมูล VCC_tracking อย่างถาวร</p>' +
                       '</div>',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#ef4444',
                cancelButtonColor: '#94a3b8',
                confirmButtonText: '<i class="fas fa-trash-alt me-1"></i> ลบรายการ',
                cancelButtonText: 'ยกเลิก'
            });

            if (!res.isConfirmed) return;

            showLoading('กำลังลบข้อมูลการติดตาม...');

            // Delete from Supabase
            if (typeof SUPABASE_CLIENT !== 'undefined' && SUPABASE_CLIENT) {
                let q = SUPABASE_CLIENT.from('VCC_tracking').delete();
                if (item.Timestamp) q = q.eq('Timestamp', item.Timestamp);
                if (item.Reporter) q = q.eq('Reporter', item.Reporter);
                if (item.ChildId) q = q.eq('ChildId', item.ChildId);
                let { error } = await q;
                if (error) throw error;
            }

            // Delete from local cache
            if (APP.trackingData && Array.isArray(APP.trackingData)) {
                APP.trackingData = APP.trackingData.filter(function(t) {
                    if (item.Timestamp && t.Timestamp === item.Timestamp && item.Reporter && t.Reporter === item.Reporter) return false;
                    if (item.ChildId && t.ChildId === item.ChildId && item.Timestamp && t.Timestamp === item.Timestamp) return false;
                    return true;
                });
            }

            await logActivity('DELETE_TRACKING', 'ลบประวัติการติดตาม ' + (item.ChildName || '') + ' (' + (item.ChildId || '') + ')');
            hideLoading();
            Swal.fire({ icon: 'success', title: 'ลบข้อมูลสำเร็จ', timer: 1500, showConfirmButton: false });

            if (typeof renderTrackingReportTable === 'function') {
                renderTrackingReportTable();
            } else if (typeof filterTrackingReport === 'function') {
                filterTrackingReport();
            }
        } catch (err) {
            hideLoading();
            console.error('Delete tracking error:', err);
            Swal.fire('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถลบข้อมูลได้', 'error');
        }
    };
window.onDeleteTrackingByIndex = async function(idx) {
    try {
        let list = (window._currentTrackingFilteredList && window._currentTrackingFilteredList.length > 0) 
            ? window._currentTrackingFilteredList 
            : (APP.rptAllRecords && APP.rptAllRecords.length > 0 ? APP.rptAllRecords : (APP.trackingData || []));
        
        let item = list[idx];
        if (!item) {
            return Swal.fire('ข้อผิดพลาด', 'ไม่พบข้อมูลรายการที่ต้องการลบ', 'error');
        }

        const childName = item.childName || item.ChildName || '-';
        const reporter = item.reporter || item.Reporter || '-';
        const timestamp = item.timestamp || item.Timestamp || '-';
        const status = item.status || item.Status || '-';
        const rawTime = item.rawTimestamp || item.timestamp || item.Timestamp || '';
        const cid = item.childId || item.ChildId || item.cid || '';

        let res = await Swal.fire({
            title: '<i class="fas fa-trash-alt" style="color:#ef4444;"></i> ยืนยันการลบรายการติดตาม?',
            html: '<div style="text-align:left;font-size:0.95rem;color:#475569;line-height:1.7;background:#f8fafc;padding:12px 16px;border-radius:8px;border:1px solid #e2e8f0;margin-top:10px;">' +
                    '<p style="margin:4px 0;"><strong>ชื่อเด็ก:</strong> ' + esc(childName) + '</p>' +
                    '<p style="margin:4px 0;"><strong>ผู้บันทึก:</strong> ' + esc(reporter) + '</p>' +
                    '<p style="margin:4px 0;"><strong>วันที่บันทึก:</strong> ' + esc(formatDateTime(timestamp) || timestamp) + '</p>' +
                    '<p style="margin:4px 0;"><strong>ผลการติดตาม:</strong> ' + esc(status) + '</p>' +
                    '<p style="color:#ef4444;margin:8px 0 0 0;font-size:12px;"><i class="fas fa-exclamation-triangle"></i> ข้อมูลนี้จะถูกลบออกจากฐานข้อมูลอย่างถาวร</p>' +
                   '</div>',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#94a3b8',
            confirmButtonText: '<i class="fas fa-trash-alt me-1"></i> ยืนยันลบ',
            cancelButtonText: 'ยกเลิก'
        });

        if (!res.isConfirmed) return;

        showLoading('กำลังลบข้อมูลการติดตาม...');

        // 1. Delete from Supabase VCC_tracking
        if (typeof supabaseClient !== 'undefined' && supabaseClient) {
            let q = supabaseClient.from('VCC_tracking').delete();
            let hasCondition = false;
            if (rawTime) { q = q.eq('Timestamp', rawTime); hasCondition = true; }
            else if (timestamp && timestamp !== '-') { q = q.eq('Timestamp', timestamp); hasCondition = true; }
            
            if (reporter && reporter !== '-') { q = q.eq('Reporter', reporter); hasCondition = true; }
            if (cid && cid !== '-') { q = q.eq('ChildId', cid); hasCondition = true; }

            if (hasCondition) {
                let { error } = await q;
                if (error) console.warn('Supabase delete VCC_tracking warning:', error);
            }
        }

        // 2. Delete from Supabase Activity_Log if needed or call GAS delete
        try {
            if (typeof callGAS === 'function') {
                await callGAS('deleteTrackingRecord', [{
                    timestamp: rawTime || timestamp,
                    reporter: reporter,
                    childName: childName,
                    childId: cid
                }]);
            }
        } catch(e) { console.warn('callGAS deleteTrackingRecord ignored:', e); }

        // 3. Remove from in-memory arrays
        if (APP.rptAllRecords && Array.isArray(APP.rptAllRecords)) {
            APP.rptAllRecords = APP.rptAllRecords.filter(t => t !== item);
        }
        if (APP.trackingData && Array.isArray(APP.trackingData)) {
            APP.trackingData = APP.trackingData.filter(t => t !== item);
        }
        if (window._currentTrackingFilteredList && Array.isArray(window._currentTrackingFilteredList)) {
            window._currentTrackingFilteredList = window._currentTrackingFilteredList.filter(t => t !== item);
        }

        await logActivity('DELETE_TRACKING', 'ลบประวัติการติดตาม ' + childName + ' (ผู้บันทึก: ' + reporter + ')');
        hideLoading();
        Swal.fire({ icon: 'success', title: 'ลบรายการเรียบร้อยแล้ว', timer: 1500, showConfirmButton: false });

        // 4. Re-render table
        if (typeof filterTrackingReport === 'function') {
            filterTrackingReport();
        } else if (typeof renderRptTable === 'function') {
            renderRptTable(APP.rptAllRecords || [], (APP.rptAllRecords || []).length);
        } else if (typeof renderTrackingReportTable === 'function') {
            renderTrackingReportTable();
        }
    } catch (err) {
        hideLoading();
        console.error('Delete tracking error:', err);
        Swal.fire('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถลบข้อมูลได้', 'error');
    }
};
window.onEditTrackingClick = function(idx) { const r = (APP.rptAllRecords || [])[idx]; if (!r) return Swal.fire('ผิดพลาด', 'ไม่พบข้อมูลรายการ', 'error'); openEditTrackingModal(r); };
    window.openEditTrackingModal = function(r) {
        if (typeof r === 'string') {
            try { r = JSON.parse(r); } catch(e) { return Swal.fire('ผิดพลาด', 'ไม่สามารถอ่านข้อมูลได้', 'error'); }
        }

        const statusOptions = ['ตามนัดปกติ','ยินยอมฉีดวัคซีนตามนัด','นัดมา รพ.สต.','ฉีดแล้วที่อื่น','ขาดนัด','ปฏิเสธวัคซีน','ย้ายที่อยู่','อื่นๆ'];
        const opts = statusOptions.map(function(s) {
            return '<option value="' + s + '"' + (r.status === s ? ' selected' : '') + '>' + s + '</option>';
        }).join('');

        Swal.fire({
            title: '<i class="fas fa-edit" style="color:#0284c7;"></i> แก้ไขการติดตาม',
            html: '<div style="text-align:left;">' +
                '<div style="background:#f8fafc;border-radius:8px;padding:12px;margin-bottom:14px;font-size:13px;">' +
                '<b>' + esc(r.childName || r.ChildName || '-') + '</b><br>' +
                '<span style="color:#64748b;">หมู่: ' + esc(r.village || '-') + ' | วัคซีน: ' + esc(r.vaccine || '-') + '</span>' +
                '</div>' +
                '<label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">สถานะการติดตาม</label>' +
                '<select id="editTrackStatus" style="width:100%;padding:8px;border:1px solid #d1d5db;border-radius:8px;margin-bottom:12px;">' + opts + '</select>' +
                '<label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">หมายเหตุ / ข้อมูลเพิ่มเติม</label>' +
                '<textarea id="editTrackRemarks" rows="3" style="width:100%;padding:8px;border:1px solid #d1d5db;border-radius:8px;resize:vertical;">' + esc(r.remarks || r.Remarks || '') + '</textarea>' +
                '</div>',
            showCancelButton: true,
            confirmButtonText: '<i class="fas fa-save"></i> บันทึก',
            cancelButtonText: 'ยกเลิก',
            confirmButtonColor: '#0284c7',
            preConfirm: function() {
                return {
                    status: document.getElementById('editTrackStatus').value,
                    remarks: document.getElementById('editTrackRemarks').value.trim()
                };
            }
        }).then(async function(result) {
            if (!result.isConfirmed) return;
            const newData = result.value;
            showLoading('กำลังบันทึก...');
            try {
                const childId = r.childId || r.ChildId || r.childID || '';
                const timestamp = r.timestamp || r.Timestamp || '';
                let updateRes;
                if (childId && timestamp) {
                    updateRes = await supabaseClient.from('VCC_tracking')
                        .update({ Status: newData.status, Remarks: newData.remarks })
                        .eq('ChildId', String(childId))
                        .eq('Timestamp', String(timestamp));
                } else if (childId) {
                    updateRes = await supabaseClient.from('VCC_tracking')
                        .update({ Status: newData.status, Remarks: newData.remarks })
                        .eq('ChildId', String(childId));
                } else {
                    throw new Error('ไม่สามารถระบุรายการที่จะแก้ไขได้');
                }
                hideLoading();
                if (updateRes && updateRes.error) throw updateRes.error;
                Swal.fire({ icon: 'success', title: 'บันทึกสำเร็จ', text: 'แก้ไขสถานะการติดตามเรียบร้อย', timer: 1500, showConfirmButton: false });
                setTimeout(doLoadReport, 500);
            } catch(e) {
                hideLoading();
                Swal.fire('ผิดพลาด', e.message || String(e), 'error');
            }
        });
    };


    // สั่งให้รันฟังก์ชันโหลดสีทันที
    loadSavedTheme();
    window.cascadeVillageOptions = function(hcode, targetDropdownId) {
        const vilSelect = document.getElementById(targetDropdownId);
        if (!vilSelect) return;
        
        // กรองข้อมูลหมู่บ้านจาก Cache ที่โหลดมาเก็บไว้
        let filtered = APP.villagesCache || [];
        if (hcode && hcode !== 'ทั้งหมด') {
            const hNorm = String(hcode).replace(/^0+/, '');
            filtered = filtered.filter(v => {
                const vNorm = String(v.hcode || '').replace(/^0+/, '');
                return vNorm === hNorm;
            });
        }
        
        filtered.sort((a, b) => (Number(a.village_no || a.no) || 0) - (Number(b.village_no || b.no) || 0));

        let html = '<option value="ทั้งหมด">ทั้งหมด</option>';
        html += filtered.map(v => {
            const vName = v.village_name || v.name || '';
            const no = v.village_no || v.no;
            const label = (no && no !== '-' && no !== '0' && !vName.includes('หมู่')) ? ('หมู่ที่ ' + no + ' ' + vName) : vName;
            return `<option value="${esc(vName)}">${esc(label)}</option>`;
        }).join('');
        
        vilSelect.innerHTML = html;

        // ดึงจาก getOfficerVillagesForFacility เพิ่มเติมเพื่อให้ได้รายชื่อหมู่บ้านครบถ้วนที่สุด
        if (hcode && hcode !== 'ทั้งหมด' && typeof getOfficerVillagesForFacility === 'function') {
            getOfficerVillagesForFacility(hcode).then(vList => {
                if (vList && vList.length > 0 && (filtered.length === 0 || vList.length > filtered.length)) {
                    let newHtml = '<option value="ทั้งหมด">ทั้งหมด</option>';
                    newHtml += vList.map(v => {
                        const val = v.rawName || v.name;
                        return `<option value="${esc(val)}">${esc(v.name)}</option>`;
                    }).join('');
                    vilSelect.innerHTML = newHtml;
                }
            });
        }
    };
    // ============================================================
    // AUTO LOGOUT (30 MINUTES INACTIVITY)
    // ============================================================
    let inactivityTimer;
    const INACTIVITY_LIMIT = 30 * 60 * 1000; // 30 นาที (หน่วยเป็นมิลลิวินาที)


    function resetInactivityTimer() {
        // ล้างเวลาเก่าทิ้ง
        clearTimeout(inactivityTimer);
        
        
        // ถ้าระบบไม่ได้ล็อกอินอยู่ (อยู่หน้าล็อกอิน) ไม่ต้องจับเวลา
        if (!APP || !APP.currentUser) return;


        // เริ่มจับเวลาใหม่
        inactivityTimer = setTimeout(function() {
            // แจ้งเตือนผู้ใช้เมื่อหมดเวลา
            Swal.fire({
                icon: 'warning',
                title: 'หมดเวลาเซสชัน',
                text: 'ระบบได้ทำการล็อกเอาท์อัตโนมัติเนื่องจากไม่มีการใช้งานเกิน 30 นาที เพื่อความปลอดภัย',
                confirmButtonText: 'ตกลง',
                confirmButtonColor: '#0284c7',
                allowOutsideClick: false,
                allowEscapeKey: false
            }).then(() => {
                logout(); // เรียกใช้ฟังก์ชัน logout เดิมของระบบเพื่อลบ session และกลับไปหน้าล็อกอิน
            });
        }, INACTIVITY_LIMIT);
    }


    // รายการเหตุการณ์ (Events) ที่ถือว่าผู้ใช้ยังใช้งานหน้าเว็บอยู่
    const activityEvents = [
        'mousemove', 'mousedown', 'keypress', 'DOMMouseScroll', 
        'mousewheel', 'touchmove', 'MSPointerMove', 'scroll', 'click'
    ];
    
    
    // ผูก Event Listener เข้ากับเอกสารทั้งหมด
    activityEvents.forEach(function(eventName) {
        document.addEventListener(eventName, resetInactivityTimer, true);
    });

    // ============================================================
    // ACTION BUTTONS & STATUS CHANGE
    // ============================================================

    // ACTION BUTTONS & STATUS CHANGE
    // ============================================================

    // 1. ฟังก์ชันสำหรับเชื่อมปุ่มรูปตา (ดูรายละเอียด) ให้ทำงาน
    window.viewChild = window.viewChildFromMap;


    // 2. ฟังก์ชันสำหรับเปลี่ยนสถานะเด็กจาก Dropdown ในตาราง
    window.changeStatus = async function(childName, selectEl) {
        const newStatus = selectEl.value;
        const childId = selectEl.getAttribute('data-childid') || '';
        
        
        // ถ้าเลือกตัวเลือกว่างๆ ให้ข้ามไป
        if (!newStatus) return;

        const r = await Swal.fire({
            title: 'ยืนยันเปลี่ยนสถานะ',
            text: `ต้องการเปลี่ยนสถานะของ "${childName}" เป็น "${newStatus}" ใช่หรือไม่?`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#28c76f',
            confirmButtonText: 'ยืนยัน',
            cancelButtonText: 'ยกเลิก'
        });


        // ถ้าผู้ใช้กดยกเลิก ให้รีเซ็ตค่า Dropdown กลับเป็นค่าว่าง
        if (!r.isConfirmed) {
            selectEl.value = ""; 
            return;
        }

        showLoading('กำลังอัปเดตสถานะ...');
        try {
            // ดึงชื่อผู้ใช้ปัจจุบันเพื่อส่งไปเก็บบันทึกว่าใครเป็นคนเปลี่ยนสถานะ
            const reporter = APP.currentUser.username;
            
            
            // ส่งข้อมูลแบบ Object payload พร้อมเครื่องหมาย [ปรับสถานะ] เพื่อให้คงสถานะล่าสุดหลังรีเฟรช
            const childInfo = (window.CHILD_DETAIL_MAP && childId && window.CHILD_DETAIL_MAP[String(childId).trim()]) || {};
            const statusPayload = {
                cid: childInfo.cid || childId || '',
                hn: childInfo.hn || '',
                fullname: childName,
                village: childInfo.village || '-',
                status: newStatus,
                reporter: reporter,
                notes: `[ปรับสถานะ] เปลี่ยนสถานะเป็น "${newStatus}" จากหน้ารายชื่อ`
            };
            const res = await callGAS('updateChildStatus', [statusPayload]);
            hideLoading();
            
            if (res.success) {
                Swal.fire({ icon: 'success', title: 'อัปเดตสถานะสำเร็จ', timer: 1500, showConfirmButton: false });
                
                
                // รีเฟรชตารางตามหน้าเว็บที่เปิดอยู่ปัจจุบัน เพื่อให้แสดงผลสถานะใหม่
                if (APP.currentPage === 'children') {
                    if (typeof doChildSearch === 'function') doChildSearch();
                } else if (APP.currentPage === 'missing') {
                    if (typeof doMissingSearch === 'function') doMissingSearch();
                }
            } else {
                Swal.fire('ผิดพลาด', res.message, 'error');
                selectEl.value = "";
            }
        } catch (e) {
            hideLoading();
            Swal.fire('ผิดพลาด', e.message, 'error');
            selectEl.value = "";
        }
    };
    console.log('✅ ระบบติดตามวัคซีนเด็ก 0-5 ปี พร้อมทำงาน');
