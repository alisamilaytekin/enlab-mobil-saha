// ============================================================================
// HIZLI RAPOR - 01A-CORE-STATE-AND-BRANDING.JS
// Açıklama: Çekirdek Sistem, AppState, Normalizasyon ve Şirket/Marka Motoru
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



