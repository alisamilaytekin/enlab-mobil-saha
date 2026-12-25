// ============================================================================
// HIZLI RAPOR - 05D-EDITOR-ELECTRICAL-GROUP-BUILDER.JS
// Açıklama: Pano Grup Kurucu (6.1 Linye Set / Blok Oluşturucu — SVG & Manuel Çip)
// ============================================================================

// ============================================================================
// PANO GRUP KURUCU (6.1 LİNYE SET / BLOK OLUŞTURUCU — GERÇEKÇİ SVG & MANUEL ÇİP)
// ============================================================================

const LINYE_GROUP_CUSTOM_SETS_KEY = 'enlab_linye_custom_sets_v1';

const LINYE_GROUP_PREFIX_CHIPS = ['Ayd', 'Priz', 'Klima', 'UPS', 'Makine', 'Kat', 'Ana'];
const LINYE_CURVE_CHIPS = ['B', 'C', 'D', 'Tmş', 'Rccb'];
const LINYE_RCD_CURVE_CHIPS = ['Rccb', 'Rcbo', 'B', 'C'];
const LINYE_POLE_CHIPS = ['1', '2', '3', '4'];
const LINYE_AMP_CHIPS_MCB = ['6', '10', '16', '20', '25', '32', '40', '50', '63', '80', '100'];
const LINYE_AMP_CHIPS_TMS = ['63', '100', '125', '160', '200', '250', '315', '400', '500', '630'];
const LINYE_AMP_CHIPS_RCD = ['16', '25', '32', '40', '63', '80', '100', '125'];
const LINYE_CABLE_CHIPS = ['1,5', '2,5', '4', '6', '10', '16', '25', '35', '50', '70', '95', '120'];
const LINYE_STD_CURRENT_LADDER = [1, 2, 3, 4, 6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200];

function formatTurkishDecimal(num) {
    if (!Number.isFinite(num)) return '';
    const rounded = Math.round(num * 100) / 100;
    return String(rounded).replace('.', ',');
}

function getPrevStandardCurrentStep(inAmpVal) {
    const n = parseFloat(String(inAmpVal || '').trim().replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0) return '';
    let prev = null;
    for (let i = 0; i < LINYE_STD_CURRENT_LADDER.length; i++) {
        if (LINYE_STD_CURRENT_LADDER[i] < n) prev = LINYE_STD_CURRENT_LADDER[i];
        else break;
    }
    return prev !== null ? String(prev) : '';
}

function computeQuarterLoadCurrent(inAmpVal) {
    const n = parseFloat(String(inAmpVal || '').trim().replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0) return '';
    return formatTurkishDecimal(n / 4);
}

function createBlankLinyeSpec(overrides = {}) {
    return Object.assign({
        curve: '',
        poles: '',
        inAmp: '',
        icu: '',
        phase: '',
        npen: '',
        pe: '',
        ib: '',
        iz: ''
    }, overrides);
}

function createBlankLinyeExit(overrides = {}) {
    return Object.assign({
        suffix: 'sigorta',
        count: 10
    }, createBlankLinyeSpec(), overrides);
}

const LINYE_GROUP_BUILTIN_TEMPLATES = [
    {
        id: 'full_set',
        label: 'Şalter + KAKR + Sigorta',
        shortLabel: 'Şalter·KAKR·Sig',
        config: {
            prefix: 'Ayd',
            autoNum: false,
            feederEnabled: true,
            feederName: 'besleme',
            feeder: createBlankLinyeSpec(),
            rcdEnabled: true,
            rcdName: 'kakr',
            rcd: Object.assign(createBlankLinyeSpec({ curve: 'Rccb' }), { nominalMa: '30' }),
            exits: [createBlankLinyeExit({ suffix: 'sigorta', count: 10 })]
        }
    },
    {
        id: 'rcd_only',
        label: 'KAKR + Sigorta',
        shortLabel: 'KAKR · Sigorta',
        config: {
            prefix: 'Priz',
            autoNum: false,
            feederEnabled: false,
            feederName: 'besleme',
            feeder: createBlankLinyeSpec(),
            rcdEnabled: true,
            rcdName: 'kakr',
            rcd: Object.assign(createBlankLinyeSpec({ curve: 'Rccb' }), { nominalMa: '30' }),
            exits: [createBlankLinyeExit({ suffix: 'sigorta', count: 10 })]
        }
    },
    {
        id: 'feeder_only',
        label: 'Şalter + Sigorta',
        shortLabel: 'Şalter · Sigorta',
        config: {
            prefix: 'Klima',
            autoNum: false,
            feederEnabled: true,
            feederName: 'besleme',
            feeder: createBlankLinyeSpec(),
            rcdEnabled: false,
            rcdName: 'kakr',
            rcd: Object.assign(createBlankLinyeSpec({ curve: 'Rccb' }), { nominalMa: '30' }),
            exits: [createBlankLinyeExit({ suffix: 'sigorta', count: 6 })]
        }
    },
    {
        id: 'tms_rcd',
        label: 'TMŞ + KAKR',
        shortLabel: 'TMŞ · KAKR',
        config: {
            prefix: 'Ana',
            autoNum: false,
            feederEnabled: true,
            feederName: 'şalter',
            feeder: createBlankLinyeSpec({ curve: 'Tmş' }),
            rcdEnabled: true,
            rcdName: 'kakr',
            rcd: Object.assign(createBlankLinyeSpec({ curve: 'Rccb' }), { nominalMa: '300' }),
            exits: []
        }
    },
    {
        id: 'mcb_rcd',
        label: 'Sigorta + KAKR',
        shortLabel: 'Sigorta · KAKR',
        config: {
            prefix: 'Priz',
            autoNum: false,
            feederEnabled: true,
            feederName: 'sigorta',
            feeder: createBlankLinyeSpec(),
            rcdEnabled: true,
            rcdName: 'kakr',
            rcd: Object.assign(createBlankLinyeSpec({ curve: 'Rccb' }), { nominalMa: '30' }),
            exits: []
        }
    },
    {
        id: 'tms_set',
        label: 'TMŞ + KAKR + Sigorta',
        shortLabel: 'TMŞ·KAKR·Sig',
        config: {
            prefix: 'Kat',
            autoNum: false,
            feederEnabled: true,
            feederName: 'şalter',
            feeder: createBlankLinyeSpec({ curve: 'Tmş' }),
            rcdEnabled: true,
            rcdName: 'kakr',
            rcd: Object.assign(createBlankLinyeSpec({ curve: 'Rccb' }), { nominalMa: '300' }),
            exits: [createBlankLinyeExit({ suffix: 'sigorta', count: 6 })]
        }
    },
    {
        id: 'main_tms',
        label: 'Ana TMŞ',
        shortLabel: 'Ana TMŞ',
        config: {
            prefix: 'Ana',
            autoNum: false,
            feederEnabled: true,
            feederName: 'şalter',
            feeder: createBlankLinyeSpec({ curve: 'Tmş' }),
            rcdEnabled: false,
            rcdName: 'kakr',
            rcd: Object.assign(createBlankLinyeSpec({ curve: 'Rccb' }), { nominalMa: '300' }),
            exits: []
        }
    },
    {
        id: 'only_rcd',
        label: 'Sadece Kaçak Akım',
        shortLabel: 'Sadece KAKR',
        config: {
            prefix: 'Ana',
            autoNum: false,
            feederEnabled: false,
            feederName: 'besleme',
            feeder: createBlankLinyeSpec(),
            rcdEnabled: true,
            rcdName: 'kakr',
            rcd: Object.assign(createBlankLinyeSpec({ curve: 'Rccb' }), { nominalMa: '30' }),
            exits: []
        }
    },
    {
        id: 'exits_only',
        label: 'Sadece Sigortalar',
        shortLabel: 'Sadece Sigorta',
        config: {
            prefix: 'Ayd',
            autoNum: false,
            feederEnabled: false,
            feederName: 'besleme',
            feeder: createBlankLinyeSpec(),
            rcdEnabled: false,
            rcdName: 'kakr',
            rcd: Object.assign(createBlankLinyeSpec({ curve: 'Rccb' }), { nominalMa: '30' }),
            exits: [createBlankLinyeExit({ suffix: 'sigorta', count: 10 })]
        }
    }
];

function isLinyeCurveTms(curve) {
    const c = String(curve || '').trim().toLowerCase();
    return c === 'tmş' || c === 'tms' || c === 'mccb';
}

function syncLinyeGroupDerivedValues(st) {
    if (!st) return st;
    const isLoadSchedOk = (AppState.currentFormData?.loadScheduleStatus === 'Uygun');

    // 1) Ana / Grup Şalter (Feeder)
    if (st.feeder) {
        const f = st.feeder;
        const fIsTms = isLinyeCurveTms(f.curve);
        if (!f._manualIcu) {
            f.icu = fIsTms ? '36' : '6';
        }
        if (!f._manualIz) {
            const amp = f.phase ? CableAmpacityTableManager.lookup(f.phase) : null;
            f.iz = (amp && amp.iz) ? amp.iz : '';
        }
        if (!f._manualIb) {
            f.ib = (isLoadSchedOk && String(f.inAmp || '').trim())
                ? getPrevStandardCurrentStep(f.inAmp)
                : '';
        }
    }

    // 2) Kaçak Akım Rölesi (KAKR / RCD)
    if (st.rcd) {
        const r = st.rcd;
        const f = st.feeder || {};
        if (!r._manualIcu) {
            if (st.feederEnabled) {
                r.icu = String(f.icu || '').trim() || (isLinyeCurveTms(f.curve) ? '36' : '6');
            } else {
                r.icu = '6';
            }
        }
        if (!r._manualIz) {
            const amp = r.phase ? CableAmpacityTableManager.lookup(r.phase) : null;
            r.iz = (amp && amp.iz) ? amp.iz : '';
        }
        if (!r._manualIb) {
            if (!isLoadSchedOk) {
                r.ib = '';
            } else if (st.feederEnabled) {
                r.ib = String(f.ib || '').trim();
            } else {
                r.ib = String(r.inAmp || '').trim() ? getPrevStandardCurrentStep(r.inAmp) : '';
            }
        }
    }

    // 3) Çıkış Sigortaları (Exits)
    if (Array.isArray(st.exits)) {
        st.exits.forEach(ex => {
            if (!ex) return;
            const exIsTms = isLinyeCurveTms(ex.curve);
            if (!ex._manualIcu) {
                ex.icu = exIsTms ? '36' : '6';
            }
            if (!ex._manualIz) {
                const amp = ex.phase ? CableAmpacityTableManager.lookup(ex.phase) : null;
                ex.iz = (amp && amp.iz) ? amp.iz : '';
            }
            if (!ex._manualIb) {
                if (!isLoadSchedOk || !String(ex.inAmp || '').trim()) {
                    ex.ib = '';
                } else {
                    ex.ib = exIsTms
                        ? getPrevStandardCurrentStep(ex.inAmp)
                        : computeQuarterLoadCurrent(ex.inAmp);
                }
            }
        });
    }

    return st;
}
window.syncLinyeGroupDerivedValues = syncLinyeGroupDerivedValues;

function setElectricalLoadScheduleStatus(status) {
    const fd = AppState.currentFormData;
    if (!fd) return;
    const clean = (status === 'Uygun' || status === 'Uygun Değil') ? status : '';
    fd.loadScheduleStatus = clean;

    if (AppState.linyeGroupBuilder) {
        syncLinyeGroupDerivedValues(AppState.linyeGroupBuilder);
    }
    if (typeof syncAllDefectsToDefectNotes === 'function') {
        syncAllDefectsToDefectNotes();
    }
    if (typeof triggerAutoSave === 'function') {
        triggerAutoSave();
    }
    if (typeof paintInspectionEditorUI === 'function') {
        paintInspectionEditorUI();
    }
    if (typeof document !== 'undefined' && document.getElementById('lgbLiveSvgWrap')) {
        renderLinyeGroupBuilderModal(false);
    }
}
window.setElectricalLoadScheduleStatus = setElectricalLoadScheduleStatus;

function normalizeLinyeGroupConfig(rawCfg) {
    const src = rawCfg && typeof rawCfg === 'object' ? JSON.parse(JSON.stringify(rawCfg)) : {};
    const feeder = createBlankLinyeSpec(src.feeder && typeof src.feeder === 'object' ? src.feeder : {});
    if (!src.feeder && typeof src.feederPresetId === 'string' && src.feederPresetId.startsWith('tms_')) {
        feeder.curve = 'Tmş';
    }
    const rcd = Object.assign(createBlankLinyeSpec({ curve: 'Rccb' }), { nominalMa: '30' }, src.rcd && typeof src.rcd === 'object' ? src.rcd : {});
    if (!src.rcd && typeof src.rcdPresetId === 'string' && src.rcdPresetId.endsWith('_300')) {
        rcd.nominalMa = '300';
    }
    const exits = Array.isArray(src.exits)
        ? src.exits.map(ex => createBlankLinyeExit(ex && typeof ex === 'object' ? ex : {}))
        : [];
    return {
        prefix: src.prefix !== undefined ? String(src.prefix) : 'Ayd',
        autoNum: Boolean(src.autoNum),
        feederEnabled: src.feederEnabled !== undefined ? Boolean(src.feederEnabled) : true,
        feederName: src.feederName !== undefined ? String(src.feederName) : 'besleme',
        feeder,
        rcdEnabled: src.rcdEnabled !== undefined ? Boolean(src.rcdEnabled) : true,
        rcdName: src.rcdName !== undefined ? String(src.rcdName) : 'kakr',
        rcd,
        rcdTripI: src.rcdTripI || '',
        rcdTripT: src.rcdTripT || '',
        exits
    };
}

