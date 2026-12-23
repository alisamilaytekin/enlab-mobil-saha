// ============================================================================
// HIZLI RAPOR - 01-CORE.JS
// Açıklama: Çekirdek Sistem, AppState, Auth, Navigasyon, Modal ve Toastlar
// Satır Aralığı: 1 - 1685 (1685 satır)
// ============================================================================



function calculateInspectionProgress(insp, fd) {

    let total = 0;

    let answered = 0;

    let defects = 0;



    if (String(insp.template_id) === '2201' && AppState.electricalTemplate) {

        (AppState.electricalTemplate.areas || []).forEach(a => {

            (a.topics || []).forEach(t => {

                (t.questions || []).forEach(q => {

                    if (q.type === 'YesNo') {

                        total++;

                        const ans = fd.answers?.[`q_${q.guid}`];

                        if (ans) answered++;

                        if (ans === 'Uygun Değil' || ans === 'Kısmen Uygun') defects++;

                    }

                });

            });

        });

    } else if (String(insp.template_id) === '2202' && fd.grounding) {

        total = (fd.grounding.points || []).length || 1;

        (fd.grounding.points || []).forEach(p => {

            if (p.point && p.zxRx) answered++;

            if (p.result && p.result !== 'Not-1' && p.result !== 'Not-4') defects++;

        });

    } else if (String(insp.template_id) === '2205' && fd.generator) {

        const schema = window.getDynamicSchemaForEquipment(insp.template_id, insp.equipment_name);

        total = (schema.visualChecks || []).length || 10;

        (schema.visualChecks || []).forEach((_, idx) => {

            const c = fd.specializedChecks?.[`chk_${idx}`];

            if (c) answered++;

            if (c === 'Uygun Değil') defects++;

        });

    } else {

        total = 10;

        answered = 5;

    }



    const percent = total > 0 ? Math.min(100, Math.round((answered / total) * 100)) : 100;

    const unanswered = Math.max(0, total - answered);

    return { total, answered, unanswered, defects, percent };


}



// ============================================================================

// ENLAB v2.7.90 FULL APPLICATION ENGINE (Part A: Core, Normalizers, Navigation, Lists & Work Orders)

// ============================================================================



// ============================================================================

// COMPANY BRANDING & WHITE-LABEL CUSTOMIZATION ENGINE

// ============================================================================

const DEFAULT_COMPANY_BRANDING = {

    companyFullName: 'Mühendislik Muayene ve Periyodik Kontrol Hizmetleri',

    companyShortName: 'Hızlı Rapor',

    companyAddress: 'İstanbul / Türkiye',

    companyPhone: '',

    companyEmail: '',

    companyWeb: '',

    customCompanyLogo: null,

    customTurkakLogo: null,

    showTurkakLogo: true,

    accreditationNo: 'AB-0227-M',

    accreditationStandard: 'TS EN ISO/IEC 17020',

    reportNoPrefix: 'HZL-',

    defaultRevisionInfo: 'REV.00',

    footerDisclaimer: 'Muayene sonuçları sadece talep edilen hizmet veya muayene edilen ürün/parti veya proses ile ilgili olup, başka hizmet veya muayene edilmeyen ürün/ parti veya proses için geçerli değildir. Muayene raporları {COMPANY_NAME} ve müşterinin onayı olmaksızın kısmi olarak veya tamamen kopya edilip çoğaltılamaz. İmzasız raporlar geçersizdir. Bu rapor elektronik ortamda bir nüsha olarak hazırlanmıştır.'

};




const CompanySettingsManager = {

    STORAGE_KEY: 'enlab_company_branding_v3',



    getSettings() {

        try {

            let raw = localStorage.getItem(this.STORAGE_KEY);

            if (!raw) {

                // Check legacy v2 storage and migrate

                const legacy = localStorage.getItem('enlab_company_branding_v2');

                if (legacy) {

                    const parsed = JSON.parse(legacy);

                    if (parsed.companyShortName === 'TEKKOMER' || parsed.companyShortName === 'ENLAB') parsed.companyShortName = 'Hızlı Rapor';

                    if (parsed.companyFullName && parsed.companyFullName.includes('TEKNİK KONTROL MERKEZİ')) {

                        parsed.companyFullName = DEFAULT_COMPANY_BRANDING.companyFullName;

                    }

                    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(parsed));

                    return { ...DEFAULT_COMPANY_BRANDING, ...parsed };


                }

            } else {

                const parsed = JSON.parse(raw);

                if (parsed.companyShortName === 'TEKKOMER' || parsed.companyShortName === 'ENLAB') parsed.companyShortName = 'Hızlı Rapor';
                if (parsed.companyFullName && /KOMTROL/i.test(parsed.companyFullName)) {
                    parsed.companyFullName = parsed.companyFullName.replace(/KOMTROL/gi, 'KONTROL');
                    try { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(parsed)); } catch (e) {}
                }

                return { ...DEFAULT_COMPANY_BRANDING, ...parsed };


            }

        } catch (e) {

            console.error('CompanySettingsManager load error:', e);

        }

        return { ...DEFAULT_COMPANY_BRANDING };


    },



    saveSettings(newSettings) {

        try {

            const current = this.getSettings();

            const merged = { ...current, ...newSettings };


            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(merged));

            this.syncHeaderTitle();

            return { success: true, message: 'Şirket ve rapor ayarları başarıyla kaydedildi.' };


        } catch (e) {

            console.error('CompanySettingsManager save error:', e);

            return { success: false, message: 'Ayarlar kaydedilemedi: ' + e.message };


        }

    },



    resetToDefault() {

        try {

            localStorage.removeItem(this.STORAGE_KEY);

            localStorage.removeItem('enlab_company_branding_v2');

            this.syncHeaderTitle();

            return { success: true, message: 'Varsayılan şirket ve rapor ayarlarına sıfırlandı.' };


        } catch (e) {

            return { success: false, message: e.message };


        }

    },



    getLogoSrc() {

        const s = this.getSettings();

        if (s.customCompanyLogo) return s.customCompanyLogo;

        return (window.TKM_EMBEDDED_ASSETS && window.TKM_EMBEDDED_ASSETS.tekkomerLogo) || 'assets/tekkomer_logo.png';

    },



    getTurkakLogoSrc() {

        const s = this.getSettings();

        if (s.customTurkakLogo) return s.customTurkakLogo;

        return (window.TKM_EMBEDDED_ASSETS && window.TKM_EMBEDDED_ASSETS.turkakLogo) || 'assets/turkak_logo.jpg';

    },



    getCompanyFullName() {

        return this.getSettings().companyFullName || DEFAULT_COMPANY_BRANDING.companyFullName;

    },



    getCompanyShortName() {

        return this.getSettings().companyShortName || DEFAULT_COMPANY_BRANDING.companyShortName;

    },



    getFooterDisclaimer() {

        const s = this.getSettings();

        const base = s.footerDisclaimer || DEFAULT_COMPANY_BRANDING.footerDisclaimer;

        return base.replace(/\{COMPANY_NAME\}/g, s.companyFullName || 'ŞİRKET');

    },



    syncHeaderTitle() {
        const s = this.getSettings();
        const isCustom = s.companyShortName && s.companyShortName !== 'TEKKOMER' && s.companyShortName !== 'ENLAB' && s.companyShortName !== 'Hızlı Rapor';
        const brandName = isCustom ? s.companyShortName : 'Hızlı Rapor';

        // 1. Header Metinleri
        const titleEl = document.getElementById('appHeaderBrandTitle');
        if (titleEl) {
            titleEl.innerText = brandName;
        }
        document.title = isCustom ? `${brandName} - Hızlı Rapor` : 'Hızlı Rapor - Saha Muayene & Test';

        // 2. Header Logosu: Şirketin yüklediği logo varsa doğrudan onu göster
        const logoWrapper = document.getElementById('appHeaderLogoWrapper');
        if (logoWrapper) {
            if (s.customCompanyLogo) {
                logoWrapper.innerHTML = `<img src="${s.customCompanyLogo}" alt="${escapeHtml(brandName)}" class="h-full w-full object-contain p-0.5 bg-white rounded-md">`;
                logoWrapper.className = 'h-7 w-7 rounded-lg flex items-center justify-center shrink-0 overflow-hidden bg-white border border-slate-600 shadow-2xs';
            } else {
                logoWrapper.innerHTML = `<i class="fa-solid fa-bolt-lightning text-slate-950 text-xs"></i>`;
                logoWrapper.className = 'h-7 w-7 rounded-lg flex items-center justify-center shrink-0 overflow-hidden bg-gradient-to-br from-amber-400 to-amber-500 border border-amber-300 text-slate-950 font-black shadow-2xs';
            }
        }

        // 3. Favicon Senkronizasyonu
        try {
            let link = document.querySelector("link[rel*='icon']");
            if (!link) {
                link = document.createElement('link');
                link.rel = 'icon';
                document.head.appendChild(link);
            }
            if (s.customCompanyLogo) {
                link.href = s.customCompanyLogo;
            }
        } catch (e) {}

        // 4. Ana Sayfadaki Dinamik Logo ve İsim Alanı
        const homeBrandNameEl = document.getElementById('homeBrandTitleText');
        if (homeBrandNameEl) {
            homeBrandNameEl.innerText = brandName;
        }
        const homeLogoWrapper = document.getElementById('homeBrandLogoWrapper');
        if (homeLogoWrapper) {
            if (s.customCompanyLogo) {
                homeLogoWrapper.innerHTML = `<img src="${s.customCompanyLogo}" alt="${escapeHtml(brandName)}" class="h-10 w-10 object-contain p-1 bg-white rounded-xl border border-slate-200 shadow-2xs">`;
            } else {
                homeLogoWrapper.innerHTML = `<div class="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 flex items-center justify-center font-black text-lg shadow-2xs border border-amber-300">
                    <i class="fa-solid fa-bolt-lightning text-slate-950"></i>
                </div>`;
            }
        }

    }

};

const ReportDateTimePrefs = {
    STORAGE_KEY: 'enlab_report_datetime_prefs_v1',
    DEFAULTS: {
        fixedStartTime: '',
        fixedEndTime: '',
        validityMonths: {
            '2201': 12,
            '2202': 12,
            '2205': 12,
            'default': 12
        }
    },
    get() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            if (!raw) return JSON.parse(JSON.stringify(this.DEFAULTS));
            const parsed = JSON.parse(raw);
            return {
                fixedStartTime: typeof parsed.fixedStartTime === 'string' ? parsed.fixedStartTime : '',
                fixedEndTime: typeof parsed.fixedEndTime === 'string' ? parsed.fixedEndTime : '',
                validityMonths: Object.assign({}, this.DEFAULTS.validityMonths, parsed.validityMonths || {})
            };
        } catch (e) {
            return JSON.parse(JSON.stringify(this.DEFAULTS));
        }
    },
    save(nextPrefs) {
        const current = this.get();
        const merged = {
            fixedStartTime: nextPrefs.fixedStartTime !== undefined ? String(nextPrefs.fixedStartTime || '').trim() : current.fixedStartTime,
            fixedEndTime: nextPrefs.fixedEndTime !== undefined ? String(nextPrefs.fixedEndTime || '').trim() : current.fixedEndTime,
            validityMonths: Object.assign({}, current.validityMonths, nextPrefs.validityMonths || {})
        };
        try { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(merged)); } catch (e) {}
        return merged;
    },
    getValidityMonths(templateId) {
        const prefs = this.get();
        const tid = String(templateId || '').trim();
        const val = parseInt(prefs.validityMonths[tid] ?? prefs.validityMonths['default'] ?? 12, 10);
        return (Number.isFinite(val) && val > 0) ? val : 12;
    },
    setValidityMonth(templateId, months) {
        const tid = String(templateId || 'default').trim();
        const num = parseInt(months, 10);
        const safe = (Number.isFinite(num) && num >= 1 && num <= 120) ? num : 12;
        const cur = this.get();
        cur.validityMonths[tid] = safe;
        return this.save(cur);
    },
    clearFixedTimes() {
        return this.save({ fixedStartTime: '', fixedEndTime: '' });
    }
};
window.ReportDateTimePrefs = ReportDateTimePrefs;

function getLocalTodayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function getLocalNowHHMM() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function toIsoDate(val) {
    const s = String(val || '').trim();
    if (!s) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return '';
}

function toTrDate(val) {
    const s = String(val || '').trim();
    if (!s) return '';
    if (/^\d{2}\.\d{2}\.\d{4}$/.test(s)) return s;
    const iso = toIsoDate(s);
    if (!iso) return s;
    const [y, m, d] = iso.split('-');
    return `${d}.${m}.${y}`;
}

function addDaysIso(isoDate, days) {
    const iso = toIsoDate(isoDate) || getLocalTodayIso();
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d + (Number(days) || 0));
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function addMonthsIso(isoDate, months) {
    const iso = toIsoDate(isoDate) || getLocalTodayIso();
    const [y, m, d] = iso.split('-').map(Number);
    const totalMonths = (y * 12 + (m - 1)) + (parseInt(months, 10) || 12);
    const targetY = Math.floor(totalMonths / 12);
    const targetM = totalMonths % 12;
    const maxDay = new Date(targetY, targetM + 1, 0).getDate();
    const targetD = Math.min(d, maxDay);
    return `${targetY}-${String(targetM + 1).padStart(2, '0')}-${String(targetD).padStart(2, '0')}`;
}

function formatStartEndTimeDisplay(startIso, startTime, endIso, endTime) {
    const sDate = toTrDate(startIso);
    const eDate = toTrDate(endIso || startIso);
    const st = String(startTime || '').trim();
    const et = String(endTime || '').trim();
    if (sDate && st && et) {
        if (!eDate || eDate === sDate) return `${sDate} ${st} - ${et}`;
        return `${sDate} ${st} - ${eDate} ${et}`;
    }
    if (sDate && st) return `${sDate} ${st}`;
    if (sDate && et) return `${sDate} - ${et}`;
    if (sDate) return sDate;
    if (st && et) return `${st} - ${et}`;
    return st || et || '';
}

window.getLocalTodayIso = getLocalTodayIso;
window.getLocalNowHHMM = getLocalNowHHMM;
window.toIsoDate = toIsoDate;
window.toTrDate = toTrDate;
window.addDaysIso = addDaysIso;
window.addMonthsIso = addMonthsIso;
window.formatStartEndTimeDisplay = formatStartEndTimeDisplay;




function compressLogoImage(file, maxDim = 320, callback) {

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function(e) {

        const img = new Image();

        img.onload = function() {

            let w = img.width;

            let h = img.height;

            if (w > maxDim || h > maxDim) {

                if (w > h) {

                    h = Math.round((h * maxDim) / w);

                    w = maxDim;

                } else {

                    w = Math.round((w * maxDim) / h);

                    h = maxDim;

                }

            }

            const canvas = document.createElement('canvas');

            canvas.width = w;

            canvas.height = h;

            const ctx = canvas.getContext('2d');

            ctx.drawImage(img, 0, 0, w, h);

            const dataUrl = canvas.toDataURL('image/png', 0.92);

            canvas.width = 0;

            canvas.height = 0;

            callback(dataUrl);

        };


        img.src = e.target.result;

    };


    reader.readAsDataURL(file);

}



const AppState = {

    currentRoute: 'home',

    currentParams: {},

    activeTab: '',

    counts: {},

    electricalTemplate: null,

    instruments: [],

    calibrations: [],

    calendarEvents: [],

    workOrdersCache: [],

    inspectionsCache: [],

    currentWorkOrder: null,

    currentInspection: null,

    currentFormData: {},

    activeAreaIndex: 0,

    showAllAreas: false,

    saveTimer: null

};


window.AppState = AppState;



// Normalize DB Work Order row from server.js

function normalizeWorkOrder(w) {

    if (!w) return {};


    let files = [];

    try { files = typeof w.files_json === 'string' ? JSON.parse(w.files_json || '[]') : (w.files || []); } catch (e) {}

    return Object.assign({}, w, {

        work_order_no: w.code || w.work_order_no || `TKM-${w.id}`,

        customer_name: w.company_name || w.customer_name || '',

        customer_branch: w.company_branch || '',

        customer_address: [w.company_branch, w.company_address || w.customer_address].filter(Boolean).join(' - ') || '',

        isg_katip_no: w.isg_katip_no || '',

        sgk_sicil_no: w.sgk_sicil_no || '',

        contact_email: w.contact_email || w.customer_email || '',

        assigned_to: w.inspectors || w.assigned_to || 'Ali Şamil Aytekin',

        planner_name: w.planner || '',

        is_open: w.status === 'Açık' || w.status === 'open',

        files

    });

}