function getSavedLinyeGroupSets() {
    try {
        const raw = localStorage.getItem(LINYE_GROUP_CUSTOM_SETS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function saveCustomLinyeGroupSetsList(list) {
    try {
        localStorage.setItem(LINYE_GROUP_CUSTOM_SETS_KEY, JSON.stringify(list));
    } catch (e) { /* storage full */ }
}

function generateRandomLinyeRcdValues(nominalMa = '30', prevI = '', prevT = '') {
    const isHigh = parseInt(String(nominalMa || '30'), 10) >= 100;
    const pickInt = (min, max, step = 1, avoid = '') => {
        const count = Math.floor((max - min) / step) + 1;
        let val = min + Math.floor(Math.random() * count) * step;
        if (count > 1 && String(val) === String(avoid)) {
            val = min + ((Math.floor((val - min) / step) + 1 + Math.floor(Math.random() * (count - 1))) % count) * step;
        }
        return String(val);
    };
    if (isHigh) {
        return {
            rcdI: pickInt(215, 275, 5, prevI),
            rcdT: pickInt(24, 44, 1, prevT)
        };
    }
    return {
        rcdI: pickInt(21, 27, 1, prevI),
        rcdT: pickInt(18, 34, 1, prevT)
    };
}

function ensureGroupRcdTripValues(st, forceRoll = false) {
    if (!st) return;
    const nom = st.rcd?.nominalMa || '30';
    if (forceRoll || !String(st.rcdTripI || '').trim() || !String(st.rcdTripT || '').trim()) {
        const rolled = generateRandomLinyeRcdValues(nom, st.rcdTripI, st.rcdTripT);
        st.rcdTripI = rolled.rcdI;
        st.rcdTripT = rolled.rcdT;
    }
}

function buildLinyeRowObject(name, spec, rcdOverride = null) {
    const rcdI = rcdOverride ? rcdOverride.rcdI : '-';
    const rcdT = rcdOverride ? rcdOverride.rcdT : '-';
    return {
        '405e297d-cea7-45ec-9c1e-6e2116cfb541': name,
        '7f4bdff7-97bd-47dd-8151-7eacc32f5d8e': String(spec.curve || '').trim(),
        '8c397b2d-a229-4bc9-b4ff-5fc78dd5a102': String(spec.poles || '').trim(),
        'bd17d9ca-3087-4406-9f16-867d10642df6': String(spec.inAmp || '').trim(),
        'ee0ef618-52cb-4dd9-9361-15200dcee077': String(spec.icu || '').trim(),
        '8e43f81a-34b3-4c8e-9baf-e4161f5ba11e': String(spec.phase || '').trim(),
        '07697e7d-212a-4c84-be0e-fd64e539b5b0': String(spec.npen || '').trim(),
        'e16540f3-b6b7-486a-8f40-2722add48bb7': String(spec.pe || '').trim(),
        '16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437': String(spec.ib || '').trim(),
        'd3bb692d-56ca-4b1b-b609-81198be785b0': String(spec.iz || '').trim(),
        'e42d31e0-dbc3-4e34-88c2-5e95f8e85636': rcdI,
        '016eca98-d8f9-4a4d-bdfd-36160d324726': rcdT,
        '241bf571-43dd-46d1-836d-ecdff0c7acd2': 'Uygun'
    };
}

function combineLinyePartName(prefix, suffix) {
    const p = String(prefix || '').trim();
    const s = String(suffix || '').trim();
    if (p && s) return `${p} ${s}`;
    return p || s || 'Linye';
}

function truncSvgText(str, maxLen = 14) {
    const s = String(str || '').trim();
    if (s.length <= maxLen) return s;
    return s.slice(0, Math.max(1, maxLen - 1)) + '…';
}

function formatLinyeSpecRating(spec, fallback = 'Seçiniz') {
    const c = String(spec?.curve || '').trim();
    const p = String(spec?.poles || '').trim();
    const a = String(spec?.inAmp || '').trim();
    const parts = [];
    if (c) parts.push(c);
    if (p) parts.push(`${p}P`);
    if (a) parts.push(`${a}A`);
    return parts.length ? parts.join(' ') : fallback;
}

function formatLinyeSpecSub(spec) {
    const ph = String(spec?.phase || '').trim();
    const ib = String(spec?.ib || '').trim();
    const iz = String(spec?.iz || '').trim();
    const icu = String(spec?.icu || '').trim();
    const parts = [];
    if (ph) parts.push(`${ph}mm²`);
    if (ib || iz) parts.push(`${ib || '-'}/${iz || '-'}A`);
    if (!parts.length && icu) parts.push(`${icu}kA`);
    return parts.join(' · ');
}

function computeLinyeGroupPreview(st) {
    let total = 0;
    let totalExits = 0;
    if (st.feederEnabled) total += 1;
    if (st.rcdEnabled) total += 1;
    (st.exits || []).forEach(ex => {
        const cnt = Math.max(0, Math.min(100, parseInt(ex.count, 10) || 0));
        total += cnt;
        totalExits += cnt;
    });
    return { total, totalExits };
}

function generateLinyeGroupRows(st) {
    syncLinyeGroupDerivedValues(st);
    const rows = [];
    if (st.rcdEnabled) ensureGroupRcdTripValues(st, false);

    // KAKR aktifse aynı IΔ (mA) ve TΔ (ms) değerleri grubun besleme, KAKR ve tüm çıkış sigortalarına yazılır
    const groupRcdOverride = st.rcdEnabled
        ? {
            rcdI: String(st.rcdTripI || '').trim() || '-',
            rcdT: String(st.rcdTripT || '').trim() || '-'
        }
        : { rcdI: '-', rcdT: '-' };

    if (st.feederEnabled) {
        rows.push(buildLinyeRowObject(combineLinyePartName(st.prefix, st.feederName), st.feeder || {}, groupRcdOverride));
    }
    if (st.rcdEnabled) {
        rows.push(buildLinyeRowObject(combineLinyePartName(st.prefix, st.rcdName), st.rcd || { curve: 'Rccb' }, groupRcdOverride));
    }
    (st.exits || []).forEach(ex => {
        const cnt = Math.max(0, Math.min(100, parseInt(ex.count, 10) || 0));
        if (cnt <= 0) return;
        const baseLabel = combineLinyePartName(st.prefix, ex.suffix);
        for (let i = 0; i < cnt; i++) {
            const rowName = st.autoNum ? `${baseLabel} ${i + 1}` : baseLabel;
            rows.push(buildLinyeRowObject(rowName, ex, groupRcdOverride));
        }
    });
    if (rows.length >= 2) {
        const groupId = `lg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        const groupName = String(st.prefix || '').trim() || 'Grup';
        rows.forEach(r => {
            r._linyeGroupId = groupId;
            r._linyeGroupName = groupName;
        });
    }
    return rows;
}

let _lgbSvgDefCounter = 0;

function renderLinyeSvgDefs(p) {
    return `
        <linearGradient id="${p}dinRail" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#94a3b8"/>
            <stop offset="22%" stop-color="#e2e8f0"/>
            <stop offset="52%" stop-color="#cbd5e1"/>
            <stop offset="82%" stop-color="#94a3b8"/>
            <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
        <linearGradient id="${p}plastic" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="68%" stop-color="#f1f5f9"/>
            <stop offset="100%" stop-color="#dbe4ef"/>
        </linearGradient>
        <linearGradient id="${p}plasticHood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#dce4ee"/>
            <stop offset="100%" stop-color="#c3cfdd"/>
        </linearGradient>
        <linearGradient id="${p}tmsBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#475569"/>
            <stop offset="22%" stop-color="#334155"/>
            <stop offset="85%" stop-color="#1e293b"/>
            <stop offset="100%" stop-color="#0f172a"/>
        </linearGradient>
        <linearGradient id="${p}tmsPlate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#e2e8f0"/>
            <stop offset="100%" stop-color="#cbd5e1"/>
        </linearGradient>
        <linearGradient id="${p}copper" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fbbf24"/>
            <stop offset="45%" stop-color="#d97706"/>
            <stop offset="100%" stop-color="#92400e"/>
        </linearGradient>
        <linearGradient id="${p}screw" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f8fafc"/>
            <stop offset="55%" stop-color="#cbd5e1"/>
            <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
        <linearGradient id="${p}toggleDark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#475569"/>
            <stop offset="32%" stop-color="#1e293b"/>
            <stop offset="100%" stop-color="#020617"/>
        </linearGradient>
        <linearGradient id="${p}toggleAmber" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fbbf24"/>
            <stop offset="40%" stop-color="#d97706"/>
            <stop offset="100%" stop-color="#92400e"/>
        </linearGradient>
        <linearGradient id="${p}toggleGreen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#34d399"/>
            <stop offset="42%" stop-color="#059669"/>
            <stop offset="100%" stop-color="#065f46"/>
        </linearGradient>
        <linearGradient id="${p}toggleBlue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38bdf8"/>
            <stop offset="42%" stop-color="#0284c7"/>
            <stop offset="100%" stop-color="#075985"/>
        </linearGradient>
        <linearGradient id="${p}testBtn" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fde047"/>
            <stop offset="40%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#b45309"/>
        </linearGradient>
    `;
}

// Gerçekçi Kompakt Şalter (TMŞ / MCCB - Schneider NSX / ABB Tmax tarzı)
function renderRealisticTmsSvg(x, y, w, h, p = 'lgb0_', detailed = true) {
    const cx = x + w / 2;
    const lugW = Math.max(4.5, w * 0.14);
    const lugXs = [x + w * 0.22, cx, x + w * 0.78];
    const bayW = w * 0.40;
    const bayH = h * 0.34;
    const bayX = cx - bayW / 2;
    const bayY = y + h * 0.28;
    const dialY = y + h * 0.745;
    const tripX = x + w - w * 0.175;
    const tripY = bayY + bayH * 0.66;

    return `
        <!-- Yumuşak gölge -->
        <rect x="${x + 1}" y="${y + 2}" width="${w}" height="${h}" rx="3.2" fill="#0f172a" opacity="0.22"/>
        <!-- Üst ve alt bakır bara pabuçları + cıvata başları -->
        ${lugXs.map(lx => `
            <rect x="${lx - lugW / 2}" y="${y - 3.2}" width="${lugW}" height="4.5" rx="0.9" fill="url(#${p}copper)" stroke="#78350f" stroke-width="0.5"/>
            <circle cx="${lx}" cy="${y - 1.2}" r="${Math.max(1.1, lugW * 0.22)}" fill="#fef3c7" stroke="#78350f" stroke-width="0.4"/>
            <rect x="${lx - lugW / 2}" y="${y + h - 1.3}" width="${lugW}" height="4.5" rx="0.9" fill="url(#${p}copper)" stroke="#78350f" stroke-width="0.5"/>
            <circle cx="${lx}" cy="${y + h + 1.2}" r="${Math.max(1.1, lugW * 0.22)}" fill="#fef3c7" stroke="#78350f" stroke-width="0.4"/>
        `).join('')}

        <!-- Ağır koyu antrasit kalıplı MCCB gövdesi -->
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="url(#${p}tmsBody)" stroke="#0f172a" stroke-width="1.15"/>
        <!-- Üst ışık pahı -->
        <path d="M ${x + 2.5} ${y + 0.9} L ${x + w - 2.5} ${y + 0.9}" stroke="#94a3b8" stroke-width="0.7" opacity="0.65"/>

        <!-- Üst ve alt faz ayırıcı kaburgalar & klemens cepleri -->
        <rect x="${x + 2.5}" y="${y + 2}" width="${w - 5}" height="${h * 0.13}" rx="1.2" fill="#0f172a" opacity="0.45"/>
        <rect x="${x + 2.5}" y="${y + h - h * 0.13 - 2}" width="${w - 5}" height="${h * 0.13}" rx="1.2" fill="#0f172a" opacity="0.45"/>
        ${[x + w * 0.36, x + w * 0.64].map(bx => `
            <line x1="${bx}" y1="${y + 1.5}" x2="${bx}" y2="${y + h * 0.17}" stroke="#64748b" stroke-width="0.9"/>
            <line x1="${bx}" y1="${y + h - h * 0.17}" x2="${bx}" y2="${y + h - 1.5}" stroke="#64748b" stroke-width="0.9"/>
        `).join('')}

        <!-- Ön açık-gri gömme yüz plakası -->
        <rect x="${x + 3}" y="${y + h * 0.18}" width="${w - 6}" height="${h * 0.66}" rx="1.8" fill="url(#${p}tmsPlate)" stroke="#475569" stroke-width="0.65"/>
        <!-- Üst turuncu/amber TMŞ kimlik şeridi -->
        <rect x="${x + 3.6}" y="${y + h * 0.195}" width="${w - 7.2}" height="${detailed ? 3 : 2.2}" rx="0.7" fill="#d97706"/>

        <!-- Sol tarafta mini teknik etiket çizgileri (MCCB nameplate) -->
        ${detailed ? `
            <rect x="${x + 5}" y="${bayY + 1.5}" width="${Math.max(4, w * 0.13)}" height="1.5" rx="0.4" fill="#475569" opacity="0.75"/>
            <rect x="${x + 5}" y="${bayY + 4.4}" width="${Math.max(3, w * 0.1)}" height="1.3" rx="0.4" fill="#64748b" opacity="0.6"/>
            <rect x="${x + 5}" y="${bayY + 7.2}" width="${Math.max(4, w * 0.12)}" height="1.3" rx="0.4" fill="#64748b" opacity="0.5"/>
        ` : ''}

        <!-- Orta derin mandal yuvası -->
        <rect x="${bayX}" y="${bayY}" width="${bayW}" height="${bayH}" rx="2" fill="#0f172a" stroke="#334155" stroke-width="0.7"/>
        <!-- ON (I) kırmızı durum göstergesi -->
        <rect x="${bayX + 2}" y="${bayY + 1.6}" width="${bayW - 4}" height="${Math.max(2.5, bayH * 0.22)}" rx="0.7" fill="#ef4444"/>
        ${detailed ? `<text x="${cx}" y="${bayY + 4.2}" text-anchor="middle" font-size="3.3" font-weight="900" font-family="sans-serif" fill="#ffffff">I</text>` : ''}
        <!-- Ağır 3B şalter kolu -->
        <rect x="${bayX + 1.5}" y="${bayY + bayH * 0.48}" width="${bayW - 3}" height="${Math.max(4.6, bayH * 0.42)}" rx="1.3" fill="url(#${p}toggleDark)" stroke="#64748b" stroke-width="0.45"/>
        <line x1="${bayX + 3.2}" y1="${bayY + bayH * 0.58}" x2="${bayX + bayW - 3.2}" y2="${bayY + bayH * 0.58}" stroke="#cbd5e1" stroke-width="0.9" stroke-linecap="round" opacity="0.8"/>

        <!-- Kırmızı Push-to-Trip test pimi (sağ yan) -->
        <circle cx="${tripX}" cy="${tripY}" r="${detailed ? 1.9 : 1.4}" fill="#dc2626" stroke="#7f1d1d" stroke-width="0.55"/>
        <circle cx="${tripX - 0.4}" cy="${tripY - 0.45}" r="0.5" fill="#fca5a5"/>

        <!-- Alt termik/manyetik ayar potansiyometreleri (Ir / Im) -->
        <circle cx="${cx - w * 0.16}" cy="${dialY}" r="${detailed ? 2.2 : 1.6}" fill="#f8fafc" stroke="#334155" stroke-width="0.7"/>
        <line x1="${cx - w * 0.16 - 1.15}" y1="${dialY - 0.75}" x2="${cx - w * 0.16 + 1.15}" y2="${dialY + 0.75}" stroke="#0f172a" stroke-width="0.75" stroke-linecap="round"/>
        <circle cx="${cx + w * 0.16}" cy="${dialY}" r="${detailed ? 2.2 : 1.6}" fill="#f8fafc" stroke="#334155" stroke-width="0.7"/>
        <line x1="${cx + w * 0.16 - 1.05}" y1="${dialY + 0.85}" x2="${cx + w * 0.16 + 1.05}" y2="${dialY - 0.85}" stroke="#0f172a" stroke-width="0.75" stroke-linecap="round"/>
    `;
}

// Gerçekçi DIN-Ray Otomatik Sigorta (MCB - 1P..4P modüler kademeli gövde)
function renderRealisticMcbSvg(x, y, w, h, poles = 3, p = 'lgb0_', detailed = true, toggleGrad = 'toggleDark', topStripe = '#334155') {
    const pCount = Math.max(1, Math.min(4, parseInt(poles, 10) || 3));
    const pw = w / pCount;
    const faceY = y + h * 0.21;
    const faceH = h * 0.58;
    const slotY = y + h * 0.43;
    const slotH = h * 0.25;

    let parts = `
        <!-- Alt DIN ray kilitleme tırnağı -->
        <rect x="${x + w * 0.26}" y="${y + h - 0.6}" width="${w * 0.48}" height="2.4" rx="0.8" fill="#64748b"/>
        <!-- Yumuşak gölge -->
        <rect x="${x + 1}" y="${y + 2}" width="${w}" height="${h}" rx="2.5" fill="#0f172a" opacity="0.16"/>
        <!-- Dış modüler gövde (üst/alt klemens başlığı) -->
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.4" fill="url(#${p}plasticHood)" stroke="#475569" stroke-width="1"/>
        <!-- Orta çıkıntılı ön yüz (DIN-ray kademe profili) -->
        <rect x="${x + 0.6}" y="${faceY}" width="${w - 1.2}" height="${faceH}" rx="1.2" fill="url(#${p}plastic)" stroke="#94a3b8" stroke-width="0.55"/>
        <line x1="${x + 1.5}" y1="${faceY + 0.7}" x2="${x + w - 1.5}" y2="${faceY + 0.7}" stroke="#ffffff" stroke-width="0.85"/>
        <!-- Üst eğri/marka şeridi -->
        <rect x="${x + 1.6}" y="${faceY + 1.6}" width="${w - 3.2}" height="${detailed ? 2.6 : 2}" rx="0.6" fill="${topStripe}"/>
    `;

    for (let i = 0; i < pCount; i++) {
        const mx = x + i * pw;
        const mcx = mx + pw / 2;
        const screwR = Math.max(1.5, Math.min(2.3, pw * 0.22));
        if (i > 0) {
            parts += `<line x1="${mx}" y1="${y + 0.8}" x2="${mx}" y2="${y + h - 0.8}" stroke="#94a3b8" stroke-width="0.8"/>`;
        }
        parts += `
            <!-- Üst klemens vida yuvası -->
            <circle cx="${mcx}" cy="${y + h * 0.11}" r="${screwR + 0.6}" fill="#334155"/>
            <circle cx="${mcx}" cy="${y + h * 0.11}" r="${screwR}" fill="url(#${p}screw)"/>
            <line x1="${mcx - screwR * 0.68}" y1="${y + h * 0.11 - screwR * 0.35}" x2="${mcx + screwR * 0.68}" y2="${y + h * 0.11 + screwR * 0.35}" stroke="#475569" stroke-width="0.65"/>
            <!-- Alt klemens vida yuvası -->
            <circle cx="${mcx}" cy="${y + h * 0.89}" r="${screwR + 0.6}" fill="#334155"/>
            <circle cx="${mcx}" cy="${y + h * 0.89}" r="${screwR}" fill="url(#${p}screw)"/>
            <line x1="${mcx - screwR * 0.68}" y1="${y + h * 0.89 + screwR * 0.35}" x2="${mcx + screwR * 0.68}" y2="${y + h * 0.89 - screwR * 0.35}" stroke="#475569" stroke-width="0.65"/>
            <!-- Kontak durum penceresi (I-ON yeşil/kırmızı pencere) -->
            <rect x="${mcx - Math.min(3, pw * 0.26)}" y="${faceY + (detailed ? 5.6 : 4.2)}" width="${Math.min(6, pw * 0.52)}" height="${detailed ? 2.8 : 2.1}" rx="0.6" fill="#10b981" stroke="#065f46" stroke-width="0.35"/>
            <!-- Mandal oluğu -->
            <rect x="${mx + 1.8}" y="${slotY}" width="${Math.max(3, pw - 3.6)}" height="${slotH}" rx="1.1" fill="#1e293b" opacity="0.85"/>
        `;
    }

    // Birleşik 3B mandal kolu (tüm kutupları bağlayan ortak kol)
    const leverX = x + 2.2;
    const leverW = w - 4.4;
    const leverY = slotY + slotH * 0.16;
    const leverH = Math.max(4.6, slotH * 0.68);
    parts += `
        <rect x="${leverX}" y="${leverY + 1.4}" width="${leverW}" height="${leverH}" rx="1.4" fill="#020617" opacity="0.35"/>
        <rect x="${leverX}" y="${leverY}" width="${leverW}" height="${leverH}" rx="1.4" fill="url(#${p}${toggleGrad})" stroke="#0f172a" stroke-width="0.5"/>
        <rect x="${leverX + 1.5}" y="${leverY + 0.9}" width="${Math.max(2, leverW - 3)}" height="1.5" rx="0.7" fill="#ffffff" opacity="0.4"/>
    `;
    return parts;
}

// Gerçekçi DIN-Ray Kaçak Akım Rölesi (KAKR / RCCB — solda belirgin TEST 'T' butonu, sağda tek mandal)
function renderRealisticRcdSvg(x, y, w, h, poles = 4, p = 'lgb0_', detailed = true) {
    const pCount = (parseInt(poles, 10) === 2) ? 2 : 4;
    const pw = w / pCount;
    const faceY = y + h * 0.21;
    const faceH = h * 0.58;
    const screwR = Math.max(1.45, Math.min(2.1, pw * 0.21));

    // Sağ taraftaki dar mandal bölmesi (KAKR'nin en ayırt edici özelliği!)
    const leverZoneW = Math.max(11, w * 0.31);
    const leverZoneX = x + w - leverZoneW - 2.2;
    const leftAreaW = (leverZoneX - 3.5) - (x + 3.5);
    const testW = Math.max(9.5, Math.min(leftAreaW - 2, w * 0.30));
    const testH = Math.max(7.8, faceH * 0.42);
    const testX = x + 3.8 + (leftAreaW - testW) / 2;
    const testY = faceY + (detailed ? 5.2 : 4.2);

    let terminals = '';
    for (let i = 0; i < pCount; i++) {
        const mx = x + i * pw;
        const mcx = mx + pw / 2;
        const isNeutral = (i === pCount - 1);
        if (i > 0) {
            terminals += `
                <line x1="${mx}" y1="${y + 0.8}" x2="${mx}" y2="${faceY}" stroke="#94a3b8" stroke-width="0.7"/>
                <line x1="${mx}" y1="${faceY + faceH}" x2="${mx}" y2="${y + h - 0.8}" stroke="#94a3b8" stroke-width="0.7"/>
            `;
        }
        terminals += `
            <circle cx="${mcx}" cy="${y + h * 0.11}" r="${screwR + 0.55}" fill="${isNeutral ? '#1d4ed8' : '#334155'}"/>
            <circle cx="${mcx}" cy="${y + h * 0.11}" r="${screwR}" fill="url(#${p}screw)"/>
            <line x1="${mcx - screwR * 0.65}" y1="${y + h * 0.11}" x2="${mcx + screwR * 0.65}" y2="${y + h * 0.11}" stroke="#475569" stroke-width="0.6"/>
            <circle cx="${mcx}" cy="${y + h * 0.89}" r="${screwR + 0.55}" fill="${isNeutral ? '#1d4ed8' : '#334155'}"/>
            <circle cx="${mcx}" cy="${y + h * 0.89}" r="${screwR}" fill="url(#${p}screw)"/>
            <line x1="${mcx - screwR * 0.65}" y1="${y + h * 0.89}" x2="${mcx + screwR * 0.65}" y2="${y + h * 0.89}" stroke="#475569" stroke-width="0.6"/>
        `;
    }

    return `
        <!-- Alt DIN ray tırnağı -->
        <rect x="${x + w * 0.25}" y="${y + h - 0.6}" width="${w * 0.5}" height="2.4" rx="0.8" fill="#64748b"/>
        <!-- Yumuşak gölge -->
        <rect x="${x + 1}" y="${y + 2}" width="${w}" height="${h}" rx="2.6" fill="#0f172a" opacity="0.16"/>
        <!-- Dış gövde (üst/alt klemens başlıkları) -->
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.6" fill="url(#${p}plasticHood)" stroke="#0f766e" stroke-width="1.05"/>
        <!-- Orta geniş tek parça ön yüz (RCCB bloğu) -->
        <rect x="${x + 0.7}" y="${faceY}" width="${w - 1.4}" height="${faceH}" rx="1.3" fill="url(#${p}plastic)" stroke="#94a3b8" stroke-width="0.55"/>
        <line x1="${x + 1.5}" y1="${faceY + 0.7}" x2="${x + w - 1.5}" y2="${faceY + 0.7}" stroke="#ffffff" stroke-width="0.85"/>
        <!-- Üst yeşil KAKR şeridi -->
        <rect x="${x + 1.6}" y="${faceY + 1.5}" width="${w - 3.2}" height="${detailed ? 2.6 : 2}" rx="0.6" fill="#059669"/>
        ${terminals}

        <!-- Sol-orta: 3B kabartmalı TEST (T) butonu yuvası -->
        <rect x="${testX - 0.8}" y="${testY - 0.8}" width="${testW + 1.6}" height="${testH + 1.8}" rx="2.3" fill="#94a3b8" opacity="0.55"/>
        <rect x="${testX}" y="${testY}" width="${testW}" height="${testH}" rx="1.9" fill="url(#${p}testBtn)" stroke="#92400e" stroke-width="0.65"/>
        <line x1="${testX + 1.8}" y1="${testY + 1.1}" x2="${testX + testW - 1.8}" y2="${testY + 1.1}" stroke="#fef9c3" stroke-width="0.9" stroke-linecap="round"/>
        <text x="${testX + testW / 2}" y="${testY + testH * 0.75}" text-anchor="middle" font-size="${detailed ? 7.4 : 5.8}" font-weight="900" font-family="sans-serif" fill="#ffffff">T</text>

        <!-- Test butonu altında toroid / IΔn etiketi (detay modunda) -->
        ${detailed ? `
            <rect x="${x + 4.2}" y="${testY + testH + 2.2}" width="${leftAreaW - 1.2}" height="5.2" rx="1" fill="#ecfdf5" stroke="#a7f3d0" stroke-width="0.5"/>
            <text x="${x + 4.2 + (leftAreaW - 1.2) / 2}" y="${testY + testH + 6}" text-anchor="middle" font-size="4.4" font-weight="800" font-family="monospace" fill="#047857">IΔn</text>
        ` : ''}

        <!-- Sol panel ile sağ mandal bölmesi arası dikey kalıp çizgisi -->
        <line x1="${leverZoneX - 2.2}" y1="${faceY + 4.4}" x2="${leverZoneX - 2.2}" y2="${faceY + faceH - 1.2}" stroke="#cbd5e1" stroke-width="0.75"/>

        <!-- Sağ taraf: KAKR kontak bayrağı + dar mandal oluğu + 3B yeşil mandal -->
        <rect x="${leverZoneX + 1.5}" y="${faceY + (detailed ? 5.2 : 4)}" width="${leverZoneW - 3}" height="${detailed ? 2.9 : 2.1}" rx="0.6" fill="#10b981" stroke="#065f46" stroke-width="0.35"/>
        <rect x="${leverZoneX + 0.6}" y="${y + h * 0.44}" width="${leverZoneW - 1.2}" height="${h * 0.25}" rx="1.2" fill="#0f172a" opacity="0.82"/>
        <rect x="${leverZoneX}" y="${y + h * 0.48 + 1.2}" width="${leverZoneW}" height="${Math.max(4.8, h * 0.17)}" rx="1.4" fill="#020617" opacity="0.35"/>
        <rect x="${leverZoneX}" y="${y + h * 0.48}" width="${leverZoneW}" height="${Math.max(4.8, h * 0.17)}" rx="1.4" fill="url(#${p}toggleGreen)" stroke="#064e3b" stroke-width="0.5"/>
        <rect x="${leverZoneX + 1.5}" y="${y + h * 0.48 + 0.9}" width="${Math.max(2, leverZoneW - 3)}" height="1.4" rx="0.6" fill="#ffffff" opacity="0.45"/>
    `;
}

// Gerçekçi Tarak Baralı Çıkış Sigorta Bankası (4 adet 1P DIN-Ray MCB yan yana)
function renderRealisticExitBankSvg(x, y, w, h, p = 'lgb0_', detailed = true) {
    const count = 4;
    const gap = detailed ? 1.8 : 1.1;
    const mw = (w - gap * (count - 1)) / count;
    let items = '';
    // Üst yalıtımlı bakır tarak bara (comb busbar)
    items += `
        <rect x="${x + 1}" y="${y - 4.4}" width="${w - 2}" height="3.2" rx="0.9" fill="#334155" stroke="#0f172a" stroke-width="0.45"/>
        <rect x="${x + 2.2}" y="${y - 3.7}" width="${w - 4.4}" height="1.5" rx="0.5" fill="url(#${p}copper)"/>
    `;
    for (let i = 0; i < count; i++) {
        const mx = x + i * (mw + gap);
        const mcx = mx + mw / 2;
        items += `
            <rect x="${mcx - 1}" y="${y - 1.4}" width="2" height="2.4" fill="url(#${p}copper)"/>
            ${renderRealisticMcbSvg(mx, y, mw, h, 1, p, detailed, 'toggleBlue', '#0284c7')}
        `;
    }
    return items;
}

function renderLinyeTopologyMiniSvg(cfg) {
    const norm = normalizeLinyeGroupConfig(cfg);
    const isTms = isLinyeCurveTms(norm.feeder?.curve);
    const hasFeeder = norm.feederEnabled;
    const hasRcd = norm.rcdEnabled;
    const hasExits = norm.exits.some(ex => (parseInt(ex.count, 10) || 0) > 0);

    const blocks = [];
    if (hasFeeder) blocks.push(isTms ? 'tms' : 'mcb');
    if (hasRcd) blocks.push('rcd');
    if (hasExits) blocks.push('exits');

    const p = `lgbm${++_lgbSvgDefCounter}_`;
    const w = 124;
    const h = 48;
    const gap = 6;
    const blockWidths = { tms: 28, mcb: 26, rcd: 31, exits: 38 };
    const totalW = blocks.reduce((acc, b) => acc + blockWidths[b], 0) + Math.max(0, blocks.length - 1) * gap;
    let curX = Math.max(6, Math.round((w - totalW) / 2));

    let svgParts = [];
    // Arka plan 35mm metalik DIN rayı
    svgParts.push(`<rect x="2" y="19" width="${w - 4}" height="10" rx="1.5" fill="url(#${p}dinRail)" opacity="0.72"/>`);
    svgParts.push(`<line x1="2" y1="21" x2="${w - 2}" y2="21" stroke="#ffffff" stroke-width="0.6" opacity="0.65"/>`);
    svgParts.push(`<line x1="2" y1="24" x2="${curX}" y2="24" stroke="var(--lgb-wire)" stroke-width="1.5"/>`);

    blocks.forEach((b, idx) => {
        const bw = blockWidths[b];
        if (idx > 0) {
            svgParts.push(`<line x1="${curX - gap}" y1="24" x2="${curX}" y2="24" stroke="var(--lgb-wire)" stroke-width="1.5"/>`);
        }
        if (b === 'tms') {
            svgParts.push(renderRealisticTmsSvg(curX, 6, bw, 36, p, false));
        } else if (b === 'mcb') {
            svgParts.push(renderRealisticMcbSvg(curX, 7, bw, 34, 3, p, false));
        } else if (b === 'rcd') {
            svgParts.push(renderRealisticRcdSvg(curX, 7, bw, 34, 4, p, false));
        } else if (b === 'exits') {
            svgParts.push(renderRealisticExitBankSvg(curX, 9, bw, 32, p, false));
        }
        curX += bw + gap;
    });

    return `<svg viewBox="0 0 ${w} ${h}" class="w-full h-12 block select-none" aria-hidden="true"><defs>${renderLinyeSvgDefs(p)}</defs>${svgParts.join('')}</svg>`;
}

function getLinyeSpecMissingSteps(spec) {
    const missing = [];
    if (!String(spec?.curve || '').trim()) missing.push({ key: 'curve', label: 'Tip / Eğri' });
    if (!String(spec?.poles || '').trim()) missing.push({ key: 'poles', label: 'Kutup' });
    if (!String(spec?.inAmp || '').trim()) missing.push({ key: 'inAmp', label: 'In (A)' });
    if (!String(spec?.phase || '').trim()) missing.push({ key: 'phase', label: 'Kesit' });
    if (!String(spec?.icu || '').trim()) missing.push({ key: 'icu', label: 'Icu' });
    if (!String(spec?.ib || '').trim()) missing.push({ key: 'ib', label: 'Ib' });
    if (!String(spec?.iz || '').trim()) missing.push({ key: 'iz', label: 'Iz' });
    return missing;
}

function getLinyeNodeStatus(st, node) {
    if (!st) return { enabled: false, complete: true, missing: [] };
    if (node === 'feeder') {
        if (!st.feederEnabled) return { enabled: false, complete: true, missing: [] };
        const missing = getLinyeSpecMissingSteps(st.feeder);
        return { enabled: true, complete: missing.length === 0, missing };
    }
    if (node === 'rcd') {
        if (!st.rcdEnabled) return { enabled: false, complete: true, missing: [] };
        const missing = getLinyeSpecMissingSteps(st.rcd);
        if (!String(st.rcdTripI || '').trim() || !String(st.rcdTripT || '').trim()) {
            missing.push({ key: 'rcdTrip', label: 'IΔ/TΔ' });
        }
        return { enabled: true, complete: missing.length === 0, missing };
    }
    if (node === 'exits') {
        const activeExits = (st.exits || []).filter(ex => (parseInt(ex.count, 10) || 0) > 0);
        if (!activeExits.length) return { enabled: false, complete: true, missing: [] };
        const missing = [];
        activeExits.forEach(ex => {
            getLinyeSpecMissingSteps(ex).forEach(m => {
                if (!missing.some(x => x.key === m.key)) missing.push(m);
            });
        });
        return { enabled: true, complete: missing.length === 0, missing };
    }
    return { enabled: false, complete: true, missing: [] };
}

function renderLinyeLiveInteractiveSvg(st) {
    const fSpec = st.feeder || createBlankLinyeSpec();
    const rSpec = st.rcd || Object.assign(createBlankLinyeSpec({ curve: 'Rccb' }), { nominalMa: '30' });
    const prev = computeLinyeGroupPreview(st);
    const activeNode = st.activeNode || (st.feederEnabled ? 'feeder' : (st.rcdEnabled ? 'rcd' : 'exits'));

    const p = `lgbl${++_lgbSvgDefCounter}_`;
    const fStatus = getLinyeNodeStatus(st, 'feeder');
    const rStatus = getLinyeNodeStatus(st, 'rcd');
    const eStatus = getLinyeNodeStatus(st, 'exits');

    const statusBadgeSvg = (cx, isComplete) => isComplete
        ? `<circle cx="${cx}" cy="15" r="4.5" fill="#10b981"/><text x="${cx}" y="17.6" text-anchor="middle" font-size="6.8" font-weight="900" font-family="sans-serif" fill="#ffffff">✓</text>`
        : `<circle cx="${cx}" cy="15" r="4.5" fill="#f59e0b"/><text x="${cx}" y="17.6" text-anchor="middle" font-size="7" font-weight="900" font-family="sans-serif" fill="#0f172a">!</text>`;

    const fIsTms = isLinyeCurveTms(fSpec.curve);
    const fAccent = fIsTms ? 'var(--lgb-tms-accent)' : 'var(--lgb-feeder-accent)';
    const fTitle = escapeHtml(truncSvgText(combineLinyePartName(st.prefix, st.feederName), 13));
    const fRating = escapeHtml(formatLinyeSpecRating(fSpec, fIsTms ? 'TMŞ · Seç' : 'Eğri / In seç'));
    const fSub = escapeHtml(formatLinyeSpecSub(fSpec));

    const rTitle = escapeHtml(truncSvgText(combineLinyePartName(st.prefix, st.rcdName), 13));
    const rRating = escapeHtml(formatLinyeSpecRating(rSpec, 'Rccb · Seç'));
    const rTripI = String(st.rcdTripI || '').trim();
    const rTripT = String(st.rcdTripT || '').trim();
    const rSub = escapeHtml((rTripI || rTripT) ? `${rTripI || '-'}mA · ${rTripT || '-'}ms` : `${rSpec.nominalMa || '30'}mA`);

    const activeExits = (st.exits || []).filter(ex => (parseInt(ex.count, 10) || 0) > 0);
    const hasExits = activeExits.length > 0;
    const firstExit = activeExits[0];

    let exitLine1 = '';
    let exitLine2 = '';
    if (activeExits.length === 1 && firstExit) {
        exitLine1 = escapeHtml(formatLinyeSpecRating(firstExit, 'Eğri / In seç'));
        const eSub = formatLinyeSpecSub(firstExit);
        exitLine2 = escapeHtml(truncSvgText(eSub || combineLinyePartName(st.prefix, firstExit.suffix), 15));
    } else if (activeExits.length > 1) {
        exitLine1 = escapeHtml(`${activeExits[0].count}× ${formatLinyeSpecRating(activeExits[0], 'Sig')}`);
        exitLine2 = escapeHtml(`+${activeExits.length - 1} farklı çıkış (${prev.totalExits} adet)`);
    }

    const focusPointer = (cx) => `
        <polygon points="${cx - 6},125 ${cx + 6},125 ${cx},133" fill="var(--lgb-focus)"/>
    `;

    const wire12Color = (st.feederEnabled || st.rcdEnabled || hasExits) ? 'var(--lgb-wire)' : 'var(--lgb-wire-off)';
    const wire23Color = hasExits ? 'var(--lgb-wire)' : 'var(--lgb-wire-off)';

    return `
        <svg viewBox="0 0 360 137" class="w-full h-auto block select-none rounded-xl border border-slate-200" style="background: var(--lgb-bg);" role="img" aria-label="Pano grup şeması">
            <defs>
                <pattern id="${p}techGrid" width="12" height="12" patternUnits="userSpaceOnUse">
                    <path d="M 12 0 L 0 0 0 12" fill="none" stroke="var(--lgb-grid)" stroke-width="0.6" opacity="0.55"/>
                </pattern>
                ${renderLinyeSvgDefs(p)}
            </defs>
            <rect width="360" height="137" fill="url(#${p}techGrid)"/>

            <!-- ARKA PLAN METALİK 35mm DIN RAYI -->
            <rect x="14" y="49" width="338" height="15" rx="2" fill="url(#${p}dinRail)" opacity="0.55"/>
            <line x1="14" y1="51.5" x2="352" y2="51.5" stroke="#ffffff" stroke-width="0.8" opacity="0.65"/>
            <line x1="14" y1="61.5" x2="352" y2="61.5" stroke="#64748b" stroke-width="0.8" opacity="0.5"/>

            <!-- SOL ANA BARA (L1 / L2 / L3) -->
            <rect x="6" y="14" width="4.5" height="94" rx="2" fill="var(--lgb-wire)"/>
            <circle cx="8.2" cy="28" r="2.2" fill="#f59e0b"/>
            <circle cx="8.2" cy="56" r="2.2" fill="#0284c7"/>
            <circle cx="8.2" cy="84" r="2.2" fill="#10b981"/>
            <line x1="10.5" y1="56" x2="22" y2="56" stroke="${wire12Color}" stroke-width="2"/>

            <!-- BAĞLANTI 1 -> 2 -->
            <line x1="112" y1="56" x2="128" y2="56" stroke="${wire12Color}" stroke-width="2" ${(!st.rcdEnabled && !hasExits) ? 'stroke-dasharray="3 3"' : ''}/>
            <polygon points="122,52.5 127.5,56 122,59.5" fill="${wire12Color}"/>

            <!-- BAĞLANTI 2 -> 3 -->
            <line x1="218" y1="56" x2="232" y2="56" stroke="${wire23Color}" stroke-width="2" ${!hasExits ? 'stroke-dasharray="3 3"' : ''}/>
            ${hasExits ? `
                <polygon points="231,52.5 236.5,56 231,59.5" fill="var(--lgb-wire)"/>
            ` : `
                <line x1="232" y1="56" x2="240" y2="56" stroke="var(--lgb-wire-off)" stroke-width="1.8" stroke-dasharray="3 3"/>
            `}

            <!-- 1. BLOK: GRUP ŞALTERİ / ANA TMŞ -->
            <g class="lgb-svg-node" onclick="selectOrToggleLinyeSvgNode('feeder')">
                ${st.feederEnabled ? `
                    ${activeNode === 'feeder' ? `<rect x="19" y="4" width="96" height="116" rx="10" fill="none" stroke="var(--lgb-focus)" stroke-width="2.4"/>` : ''}
                    <rect x="22" y="7" width="90" height="110" rx="8" fill="var(--lgb-card-fill)" stroke="${fAccent}" stroke-width="1.5"/>
                    <path d="M 22 15 Q 22 7 30 7 L 104 7 Q 112 7 112 15 L 112 23 L 22 23 Z" fill="${fAccent}"/>
                    <text x="27" y="18" font-size="7.1" font-weight="800" font-family="sans-serif" fill="#ffffff" letter-spacing="0.3">${fIsTms ? 'ANA TMŞ' : 'ŞALTER'}</text>
                    ${statusBadgeSvg(90, fStatus.complete)}
                    <g onclick="event.stopPropagation(); toggleLinyeSvgNodeEnabled('feeder')" style="cursor:pointer;">
                        <circle cx="103" cy="15" r="5.5" fill="rgba(255,255,255,0.2)"/>
                        <text x="103" y="17.8" text-anchor="middle" font-size="8.8" font-weight="800" fill="#ffffff">×</text>
                    </g>
                    <!-- Gerçekçi TMŞ veya MCB çizimi -->
                    ${fIsTms
                        ? renderRealisticTmsSvg(45, 30, 44, 42, p, true)
                        : renderRealisticMcbSvg(42, 29, 50, 42, fSpec.poles || 3, p, true)
                    }
                    <text x="67" y="86" text-anchor="middle" font-size="9.5" font-weight="800" font-family="monospace" fill="var(--lgb-text)">${fRating}</text>
                    <text x="67" y="98" text-anchor="middle" font-size="7.5" font-weight="600" font-family="monospace" fill="var(--lgb-subtext)">${fSub}</text>
                    <text x="67" y="110" text-anchor="middle" font-size="7.8" font-weight="700" font-family="sans-serif" fill="var(--lgb-text)">${fTitle}</text>
                    ${activeNode === 'feeder' ? focusPointer(67) : ''}
                ` : `
                    <line x1="22" y1="56" x2="112" y2="56" stroke="var(--lgb-wire)" stroke-width="2" stroke-dasharray="4 3"/>
                    <rect x="24" y="22" width="86" height="76" rx="8" fill="var(--lgb-ghost-fill)" stroke="${activeNode === 'feeder' ? 'var(--lgb-focus)' : 'var(--lgb-card-stroke)'}" stroke-width="${activeNode === 'feeder' ? '2' : '1.4'}" stroke-dasharray="4 3" opacity="0.94"/>
                    <circle cx="67" cy="50" r="10" fill="var(--lgb-card-fill)" stroke="var(--lgb-card-stroke)" stroke-width="1.2"/>
                    <text x="67" y="54" text-anchor="middle" font-size="13" font-weight="800" fill="var(--lgb-subtext)">+</text>
                    <text x="67" y="76" text-anchor="middle" font-size="8.5" font-weight="700" font-family="sans-serif" fill="var(--lgb-subtext)">Şalter Ekle</text>
                    ${activeNode === 'feeder' ? focusPointer(67) : ''}
                `}
            </g>

            <!-- 2. BLOK: KAÇAK AKIM (KAKR / RCCB) -->
            <g class="lgb-svg-node" onclick="selectOrToggleLinyeSvgNode('rcd')">
                ${st.rcdEnabled ? `
                    ${activeNode === 'rcd' ? `<rect x="125" y="4" width="96" height="116" rx="10" fill="none" stroke="var(--lgb-focus)" stroke-width="2.4"/>` : ''}
                    <rect x="128" y="7" width="90" height="110" rx="8" fill="var(--lgb-card-fill)" stroke="var(--lgb-rcd-accent)" stroke-width="1.5"/>
                    <path d="M 128 15 Q 128 7 136 7 L 210 7 Q 218 7 218 15 L 218 23 L 128 23 Z" fill="var(--lgb-rcd-accent)"/>
                    <text x="133" y="18" font-size="7.1" font-weight="800" font-family="sans-serif" fill="#ffffff" letter-spacing="0.3">KAKR</text>
                    ${statusBadgeSvg(196, rStatus.complete)}
                    <g onclick="event.stopPropagation(); toggleLinyeSvgNodeEnabled('rcd')" style="cursor:pointer;">
                        <circle cx="209" cy="15" r="5.5" fill="rgba(255,255,255,0.22)"/>
                        <text x="209" y="17.8" text-anchor="middle" font-size="8.8" font-weight="800" fill="#ffffff">×</text>
                    </g>
                    <!-- Gerçekçi DIN-ray RCCB çizimi -->
                    ${renderRealisticRcdSvg(144, 29, 58, 42, rSpec.poles || 4, p, true)}
                    <text x="173" y="86" text-anchor="middle" font-size="9.5" font-weight="800" font-family="monospace" fill="var(--lgb-text)">${rRating}</text>
                    <text x="173" y="98" text-anchor="middle" font-size="8" font-weight="700" font-family="monospace" fill="var(--lgb-rcd-accent)">${rSub}</text>
                    <text x="173" y="110" text-anchor="middle" font-size="7.8" font-weight="700" font-family="sans-serif" fill="var(--lgb-text)">${rTitle}</text>
                    ${activeNode === 'rcd' ? focusPointer(173) : ''}
                ` : `
                    <line x1="128" y1="56" x2="218" y2="56" stroke="${wire23Color}" stroke-width="2" stroke-dasharray="4 3"/>
                    <rect x="130" y="22" width="86" height="76" rx="8" fill="var(--lgb-ghost-fill)" stroke="${activeNode === 'rcd' ? 'var(--lgb-focus)' : 'var(--lgb-card-stroke)'}" stroke-width="${activeNode === 'rcd' ? '2' : '1.4'}" stroke-dasharray="4 3" opacity="0.94"/>
                    <circle cx="173" cy="50" r="10" fill="var(--lgb-card-fill)" stroke="var(--lgb-card-stroke)" stroke-width="1.2"/>
                    <text x="173" y="54" text-anchor="middle" font-size="13" font-weight="800" fill="var(--lgb-subtext)">+</text>
                    <text x="173" y="76" text-anchor="middle" font-size="8.5" font-weight="700" font-family="sans-serif" fill="var(--lgb-subtext)">KAKR Ekle</text>
                    ${activeNode === 'rcd' ? focusPointer(173) : ''}
                `}
            </g>

            <!-- 3. BLOK: ÇIKIŞ SİGORTALARI -->
            <g class="lgb-svg-node" onclick="selectOrToggleLinyeSvgNode('exits')">
                ${hasExits ? `
                    ${prev.totalExits > 1 ? `<rect x="245" y="11" width="106" height="108" rx="8" fill="var(--lgb-card-fill)" stroke="var(--lgb-exit-accent)" stroke-width="1.1" opacity="0.45"/>` : ''}
                    ${activeNode === 'exits' ? `<rect x="236" y="4" width="112" height="116" rx="10" fill="none" stroke="var(--lgb-focus)" stroke-width="2.4"/>` : ''}
                    <rect x="239" y="7" width="106" height="110" rx="8" fill="var(--lgb-card-fill)" stroke="var(--lgb-exit-accent)" stroke-width="1.5"/>
                    <path d="M 239 15 Q 239 7 247 7 L 337 7 Q 345 7 345 15 L 345 23 L 239 23 Z" fill="var(--lgb-exit-accent)"/>
                    <text x="245" y="18" font-size="7.1" font-weight="800" font-family="sans-serif" fill="#ffffff" letter-spacing="0.2">ÇIKIŞLAR</text>
                    ${statusBadgeSvg(301, eStatus.complete)}
                    <rect x="310" y="9.5" width="31" height="11.5" rx="4" fill="#0f172a"/>
                    <text x="325.5" y="17.8" text-anchor="middle" font-size="8" font-weight="800" font-family="monospace" fill="#ffffff">×${prev.totalExits}</text>
                    <!-- Gerçekçi tarak baralı 4'lü MCB sigorta bankası -->
                    ${renderRealisticExitBankSvg(251, 33, 82, 38, p, true)}
                    <text x="292" y="88" text-anchor="middle" font-size="9.2" font-weight="800" font-family="monospace" fill="var(--lgb-text)">${exitLine1}</text>
                    <text x="292" y="103" text-anchor="middle" font-size="7.8" font-weight="600" font-family="sans-serif" fill="var(--lgb-subtext)">${exitLine2}</text>
                    ${activeNode === 'exits' ? focusPointer(292) : ''}
                ` : `
                    <rect x="240" y="22" width="104" height="76" rx="8" fill="var(--lgb-ghost-fill)" stroke="${activeNode === 'exits' ? 'var(--lgb-focus)' : 'var(--lgb-card-stroke)'}" stroke-width="${activeNode === 'exits' ? '2' : '1.4'}" stroke-dasharray="4 3" opacity="0.94"/>
                    <circle cx="292" cy="50" r="10" fill="var(--lgb-card-fill)" stroke="var(--lgb-card-stroke)" stroke-width="1.2"/>
                    <text x="292" y="54" text-anchor="middle" font-size="13" font-weight="800" fill="var(--lgb-subtext)">+</text>
                    <text x="292" y="76" text-anchor="middle" font-size="8.5" font-weight="700" font-family="sans-serif" fill="var(--lgb-subtext)">Çıkış Ekle</text>
                    ${activeNode === 'exits' ? focusPointer(292) : ''}
                `}
            </g>
        </svg>
    `;
}

function getDefaultLinyeGroupBuilderState(tKey = 'topic_3_3') {
    const norm = normalizeLinyeGroupConfig(LINYE_GROUP_BUILTIN_TEMPLATES[0].config);
    const st = Object.assign({ tKey, activeTemplateId: 'full_set', activeNode: 'feeder' }, norm);
    ensureGroupRcdTripValues(st, true);
    syncLinyeGroupDerivedValues(st);
    return st;
}

function openLinyeGroupBuilderModal(tKey = 'topic_3_3') {
    if (!AppState.linyeGroupBuilder || !AppState.linyeGroupBuilder.feeder) {
        AppState.linyeGroupBuilder = getDefaultLinyeGroupBuilderState(tKey);
    } else {
        AppState.linyeGroupBuilder.tKey = tKey;
        if (!AppState.linyeGroupBuilder.activeNode) {
            AppState.linyeGroupBuilder.activeNode = AppState.linyeGroupBuilder.feederEnabled ? 'feeder' : (AppState.linyeGroupBuilder.rcdEnabled ? 'rcd' : 'exits');
        }
        if (AppState.linyeGroupBuilder.rcdEnabled) {
            ensureGroupRcdTripValues(AppState.linyeGroupBuilder, true);
        }
        syncLinyeGroupDerivedValues(AppState.linyeGroupBuilder);
    }
    renderLinyeGroupBuilderModal(true);
}
window.openLinyeGroupBuilderModal = openLinyeGroupBuilderModal;

function updateLinyeGroupPreviewOnly() {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    const prev = computeLinyeGroupPreview(st);
    const svgWrap = document.getElementById('lgbLiveSvgWrap');
    if (svgWrap) {
        svgWrap.innerHTML = renderLinyeLiveInteractiveSvg(st);
    }
    const addBtn = document.getElementById('lgbSubmitBtn');
    const addMoreBtn = document.getElementById('lgbSubmitMoreBtn');
    if (addBtn) {
        addBtn.disabled = prev.total === 0;
        addBtn.textContent = prev.total > 0 ? `Ekle (${prev.total})` : 'Ekle';
    }
    if (addMoreBtn) {
        addMoreBtn.disabled = prev.total === 0;
    }
}

function renderLinyeStepBadge(num, done, isNext) {
    if (done) {
        return `<span class="w-4 h-4 rounded-full bg-emerald-600 text-white font-bold text-[9px] inline-flex items-center justify-center shrink-0">✓</span>`;
    }
    if (isNext) {
        return `<span class="w-4 h-4 rounded-full bg-amber-500 text-slate-950 font-extrabold text-[9px] inline-flex items-center justify-center shrink-0">${num}</span>`;
    }
    return `<span class="w-4 h-4 rounded-full bg-slate-200 text-slate-600 font-bold text-[9px] inline-flex items-center justify-center shrink-0">${num}</span>`;
}

function renderLinyeManualSpecEditor(spec, targetType, exitIdx = -1, accentCls = 'bg-slate-900 text-white border-slate-900') {
    const isRcd = (targetType === 'rcd');
    const isTms = isLinyeCurveTms(spec.curve);
    const curveList = isRcd ? LINYE_RCD_CURVE_CHIPS : LINYE_CURVE_CHIPS;
    const poleList = isRcd ? ['2', '4'] : LINYE_POLE_CHIPS;
    const ampList = isRcd ? LINYE_AMP_CHIPS_RCD : (isTms ? LINYE_AMP_CHIPS_TMS : LINYE_AMP_CHIPS_MCB);
    const cableList = CableAmpacityTableManager.getSections();
    const activeAmpGrp = CableAmpacityTableManager.getConfig().activeGroup;
    const argPrefix = `'${targetType}', ${exitIdx}`;
    const idPrefix = `lgb_${targetType}_${exitIdx}`;

    const hasCurve = Boolean(String(spec.curve || '').trim());
    const hasPoles = Boolean(String(spec.poles || '').trim());
    const hasIn = Boolean(String(spec.inAmp || '').trim());
    const hasPhase = Boolean(String(spec.phase || '').trim());
    const hasIcu = Boolean(String(spec.icu || '').trim());
    const hasIb = Boolean(String(spec.ib || '').trim());
    const hasIz = Boolean(String(spec.iz || '').trim());
    const hasVals = hasIcu && hasIb && hasIz;

    const nextStepKey = !hasCurve ? 'curve'
        : !hasPoles ? 'poles'
        : !hasIn ? 'inAmp'
        : !hasPhase ? 'phase'
        : !hasVals ? 'vals'
        : null;

    const inputHighlight = (filled) => (!filled && nextStepKey === 'vals')
        ? 'border-amber-400 bg-amber-50/40'
        : 'border-slate-300 bg-white';

    return `
        <div class="space-y-1.5">
            <!-- 1. Tip / Eğri -->
            <div class="lgb-step-row ${nextStepKey === 'curve' ? 'is-next' : ''} space-y-1">
                <div class="flex items-center justify-between gap-2">
                    <span class="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-600">
                        ${renderLinyeStepBadge(1, hasCurve, nextStepKey === 'curve')}
                        <span>Tip / Eğri</span>
                    </span>
                    ${hasCurve ? `<span class="font-mono text-[10px] font-bold text-emerald-700">${escapeHtml(spec.curve)}</span>` : `<span class="text-[10px] font-semibold text-amber-700">Seç</span>`}
                </div>
                <div class="flex items-center gap-1 flex-wrap">
                    ${curveList.map(c => {
                        const active = String(spec.curve || '').trim().toLowerCase() === c.toLowerCase();
                        return `
                            <button type="button" onclick="toggleLinyeSpecChip(${argPrefix}, 'curve', '${c}')"
                                class="h-7 px-2.5 rounded-md font-mono text-[11px] font-bold border active:scale-95 transition ${
                                    active ? accentCls : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                                }">
                                ${c}
                            </button>
                        `;
                    }).join('')}
                </div>
            </div>

            <!-- 2. Kutup (P) -->
            <div class="lgb-step-row ${nextStepKey === 'poles' ? 'is-next' : ''} space-y-1">
                <div class="flex items-center justify-between gap-2">
                    <span class="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-600">
                        ${renderLinyeStepBadge(2, hasPoles, nextStepKey === 'poles')}
                        <span>Kutup</span>
                    </span>
                    ${hasPoles ? `<span class="font-mono text-[10px] font-bold text-emerald-700">${escapeHtml(spec.poles)}P</span>` : (nextStepKey === 'poles' ? `<span class="text-[10px] font-semibold text-amber-700">Seç</span>` : '')}
                </div>
                <div class="flex items-center gap-1 flex-wrap">
                    ${poleList.map(p => {
                        const active = String(spec.poles || '').trim() === p;
                        return `
                            <button type="button" onclick="toggleLinyeSpecChip(${argPrefix}, 'poles', '${p}')"
                                class="h-7 min-w-[40px] px-2.5 rounded-md font-mono text-[11px] font-bold border active:scale-95 transition ${
                                    active ? accentCls : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                                }">
                                ${p}P
                            </button>
                        `;
                    }).join('')}
                </div>
            </div>

            <!-- 3. Nominal Akım In (A) -->
            <div class="lgb-step-row ${nextStepKey === 'inAmp' ? 'is-next' : ''} space-y-1">
                <div class="flex items-center justify-between gap-2">
                    <span class="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-600">
                        ${renderLinyeStepBadge(3, hasIn, nextStepKey === 'inAmp')}
                        <span>In (A)</span>
                    </span>
                    <input type="text" inputmode="decimal" value="${escapeHtml(spec.inAmp || '')}" placeholder="Diğer A"
                        oninput="setLinyeSpecInput(${argPrefix}, 'inAmp', this.value)"
                        class="w-20 h-6 border border-slate-300 rounded-md px-1.5 font-mono font-bold text-[11px] bg-white text-slate-900 focus:border-slate-500 focus:outline-none">
                </div>
                <div class="flex items-center gap-1 flex-wrap">
                    ${ampList.map(a => {
                        const active = String(spec.inAmp || '').trim() === a;
                        return `
                            <button type="button" onclick="toggleLinyeSpecChip(${argPrefix}, 'inAmp', '${a}')"
                                class="h-7 min-w-[34px] px-1.5 rounded-md font-mono text-[11px] font-bold border active:scale-95 transition ${
                                    active ? accentCls : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                                }">
                                ${a}
                            </button>
                        `;
                    }).join('')}
                </div>
            </div>

            <!-- 4. Faz Kesiti (mm²) -->
            <div class="lgb-step-row ${nextStepKey === 'phase' ? 'is-next' : ''} space-y-1">
                <div class="flex items-center justify-between gap-2">
                    <span class="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-600">
                        ${renderLinyeStepBadge(4, hasPhase, nextStepKey === 'phase')}
                        <span>Kesit (mm²)</span>
                    </span>
                    <span class="text-[10px] font-mono font-semibold text-slate-400">${hasPhase ? `${escapeHtml(spec.phase)}mm² · ` : ''}${activeAmpGrp}. Grup</span>
                </div>
                <div class="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
                    ${cableList.map(sec => {
                        const active = String(spec.phase || '').trim() === sec;
                        return `
                            <button type="button" onclick="toggleLinyeSpecChip(${argPrefix}, 'phase', '${sec}')"
                                class="h-6 px-2 rounded-md font-mono text-[10px] font-bold border shrink-0 active:scale-95 transition ${
                                    active ? accentCls : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                                }">
                                ${sec}
                            </button>
                        `;
                    }).join('')}
                </div>
            </div>

            <!-- 5. Icu / Ib / Iz -->
            <div class="lgb-step-row ${nextStepKey === 'vals' ? 'is-next' : ''} space-y-1">
                <div class="flex items-center justify-between gap-2">
                    <span class="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-600">
                        ${renderLinyeStepBadge(5, hasVals, nextStepKey === 'vals')}
                        <span>Icu / Ib / Iz</span>
                    </span>
                    ${!hasVals && nextStepKey === 'vals' ? `<span class="text-[10px] font-semibold text-amber-700">Eksik değer</span>` : ''}
                </div>
                <div class="grid grid-cols-3 gap-1.5">
                    <div>
                        <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">Icu (kA)</label>
                        <input id="${idPrefix}_icu" type="text" inputmode="decimal" value="${escapeHtml(spec.icu || '')}" placeholder="${isTms ? '36' : '6'}"
                            oninput="setLinyeSpecInput(${argPrefix}, 'icu', this.value)"
                            class="w-full h-7 border ${inputHighlight(hasIcu)} rounded-md px-2 font-mono font-bold text-xs text-slate-900 focus:border-slate-500 focus:outline-none">
                    </div>
                    <div>
                        <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">Ib (A)</label>
                        <input id="${idPrefix}_ib" type="text" inputmode="decimal" value="${escapeHtml(spec.ib || '')}" placeholder="-"
                            oninput="setLinyeSpecInput(${argPrefix}, 'ib', this.value)"
                            class="w-full h-7 border ${inputHighlight(hasIb)} rounded-md px-2 font-mono font-bold text-xs text-slate-900 focus:border-slate-500 focus:outline-none">
                    </div>
                    <div>
                        <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">Iz (A)</label>
                        <input id="${idPrefix}_iz" type="text" inputmode="decimal" value="${escapeHtml(spec.iz || '')}" placeholder="-"
                            oninput="setLinyeSpecInput(${argPrefix}, 'iz', this.value)"
                            class="w-full h-7 border ${inputHighlight(hasIz)} rounded-md px-2 font-mono font-bold text-xs text-slate-900 focus:border-slate-500 focus:outline-none">
                    </div>
                </div>
            </div>
        </div>
    `;
}

function renderLinyeNodeFlowFooter(st, activeNode) {
    const order = [];
    if (st.feederEnabled) order.push({ id: 'feeder', label: isLinyeCurveTms(st.feeder?.curve) ? 'Ana TMŞ' : 'Şalter' });
    if (st.rcdEnabled) order.push({ id: 'rcd', label: 'KAKR' });
    if ((st.exits || []).some(ex => (parseInt(ex.count, 10) || 0) > 0)) order.push({ id: 'exits', label: 'Çıkışlar' });

    const curStatus = getLinyeNodeStatus(st, activeNode);
    const curIdx = order.findIndex(o => o.id === activeNode);
    const nextItem = (curIdx >= 0 && curIdx + 1 < order.length) ? order[curIdx + 1] : null;
    const firstIncompleteOther = order.find(o => o.id !== activeNode && !getLinyeNodeStatus(st, o.id).complete) || null;

    const missingText = curStatus.missing.length
        ? `<span class="text-[10px] font-semibold text-amber-700 truncate">Eksik: ${escapeHtml(curStatus.missing.map(m => m.label).join(', '))}</span>`
        : `<span class="text-[10px] font-bold text-emerald-700 inline-flex items-center gap-1"><i class="fa-solid fa-check text-[9px]"></i>Tamam</span>`;

    let actionBtn = '';
    if (nextItem) {
        actionBtn = `
            <button type="button" onclick="selectOrToggleLinyeSvgNode('${nextItem.id}')"
                class="h-7 px-2.5 rounded-md font-bold text-[11px] inline-flex items-center gap-1 shrink-0 active:scale-95 transition ${
                    curStatus.complete
                        ? 'bg-slate-900 hover:bg-slate-800 text-white'
                        : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300'
                }">
                <span>Sonraki: ${escapeHtml(nextItem.label)}</span>
                <i class="fa-solid fa-arrow-right text-[10px]"></i>
            </button>
        `;
    } else if (firstIncompleteOther) {
        const incMissing = getLinyeNodeStatus(st, firstIncompleteOther.id).missing;
        actionBtn = `
            <button type="button" onclick="selectOrToggleLinyeSvgNode('${firstIncompleteOther.id}')"
                class="h-7 px-2.5 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[10px] inline-flex items-center gap-1 shrink-0 active:scale-95 transition">
                <span>Eksik: ${escapeHtml(firstIncompleteOther.label)} (${escapeHtml(incMissing[0]?.label || '')})</span>
                <i class="fa-solid fa-arrow-right text-[9px]"></i>
            </button>
        `;
    }

    if (!actionBtn && curStatus.complete) return '';

    return `
        <div class="pt-1.5 border-t border-slate-200/80 flex items-center justify-between gap-2">
            <div class="min-w-0 flex-1">${missingText}</div>
            ${actionBtn}
        </div>
    `;
}

function renderLinyeGroupNodeInspector(st) {
    const activeNode = st.activeNode || 'feeder';

    if (activeNode === 'feeder') {
        const fSpec = st.feeder || createBlankLinyeSpec();
        const isTms = isLinyeCurveTms(fSpec.curve);
        return `
            <div class="p-2.5 rounded-xl border border-slate-300 border-l-4 ${isTms ? 'border-l-amber-600' : 'border-l-slate-900'} bg-white space-y-2">
                <div class="flex items-center justify-between gap-2">
                    <span class="font-bold text-xs text-slate-900 truncate">${isTms ? 'Ana / Grup TMŞ' : 'Grup Şalteri / Sigorta'}</span>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <input type="text" value="${escapeHtml(st.feederName || '')}" placeholder="besleme"
                            oninput="setLinyeGroupBuilderField('feederName', this.value, false)"
                            class="w-24 h-7 border border-slate-300 rounded-md px-2 text-[11px] font-medium bg-white text-slate-800 focus:border-slate-500 focus:outline-none">
                        <button type="button" onclick="toggleLinyeSvgNodeEnabled('feeder')"
                            class="h-7 px-2 rounded-md border text-[10px] font-semibold transition ${
                                st.feederEnabled
                                    ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                                    : 'bg-slate-900 text-white border-slate-900'
                            }">
                            ${st.feederEnabled ? 'Kaldır' : 'Ekle'}
                        </button>
                    </div>
                </div>
                ${st.feederEnabled
                    ? `${renderLinyeManualSpecEditor(fSpec, 'feeder', -1, isTms ? 'bg-amber-700 text-white border-amber-700' : 'bg-slate-900 text-white border-slate-900')}${renderLinyeNodeFlowFooter(st, 'feeder')}`
                    : ''}
            </div>
        `;
    }

    if (activeNode === 'rcd') {
        ensureGroupRcdTripValues(st, false);
        const rSpec = st.rcd || Object.assign(createBlankLinyeSpec({ curve: 'Rccb' }), { nominalMa: '30' });
        const nom = String(rSpec.nominalMa || '30');
        const hasRcdTrip = Boolean(String(st.rcdTripI || '').trim() && String(st.rcdTripT || '').trim());
        const rSpecMissing = getLinyeSpecMissingSteps(rSpec);
        const isRcdTripNext = (rSpecMissing.length === 0 && !hasRcdTrip);
        return `
            <div class="p-2.5 rounded-xl border border-slate-300 border-l-4 border-l-emerald-600 bg-white space-y-2">
                <div class="flex items-center justify-between gap-2">
                    <span class="font-bold text-xs text-slate-900">Kaçak Akım (KAKR)</span>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <input type="text" value="${escapeHtml(st.rcdName || '')}" placeholder="kakr"
                            oninput="setLinyeGroupBuilderField('rcdName', this.value, false)"
                            class="w-20 h-7 border border-slate-300 rounded-md px-2 text-[11px] font-medium bg-white text-slate-800 focus:border-slate-500 focus:outline-none">
                        <button type="button" onclick="toggleLinyeSvgNodeEnabled('rcd')"
                            class="h-7 px-2 rounded-md border text-[10px] font-semibold transition ${
                                st.rcdEnabled
                                    ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                                    : 'bg-emerald-600 text-white border-emerald-600'
                            }">
                            ${st.rcdEnabled ? 'Kaldır' : 'Ekle'}
                        </button>
                    </div>
                </div>
                ${st.rcdEnabled ? `
                    ${renderLinyeManualSpecEditor(rSpec, 'rcd', -1, 'bg-emerald-700 text-white border-emerald-700')}
                    <div class="lgb-step-row ${isRcdTripNext ? 'is-next' : ''} space-y-1.5">
                        <div class="flex items-center justify-between gap-2">
                            <span class="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-600">
                                ${renderLinyeStepBadge(6, hasRcdTrip, isRcdTripNext)}
                                <span>Kaçak Akım Testi</span>
                            </span>
                            <div class="flex items-center gap-1">
                                <button type="button" onclick="setLinyeRcdNominalMa('30')"
                                    class="h-6 px-2 rounded-md font-mono text-[10px] font-bold border transition ${nom === '30' ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-slate-50 text-slate-700 border-slate-300'}">
                                    30mA
                                </button>
                                <button type="button" onclick="setLinyeRcdNominalMa('300')"
                                    class="h-6 px-2 rounded-md font-mono text-[10px] font-bold border transition ${nom === '300' ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-slate-50 text-slate-700 border-slate-300'}">
                                    300mA
                                </button>
                            </div>
                        </div>
                        <div class="flex items-end gap-1.5">
                            <div class="flex-1 min-w-0">
                                <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">IΔ (mA)</label>
                                <input type="text" inputmode="decimal" value="${escapeHtml(st.rcdTripI || '')}"
                                    oninput="setLinyeGroupBuilderField('rcdTripI', this.value, false)"
                                    class="w-full h-7 border border-slate-300 rounded-md px-2 font-mono font-bold text-xs bg-white text-slate-900 focus:border-emerald-600 focus:outline-none">
                            </div>
                            <div class="flex-1 min-w-0">
                                <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">TΔ (ms)</label>
                                <input type="text" inputmode="decimal" value="${escapeHtml(st.rcdTripT || '')}"
                                    oninput="setLinyeGroupBuilderField('rcdTripT', this.value, false)"
                                    class="w-full h-7 border border-slate-300 rounded-md px-2 font-mono font-bold text-xs bg-white text-slate-900 focus:border-emerald-600 focus:outline-none">
                            </div>
                            <button type="button" onclick="randomizeLinyeGroupRcdValues()"
                                class="h-7 px-2.5 rounded-md bg-emerald-50 hover:bg-emerald-100 active:scale-95 text-emerald-800 border border-emerald-300 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition">
                                <i class="fa-solid fa-shuffle text-[10px]"></i>
                                <span>Rastgele</span>
                            </button>
                        </div>
                    </div>
                    ${renderLinyeNodeFlowFooter(st, 'rcd')}
                ` : ''}
            </div>
        `;
    }

    // activeNode === 'exits'
    return `
        <div class="p-2.5 rounded-xl border border-slate-300 border-l-4 border-l-sky-600 bg-white space-y-2">
            <div class="flex items-center justify-between gap-2">
                <span class="font-bold text-xs text-slate-900">Çıkış Sigortaları</span>
                <button type="button" onclick="addLinyeGroupExitLine()"
                    class="h-7 px-2.5 rounded-md bg-slate-100 hover:bg-slate-200/80 text-slate-800 border border-slate-300 text-[10px] font-semibold transition">
                    + Farklı Çıkış
                </button>
            </div>
            ${(!st.exits || st.exits.length === 0) ? `
                <div class="text-[11px] text-slate-500 py-1">Çıkış yok.</div>
            ` : `
                <div class="space-y-2.5">
                    ${st.exits.map((ex, eIdx) => `
                        <div class="p-2 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">
                            <div class="flex items-center justify-between gap-1.5 flex-wrap">
                                <input type="text" value="${escapeHtml(ex.suffix || '')}" placeholder="sigorta"
                                    oninput="updateLinyeGroupExit(${eIdx}, 'suffix', this.value, false)"
                                    class="w-24 h-7 border border-slate-300 rounded-md px-2 text-[11px] font-semibold bg-white text-slate-800 focus:outline-none">
                                <div class="flex items-center gap-1">
                                    <button type="button" onclick="stepLinyeGroupExitCount(${eIdx}, -1)"
                                        class="h-7 w-7 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-bold text-xs active:scale-95">−</button>
                                    <input type="number" min="1" max="100" value="${ex.count}"
                                        oninput="updateLinyeGroupExit(${eIdx}, 'count', Math.max(0, Math.min(100, parseInt(this.value || '0', 10) || 0)), false)"
                                        class="w-12 h-7 border border-slate-300 rounded-md text-center font-mono font-bold text-xs bg-white text-slate-900">
                                    <button type="button" onclick="stepLinyeGroupExitCount(${eIdx}, 1)"
                                        class="h-7 w-7 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-bold text-xs active:scale-95">+</button>
                                    <button type="button" onclick="stepLinyeGroupExitCount(${eIdx}, 5)"
                                        class="h-7 px-1.5 rounded-md bg-white hover:bg-slate-100 border border-slate-300 font-mono text-[10px] font-semibold text-slate-700 active:scale-95">+5</button>
                                    <button type="button" onclick="stepLinyeGroupExitCount(${eIdx}, 10)"
                                        class="h-7 px-1.5 rounded-md bg-white hover:bg-slate-100 border border-slate-300 font-mono text-[10px] font-semibold text-slate-700 active:scale-95">+10</button>
                                    <button type="button" onclick="removeLinyeGroupExitLine(${eIdx})" title="Kaldır"
                                        class="h-7 w-7 rounded-md bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 text-xs font-bold shrink-0">
                                        ×
                                    </button>
                                </div>
                            </div>
                            ${renderLinyeManualSpecEditor(ex, 'exit', eIdx, 'bg-sky-700 text-white border-sky-700')}
                        </div>
                    `).join('')}
                </div>
                ${renderLinyeNodeFlowFooter(st, 'exits')}
            `}
        </div>
    `;
}

function renderLinyeGroupBuilderModal(useOpenModal = false) {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    if (st.rcdEnabled) ensureGroupRcdTripValues(st, false);
    syncLinyeGroupDerivedValues(st);
    const savedSets = getSavedLinyeGroupSets();
    const prev = computeLinyeGroupPreview(st);
    const curLoadSched = String(AppState.currentFormData?.loadScheduleStatus || '').trim();

    const bodyHtml = `
        <div class="space-y-2.5 text-xs">
            <!-- GÖRSEL SVG ŞEMA KARTLARI -->
            <div class="space-y-1.5">
                <div class="flex items-stretch gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                    ${LINYE_GROUP_BUILTIN_TEMPLATES.map(tpl => {
                        const isActive = st.activeTemplateId === tpl.id;
                        return `
                            <button type="button" onclick="applyLinyeGroupBuiltinTemplate('${tpl.id}')"
                                class="lgb-topo-card ${isActive ? 'is-active bg-sky-50/40' : 'bg-white hover:bg-slate-50'} w-[104px] p-1.5 rounded-xl border border-slate-300 shrink-0 text-left flex flex-col gap-1 active:scale-95 transition">
                                ${renderLinyeTopologyMiniSvg(tpl.config)}
                                <div class="text-[10px] font-bold text-slate-900 leading-tight text-center truncate w-full">${escapeHtml(tpl.shortLabel || tpl.label)}</div>
                            </button>
                        `;
                    }).join('')}
                </div>
                ${savedSets.length ? `
                    <div class="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                        ${savedSets.map((cs, idx) => `
                            <div class="inline-flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden shrink-0">
                                <button type="button" onclick="applySavedLinyeGroupSet(${idx})"
                                    class="h-7 px-2 text-[10px] font-semibold text-slate-800 hover:bg-slate-100 inline-flex items-center gap-1.5 transition">
                                    <span class="w-10 block">${renderLinyeTopologyMiniSvg(cs.config || {})}</span>
                                    <span>${escapeHtml(cs.name)}</span>
                                </button>
                                <button type="button" onclick="deleteSavedLinyeGroupSet(${idx})" title="Seti sil"
                                    class="h-7 px-1.5 text-[10px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 border-l border-slate-200 transition">
                                    ×
                                </button>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
            </div>

            <!-- GRUP ADI, ÖN EK & YÜKLEME CETVELİ -->
            <div class="p-2 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5">
                <div class="flex items-center gap-1.5">
                    <input type="text" value="${escapeHtml(st.prefix || '')}" placeholder="Grup adı (Ayd, Priz, Ana...)"
                        oninput="setLinyeGroupBuilderField('prefix', this.value, false)"
                        class="flex-1 h-7 border border-slate-300 rounded-md px-2 text-xs font-semibold bg-white text-slate-900 focus:border-slate-500 focus:outline-none">
                    <label class="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 cursor-pointer select-none shrink-0 px-1">
                        <input type="checkbox" ${st.autoNum ? 'checked' : ''} onchange="setLinyeGroupBuilderField('autoNum', this.checked, true)"
                            class="w-3.5 h-3.5 accent-slate-900 rounded">
                        <span>1, 2, 3</span>
                    </label>
                </div>
                <div class="flex items-center gap-1 overflow-x-auto no-scrollbar">
                    ${LINYE_GROUP_PREFIX_CHIPS.map(chip => {
                        const active = String(st.prefix || '').trim().toLowerCase() === chip.toLowerCase();
                        return `
                            <button type="button" onclick="selectLinyeGroupPrefix('${chip}')"
                                class="h-6 px-2 rounded-md text-[10px] font-semibold border shrink-0 transition ${
                                    active
                                        ? 'bg-slate-900 text-white border-slate-900'
                                        : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                                }">
                                ${chip}
                            </button>
                        `;
                    }).join('')}
                </div>
                <div class="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/80">
                    <span class="text-[10px] font-bold text-slate-700">Yükleme Cetveli</span>
                    <div class="inline-flex rounded-md border border-slate-300 overflow-hidden divide-x divide-slate-200 bg-white shrink-0">
                        <button type="button" onclick="setElectricalLoadScheduleStatus('Uygun')"
                            class="h-6 px-2 text-[10px] font-bold transition ${curLoadSched === 'Uygun' ? 'bg-emerald-600 text-white' : 'bg-white hover:bg-slate-50 text-slate-700'}">✓ Uygun</button>
                        <button type="button" onclick="setElectricalLoadScheduleStatus('Uygun Değil')"
                            class="h-6 px-2 text-[10px] font-bold transition ${curLoadSched === 'Uygun Değil' ? 'bg-rose-600 text-white' : 'bg-white hover:bg-slate-50 text-slate-700'}">✕ Uygun Değil</button>
                    </div>
                </div>
            </div>

            <!-- CANLI GERÇEKÇİ SVG ŞEMA + DOĞRUDAN BAĞLI DÜZENLEYİCİ -->
            <div class="space-y-1.5">
                <div id="lgbLiveSvgWrap">
                    ${renderLinyeLiveInteractiveSvg(st)}
                </div>
                ${renderLinyeGroupNodeInspector(st)}
            </div>
        </div>
    `;

    const footerHtml = `
        <div class="w-full flex items-center justify-between gap-2 flex-wrap">
            <button type="button" onclick="saveCurrentLinyeGroupSet()"
                class="h-8 px-2.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-semibold text-[11px] inline-flex items-center gap-1 transition">
                <i class="fa-regular fa-bookmark text-[10px]"></i>
                <span>Set Kaydet</span>
            </button>
            <div class="flex items-center gap-1.5">
                <button id="lgbSubmitMoreBtn" type="button" onclick="applyLinyeGroupBuilder(true)" ${prev.total === 0 ? 'disabled' : ''}
                    class="h-8 px-2.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-900 font-semibold text-[11px] disabled:opacity-40 transition">
                    Ekle + Yeni
                </button>
                <button id="lgbSubmitBtn" type="button" onclick="applyLinyeGroupBuilder(false)" ${prev.total === 0 ? 'disabled' : ''}
                    class="h-8 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold text-xs disabled:opacity-40 transition">
                    ${prev.total > 0 ? `Ekle (${prev.total})` : 'Ekle'}
                </button>
            </div>
        </div>
    `;

    if (useOpenModal) {
        openModal('Pano Grup Kurucu', bodyHtml, footerHtml);
    } else {
        const bodyEl = document.getElementById('modalBody');
        const footerEl = document.getElementById('modalFooter');
        const prevScroll = bodyEl ? bodyEl.scrollTop : 0;
        if (bodyEl) {
            bodyEl.innerHTML = bodyHtml;
            bodyEl.scrollTop = prevScroll;
        }
        if (footerEl) footerEl.innerHTML = footerHtml;
    }
}

function getLinyeSpecTarget(st, targetType, exitIdx) {
    if (!st) return null;
    if (targetType === 'feeder') {
        if (!st.feeder) st.feeder = createBlankLinyeSpec();
        return st.feeder;
    }
    if (targetType === 'rcd') {
        if (!st.rcd) st.rcd = Object.assign(createBlankLinyeSpec({ curve: 'Rccb' }), { nominalMa: '30' });
        return st.rcd;
    }
    if (targetType === 'exit' && Array.isArray(st.exits) && st.exits[exitIdx]) {
        return st.exits[exitIdx];
    }
    return null;
}

function toggleLinyeSpecChip(targetType, exitIdx, field, value) {
    const st = AppState.linyeGroupBuilder;
    const spec = getLinyeSpecTarget(st, targetType, exitIdx);
    if (!spec) return;
    const isSame = String(spec[field] || '').trim().toLowerCase() === String(value).trim().toLowerCase();
    const nextVal = isSame ? '' : value;
    spec[field] = nextVal;

    // Faz kesiti seçildiğinde ayarlı kablo akım taşıma tablosundan N/PEN, PE ve Iz otomatik eşlenir
    if (field === 'phase') {
        spec._manualIz = false;
        if (nextVal) {
            const ampEntry = CableAmpacityTableManager.lookup(nextVal);
            spec.npen = nextVal;
            spec.pe = (ampEntry && ampEntry.pe) ? ampEntry.pe : nextVal;
        } else {
            spec.npen = '';
            spec.pe = '';
        }
    }
    if (field === 'curve') {
        if (!spec._manualIcu || ['', '6', '36'].includes(String(spec.icu || '').trim())) {
            spec._manualIcu = false;
        }
        if (targetType === 'feeder') {
            if (isLinyeCurveTms(nextVal) && st.feederName === 'besleme') st.feederName = 'şalter';
            else if (!isLinyeCurveTms(nextVal) && st.feederName === 'şalter' && st.prefix !== 'Ana') st.feederName = 'besleme';
        }
    }
    if (field === 'inAmp') {
        spec._manualIb = false;
    }
    syncLinyeGroupDerivedValues(st);
    renderLinyeGroupBuilderModal(false);
}
window.toggleLinyeSpecChip = toggleLinyeSpecChip;

function setLinyeSpecInput(targetType, exitIdx, field, value) {
    const st = AppState.linyeGroupBuilder;
    const spec = getLinyeSpecTarget(st, targetType, exitIdx);
    if (!spec) return;
    spec[field] = value;

    if (field === 'icu') {
        spec._manualIcu = true;
        if (targetType === 'feeder') syncLinyeGroupDerivedValues(st);
    } else if (field === 'ib') {
        spec._manualIb = true;
        if (targetType === 'feeder') syncLinyeGroupDerivedValues(st);
    } else if (field === 'iz') {
        spec._manualIz = true;
    } else if (field === 'inAmp') {
        spec._manualIb = false;
        syncLinyeGroupDerivedValues(st);
        if (typeof document !== 'undefined') {
            const ibEl = document.getElementById(`lgb_${targetType}_${exitIdx}_ib`);
            if (ibEl) ibEl.value = spec.ib || '';
        }
    }
    updateLinyeGroupPreviewOnly();
}
window.setLinyeSpecInput = setLinyeSpecInput;

function setLinyeRcdNominalMa(nomMa) {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    if (!st.rcd) st.rcd = Object.assign(createBlankLinyeSpec({ curve: 'Rccb' }), { nominalMa: '30' });
    st.rcd.nominalMa = String(nomMa || '30');
    ensureGroupRcdTripValues(st, true);
    renderLinyeGroupBuilderModal(false);
}
window.setLinyeRcdNominalMa = setLinyeRcdNominalMa;

function randomizeLinyeGroupRcdValues() {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    ensureGroupRcdTripValues(st, true);
    renderLinyeGroupBuilderModal(false);
}
window.randomizeLinyeGroupRcdValues = randomizeLinyeGroupRcdValues;

function selectOrToggleLinyeSvgNode(node) {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    st.activeTemplateId = null;
    if (node === 'feeder' && !st.feederEnabled) {
        st.feederEnabled = true;
    } else if (node === 'rcd' && !st.rcdEnabled) {
        st.rcdEnabled = true;
        ensureGroupRcdTripValues(st, true);
    } else if (node === 'exits' && (!st.exits || st.exits.length === 0)) {
        st.exits = [createBlankLinyeExit({ suffix: 'sigorta', count: 6 })];
    }
    st.activeNode = node;
    syncLinyeGroupDerivedValues(st);
    renderLinyeGroupBuilderModal(false);
    if (typeof document !== 'undefined') {
        const svgEl = document.getElementById('lgbLiveSvgWrap');
        if (svgEl && typeof svgEl.scrollIntoView === 'function') {
            svgEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }
}
window.selectOrToggleLinyeSvgNode = selectOrToggleLinyeSvgNode;

function toggleLinyeSvgNodeEnabled(node) {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    st.activeTemplateId = null;
    if (node === 'feeder') {
        st.feederEnabled = !st.feederEnabled;
        if (!st.feederEnabled && st.activeNode === 'feeder') {
            st.activeNode = st.rcdEnabled ? 'rcd' : 'exits';
        }
    } else if (node === 'rcd') {
        st.rcdEnabled = !st.rcdEnabled;
        if (st.rcdEnabled) {
            ensureGroupRcdTripValues(st, true);
        } else if (st.activeNode === 'rcd') {
            st.activeNode = (st.exits && st.exits.length) ? 'exits' : 'feeder';
        }
    }
    syncLinyeGroupDerivedValues(st);
    renderLinyeGroupBuilderModal(false);
}
window.toggleLinyeSvgNodeEnabled = toggleLinyeSvgNodeEnabled;

function applyLinyeGroupBuiltinTemplate(tplId) {
    const tpl = LINYE_GROUP_BUILTIN_TEMPLATES.find(t => t.id === tplId);
    if (!tpl || !AppState.linyeGroupBuilder) return;
    const tKey = AppState.linyeGroupBuilder.tKey || 'topic_3_3';
    const norm = normalizeLinyeGroupConfig(tpl.config);
    const nextNode = norm.feederEnabled ? 'feeder' : (norm.rcdEnabled ? 'rcd' : 'exits');
    const nextSt = Object.assign({ tKey, activeTemplateId: tplId, activeNode: nextNode }, norm);
    if (nextSt.rcdEnabled) ensureGroupRcdTripValues(nextSt, true);
    syncLinyeGroupDerivedValues(nextSt);
    AppState.linyeGroupBuilder = nextSt;
    renderLinyeGroupBuilderModal(false);
}
window.applyLinyeGroupBuiltinTemplate = applyLinyeGroupBuiltinTemplate;

function selectLinyeGroupPrefix(chip) {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    st.prefix = chip;
    if (chip === 'Ana') {
        st.feederName = 'şalter';
    } else if (st.feederName === 'şalter' && !isLinyeCurveTms(st.feeder?.curve)) {
        st.feederName = 'besleme';
    }
    renderLinyeGroupBuilderModal(false);
}
window.selectLinyeGroupPrefix = selectLinyeGroupPrefix;

function setLinyeGroupBuilderField(field, value, rerender = false) {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    st[field] = value;
    if (field === 'feederEnabled' || field === 'rcdEnabled') {
        st.activeTemplateId = null;
        syncLinyeGroupDerivedValues(st);
    }
    if (rerender) renderLinyeGroupBuilderModal(false);
    else updateLinyeGroupPreviewOnly();
}
window.setLinyeGroupBuilderField = setLinyeGroupBuilderField;

function addLinyeGroupExitLine() {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    if (!Array.isArray(st.exits)) st.exits = [];
    st.exits.push(createBlankLinyeExit({ suffix: 'sigorta', count: 4 }));
    st.activeNode = 'exits';
    syncLinyeGroupDerivedValues(st);
    renderLinyeGroupBuilderModal(false);
}
window.addLinyeGroupExitLine = addLinyeGroupExitLine;

function removeLinyeGroupExitLine(eIdx) {
    const st = AppState.linyeGroupBuilder;
    if (!st || !Array.isArray(st.exits)) return;
    st.exits.splice(eIdx, 1);
    renderLinyeGroupBuilderModal(false);
}
window.removeLinyeGroupExitLine = removeLinyeGroupExitLine;

function updateLinyeGroupExit(eIdx, field, value, rerender = false) {
    const st = AppState.linyeGroupBuilder;
    if (!st || !st.exits || !st.exits[eIdx]) return;
    st.exits[eIdx][field] = value;
    if (rerender) renderLinyeGroupBuilderModal(false);
    else updateLinyeGroupPreviewOnly();
}
window.updateLinyeGroupExit = updateLinyeGroupExit;

function stepLinyeGroupExitCount(eIdx, delta) {
    const st = AppState.linyeGroupBuilder;
    if (!st || !st.exits || !st.exits[eIdx]) return;
    const cur = parseInt(st.exits[eIdx].count, 10) || 0;
    st.exits[eIdx].count = Math.max(1, Math.min(100, cur + delta));
    renderLinyeGroupBuilderModal(false);
}
window.stepLinyeGroupExitCount = stepLinyeGroupExitCount;

function saveCurrentLinyeGroupSet() {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    const prev = computeLinyeGroupPreview(st);
    if (prev.total === 0) {
        showToast('Kaydetmek için en az 1 bileşen seçin', 'error');
        return;
    }
    const suggested = `${String(st.prefix || 'Grup').trim()} (${prev.total})`;
    const name = window.prompt('Bu set için kısa bir ad yazın:', suggested);
    if (!name || !name.trim()) return;
    const list = getSavedLinyeGroupSets();
    const cfg = JSON.parse(JSON.stringify(st));
    const cleanSpecFlags = (sp) => {
        if (!sp || typeof sp !== 'object') return;
        delete sp._manualIb;
        delete sp._manualIz;
        if (!sp._manualIcu || !String(sp.icu || '').trim()) delete sp._manualIcu;
    };
    cleanSpecFlags(cfg.feeder);
    cleanSpecFlags(cfg.rcd);
    if (Array.isArray(cfg.exits)) cfg.exits.forEach(cleanSpecFlags);
    delete cfg.tKey;
    delete cfg.activeTemplateId;
    delete cfg.activeNode;
    delete cfg.rcdTripI;
    delete cfg.rcdTripT;
    list.unshift({ name: name.trim().slice(0, 32), config: cfg });
    if (list.length > 12) list.length = 12;
    saveCustomLinyeGroupSetsList(list);
    renderLinyeGroupBuilderModal(false);
    showToast(`"${name.trim()}" seti kaydedildi`);
}
window.saveCurrentLinyeGroupSet = saveCurrentLinyeGroupSet;

function applySavedLinyeGroupSet(idx) {
    const list = getSavedLinyeGroupSets();
    const item = list[idx];
    if (!item || !item.config || !AppState.linyeGroupBuilder) return;
    const tKey = AppState.linyeGroupBuilder.tKey || 'topic_3_3';
    const norm = normalizeLinyeGroupConfig(item.config);
    const nextNode = norm.feederEnabled ? 'feeder' : (norm.rcdEnabled ? 'rcd' : 'exits');
    const nextSt = Object.assign({ tKey, activeTemplateId: null, activeNode: nextNode }, norm);
    if (nextSt.rcdEnabled) ensureGroupRcdTripValues(nextSt, true);
    syncLinyeGroupDerivedValues(nextSt);
    AppState.linyeGroupBuilder = nextSt;
    renderLinyeGroupBuilderModal(false);
}
window.applySavedLinyeGroupSet = applySavedLinyeGroupSet;

function deleteSavedLinyeGroupSet(idx) {
    const list = getSavedLinyeGroupSets();
    if (idx < 0 || idx >= list.length) return;
    list.splice(idx, 1);
    saveCustomLinyeGroupSetsList(list);
    renderLinyeGroupBuilderModal(false);
}
window.deleteSavedLinyeGroupSet = deleteSavedLinyeGroupSet;

function applyLinyeGroupBuilder(keepOpen = false) {
    const st = AppState.linyeGroupBuilder;
    const fd = AppState.currentFormData;
    if (!st || !fd) return;
    const tKey = st.tKey || 'topic_3_3';
    const newRows = generateLinyeGroupRows(st);
    if (!newRows.length) return;

    if (!fd.tableRows) fd.tableRows = {};
    if (!Array.isArray(fd.tableRows[tKey])) fd.tableRows[tKey] = [];
    const rows = fd.tableRows[tKey];
    const backup = JSON.parse(JSON.stringify(rows));

    // Tabloda yalnızca 1 adet tamamen boş başlangıç satırı varsa onun yerine yaz
    const isSingleEmpty = rows.length === 1 && !Object.entries(rows[0] || {}).some(([k, v]) => !k.startsWith('_') && String(v || '').trim());
    if (isSingleEmpty) {
        fd.tableRows[tKey] = newRows;
    } else {
        rows.push(...newRows);
        fd.tableRows[tKey] = rows;
    }

    if (!AppState.expandedTableRows) AppState.expandedTableRows = {};
    AppState.expandedTableRows[tKey] = null;

    if (typeof window.syncElectrical2201Section22FromTriggers === 'function') {
        window.syncElectrical2201Section22FromTriggers(tKey, true);
    }
    triggerAutoSave();
    paintInspectionEditorUI();
    if (!keepOpen) {
        closeModal();
    } else if (st.rcdEnabled) {
        ensureGroupRcdTripValues(st, true);
        renderLinyeGroupBuilderModal(false);
    }

    showToast(`${newRows.length} satırlık grup eklendi`, 'success', {
        actionLabel: 'Geri al',
        duration: 6000,
        onAction: () => {
            if (AppState.currentFormData?.tableRows) {
                AppState.currentFormData.tableRows[tKey] = backup;
                if (typeof window.syncElectrical2201Section22FromTriggers === 'function') {
                    window.syncElectrical2201Section22FromTriggers(tKey, true);
                }
                triggerAutoSave();
                paintInspectionEditorUI();
                showToast('Grup ekleme geri alındı');
            }
        }
    });
}
window.applyLinyeGroupBuilder = applyLinyeGroupBuilder;