// Normalize DB Inspection row from server.js

function normalizeInspection(i) {

    if (!i) return {};


    let formData = {};


    try {

        formData = typeof i.data_json === 'string' ? JSON.parse(i.data_json || '{}') : (i.form_data || {});

    } catch (e) {}

    if (i.id !== undefined && i.id !== null) {
        try {
            const localRaw = localStorage.getItem(`enlab_insp_${i.id}`);
            if (localRaw) {
                const localParsed = JSON.parse(localRaw);
                if (localParsed && typeof localParsed === 'object') {
                    formData = Object.assign({}, formData, localParsed);
                }
            }
        } catch (e) {}
    }

    const rawDefectLines = String(formData.defectNotes || '')
        .split(/\r?\n/)
        .map(l => l.trim())
        .filter(l => l && l !== 'Kusur tespiti bulunmamaktadır.');
    const cleanedDefectLines = (typeof window.deduplicateLegacy22DefectNotes === 'function')
        ? window.deduplicateLegacy22DefectNotes(rawDefectLines.join('\n')).split(/\r?\n/).map(l => l.trim()).filter(Boolean)
        : rawDefectLines;
    const itemDefectCount = formData.itemDefectSelections ? Object.keys(formData.itemDefectSelections).length : 0;
    const defectCount = Math.max(cleanedDefectLines.length, itemDefectCount);

    let resolvedResult = formData.overallResult || i.result || i.result_status || 'UYGUN';
    if (defectCount > 0 && !formData.overallResult) {
        resolvedResult = 'UYGUN DEĞİL';
    }

    const resolvedEqName = (formData.companyInfo && formData.companyInfo.equipmentName)
        ? formData.companyInfo.equipmentName
        : (i.equipment_name || '');

    const curUser = (typeof AuthManager !== 'undefined' && AuthManager.getCurrentUser()) || null;

    return Object.assign({}, i, {

        equipment_name: resolvedEqName || i.equipment_name || '',

        work_order_no: i.work_order_code || i.work_order_no || '',

        customer_name: i.company_name || i.customer_name || '',

        inspector_name: i.inspector || i.inspector_name || (curUser ? curUser.fullName : 'Ali Şamil Aytekin'),

        inspector_title: i.inspector_title || (curUser ? curUser.title : 'Elektrik Mühendisi'),

        ministry_reg_no: i.ministry_reg_no || (curUser ? curUser.ministryRegNo : 'K2023224376'),

        diploma_no: i.diploma_no || (curUser ? curUser.diplomaNoDate : '249538 / 28.09.2022'),

        result_status: resolvedResult,

        defect_count: defectCount,

        form_data: formData

    });

}



// Initialize Application on Load

window.addEventListener('DOMContentLoaded', async () => {

    await loadInitData();

    await preloadInstruments();

    

    // Üyelik / giriş ekranına takılmadan doğrudan yerel oturumla aç
    const curUser = AuthManager.getCurrentUser() || (typeof AuthManager.ensureDefaultLocalUser === 'function' ? AuthManager.ensureDefaultLocalUser() : null);

    updateHeaderUserWidget();

    if (typeof CompanySettingsManager !== 'undefined') {

        CompanySettingsManager.syncHeaderTitle();

    }

    if (!curUser) {

        renderAuthScreen();

    } else {

        navigateTo('home');

        if (curUser.isCloudManaged && navigator.onLine !== false && window.CloudAppSync && typeof window.CloudAppSync.syncNow === 'function') {

            window.CloudAppSync.syncNow({ silent: true });

        } else if (window.StudioTemplateManager && typeof window.StudioTemplateManager.refreshFromPortal === 'function') {

            window.StudioTemplateManager.refreshFromPortal(true);

        }

    }



    document.addEventListener('click', (e) => {

        if (!e.target.closest('#toolsDropdown') && !e.target.closest('[onclick*="toolsDropdown"]')) {

            document.getElementById('toolsDropdown')?.classList.add('hidden');

        }

        if (!e.target.closest('#userDropdown') && !e.target.closest('[onclick*="userDropdown"]')) {

            document.getElementById('userDropdown')?.classList.add('hidden');

        }

        if (!e.target.closest('.row-action-menu') && !e.target.closest('.row-action-btn')) {

            document.querySelectorAll('.row-action-menu').forEach(el => el.classList.add('hidden'));

        }

        if (!e.target.closest('[id^="linyeDropdown_"]') && !e.target.closest('[id^="pt_name_"]')) {

            document.querySelectorAll('[id^="linyeDropdown_"]').forEach(el => el.classList.add('hidden'));

        }

    });

});



async function loadInitData() {

    try {

        const res = await fetch('/api/init');

        const data = await res.json();

        const c = data.counts || {};


        AppState.counts = {

            allWorkOrdersOpen: c.allOpenWO ?? c.allWorkOrdersOpen ?? 52,

            allWorkOrdersClosed: c.allClosedWO ?? 6,

            myWorkOrdersOpen: c.myOpenWO ?? c.myWorkOrdersOpen ?? 31,

            allInspectionsCurrent: c.allActiveInsp ?? c.allInspectionsCurrent ?? 64,

            myInspectionsCurrent: c.myActiveInsp ?? c.myInspectionsCurrent ?? 48,

            toApprovePending: c.toApproveInsp ?? c.toApprovePending ?? 24,

            activeInstruments: c.activeInst ?? c.activeInstruments ?? 14

        };


        if (Array.isArray(data.electricalTemplate)) {

            AppState.electricalTemplate = { areas: data.electricalTemplate };


        } else if (data.electricalTemplate && data.electricalTemplate.areas) {

            AppState.electricalTemplate = data.electricalTemplate;

        }

        AppState.calendarEvents = data.events || data.calendar || [];

        updateSidebarBadges();

    } catch (err) {

        console.error('Init yükleme hatası:', err);

        setSyncStatus(false, 'Çevrimdışı Mod (Yerel Önbellek)');

    }

}



async function preloadInstruments() {

    try {

        const res = await fetch('/api/instruments');

        const data = await res.json();

        AppState.instruments = data.instruments || [];

        AppState.calibrations = data.calibrations || [];

    } catch (e) {}

}



function updateSidebarBadges() {

    const c = AppState.counts;

    const setBadge = (id, val) => {

        const el = document.getElementById(id);

        if (el) el.textContent = val !== undefined ? val : '';

    };


    setBadge('badge-all-wo', c.allWorkOrdersOpen);

    setBadge('badge-my-wo', c.myWorkOrdersOpen);

    setBadge('badge-all-insp', c.allInspectionsCurrent);

    setBadge('badge-my-insp', c.myInspectionsCurrent);

    setBadge('badge-approve-insp', c.toApprovePending);

}



function setSyncStatus(online, text) {

    const badge = document.getElementById('syncBadge');

    const txt = document.getElementById('syncText');

    if (!badge || !txt) return;

    txt.textContent = text;

    badge.className = online

        ? 'flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'

        : 'flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30';

}



// ============================================================================

// UI HELPERS (Sidebar, Dropdowns, Modals, Toast, Android Hardware Back)

// ============================================================================



function toggleSidebar() {

    const sb = document.getElementById('leftSidebar');

    const bd = document.getElementById('sidebarBackdrop');

    if (!sb) return;

    if (window.innerWidth < 1024) {

        const isHidden = sb.classList.contains('hidden');

        if (isHidden) {

            sb.classList.remove('hidden');

            sb.classList.add('flex');

            bd?.classList.remove('hidden');

        } else {

            sb.classList.add('hidden');

            sb.classList.remove('flex');

            bd?.classList.add('hidden');

        }

    } else {

        sb.classList.toggle('lg:flex');

        sb.classList.toggle('lg:hidden');

    }

}



function closeSidebarOnMobile() {

    if (window.innerWidth < 1024) {

        const sb = document.getElementById('leftSidebar');

        const bd = document.getElementById('sidebarBackdrop');

        sb?.classList.add('hidden');

        sb?.classList.remove('flex');

        bd?.classList.add('hidden');

    }

}



// Called by Android Native MainActivity.onBackPressed() / onKeyDown()

let lastHomeBackPressTime = 0;

window.handleAndroidBackButton = function () {

    const emailModal = document.getElementById('reportEmailModal');

    if (emailModal && !emailModal.classList.contains('hidden')) {

        if (typeof closeReportEmailModal === 'function') closeReportEmailModal();
        else emailModal.classList.add('hidden');

        return 'HANDLED';

    }

    const a4Modal = document.getElementById('a4PreviewModal');

    if (a4Modal && !a4Modal.classList.contains('hidden')) {

        closeA4PreviewModal();

        return 'HANDLED';

    }

    const appModal = document.getElementById('appModal');

    if (appModal && !appModal.classList.contains('hidden')) {

        closeModal();

        return 'HANDLED';

    }

    if (AppState.currentRoute === 'inspection-complete') {

        if (typeof flushPendingAutoSave === 'function') flushPendingAutoSave();

        const woId = AppState.currentInspection?.work_order_id || AppState.currentWorkOrder?.id;

        if (woId) {

            navigateTo('work-order-details', { id: woId, tab: 'inspections' });

        } else {

            navigateTo('home');

        }

        return 'HANDLED';

    }

    if (AppState.currentRoute !== 'home') {

        navigateTo('home');

        return 'HANDLED';

    }

    const now = Date.now();

    if (now - lastHomeBackPressTime < 2000) {

        return 'EXIT';

    }

    lastHomeBackPressTime = now;

    showToast('Uygulamadan çıkmak için tekrar geri tuşuna basın', 'info');

    return 'HANDLED';

};




window.addEventListener('popstate', () => {

    window.handleAndroidBackButton();

    try { history.pushState({ enlab: true }, ''); } catch (e) {}

});

try { history.pushState({ enlab: true }, ''); } catch (e) {}



function toggleSubmenu(id) {

    document.getElementById(id)?.classList.toggle('hidden');

}



function toggleDropdown(id) {

    document.getElementById(id)?.classList.toggle('hidden');

}



function toggleRowActionMenu(menuId, event) {

    if (event) event.stopPropagation();

    document.querySelectorAll('.row-action-menu').forEach(el => {

        if (el.id !== menuId) el.classList.add('hidden');

    });

    document.getElementById(menuId)?.classList.toggle('hidden');

}



let toastTimeoutId = null;
let toastActionHandler = null;

function showToast(msg, type = 'success', options = null) {

    const toast = document.getElementById('toast');

    const toastMsg = document.getElementById('toastMsg');

    const toastIcon = document.getElementById('toastIcon');

    const toastIconWrapper = document.getElementById('toastIconWrapper');

    const toastActionBtn = document.getElementById('toastActionBtn');

    if (!toast || !toastMsg) return;



    if (toastTimeoutId) {

        clearTimeout(toastTimeoutId);

        toastTimeoutId = null;

    }



    toastMsg.textContent = msg;

    toastActionHandler = null;
    if (toastActionBtn) {
        if (options && typeof options.onAction === 'function') {
            toastActionHandler = options.onAction;
            toastActionBtn.textContent = options.actionLabel || 'Geri al';
            toastActionBtn.classList.remove('hidden');
            toastActionBtn.onclick = () => {
                const fn = toastActionHandler;
                toastActionHandler = null;
                if (toastTimeoutId) { clearTimeout(toastTimeoutId); toastTimeoutId = null; }
                toast.classList.remove('sonner-visible');
                toastActionBtn.classList.add('hidden');
                if (typeof fn === 'function') fn();
            };
        } else {
            toastActionBtn.classList.add('hidden');
            toastActionBtn.onclick = null;
        }
    }



    if (type === 'success') {

        if (toastIconWrapper) toastIconWrapper.className = 'w-6 h-6 rounded-full flex items-center justify-center shrink-0 bg-emerald-500/20 text-emerald-400';

        if (toastIcon) toastIcon.className = 'fa-solid fa-circle-check text-xs sonner-toast-icon-bounce';

    } else if (type === 'warning') {

        if (toastIconWrapper) toastIconWrapper.className = 'w-6 h-6 rounded-full flex items-center justify-center shrink-0 bg-amber-500/20 text-amber-400';

        if (toastIcon) toastIcon.className = 'fa-solid fa-triangle-exclamation text-xs sonner-toast-icon-bounce';

    } else if (type === 'error') {

        if (toastIconWrapper) toastIconWrapper.className = 'w-6 h-6 rounded-full flex items-center justify-center shrink-0 bg-rose-500/20 text-rose-400';

        if (toastIcon) toastIcon.className = 'fa-solid fa-circle-exclamation text-xs sonner-toast-icon-bounce';

    } else {

        if (toastIconWrapper) toastIconWrapper.className = 'w-6 h-6 rounded-full flex items-center justify-center shrink-0 bg-sky-500/20 text-sky-400';

        if (toastIcon) toastIcon.className = 'fa-solid fa-circle-info text-xs sonner-toast-icon-bounce';

    }



    toast.classList.remove('translate-y-32', 'translate-y-24');

    toast.classList.add('sonner-visible');

    const duration = (options && Number(options.duration)) ? Number(options.duration) : (options && options.onAction ? 5000 : 2800);

    toastTimeoutId = setTimeout(() => {

        toast.classList.remove('sonner-visible');
        if (toastActionBtn) toastActionBtn.classList.add('hidden');
        toastActionHandler = null;

    }, duration);

}

// ============================================================================
// TEMA YÖNETİMİ (AÇIK / KOYU / GÜNEŞ MODU) & SESLE YAZMA (tr-TR)
// ============================================================================

const UI_THEME_STORAGE_KEY = 'enlab_ui_theme';
const EDITOR_HEADER_PREFS_KEY = 'enlab_editor_header_prefs_v1';

function getEditorHeaderPrefs() {
    try {
        const raw = localStorage.getItem(EDITOR_HEADER_PREFS_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            return {
                showThemeBtn: Boolean(parsed?.showThemeBtn),
                showNotesBtn: Boolean(parsed?.showNotesBtn)
            };
        }
    } catch (e) {}
    return { showThemeBtn: false, showNotesBtn: false };
}
window.getEditorHeaderPrefs = getEditorHeaderPrefs;

function setEditorHeaderPref(key, value) {
    const prefs = getEditorHeaderPrefs();
    if (key === 'showThemeBtn' || key === 'showNotesBtn') {
        prefs[key] = Boolean(value);
        try { localStorage.setItem(EDITOR_HEADER_PREFS_KEY, JSON.stringify(prefs)); } catch (e) {}
    }
    if (typeof document !== 'undefined') {
        const hdrThemeBtn = document.getElementById('headerThemeToggleBtn');
        if (hdrThemeBtn) hdrThemeBtn.classList.toggle('hidden', !prefs.showThemeBtn);
    }
    return prefs;
}
window.setEditorHeaderPref = setEditorHeaderPref;

function getUiTheme() {
    try {
        const saved = localStorage.getItem(UI_THEME_STORAGE_KEY);
        if (saved === 'dark' || saved === 'sunlight' || saved === 'light') return saved;
    } catch (e) {}
    return 'light';
}
window.getUiTheme = getUiTheme;

function applyUiTheme(theme, persist = true) {
    const valid = (theme === 'dark' || theme === 'sunlight') ? theme : 'light';
    const barHex = valid === 'dark' ? '#0f172a' : '#ffffff';
    if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', valid);
        const themeMeta = document.querySelector('meta[name="theme-color"]');
        if (themeMeta) themeMeta.setAttribute('content', barHex);

        const prefs = getEditorHeaderPrefs();
        const hdrThemeBtn = document.getElementById('headerThemeToggleBtn');
        if (hdrThemeBtn) hdrThemeBtn.classList.toggle('hidden', !prefs.showThemeBtn);

        const meta = valid === 'dark'
            ? { icon: 'fa-moon', label: 'Koyu Tema', title: 'Koyu Tema (Değiştirmek için dokunun)' }
            : valid === 'sunlight'
                ? { icon: 'fa-sun', label: 'Güneş Modu', title: 'Güneş Modu — Yüksek Kontrast (Değiştirmek için dokunun)' }
                : { icon: 'fa-circle-half-stroke', label: 'Açık Tema', title: 'Açık Tema (Koyu / Güneş Modu için dokunun)' };
        ['headerThemeToggleBtn', 'editorThemeToggleBtn'].forEach(btnId => {
            const btn = document.getElementById(btnId);
            if (btn) {
                btn.title = meta.title;
                btn.setAttribute('aria-label', meta.title);
                btn.innerHTML = `<i class="fa-solid ${meta.icon} text-xs"></i>`;
            }
        });
    }
    if (typeof window !== 'undefined' && window.AndroidBridge && typeof window.AndroidBridge.setSystemBarsTheme === 'function') {
        try { window.AndroidBridge.setSystemBarsTheme(valid); } catch (e) {}
    }
    if (persist) {
        try { localStorage.setItem(UI_THEME_STORAGE_KEY, valid); } catch (e) {}
    }
    return valid;
}
window.applyUiTheme = applyUiTheme;

function cycleUiTheme() {
    const cur = getUiTheme();
    const next = cur === 'light' ? 'sunlight' : (cur === 'sunlight' ? 'dark' : 'light');
    applyUiTheme(next, true);
    const names = { light: 'Açık Tema', sunlight: 'Güneş Modu (Yüksek Kontrast)', dark: 'Koyu Tema' };
    showToast(`Görünüm: ${names[next]}`, 'info');
}
window.cycleUiTheme = cycleUiTheme;

if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => applyUiTheme(getUiTheme(), false));
    applyUiTheme(getUiTheme(), false);
}

function isVoiceDictationSupported() {
    return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}
window.isVoiceDictationSupported = isVoiceDictationSupported;

function renderVoiceInputButtonHtml(textareaId, fdFieldKey) {
    if (!isVoiceDictationSupported()) return '';
    const isRec = Boolean(AppState._activeVoiceTargetId === textareaId);
    return `
        <button type="button" onclick="toggleVoiceDictation('${textareaId}', '${fdFieldKey}')"
            title="Sesle yaz (Türkçe)" aria-label="Sesle yaz"
            class="h-7 px-2 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1 transition ${
                isRec
                    ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
            }">
            <i class="fa-solid fa-microphone text-[10px]"></i>
            <span>${isRec ? 'Dinliyor…' : 'Sesle yaz'}</span>
        </button>
    `;
}
window.renderVoiceInputButtonHtml = renderVoiceInputButtonHtml;

function toggleVoiceDictation(textareaId, fdFieldKey) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return showToast('Bu cihazda sesle yazma desteklenmiyor', 'warning');

    if (window._enlabVoiceRec) {
        try { window._enlabVoiceRec.stop(); } catch (e) {}
        window._enlabVoiceRec = null;
        const wasSame = AppState._activeVoiceTargetId === textareaId;
        AppState._activeVoiceTargetId = null;
        if (typeof paintInspectionEditorUI === 'function') paintInspectionEditorUI();
        if (wasSame) return;
    }

    const rec = new SpeechRec();
    rec.lang = 'tr-TR';
    rec.continuous = false;
    rec.interimResults = false;
    AppState._activeVoiceTargetId = textareaId;
    window._enlabVoiceRec = rec;
    if (typeof paintInspectionEditorUI === 'function') paintInspectionEditorUI();
    showToast('Dinleniyor (Türkçe)... Konuşabilirsiniz', 'info');

    rec.onresult = (event) => {
        const transcript = Array.from(event.results || [])
            .map(r => r[0]?.transcript || '')
            .join(' ')
            .trim();
        if (transcript && AppState.currentFormData) {
            const cur = String(AppState.currentFormData[fdFieldKey] || '').trim();
            AppState.currentFormData[fdFieldKey] = cur ? `${cur}\n${transcript}` : transcript;
            if (typeof triggerAutoSave === 'function') triggerAutoSave();
            showToast('Ses metne eklendi');
        }
    };
    rec.onerror = () => {
        showToast('Ses algılanamadı', 'warning');
    };
    rec.onend = () => {
        window._enlabVoiceRec = null;
        AppState._activeVoiceTargetId = null;
        if (typeof paintInspectionEditorUI === 'function') paintInspectionEditorUI();
    };
    try { rec.start(); } catch (e) {
        window._enlabVoiceRec = null;
        AppState._activeVoiceTargetId = null;
    }
}
window.toggleVoiceDictation = toggleVoiceDictation;



function openModal(title, bodyHtml, footerHtml = '') {

    document.getElementById('modalTitle').innerHTML = title;

    document.getElementById('modalBody').innerHTML = bodyHtml;

    document.getElementById('modalFooter').innerHTML = footerHtml || `

        <button onclick="closeModal()" class="px-4 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs">Kapat</button>

    `;

    document.getElementById('appModal').classList.remove('hidden');

}



function closeModal() {

    document.getElementById('appModal').classList.add('hidden');

}



function openCharPickerModal() {

    const chars = ['Ω', 'kΩ', 'MΩ', 'Δ', 'ΔI', 'IΔn', 'φ', 'cosφ', 'mm²', '≤', '≥', '±', '°C', 'µF', 'mV', 'kA', '√3', '∞'];

    const btns = chars.map(c => `

        <button onclick="navigator.clipboard?.writeText('${c}'); showToast('${c} panoya kopyalandı!')"

            class="p-3 bg-slate-100 hover:bg-sky-100 hover:text-sky-700 border border-slate-300 rounded-lg font-mono font-bold text-base transition">

            ${c}

        </button>

    `).join('');

    openModal(

        '<i class="fa-solid fa-omega mr-2 text-sky-400"></i>Mühendislik Karakter Seçici',

        `<p class="text-xs text-slate-500 mb-3">Rapor yazarken kullanmak istediğiniz sembole tıklayın; otomatik olarak panoya kopyalanır:</p>

         <div class="grid grid-cols-6 gap-2">${btns}</div>`

    );

}



function openUserSettingsModal() {

    const curUser = (typeof AuthManager !== 'undefined' && typeof AuthManager.getCurrentUser === 'function')
        ? AuthManager.getCurrentUser()
        : null;
    const locked = typeof MeasuringDevicesManager !== 'undefined'
        && typeof MeasuringDevicesManager.isCloudManaged === 'function'
        && MeasuringDevicesManager.isCloudManaged();
    const assigned = (typeof MeasuringDevicesManager !== 'undefined' && typeof MeasuringDevicesManager.getAssignedDevices === 'function')
        ? MeasuringDevicesManager.getAssignedDevices()
        : [];
    const defaultTitle = curUser
        ? `${curUser.title || 'Elektrik Mühendisi'}${curUser.emoNo ? ` (EMO: ${curUser.emoNo})` : ''}`
        : 'Elektrik Mühendisi';
    const savedTitle = localStorage.getItem('enlab_eng_title') || defaultTitle;
    const escapeVal = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const assignedSummaryHtml = assigned.length
        ? assigned.map((d, i) => `
            <div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
                <div class="min-w-0 truncate">
                    <span class="font-bold text-slate-800">${i + 1}. ${escapeVal([d.brand, d.model].filter(Boolean).join(' ') || d.reportName || d.category)}</span>
                    ${d.serial ? `<span class="text-[10px] font-mono text-slate-500 ml-1">(${escapeVal(d.serial)})</span>` : ''}
                </div>
                <span class="text-[10px] font-semibold text-emerald-700 shrink-0">${escapeVal(d.category || '')}</span>
            </div>
        `).join('')
        : `<div class="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px]">${locked ? 'Yöneticiniz tarafından henüz size ölçüm cihazı atanmadı.' : 'Henüz üzerinize alınmış ölçüm cihazı yok. Havuzdan seçerek raporlara otomatik eklenmesini sağlayabilirsiniz.'}</div>`;

    openModal(

        '<i class="fa-solid fa-sliders mr-2 text-sky-400"></i>Kullanıcı ve Ölçüm Cihazı Ayarları',

        `<div class="space-y-3 text-xs">

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">

                <div>

                    <label class="block font-semibold text-slate-600 mb-1">Ad Soyad</label>

                    <input type="text" value="${escapeVal(curUser ? curUser.fullName : 'Aktif Personel')}" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-slate-50 font-semibold" readonly>

                </div>

                <div>

                    <label class="block font-semibold text-slate-600 mb-1">Unvan / Oda Sicil No</label>

                    <input type="text" id="prefEngineerTitle" value="${escapeVal(savedTitle)}" class="w-full border border-slate-300 rounded-lg px-3 py-2">

                </div>

            </div>

            <div class="space-y-2 pt-1 border-t border-slate-100">

                <div class="flex items-center justify-between">
                    <span class="font-bold text-slate-800">Üzerinizdeki Ölçüm Cihazları (${assigned.length})</span>
                    ${locked
                        ? `<span class="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">Yönetici Ataması</span>`
                        : `<button type="button" onclick="closeModal(); openDeviceEditModal(null, { assignByDefault: true, refreshSettings: true });" class="text-[11px] font-bold text-emerald-700 hover:underline">+ Yeni Cihaz Tanımla</button>`
                    }
                </div>

                <div class="space-y-1.5 max-h-40 overflow-y-auto">
                    ${assignedSummaryHtml}
                </div>

                ${locked ? `
                    <button type="button" onclick="window.CloudAppSync && window.CloudAppSync.syncNow();"
                        class="w-full py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition">
                        <i class="fa-solid fa-arrows-rotate"></i>
                        <span>Buluttan Cihazları Güncelle</span>
                    </button>
                ` : `
                    <button type="button" onclick="closeModal(); openDeviceCatalogPickerModal('settings_assign');"
                        class="w-full py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-amber-400 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition">
                        <i class="fa-solid fa-right-left"></i>
                        <span>Ölçüm Cihazlarımı Seç / Değiştir (Havuz)</span>
                    </button>
                `}

            </div>

        </div>`,

        `<button onclick="closeModal()" class="px-4 py-2 rounded-lg bg-slate-200 text-slate-700 font-semibold text-xs">İptal</button>

         <button onclick="localStorage.setItem('enlab_eng_title', document.getElementById('prefEngineerTitle').value); closeModal(); showToast('Ayarlar kaydedildi');" class="px-4 py-2 rounded-lg bg-sky-600 text-white font-semibold text-xs">Kaydet</button>`

    );

}



async function exportLocalBackup() {

    try {

        const backupObj = window.OfflineDB

            ? window.OfflineDB.exportFullBackupObject()

            : await (await fetch('/api/inspections')).json();

        const jsonStr = JSON.stringify(backupObj, null, 2);

        const fileName = `Hizli_Rapor_Yedek_${new Date().toISOString().slice(0, 10)}.json`;



        if (window.AndroidBridge && typeof window.AndroidBridge.shareJsonBackup === 'function') {

            if (typeof window.AndroidBridge.saveDatabase === 'function') {
                window.AndroidBridge.saveDatabase(jsonStr);
            }
            window.AndroidBridge.shareJsonBackup(fileName, jsonStr);

            showToast('Saha yedeği hazırlandı!');

            return;

        }



        const blob = new Blob([jsonStr], { type: 'application/json' });

        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');

        a.href = url;

        a.download = fileName;

        a.click();

        showToast('Tüm saha işleri, notlar ve raporlar JSON olarak indirildi!');

    } catch (e) {

        showToast('Yedekleme sırasında hata oluştu', 'warning');

    }

}



function openImportBackupModal() {

    openModal(

        '<i class="fa-solid fa-upload mr-2 text-amber-400"></i>Saha Yedek Dosyası Geri Yükle (JSON)',

        `<div class="space-y-3 text-xs">

            <p class="text-slate-600">Yedek <strong>.json</strong> dosyasını seçin:</p>

            <input type="file" accept=".json,application/json" onchange="handleBackupFileImport(this)" class="w-full border border-slate-300 rounded-lg p-2.5 bg-slate-50">

        </div>`

    );

}



function handleBackupFileImport(input) {

    const file = input.files && input.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = async (e) => {

        try {

            const parsed = JSON.parse(e.target.result);

            if (window.OfflineDB && window.OfflineDB.importFullBackupObject(parsed)) {

                closeModal();

                await loadInitData();

                navigateTo('home');

                showToast('Saha yedeği başarıyla geri yüklendi!');

            } else {

                showToast('Geçersiz yedek dosyası formatı', 'warning');

            }

        } catch (err) {

            showToast('Dosya okunamadı', 'warning');

        }

    };


    reader.readAsText(file);

}



// ============================================================================

// ROUTER & NAVIGATION

// ============================================================================



async function navigateTo(route, params = {}) {

    // Oturum yoksa üyelik istemeden varsayılan yerel profille devam et

    if (!AuthManager.getCurrentUser() && route !== 'auth') {

        if (typeof AuthManager.ensureDefaultLocalUser === 'function') {

            AuthManager.ensureDefaultLocalUser();

        } else {

            return renderAuthScreen();

        }

    }



    AppState.currentRoute = route;

    AppState.currentParams = params;

    const isEditorRoute = (route === 'inspection-complete');
    const globalHeader = document.getElementById('appGlobalHeader');
    const editorHeader = document.getElementById('editorTopHeader');
    if (globalHeader) globalHeader.classList.toggle('hidden', isEditorRoute);
    if (editorHeader && !isEditorRoute) editorHeader.classList.add('hidden');

    updateHeaderUserWidget();



    document.querySelectorAll('.enlab-nav-link, .enlab-subnav-link').forEach(el => el.classList.remove('active'));

    const activeNav = document.getElementById(`nav-${route}`);

    if (activeNav) activeNav.classList.add('active');



    const container = document.getElementById('pageContent');

    if (container) container.scrollTop = 0;

    container.innerHTML = `<div class="flex items-center justify-center py-12 text-slate-400 text-xs"><i class="fa-solid fa-circle-notch fa-spin mr-2 text-sky-600"></i> Yükleniyor...</div>`;



    const dock = document.getElementById('bottomActionDock');

    if (dock && route !== 'inspection-edit') dock.classList.add('hidden');

    if (container && route !== 'inspection-edit') container.classList.remove('pb-24');



    switch (route) {

        case 'home': return renderHome();

        case 'settings': return renderSettingsPage();

        case 'field-notebook': return renderFieldNotebookPage();

        case 'all-work-orders': return renderWorkOrdersPage('all', params.tab || 'open');

        case 'my-work-orders': return renderWorkOrdersPage('my', params.tab || 'open');

        case 'work-order-details': return renderWorkOrderDetails(params.id || '43129', params.tab || 'inspections');

        case 'all-inspections': return renderInspectionsPage('all', params.tab || 'current');

        case 'my-inspections': return renderInspectionsPage('my', params.tab || 'current');

        case 'inspections-to-approve': return renderInspectionsPage('approve', params.tab || 'pending_approval');

        case 'inspection-complete': return renderInspectionEditor(params.id, params.templateId);

        case 'documents': return renderDocumentsPage('internal', params.tab || 'active');

        case 'outsource-documents': return renderDocumentsPage('external', params.tab || 'active');

        case 'quality-record-create': return renderQualityRecordsPage(params.tab || 'create');

        case 'staff-my-details': return renderStaffPage(params.tab || 'profile');

        case 'reference-products': return renderInstrumentsPage(params.tab || 'active');

        case 'instrument-users': return renderInstrumentUsersPage();

        case 'calibrations': return renderCalibrationsPage(params.tab || 'current');

        case 'calendar': return renderCalendarPage(params.tab || 'calendar');

        case 'calendar-create': return renderCalendarPage('create');

        default: return renderHome();

    }

}



// ============================================================================

// 1. HOME PAGE (Çevrimdışı Saha İşleri, Hızlı Rapor Taslağı & Not Defteri)

// ============================================================================



function renderGrayOfflineNotesFolderHtml() {

    let noteCount = 0;

    try {

        if (window.OfflineDB) {

            window.OfflineDB.init();

            noteCount = Array.isArray(window.OfflineDB.state?.quickNotes) ? window.OfflineDB.state.quickNotes.length : 0;

        }

    } catch (e) {}

    return `

        <div onclick="navigateTo('field-notebook')"

            class="card-craft-interactive p-3 rounded-2xl bg-slate-200/80 hover:bg-slate-200 border border-slate-300/90 flex items-center justify-between gap-3 transition">

            <div class="flex items-center gap-3 min-w-0 flex-1">

                <div class="w-10 h-10 rounded-xl bg-slate-700 text-white flex items-center justify-center shrink-0 shadow-2xs">

                    <i class="fa-solid fa-note-sticky text-sm"></i>

                </div>

                <div class="min-w-0 flex-1">

                    <div class="font-bold text-slate-900 text-sm truncate leading-snug">

                        Offline Not Alma Klasörü

                    </div>

                    <div class="text-[11px] text-slate-600 truncate">

                        Hızlı saha notları ve ölçümler

                    </div>

                </div>

            </div>

            <div class="shrink-0 flex items-center gap-2">

                <span class="px-2.5 py-1 rounded-lg bg-slate-800 text-white font-bold text-[11px] tabular-nums">

                    ${noteCount} Not

                </span>

                <i class="fa-solid fa-chevron-right text-slate-500 text-xs"></i>

            </div>

        </div>

    `;

}



async function renderHome(opts = {}) {

    const container = document.getElementById('pageContent');

    await loadInitData();



    const curUser = (typeof AuthManager !== 'undefined' && AuthManager.getCurrentUser()) || null;

    const isManaged = Boolean(curUser && curUser.isCloudManaged);

    const userCloudId = curUser && curUser.cloudId ? String(curUser.cloudId) : '';



    const woRes = await fetch('/api/work-orders');

    const rawWOs = await woRes.json();

    const allJobs = (Array.isArray(rawWOs) ? rawWOs : []).map(normalizeWorkOrder).filter(wo => {

        if (userCloudId && wo.assigned_user_cloud_id) {

            return String(wo.assigned_user_cloud_id) === userCloudId;

        }

        return true;

    });

    AppState.workOrdersCache = allJobs;



    container.innerHTML = `

        <div class="max-w-2xl mx-auto space-y-3 pb-8">

            <!-- 1. İŞYERİ ARAMA VE YENİLE / YENİ KLASÖR (44px DOKUNMA ERGONOMİSİ) -->

            <div class="flex items-center gap-2 pt-0.5">

                <div class="relative flex-1">

                    <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none"></i>

                    <input type="text" id="homeSearchInput" oninput="filterHomeJobs(this.value)" placeholder="Firma adı, şube veya not ara..."

                        class="w-full h-11 bg-white border border-slate-300 rounded-xl pl-9 pr-3 text-xs font-medium text-slate-900 focus:outline-none focus:border-sky-500 shadow-2xs">

                </div>

                ${isManaged ? `
                    <button onclick="window.CloudAppSync && window.CloudAppSync.syncNow()" class="h-11 px-4 bg-slate-900 hover:bg-slate-800 active:scale-95 text-amber-300 font-bold text-xs rounded-xl shrink-0 flex items-center gap-1.5 shadow-xs transition" title="Yöneticinin açtığı işleri ve atadığı cihazları internetten çek">

                        <i class="fa-solid fa-arrows-rotate"></i>

                        <span>Yenile</span>

                    </button>
                ` : `
                    <button onclick="openQuickFieldJobModal()" class="h-11 px-4 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold text-xs rounded-xl shrink-0 flex items-center gap-1.5 shadow-xs transition">

                        <i class="fa-solid fa-plus text-emerald-400"></i>

                        <span>Yeni Klasör</span>

                    </button>
                `}

            </div>



            <!-- 2. OFFLINE NOT KLASÖRÜ + İŞ KLASÖRLERİ LİSTESİ -->

            <div id="homeJobsList" class="space-y-2.5">

                ${renderGrayOfflineNotesFolderHtml()}

                ${renderMinimalJobCards(allJobs)}

            </div>

        </div>

    `;



    if (typeof CompanySettingsManager !== 'undefined') {

        CompanySettingsManager.syncHeaderTitle();

    }

    updateHeaderUserWidget();

}



function renderMinimalJobCards(jobs) {

    const curUser = (typeof AuthManager !== 'undefined' && AuthManager.getCurrentUser()) || null;

    const isManaged = Boolean(curUser && curUser.isCloudManaged);

    if (!jobs || !jobs.length) {

        return `<div class="bg-white rounded-xl border border-slate-200 p-6 text-center text-slate-500 text-xs font-semibold">
            ${isManaged ? 'Size atanmış açık iş klasörü yok' : 'Henüz iş klasörü yok'}
        </div>`;

    }

    return jobs.map(wo => {

        const notePreview = (wo.field_notes || '').trim();

        const count = wo.actual_inspection_count ?? wo.inspection_count ?? 0;

        const lockedFolder = Boolean(wo.assigned_by_manager || isManaged);

        return `

            <div onclick="navigateTo('work-order-details', {id: '${wo.id}'})"

                class="card-craft-white card-craft-interactive p-3.5 flex items-center justify-between gap-3 hover:border-slate-300">

                <div class="flex items-center gap-3 min-w-0 flex-1">

                    <div class="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-700 flex items-center justify-center shrink-0">

                        <i class="fa-solid fa-building text-sm text-sky-700"></i>

                    </div>

                    <div class="min-w-0 flex-1">

                        <div class="flex items-center gap-1.5 min-w-0">

                            <span class="font-bold text-slate-900 text-sm truncate leading-snug">${escapeHtml(wo.customer_name)}</span>

                            ${wo.assigned_by_manager ? `<span class="px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-[10px] shrink-0">İş Emri</span>` : ''}

                        </div>

                        ${wo.customer_branch ? `<div class="text-xs text-slate-500 truncate mt-0.5">${escapeHtml(wo.customer_branch)}</div>` : ''}

                        ${notePreview ? `<div class="text-[11px] text-amber-900 bg-amber-50 border border-amber-200/80 rounded-lg px-2 py-0.5 mt-1.5 truncate"><i class="fa-solid fa-note-sticky mr-1 text-amber-500"></i>${escapeHtml(notePreview.replace(/\n/g, ' '))}</div>` : ''}

                    </div>

                </div>

                <div class="shrink-0 flex items-center gap-1.5">

                    <button type="button" onclick="openWorkOrderPortalModal('${wo.id}', event)"

                        class="h-8 px-2.5 rounded-lg border ${wo.portal_folder_url ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200' : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'} font-bold text-[11px] flex items-center gap-1 active:scale-95 transition"

                        title="Müşteri İnternet Klasörü">

                        <i class="fa-solid fa-globe text-[10px]"></i>

                        <span>Portal</span>

                    </button>

                    <span class="h-8 px-2.5 rounded-lg bg-slate-100 border border-slate-200/80 text-slate-800 font-bold text-[11px] inline-flex items-center tabular-nums">

                        ${count} Rapor

                    </span>

                    ${lockedFolder ? '' : `
                        <button onclick="deleteWorkOrderHeading('${wo.id}', event, '${escapeForJs(wo.customer_name || 'İş Klasörü')}')" class="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 active:scale-90 rounded-lg transition" title="Klasörü Sil">

                            <i class="fa-solid fa-trash-can text-xs"></i>

                        </button>
                    `}

                </div>

            </div>

        `;

    }).join('');

}



async function openWorkOrderPortalModal(workOrderId, ev) {

    if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();

    let wo = (AppState.workOrdersCache || []).find(w => String(w.id) === String(workOrderId));

    if (!wo) {

        try {

            const res = await fetch(`/api/work-orders/${workOrderId}`);

            const data = await res.json();

            if (data && data.workOrder) wo = normalizeWorkOrder(data.workOrder);

        } catch (e) {}

    }

    if (!wo) {

        showToast('İş emri bulunamadı', 'error');

        return;

    }



    const hasPortal = Boolean(wo.portal_folder_url);

    const bodyHtml = `

        <div class="space-y-3 text-xs">

            <div class="p-2.5 rounded-xl bg-slate-900 text-white">

                <div class="font-bold text-sm truncate">${escapeHtml(wo.customer_name || 'İş Klasörü')}</div>

                ${wo.customer_branch ? `<div class="text-[11px] text-slate-300 truncate">${escapeHtml(wo.customer_branch)}</div>` : ''}

            </div>

            ${hasPortal ? `

                <div class="p-3 rounded-xl bg-indigo-50 border border-indigo-200 space-y-2">

                    <div class="flex items-center gap-1.5 flex-wrap font-bold text-indigo-900">

                        <i class="fa-solid fa-globe text-indigo-600"></i>

                        <span>Müşteri İnternet Klasörü Hazır</span>

                    </div>

                    <div class="flex items-center gap-1.5 flex-wrap">

                        ${wo.portal_customer_username ? `<span class="px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 border border-indigo-300 font-mono text-[11px]">@${escapeHtml(wo.portal_customer_username)}</span>` : ''}

                        ${wo.portal_customer_password ? `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-300 font-mono text-[11px]">Şifre: ${escapeHtml(wo.portal_customer_password)}</span>` : ''}

                        ${wo.portal_pin ? `<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-mono text-[11px]">PIN: ${escapeHtml(wo.portal_pin)}</span>` : (!wo.portal_customer_username ? `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px]">Şifresiz</span>` : '')}

                    </div>

                    <div class="text-[11px] font-mono text-indigo-700 break-all bg-white/80 p-2 rounded-lg border border-indigo-200/70">${escapeHtml(wo.portal_folder_url)}</div>

                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1">

                        ${wo.portal_customer_username ? `<button type="button" onclick="CloudPortal.copyCustomerLoginInfo('${escapeForJs(wo.id)}')" class="px-2.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1 transition"><i class="fa-solid fa-user-shield"></i><span>Girişi Kopyala</span></button>` : ''}

                        <button type="button" onclick="CloudPortal.copyText('${escapeForJs(wo.portal_folder_url)}')" class="px-2.5 py-2 rounded-lg bg-white hover:bg-indigo-100 text-indigo-800 font-bold text-xs border border-indigo-200 flex items-center justify-center gap-1 transition">

                            <i class="fa-regular fa-copy"></i><span>Linki Kopyala</span>

                        </button>

                        <a href="${escapeHtml(wo.portal_folder_url)}" target="_blank" rel="noopener" class="px-2.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-1 transition">

                            <i class="fa-solid fa-arrow-up-right-from-square"></i><span>Aç</span>

                        </a>

                    </div>

                </div>

            ` : `

                <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-slate-500 text-xs">

                    Henüz internet klasörü oluşturulmadı.

                </div>

            `}

        </div>

    `;



    const footerHtml = `

        <button type="button" onclick="closeModal()" class="px-3.5 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs">Kapat</button>

        <button type="button" onclick="closeModal(); setTimeout(() => openPortalUploadModal('${escapeForJs(wo.id)}'), 50);" class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5">

            <i class="fa-solid fa-cloud-arrow-up"></i>

            <span>${hasPortal ? 'Rapor Yükle / Güncelle' : 'İnternete Yükle'}</span>

        </button>

    `;



    openModal('<i class="fa-solid fa-globe mr-2 text-indigo-400"></i>Müşteri İnternet Klasörü', bodyHtml, footerHtml);

}

window.openWorkOrderPortalModal = openWorkOrderPortalModal;



// ============================================================================

// GÜVENLİK & ŞİFRELİ SİLME DOĞRULAMA SİSTEMİ

// ============================================================================

function promptSecurityPasswordConfirmation({ title, entityName, message, onConfirmed }) {

    const curUser = (typeof AuthManager !== 'undefined' && AuthManager.getCurrentUser()) || null;
    const hasAccountPass = Boolean(curUser && (curUser.passwordHash || curUser.password));

    const modalTitle = `<i class="fa-solid fa-triangle-exclamation text-rose-500 mr-2"></i>${escapeHtml(title || 'Silme Onayı')}`;

    const modalBody = `

        <div class="space-y-3 text-xs">

            <div class="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 leading-relaxed">

                <strong>"${escapeHtml(entityName || 'Kayıt')}"</strong> kalıcı olarak silinecektir.

            </div>

            <div class="space-y-1.5 pt-1">

                <label class="block font-bold text-slate-700">

                    ${hasAccountPass
                        ? `<strong>${escapeHtml(curUser.fullName || curUser.username || 'Kullanıcı')}</strong> şifresi:`
                        : `Onaylamak için büyük harfle <strong>SİL</strong> yazın:`}

                </label>

                <div class="relative">

                    <input type="${hasAccountPass ? 'password' : 'text'}" id="secConfirmPasswordInput" placeholder="${hasAccountPass ? 'Kullanıcı şifreniz' : 'SİL'}"

                        class="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-mono pr-10 focus:outline-none focus:border-rose-500 bg-white"

                        onkeydown="if(event.key==='Enter') executeSecurityPasswordCheck()">

                    ${hasAccountPass ? `
                    <button type="button" onclick="togglePasswordVisibility('secConfirmPasswordInput')"

                        class="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-1">

                        <i class="fa-solid fa-eye text-xs"></i>

                    </button>
                    ` : ''}

                </div>

            </div>

        </div>

    `;

    const modalFooter = `

        <button onclick="closeModal()" class="px-3.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl active:scale-95 transition">İptal</button>

        <button onclick="executeSecurityPasswordCheck()" class="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl active:scale-95 shadow-sm transition">

            <i class="fa-solid fa-trash-can mr-1.5"></i>Onayla ve Sil

        </button>

    `;

    window._pendingSecurityCallback = onConfirmed;
    window._pendingSecurityUseAccountPass = hasAccountPass;

    openModal(modalTitle, modalBody, modalFooter);



    setTimeout(() => {

        const inp = document.getElementById('secConfirmPasswordInput');

        if (inp) inp.focus();

    }, 150);

}



function executeSecurityPasswordCheck() {

    const inp = document.getElementById('secConfirmPasswordInput');

    const entered = inp ? inp.value.trim() : '';

    const useAccountPass = Boolean(window._pendingSecurityUseAccountPass);
    const curUser = (typeof AuthManager !== 'undefined' && AuthManager.getCurrentUser()) || null;

    if (!entered) {

        showToast(useAccountPass ? 'Lütfen silme onay şifrenizi girin!' : 'Onaylamak için SİL yazın!', 'error');

        if (inp) inp.focus();

        return;

    }

    let isValid = false;
    if (useAccountPass && curUser && typeof AuthManager !== 'undefined' && typeof AuthManager.verifyPassword === 'function') {
        isValid = AuthManager.verifyPassword(curUser, entered);
    } else if (!useAccountPass) {
        isValid = entered.toLocaleUpperCase('tr-TR') === 'SİL' || entered.toUpperCase() === 'SIL';
    }

    if (!isValid) {

        showToast(useAccountPass ? 'Hatalı şifre! Silme işlemi iptal edildi.' : 'Onay metni hatalı! SİL yazmalısınız.', 'error');

        if (inp) {

            inp.classList.add('border-rose-500', 'bg-rose-50');

            inp.value = '';

            inp.focus();

        }

        return;

    }

    const callback = window._pendingSecurityCallback;

    window._pendingSecurityCallback = null;
    window._pendingSecurityUseAccountPass = false;

    closeModal();



    if (typeof callback === 'function') {

        callback();

    }

}



async function deleteWorkOrderHeading(woId, event, folderName) {

    if (event) event.stopPropagation();

    const targetWo = (AppState.workOrdersCache || []).find(w => String(w.id) === String(woId));

    const curUser = (typeof AuthManager !== 'undefined' && AuthManager.getCurrentUser()) || null;

    if ((targetWo && targetWo.assigned_by_manager) || (curUser && curUser.isCloudManaged)) {

        showToast('Yöneticinin açtığı iş klasörü silinemez', 'warning');

        return;

    }

    promptSecurityPasswordConfirmation({

        title: 'İş Klasörünü Sil',

        entityName: folderName || 'İş Klasörü',

        message: 'Bu klasör ve içindeki tüm muayene raporları kalıcı olarak silinecektir.',

        onConfirmed: async () => {

            await fetch(`/api/work-orders/${woId}`, { method: 'DELETE' });

            showToast('İş klasörü ve raporlar silindi');

            await loadInitData();

            navigateTo('home');

        }

    });

}



function filterHomeJobs(query) {

    const q = (query || '').toLowerCase();

    const filtered = (AppState.workOrdersCache || []).filter(w =>

        (w.customer_name || '').toLowerCase().includes(q) ||

        (w.customer_branch || '').toLowerCase().includes(q) ||

        (w.field_notes || '').toLowerCase().includes(q)

    );

    const showOfflineCard = !q || 'offline not alma klasörü saha notları defter'.includes(q);

    const listEl = document.getElementById('homeJobsList');

    if (listEl) {

        listEl.innerHTML = (showOfflineCard ? renderGrayOfflineNotesFolderHtml() : '') + renderMinimalJobCards(filtered);

    }

}



// ============================================================================

// 1B. QUICK FIELD JOB & REPORT TEMPLATE CREATOR

// ============================================================================



