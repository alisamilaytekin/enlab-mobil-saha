// ============================================================================
// HIZLI RAPOR - 05-EDITOR-ELECTRICAL.JS
// Açıklama: Elektrik İç Tesisat (TKM-FR.318) Muayene Editörü ve Tabloları
// Satır Aralığı: 5947 - 6872 (926 satır)
// ============================================================================

const ELECTRICAL_22_LINK_RULES = [
    {
        guid: '930c427b-c0e1-442c-b4fa-6c8235486d57',
        shortLabel: 'Gerilim altındaki bölümlerin yalıtılması (iç kapak veya pleksi koruma)',
        visualGuids: ['d15eb74f-badd-49ea-ba95-ac4230cd5f7f'],
        defaultWhenEmpty: 'Var',
        defectText: 'Pano içerisinde gerilim altındaki aktif bölümlere doğrudan dokunmayı önleyen iç kapak veya pleksi koruma bulunmamaktadır (TS HD 60364-4-41).'
    },
    {
        guid: '619a1b60-0c36-4835-9bd6-00318b69832b',
        shortLabel: 'Mahfaza (IPXY, Pano kilidi, tehlike işareti vb.)',
        visualGuids: [
            'af7097ae-e0ff-4069-a64f-a524b6da87c9',
            'cd8491fb-f0f9-460c-b2e1-4498d74dafbd',
            'f5e4e4a7-f71f-4d8a-9aca-e67ae12ef9d2'
        ],
        defaultWhenEmpty: 'Var',
        defectText: 'Pano mahfazası (IP koruma, pano kilidi veya elektrik tehlike uyarı işareti) uygun değildir.'
    },
    {
        guid: '4bcb9475-e58b-4cf1-ad73-ea44fe01bc2d',
        shortLabel: 'Engel',
        visualGuids: ['36200b35-2f22-4b08-9bf8-27c5f36e1bb1'],
        defaultWhenEmpty: 'Var',
        defectText: 'Doğrudan dokunmaya karşı engel koruma önlemi uygun değildir.'
    },
    {
        guid: 'a45cd0bf-7881-465d-9e16-07346cf02e8e',
        shortLabel: 'El ulaşma uzaklığı dışına yerleştirme',
        visualGuids: [],
        defaultWhenEmpty: 'Yok',
        defectText: 'El ulaşma uzaklığı dışına yerleştirme koruma önlemi uygun değildir.'
    },
    {
        guid: 'f0692f94-58bf-4a0c-9770-c5bf0215db58',
        shortLabel: 'İlave koruma',
        visualGuids: [
            '160910e4-2bdc-4f6b-9ce9-b9fb85b0f877',
            '44c2419b-ccf2-4111-ba47-bc7bc178c9fa'
        ],
        defaultWhenEmpty: 'Var',
        defectText: 'Tamamlayıcı / ilave koruma (ek potansiyel dengeleme veya pano kapak koruma bağlantısı) uygun değildir.'
    },
    {
        guid: '4ccb36a2-cb3b-41eb-abff-04c9796f01c9',
        shortLabel: '30 mA RCD (5xI için 40 ms açma zamanı); devre kesicisi <32 A devreler için (TS HD 60364-4-41)',
        visualGuids: [],
        defaultWhenEmpty: 'Var',
        isRcdRule: true,
        defectText: '<32 A devreler için 30 mA RCD (Kaçak Akım Koruma Rölesi) koruması veya açma testi sonucu uygun değildir.'
    }
];

function getElectrical21Guids() {
    const questions = AppState.electricalTemplate?.areas?.[0]?.topics?.[0]?.questions || [];
    return questions.map(q => q.guid).filter(Boolean);
}

function getElectrical22Guids() {
    return ELECTRICAL_22_LINK_RULES.map(r => r.guid);
}

function ensureElectrical2201DetailsFromPrevious() {
    const insp = AppState.currentInspection;
    const fd = AppState.currentFormData;
    const sec21Guids = getElectrical21Guids();
    if (!insp || !fd || String(insp.template_id) !== '2201' || !sec21Guids.length) return;
    if (!fd.answers || typeof fd.answers !== 'object') fd.answers = {};

    const hasAny21Answer = sec21Guids.some(guid => String(fd.answers[`q_${guid}`] ?? '').trim() !== '');
    if (hasAny21Answer) {
        fd._details21Initialized = true;
        return;
    }
    if (fd._details21Initialized) return;
    if (!insp.work_order_id) return;

    const allInsps = (window.OfflineDB && window.OfflineDB.state && Array.isArray(window.OfflineDB.state.inspections))
        ? window.OfflineDB.state.inspections
        : (Array.isArray(AppState.inspectionsCache) ? AppState.inspectionsCache : []);

    const candidates = allInsps.filter(item =>
        item &&
        String(item.work_order_id) === String(insp.work_order_id) &&
        String(item.id) !== String(insp.id) &&
        String(item.template_id) === '2201'
    );
    if (!candidates.length) return;

    const extractFd = (item) => {
        let sfd = null;
        try {
            const rawLocal = localStorage.getItem(`enlab_insp_${item.id}`);
            if (rawLocal) sfd = JSON.parse(rawLocal);
        } catch (e) {}
        if (!sfd && item.form_data && typeof item.form_data === 'object') sfd = item.form_data;
        if (!sfd && item.data_json) {
            try { sfd = typeof item.data_json === 'string' ? JSON.parse(item.data_json) : item.data_json; } catch (e) {}
        }
        return sfd;
    };

    const getScore = (item) => {
        const tsStr = item.local_updated_at || item.updated_at || '';
        const ts = tsStr ? Date.parse(tsStr) : NaN;
        if (!Number.isNaN(ts) && ts > 0) return ts;
        const n = Number(item.id);
        return Number.isFinite(n) ? n : 0;
    };

    const withData = [];
    candidates.forEach((item, idx) => {
        const sfd = extractFd(item);
        if (!sfd || !sfd.answers) return;
        const hasVal = sec21Guids.some(guid => String(sfd.answers[`q_${guid}`] ?? '').trim() !== '');
        if (hasVal) withData.push({ sfd, score: getScore(item), idx });
    });
    if (!withData.length) return;

    withData.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx));
    const latestFd = withData[0].sfd;

    let copied = 0;
    sec21Guids.forEach(guid => {
        const val = latestFd.answers[`q_${guid}`];
        if (val !== undefined && String(val).trim() !== '') {
            fd.answers[`q_${guid}`] = val;
            copied++;
        }
    });
    if (copied > 0) {
        fd._details21Initialized = true;
        if (typeof triggerAutoSave === 'function') triggerAutoSave();
    }
}

function evaluateElectrical22RuleStatus(rule, fd) {
    const answers = fd?.answers || {};
    if (rule.isRcdRule) {
        const rows = fd?.tableRows?.topic_3_3 || [];
        let hasRcdFail = false;
        rows.forEach(r => {
            if (!r || typeof r !== 'object') return;
            const res = String(r['241bf571-43dd-46d1-836d-ecdff0c7acd2'] || '').trim();
            if (res !== 'Uygun Değil' && res !== 'X') return;
            const linyeName = String(r['405e297d-cea7-45ec-9c1e-6e2116cfb541'] || '').toLowerCase();
            const curve = String(r['7f4bdff7-97bd-47dd-8151-7eacc32f5d8e'] || '').toLowerCase();
            const iDeltaRaw = String(r['e42d31e0-dbc3-4e34-88c2-5e95f8e85636'] || '').replace(',', '.');
            const iDelta = parseFloat(iDeltaRaw);
            const inAmp = parseFloat(String(r['bd17d9ca-3087-4406-9f16-867d10642df6'] || '').replace(',', '.'));
            const isRcdOrSmallBreaker =
                (!Number.isNaN(iDelta) && iDelta <= 30) ||
                curve.includes('rccb') || curve.includes('rcd') || curve.includes('kakr') ||
                linyeName.includes('rcd') || linyeName.includes('kakr') ||
                (!Number.isNaN(inAmp) && inAmp > 0 && inAmp <= 32);
            if (isRcdOrSmallBreaker) hasRcdFail = true;
        });
        if (hasRcdFail) return 'Uygunsuz';
        return rule.defaultWhenEmpty;
    }

    if (!rule.visualGuids || !rule.visualGuids.length) {
        return rule.defaultWhenEmpty;
    }

    const vals = rule.visualGuids.map(g => String(answers[`q_${g}`] || '').trim());
    if (vals.some(v => v === 'Uygun Değil' || v === 'Kısmen Uygun')) {
        return 'Uygunsuz';
    }
    if (vals.some(v => v === 'Uygun')) {
        return 'Var';
    }
    if (vals.every(v => v === 'Uygulaması Yok') && vals.some(Boolean)) {
        return 'Yok';
    }
    return rule.defaultWhenEmpty;
}

function getElectrical22VisualDetailNotes(rule, fd) {
    const answers = fd?.answers || {};
    const sels = fd?.itemDefectSelections || {};
    const questionsMap = {};
    (AppState.electricalTemplate?.areas || []).forEach(a => {
        (a.topics || []).forEach(t => {
            (t.questions || []).forEach(q => {
                questionsMap[q.guid] = q.question;
            });
        });
    });

    const parts = [];
    (rule.visualGuids || []).forEach(vg => {
        const ans = String(answers[`q_${vg}`] || '').trim();
        if (ans === 'Uygun Değil' || ans === 'Kısmen Uygun') {
            const sel = sels[`q_${vg}`];
            const title = questionsMap[vg] || '';
            if (sel && sel.sentence) {
                parts.push(sel.sentence);
            } else if (title && window.STANDARD_DEFECT_NOTES && window.STANDARD_DEFECT_NOTES[title]) {
                parts.push(window.STANDARD_DEFECT_NOTES[title]);
            } else if (title) {
                parts.push(`${title} uygun değil`);
            }
        }
    });
    return parts.join(' ');
}

function getElectrical22DefectLines(fd) {
    if (!fd || !fd.answers) return [];
    const lines = [];
    ELECTRICAL_22_LINK_RULES.forEach(rule => {
        const val = String(fd.answers[`q_${rule.guid}`] || '').trim();
        if (val === 'Uygunsuz') {
            // Eğer bağlı olduğu 5.x Gözle Kontrol maddesinde veya 6.1 Linye tablosunda zaten kusur seçiliyse,
            // Bölüm 7'ye aynı kusur cümlesini ikinci kez (mükerrer) ekleme!
            const linkedVisual = getElectrical22VisualDetailNotes(rule, fd);
            if (linkedVisual) return;
            if (rule.isRcdRule && evaluateElectrical22RuleStatus(rule, fd) === 'Uygunsuz') return;
            lines.push(`• [2.2 Tespit Edilen Bilgiler - ${rule.shortLabel}]: Uygunsuz (${rule.defectText})`);
        }
    });
    return lines;
}
window.getElectrical22DefectLines = getElectrical22DefectLines;

function syncElectrical2201Section22FromTriggers(triggeredGuid = null, allowDefectNoteSync = true) {
    const insp = AppState.currentInspection;
    const fd = AppState.currentFormData;
    if (!insp || !fd || String(insp.template_id) !== '2201') return false;
    if (!fd.answers || typeof fd.answers !== 'object') fd.answers = {};
    const manualMap = fd._manual22Answers || {};
    let changed = false;

    const cleanTrigger = triggeredGuid ? String(triggeredGuid).replace(/^q_/, '') : null;

    ELECTRICAL_22_LINK_RULES.forEach(rule => {
        const qKey = `q_${rule.guid}`;
        const curVal = String(fd.answers[qKey] || '').trim();
        const isLinkedTrigger = !cleanTrigger || (rule.visualGuids && rule.visualGuids.includes(cleanTrigger)) || (cleanTrigger === 'topic_3_3' && rule.isRcdRule);
        if (!isLinkedTrigger) return;

        const nextVal = evaluateElectrical22RuleStatus(rule, fd);
        const shouldForceDefect = (nextVal === 'Uygunsuz');
        const wasTriggerUpdated = Boolean(cleanTrigger && ((rule.visualGuids && rule.visualGuids.includes(cleanTrigger)) || (cleanTrigger === 'topic_3_3' && rule.isRcdRule)));

        if (shouldForceDefect || !curVal || (wasTriggerUpdated && !manualMap[rule.guid])) {
            if (curVal !== nextVal) {
                fd.answers[qKey] = nextVal;
                changed = true;
            }
        } else if (wasTriggerUpdated && manualMap[rule.guid] && curVal === 'Uygunsuz' && nextVal === 'Var') {
            // Gözle kontrol düzeltildiyse kilidi çöz ve Var yap
            delete manualMap[rule.guid];
            fd.answers[qKey] = nextVal;
            changed = true;
        }
    });

    // DKD/SPD (6.1 <-> 2.2) çift yönlü tutarlılık senkronu
    const dkdTipKey = `q_${ELEC_61_GUIDS.DKD_TIP}`;
    const dkdKaKey = `q_${ELEC_61_GUIDS.DKD_KA}`;
    const sec22DkdKey = 'q_ddb49ead-c7b4-42b9-b449-0cc456ce6fbc';
    const dkdVal = String(fd.answers[dkdTipKey] || '').trim();
    const sec22DkdVal = String(fd.answers[sec22DkdKey] || '').trim();

    if (cleanTrigger === ELEC_61_GUIDS.DKD_TIP && dkdVal) {
        const targetDkd = dkdVal === 'Mevcut Değil' ? 'Hayır' : 'Evet';
        delete manualMap['ddb49ead-c7b4-42b9-b449-0cc456ce6fbc'];
        if (fd.answers[sec22DkdKey] !== targetDkd) {
            fd.answers[sec22DkdKey] = targetDkd;
            changed = true;
        }
        if (dkdVal === 'Mevcut Değil') {
            fd.answers[dkdKaKey] = 'Yok';
            updateElectricalQuestionDom(dkdKaKey, 'Yok');
        }
    } else if (cleanTrigger === 'ddb49ead-c7b4-42b9-b449-0cc456ce6fbc') {
        if (sec22DkdVal === 'Hayır') {
            if (fd.answers[dkdTipKey] !== 'Mevcut Değil') {
                fd.answers[dkdTipKey] = 'Mevcut Değil';
                changed = true;
            }
            if (fd.answers[dkdKaKey] !== 'Yok') {
                fd.answers[dkdKaKey] = 'Yok';
                updateElectricalQuestionDom(dkdKaKey, 'Yok');
                changed = true;
            }
        } else if (sec22DkdVal === 'Evet' && (!dkdVal || dkdVal === 'Mevcut Değil')) {
            fd.answers[dkdTipKey] = 'Sınıf II';
            if (!fd.answers[dkdKaKey] || fd.answers[dkdKaKey] === 'Yok') {
                fd.answers[dkdKaKey] = '';
                updateElectricalQuestionDom(dkdKaKey, '');
            }
            changed = true;
        }
    } else if (dkdVal) {
        const targetDkd = dkdVal === 'Mevcut Değil' ? 'Hayır' : 'Evet';
        if (fd.answers[sec22DkdKey] !== targetDkd) {
            fd.answers[sec22DkdKey] = targetDkd;
            changed = true;
        }
    }

    if (allowDefectNoteSync && typeof syncAllDefectsToDefectNotes === 'function') {
        syncAllDefectsToDefectNotes();
    }
    return changed;
}
window.syncElectrical2201Section22FromTriggers = syncElectrical2201Section22FromTriggers;

function ensureElectrical2201Section22Defaults() {
    const insp = AppState.currentInspection;
    const fd = AppState.currentFormData;
    if (!insp || !fd || String(insp.template_id) !== '2201') return;
    const changed = syncElectrical2201Section22FromTriggers(null, false);
    if (changed && typeof triggerAutoSave === 'function') {
        triggerAutoSave();
    }
}

const ELEC_61_GUIDS = {
    ZX: 'c1229a3e-6354-4c60-a437-3f1b53e90729',
    ZLN: 'a07f1984-6eb3-48fe-ad63-5b3383d2fe7b',
    IK3: 'fb491c19-e0ac-49f2-8144-b4719ad1fce5',
    DKD_TIP: 'dc17ec9f-90bc-442a-a61b-729215d36fa0',
    V_FF: '38645b9b-e756-4d53-8b3a-e32012f2ba24',
    V_LN: 'bfe4eebe-fd77-47fa-a152-df2a70f2c73f',
    V_NPE: 'd4512880-a16c-4f08-ad98-f71be809ba6f',
    DKD_KA: '675db3c1-9c92-49c2-b54a-3a7fb2b27959'
};

const ELECTRICAL_61_X_DEFECTS = [
    {
        guid: ELEC_61_GUIDS.ZX,
        line: '• [6.1 Zx Ölçümü]: Panodan ölçülen faz-toprak çevrim empedansı (Zx) ölçümü uygun değildir / değer alınamamıştır (X). Topraklama ve koruma sürekliliği kontrol edilmelidir.'
    },
    {
        guid: ELEC_61_GUIDS.ZLN,
        line: '• [6.1 ZLN Ölçümü]: Panodan ölçülen faz-nötr çevrim empedansı (ZLN) ölçümü uygun değildir / değer alınamamıştır (X). Bağlantı ve nötr hattı kontrol edilmelidir.'
    },
    {
        guid: ELEC_61_GUIDS.IK3,
        line: '• [6.1 Kısa Devre Akımı]: Hesaplanan 3 fazlı kısa devre akımı ölçümü/değeri uygun değildir (X).'
    },
    {
        guid: ELEC_61_GUIDS.V_FF,
        line: '• [6.1 Faz-Faz Gerilim (F-F)]: Faz-Faz şebeke gerilimi ölçümü uygun değildir / enerji tespit edilememiştir (X).'
    },
    {
        guid: ELEC_61_GUIDS.V_LN,
        line: '• [6.1 Faz-Nötr Gerilim (L-N)]: Faz-Nötr gerilim ölçümü uygun değildir / nötr hattı kontrol edilmelidir (X).'
    },
    {
        guid: ELEC_61_GUIDS.V_NPE,
        line: '• [6.1 Nötr-Toprak Gerilim (N-PE)]: Nötr-Toprak (N-PE) gerilimi sınır değer dışında veya uygun değildir (X). Toprak-nötr arası gerilimin 1,5 V\'dan düşük olması gerekmektedir.'
    },
    {
        guid: ELEC_61_GUIDS.DKD_KA,
        line: '• [6.1 DKD Dayanma Akımı]: Aşırı gerilim koruma cihazı (DKD) dayanma akımı ölçümü/değeri uygun değildir (X).'
    }
];

const TOPIC_3_3_MEASURED_COLS = {
    'bd17d9ca-3087-4406-9f16-867d10642df6': 'Nominal Akım In',
    'ee0ef618-52cb-4dd9-9361-15200dcee077': 'Kesme Kapasitesi Icu',
    '8e43f81a-34b3-4c8e-9baf-e4161f5ba11e': 'Faz Kesiti',
    '07697e7d-212a-4c84-be0e-fd64e539b5b0': 'N/PEN Kesiti',
    'e16540f3-b6b7-486a-8f40-2722add48bb7': 'PE Koruma Kesiti',
    '16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437': 'İşletme Akımı Ib',
    'd3bb692d-56ca-4b1b-b609-81198be785b0': 'İletken Akımı Iz',
    'e42d31e0-dbc3-4e34-88c2-5e95f8e85636': 'RCD IΔ (mA)',
    '016eca98-d8f9-4a4d-bdfd-36160d324726': 'RCD Açma Süresi TΔ (ms)'
};
const TOPIC_3_3_NAME_GUID = '405e297d-cea7-45ec-9c1e-6e2116cfb541';
const TOPIC_3_3_RES_GUID = '241bf571-43dd-46d1-836d-ecdff0c7acd2';
const TOPIC_3_4_MEASURED_COLS = {
    '7a977dd5-098c-4a56-a047-f1fe69cc7ed2': 'Potansiyel Dengeleme Kesiti',
    '0cee7c0e-d915-4069-825a-b0984512cd08': 'Potansiyel Dengeleme Süreklilik',
    '4980b506-7bc6-423e-898e-6f89536754f3': 'Tamamlayıcı PD Kesiti',
    'b4af8cc0-2dad-4768-8fc3-5393757675af': 'Tamamlayıcı PD Süreklilik'
};
const TOPIC_3_4_NAME_GUID = '2f743a60-497c-41bc-84aa-a499220310a3';
const TOPIC_3_4_RES_GUID = 'b21fd22e-6cd7-431c-8949-b67fdc46613c';
const TOPIC_3_5_MEASURED_COLS = {
    '8b095f55-b0a3-41c4-b8d9-6a4f4b7c9026': 'Eni',
    '0f614ecc-406f-46b3-8d63-a759c3e119e7': 'Boyu',
    '33143091-c517-439e-b79d-6bde5d06143f': 'Zemin İzolasyon Direnci'
};
const TOPIC_3_5_NAME_GUID = 'd0096971-113c-4f4c-ac4e-31ba59227c0b';
const TOPIC_3_5_RES_GUID = '1114914a-a154-4859-93f9-19b22fddc098';

function isElectricalMarkedX(val) {
    return String(val ?? '').trim().toLowerCase() === 'x';
}

function parseElectricalNumber(raw) {
    const clean = String(raw ?? '').trim().replace(',', '.');
    if (!clean) return NaN;
    const num = Number(clean);
    return Number.isFinite(num) ? num : NaN;
}

function randomElectricalVoltageFF(excludeCurrentVal) {
    const pool = [393, 394, 395, 396, 397];
    const curInt = parseInt(String(excludeCurrentVal ?? '').trim(), 10);
    const filtered = pool.length > 1 && pool.includes(curInt) ? pool.filter(v => v !== curInt) : pool;
    return filtered[Math.floor(Math.random() * filtered.length)];
}

function computeElectricalLNFromFF(ffRaw) {
    if (isElectricalMarkedX(ffRaw)) return null;
    const ff = parseElectricalNumber(ffRaw);
    if (!Number.isFinite(ff) || ff <= 0) return null;
    return String(Math.round(ff / Math.sqrt(3)));
}

function computeElectricalShortCircuitIk3(zlnRaw, vlnRaw, vffRaw) {
    if (isElectricalMarkedX(zlnRaw)) return null;
    const zln = parseElectricalNumber(zlnRaw);
    if (!Number.isFinite(zln) || zln <= 0) return null;
    const zEff = zln >= 0.07 ? Math.max(0.001, zln - 0.05) : zln;
    let uln = (!isElectricalMarkedX(vlnRaw)) ? parseElectricalNumber(vlnRaw) : NaN;
    if (!Number.isFinite(uln) || uln <= 0) {
        const ff = (!isElectricalMarkedX(vffRaw)) ? parseElectricalNumber(vffRaw) : NaN;
        uln = (Number.isFinite(ff) && ff > 0) ? (ff / Math.sqrt(3)) : 230;
    }
    const ik3 = uln / (zEff * 1000);
    if (!Number.isFinite(ik3) || ik3 <= 0) return null;
    return String(parseFloat(ik3.toFixed(2))).replace('.', ',');
}

function updateElectricalQuestionDom(qKey, val) {
    if (typeof document === 'undefined') return;
    const input = document.querySelector(`[data-qkey="${qKey}"]`);
    if (input && input.value !== val) {
        input.value = val;
    }
}

function syncElectrical61AutoCalculations(fd, triggerGuid = null) {
    if (!fd || !fd.answers) return;
    const ffKey = `q_${ELEC_61_GUIDS.V_FF}`;
    const lnKey = `q_${ELEC_61_GUIDS.V_LN}`;
    const zlnKey = `q_${ELEC_61_GUIDS.ZLN}`;
    const ik3Key = `q_${ELEC_61_GUIDS.IK3}`;

    if (triggerGuid === ELEC_61_GUIDS.V_FF) {
        fd._voltage61Initialized = true;
        const lnComputed = computeElectricalLNFromFF(fd.answers[ffKey]);
        if (lnComputed !== null) {
            fd.answers[lnKey] = lnComputed;
            updateElectricalQuestionDom(lnKey, lnComputed);
        }
    }

    if (!triggerGuid || triggerGuid === ELEC_61_GUIDS.V_FF || triggerGuid === ELEC_61_GUIDS.V_LN || triggerGuid === ELEC_61_GUIDS.ZLN) {
        const curIk3 = String(fd.answers[ik3Key] ?? '').trim();
        if (!isElectricalMarkedX(curIk3)) {
            const ik3Computed = computeElectricalShortCircuitIk3(fd.answers[zlnKey], fd.answers[lnKey], fd.answers[ffKey]);
            if (ik3Computed !== null) {
                fd.answers[ik3Key] = ik3Computed;
                updateElectricalQuestionDom(ik3Key, ik3Computed);
            }
        }
    }
}

function randomizeElectrical61Voltage() {
    const fd = AppState.currentFormData;
    if (!fd) return;
    if (!fd.answers || typeof fd.answers !== 'object') fd.answers = {};
    const ffKey = `q_${ELEC_61_GUIDS.V_FF}`;
    const nextFF = String(randomElectricalVoltageFF(fd.answers[ffKey]));
    fd.answers[ffKey] = nextFF;
    fd._voltage61Initialized = true;
    updateElectricalQuestionDom(ffKey, nextFF);
    syncElectrical61AutoCalculations(fd, ELEC_61_GUIDS.V_FF);
    if (typeof syncAllDefectsToDefectNotes === 'function') {
        syncAllDefectsToDefectNotes();
    }
    if (typeof triggerAutoSave === 'function') {
        triggerAutoSave();
    }
}
window.randomizeElectrical61Voltage = randomizeElectrical61Voltage;

function ensureElectrical2201VisualChecksDefaults() {
    const insp = AppState.currentInspection;
    const fd = AppState.currentFormData;
    const area2 = AppState.electricalTemplate?.areas?.[2];
    if (!insp || !fd || String(insp.template_id) !== '2201' || !area2) return;
    if (!fd.answers || typeof fd.answers !== 'object') fd.answers = {};
    if (fd._visualDefaultsInitialized) return;

    let filled = 0;
    (area2.topics || []).forEach(topic => {
        (topic.questions || []).forEach(q => {
            if (q.type === 'YesNo') {
                const qKey = `q_${q.guid}`;
                if (fd.answers[qKey] === undefined || String(fd.answers[qKey]).trim() === '') {
                    fd.answers[qKey] = 'Uygun';
                    filled++;
                }
            }
        });
    });
    fd._visualDefaultsInitialized = true;
    if (filled > 0 && typeof triggerAutoSave === 'function') {
        triggerAutoSave();
    }
}

function ensureElectrical2201Section61Defaults() {
    const insp = AppState.currentInspection;
    const fd = AppState.currentFormData;
    if (!insp || !fd || String(insp.template_id) !== '2201') return;
    if (!fd.answers || typeof fd.answers !== 'object') fd.answers = {};

    const ffKey = `q_${ELEC_61_GUIDS.V_FF}`;
    const lnKey = `q_${ELEC_61_GUIDS.V_LN}`;
    let changed = false;

    if (!fd._voltage61Initialized && !String(fd.answers[ffKey] || '').trim()) {
        fd.answers[ffKey] = String(randomElectricalVoltageFF());
        fd._voltage61Initialized = true;
        changed = true;
    } else if (String(fd.answers[ffKey] || '').trim()) {
        fd._voltage61Initialized = true;
    }

    if (!String(fd.answers[lnKey] || '').trim() && !isElectricalMarkedX(fd.answers[ffKey])) {
        const lnComputed = computeElectricalLNFromFF(fd.answers[ffKey]);
        if (lnComputed !== null) {
            fd.answers[lnKey] = lnComputed;
            changed = true;
        }
    }

    const zlnVal = fd.answers[`q_${ELEC_61_GUIDS.ZLN}`];
    const ik3Key = `q_${ELEC_61_GUIDS.IK3}`;
    if (!String(fd.answers[ik3Key] || '').trim() && zlnVal && !isElectricalMarkedX(zlnVal)) {
        const ik3Computed = computeElectricalShortCircuitIk3(zlnVal, fd.answers[lnKey], fd.answers[ffKey]);
        if (ik3Computed !== null) {
            fd.answers[ik3Key] = ik3Computed;
            changed = true;
        }
    }

    if (changed && typeof triggerAutoSave === 'function') {
        triggerAutoSave();
    }
}

function evaluateLinyeRowStatus(rowObj, panelIk3 = NaN) {
    const r = rowObj && typeof rowObj === 'object' ? rowObj : {};
    const rawRes = String(r[TOPIC_3_3_RES_GUID] || '').trim();
    const gIn  = 'bd17d9ca-3087-4406-9f16-867d10642df6';
    const gIcu = 'ee0ef618-52cb-4dd9-9361-15200dcee077';
    const gIb  = '16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437';
    const gIz  = 'd3bb692d-56ca-4b1b-b609-81198be785b0';

    const nIn  = parseElectricalNumber(r[gIn]);
    const nIcu = parseElectricalNumber(r[gIcu]);
    const nIb  = parseElectricalNumber(r[gIb]);
    const nIz  = parseElectricalNumber(r[gIz]);

    const violations = [];
    const badGuids = new Set();
    if (Number.isFinite(nIn) && Number.isFinite(nIz) && nIn > nIz) {
        violations.push(`In > Iz (${nIn} A > ${nIz} A)`);
        badGuids.add(gIn);
        badGuids.add(gIz);
    }
    if (Number.isFinite(nIb) && Number.isFinite(nIn) && nIb > nIn) {
        violations.push(`Ib > In (${nIb} A > ${nIn} A)`);
        badGuids.add(gIb);
        badGuids.add(gIn);
    }
    if (Number.isFinite(panelIk3) && Number.isFinite(nIcu) && panelIk3 > nIcu) {
        violations.push(`Ik3 > Icu (${panelIk3} kA > ${nIcu} kA)`);
        badGuids.add(gIcu);
    }

    const xCols = [];
    Object.keys(TOPIC_3_3_MEASURED_COLS).forEach(colGuid => {
        if (isElectricalMarkedX(r[colGuid])) {
            xCols.push(TOPIC_3_3_MEASURED_COLS[colGuid]);
            badGuids.add(colGuid);
        }
    });

    const hasAutoFail = violations.length > 0 || xCols.length > 0;
    const isManualOverride = Boolean(r._manualOverride) && (rawRes === 'Uygun' || rawRes === '✓' || rawRes === 'Uygulaması Yok' || rawRes === 'N');

    let effectiveStatus = rawRes;
    if (hasAutoFail && !isManualOverride) {
        effectiveStatus = 'Uygun Değil';
    }

    const isBad = effectiveStatus === 'Uygun Değil' || effectiveStatus === 'X';
    const isOk = !isBad && (effectiveStatus === 'Uygun' || effectiveStatus === '✓');
    const isNa = !isBad && (effectiveStatus === 'Uygulaması Yok' || effectiveStatus === 'N');

    return {
        rawRes,
        effectiveStatus,
        violations,
        xCols,
        badGuids,
        hasAutoFail,
        isManualOverride,
        isBad,
        isOk,
        isNa
    };
}
window.evaluateLinyeRowStatus = evaluateLinyeRowStatus;

function getElectricalMeasurementStats(fd) {
    if (!fd) return { linyeTotal: 0, measurementDefectCount: 0 };
    const answers = fd.answers || {};
    const panelIk3 = parseElectricalNumber(answers[`q_${ELEC_61_GUIDS.IK3}`]);
    const tr = fd.tableRows || {};
    const linyeRows = Array.isArray(tr.topic_3_3) ? tr.topic_3_3 : [];
    let defectCount = 0;

    ELECTRICAL_61_X_DEFECTS.forEach(item => {
        if (isElectricalMarkedX(answers[`q_${item.guid}`])) defectCount++;
    });

    linyeRows.forEach(r => {
        if (!r || typeof r !== 'object') return;
        const evalRes = evaluateLinyeRowStatus(r, panelIk3);
        if (evalRes.isBad) defectCount++;
    });

    (tr.topic_3_4 || []).forEach(r => {
        if (!r || typeof r !== 'object') return;
        const resVal = String(r[TOPIC_3_4_RES_GUID] || '').trim();
        const hasX = Object.keys(TOPIC_3_4_MEASURED_COLS).some(g => isElectricalMarkedX(r[g]));
        if (hasX || resVal === 'Uygun Değil' || resVal === 'X') defectCount++;
    });

    (tr.topic_3_5 || []).forEach(r => {
        if (!r || typeof r !== 'object') return;
        const resVal = String(r[TOPIC_3_5_RES_GUID] || '').trim();
        const hasX = Object.keys(TOPIC_3_5_MEASURED_COLS).some(g => isElectricalMarkedX(r[g]));
        if (hasX || resVal === 'Uygun Değil' || resVal === 'X') defectCount++;
    });

    return {
        linyeTotal: linyeRows.length,
        measurementDefectCount: defectCount
    };
}
window.getElectricalMeasurementStats = getElectricalMeasurementStats;

function getElectrical61DefectLines(fd) {
    if (!fd) return [];
    const lines = [];
    const answers = fd.answers || {};

    ELECTRICAL_61_X_DEFECTS.forEach(item => {
        if (isElectricalMarkedX(answers[`q_${item.guid}`])) {
            lines.push(item.line);
        }
    });

    const tr = fd.tableRows || {};

    const panelIk3 = parseElectricalNumber(answers[`q_${ELEC_61_GUIDS.IK3}`]);

    (tr.topic_3_3 || []).forEach((r, idx) => {
        if (!r || typeof r !== 'object') return;
        const rowLabel = String(r[TOPIC_3_3_NAME_GUID] || '').trim() || `Linye #${idx + 1}`;
        const ev = evaluateLinyeRowStatus(r, panelIk3);
        if (ev.isManualOverride) return;

        if (ev.xCols.length > 0) {
            lines.push(`• [6.1 Linye - ${rowLabel}]: ${ev.xCols.join(', ')} ölçüm değeri uygun değildir / açma yapmamıştır (X). **`);
        } else if (ev.isBad && ev.violations.length === 0) {
            lines.push(`• [6.1 Linye - ${rowLabel}]: Linye koruma/ölçüm kontrolü uygun değildir (X). **`);
        }

        if (ev.violations.length > 0) {
            lines.push(`• [6.1 Linye Koordinasyonu - ${rowLabel}]: Kablo-şalter koordinasyonu (Ib ≤ In ≤ Iz, Icu ≥ Ik3) sağlanmamaktadır: ${ev.violations.join(', ')} (TS HD 60364). **`);
        }
    });

    (tr.topic_3_4 || []).forEach((r, idx) => {
        if (!r || typeof r !== 'object') return;
        const rowLabel = String(r[TOPIC_3_4_NAME_GUID] || '').trim() || `Bölüm #${idx + 1}`;
        const xCols = [];
        Object.keys(TOPIC_3_4_MEASURED_COLS).forEach(colGuid => {
            if (isElectricalMarkedX(r[colGuid])) {
                xCols.push(TOPIC_3_4_MEASURED_COLS[colGuid]);
            }
        });
        const resVal = String(r[TOPIC_3_4_RES_GUID] || '').trim();
        if (xCols.length > 0) {
            lines.push(`• [6.2 Potansiyel Dengeleme - ${rowLabel}]: ${xCols.join(', ')} ölçümü uygun değildir (X).`);
        } else if (resVal === 'Uygun Değil' || resVal === 'X') {
            lines.push(`• [6.2 Potansiyel Dengeleme - ${rowLabel}]: Potansiyel dengeleme iletkeni kontrolü uygun değildir (X).`);
        }
    });

    (tr.topic_3_5 || []).forEach((r, idx) => {
        if (!r || typeof r !== 'object') return;
        const rowLabel = String(r[TOPIC_3_5_NAME_GUID] || '').trim() || `Zemin #${idx + 1}`;
        const xCols = [];
        Object.keys(TOPIC_3_5_MEASURED_COLS).forEach(colGuid => {
            if (isElectricalMarkedX(r[colGuid])) {
                xCols.push(TOPIC_3_5_MEASURED_COLS[colGuid]);
            }
        });
        const resVal = String(r[TOPIC_3_5_RES_GUID] || '').trim();
        if (xCols.length > 0 || resVal === 'Uygun Değil' || resVal === 'X') {
            lines.push(`• [6.3 Zemin İzolasyonu - ${rowLabel}]: Zemin izolasyonunun olmadığı veya yalıtım direncinin (< 50 kΩ) uygun olmadığı tespit edilmiştir.`);
        }
    });

    return lines;
}
window.getElectrical61DefectLines = getElectrical61DefectLines;

const ELEC_21_GUIDS = {
    NETWORK_TYPE: '26ee591d-05ba-4a47-857d-e40120d312ee',
    GRID_VOLTAGE: 'ac5e5f99-6517-4c09-b8c3-2c38a8f0f1e8',
    HAS_PROJECT: '03facbae-a3ef-4403-88db-2c86da421539',
    HAS_SINGLE_LINE: 'f30211b6-9dcd-4c8d-9fad-5f45c6bb436a',
    GROUNDER_TYPE: '4f035efc-81b9-4568-9ee9-8a3c0daa0bd6',
    LAST_CONTROL_DATE: '8613340f-35df-4930-a2d2-daf45e08997f',
    EXTRA_ELECTRODE: '045b232d-d221-4dc6-b104-6fd9fa994c8d',
    SUPPLY_VOLTAGE_KV: '480aca54-3a02-45d6-88e5-cbaa2353cfc6',
    MAIN_BREAKER_TYPE: '1203adb0-74e0-4260-aaec-f619ef290bef',
    MAIN_BREAKER_IN: '98e0d12e-16c9-45fe-9f7e-81e3fecbcafb',
    MAIN_RCD_IN: 'c38c11fa-81c8-4120-bfba-d6f77c684bd7',
    MAIN_RCD_TRIP_MA: '3c9d406a-3a6e-47d8-97d2-3f44034a74c1',
    MAIN_RCD_TRIP_MS: '622a425b-1739-4a70-94d5-433b9af7051c'
};

const WorkOrderRcdMemoryManager = {
    STORAGE_KEY: 'enlab_wo_rcd_memory_v1',
    loadAll() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') return parsed;
            }
        } catch (e) {}
        return {};
    },
    saveAll(map) {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(map || {}));
        } catch (e) {}
    },
    get(workOrderId) {
        const woKey = String(workOrderId || '').trim();
        if (!woKey) return { tripCurrentMa: '', tripTimeMs: '', historyCurrentMa: [], historyTimeMs: [], byInspection: {} };
        const all = this.loadAll();
        let entry = all[woKey];
        if (!entry && window.OfflineDB?.state?.workOrders) {
            const wo = window.OfflineDB.state.workOrders.find(w => String(w.id) === woKey);
            if (wo && wo.rcd_memory) entry = wo.rcd_memory;
        }
        if (!entry || typeof entry !== 'object') {
            return { tripCurrentMa: '', tripTimeMs: '', historyCurrentMa: [], historyTimeMs: [], byInspection: {} };
        }
        return {
            tripCurrentMa: String(entry.tripCurrentMa || ''),
            tripTimeMs: String(entry.tripTimeMs || ''),
            historyCurrentMa: Array.isArray(entry.historyCurrentMa) ? entry.historyCurrentMa : [],
            historyTimeMs: Array.isArray(entry.historyTimeMs) ? entry.historyTimeMs : [],
            byInspection: (entry.byInspection && typeof entry.byInspection === 'object') ? entry.byInspection : {},
            updatedAt: entry.updatedAt || ''
        };
    },
    record(workOrderId, field, value, inspMeta = null) {
        const woKey = String(workOrderId || '').trim();
        if (!woKey) return;
        const cleanVal = String(value ?? '').trim();
        const all = this.loadAll();
        const cur = this.get(woKey);
        const nowIso = new Date().toISOString();

        if (field === 'tripCurrentMa') {
            cur.tripCurrentMa = cleanVal;
            if (cleanVal) {
                cur.historyCurrentMa = [cleanVal, ...cur.historyCurrentMa.filter(x => x !== cleanVal)].slice(0, 12);
            }
        } else if (field === 'tripTimeMs') {
            cur.tripTimeMs = cleanVal;
            if (cleanVal) {
                cur.historyTimeMs = [cleanVal, ...cur.historyTimeMs.filter(x => x !== cleanVal)].slice(0, 12);
            }
        }

        const inspId = inspMeta?.id ? String(inspMeta.id) : '';
        if (inspId) {
            const prevRec = cur.byInspection[inspId] || {};
            cur.byInspection[inspId] = {
                equipmentName: inspMeta.equipment_name || prevRec.equipmentName || '',
                tripCurrentMa: field === 'tripCurrentMa' ? cleanVal : (prevRec.tripCurrentMa || ''),
                tripTimeMs: field === 'tripTimeMs' ? cleanVal : (prevRec.tripTimeMs || ''),
                updatedAt: nowIso
            };
        }

        cur.updatedAt = nowIso;
        all[woKey] = cur;
        this.saveAll(all);

        try {
            if (window.OfflineDB?.state?.workOrders) {
                const wo = window.OfflineDB.state.workOrders.find(w => String(w.id) === woKey);
                if (wo) {
                    wo.rcd_memory = cur;
                    if (typeof window.OfflineDB.save === 'function') window.OfflineDB.save();
                }
            }
        } catch (e) {}
    }
};
window.WorkOrderRcdMemoryManager = WorkOrderRcdMemoryManager;

function onElectrical2201AnswerUpdated(qKey, value, isDirectInput = false) {
    const fd = AppState.currentFormData;
    if (!fd) return;
    const cleanGuid = String(qKey || '').replace(/^q_/, '');

    if (getElectrical21Guids().includes(cleanGuid)) {
        fd._details21Initialized = true;
        if (cleanGuid === ELEC_21_GUIDS.MAIN_RCD_TRIP_MA || cleanGuid === ELEC_21_GUIDS.MAIN_RCD_TRIP_MS) {
            const insp = AppState.currentInspection;
            const woId = insp?.work_order_id || AppState.currentWorkOrder?.id;
            if (woId) {
                WorkOrderRcdMemoryManager.record(
                    woId,
                    cleanGuid === ELEC_21_GUIDS.MAIN_RCD_TRIP_MA ? 'tripCurrentMa' : 'tripTimeMs',
                    value,
                    insp
                );
            }
        }
        return;
    }

    if (getElectrical22Guids().includes(cleanGuid) || cleanGuid === 'ddb49ead-c7b4-42b9-b449-0cc456ce6fbc') {
        if (!fd._manual22Answers || typeof fd._manual22Answers !== 'object') fd._manual22Answers = {};
        if (String(value || '').trim()) {
            fd._manual22Answers[cleanGuid] = true;
        } else {
            delete fd._manual22Answers[cleanGuid];
        }
        if (cleanGuid === 'ddb49ead-c7b4-42b9-b449-0cc456ce6fbc') {
            syncElectrical2201Section22FromTriggers(cleanGuid, false);
        }
        if (value === 'Uygunsuz') {
            fd.overallResult = 'UYGUN DEĞİL';
            if (AppState.currentInspection) AppState.currentInspection.result_status = 'UYGUN DEĞİL';
        }
        if (typeof syncAllDefectsToDefectNotes === 'function') {
            syncAllDefectsToDefectNotes();
        }
        return;
    }

    if (cleanGuid === ELEC_61_GUIDS.V_FF || cleanGuid === ELEC_61_GUIDS.V_LN || cleanGuid === ELEC_61_GUIDS.ZLN || cleanGuid === ELEC_61_GUIDS.IK3) {
        syncElectrical61AutoCalculations(fd, cleanGuid);
    }

    if (ELECTRICAL_61_X_DEFECTS.some(d => d.guid === cleanGuid)) {
        if (typeof document !== 'undefined') {
            const el = document.querySelector(`[data-qkey="${qKey}"]`);
            if (el) {
                if (isElectricalMarkedX(value)) {
                    el.classList.add('border-rose-400', 'bg-rose-50/50', 'text-rose-700', 'font-bold');
                } else {
                    el.classList.remove('border-rose-400', 'bg-rose-50/50', 'text-rose-700', 'font-bold');
                }
            }
        }
        if (typeof syncAllDefectsToDefectNotes === 'function') {
            syncAllDefectsToDefectNotes();
        }
    }

    if (!isDirectInput) {
        syncElectrical2201Section22FromTriggers(cleanGuid, true);
    }
}
window.onElectrical2201AnswerUpdated = onElectrical2201AnswerUpdated;

function ensureThermalCameraDevice() {

    const fd = AppState.currentFormData;
    const tpl = AppState.electricalTemplate;
    if (!fd || !tpl || !tpl.areas) return;

    if (!fd.tableRows || typeof fd.tableRows !== 'object') {
        fd.tableRows = {};
    }

    const curRows = fd.tableRows.topic_1_0;
    const isBlank = !Array.isArray(curRows) || curRows.length === 0 || curRows.every(r =>
        !r || typeof r !== 'object' || Object.values(r).every(v => !String(v || '').trim())
    );

    if (!isBlank && !fd._thermalInitialized) {
        fd._thermalInitialized = true;
    }

    if (!fd._thermalInitialized && isBlank && window.MeasuringDevicesManager) {
        const mgr = window.MeasuringDevicesManager;
        if (mgr.isAutoApplyEnabled() && mgr.getAssignedThermalCamera()) {
            mgr.applyDefaultsToFormData(fd, '2201', false);
        }
    }

}

function ensureElectrical2201SmartRadioAndPanelDefaults() {
    const insp = AppState.currentInspection;
    const fd = AppState.currentFormData;
    if (!insp || !fd || String(insp.template_id) !== '2201') return;
    if (!fd.answers || typeof fd.answers !== 'object') fd.answers = {};
    let changed = false;

    // 1. Pano Adı (5.1 ve 6.1) üstteki Ekipman Adı ile otomatik senkron olsun (3 kez sorulmasın, PDF'te boş çıkmasın)
    const eqName = String(insp.equipment_name || fd.companyInfo?.equipmentName || '').trim();
    const serial = String(fd.companyInfo?.serialCode || insp.serial_no || '').trim();
    if (eqName) {
        const q51 = 'q_4806ef6b-a811-4c26-b76f-6467779e5499';
        const q61 = 'q_3e5cfce4-bb64-4339-b086-f0947d8dbccb';
        if (!String(fd.answers[q51] || '').trim()) {
            fd.answers[q51] = eqName;
            changed = true;
        }
        if (!String(fd.answers[q61] || '').trim()) {
            fd.answers[q61] = serial ? `${eqName} (${serial})` : eqName;
            changed = true;
        }
    }

    // 2. Resmi PDF'te boş kalmaması gereken temel radyo butonları için akıllı varsayılanlar (ilk açılışta)
    if (!fd._smartRadiosInitialized) {
        const defaultRadioMap = {
            'q_18337b76-c549-4c86-9149-0f7d093efc27': 'Periyodik Kontrol', // Kontrol nedeni
            'q_03facbae-a3ef-4403-88db-2c86da421539': 'Var',               // Tesise ait proje var mı?
            'q_f30211b6-9dcd-4c8d-9fad-5f45c6bb436a': 'Var',               // Tek hat şeması var mı?
            'q_a1206df8-1147-4f44-8b29-b23005235b6b': 'AA(3 faz-4 tel)',   // Faz iletkenlerinin sayısı ve tipi
            'q_ac5e5f99-6517-4c09-b8c3-2c38a8f0f1e8': '230/400',           // Şebeke gerilimi (V)
            'q_4cb81e03-b7c1-4f66-b728-a98fc76cd0ef': '50',                // Nominal frekans, f (Hz)
            'q_b5b1fe8c-0b83-4727-8d53-3064990806ce': 'Yok',               // Tesisatta kapsamlı değişiklik var mı?(>%20)
            'q_ddb49ead-c7b4-42b9-b449-0cc456ce6fbc': 'Hayır',             // DKD/SPD kullanılmış mı?
            'q_ac00a719-779a-4eed-a17c-153d5d1c2342': 'Var',               // Bir önceki periyodik kontrol etiketi var mı?
            'q_97839257-ba72-480f-8e3f-b044a1b0a8f1': 'Çevrim empedansı',  // Ölçüm ve doğrulama metodu
            'q_dc17ec9f-90bc-442a-a61b-729215d36fa0': 'Mevcut Değil'       // Aşırı gerilim koruma (DKD) tipi
        };
        Object.keys(defaultRadioMap).forEach(k => {
            if (!String(fd.answers[k] || '').trim()) {
                fd.answers[k] = defaultRadioMap[k];
                changed = true;
            }
        });
        fd._smartRadiosInitialized = true;
    }

    // 3. Son kontrol tarihi ve İlave topraklama elektrotu detayları varsayılan olarak "-" gelsin (değiştirilebilir)
    if (!fd._smart21DashDefaultsInitialized) {
        const qLastCtrl = `q_${ELEC_21_GUIDS.LAST_CONTROL_DATE}`;
        const qExtraEl = `q_${ELEC_21_GUIDS.EXTRA_ELECTRODE}`;
        if (!String(fd.answers[qLastCtrl] || '').trim()) {
            fd.answers[qLastCtrl] = '-';
            changed = true;
        }
        if (!String(fd.answers[qExtraEl] || '').trim()) {
            fd.answers[qExtraEl] = '-';
            changed = true;
        }
        fd._smart21DashDefaultsInitialized = true;
    }

    // 4. İş emri bazlı Ana RCD açma akımı (mA) ve açma zamanı (ms) hafıza senkronizasyonu
    const woId = insp.work_order_id || AppState.currentWorkOrder?.id;
    if (woId && !fd._woRcdMemorySynced) {
        const qRcdMa = `q_${ELEC_21_GUIDS.MAIN_RCD_TRIP_MA}`;
        const qRcdMs = `q_${ELEC_21_GUIDS.MAIN_RCD_TRIP_MS}`;
        const curMa = String(fd.answers[qRcdMa] || '').trim();
        const curMs = String(fd.answers[qRcdMs] || '').trim();
        const woMem = WorkOrderRcdMemoryManager.get(woId);

        if (curMa) {
            WorkOrderRcdMemoryManager.record(woId, 'tripCurrentMa', curMa, insp);
        } else if (woMem.tripCurrentMa) {
            fd.answers[qRcdMa] = woMem.tripCurrentMa;
            changed = true;
        }

        if (curMs) {
            WorkOrderRcdMemoryManager.record(woId, 'tripTimeMs', curMs, insp);
        } else if (woMem.tripTimeMs) {
            fd.answers[qRcdMs] = woMem.tripTimeMs;
            changed = true;
        }
        fd._woRcdMemorySynced = true;
    }

    if (changed && typeof triggerAutoSave === 'function') {
        triggerAutoSave();
    }
}

function applyElectrical2201StandardFieldDefaults() {
    const fd = AppState.currentFormData;
    if (!fd) return;
    if (!fd.answers) fd.answers = {};
    const stdMap = {
        'q_26ee591d-05ba-4a47-857d-e40120d312ee': 'TN-S',
        'q_ac5e5f99-6517-4c09-b8c3-2c38a8f0f1e8': '230/400',
        'q_03facbae-a3ef-4403-88db-2c86da421539': 'Var',
        'q_f30211b6-9dcd-4c8d-9fad-5f45c6bb436a': 'Var',
        'q_18337b76-c549-4c86-9149-0f7d093efc27': 'Periyodik Kontrol',
        'q_4f035efc-81b9-4568-9ee9-8a3c0daa0bd6': 'Temel',
        'q_06cdc2dc-0830-49c4-9b36-a6d26c7344cc': 'Endüstri',
        'q_04faae5e-066a-4da0-a3a3-f8376a0f7a71': 'Elektrik Dağıtım ve Kuvvet/Aydınlatma Beslemesi',
        'q_a1206df8-1147-4f44-8b29-b23005235b6b': 'AA(3 faz-4 tel)',
        'q_480aca54-3a02-45d6-88e5-cbaa2353cfc6': '0,4',
        'q_4cb81e03-b7c1-4f66-b728-a98fc76cd0ef': '50',
        'q_b5b1fe8c-0b83-4727-8d53-3064990806ce': 'Yok',
        'q_ac00a719-779a-4eed-a17c-153d5d1c2342': 'Var',
        'q_97839257-ba72-480f-8e3f-b044a1b0a8f1': 'Çevrim empedansı',
        'q_dc17ec9f-90bc-442a-a61b-729215d36fa0': 'Mevcut Değil'
    };
    let count = 0;
    Object.keys(stdMap).forEach(k => {
        if (!String(fd.answers[k] || '').trim()) {
            fd.answers[k] = stdMap[k];
            count++;
        }
    });
    fd._details21Initialized = true;
    fd._smartRadiosInitialized = true;
    fd._standard21Applied = true;
    syncElectrical2201Section22FromTriggers(null, false);
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast(count > 0 ? `${count} adet boş tesisat alanı standart saha değerleriyle dolduruldu!` : 'Tüm standart alanlar zaten dolu.');
}
window.applyElectrical2201StandardFieldDefaults = applyElectrical2201StandardFieldDefaults;

function resetElectrical2201StandardFieldDefaults() {
    const fd = AppState.currentFormData;
    if (!fd || !fd.answers) return;
    const keys = [
        'q_26ee591d-05ba-4a47-857d-e40120d312ee',
        'q_ac5e5f99-6517-4c09-b8c3-2c38a8f0f1e8',
        'q_03facbae-a3ef-4403-88db-2c86da421539',
        'q_f30211b6-9dcd-4c8d-9fad-5f45c6bb436a',
        'q_18337b76-c549-4c86-9149-0f7d093efc27',
        'q_4f035efc-81b9-4568-9ee9-8a3c0daa0bd6',
        'q_06cdc2dc-0830-49c4-9b36-a6d26c7344cc',
        'q_04faae5e-066a-4da0-a3a3-f8376a0f7a71',
        'q_a1206df8-1147-4f44-8b29-b23005235b6b',
        'q_480aca54-3a02-45d6-88e5-cbaa2353cfc6',
        'q_4cb81e03-b7c1-4f66-b728-a98fc76cd0ef',
        'q_b5b1fe8c-0b83-4727-8d53-3064990806ce',
        'q_ac00a719-779a-4eed-a17c-153d5d1c2342',
        'q_97839257-ba72-480f-8e3f-b044a1b0a8f1',
        'q_dc17ec9f-90bc-442a-a61b-729215d36fa0'
    ];
    const backup = {};
    keys.forEach(k => { backup[k] = fd.answers[k]; fd.answers[k] = ''; });
    fd._standard21Applied = false;
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast('Standart alanlar sıfırlandı', 'info', {
        actionLabel: 'Geri al',
        duration: 5000,
        onAction: () => {
            keys.forEach(k => { fd.answers[k] = backup[k]; });
            fd._standard21Applied = true;
            triggerAutoSave();
            paintInspectionEditorUI();
            showToast('Standart alanlar geri yüklendi');
        }
    });
}
window.resetElectrical2201StandardFieldDefaults = resetElectrical2201StandardFieldDefaults;

function toggleElectrical21AdvancedDrawer() {
    AppState.showElectrical21Advanced = !AppState.showElectrical21Advanced;
    paintInspectionEditorUI();
}
window.toggleElectrical21AdvancedDrawer = toggleElectrical21AdvancedDrawer;

function toggleThermalManualDetail() {
    AppState.showThermalManualDetail = !AppState.showThermalManualDetail;
    paintInspectionEditorUI();
}
window.toggleThermalManualDetail = toggleThermalManualDetail;

function renderElectrical2201Editor() {

    const tpl = AppState.electricalTemplate;

    if (!tpl || !tpl.areas) return '<div class="p-4 bg-white rounded-xl text-xs">Şablon yüklenemedi.</div>';



    ensureCompanyInfo();

    ensureMeasuringDevices();

    ensureThermalCameraDevice();

    ensureElectrical2201DetailsFromPrevious();

    ensureElectrical2201VisualChecksDefaults();

    ensureElectrical2201Section61Defaults();

    ensureElectrical2201SmartRadioAndPanelDefaults();

    ensureElectrical2201Section22Defaults();



    const fd = AppState.currentFormData;

    const areas = tpl.areas.filter(a => a.topics && a.topics.length > 0);



    AppState.showAllAreas = false;
    if (AppState.activeAreaIndex === undefined || AppState.activeAreaIndex === 1) AppState.activeAreaIndex = 0;

    const activeIdx = AppState.activeAreaIndex;

    // Gözle kontrol uygunsuzluk sayısı
    let visualDefectCount = 0;
    (areas[2]?.topics || []).forEach(t => {
        (t.questions || []).forEach(q => {
            const v = fd.answers?.[`q_${q.guid}`];
            if (v === 'Uygun Değil' || v === 'Kısmen Uygun') visualDefectCount++;
        });
    });

    const measStats = getElectricalMeasurementStats(fd);
    const linyeCount = Math.max(measStats.linyeTotal, 1);
    const measDefectCount = measStats.measurementDefectCount;
    const photoCount = (fd.photos || []).length;

    // 5 Net, Kompakt Adım (390px'te kesilmeyecek flex-auto düzen)
    const steps = [
        { short: 'Genel', id: 0 },
        { short: 'Gözle', id: 2, defectCount: visualDefectCount },
        { short: measDefectCount > 0 ? 'Ölçüm' : `Ölçüm (${linyeCount})`, id: 3, defectCount: measDefectCount },
        { short: photoCount > 0 ? `Foto (${photoCount})` : 'Foto', id: 4 },
        { short: 'Sonuç', id: 5, isBad: fd.overallResult === 'UYGUN DEĞİL' }
    ];

    const tabsHtml = `
        <div id="editorStepTabsBar" class="sticky top-0 z-20 bg-white/95 backdrop-blur-sm p-1 rounded-xl border border-slate-200 flex items-center gap-1">
            ${steps.map(s => {
                const isActive = activeIdx === s.id;
                const badgeHtml = s.defectCount > 0
                    ? `<span class="ml-1 px-1 py-0.5 rounded-full text-[9px] font-bold leading-none shrink-0 ${isActive ? 'bg-rose-500 text-white' : 'bg-rose-600 text-white'}">${s.defectCount}✕</span>`
                    : (s.isBad ? `<span class="ml-1 w-1.5 h-1.5 rounded-full shrink-0 ${isActive ? 'bg-rose-400' : 'bg-rose-600'}" aria-label="Uygun Değil"></span>` : '');
                return `
                    <button type="button" onclick="AppState.showAllAreas = false; AppState.activeAreaIndex = ${s.id}; paintInspectionEditorUI(); document.getElementById('pageContent')?.scrollTo({top: 0, behavior: 'smooth'});"
                        class="h-8 px-1.5 flex-auto min-w-0 rounded-lg text-[11px] font-semibold text-center whitespace-nowrap transition flex items-center justify-center ${
                            isActive
                                ? 'bg-slate-900 text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                        }">
                        <span>${s.short}</span>${badgeHtml}
                    </button>
                `;
            }).join('')}
        </div>
    `;



    const showTab0 = (activeIdx === 0);

    const showTab2 = (activeIdx === 2);

    const showTab3 = (activeIdx === 3);

    const showTab4 = (activeIdx === 4);

    const showTab5 = (activeIdx === 5);



    const section1Html = showTab0 ? renderSharedCompanyInfoSection() : '';

    const area0Html = (showTab0 && areas[0]) ? renderElectrical2201AreaBlock(areas[0], '2') : '';

    const area1Html = (showTab0 && areas[1]) ? renderElectrical2201AreaBlock(areas[1], '3') : '';

    const section4Html = showTab0 ? renderSharedMeasuringDevicesSection('4. Ölçüm Aletleri Bilgileri') : '';

    const area2Html = (showTab2 && areas[2]) ? renderElectrical2201AreaBlock(areas[2], '5') : '';

    const area3Html = (showTab3 && areas[3]) ? renderElectrical2201AreaBlock(areas[3], '6') : '';

    const photosHtml = showTab4 ? renderPhotoSectionUI() : '';

    const evaluationHtml = showTab5 ? renderEvaluationAndFooterSection() : '';

    const inlineFooterHtml = typeof renderElectricalInlineStepFooter === 'function' ? renderElectricalInlineStepFooter() : '';

    return `

        <div class="space-y-2.5">

            ${tabsHtml}

            ${section1Html}

            ${area0Html}

            ${area1Html}
            ${section4Html}

            ${area2Html}

            ${area3Html}

            ${photosHtml}

            ${evaluationHtml}

            ${inlineFooterHtml}

        </div>

    `;

}



function getConciseAreaHeading(area) {
    const raw = String(area?.name || '').trim();
    if (area?.index === 2) return 'GÖZLE KONTROL';
    if (area?.index === 3) return 'FONKSİYON KONTROL VE ÖLÇÜMLER';
    return raw.toUpperCase();
}

function getConciseTopicHeading(subNum, rawName) {
    const clean = String(rawName || '').trim();
    if (subNum === '5.3' && clean.length > 55) {
        return {
            title: 'DOLAYLI DOKUNMAYA KARŞI KORUMA',
            subtitle: clean
        };
    }
    if (subNum === '6.1' && clean.length > 55) {
        return {
            title: 'GERİLİM, DKD VE RCD KONTROLLERİ',
            subtitle: clean
        };
    }
    if (clean.length > 68) {
        return {
            title: clean.slice(0, 62).trim() + '…',
            subtitle: clean
        };
    }
    return { title: clean.toUpperCase(), subtitle: '' };
}

function getElectricalCompletionReport(insp, fd) {
    const res = {
        visualTotal: 0,
        visualAnswered: 0,
        visualUnanswered: 0,
        visualDefects: 0,
        emptyRequiredMeasurements: 0,
        missingRequiredCount: 0
    };
    if (!fd) return res;
    const tpl = AppState.electricalTemplate;
    const areas = (tpl?.areas || []).filter(a => a.topics && a.topics.length > 0);
    (areas[2]?.topics || []).forEach(t => {
        if (t.index === 0) return;
        (t.questions || []).forEach(q => {
            res.visualTotal++;
            const v = String(fd.answers?.[`q_${q.guid}`] || '').trim();
            if (v) {
                res.visualAnswered++;
                if (v === 'Uygun Değil' || v === 'Kısmen Uygun') res.visualDefects++;
            } else {
                res.visualUnanswered++;
            }
        });
    });
    const reqMeasGuids = [ELEC_61_GUIDS.ZX, ELEC_61_GUIDS.ZLN, ELEC_61_GUIDS.V_FF, ELEC_61_GUIDS.V_LN, ELEC_61_GUIDS.V_NPE];
    reqMeasGuids.forEach(g => {
        if (!String(fd.answers?.[`q_${g}`] || '').trim()) res.emptyRequiredMeasurements++;
    });
    const ci = fd.companyInfo || {};
    if (String(insp?.equipment_name || '').trim().length < 3) res.missingRequiredCount++;
    if (!String(ci.reportNo || insp?.report_no || '').trim()) res.missingRequiredCount++;
    if (!String(ci.serialCode || insp?.serial_no || '').trim()) res.missingRequiredCount++;
    return res;
}
window.getElectricalCompletionReport = getElectricalCompletionReport;

function renderElectricalInlineStepFooter() {
    const insp = AppState.currentInspection;
    const fd = AppState.currentFormData;
    if (!insp || !fd) return '';
    const order = [0, 2, 3, 4, 5];
    const labels = { 0: 'Genel', 2: 'Gözle', 3: 'Ölçüm', 4: 'Foto', 5: 'Sonuç' };
    const curId = order.includes(AppState.activeAreaIndex) ? AppState.activeAreaIndex : 0;
    const pos = order.indexOf(curId);
    const prevId = pos > 0 ? order[pos - 1] : null;
    const nextId = pos < order.length - 1 ? order[pos + 1] : null;

    if (prevId === null && nextId === null) return '';

    return `
        <div class="pt-1 pb-2 flex items-center justify-between gap-2">
            ${prevId !== null ? `
                <button type="button" onclick="AppState.showAllAreas=false; AppState.activeAreaIndex=${prevId}; paintInspectionEditorUI(); document.getElementById('pageContent')?.scrollTo({top:0,behavior:'smooth'});"
                    class="h-9 px-3 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-semibold text-xs flex items-center gap-1.5 shrink-0 transition active:scale-95">
                    <i class="fa-solid fa-arrow-left text-[11px]"></i>
                    <span>${labels[prevId]}</span>
                </button>
            ` : `<span></span>`}

            ${nextId !== null ? `
                <button type="button" onclick="AppState.showAllAreas=false; AppState.activeAreaIndex=${nextId}; paintInspectionEditorUI(); document.getElementById('pageContent')?.scrollTo({top:0,behavior:'smooth'});"
                    class="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center gap-1.5 shrink-0 transition active:scale-95">
                    <span>Sonraki Bölüm: ${labels[nextId]}</span>
                    <i class="fa-solid fa-arrow-right text-[11px]"></i>
                </button>
            ` : `<span></span>`}
        </div>
    `;
}
window.renderElectricalInlineStepFooter = renderElectricalInlineStepFooter;

function renderElectrical2201AreaBlock(area, secNum) {

    const areaHeading = getConciseAreaHeading(area);
    const stdApplied = Boolean(AppState.currentFormData?._standard21Applied);
    const comp = area.index === 2 ? getElectricalCompletionReport(AppState.currentInspection, AppState.currentFormData) : null;
    const onlyDefects = Boolean(AppState.visualOnlyDefects);

    return `

        <div class="bg-white rounded-xl border border-slate-300 shadow-xs overflow-hidden">

            <div class="px-3 py-2 bg-slate-200/80 border-b border-slate-300 text-slate-900 flex items-center justify-between gap-2">

                <div class="flex items-center gap-1.5 min-w-0 flex-1">
                    <span class="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold leading-none shrink-0">${secNum}</span>
                    <span class="font-extrabold text-xs uppercase tracking-[0.02em] text-slate-900 truncate">${escapeHtml(areaHeading)}</span>
                    ${comp && comp.visualTotal > 0 ? `<span class="text-[11px] font-semibold text-slate-600 shrink-0 tabular-nums">(${comp.visualAnswered}/${comp.visualTotal})</span>` : ''}
                </div>

                ${area.index === 0 ? (stdApplied ? `
                    <div class="flex items-center gap-1.5 shrink-0">
                        <span class="h-7 px-2 rounded-md bg-slate-100 text-slate-700 border border-slate-300 text-[10px] font-semibold inline-flex items-center gap-1">
                            <i class="fa-solid fa-check text-emerald-600 text-[10px]"></i>
                            <span>Standart uygulandı</span>
                        </span>
                        <button type="button" onclick="resetElectrical2201StandardFieldDefaults()"
                            class="text-[11px] font-semibold text-slate-700 hover:text-rose-700 underline px-1">
                            Sıfırla
                        </button>
                    </div>
                ` : `
                    <button type="button" onclick="applyElectrical2201StandardFieldDefaults()"
                        class="h-8 px-2.5 active:scale-95 font-semibold rounded-lg text-[11px] shrink-0 flex items-center gap-1 border bg-white hover:bg-slate-50 text-slate-800 border-slate-300 transition"
                        title="Boş kalan standart şebeke, frekans, proje ve kontrol nedeni alanlarını tek tıkla doldur">
                        <i class="fa-solid fa-bolt text-slate-600 text-[10px]"></i>
                        <span>Standart Doldur</span>
                    </button>
                `) : ''}

                ${area.index === 2 ? `<button type="button" onclick="markAllVisualChecksSuitable(false)" class="h-8 px-2.5 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-300 font-semibold rounded-lg text-[11px] shrink-0 transition">Tümünü Uygun Yap</button>` : ''}

            </div>

            ${area.index === 2 ? `

                <div class="px-3 py-2 bg-white border-b border-slate-200 space-y-2">

                    <div class="flex items-center gap-1.5">
                        <div class="relative flex-1 min-w-[140px]">

                            <i class="fa-solid fa-magnifying-glass absolute left-2.5 top-2.5 text-slate-500 text-[11px]"></i>

                            <input type="text" id="visualCheckSearchInput" value="${escapeHtml(AppState.visualSearchQuery || '')}"

                                oninput="AppState.visualSearchQuery=this.value; filterVisualCheckQuestionsLive(this.value);"

                                placeholder="Maddelerde ara..."

                                class="w-full h-9 bg-slate-50 border border-slate-300 rounded-lg pl-8 pr-3 text-xs text-slate-900 focus:bg-white focus:border-slate-500 focus:outline-none">

                        </div>
                        <button type="button"
                            onclick="AppState.visualOnlyDefects = !AppState.visualOnlyDefects; paintInspectionEditorUI();"
                            class="h-9 px-2.5 rounded-lg border text-[11px] font-semibold shrink-0 flex items-center gap-1 transition active:scale-95 ${
                                onlyDefects
                                    ? 'bg-rose-600 text-white border-rose-600'
                                    : 'bg-white hover:bg-rose-50 text-slate-700 border-slate-300'
                            }">
                            <i class="fa-solid fa-filter text-[10px]"></i>
                            <span>Kusurlar (${comp ? comp.visualDefects : 0})</span>
                        </button>
                    </div>

                    <div class="text-[11px] font-medium text-slate-600 px-0.5">
                        <span class="text-emerald-700 font-bold">✓</span> Uygun · <span class="text-rose-600 font-bold">✕</span> Kusur · <span class="text-slate-700 font-bold">N</span> Uyg.Yok · <span class="text-amber-700 font-bold">G</span> Görülmedi
                    </div>

                </div>

            ` : ''}

            <div class="${(area.index === 0 || area.index === 2 || area.index === 3) ? 'bg-slate-200/70 space-y-3' : 'p-2.5 space-y-2.5'}">

                ${area.topics.map(topic => renderElectrical2201Topic(area, topic, secNum)).join('')}

            </div>

        </div>

    `;

}



function renderElectrical2201Topic(area, topic, secNum) {

    // 5.1 Pano Adı ve 6.2 Pano Adı alanları üstteki Ekipman Adı kutusuyla otomatik senkron
    if ((area.index === 2 && topic.index === 0) || (area.index === 3 && topic.index === 1)) {
        return '';
    }

    // Resmi Bakanlık PDF'i ile birebir uyumlu numaralandırma:
    let subNum = `${secNum}.${topic.index + 1}`;
    if (area.index === 3) {
        if (topic.index === 0) subNum = '6.0';
        else if (topic.index === 2) subNum = '6.1';
        else if (topic.index === 3) subNum = '6.1';
        else if (topic.index === 4) subNum = '6.2';
        else if (topic.index === 5) subNum = '6.3';
    }

    const tKey = `topic_${area.index}_${topic.index}`;

    if (topic.topicType === 'Table' && topic.tableType === 'FirstRow') {

        return renderDynamicTableTopic(area, topic, subNum, tKey);

    }

    if (topic.topicType === 'Table' && topic.tableType === 'FirstColumn') {

        const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
        const onlyDefects = Boolean(AppState.visualOnlyDefects);
        const photosArr = AppState.currentFormData?.photos || [];

        const rowsHtml = topic.questions.map((q, qIdx) => {

            const qKey = `q_${q.guid}`;

            if (AppState.currentFormData.answers[qKey] === undefined) {

                AppState.currentFormData.answers[qKey] = '';

            }

            const val = AppState.currentFormData.answers[qKey];

            const isDefect = (val === 'Uygun Değil' || val === 'Kısmen Uygun');

            if (onlyDefects && !isDefect) return '';

            const selectedDefect = AppState.currentFormData.itemDefectSelections && AppState.currentFormData.itemDefectSelections[qKey]?.sentence;

            const safeQTitle = escapeForJs(q.question);
            const itemCode = `${subNum}-${letters[qIdx] || (qIdx + 1)}`;
            const linkedPhotoCount = photosArr.filter(p => p && (p.linkedQuestionKey === qKey || p.linkedItemCode === itemCode)).length;

            // Kompakt 40x36px sağa yaslı 4'lü segmented kontrol [✓|✕|N|G]
            const quickBtns = [
                { v: 'Uygun', lbl: '✓', title: 'Uygun', activeCls: 'bg-emerald-600 text-white' },
                { v: 'Uygun Değil', lbl: '✕', title: 'Uygun Değil (Kusur Seç)', activeCls: 'bg-rose-600 text-white' },
                { v: 'Uygulaması Yok', lbl: 'N', title: 'Uygulaması Yok', activeCls: 'bg-slate-700 text-white' },
                { v: 'Görülemedi', lbl: 'G', title: 'Görülemedi', activeCls: 'bg-amber-500 text-slate-950' }
            ].map(b => {
                const isSel = val === b.v;
                return `
                    <button type="button" onclick="handleAnswerChange('${qKey}', '${b.v}', '${safeQTitle}')"
                        title="${b.title}" aria-label="${b.title}"
                        class="w-10 h-9 text-[13px] font-bold flex items-center justify-center transition ${
                            isSel ? b.activeCls : 'bg-white hover:bg-slate-50 text-slate-700'
                        }">
                        ${b.lbl}
                    </button>
                `;
            }).join('');

            return `

                <div data-visual-row="1" data-visual-defect="${isDefect ? '1' : '0'}" data-visual-q-title="${escapeHtml(q.question)}" data-visual-code="${escapeHtml(itemCode)}" class="border-b border-slate-200 last:border-b-0 ${isDefect ? 'bg-rose-50/45' : ''}">

                    <div class="px-3 py-2 flex items-center justify-between gap-2.5 text-xs">

                        <div class="min-w-0 flex-1 text-slate-900 leading-snug">

                            <span class="font-bold text-slate-600 mr-1">${letters[qIdx] || (qIdx + 1)}.</span>${q.question}

                        </div>

                        <div class="inline-flex rounded-lg border border-slate-300 overflow-hidden divide-x divide-slate-200 shrink-0 bg-white">
                            ${quickBtns}
                        </div>

                    </div>

                    ${isDefect ? `

                        <div class="mx-3 mb-2.5 p-2 rounded-lg bg-rose-50/90 border border-rose-200 text-rose-900 text-xs space-y-1.5">

                            <div class="font-medium text-rose-900 text-[11px] leading-snug">${selectedDefect || 'Uygunsuzluk cümlesi seçilmedi'}</div>

                            <div class="flex items-center justify-end gap-1.5 flex-wrap">
                                <button type="button" onclick="openDefectPhotoAttachPicker('${qKey}', '${escapeForJs(itemCode)}', '${safeQTitle}')"
                                    class="h-8 px-2.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-md font-semibold text-[11px] inline-flex items-center gap-1 transition">
                                    <i class="fa-solid fa-camera text-slate-600 text-[10px]"></i>
                                    <span>${linkedPhotoCount > 0 ? `Fotoğraf (${linkedPhotoCount})` : 'Fotoğraf ekle'}</span>
                                </button>
                                <button type="button" onclick="openItemDefectPickerModal('${qKey}', '${safeQTitle}', 'answer')"
                                    class="h-8 px-2.5 bg-white hover:bg-rose-100 text-rose-700 border border-rose-300 rounded-md font-semibold text-[11px] shrink-0 transition">
                                    ${selectedDefect ? 'Değiştir' : 'Seç'}
                                </button>
                            </div>

                        </div>

                    ` : ''}

                </div>

            `;

        }).join('');

        if (onlyDefects && !rowsHtml.trim()) return '';

        const topicHead = getConciseTopicHeading(subNum, topic.name);

        return `

            <div class="bg-white border-y border-slate-300/90 first:border-t-0 last:border-b-0">

                <div class="px-3 py-2 bg-slate-100 border-b border-slate-300/80 flex items-start gap-2">

                    <span class="px-1.5 py-0.5 mt-0.5 rounded bg-white border border-slate-300 text-slate-800 font-mono text-[10px] font-bold leading-none shrink-0">${subNum}</span>
                    <div class="min-w-0 flex-1">
                        <div class="font-bold text-xs text-slate-900 uppercase tracking-wide leading-snug">${escapeHtml(topicHead.title)}</div>
                        ${topicHead.subtitle ? `<div class="text-[10px] text-slate-600 leading-snug mt-0.5">${escapeHtml(topicHead.subtitle)}</div>` : ''}
                    </div>

                </div>

                <div>${rowsHtml}</div>

            </div>

        `;

    }

    const isFlatListTopic = (area.index === 0 && (topic.index === 0 || topic.index === 1)) || (area.index === 3 && (topic.index === 0 || topic.index === 2));

    let questionsHtml = '';
    if (isFlatListTopic) {
        const isShortNumericQ = (q) => {
            if (!q || q.type === 'MultipleChoice' || q.type === 'YesNo') return false;
            const chipGuids = [
                ELEC_21_GUIDS.GRID_VOLTAGE, ELEC_21_GUIDS.SUPPLY_VOLTAGE_KV,
                ELEC_21_GUIDS.MAIN_BREAKER_TYPE, ELEC_21_GUIDS.MAIN_BREAKER_IN,
                ELEC_21_GUIDS.MAIN_RCD_IN, ELEC_21_GUIDS.MAIN_RCD_TRIP_MA, ELEC_21_GUIDS.MAIN_RCD_TRIP_MS
            ];
            if (chipGuids.includes(q.guid)) return false;
            const txt = (q.question || '').toLowerCase();
            if (txt.includes('kullanım amacı') || txt.includes('enerji sağlayan')) return false;
            return true;
        };
        const rendered = [];
        for (let i = 0; i < topic.questions.length; i++) {
            const curQ = topic.questions[i];
            const nextQ = topic.questions[i + 1];
            if (isShortNumericQ(curQ) && isShortNumericQ(nextQ)) {
                rendered.push(`
                    <div class="grid grid-cols-2 divide-x divide-slate-200">
                        ${renderElectrical2201QuestionInput(curQ, area.index, topic.index, true)}
                        ${renderElectrical2201QuestionInput(nextQ, area.index, topic.index, true)}
                    </div>
                `);
                i++;
            } else {
                rendered.push(renderElectrical2201QuestionInput(curQ, area.index, topic.index, true));
            }
        }
        questionsHtml = rendered.join('');
    } else {
        questionsHtml = topic.questions.map(q => renderElectrical2201QuestionInput(q, area.index, topic.index, false)).join('');
    }

    const topicHeaderTitle = (area.index === 3 && topic.index === 3)
        ? 'Linye Ölçüm ve Test Tablosu'
        : topic.name;

    if (isFlatListTopic) {
        const flatHead = getConciseTopicHeading(subNum, topicHeaderTitle);
        return `
            <div class="bg-white border-y border-slate-300/90 first:border-t-0 last:border-b-0">
                <div class="px-3 py-2 bg-slate-100 border-b border-slate-300/80 flex items-start gap-2">
                    <span class="px-1.5 py-0.5 mt-0.5 rounded bg-white border border-slate-300 text-slate-800 font-mono text-[10px] font-bold leading-none shrink-0">${subNum}</span>
                    <div class="min-w-0 flex-1">
                        <div class="font-bold text-xs text-slate-900 uppercase tracking-wide leading-snug">${escapeHtml(flatHead.title)}</div>
                        ${flatHead.subtitle ? `<div class="text-[10px] text-slate-600 leading-snug mt-0.5">${escapeHtml(flatHead.subtitle)}</div>` : ''}
                    </div>
                </div>
                <div class="divide-y divide-slate-200">
                    ${questionsHtml}
                </div>
            </div>
        `;
    }

    const colCount = Number(topic.columnCount) || 3;
    const gridCls = colCount === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2';

    return `

        <div class="border border-slate-300/90 rounded-xl overflow-hidden bg-white">

            <div class="px-3 py-1.5 bg-slate-100 border-b border-slate-300/80 font-bold text-[11px] text-slate-800">

                ${topicHeaderTitle}

            </div>

            <div class="p-2.5 grid ${gridCls} gap-2">

                ${questionsHtml}

            </div>

        </div>

    `;

}



// Empty defaults so reports start completely blank

const SAMPLE_PDF_DEFAULTS = {};



function renderElectrical2201QuestionInput(q, areaIdx, topicIdx, isFlatRow = false) {

    const fd = AppState.currentFormData;

    const qKey = `q_${q.guid}`;

    const qTitle = q.question || '';
    const cleanTitle = qTitle.replace(/^Tespit edilen bilgiler\s*\([^)]*\)\s*-\s*/i, '').trim();
    const safeQTitle = escapeForJs(qTitle);

    let val = fd.answers[qKey];

    if (val === undefined) {

        val = '';

        fd.answers[qKey] = val;

    }

    if (q.type === 'YesNo') {

        const isDefect = (val === 'Uygun Değil' || val === 'Kısmen Uygun');
        const selectedDefect = fd.itemDefectSelections && fd.itemDefectSelections[qKey]?.sentence;

        const quickBtns = [
            { v: 'Uygun', lbl: '✓', activeCls: 'bg-emerald-600 text-white' },
            { v: 'Uygun Değil', lbl: '✕', activeCls: 'bg-rose-600 text-white' },
            { v: 'Uygulaması Yok', lbl: 'N', activeCls: 'bg-slate-700 text-white' },
            { v: 'Görülemedi', lbl: 'G', activeCls: 'bg-amber-500 text-slate-950' }
        ].map(b => `
            <button type="button" onclick="handleAnswerChange('${qKey}', '${b.v}', '${safeQTitle}')"
                class="w-8 h-8 text-[11px] font-bold flex items-center justify-center transition ${
                    val === b.v ? b.activeCls : 'bg-white hover:bg-slate-50 text-slate-500'
                }">${b.lbl}</button>
        `).join('');

        return `

            <div class="${isFlatRow ? 'px-3 py-2' : 'p-2.5 rounded-lg border border-slate-200 bg-white'} ${isDefect ? 'bg-rose-50/45' : ''} space-y-1.5">

                <div class="flex items-center justify-between gap-2">

                    <label class="text-xs font-semibold text-slate-800 leading-snug">${cleanTitle}</label>

                    <div class="inline-flex rounded-lg border border-slate-300 overflow-hidden divide-x divide-slate-200 shrink-0 bg-white">${quickBtns}</div>

                </div>

                ${isDefect ? `

                    <div class="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center justify-between gap-2">

                        <span class="font-medium text-rose-900 text-[11px] leading-snug min-w-0 flex-1">${selectedDefect || 'Uygunsuzluk cümlesi seçilmedi'}</span>

                        <button type="button" onclick="openItemDefectPickerModal('${qKey}', '${safeQTitle}', 'answer')"

                            class="h-6 px-2 bg-white hover:bg-rose-100 text-rose-700 border border-rose-300 rounded-md font-semibold text-[10px] shrink-0 transition">

                            ${selectedDefect ? 'Değiştir' : 'Seç'}

                        </button>

                    </div>

                ` : ''}

            </div>

        `;

    }

    if (q.type === 'MultipleChoice' && Array.isArray(q.options) && q.options.length > 0) {

        const is22ProtectionItem = (areaIdx === 0 && topicIdx === 1 && q.options.includes('Uygunsuz'));
        // Kutupluluğu olan sorular: iyi cevap yeşil (#059669), kusur cevabı kırmızı (#DC2626), nötr seçimler koyu slate (#0F172A)
        const ELEC_POLARITY_MAP = {
            [ELEC_21_GUIDS.HAS_PROJECT]: { good: ['var'], bad: ['yok'] },
            [ELEC_21_GUIDS.HAS_SINGLE_LINE]: { good: ['var'], bad: ['yok'] },
            'b5b1fe8c-0b83-4727-8d53-3064990806ce': { good: ['yok'], bad: ['var'] }, // Kapsamlı değişiklik (>%20)
            'ddb49ead-c7b4-42b9-b449-0cc456ce6fbc': { good: ['evet'], bad: ['hayır'] }, // DKD kullanılmış mı?
            'ac00a719-779a-4eed-a17c-153d5d1c2342': { good: ['var'], bad: ['yok'] } // Önceki periyodik kontrol etiketi
        };
        const polarity = is22ProtectionItem
            ? { good: ['var', 'uygun'], bad: ['uygunsuz', 'uygun değil'] }
            : (ELEC_POLARITY_MAP[q.guid] || null);
        const valLower = String(val || '').trim().toLowerCase();
        const isDangerSelected = Boolean(polarity && polarity.bad.includes(valLower));
        const wrapCls = isFlatRow
            ? `px-3 py-2.5 ${isDangerSelected ? 'bg-rose-50/45' : ''}`
            : `p-2.5 rounded-lg border ${isDangerSelected ? 'border-rose-300 bg-rose-50/45' : 'border-slate-200 bg-white'}`;

        // 2.1 Şebeke Tipi -> Tek satır 6'lı kompakt şerit
        if (q.guid === ELEC_21_GUIDS.NETWORK_TYPE) {
            const opts = ['TT', 'TN-S', 'TN', 'TN-CS', 'TN-C', 'IT'];
            return `
                <div class="${wrapCls} space-y-1.5">
                    <label class="block text-[11px] font-semibold text-slate-800 leading-snug">${cleanTitle}</label>
                    <div class="grid grid-cols-6 gap-1">
                        ${opts.map(opt => {
                            const isSel = String(val || '').toLowerCase() === opt.toLowerCase();
                            return `
                                <button type="button" onclick="handleAnswerChange('${qKey}', '${escapeForJs(opt)}', '${safeQTitle}')"
                                    class="h-8 rounded-md border text-[11px] font-semibold text-center whitespace-nowrap transition active:scale-95 ${
                                        isSel ? 'bg-slate-900 text-white border-slate-900' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                                    }">${escapeHtml(opt)}</button>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        }

        // 2.1 Topraklayıcı Tipi
        if (q.guid === ELEC_21_GUIDS.GROUNDER_TYPE) {
            const opts = ['Temel', 'Yüzeysel', 'Ring', 'Derin', 'Belirlenemedi'];
            return `
                <div class="${wrapCls} space-y-1.5">
                    <label class="block text-[11px] font-semibold text-slate-800 leading-snug">${cleanTitle}</label>
                    <div class="flex flex-wrap gap-1">
                        ${opts.map(opt => {
                            const isSel = String(val || '').toLowerCase() === opt.toLowerCase();
                            return `
                                <button type="button" onclick="handleAnswerChange('${qKey}', '${escapeForJs(opt)}', '${safeQTitle}')"
                                    class="h-8 px-2.5 rounded-md border text-[11px] font-semibold whitespace-nowrap transition active:scale-95 ${
                                        isSel ? 'bg-slate-900 text-white border-slate-900' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                                    }">${escapeHtml(opt)}</button>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        }

        const pillOptions = is22ProtectionItem ? ['Var', 'Yok', 'Uygunsuz'] : q.options;

        // İkili (Var/Yok, Evet/Hayır) veya 2.2 3'lü sorular -> Tek satırda kompakt inline segmented!
        if (pillOptions.length === 2 || is22ProtectionItem) {
            const pillsHtml = pillOptions.map(opt => {
                const optLower = String(opt || '').trim().toLowerCase();
                const isSel = (valLower === optLower)
                    || (is22ProtectionItem && opt === 'Var' && val === 'Uygun');
                let activeCls = 'bg-slate-900 text-white';
                if (polarity) {
                    if (polarity.bad.includes(optLower)) activeCls = 'bg-rose-600 text-white';
                    else if (polarity.good.includes(optLower)) activeCls = 'bg-emerald-600 text-white';
                }
                const shortOpt = opt === 'Periyodik Kontrol' ? 'Periyodik' : (opt === 'İlk Kontrol' ? 'İlk' : opt);
                return `
                    <button type="button" onclick="handleAnswerChange('${qKey}', '${escapeForJs(opt)}', '${safeQTitle}')"
                        class="h-8 px-2.5 text-[11px] font-semibold whitespace-nowrap transition ${
                            isSel ? activeCls : 'bg-white hover:bg-slate-50 text-slate-700'
                        }">
                        ${escapeHtml(shortOpt)}
                    </button>
                `;
            }).join('');

            return `
                <div class="${wrapCls} flex items-center justify-between gap-2">
                    <label class="text-xs font-semibold text-slate-800 leading-snug min-w-0 flex-1">${cleanTitle}</label>
                    <div class="inline-flex rounded-lg border border-slate-300 overflow-hidden divide-x divide-slate-200 shrink-0 bg-white">
                        ${pillsHtml}
                    </div>
                </div>
            `;
        }

        if (pillOptions.length <= 8) {
            const pillsHtml = pillOptions.map(opt => {
                const isSel = (String(val || '').toLowerCase() === String(opt || '').toLowerCase());
                return `
                    <button type="button" onclick="handleAnswerChange('${qKey}', '${escapeForJs(opt)}', '${safeQTitle}')"
                        class="h-8 px-2.5 rounded-md border text-[11px] font-semibold text-center whitespace-nowrap transition active:scale-95 ${
                            isSel ? 'bg-slate-900 text-white border-slate-900' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                        }">
                        ${escapeHtml(opt)}
                    </button>
                `;
            }).join('');

            return `
                <div class="${wrapCls} space-y-1.5">
                    <label class="block text-[11px] font-semibold text-slate-800 leading-snug">${cleanTitle}</label>
                    <div class="flex flex-wrap gap-1">
                        ${pillsHtml}
                    </div>
                </div>
            `;
        }

        const hasValInOpts = !val || q.options.includes(val);
        const optsList = hasValInOpts ? q.options : [...q.options, val];
        const opts = optsList.map(o => `<option value="${escapeHtml(o)}" ${val === o ? 'selected' : ''}>${escapeHtml(o)}</option>`).join('');

        return `

            <div class="${wrapCls} space-y-1">

                <label class="block text-[11px] font-semibold text-slate-800 leading-snug">${cleanTitle}</label>

                <select onchange="handleAnswerChange('${qKey}', this.value, '${safeQTitle}')"

                    class="w-full h-8 border border-slate-300 rounded-lg px-2.5 text-xs bg-white text-slate-900 font-medium focus:border-slate-500 focus:outline-none">

                    <option value="">Seçiniz...</option>

                    ${opts}

                </select>

            </div>

        `;

    }

    // 2.1 Hızlı Seçenekli Metin Alanları (Chip + "Diğer..." deseni: aynı değer iki kez gösterilmez)
    const renderSelectableTextCard = (chips, opts = {}) => {
        let chipsList = Array.isArray(chips) ? chips : [];
        if (opts.twoTier && Array.isArray(opts.topRow) && Array.isArray(opts.bottomRow)) {
            chipsList = [...opts.topRow, ...opts.bottomRow];
        }
        const isDisabled = Boolean(opts.disabled);
        const valTrim = String(val || '').trim();
        const valInChips = chipsList.some(c => String(c).trim().toLowerCase() === valTrim.toLowerCase());
        const isCustomOpen = Boolean(AppState.customInputOpen && AppState.customInputOpen[qKey]);
        const showCustomInput = isDisabled || chipsList.length === 0 || isCustomOpen || (Boolean(valTrim) && !valInChips);
        const isNumericDisplay = !valTrim || (/^[0-9.,/\s]+$/.test(valTrim) && /[0-9]/.test(valTrim));
        const showUnit = Boolean(opts.unit) && isNumericDisplay && !isDisabled;

        const chipsBlockHtml = chipsList.length > 0 && !isDisabled ? `
            <div class="flex flex-wrap items-center gap-1">
                ${chipsList.map(opt => {
                    const isSel = !isCustomOpen && valTrim.toLowerCase() === String(opt).trim().toLowerCase();
                    return `
                        <button type="button" onclick="if(AppState.customInputOpen) delete AppState.customInputOpen['${qKey}']; handleAnswerChange('${qKey}', '${escapeForJs(opt)}', '${safeQTitle}')"
                            class="h-8 px-2.5 rounded-md border text-[11px] font-semibold whitespace-nowrap transition active:scale-95 ${
                                isSel
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-slate-100/80 hover:bg-slate-200/70 text-slate-700 border-slate-300/80'
                            }">
                            ${escapeHtml(opt)}
                        </button>
                    `;
                }).join('')}
                <button type="button"
                    onclick="if(!AppState.customInputOpen) AppState.customInputOpen={}; AppState.customInputOpen['${qKey}']=${showCustomInput && isCustomOpen ? 'false' : 'true'}; paintInspectionEditorUI(); setTimeout(()=>{ document.querySelector('[data-qkey=&quot;${qKey}&quot;]')?.focus(); }, 40);"
                    class="h-8 px-2.5 rounded-md border text-[11px] font-semibold whitespace-nowrap transition active:scale-95 ${
                        (isCustomOpen || (Boolean(valTrim) && !valInChips))
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white hover:bg-slate-100 text-slate-700 border-dashed border-slate-400'
                    }">
                    Diğer…
                </button>
            </div>
        ` : '';

        const unitTagHtml = showUnit
            ? `<span class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-600 pointer-events-none select-none">${escapeHtml(opts.unit)}</span>`
            : '';

        return `
            <div class="${isFlatRow ? 'px-3 py-2.5' : 'p-2.5 rounded-lg border border-slate-200 bg-white'} ${isDisabled ? 'bg-slate-50/80' : ''} space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                    <label class="block text-[11px] font-semibold ${isDisabled ? 'text-slate-600' : 'text-slate-800'} leading-snug">${cleanTitle}</label>
                    <div class="flex items-center gap-1.5 shrink-0">
                        ${opts.memoryBadge ? `<span class="px-1.5 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 text-[9px] font-semibold">İş Emri Hafızası</span>` : ''}
                        ${opts.disabledHint ? `<span class="text-[10px] font-semibold text-slate-600">${escapeHtml(opts.disabledHint)}</span>` : ''}
                    </div>
                </div>
                ${chipsBlockHtml}
                ${showCustomInput ? `
                    <div class="relative">
                        <input type="text" data-qkey="${qKey}" value="${String(val || '').replace(/"/g, '&quot;')}"
                            ${isDisabled ? 'disabled' : ''}
                            oninput="handleAnswerInput('${qKey}', this.value)"
                            placeholder="${escapeHtml(opts.placeholder || 'Değer yazın...')}"
                            class="w-full h-8 border rounded-lg px-2.5 ${showUnit ? 'pr-12' : ''} text-xs font-semibold focus:outline-none ${
                                isDisabled
                                    ? 'border-slate-200 bg-slate-100 text-slate-600 cursor-not-allowed'
                                    : 'border-slate-300 bg-slate-50/70 focus:bg-white text-slate-900 focus:border-slate-500'
                            }">
                        ${unitTagHtml}
                    </div>
                ` : ''}
            </div>
        `;
    };

    if (q.guid === ELEC_21_GUIDS.LAST_CONTROL_DATE) {
        if (!AppState.lastControlDateMode) AppState.lastControlDateMode = {};
        const rawDate = String(val || '').trim();
        const looksYearOnly = /^\d{4}$/.test(rawDate);
        if (AppState.lastControlDateMode[qKey] === undefined) {
            AppState.lastControlDateMode[qKey] = looksYearOnly ? 'year' : 'date';
        }
        const mode = AppState.lastControlDateMode[qKey];
        let isoVal = '';
        if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
            isoVal = rawDate;
        } else if (/^\d{2}\.\d{2}\.\d{4}$/.test(rawDate)) {
            const parts = rawDate.split('.');
            isoVal = `${parts[2]}-${parts[1]}-${parts[0]}`;
        }
        return `
            <div class="${isFlatRow ? 'px-3 py-2.5' : 'p-2.5 rounded-lg border border-slate-200 bg-white'} space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                    <label class="block text-[11px] font-semibold text-slate-800 leading-snug">${cleanTitle}</label>
                    <button type="button"
                        onclick="if(!AppState.lastControlDateMode) AppState.lastControlDateMode={}; AppState.lastControlDateMode['${qKey}']='${mode === 'year' ? 'date' : 'year'}'; paintInspectionEditorUI();"
                        class="h-6 px-2 rounded-md border text-[10px] font-semibold transition ${
                            mode === 'year'
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                        }">
                        ${mode === 'year' ? 'Tam tarih seç' : 'Sadece yıl'}
                    </button>
                </div>
                ${mode === 'year' ? `
                    <input type="text" inputmode="numeric" maxlength="4" data-qkey="${qKey}"
                        value="${escapeHtml(rawDate)}"
                        oninput="handleAnswerInput('${qKey}', this.value)"
                        placeholder="Örn: 2025"
                        class="w-full h-8 border border-slate-300 bg-slate-50/70 focus:bg-white rounded-lg px-2.5 text-xs font-semibold text-slate-900 focus:border-slate-500 focus:outline-none">
                ` : `
                    <input type="date" data-qkey="${qKey}"
                        value="${escapeHtml(isoVal)}"
                        onchange="const v=this.value; const fmt=v && /^\\d{4}-\\d{2}-\\d{2}$/.test(v) ? v.split('-').reverse().join('.') : v; handleAnswerChange('${qKey}', fmt, '${safeQTitle}', true);"
                        class="w-full h-8 border border-slate-300 bg-slate-50/70 focus:bg-white rounded-lg px-2.5 text-xs font-semibold text-slate-900 focus:border-slate-500 focus:outline-none">
                `}
            </div>
        `;
    }

    if (q.guid === ELEC_21_GUIDS.GRID_VOLTAGE) {
        return renderSelectableTextCard(['230/400', '400', '230', '400/690'], { placeholder: '230/400', unit: 'V' });
    }

    if (q.guid === ELEC_21_GUIDS.SUPPLY_VOLTAGE_KV) {
        return renderSelectableTextCard(['0,4/0,23', '0,4', '0,23', '15,8', '31,5', '34,5'], { placeholder: '0,4', unit: 'kV' });
    }

    if (q.guid === ELEC_21_GUIDS.MAIN_BREAKER_TYPE) {
        return renderSelectableTextCard(null, {
            twoTier: true,
            topRow: ['Termik-Manyetik Şalter'],
            bottomRow: ['C Tipi Sigorta', 'D Tipi Sigorta', 'B Tipi Sigorta'],
            placeholder: 'Tip seçin veya yazın...'
        });
    }

    if (q.guid === ELEC_21_GUIDS.MAIN_BREAKER_IN) {
        return renderSelectableTextCard(['32', '40', '63', '80', '100', '125', '160', '250', '400', '630'], { placeholder: 'Nominal akım', unit: 'A' });
    }

    if (q.guid === ELEC_21_GUIDS.MAIN_RCD_IN) {
        return renderSelectableTextCard(['Toroid', '40', '63', '100', '125', '-'], { placeholder: 'Toroid veya 63', unit: 'A' });
    }

    const isMainRcdAbsent = String(fd.answers?.[`q_${ELEC_21_GUIDS.MAIN_RCD_IN}`] || '').trim() === '-';

    if (q.guid === ELEC_21_GUIDS.MAIN_RCD_TRIP_MA) {
        const woId = AppState.currentInspection?.work_order_id || AppState.currentWorkOrder?.id;
        const woMem = WorkOrderRcdMemoryManager.get(woId);
        const mergedMa = [...new Set([...(woMem.historyCurrentMa || []), '30', '300', '500', '1000'])];
        if (isMainRcdAbsent && val !== '-') {
            val = '-';
            fd.answers[qKey] = '-';
        }
        return renderSelectableTextCard(mergedMa, {
            placeholder: 'Açma akımı',
            unit: 'mA',
            disabled: isMainRcdAbsent,
            disabledHint: isMainRcdAbsent ? 'Ana RCD yok' : '',
            memoryBadge: !isMainRcdAbsent && Boolean(woMem.tripCurrentMa)
        });
    }

    if (q.guid === ELEC_21_GUIDS.MAIN_RCD_TRIP_MS) {
        const woId = AppState.currentInspection?.work_order_id || AppState.currentWorkOrder?.id;
        const woMem = WorkOrderRcdMemoryManager.get(woId);
        const mergedMs = [...new Set([...(woMem.historyTimeMs || []), '25', '40', '150', '300'])];
        if (isMainRcdAbsent && val !== '-') {
            val = '-';
            fd.answers[qKey] = '-';
        }
        return renderSelectableTextCard(mergedMs, {
            placeholder: 'Açma zamanı',
            unit: 'ms',
            disabled: isMainRcdAbsent,
            disabledHint: isMainRcdAbsent ? 'Ana RCD yok' : '',
            memoryBadge: !isMainRcdAbsent && Boolean(woMem.tripTimeMs)
        });
    }

    const isVFF = q.guid === ELEC_61_GUIDS.V_FF;
    const isVLN = q.guid === ELEC_61_GUIDS.V_LN;
    const isVNPE = q.guid === ELEC_61_GUIDS.V_NPE;
    const isIk3 = q.guid === ELEC_61_GUIDS.IK3;
    const isDkdKa = q.guid === ELEC_61_GUIDS.DKD_KA;
    const dkdTipVal = String(fd.answers?.[`q_${ELEC_61_GUIDS.DKD_TIP}`] || '').trim();
    const isDkdDisabled = isDkdKa && (dkdTipVal === 'Mevcut Değil' || dkdTipVal === '');
    if (isDkdDisabled && val !== 'Yok') {
        val = 'Yok';
        fd.answers[qKey] = 'Yok';
    }

    if (isIk3 && !(AppState._unlockComputedIk3)) {
        return `
            <div class="${isFlatRow ? 'px-3 py-2.5' : 'p-2.5 rounded-lg border border-slate-200 bg-white'} flex flex-col justify-between">
                <div class="flex items-center justify-between gap-1.5 mb-1">
                    <label class="block text-[11px] font-semibold text-slate-800 leading-snug">${cleanTitle}</label>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300 text-[10px] font-semibold inline-flex items-center gap-1">
                            <span class="font-serif italic font-bold">ƒ</span>
                            <span>otomatik</span>
                        </span>
                        <button type="button" onclick="AppState._unlockComputedIk3=true; paintInspectionEditorUI();"
                            class="text-[10px] font-semibold text-slate-600 hover:text-slate-900 underline">
                            Elle gir
                        </button>
                    </div>
                </div>
                <div class="w-full h-8 px-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-between">
                    <span data-qkey="${qKey}">${escapeHtml(String(val || '-'))}</span>
                    <span class="text-[10px] font-semibold text-slate-600">kA</span>
                </div>
            </div>
        `;
    }

    const is61XField = ELECTRICAL_61_X_DEFECTS.some(d => d.guid === q.guid);
    const isMarkedX = !isDkdDisabled && is61XField && isElectricalMarkedX(val);

    // Aralık dışı ölçüm değerlendirmesi
    let rangeWarning = '';
    let rangeSeverity = '';
    const numVal = parseElectricalNumber(val);
    if (!isMarkedX && Number.isFinite(numVal)) {
        if (isVFF && (numVal < 360 || numVal > 440)) {
            rangeSeverity = 'error';
            rangeWarning = 'Aralık dışı (normal: 360–440 V, önerilen: 393–397 V)';
        } else if (isVFF && (numVal < 380 || numVal > 420)) {
            rangeSeverity = 'warn';
            rangeWarning = 'Önerilen aralık dışında (380–420 V)';
        } else if (isVLN && (numVal < 207 || numVal > 253)) {
            rangeSeverity = 'error';
            rangeWarning = 'Aralık dışı (normal: 207–253 V)';
        } else if (isVNPE && numVal > 1.5) {
            rangeSeverity = 'error';
            rangeWarning = 'Sınır değer aşıldı (N-PE ≤ 1,5 V olmalı)';
        }
    }

    const xInputCls = isDkdDisabled
        ? 'border-slate-200 bg-slate-100 text-slate-600 font-medium cursor-not-allowed'
        : (isMarkedX || rangeSeverity === 'error')
            ? 'border-rose-500 bg-rose-50/60 text-rose-800 font-bold'
            : rangeSeverity === 'warn'
                ? 'border-amber-500 bg-amber-50/60 text-amber-900 font-bold'
                : 'border-slate-300 bg-slate-50/70 focus:bg-white font-semibold text-slate-900';

    return `

        <div class="${isFlatRow ? 'px-3 py-2.5' : 'p-2.5 rounded-lg border border-slate-200 bg-white'} ${(isMarkedX || rangeSeverity === 'error') ? 'bg-rose-50/45' : ''} ${isDkdDisabled ? 'bg-slate-50/80' : ''} flex flex-col justify-between">

            <div class="flex items-center justify-between gap-1.5 mb-1">
                <label class="block text-[11px] font-semibold ${isDkdDisabled ? 'text-slate-600' : 'text-slate-800'} leading-snug">${cleanTitle}</label>
                ${isVFF ? `<button type="button" onclick="randomizeElectrical61Voltage()" class="h-5 px-1.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-[10px] font-semibold shrink-0 transition" title="393-397 V arası rastgele seç">393-397</button>` : ''}
                ${isDkdDisabled ? `<span class="text-[10px] font-semibold text-slate-600 shrink-0">DKD yok</span>` : ''}
                ${isIk3 ? `<button type="button" onclick="AppState._unlockComputedIk3=false; syncElectrical61AutoCalculations(AppState.currentFormData); paintInspectionEditorUI();" class="text-[10px] font-semibold text-slate-600 underline shrink-0">Otomatiğe dön</button>` : ''}
            </div>

            <input type="text" data-qkey="${qKey}" value="${String(val || '').replace(/"/g, '&quot;')}"
                ${isDkdDisabled ? 'disabled' : ''}

                oninput="handleAnswerInput('${qKey}', this.value)"
                onblur="if(${isVFF || isVLN || isVNPE}) paintInspectionEditorUI();"

                placeholder=""

                class="w-full h-8 border ${xInputCls} rounded-lg px-2.5 text-xs focus:border-slate-500 focus:outline-none">

            ${rangeWarning ? `
                <div class="mt-1 text-[10px] font-semibold flex items-center gap-1 ${rangeSeverity === 'error' ? 'text-rose-700' : 'text-amber-700'}">
                    <i class="fa-solid fa-triangle-exclamation text-[9px] shrink-0"></i>
                    <span>${escapeHtml(rangeWarning)}</span>
                </div>
            ` : ''}

        </div>

    `;

}



// Short, compact abbreviations for Section 6.1 Linye Tablosu

function getShortTopicQuestionLabel(areaIdx, topicIdx, questionText) {

    const q = questionText || '';

    if (areaIdx === 3 && topicIdx === 3) {

        if (q.includes('Pano/Tablo')) return 'Pano / Linye Tanımı';

        if (q.includes('Açma eğrisi')) return 'Açma Eğrisi (B / C / D)';

        if (q.includes('Kutup sayısı')) return 'Kutup Sayısı';

        if (q.includes('Nominal akımı In')) return 'Nominal Akım In (A)';

        if (q.includes('Icu')) return 'Kesme Kapasitesi Icu (kA)';

        if (q.includes('Faz kesiti')) return 'Faz Kesiti (mm²)';

        if (q.includes('N/PEN')) return 'N / PEN Kesiti (mm²)';

        if (q.includes('PE Koruma')) return 'PE Koruma Kesiti (mm²)';

        if (q.includes('Ib')) return 'İşletme Akımı Ib (A)';

        if (q.includes('Iz')) return 'İletken Akımı Iz (A)';

        if (q.includes('IΔ')) return 'RCD Açma Akımı IΔ (mA)';

        if (q.includes('TΔ')) return 'RCD Açma Süresi TΔ (ms)';

        if (q.includes('Değerlendirme') || q.includes('Sonuç')) return 'Sonuç';

    }

    return q;

}

const STANDARD_CABLE_IZ_MAP = {
    '1,5': { pe: '1,5', iz: '19,5' },
    '1.5': { pe: '1,5', iz: '19,5' },
    '2,5': { pe: '2,5', iz: '27' },
    '2.5': { pe: '2,5', iz: '27' },
    '4':   { pe: '4',   iz: '36' },
    '6':   { pe: '6',   iz: '46' },
    '10':  { pe: '10',  iz: '63' },
    '16':  { pe: '16',  iz: '85' },
    '25':  { pe: '16',  iz: '112' },
    '35':  { pe: '16',  iz: '138' },
    '50':  { pe: '25',  iz: '168' },
    '70':  { pe: '35',  iz: '213' },
    '95':  { pe: '50',  iz: '258' },
    '120': { pe: '70',  iz: '299' }
};

const QUICK_LINYE_PRESETS = [
    { label: 'B10 (1,5mm²)', curve: 'B', poles: '1', inAmp: '10', icu: '6', phase: '1,5', npen: '1,5', pe: '1,5', ib: '8', iz: '19,5', rcdI: '30', rcdT: '25' },
    { label: 'B16 (2,5mm²)', curve: 'B', poles: '1', inAmp: '16', icu: '6', phase: '2,5', npen: '2,5', pe: '2,5', ib: '12', iz: '27', rcdI: '30', rcdT: '25' },
    { label: 'C16 (2,5mm²)', curve: 'C', poles: '1', inAmp: '16', icu: '6', phase: '2,5', npen: '2,5', pe: '2,5', ib: '12', iz: '27', rcdI: '30', rcdT: '25' },
    { label: 'C20 (4mm²)',   curve: 'C', poles: '1', inAmp: '20', icu: '6', phase: '4',   npen: '4',   pe: '4',   ib: '16', iz: '36', rcdI: '30', rcdT: '25' },
    { label: 'C25 (4mm²)',   curve: 'C', poles: '1', inAmp: '25', icu: '6', phase: '4',   npen: '4',   pe: '4',   ib: '20', iz: '36', rcdI: '30', rcdT: '25' },
    { label: 'C32 (6mm²)',   curve: 'C', poles: '1', inAmp: '32', icu: '6', phase: '6',   npen: '6',   pe: '6',   ib: '25', iz: '46', rcdI: '30', rcdT: '25' },
    { label: '3P C25 (4mm²)', curve: 'C', poles: '3', inAmp: '25', icu: '10', phase: '4',  npen: '4',   pe: '4',   ib: '20', iz: '36', rcdI: '30', rcdT: '25' },
    { label: '3P C32 (6mm²)', curve: 'C', poles: '3', inAmp: '32', icu: '10', phase: '6',  npen: '6',   pe: '6',   ib: '26', iz: '46', rcdI: '30', rcdT: '25' },
    { label: '3P C40 (10mm²)', curve: 'C', poles: '3', inAmp: '40', icu: '10', phase: '10', npen: '10', pe: '10',  ib: '32', iz: '63', rcdI: '300', rcdT: '35' },
    { label: '3P C63 (16mm²)', curve: 'C', poles: '3', inAmp: '63', icu: '10', phase: '16', npen: '16', pe: '16',  ib: '50', iz: '85', rcdI: '300', rcdT: '35' },
    { label: '3P C100 (35mm²)', curve: 'C', poles: '3', inAmp: '100', icu: '25', phase: '35', npen: '35', pe: '16', ib: '80', iz: '138', rcdI: '300', rcdT: '35' }
];

function applyQuickLinyePreset(rowIndex, presetIdx) {
    const fd = AppState.currentFormData;
    const rows = fd?.tableRows?.topic_3_3;
    const preset = QUICK_LINYE_PRESETS[presetIdx];
    if (!rows || !rows[rowIndex] || !preset) return;
    const r = rows[rowIndex];
    const insp = AppState.currentInspection || {};
    if (!String(r['405e297d-cea7-45ec-9c1e-6e2116cfb541'] || '').trim()) {
        r['405e297d-cea7-45ec-9c1e-6e2116cfb541'] = (insp.equipment_name || `Linye-${rowIndex + 1}`) + (rows.length > 1 ? ` - L${rowIndex + 1}` : '');
    }
    r['7f4bdff7-97bd-47dd-8151-7eacc32f5d8e'] = preset.curve;
    r['8c397b2d-a229-4bc9-b4ff-5fc78dd5a102'] = preset.poles;
    r['bd17d9ca-3087-4406-9f16-867d10642df6'] = preset.inAmp;
    r['ee0ef618-52cb-4dd9-9361-15200dcee077'] = preset.icu;
    r['8e43f81a-34b3-4c8e-9baf-e4161f5ba11e'] = preset.phase;
    r['07697e7d-212a-4c84-be0e-fd64e539b5b0'] = preset.npen;
    r['e16540f3-b6b7-486a-8f40-2722add48bb7'] = preset.pe;
    r['16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437'] = preset.ib;
    r['d3bb692d-56ca-4b1b-b609-81198be785b0'] = preset.iz;
    r['e42d31e0-dbc3-4e34-88c2-5e95f8e85636'] = preset.rcdI;
    r['016eca98-d8f9-4a4d-bdfd-36160d324726'] = preset.rcdT;
    r['241bf571-43dd-46d1-836d-ecdff0c7acd2'] = 'Uygun';

    if (typeof window.syncElectrical2201Section22FromTriggers === 'function') {
        window.syncElectrical2201Section22FromTriggers('topic_3_3', true);
    }
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast(`Satır #${rowIndex + 1}: ${preset.label} değerleri otomatik dolduruldu!`);
}
window.applyQuickLinyePreset = applyQuickLinyePreset;

function applyQuickPotentialEquipotentialPreset(mode = 'standard') {
    const fd = AppState.currentFormData;
    if (!fd) return;
    if (!fd.tableRows) fd.tableRows = {};
    const insp = AppState.currentInspection || {};
    const panelName = insp.equipment_name || 'Ana Pano Topraklama Barası';
    if (mode === 'na') {
        fd.tableRows.topic_3_4 = [{
            '2f743a60-497c-41bc-84aa-a499220310a3': 'Uygulaması Yok',
            '7a977dd5-098c-4a56-a047-f1fe69cc7ed2': '-',
            '0cee7c0e-d915-4069-825a-b0984512cd08': '-',
            '4980b506-7bc6-423e-898e-6f89536754f3': '-',
            'b4af8cc0-2dad-4768-8fc3-5393757675af': '-',
            'b21fd22e-6cd7-431c-8949-b67fdc46613c': 'Uygulaması Yok'
        }];
    } else {
        fd.tableRows.topic_3_4 = [{
            '2f743a60-497c-41bc-84aa-a499220310a3': `${panelName} - Gövde / Toprak Barası`,
            '7a977dd5-098c-4a56-a047-f1fe69cc7ed2': '16',
            '0cee7c0e-d915-4069-825a-b0984512cd08': '0,08',
            '4980b506-7bc6-423e-898e-6f89536754f3': '6',
            'b4af8cc0-2dad-4768-8fc3-5393757675af': '0,12',
            'b21fd22e-6cd7-431c-8949-b67fdc46613c': 'Uygun'
        }];
    }
    if (typeof syncAllDefectsToDefectNotes === 'function') syncAllDefectsToDefectNotes();
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast(mode === 'na' ? '6.2 Potansiyel Dengeleme: Uygulaması Yok seçildi' : '6.2 Potansiyel Dengeleme standart değerlerle dolduruldu');
}
window.applyQuickPotentialEquipotentialPreset = applyQuickPotentialEquipotentialPreset;

function applyQuickFloorInsulationPreset(mode = 'standard') {
    const fd = AppState.currentFormData;
    if (!fd) return;
    if (!fd.tableRows) fd.tableRows = {};
    const insp = AppState.currentInspection || {};
    const panelName = insp.equipment_name || 'Pano Önü';
    if (mode === 'na') {
        fd.tableRows.topic_3_5 = [{
            'd0096971-113c-4f4c-ac4e-31ba59227c0b': 'Uygulaması Yok',
            '8b095f55-b0a3-41c4-b8d9-6a4f4b7c9026': '-',
            '0f614ecc-406f-46b3-8d63-a759c3e119e7': '-',
            '33143091-c517-439e-b79d-6bde5d06143f': '-',
            '1114914a-a154-4859-93f9-19b22fddc098': 'Uygulaması Yok'
        }];
    } else if (mode === 'missing') {
        fd.tableRows.topic_3_5 = [{
            'd0096971-113c-4f4c-ac4e-31ba59227c0b': `${panelName} Önü`,
            '8b095f55-b0a3-41c4-b8d9-6a4f4b7c9026': 'X',
            '0f614ecc-406f-46b3-8d63-a759c3e119e7': 'X',
            '33143091-c517-439e-b79d-6bde5d06143f': 'X',
            '1114914a-a154-4859-93f9-19b22fddc098': 'Uygun Değil'
        }];
        if (fd.answers) fd.answers['q_98379425-05fc-4db3-8285-c74176c9365d'] = 'Uygun Değil';
    } else {
        fd.tableRows.topic_3_5 = [{
            'd0096971-113c-4f4c-ac4e-31ba59227c0b': `${panelName} Önü`,
            '8b095f55-b0a3-41c4-b8d9-6a4f4b7c9026': '1,0',
            '0f614ecc-406f-46b3-8d63-a759c3e119e7': '1,0',
            '33143091-c517-439e-b79d-6bde5d06143f': '>50',
            '1114914a-a154-4859-93f9-19b22fddc098': 'Uygun'
        }];
    }
    if (typeof syncAllDefectsToDefectNotes === 'function') syncAllDefectsToDefectNotes();
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast(mode === 'missing' ? '6.3 Zemin İzolasyonu: Uygun Değil (X) işaretlendi' : mode === 'na' ? '6.3 Zemin İzolasyonu: Uygulaması Yok seçildi' : '6.3 Zemin İzolasyonu standart değerlerle dolduruldu');
}
window.applyQuickFloorInsulationPreset = applyQuickFloorInsulationPreset;



function renderDynamicTableTopic(area, topic, subNum, tKey) {

    const fd = AppState.currentFormData;

    if (!fd.tableRows[tKey] || !fd.tableRows[tKey].length) {

        fd.tableRows[tKey] = [createDefaultTopicRow(area, topic, 1)];

    }

    const rows = fd.tableRows[tKey];

    const isThermalSection = (area.index === 1 && topic.index === 0);

    const mgr = window.MeasuringDevicesManager || null;

    const isLockedThermal = Boolean(isThermalSection && mgr && typeof mgr.isCloudManaged === 'function' && mgr.isCloudManaged());

    const isSection64 = area.index === 3 && topic.index === 3;

    const isSection65 = area.index === 3 && topic.index === 4;

    const isSection66 = area.index === 3 && topic.index === 5;



    // Geniş ve ferah grid düzeni:
    let gridClass = 'grid-cols-1 sm:grid-cols-2 gap-3';

    if (!AppState.expandedTableRows) AppState.expandedTableRows = {};
    const isAccordionTable = (isSection64 || isSection65 || isSection66);
    if (isAccordionTable && AppState.expandedTableRows[tKey] === undefined) {
        // Tek boş satır varsa otomatik aç, dolu/çoklu satırlarda tümü kompakt kapalı başlasın
        const onlyEmptyRow = rows.length === 1 && !Object.values(rows[0] || {}).some(v => String(v || '').trim());
        AppState.expandedTableRows[tKey] = onlyEmptyRow ? 0 : null;
    }
    const expandedIdx = isAccordionTable ? AppState.expandedTableRows[tKey] : null;

    if (isSection64) {
        gridClass = 'grid-cols-3 sm:grid-cols-4 gap-1.5';
    } else if (!isSection65) {
        gridClass = 'grid-cols-2 gap-1.5';
    }

    const panelIk3ForAccordion = isSection64
        ? parseElectricalNumber(AppState.currentFormData?.answers?.[`q_${ELEC_61_GUIDS.IK3}`])
        : NaN;

    const getCompactFieldLabel = (q, fallbackLabel) => {
        if (!isSection64) return fallbackLabel;
        const t = q.question || '';
        if (t.includes('Pano/Tablo')) return 'Linye / Pano Adı';
        if (t.includes('Açma eğrisi')) return 'Eğri';
        if (t.includes('Kutup')) return 'Kutup';
        if (t.includes('Nominal akımı')) return 'In (A)';
        if (t.includes('kesme')) return 'Icu (kA)';
        if (t.includes('Faz kesiti')) return 'Faz (mm²)';
        if (t.includes('N/PEN')) return 'N/PEN';
        if (t.includes('PE Koruma')) return 'PE (mm²)';
        if (t.includes('Yük/Tasarım') || t.includes('İşletme')) return 'Ib (A)';
        if (t.includes('taşıma')) return 'Iz (A)';
        if (t.includes('IΔ') || t.includes('açma akımı')) return 'IΔ (mA)';
        if (t.includes('TΔ') || t.includes('açma süresi')) return 'TΔ (ms)';
        return fallbackLabel;
    };

    const getRowSummaryParts = (rowObj, rIdx) => {
        const lastQ = topic.questions[topic.questions.length - 1];
        const rawRes = (lastQ && lastQ.type === 'YesNo') ? String(rowObj[lastQ.guid] || '').trim() : '';

        if (isSection64) {
            const name = String(rowObj['405e297d-cea7-45ec-9c1e-6e2116cfb541'] || '').trim() || `Linye #${rIdx + 1}`;
            const curve = String(rowObj['7f4bdff7-97bd-47dd-8151-7eacc32f5d8e'] || '').trim();
            const poles = String(rowObj['8c397b2d-a229-4bc9-b4ff-5fc78dd5a102'] || '').trim();
            const inA = String(rowObj['bd17d9ca-3087-4406-9f16-867d10642df6'] || '').trim();
            const phase = String(rowObj['8e43f81a-34b3-4c8e-9baf-e4161f5ba11e'] || '').trim();
            const ib = String(rowObj['16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437'] || '').trim();
            const iz = String(rowObj['d3bb692d-56ca-4b1b-b609-81198be785b0'] || '').trim();

            const ev = evaluateLinyeRowStatus(rowObj, panelIk3ForAccordion);
            // Eski taslaklarda tutarsızlık varsa PDF ile eşit olması için override yoksa satır sonucunu senkronize et
            if (ev.hasAutoFail && !ev.isManualOverride && rowObj[TOPIC_3_3_RES_GUID] !== 'Uygun Değil') {
                rowObj[TOPIC_3_3_RES_GUID] = 'Uygun Değil';
            }

            const chips = [];
            if (curve || poles) chips.push(`${curve}${poles ? (curve ? ' ' : '') + poles + 'P' : ''}`);
            if (inA) chips.push(`${inA}A`);
            if (phase) chips.push(`${phase}mm²`);
            if (ib || iz) chips.push(`${ib || '-'}/${iz || '-'}A`);
            return {
                title: name,
                meta: chips.join(' · '),
                status: ev.effectiveStatus,
                coordFail: ev.hasAutoFail && !ev.isManualOverride,
                evalInfo: ev
            };
        }
        if (isSection65) {
            const name = String(rowObj['2f743a60-497c-41bc-84aa-a499220310a3'] || '').trim() || `Satır #${rIdx + 1}`;
            const sec = String(rowObj[topic.questions[1]?.guid] || '').trim();
            const cont = String(rowObj[topic.questions[2]?.guid] || '').trim();
            const meta = [sec ? `${sec}mm²` : '', cont ? `${cont}Ω` : ''].filter(Boolean).join(' · ');
            return { title: name, meta, status: rawRes, coordFail: false, evalInfo: null };
        }
        if (isSection66) {
            const name = String(rowObj['d0096971-113c-4f4c-ac4e-31ba59227c0b'] || '').trim() || `Satır #${rIdx + 1}`;
            const w = String(rowObj[topic.questions[1]?.guid] || '').trim();
            const l = String(rowObj[topic.questions[2]?.guid] || '').trim();
            const r = String(rowObj[topic.questions[3]?.guid] || '').trim();
            const meta = [(w && l) ? `${w}×${l}m` : '', r ? `${r}kΩ` : ''].filter(Boolean).join(' · ');
            return { title: name, meta, status: rawRes, coordFail: false, evalInfo: null };
        }
        const firstVal = String(rowObj[topic.questions[0]?.guid] || '').trim() || `Satır #${rIdx + 1}`;
        return { title: firstVal, meta: '', status: rawRes, coordFail: false, evalInfo: null };
    };

    const isMultiSelect = isSection64 && Boolean(AppState.linyeMultiSelectMode);
    if (!AppState.selectedLinyeRows) AppState.selectedLinyeRows = [];
    if (!AppState.expandedLinyeGroups) AppState.expandedLinyeGroups = {};

    const summaries = rows.map((rowObj, rIdx) => getRowSummaryParts(rowObj, rIdx));

    // Aynı özellikteki ardışık 3+ satırı grupla (çoklu seçim kapalıyken)
    const groupMap = {};
    const expandedGroupStart = {};
    const expandedGroupEnd = {};
    const expandedGroupMembers = new Set();
    const skipIndices = new Set();
    if (isSection64 && !isMultiSelect) {
        let i = 0;
        while (i < rows.length) {
            const s = summaries[i];
            if (s.title && s.meta) {
                const sig = `${s.title}|||${s.meta}|||${s.status}`;
                let j = i + 1;
                while (j < rows.length) {
                    const sj = summaries[j];
                    if (`${sj.title}|||${sj.meta}|||${sj.status}` === sig) j++;
                    else break;
                }
                const runLen = j - i;
                if (runLen >= 3) {
                    const gKey = `${tKey}_g_${i}_${j - 1}`;
                    const hasExpandedChild = (expandedIdx !== null && expandedIdx >= i && expandedIdx < j);
                    const grpObj = { start: i, end: j - 1, count: runLen, summary: s, gKey };
                    if (AppState.expandedLinyeGroups[gKey] || hasExpandedChild) {
                        expandedGroupStart[i] = grpObj;
                        expandedGroupEnd[j - 1] = grpObj;
                        for (let k = i; k < j; k++) expandedGroupMembers.add(k);
                    } else {
                        groupMap[i] = grpObj;
                        for (let k = i + 1; k < j; k++) skipIndices.add(k);
                    }
                }
                i = j;
            } else {
                i++;
            }
        }
    }

    const cardsHtml = rows.map((rowObj, rIdx) => {

        if (skipIndices.has(rIdx)) return '';

        const grp = groupMap[rIdx];
        if (grp) {
            const s = grp.summary;
            const gBad = s.status === 'Uygun Değil' || s.status === 'X';
            const gOk = !gBad && (s.status === 'Uygun' || s.status === '✓');
            const gBadge = gBad
                ? `<span class="w-5 h-5 rounded-md bg-rose-100 text-rose-700 font-bold text-[10px] inline-flex items-center justify-center shrink-0">✕</span>`
                : gOk
                    ? `<span class="w-5 h-5 rounded-md bg-emerald-100 text-emerald-700 font-bold text-[10px] inline-flex items-center justify-center shrink-0">✓</span>`
                    : `<span class="w-5 h-5 rounded-md bg-slate-100 text-slate-500 font-bold text-[10px] inline-flex items-center justify-center shrink-0">-</span>`;
            return `
                <div onclick="toggleLinyeGroupExpand('${grp.gKey}', '${tKey}', ${grp.start}, ${grp.end})"
                    class="px-3 py-2.5 flex items-center gap-2 cursor-pointer hover:bg-slate-100/80 active:bg-slate-100 transition ${gBad ? 'bg-rose-50/40' : 'bg-slate-50/60'}">
                    <span class="font-mono text-[11px] font-bold text-slate-700 shrink-0 tabular-nums">#${grp.start + 1}–#${grp.end + 1}</span>
                    <div class="min-w-0 flex-1">
                        <div class="flex items-baseline gap-1.5 min-w-0">
                            <span class="font-bold text-xs text-slate-900 truncate">${escapeHtml(s.title)}</span>
                            <span class="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold shrink-0">×${grp.count}</span>
                            ${s.meta ? `<span class="font-mono text-[10px] text-slate-600 tabular-nums truncate">${escapeHtml(s.meta)}</span>` : ''}
                        </div>
                    </div>
                    ${gBadge}
                    <i class="fa-solid fa-angles-down text-[10px] text-slate-500 shrink-0 ml-0.5" title="Grubu aç"></i>
                </div>
            `;
        }

        const expGrpStart = expandedGroupStart[rIdx];
        const expGrpEnd = expandedGroupEnd[rIdx];
        const isInExpandedGroup = expandedGroupMembers.has(rIdx);

        const expGroupHeaderHtml = expGrpStart ? `
            <div onclick="toggleLinyeGroupExpand('${expGrpStart.gKey}', '${tKey}', ${expGrpStart.start}, ${expGrpStart.end})"
                class="px-3 py-2 flex items-center gap-2 cursor-pointer bg-slate-100/80 hover:bg-slate-200/70 active:bg-slate-200/80 border-l-2 border-slate-900 transition">
                <span class="font-mono text-[11px] font-bold text-slate-800 shrink-0 tabular-nums">#${expGrpStart.start + 1}–#${expGrpStart.end + 1}</span>
                <div class="min-w-0 flex-1 flex items-baseline gap-1.5">
                    <span class="font-bold text-xs text-slate-900 truncate">${escapeHtml(expGrpStart.summary.title)}</span>
                    <span class="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold shrink-0">×${expGrpStart.count}</span>
                </div>
                <span class="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 shrink-0" title="Grubu daralt">
                    <span>Daralt</span>
                    <i class="fa-solid fa-angles-up text-[10px]"></i>
                </span>
            </div>
        ` : '';

        const expGroupFooterHtml = (expGrpEnd && expGrpEnd.count >= 6) ? `
            <div onclick="toggleLinyeGroupExpand('${expGrpEnd.gKey}', '${tKey}', ${expGrpEnd.start}, ${expGrpEnd.end})"
                class="px-3 py-1.5 flex items-center justify-center gap-1.5 cursor-pointer bg-slate-50 hover:bg-slate-100 active:bg-slate-200/70 text-[11px] font-semibold text-slate-600 border-l-2 border-slate-300 transition">
                <i class="fa-solid fa-angles-up text-[10px]"></i>
                <span>#${expGrpEnd.start + 1}–#${expGrpEnd.end + 1} grubunu daralt (×${expGrpEnd.count})</span>
            </div>
        ` : '';

        const summary = summaries[rIdx];
        const ev = summary.evalInfo;
        const isExpanded = !isAccordionTable || (!isMultiSelect && expandedIdx === rIdx);

        const isStatusBad = summary.status === 'Uygun Değil' || summary.status === 'X';
        const isStatusOk = !isStatusBad && (summary.status === 'Uygun' || summary.status === '✓');
        const isStatusNa = !isStatusBad && (summary.status === 'Uygulaması Yok' || summary.status === 'N');

        const overridePillHtml = (ev && ev.isManualOverride)
            ? `<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 text-[9px] font-bold shrink-0">Elle onaylandı</span>`
            : '';

        const statusBadgeHtml = isStatusBad
            ? `<span class="w-5 h-5 rounded-md bg-rose-100 text-rose-700 font-bold text-[10px] inline-flex items-center justify-center shrink-0">✕</span>`
            : isStatusOk
                ? `<span class="w-5 h-5 rounded-md bg-emerald-100 text-emerald-700 font-bold text-[10px] inline-flex items-center justify-center shrink-0">✓</span>`
                : isStatusNa
                    ? `<span class="w-5 h-5 rounded-md bg-slate-200 text-slate-600 font-bold text-[10px] inline-flex items-center justify-center shrink-0">N</span>`
                    : `<span class="w-5 h-5 rounded-md bg-slate-100 text-slate-400 font-bold text-[10px] inline-flex items-center justify-center shrink-0">-</span>`;

        // KAPALI KOMPAKT SATIR (~44px): Yüzlerce linye tek bakışta taranır, dokununca sadece bu açılır!
        if (isAccordionTable && !isExpanded) {
            const isChecked = isMultiSelect && AppState.selectedLinyeRows.includes(rIdx);
            return `
                ${expGroupHeaderHtml}
                <div onclick="${isMultiSelect ? `toggleLinyeRowSelect(${rIdx})` : `toggleTopicTableRowExpand('${tKey}', ${rIdx})`}"
                    class="px-3 py-2 flex items-center gap-2 cursor-pointer hover:bg-slate-50 active:bg-slate-100 transition ${isInExpandedGroup ? 'border-l-2 border-slate-300' : ''} ${isChecked ? 'bg-sky-50/70' : (isStatusBad ? 'bg-rose-50/40' : 'bg-white')}">
                    ${isMultiSelect ? `
                        <input type="checkbox" ${isChecked ? 'checked' : ''} onclick="event.stopPropagation(); toggleLinyeRowSelect(${rIdx});"
                            class="w-4 h-4 rounded border-slate-400 accent-slate-900 shrink-0">
                    ` : ''}
                    <span class="font-mono text-[11px] font-semibold text-slate-500 w-7 shrink-0 tabular-nums">#${rIdx + 1}</span>
                    <div class="min-w-0 flex-1">
                        <div class="flex items-baseline gap-1.5 min-w-0">
                            <span class="font-semibold text-xs ${isStatusBad ? 'text-rose-900' : 'text-slate-900'} truncate">${escapeHtml(summary.title)}</span>
                            ${summary.meta ? `<span class="font-mono text-[10px] text-slate-600 tabular-nums truncate">${escapeHtml(summary.meta)}</span>` : ''}
                        </div>
                    </div>
                    ${overridePillHtml}
                    ${statusBadgeHtml}
                    ${isMultiSelect ? '' : `<i class="fa-solid fa-chevron-down text-[10px] text-slate-500 shrink-0 ml-0.5"></i>`}
                </div>
                ${expGroupFooterHtml}
            `;
        }

        const linyeQuickPresetBar = isSection64 ? `
            <div class="relative">
                <div class="flex items-center gap-1 overflow-x-auto py-0.5 pr-8 no-scrollbar">
                    ${QUICK_LINYE_PRESETS.map((pr, pIdx) => {
                        const isPresetActive = (
                            String(rowObj['7f4bdff7-97bd-47dd-8151-7eacc32f5d8e'] || '').trim() === pr.curve &&
                            String(rowObj['8c397b2d-a229-4bc9-b4ff-5fc78dd5a102'] || '').trim() === pr.poles &&
                            String(rowObj['bd17d9ca-3087-4406-9f16-867d10642df6'] || '').trim() === pr.inAmp &&
                            String(rowObj['8e43f81a-34b3-4c8e-9baf-e4161f5ba11e'] || '').trim() === pr.phase
                        );
                        return `
                            <button type="button" onclick="applyQuickLinyePreset(${rIdx}, ${pIdx})"
                                class="h-7 px-2.5 rounded-md active:scale-95 font-mono font-semibold text-[11px] border shrink-0 transition ${
                                    isPresetActive
                                        ? 'bg-slate-900 text-white border-slate-900'
                                        : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                                }">
                                ${pr.label}
                            </button>
                        `;
                    }).join('')}
                </div>
                <div class="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-slate-50 to-transparent"></div>
            </div>
        ` : '';

        const fieldsHtml = topic.questions.map((q, qIdx) => {

            const cellVal = rowObj[q.guid] ?? '';

            const labelText = getCompactFieldLabel(q, getShortTopicQuestionLabel(area.index, topic.index, q.question));

            if (q.type === 'YesNo') {

                const effectiveForBtns = isSection64 ? summary.status : cellVal;
                const rowStatusBtns = [
                    { v: 'Uygun', match: ['Uygun', '✓'], lbl: '✓ Uygun', activeCls: 'bg-emerald-600 text-white' },
                    { v: 'Uygun Değil', match: ['Uygun Değil', 'X'], lbl: '✕ Uygun Değil', activeCls: 'bg-rose-600 text-white' },
                    { v: 'Uygulaması Yok', match: ['Uygulaması Yok', 'N'], lbl: 'N Uyg. Yok', activeCls: 'bg-slate-700 text-white' }
                ].map(b => {
                    const isSel = b.match.includes(effectiveForBtns);
                    return `
                        <button type="button"
                            onclick="handleTopicTableCell('${tKey}', ${rIdx}, '${q.guid}', '${b.v}'); paintInspectionEditorUI();"
                            class="flex-1 h-9 px-2 text-[11px] font-semibold text-center transition ${
                                isSel ? b.activeCls : 'bg-white hover:bg-slate-50 text-slate-700'
                            }">
                            ${b.lbl}
                        </button>
                    `;
                }).join('');

                const autoFailReasonHtml = (ev && (ev.violations.length > 0 || ev.xCols.length > 0)) ? `
                    <div class="mb-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-start gap-1.5 ${
                        ev.isManualOverride
                            ? 'bg-amber-50 border-amber-300 text-amber-900'
                            : 'bg-rose-50 border-rose-300 text-rose-900'
                    }">
                        <i class="fa-solid fa-triangle-exclamation mt-0.5 shrink-0 ${ev.isManualOverride ? 'text-amber-600' : 'text-rose-600'}"></i>
                        <div class="min-w-0 flex-1 leading-snug">
                            ${ev.violations.length > 0 ? `<span>Koordinasyon ihlali: ${escapeHtml(ev.violations.join(' · '))}</span>` : ''}
                            ${ev.xCols.length > 0 ? `<span class="block">Uygunsuz (X): ${escapeHtml(ev.xCols.join(', '))}</span>` : ''}
                            ${ev.isManualOverride ? `<span class="block text-[10px] font-medium text-amber-800 mt-0.5">Kullanıcı tarafından elle onaylandı.</span>` : ''}
                        </div>
                    </div>
                ` : '';

                return `
                    <div class="col-span-full pt-1">
                        ${autoFailReasonHtml}
                        <div class="flex rounded-lg border border-slate-300 overflow-hidden divide-x divide-slate-200 bg-white">
                            ${rowStatusBtns}
                        </div>
                    </div>
                `;

            }

            const spanClass = (qIdx === 0 || isSection65) ? 'col-span-full' : '';
            const isXTableCell = (tKey === 'topic_3_3' || tKey === 'topic_3_4' || tKey === 'topic_3_5') && (isElectricalMarkedX(cellVal) || (ev && ev.badGuids.has(q.guid)));
            const cellCls = isLockedThermal
                ? 'border-slate-200 bg-slate-100 text-slate-600 font-medium'
                : isXTableCell
                    ? 'border-rose-400 bg-rose-50/60 text-rose-700 font-bold'
                    : 'border-slate-300 bg-white font-medium text-slate-900';

            return `

                <div class="${spanClass}">

                    <label class="block text-[11px] font-semibold text-slate-600 mb-0.5 leading-tight truncate">${labelText}</label>

                    <input type="text" data-table-cell="${tKey}_${rIdx}_${q.guid}" value="${String(cellVal).replace(/"/g, '&quot;')}" ${isLockedThermal ? 'readonly' : ''}

                        oninput="handleTopicTableCell('${tKey}', ${rIdx}, '${q.guid}', this.value)"

                        class="w-full h-8 border rounded-lg px-2 text-xs ${qIdx > 0 ? 'font-mono tabular-nums' : ''} ${cellCls} focus:border-slate-500 focus:outline-none">

                </div>

            `;

        }).join('');

        if (isAccordionTable) {
            const hasNextRow = (rIdx + 1 < rows.length);
            return `
                ${expGroupHeaderHtml}
                <div class="bg-slate-50/90 border-y border-slate-200 first:border-t-0 ${isInExpandedGroup ? 'border-l-2 border-l-slate-400' : ''}">
                    <div onclick="toggleTopicTableRowExpand('${tKey}', ${rIdx})"
                        class="px-3 py-2 flex items-center justify-between gap-2 cursor-pointer border-b border-slate-200/80 bg-white">
                        <div class="flex items-center gap-1.5 min-w-0 flex-1">
                            <span class="font-mono text-[11px] font-bold text-slate-900 shrink-0">#${rIdx + 1}</span>
                            <span class="font-bold text-xs text-slate-900 truncate">${escapeHtml(summary.title)}</span>
                            ${overridePillHtml}
                            ${statusBadgeHtml}
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0" onclick="event.stopPropagation()">
                            <button type="button" onclick="duplicateSpecificTopicRow('${tKey}', ${rIdx})" class="h-7 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-md text-[10px] font-semibold flex items-center gap-1">
                                <i class="fa-regular fa-copy text-[10px]"></i>
                                <span>Kopyala</span>
                            </button>
                            ${isSection64 ? `
                                <button type="button" onclick="openMultiplyLinyeRowModal('${tKey}', ${rIdx})" title="Bu satırı birden fazla çoğalt" class="h-7 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-md text-[10px] font-semibold">
                                    ×N
                                </button>
                            ` : ''}
                            <span class="w-px h-4 bg-slate-200 mx-0.5"></span>
                            <button type="button" onclick="removeTopicTableRow('${tKey}', ${rIdx})" title="Satırı sil (geri alınabilir)" class="h-7 px-2 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-md text-[10px] font-semibold">
                                Sil
                            </button>
                            <button type="button" onclick="toggleTopicTableRowExpand('${tKey}', ${rIdx})" aria-label="Daralt" class="h-7 w-7 flex items-center justify-center text-slate-500 hover:text-slate-800">
                                <i class="fa-solid fa-chevron-up text-[10px]"></i>
                            </button>
                        </div>
                    </div>
                    <div class="p-2.5 space-y-2">
                        ${linyeQuickPresetBar}
                        <div class="grid ${gridClass}">
                            ${fieldsHtml}
                        </div>
                        ${hasNextRow ? `
                            <div class="flex justify-end pt-0.5">
                                <button type="button" onclick="toggleTopicTableRowExpand('${tKey}', ${rIdx + 1})"
                                    class="h-7 px-2.5 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-semibold flex items-center gap-1 transition">
                                    <span>Sonraki (#${rIdx + 2})</span>
                                    <i class="fa-solid fa-arrow-right text-[10px]"></i>
                                </button>
                            </div>
                        ` : ''}
                    </div>
                </div>
                ${expGroupFooterHtml}
            `;
        }

        return `

            <div class="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">

                <div class="flex items-center justify-between border-b border-slate-200 pb-1.5 gap-2">

                    <span class="font-bold text-xs text-slate-800">Satır #${rIdx + 1}</span>

                    <div class="flex items-center gap-1">

                        <button onclick="duplicateSpecificTopicRow('${tKey}', ${rIdx})" class="h-6 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-md text-[10px] font-semibold">
                            Kopyala
                        </button>

                        <button onclick="removeTopicTableRow('${tKey}', ${rIdx})" class="h-6 px-2 bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 rounded-md text-[10px] font-semibold">
                            Sil
                        </button>

                    </div>

                </div>

                <div class="grid ${gridClass}">

                    ${fieldsHtml}

                </div>

            </div>

        `;

    }).join('');



    let thermalToolbarHtml = '';
    let showBodyRows = true;
    if (isThermalSection) {
        const firstGuid = topic.questions?.[0]?.guid;
        const serialGuid = topic.questions?.[1]?.guid;
        const firstVal = String((rows[0] && firstGuid && rows[0][firstGuid]) || '').trim();
        const serialVal = String((rows[0] && serialGuid && rows[0][serialGuid]) || '').trim();
        const isNotApp = firstVal.includes('Uygulaması Yok');
        const hasThermalSelected = Boolean(firstVal);
        showBodyRows = !hasThermalSelected || Boolean(AppState.showThermalManualDetail);

        const activeLabelHtml = isNotApp
            ? `<span class="text-xs font-medium text-slate-500">Uygulaması Yok</span>`
            : firstVal
                ? `<span class="text-xs font-semibold text-slate-900 truncate">${escapeHtml(firstVal)}${serialVal ? ` <span class="font-mono text-[11px] font-normal text-slate-500">(${escapeHtml(serialVal)})</span>` : ''}</span>`
                : `<span class="text-xs font-medium text-amber-700">Termal kamera seçilmedi</span>`;

        thermalToolbarHtml = `
            <div class="px-3 py-2 bg-white ${showBodyRows ? 'border-b border-slate-100' : ''} flex items-center justify-between gap-2 flex-wrap">
                <div onclick="toggleThermalManualDetail()" class="flex items-center gap-1.5 min-w-0 cursor-pointer flex-1">
                    ${activeLabelHtml}
                </div>
                <div class="flex items-center gap-1 shrink-0">
                    <button type="button" onclick="toggleThermalManualDetail()"
                        class="h-7 px-2 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 font-semibold rounded-md text-[10px] transition">
                        ${showBodyRows ? 'Gizle' : 'Detay'}
                    </button>
                    ${mgr ? `
                        <button type="button" onclick="openReportThermalSwapModal()"
                            class="h-7 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold rounded-md text-[10px] transition">
                            Değiştir
                        </button>
                    ` : ''}
                    <button type="button" onclick="setThermalCameraNotApplicable('${tKey}')"
                        class="h-7 px-2 border font-semibold rounded-md text-[10px] transition ${
                            isNotApp
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'
                        }">
                        Uyg. Yok
                    </button>
                </div>
            </div>
        `;
    }

    const displayHeaderTitle = isSection64
        ? `Linye Ölçüm ve Test Tablosu (${rows.length})`
        : topic.name;

    const sec65FirstRes = isSection65 && rows[0] ? (rows[0]['b21fd22e-6cd7-431c-8949-b67fdc46613c'] || '') : '';
    const sec65FirstName = isSection65 && rows[0] ? (rows[0]['2f743a60-497c-41bc-84aa-a499220310a3'] || '') : '';
    const isSec65StandardActive = isSection65 && sec65FirstRes === 'Uygun' && Boolean(sec65FirstName.trim());
    const isSec65NaActive = isSection65 && sec65FirstRes === 'Uygulaması Yok';

    const sec66FirstRes = isSection66 && rows[0] ? (rows[0]['1114914a-a154-4859-93f9-19b22fddc098'] || '') : '';
    const sec66FirstName = isSection66 && rows[0] ? (rows[0]['d0096971-113c-4f4c-ac4e-31ba59227c0b'] || '') : '';
    const isSec66StandardActive = isSection66 && sec66FirstRes === 'Uygun' && Boolean(sec66FirstName.trim());
    const isSec66MissingActive = isSection66 && sec66FirstRes === 'Uygun Değil';
    const isSec66NaActive = isSection66 && sec66FirstRes === 'Uygulaması Yok';

    const quickTableActionBtns = isSection65 ? `
        <button type="button" onclick="applyQuickPotentialEquipotentialPreset('standard')" class="h-7 px-2 border font-semibold rounded-md text-[10px] shrink-0 transition ${isSec65StandardActive ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'}">Standart</button>
        <button type="button" onclick="applyQuickPotentialEquipotentialPreset('na')" class="h-7 px-2 border font-semibold rounded-md text-[10px] shrink-0 transition ${isSec65NaActive ? 'bg-slate-900 text-white border-slate-900' : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'}">Uyg. Yok</button>
    ` : isSection66 ? `
        <button type="button" onclick="applyQuickFloorInsulationPreset('standard')" class="h-7 px-2 border font-semibold rounded-md text-[10px] shrink-0 transition ${isSec66StandardActive ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'}">Standart</button>
        <button type="button" onclick="applyQuickFloorInsulationPreset('missing')" class="h-7 px-2 border font-semibold rounded-md text-[10px] shrink-0 transition ${isSec66MissingActive ? 'bg-rose-600 text-white border-rose-600' : 'bg-white hover:bg-rose-50 text-rose-700 border-rose-200'}">Halı Yok</button>
        <button type="button" onclick="applyQuickFloorInsulationPreset('na')" class="h-7 px-2 border font-semibold rounded-md text-[10px] shrink-0 transition ${isSec66NaActive ? 'bg-slate-900 text-white border-slate-900' : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'}">Uyg. Yok</button>
    ` : '';

    const selectedCount = isMultiSelect ? AppState.selectedLinyeRows.length : 0;
    const bulkToolbarHtml = isMultiSelect ? `
        <div class="px-3 py-2 bg-sky-50 border-b border-sky-200 flex items-center justify-between gap-2 flex-wrap">
            <span class="text-xs font-bold text-slate-900">${selectedCount} satır seçili</span>
            <div class="flex items-center gap-1.5 flex-wrap">
                <button type="button" onclick="selectAllLinyeRows('${tKey}')" class="h-7 px-2 rounded-md bg-white border border-slate-300 text-slate-700 text-[11px] font-semibold">Tümü</button>
                <button type="button" onclick="openBulkEditLinyeModal('${tKey}')" ${selectedCount === 0 ? 'disabled' : ''}
                    class="h-7 px-2.5 rounded-md bg-slate-900 text-white text-[11px] font-semibold disabled:opacity-40">Toplu Düzenle</button>
                <button type="button" onclick="bulkDeleteSelectedLinyeRows('${tKey}')" ${selectedCount === 0 ? 'disabled' : ''}
                    class="h-7 px-2.5 rounded-md bg-rose-600 text-white text-[11px] font-semibold disabled:opacity-40">Toplu Sil</button>
                <button type="button" onclick="toggleLinyeMultiSelectMode()" class="h-7 px-2 rounded-md bg-white border border-slate-300 text-slate-700 text-[11px] font-semibold">Bitti</button>
            </div>
        </div>
    ` : '';

    return `

        <div class="${isAccordionTable ? 'bg-white border-y border-slate-300/90 first:border-t-0 last:border-b-0' : 'border border-slate-300/90 rounded-xl overflow-hidden bg-white'}">

            <div class="px-3 py-2 bg-slate-100 border-b border-slate-300/80 flex items-center justify-between gap-2 flex-wrap">

                <div class="font-bold text-xs text-slate-900 uppercase tracking-wide leading-snug flex-1 min-w-[140px] flex items-center gap-1.5">
                    <span class="px-1.5 py-0.5 rounded bg-white border border-slate-300 text-slate-800 font-mono text-[10px] font-bold leading-none shrink-0">${subNum}</span>
                    <span>${displayHeaderTitle}</span>
                </div>

                <div class="flex items-center gap-1 flex-wrap">
                    ${quickTableActionBtns}
                    ${isSection64 && rows.length > 1 ? `
                        <button type="button" onclick="toggleLinyeMultiSelectMode()"
                            class="h-7 px-2.5 border font-semibold rounded-md text-[11px] shrink-0 transition ${
                                isMultiSelect ? 'bg-sky-600 text-white border-sky-600' : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                            }">
                            ${isMultiSelect ? 'Seçim Açık' : 'Seç'}
                        </button>
                    ` : ''}
                    ${isSection64 ? `
                        <button type="button" onclick="openLinyeGroupBuilderModal('${tKey}')"
                            class="h-7 px-2.5 bg-white hover:bg-slate-100 active:scale-95 text-slate-900 border border-slate-300 font-semibold rounded-md text-[11px] shrink-0 transition inline-flex items-center gap-1"
                            title="Şalter + KAKR + Sigorta seti oluştur">
                            <i class="fa-solid fa-layer-group text-[10px]"></i>
                            <span>+ Grup</span>
                        </button>
                    ` : ''}
                    ${isLockedThermal || isThermalSection ? '' : `
                        <button type="button" onclick="addTopicTableRow('${tKey}', ${area.index}, ${topic.index})" class="h-7 px-2.5 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-semibold rounded-md text-[11px] shrink-0 transition">
                            + Ekle
                        </button>
                    `}
                </div>

            </div>

            ${bulkToolbarHtml}
            ${thermalToolbarHtml}

            ${!showBodyRows ? '' : isAccordionTable ? `
                <div class="divide-y divide-slate-200">
                    ${cardsHtml}
                </div>
            ` : `
                <div class="p-2.5 space-y-2">
                    ${cardsHtml}
                </div>
            `}

        </div>

    `;

}

function toggleTopicTableRowExpand(tKey, rowIndex) {
    if (!AppState.expandedTableRows) AppState.expandedTableRows = {};
    AppState.expandedTableRows[tKey] = (AppState.expandedTableRows[tKey] === rowIndex) ? null : rowIndex;
    paintInspectionEditorUI();
}
window.toggleTopicTableRowExpand = toggleTopicTableRowExpand;

function toggleLinyeGroupExpand(groupKey, tKey, startIdx, endIdx) {
    if (!AppState.expandedLinyeGroups) AppState.expandedLinyeGroups = {};
    const expRow = (tKey && AppState.expandedTableRows) ? AppState.expandedTableRows[tKey] : null;
    const hasExpandedChild = (
        typeof startIdx === 'number' &&
        typeof endIdx === 'number' &&
        expRow !== null &&
        expRow !== undefined &&
        expRow >= startIdx &&
        expRow <= endIdx
    );
    const isCurrentlyOpen = Boolean(AppState.expandedLinyeGroups[groupKey]) || hasExpandedChild;
    if (isCurrentlyOpen) {
        delete AppState.expandedLinyeGroups[groupKey];
        if (hasExpandedChild) {
            AppState.expandedTableRows[tKey] = null;
        }
    } else {
        AppState.expandedLinyeGroups[groupKey] = true;
    }
    paintInspectionEditorUI();
}
window.toggleLinyeGroupExpand = toggleLinyeGroupExpand;

function toggleLinyeMultiSelectMode() {
    AppState.linyeMultiSelectMode = !AppState.linyeMultiSelectMode;
    AppState.selectedLinyeRows = [];
    paintInspectionEditorUI();
}
window.toggleLinyeMultiSelectMode = toggleLinyeMultiSelectMode;

function toggleLinyeRowSelect(rowIndex) {
    if (!AppState.selectedLinyeRows) AppState.selectedLinyeRows = [];
    const pos = AppState.selectedLinyeRows.indexOf(rowIndex);
    if (pos >= 0) AppState.selectedLinyeRows.splice(pos, 1);
    else AppState.selectedLinyeRows.push(rowIndex);
    paintInspectionEditorUI();
}
window.toggleLinyeRowSelect = toggleLinyeRowSelect;

function selectAllLinyeRows(tKey) {
    const rows = AppState.currentFormData?.tableRows?.[tKey] || [];
    if ((AppState.selectedLinyeRows || []).length === rows.length) {
        AppState.selectedLinyeRows = [];
    } else {
        AppState.selectedLinyeRows = rows.map((_, idx) => idx);
    }
    paintInspectionEditorUI();
}
window.selectAllLinyeRows = selectAllLinyeRows;

function openMultiplyLinyeRowModal(tKey, rowIndex) {
    const rows = AppState.currentFormData?.tableRows?.[tKey] || [];
    const src = rows[rowIndex];
    if (!src) return;
    const baseName = String(src[TOPIC_3_3_NAME_GUID] || '').trim() || `Linye #${rowIndex + 1}`;
    openModal(
        'Satırı Çoklu Çoğalt (×N)',
        `<div class="space-y-3 text-xs text-slate-700">
            <div class="p-2 rounded-lg bg-slate-50 border border-slate-200 font-semibold text-slate-900">Kaynak: #${rowIndex + 1} ${escapeHtml(baseName)}</div>
            <div>
                <label class="block text-[11px] font-semibold text-slate-700 mb-1">Kaç adet eklensin? (1–50)</label>
                <input id="multiplyLinyeCountInput" type="number" min="1" max="50" value="5"
                    class="w-full h-9 border border-slate-300 rounded-lg px-2.5 text-sm font-bold text-slate-900">
            </div>
            <label class="flex items-center gap-2 cursor-pointer">
                <input id="multiplyLinyeAutoNum" type="checkbox" checked class="w-4 h-4 accent-slate-900">
                <span>İsimleri otomatik numaralandır (örn. ${escapeHtml(baseName)} 2, 3…)</span>
            </label>
        </div>`,
        `<button type="button" onclick="closeModal()" class="px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold text-xs">İptal</button>
         <button type="button" onclick="executeMultiplyLinyeRow('${tKey}', ${rowIndex})" class="px-3 py-2 rounded-lg bg-slate-900 text-white font-bold text-xs">Çoğalt</button>`
    );
}
window.openMultiplyLinyeRowModal = openMultiplyLinyeRowModal;

function executeMultiplyLinyeRow(tKey, rowIndex) {
    const rows = AppState.currentFormData?.tableRows?.[tKey] || [];
    const src = rows[rowIndex];
    if (!src) return;
    const countRaw = parseInt(document.getElementById('multiplyLinyeCountInput')?.value || '1', 10);
    const count = Math.max(1, Math.min(50, isNaN(countRaw) ? 1 : countRaw));
    const autoNum = Boolean(document.getElementById('multiplyLinyeAutoNum')?.checked);
    const baseName = String(src[TOPIC_3_3_NAME_GUID] || '').trim().replace(/\s+\d+$/, '');
    const insertAt = rowIndex + 1;
    const clones = [];
    for (let i = 0; i < count; i++) {
        const copy = JSON.parse(JSON.stringify(src));
        if (autoNum && baseName) {
            copy[TOPIC_3_3_NAME_GUID] = `${baseName} ${i + 2}`;
        }
        clones.push(copy);
    }
    rows.splice(insertAt, 0, ...clones);
    AppState.currentFormData.tableRows[tKey] = rows;
    closeModal();
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast(`${count} adet satır eklendi`, 'success', {
        actionLabel: 'Geri al',
        duration: 5000,
        onAction: () => {
            AppState.currentFormData.tableRows[tKey].splice(insertAt, count);
            triggerAutoSave();
            paintInspectionEditorUI();
            showToast('Çoğaltma geri alındı');
        }
    });
}
window.executeMultiplyLinyeRow = executeMultiplyLinyeRow;

function openBulkEditLinyeModal(tKey) {
    const sel = AppState.selectedLinyeRows || [];
    if (!sel.length) return;
    openModal(
        `Toplu Linye Düzenle (${sel.length} satır)`,
        `<div class="space-y-2.5 text-xs text-slate-700">
            <p class="text-[11px] text-slate-600">Yalnızca doldurduğunuz alanlar seçili ${sel.length} satıra uygulanır.</p>
            <div class="grid grid-cols-2 gap-2">
                <div>
                    <label class="block text-[11px] font-semibold text-slate-700 mb-0.5">Eğri</label>
                    <input id="bulkLinyeCurve" type="text" placeholder="Örn: C, B, Tmş" class="w-full h-8 border border-slate-300 rounded-lg px-2 text-xs">
                </div>
                <div>
                    <label class="block text-[11px] font-semibold text-slate-700 mb-0.5">In (A)</label>
                    <input id="bulkLinyeIn" type="text" placeholder="Örn: 16" class="w-full h-8 border border-slate-300 rounded-lg px-2 text-xs">
                </div>
                <div>
                    <label class="block text-[11px] font-semibold text-slate-700 mb-0.5">Faz Kesiti (mm²)</label>
                    <input id="bulkLinyePhase" type="text" placeholder="Örn: 2,5" class="w-full h-8 border border-slate-300 rounded-lg px-2 text-xs">
                </div>
                <div>
                    <label class="block text-[11px] font-semibold text-slate-700 mb-0.5">Durum</label>
                    <select id="bulkLinyeStatus" class="w-full h-8 border border-slate-300 rounded-lg px-2 text-xs bg-white">
                        <option value="">Değiştirme</option>
                        <option value="Uygun">✓ Uygun</option>
                        <option value="Uygun Değil">✕ Uygun Değil</option>
                        <option value="Uygulaması Yok">N Uyg. Yok</option>
                    </select>
                </div>
            </div>
        </div>`,
        `<button type="button" onclick="closeModal()" class="px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold text-xs">İptal</button>
         <button type="button" onclick="applyBulkEditLinye('${tKey}')" class="px-3 py-2 rounded-lg bg-slate-900 text-white font-bold text-xs">Uygula</button>`
    );
}
window.openBulkEditLinyeModal = openBulkEditLinyeModal;

function applyBulkEditLinye(tKey) {
    const rows = AppState.currentFormData?.tableRows?.[tKey] || [];
    const sel = AppState.selectedLinyeRows || [];
    if (!sel.length) return;
    const curve = String(document.getElementById('bulkLinyeCurve')?.value || '').trim();
    const inVal = String(document.getElementById('bulkLinyeIn')?.value || '').trim();
    const phase = String(document.getElementById('bulkLinyePhase')?.value || '').trim();
    const status = String(document.getElementById('bulkLinyeStatus')?.value || '').trim();
    const backup = JSON.parse(JSON.stringify(rows));

    sel.forEach(idx => {
        const r = rows[idx];
        if (!r) return;
        if (curve) r['7f4bdff7-97bd-47dd-8151-7eacc32f5d8e'] = curve;
        if (inVal) r['bd17d9ca-3087-4406-9f16-867d10642df6'] = inVal;
        if (phase) r['8e43f81a-34b3-4c8e-9baf-e4161f5ba11e'] = phase;
        if (status) r[TOPIC_3_3_RES_GUID] = status;
    });
    closeModal();
    if (typeof syncAllDefectsToDefectNotes === 'function') syncAllDefectsToDefectNotes();
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast(`${sel.length} satır güncellendi`, 'success', {
        actionLabel: 'Geri al',
        duration: 5000,
        onAction: () => {
            AppState.currentFormData.tableRows[tKey] = backup;
            if (typeof syncAllDefectsToDefectNotes === 'function') syncAllDefectsToDefectNotes();
            triggerAutoSave();
            paintInspectionEditorUI();
            showToast('Toplu düzenleme geri alındı');
        }
    });
}
window.applyBulkEditLinye = applyBulkEditLinye;

function bulkDeleteSelectedLinyeRows(tKey) {
    const rows = AppState.currentFormData?.tableRows?.[tKey] || [];
    const sel = [...new Set(AppState.selectedLinyeRows || [])].sort((a, b) => b - a);
    if (!sel.length) return;
    if (rows.length - sel.length < 1) {
        return showToast('En az 1 ölçüm satırı kalmalıdır', 'warning');
    }
    const backup = JSON.parse(JSON.stringify(rows));
    sel.forEach(idx => {
        if (idx >= 0 && idx < rows.length) rows.splice(idx, 1);
    });
    AppState.selectedLinyeRows = [];
    AppState.linyeMultiSelectMode = false;
    if (typeof syncAllDefectsToDefectNotes === 'function') syncAllDefectsToDefectNotes();
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast(`${sel.length} satır silindi`, 'info', {
        actionLabel: 'Geri al',
        duration: 5000,
        onAction: () => {
            AppState.currentFormData.tableRows[tKey] = backup;
            if (typeof syncAllDefectsToDefectNotes === 'function') syncAllDefectsToDefectNotes();
            triggerAutoSave();
            paintInspectionEditorUI();
            showToast('Silinen satırlar geri yüklendi');
        }
    });
}
window.bulkDeleteSelectedLinyeRows = bulkDeleteSelectedLinyeRows;

function createDefaultTopicRow(area, topic, rowNum) {

    const obj = {};

    topic.questions.forEach((q) => {

        obj[q.guid] = '';

    });

    return obj;

}

function duplicateSpecificTopicRow(tKey, rowIndex) {

    const rows = AppState.currentFormData.tableRows[tKey] || [];

    if (!rows[rowIndex]) return;

    const copy = JSON.parse(JSON.stringify(rows[rowIndex]));

    rows.push(copy);

    AppState.currentFormData.tableRows[tKey] = rows;

    if (!AppState.expandedTableRows) AppState.expandedTableRows = {};
    AppState.expandedTableRows[tKey] = rows.length - 1;

    triggerAutoSave();

    paintInspectionEditorUI();

    showToast(`Satır #${rowIndex + 1} kopyalanıp sona eklendi`);

}



function handleTopicTableCell(tKey, rowIndex, qGuid, value) {

    const rows = AppState.currentFormData.tableRows[tKey];

    if (!rows || !rows[rowIndex]) return;

    rows[rowIndex][qGuid] = value;

    if (tKey === 'topic_1_0') {
        AppState.currentFormData._thermalInitialized = true;
    }

    const is2201 = String(AppState.currentInspection?.template_id) === '2201';
    if (is2201 && (tKey === 'topic_3_3' || tKey === 'topic_3_4' || tKey === 'topic_3_5')) {
        // 6.1 Linye Tablosu: Faz Kesiti girildiğinde N/PEN, PE, Iz ve Sonuç alanlarını (boşsa) akıllı tamamla
        if (tKey === 'topic_3_3' && qGuid === '8e43f81a-34b3-4c8e-9baf-e4161f5ba11e') {
            const cleanSec = String(value || '').trim().replace('.', ',');
            const mapEntry = STANDARD_CABLE_IZ_MAP[cleanSec] || STANDARD_CABLE_IZ_MAP[String(value || '').trim()];
            if (mapEntry) {
                const nPenGuid = '07697e7d-212a-4c84-be0e-fd64e539b5b0';
                const peGuid = 'e16540f3-b6b7-486a-8f40-2722add48bb7';
                const izGuid = 'd3bb692d-56ca-4b1b-b609-81198be785b0';
                const resGuidLinye = '241bf571-43dd-46d1-836d-ecdff0c7acd2';
                const autoFillCell = (g, v) => {
                    if (!String(rows[rowIndex][g] || '').trim()) {
                        rows[rowIndex][g] = v;
                        if (typeof document !== 'undefined') {
                            const el = document.querySelector(`[data-table-cell="${tKey}_${rowIndex}_${g}"]`);
                            if (el) el.value = v;
                        }
                    }
                };
                autoFillCell(nPenGuid, cleanSec);
                autoFillCell(peGuid, mapEntry.pe);
                autoFillCell(izGuid, mapEntry.iz);
                autoFillCell(resGuidLinye, 'Uygun');
            }
        }

        if (typeof document !== 'undefined') {
            const cellEl = document.querySelector(`[data-table-cell="${tKey}_${rowIndex}_${qGuid}"]`);
            if (cellEl && cellEl.tagName === 'INPUT') {
                if (isElectricalMarkedX(value)) {
                    cellEl.classList.add('border-rose-400', 'bg-rose-50/60', 'text-rose-700', 'font-bold');
                } else {
                    cellEl.classList.remove('border-rose-400', 'bg-rose-50/60', 'text-rose-700', 'font-bold');
                }
            }
        }

        const measuredCols = tKey === 'topic_3_3'
            ? TOPIC_3_3_MEASURED_COLS
            : tKey === 'topic_3_4'
                ? TOPIC_3_4_MEASURED_COLS
                : TOPIC_3_5_MEASURED_COLS;
        const resGuid = tKey === 'topic_3_3'
            ? TOPIC_3_3_RES_GUID
            : tKey === 'topic_3_4'
                ? TOPIC_3_4_RES_GUID
                : TOPIC_3_5_RES_GUID;

        if (measuredCols[qGuid] && isElectricalMarkedX(value)) {
            delete rows[rowIndex]._manualOverride;
            rows[rowIndex][resGuid] = 'Uygun Değil';
            if (typeof document !== 'undefined') {
                const resEl = document.querySelector(`[data-table-cell="${tKey}_${rowIndex}_${resGuid}"]`);
                if (resEl) {
                    resEl.value = 'Uygun Değil';
                    resEl.classList.add('border-rose-400', 'bg-rose-50', 'text-rose-700');
                    resEl.classList.remove('border-slate-300', 'bg-white', 'text-slate-900');
                }
            }
        } else if (qGuid === resGuid) {
            if (tKey === 'topic_3_3') {
                const panelIk3Now = parseElectricalNumber(AppState.currentFormData?.answers?.[`q_${ELEC_61_GUIDS.IK3}`]);
                const tempRow = { ...rows[rowIndex], _manualOverride: false };
                const autoEv = evaluateLinyeRowStatus(tempRow, panelIk3Now);
                if (autoEv.hasAutoFail && (value === 'Uygun' || value === '✓' || value === 'Uygulaması Yok' || value === 'N')) {
                    rows[rowIndex]._manualOverride = true;
                } else {
                    delete rows[rowIndex]._manualOverride;
                }
            }
            if (typeof document !== 'undefined') {
                const resEl = document.querySelector(`[data-table-cell="${tKey}_${rowIndex}_${resGuid}"]`);
                if (resEl) {
                    if (value === 'Uygun Değil' || value === 'X') {
                        resEl.classList.add('border-rose-400', 'bg-rose-50', 'text-rose-700');
                        resEl.classList.remove('border-slate-300', 'bg-white', 'text-slate-900');
                    } else {
                        resEl.classList.remove('border-rose-400', 'bg-rose-50', 'text-rose-700');
                        resEl.classList.add('border-slate-300', 'bg-white', 'text-slate-900');
                    }
                }
            }
        }

        if (tKey === 'topic_3_3') {
            const r = rows[rowIndex];
            const gIn  = 'bd17d9ca-3087-4406-9f16-867d10642df6';
            const gIcu = 'ee0ef618-52cb-4dd9-9361-15200dcee077';
            const gIb  = '16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437';
            const gIz  = 'd3bb692d-56ca-4b1b-b609-81198be785b0';
            if (qGuid === gIn || qGuid === gIcu || qGuid === gIb || qGuid === gIz || qGuid === '8e43f81a-34b3-4c8e-9baf-e4161f5ba11e') {
                delete r._manualOverride;
                const panelIk3 = parseElectricalNumber(AppState.currentFormData?.answers?.[`q_${ELEC_61_GUIDS.IK3}`]);
                const evAfter = evaluateLinyeRowStatus(r, panelIk3);
                if (typeof document !== 'undefined') {
                    [gIn, gIcu, gIb, gIz].forEach(g => {
                        const el = document.querySelector(`[data-table-cell="${tKey}_${rowIndex}_${g}"]`);
                        if (!el) return;
                        if (evAfter.badGuids.has(g) || isElectricalMarkedX(r[g])) {
                            el.classList.add('border-rose-400', 'bg-rose-50/60', 'text-rose-700', 'font-bold');
                        } else {
                            el.classList.remove('border-rose-400', 'bg-rose-50/60', 'text-rose-700', 'font-bold');
                        }
                    });
                }
                if (evAfter.violations.length > 0) {
                    r[resGuid] = 'Uygun Değil';
                    if (typeof document !== 'undefined') {
                        const resEl = document.querySelector(`[data-table-cell="${tKey}_${rowIndex}_${resGuid}"]`);
                        if (resEl) {
                            resEl.value = 'Uygun Değil';
                            resEl.classList.add('border-rose-400', 'bg-rose-50', 'text-rose-700');
                            resEl.classList.remove('border-slate-300', 'bg-white', 'text-slate-900');
                        }
                    }
                    if (typeof showToast === 'function') {
                        showToast(`Satır #${rowIndex + 1} koordinasyon uyarısı: ${evAfter.violations.join(', ')}`, 'warning');
                    }
                }
            }
        }

        if (tKey === 'topic_3_3' && typeof window.syncElectrical2201Section22FromTriggers === 'function') {
            window.syncElectrical2201Section22FromTriggers('topic_3_3', true);
        } else if (typeof syncAllDefectsToDefectNotes === 'function') {
            syncAllDefectsToDefectNotes();
        }
    }

    triggerAutoSave();

}



function addTopicTableRow(tKey, areaIdx, topicIdx) {

    const tpl = AppState.electricalTemplate;

    const area = tpl?.areas?.[areaIdx];

    const targetTopic = area?.topics?.[topicIdx];

    if (!targetTopic) return;

    const rows = AppState.currentFormData.tableRows[tKey] || [];

    rows.push(createDefaultTopicRow(area, targetTopic, rows.length + 1));

    AppState.currentFormData.tableRows[tKey] = rows;

    if (!AppState.expandedTableRows) AppState.expandedTableRows = {};
    AppState.expandedTableRows[tKey] = rows.length - 1;

    triggerAutoSave();

    paintInspectionEditorUI();

}

function cloneLastTopicTableRow(tKey, areaIdx, topicIdx) {

    const rows = AppState.currentFormData.tableRows[tKey] || [];

    if (!rows.length) return addTopicTableRow(tKey, areaIdx, topicIdx);

    const copy = JSON.parse(JSON.stringify(rows[rows.length - 1]));

    rows.push(copy);

    if (!AppState.expandedTableRows) AppState.expandedTableRows = {};
    AppState.expandedTableRows[tKey] = rows.length - 1;

    triggerAutoSave();

    paintInspectionEditorUI();

}

function removeTopicTableRow(tKey, rowIndex) {

    const rows = AppState.currentFormData.tableRows[tKey] || [];

    if (rows.length <= 1) return showToast('En az 1 ölçüm satırı kalmalıdır', 'warning');

    const removed = rows.splice(rowIndex, 1)[0];

    if (AppState.expandedTableRows && AppState.expandedTableRows[tKey] !== undefined && AppState.expandedTableRows[tKey] !== null) {
        if (AppState.expandedTableRows[tKey] === rowIndex) AppState.expandedTableRows[tKey] = null;
        else if (AppState.expandedTableRows[tKey] > rowIndex) AppState.expandedTableRows[tKey]--;
    }

    if (typeof syncAllDefectsToDefectNotes === 'function') syncAllDefectsToDefectNotes();
    triggerAutoSave();
    paintInspectionEditorUI();

    showToast(`Satır #${rowIndex + 1} silindi`, 'info', {
        actionLabel: 'Geri al',
        duration: 5000,
        onAction: () => {
            const curRows = AppState.currentFormData.tableRows[tKey] || [];
            curRows.splice(Math.min(rowIndex, curRows.length), 0, removed);
            AppState.currentFormData.tableRows[tKey] = curRows;
            if (typeof syncAllDefectsToDefectNotes === 'function') syncAllDefectsToDefectNotes();
            triggerAutoSave();
            paintInspectionEditorUI();
            showToast('Satır geri yüklendi');
        }
    });

}



function setThermalCameraNotApplicable(tKey) {

    const tpl = AppState.electricalTemplate;

    const area = tpl?.areas?.[1];

    const topic = area?.topics?.[0];

    if (!topic) return;

    const obj = {};

    topic.questions.forEach((q, idx) => {

        obj[q.guid] = idx === 0 ? 'Uygulaması Yok' : '';

    });

    AppState.currentFormData.tableRows[tKey] = [obj];
    AppState.currentFormData._thermalInitialized = true;
    AppState.currentFormData._thermalSourceId = '';

    // 5.7 Termal Kamera gözle kontrol maddelerini de otomatik Uygulaması Yok (N) yap (PDF Sayfa 2 tutarlılığı)
    if (AppState.currentFormData.answers) {
        [
            '474e7fc2-5975-432c-b2dc-e3d2683e1b16',
            '5524231c-cbf5-45f0-a32b-f925609b99d3',
            '54d69dbf-94c0-41e8-bae8-cc71276f0d1e',
            '759cc2dc-29bf-46b2-a769-1fc4ff7238b8'
        ].forEach(g => {
            AppState.currentFormData.answers[`q_${g}`] = 'Uygulaması Yok';
        });
    }

    triggerAutoSave();

    paintInspectionEditorUI();

    showToast('Termal kamera ve 5.7 Termal Kontrol maddeleri "Uygulaması Yok (N)" yapıldı.');

}



function autofillThermalCamera(tKey) {

    if (window.MeasuringDevicesManager) {
        const thermalDev = window.MeasuringDevicesManager.getAssignedThermalCamera();
        if (thermalDev) {
            window.MeasuringDevicesManager.swapReportThermalCamera(thermalDev.id);
            return;
        }
        if (typeof window.openReportThermalSwapModal === 'function') {
            window.openReportThermalSwapModal();
            return;
        }
    }

    const tpl = AppState.electricalTemplate;

    const area = tpl?.areas?.[1];

    const topic = area?.topics?.[0];

    if (!topic) return;

    AppState.currentFormData.tableRows[tKey] = [createDefaultTopicRow(area, topic, 1)];
    AppState.currentFormData._thermalInitialized = true;

    triggerAutoSave();

    paintInspectionEditorUI();

}



// ============================================================================
// PANO GRUP KURUCU (6.1 LİNYE SET / BLOK OLUŞTURUCU)
// ============================================================================

const LINYE_GROUP_CUSTOM_SETS_KEY = 'enlab_linye_custom_sets_v1';

const LINYE_GROUP_PREFIX_CHIPS = ['Ayd', 'Priz', 'Klima', 'UPS', 'Makine', 'Kat', 'Ana'];

const LINYE_FEEDER_PRESETS = [
    { id: 'mcb_3p_c25', label: '3P C25 (4mm²)', curve: 'C', poles: '3', inAmp: '25', icu: '10', phase: '4', npen: '4', pe: '4', ib: '20', iz: '36', rcdI: '-', rcdT: '-', rcdMatch: 'rccb_4p_25_30' },
    { id: 'mcb_3p_c32', label: '3P C32 (6mm²)', curve: 'C', poles: '3', inAmp: '32', icu: '10', phase: '6', npen: '6', pe: '6', ib: '26', iz: '46', rcdI: '-', rcdT: '-', rcdMatch: 'rccb_4p_40_30' },
    { id: 'mcb_3p_c40', label: '3P C40 (10mm²)', curve: 'C', poles: '3', inAmp: '40', icu: '10', phase: '10', npen: '10', pe: '10', ib: '32', iz: '63', rcdI: '-', rcdT: '-', rcdMatch: 'rccb_4p_40_30' },
    { id: 'mcb_3p_c63', label: '3P C63 (16mm²)', curve: 'C', poles: '3', inAmp: '63', icu: '10', phase: '16', npen: '16', pe: '16', ib: '50', iz: '85', rcdI: '-', rcdT: '-', rcdMatch: 'rccb_4p_63_30' },
    { id: 'mcb_1p_c25', label: '1P C25 (4mm²)', curve: 'C', poles: '1', inAmp: '25', icu: '6', phase: '4', npen: '4', pe: '4', ib: '20', iz: '36', rcdI: '-', rcdT: '-', rcdMatch: 'rccb_2p_25_30' },
    { id: 'mcb_1p_c32', label: '1P C32 (6mm²)', curve: 'C', poles: '1', inAmp: '32', icu: '6', phase: '6', npen: '6', pe: '6', ib: '25', iz: '46', rcdI: '-', rcdT: '-', rcdMatch: 'rccb_2p_40_30' },
    { id: 'tms_3p_100', label: 'TMŞ 100A (35mm²)', curve: 'Tmş', poles: '3', inAmp: '100', icu: '25', phase: '35', npen: '35', pe: '16', ib: '80', iz: '138', rcdI: '-', rcdT: '-', isTms: true },
    { id: 'tms_3p_160', label: 'TMŞ 160A (50mm²)', curve: 'Tmş', poles: '3', inAmp: '160', icu: '25', phase: '50', npen: '50', pe: '25', ib: '130', iz: '168', rcdI: '-', rcdT: '-', isTms: true },
    { id: 'tms_3p_250', label: 'TMŞ 250A (70mm²)', curve: 'Tmş', poles: '3', inAmp: '250', icu: '36', phase: '70', npen: '70', pe: '35', ib: '200', iz: '213', rcdI: '-', rcdT: '-', isTms: true },
    { id: 'tms_3p_400', label: 'TMŞ 400A (120mm²)', curve: 'Tmş', poles: '3', inAmp: '400', icu: '36', phase: '120', npen: '120', pe: '70', ib: '280', iz: '299', rcdI: '-', rcdT: '-', isTms: true }
];

const LINYE_RCD_PRESETS = [
    { id: 'rccb_4p_25_30', label: '4P 25A 30mA (4mm²)', curve: 'Rccb', poles: '4', inAmp: '25', icu: '10', phase: '4', npen: '4', pe: '4', ib: '20', iz: '36', rcdI: '30', rcdT: '25' },
    { id: 'rccb_4p_40_30', label: '4P 40A 30mA (10mm²)', curve: 'Rccb', poles: '4', inAmp: '40', icu: '10', phase: '10', npen: '10', pe: '10', ib: '32', iz: '63', rcdI: '30', rcdT: '25' },
    { id: 'rccb_4p_63_30', label: '4P 63A 30mA (16mm²)', curve: 'Rccb', poles: '4', inAmp: '63', icu: '10', phase: '16', npen: '16', pe: '16', ib: '50', iz: '85', rcdI: '30', rcdT: '25' },
    { id: 'rccb_4p_63_300', label: '4P 63A 300mA (16mm²)', curve: 'Rccb', poles: '4', inAmp: '63', icu: '10', phase: '16', npen: '16', pe: '16', ib: '50', iz: '85', rcdI: '300', rcdT: '35' },
    { id: 'rccb_4p_100_300', label: '4P 100A 300mA (35mm²)', curve: 'Rccb', poles: '4', inAmp: '100', icu: '10', phase: '35', npen: '35', pe: '16', ib: '80', iz: '138', rcdI: '300', rcdT: '35' },
    { id: 'rccb_2p_25_30', label: '2P 25A 30mA (4mm²)', curve: 'Rccb', poles: '2', inAmp: '25', icu: '6', phase: '4', npen: '4', pe: '4', ib: '20', iz: '36', rcdI: '30', rcdT: '25' },
    { id: 'rccb_2p_40_30', label: '2P 40A 30mA (6mm²)', curve: 'Rccb', poles: '2', inAmp: '40', icu: '6', phase: '6', npen: '6', pe: '6', ib: '32', iz: '46', rcdI: '30', rcdT: '25' }
];

const LINYE_EXIT_PRESETS = [
    { id: 'mcb_1p_b10', label: '1P B10 (1,5mm²)', curve: 'B', poles: '1', inAmp: '10', icu: '6', phase: '1,5', npen: '1,5', pe: '1,5', ib: '8', iz: '19,5' },
    { id: 'mcb_1p_b16', label: '1P B16 (2,5mm²)', curve: 'B', poles: '1', inAmp: '16', icu: '6', phase: '2,5', npen: '2,5', pe: '2,5', ib: '12', iz: '27' },
    { id: 'mcb_1p_c10', label: '1P C10 (1,5mm²)', curve: 'C', poles: '1', inAmp: '10', icu: '6', phase: '1,5', npen: '1,5', pe: '1,5', ib: '8', iz: '19,5' },
    { id: 'mcb_1p_c16', label: '1P C16 (2,5mm²)', curve: 'C', poles: '1', inAmp: '16', icu: '6', phase: '2,5', npen: '2,5', pe: '2,5', ib: '12', iz: '27' },
    { id: 'mcb_1p_c20', label: '1P C20 (4mm²)', curve: 'C', poles: '1', inAmp: '20', icu: '6', phase: '4', npen: '4', pe: '4', ib: '16', iz: '36' },
    { id: 'mcb_1p_c25', label: '1P C25 (4mm²)', curve: 'C', poles: '1', inAmp: '25', icu: '6', phase: '4', npen: '4', pe: '4', ib: '20', iz: '36' },
    { id: 'mcb_1p_c32', label: '1P C32 (6mm²)', curve: 'C', poles: '1', inAmp: '32', icu: '6', phase: '6', npen: '6', pe: '6', ib: '25', iz: '46' },
    { id: 'mcb_3p_c16', label: '3P C16 (2,5mm²)', curve: 'C', poles: '3', inAmp: '16', icu: '10', phase: '2,5', npen: '2,5', pe: '2,5', ib: '12', iz: '27' },
    { id: 'mcb_3p_c25', label: '3P C25 (4mm²)', curve: 'C', poles: '3', inAmp: '25', icu: '10', phase: '4', npen: '4', pe: '4', ib: '20', iz: '36' },
    { id: 'mcb_3p_c32', label: '3P C32 (6mm²)', curve: 'C', poles: '3', inAmp: '32', icu: '10', phase: '6', npen: '6', pe: '6', ib: '26', iz: '46' },
    { id: 'mcb_3p_c40', label: '3P C40 (10mm²)', curve: 'C', poles: '3', inAmp: '40', icu: '10', phase: '10', npen: '10', pe: '10', ib: '32', iz: '63' }
];

const LINYE_GROUP_BUILTIN_TEMPLATES = [
    {
        id: 'full_set',
        label: 'Şalter + KAKR + Sigorta',
        shortLabel: 'Şalter · KAKR · Sig.',
        config: {
            prefix: 'Ayd',
            autoNum: false,
            feederEnabled: true,
            feederName: 'besleme',
            feederPresetId: 'mcb_3p_c25',
            rcdEnabled: true,
            rcdName: 'kakr',
            rcdPresetId: 'rccb_4p_25_30',
            exits: [{ presetId: 'mcb_1p_c16', suffix: 'sigorta', count: 10 }]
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
            feederPresetId: 'mcb_3p_c25',
            rcdEnabled: true,
            rcdName: 'kakr',
            rcdPresetId: 'rccb_4p_25_30',
            exits: [{ presetId: 'mcb_1p_c16', suffix: 'sigorta', count: 10 }]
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
            feederPresetId: 'mcb_3p_c32',
            rcdEnabled: false,
            rcdName: 'kakr',
            rcdPresetId: 'rccb_4p_40_30',
            exits: [{ presetId: 'mcb_1p_c20', suffix: 'sigorta', count: 6 }]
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
            feederPresetId: 'tms_3p_250',
            rcdEnabled: false,
            rcdName: 'kakr',
            rcdPresetId: 'rccb_4p_100_300',
            exits: []
        }
    },
    {
        id: 'tms_set',
        label: 'TMŞ + KAKR + Sigorta',
        shortLabel: 'TMŞ · KAKR · Sig.',
        config: {
            prefix: 'Kat',
            autoNum: false,
            feederEnabled: true,
            feederName: 'şalter',
            feederPresetId: 'tms_3p_100',
            rcdEnabled: true,
            rcdName: 'kakr',
            rcdPresetId: 'rccb_4p_100_300',
            exits: [{ presetId: 'mcb_3p_c25', suffix: 'sigorta', count: 6 }]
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
            feederPresetId: 'mcb_3p_c25',
            rcdEnabled: false,
            rcdName: 'kakr',
            rcdPresetId: 'rccb_4p_25_30',
            exits: [{ presetId: 'mcb_1p_c16', suffix: 'sigorta', count: 10 }]
        }
    }
];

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

function buildLinyeRowObject(name, spec, rcdOverride = null) {
    const rcdI = rcdOverride ? rcdOverride.rcdI : (spec.rcdI ?? '-');
    const rcdT = rcdOverride ? rcdOverride.rcdT : (spec.rcdT ?? '-');
    return {
        '405e297d-cea7-45ec-9c1e-6e2116cfb541': name,
        '7f4bdff7-97bd-47dd-8151-7eacc32f5d8e': spec.curve || '',
        '8c397b2d-a229-4bc9-b4ff-5fc78dd5a102': spec.poles || '',
        'bd17d9ca-3087-4406-9f16-867d10642df6': spec.inAmp || '',
        'ee0ef618-52cb-4dd9-9361-15200dcee077': spec.icu || '',
        '8e43f81a-34b3-4c8e-9baf-e4161f5ba11e': spec.phase || '',
        '07697e7d-212a-4c84-be0e-fd64e539b5b0': spec.npen || '',
        'e16540f3-b6b7-486a-8f40-2722add48bb7': spec.pe || '',
        '16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437': spec.ib || '',
        'd3bb692d-56ca-4b1b-b609-81198be785b0': spec.iz || '',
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

function computeLinyeGroupPreview(st) {
    const parts = [];
    let total = 0;
    let totalExits = 0;
    if (st.feederEnabled) {
        const fSpec = LINYE_FEEDER_PRESETS.find(x => x.id === st.feederPresetId) || LINYE_FEEDER_PRESETS[0];
        parts.push({ label: `1× ${combineLinyePartName(st.prefix, st.feederName)}`, meta: `${fSpec.curve} ${fSpec.poles}P ${fSpec.inAmp}A`, count: 1 });
        total += 1;
    }
    if (st.rcdEnabled) {
        const rSpec = LINYE_RCD_PRESETS.find(x => x.id === st.rcdPresetId) || LINYE_RCD_PRESETS[0];
        parts.push({ label: `1× ${combineLinyePartName(st.prefix, st.rcdName)}`, meta: `${rSpec.poles}P ${rSpec.inAmp}A ${rSpec.rcdI}mA`, count: 1 });
        total += 1;
    }
    (st.exits || []).forEach(ex => {
        const cnt = Math.max(0, Math.min(100, parseInt(ex.count, 10) || 0));
        if (cnt <= 0) return;
        const eSpec = LINYE_EXIT_PRESETS.find(x => x.id === ex.presetId) || LINYE_EXIT_PRESETS[3];
        parts.push({ label: `${cnt}× ${combineLinyePartName(st.prefix, ex.suffix)}`, meta: `${eSpec.poles}P ${eSpec.curve}${eSpec.inAmp}A`, count: cnt });
        total += cnt;
        totalExits += cnt;
    });
    return { parts, total, totalExits };
}

function generateLinyeGroupRows(st) {
    const rows = [];
    const rSpec = st.rcdEnabled ? (LINYE_RCD_PRESETS.find(x => x.id === st.rcdPresetId) || LINYE_RCD_PRESETS[0]) : null;
    if (st.feederEnabled) {
        const fSpec = LINYE_FEEDER_PRESETS.find(x => x.id === st.feederPresetId) || LINYE_FEEDER_PRESETS[0];
        rows.push(buildLinyeRowObject(combineLinyePartName(st.prefix, st.feederName), fSpec));
    }
    if (st.rcdEnabled && rSpec) {
        rows.push(buildLinyeRowObject(combineLinyePartName(st.prefix, st.rcdName), rSpec));
    }
    const exitRcdOverride = rSpec ? { rcdI: rSpec.rcdI, rcdT: rSpec.rcdT } : { rcdI: '-', rcdT: '-' };
    (st.exits || []).forEach(ex => {
        const cnt = Math.max(0, Math.min(100, parseInt(ex.count, 10) || 0));
        if (cnt <= 0) return;
        const eSpec = LINYE_EXIT_PRESETS.find(x => x.id === ex.presetId) || LINYE_EXIT_PRESETS[3];
        const baseLabel = combineLinyePartName(st.prefix, ex.suffix);
        for (let i = 0; i < cnt; i++) {
            const rowName = st.autoNum ? `${baseLabel} ${i + 1}` : baseLabel;
            rows.push(buildLinyeRowObject(rowName, eSpec, exitRcdOverride));
        }
    });
    return rows;
}

function renderLinyeTopologyMiniSvg(cfg) {
    const fSpec = cfg.feederEnabled ? (LINYE_FEEDER_PRESETS.find(x => x.id === cfg.feederPresetId) || LINYE_FEEDER_PRESETS[0]) : null;
    const isTms = Boolean(fSpec && fSpec.isTms);
    const hasFeeder = Boolean(cfg.feederEnabled);
    const hasRcd = Boolean(cfg.rcdEnabled);
    const hasExits = Array.isArray(cfg.exits) && cfg.exits.some(ex => (parseInt(ex.count, 10) || 0) > 0);

    const blocks = [];
    if (hasFeeder) blocks.push(isTms ? 'tms' : 'mcb');
    if (hasRcd) blocks.push('rcd');
    if (hasExits) blocks.push('exits');

    const w = 112;
    const h = 42;
    const gap = 10;
    const blockWidths = { tms: 30, mcb: 24, rcd: 26, exits: 32 };
    const totalW = blocks.reduce((acc, b) => acc + blockWidths[b], 0) + Math.max(0, blocks.length - 1) * gap;
    let curX = Math.max(10, Math.round((w - totalW) / 2));

    let svgParts = [];
    // Sol besleme bara çizgisi
    svgParts.push(`<line x1="4" y1="21" x2="${curX}" y2="21" stroke="var(--lgb-wire)" stroke-width="1.6"/>`);
    svgParts.push(`<circle cx="4" cy="21" r="2.2" fill="var(--lgb-wire)"/>`);

    blocks.forEach((b, idx) => {
        const bw = blockWidths[b];
        if (idx > 0) {
            svgParts.push(`<line x1="${curX - gap}" y1="21" x2="${curX}" y2="21" stroke="var(--lgb-wire)" stroke-width="1.6"/>`);
        }
        if (b === 'tms') {
            svgParts.push(`
                <rect x="${curX}" y="6" width="${bw}" height="30" rx="4" fill="var(--lgb-card-fill)" stroke="var(--lgb-tms-accent)" stroke-width="1.7"/>
                <rect x="${curX + 1}" y="7" width="${bw - 2}" height="5" rx="2" fill="var(--lgb-tms-accent)"/>
                <rect x="${curX + 10}" y="15" width="10" height="9" rx="1.5" fill="var(--lgb-tms-accent)" opacity="0.22" stroke="var(--lgb-tms-accent)" stroke-width="1"/>
                <line x1="${curX + 12}" y1="19.5" x2="${curX + 18}" y2="19.5" stroke="var(--lgb-tms-accent)" stroke-width="2" stroke-linecap="round"/>
                <text x="${curX + bw / 2}" y="33" text-anchor="middle" font-size="6.5" font-weight="800" font-family="monospace" fill="var(--lgb-text)">TMŞ</text>
            `);
        } else if (b === 'mcb') {
            svgParts.push(`
                <rect x="${curX}" y="8" width="${bw}" height="26" rx="3.5" fill="var(--lgb-card-fill)" stroke="var(--lgb-feeder-accent)" stroke-width="1.5"/>
                <rect x="${curX + 1}" y="9" width="${bw - 2}" height="4" rx="1.5" fill="var(--lgb-feeder-accent)"/>
                <line x1="${curX + 7}" y1="21" x2="${curX + 17}" y2="16" stroke="var(--lgb-feeder-accent)" stroke-width="1.8" stroke-linecap="round"/>
                <circle cx="${curX + 7}" cy="21" r="1.4" fill="var(--lgb-feeder-accent)"/>
                <text x="${curX + bw / 2}" y="31" text-anchor="middle" font-size="6.2" font-weight="800" font-family="monospace" fill="var(--lgb-text)">ŞLT</text>
            `);
        } else if (b === 'rcd') {
            svgParts.push(`
                <rect x="${curX}" y="8" width="${bw}" height="26" rx="3.5" fill="var(--lgb-card-fill)" stroke="var(--lgb-rcd-accent)" stroke-width="1.5"/>
                <rect x="${curX + 1}" y="9" width="${bw - 2}" height="4" rx="1.5" fill="var(--lgb-rcd-accent)"/>
                <rect x="${curX + 4}" y="16" width="6" height="5" rx="1" fill="var(--lgb-rcd-accent)" opacity="0.25" stroke="var(--lgb-rcd-accent)" stroke-width="0.9"/>
                <text x="${curX + 7}" y="20.2" text-anchor="middle" font-size="4.6" font-weight="800" fill="var(--lgb-rcd-accent)">T</text>
                <line x1="${curX + 13}" y1="21" x2="${curX + 21}" y2="16.5" stroke="var(--lgb-rcd-accent)" stroke-width="1.6" stroke-linecap="round"/>
                <text x="${curX + bw / 2}" y="31" text-anchor="middle" font-size="6.2" font-weight="800" font-family="monospace" fill="var(--lgb-rcd-accent)">IΔn</text>
            `);
        } else if (b === 'exits') {
            // Dağıtım tarağı + 3 minik çıkış sigortası
            const bx = curX;
            svgParts.push(`
                <line x1="${bx}" y1="10" x2="${bx}" y2="32" stroke="var(--lgb-wire)" stroke-width="1.5"/>
                <line x1="${bx}" y1="11" x2="${bx + 5}" y2="11" stroke="var(--lgb-wire)" stroke-width="1.3"/>
                <line x1="${bx}" y1="21" x2="${bx + 5}" y2="21" stroke="var(--lgb-wire)" stroke-width="1.3"/>
                <line x1="${bx}" y1="31" x2="${bx + 5}" y2="31" stroke="var(--lgb-wire)" stroke-width="1.3"/>
                <rect x="${bx + 5}" y="6.5" width="26" height="8.5" rx="2" fill="var(--lgb-card-fill)" stroke="var(--lgb-exit-accent)" stroke-width="1.3"/>
                <rect x="${bx + 5}" y="16.8" width="26" height="8.5" rx="2" fill="var(--lgb-card-fill)" stroke="var(--lgb-exit-accent)" stroke-width="1.3"/>
                <rect x="${bx + 5}" y="27" width="26" height="8.5" rx="2" fill="var(--lgb-card-fill)" stroke="var(--lgb-exit-accent)" stroke-width="1.3"/>
                <line x1="${bx + 9}" y1="10.8" x2="${bx + 26}" y2="10.8" stroke="var(--lgb-exit-accent)" stroke-width="1.5" stroke-linecap="round"/>
                <line x1="${bx + 9}" y1="21" x2="${bx + 26}" y2="21" stroke="var(--lgb-exit-accent)" stroke-width="1.5" stroke-linecap="round"/>
                <line x1="${bx + 9}" y1="31.2" x2="${bx + 26}" y2="31.2" stroke="var(--lgb-exit-accent)" stroke-width="1.5" stroke-linecap="round"/>
            `);
        }
        curX += bw + gap;
    });

    return `<svg viewBox="0 0 ${w} ${h}" class="w-full h-10 block select-none" aria-hidden="true">${svgParts.join('')}</svg>`;
}

function renderLinyeLiveInteractiveSvg(st) {
    const fSpec = LINYE_FEEDER_PRESETS.find(x => x.id === st.feederPresetId) || LINYE_FEEDER_PRESETS[0];
    const rSpec = LINYE_RCD_PRESETS.find(x => x.id === st.rcdPresetId) || LINYE_RCD_PRESETS[0];
    const prev = computeLinyeGroupPreview(st);
    const activeNode = st.activeNode || (st.feederEnabled ? 'feeder' : (st.rcdEnabled ? 'rcd' : 'exits'));

    const fIsTms = Boolean(fSpec.isTms);
    const fAccent = fIsTms ? 'var(--lgb-tms-accent)' : 'var(--lgb-feeder-accent)';
    const fTitle = escapeHtml(truncSvgText(combineLinyePartName(st.prefix, st.feederName), 13));
    const fRating = escapeHtml(fIsTms ? `TMŞ ${fSpec.inAmp}A` : `${fSpec.curve} ${fSpec.poles}P · ${fSpec.inAmp}A`);
    const fCable = escapeHtml(`${fSpec.phase}mm² · ${fSpec.ib}/${fSpec.iz}A`);

    const rTitle = escapeHtml(truncSvgText(combineLinyePartName(st.prefix, st.rcdName), 13));
    const rRating = escapeHtml(`${rSpec.poles}P · ${rSpec.inAmp}A`);
    const rSub = escapeHtml(`${rSpec.rcdI}mA · ${rSpec.phase}mm²`);

    const activeExits = (st.exits || []).filter(ex => (parseInt(ex.count, 10) || 0) > 0);
    const hasExits = activeExits.length > 0;
    const firstExit = activeExits[0];
    const firstExitSpec = firstExit ? (LINYE_EXIT_PRESETS.find(x => x.id === firstExit.presetId) || LINYE_EXIT_PRESETS[3]) : null;

    let exitLine1 = '';
    let exitLine2 = '';
    if (activeExits.length === 1 && firstExitSpec) {
        exitLine1 = escapeHtml(`${firstExitSpec.poles}P ${firstExitSpec.curve}${firstExitSpec.inAmp}A · ${firstExitSpec.phase}mm²`);
        exitLine2 = escapeHtml(truncSvgText(combineLinyePartName(st.prefix, firstExit.suffix), 14));
    } else if (activeExits.length > 1) {
        const s1 = LINYE_EXIT_PRESETS.find(x => x.id === activeExits[0].presetId) || LINYE_EXIT_PRESETS[3];
        const s2 = LINYE_EXIT_PRESETS.find(x => x.id === activeExits[1].presetId) || LINYE_EXIT_PRESETS[0];
        exitLine1 = escapeHtml(`${activeExits[0].count}× ${s1.curve}${s1.inAmp}A  +  ${activeExits[1].count}× ${s2.curve}${s2.inAmp}A`);
        exitLine2 = activeExits.length > 2
            ? escapeHtml(`+${activeExits.length - 2} farklı çıkış daha`)
            : escapeHtml(`${activeExits.length} karma çıkış grubu`);
    }

    const focusPointer = (cx) => `
        <polygon points="${cx - 6},109 ${cx + 6},109 ${cx},116" fill="var(--lgb-focus)"/>
    `;

    // Flow caption at bottom
    const flowSteps = ['Bara'];
    if (st.feederEnabled) flowSteps.push(fIsTms ? `TMŞ ${fSpec.inAmp}A` : `${fSpec.curve}${fSpec.inAmp}A`);
    if (st.rcdEnabled) flowSteps.push(`KAKR ${rSpec.rcdI}mA`);
    if (hasExits) flowSteps.push(`${prev.totalExits}× Çıkış`);
    const flowCaption = prev.total > 0
        ? `${flowSteps.join(' → ')}   •   Toplam ${prev.total} satır`
        : 'Başlamak için şemadan bir bloğa dokunun';

    const wire12Color = (st.feederEnabled || st.rcdEnabled || hasExits) ? 'var(--lgb-wire)' : 'var(--lgb-wire-off)';
    const wire23Color = hasExits ? 'var(--lgb-wire)' : 'var(--lgb-wire-off)';

    return `
        <svg viewBox="0 0 360 134" class="w-full h-auto block select-none rounded-xl border border-slate-200" style="background: var(--lgb-bg);" role="img" aria-label="Canlı pano grup şeması">
            <defs>
                <pattern id="lgbTechGrid" width="12" height="12" patternUnits="userSpaceOnUse">
                    <path d="M 12 0 L 0 0 0 12" fill="none" stroke="var(--lgb-grid)" stroke-width="0.6" opacity="0.65"/>
                </pattern>
            </defs>
            <rect width="360" height="134" fill="url(#lgbTechGrid)"/>

            <!-- SOL ANA BARA (L1 / L2 / L3) -->
            <rect x="7" y="18" width="4" height="80" rx="2" fill="var(--lgb-wire)"/>
            <circle cx="9" cy="30" r="2.2" fill="#f59e0b"/>
            <circle cx="9" cy="58" r="2.2" fill="#0284c7"/>
            <circle cx="9" cy="86" r="2.2" fill="#10b981"/>
            <line x1="11" y1="58" x2="24" y2="58" stroke="${wire12Color}" stroke-width="2"/>

            <!-- BAĞLANTI 1 -> 2 -->
            <line x1="112" y1="58" x2="130" y2="58" stroke="${wire12Color}" stroke-width="2" ${(!st.rcdEnabled && !hasExits) ? 'stroke-dasharray="3 3"' : ''}/>
            <polygon points="124,54.5 129.5,58 124,61.5" fill="${wire12Color}"/>

            <!-- BAĞLANTI 2 -> 3 (DAĞITIM TARAĞI) -->
            <line x1="218" y1="58" x2="232" y2="58" stroke="${wire23Color}" stroke-width="2" ${!hasExits ? 'stroke-dasharray="3 3"' : ''}/>
            ${hasExits ? `
                <line x1="232" y1="30" x2="232" y2="86" stroke="var(--lgb-wire)" stroke-width="2"/>
                <line x1="232" y1="30" x2="240" y2="30" stroke="var(--lgb-wire)" stroke-width="1.8"/>
                <line x1="232" y1="58" x2="240" y2="58" stroke="var(--lgb-wire)" stroke-width="1.8"/>
                <line x1="232" y1="86" x2="240" y2="86" stroke="var(--lgb-wire)" stroke-width="1.8"/>
            ` : `
                <line x1="232" y1="58" x2="240" y2="58" stroke="var(--lgb-wire-off)" stroke-width="1.8" stroke-dasharray="3 3"/>
            `}

            <!-- 1. BLOK: GRUP ŞALTERİ / ANA TMŞ -->
            <g class="lgb-svg-node" onclick="selectOrToggleLinyeSvgNode('feeder')">
                ${st.feederEnabled ? `
                    ${activeNode === 'feeder' ? `<rect x="21" y="11" width="94" height="94" rx="10" fill="none" stroke="var(--lgb-focus)" stroke-width="2.4"/>` : ''}
                    <rect x="24" y="14" width="88" height="88" rx="8" fill="var(--lgb-card-fill)" stroke="${fAccent}" stroke-width="1.6"/>
                    <path d="M 24 22 Q 24 14 32 14 L 104 14 Q 112 14 112 22 L 112 31 L 24 31 Z" fill="${fAccent}"/>
                    <text x="31" y="25.5" font-size="7.5" font-weight="800" font-family="sans-serif" fill="#ffffff" letter-spacing="0.4">${fIsTms ? 'ANA TMŞ' : 'GRUP ŞALTER'}</text>
                    <!-- Kapat X -->
                    <g onclick="event.stopPropagation(); toggleLinyeSvgNodeEnabled('feeder')" style="cursor:pointer;">
                        <circle cx="103" cy="22.5" r="6" fill="rgba(255,255,255,0.2)"/>
                        <text x="103" y="25.3" text-anchor="middle" font-size="9" font-weight="800" fill="#ffffff">×</text>
                    </g>
                    <!-- Şalter sembolü -->
                    ${fIsTms ? `
                        <rect x="54" y="36" width="28" height="16" rx="3" fill="${fAccent}" opacity="0.14" stroke="${fAccent}" stroke-width="1.2"/>
                        <rect x="61" y="40" width="14" height="8" rx="1.5" fill="${fAccent}"/>
                        <line x1="65" y1="44" x2="71" y2="44" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>
                    ` : `
                        <line x1="48" y1="45" x2="57" y2="45" stroke="var(--lgb-wire)" stroke-width="1.5"/>
                        <line x1="57" y1="45" x2="76" y2="37" stroke="${fAccent}" stroke-width="2.2" stroke-linecap="round"/>
                        <circle cx="57" cy="45" r="2" fill="${fAccent}"/>
                        <circle cx="77" cy="45" r="2" fill="var(--lgb-wire)"/>
                        <line x1="77" y1="45" x2="88" y2="45" stroke="var(--lgb-wire)" stroke-width="1.5"/>
                    `}
                    <text x="68" y="67" text-anchor="middle" font-size="10.5" font-weight="800" font-family="monospace" fill="var(--lgb-text)">${fRating}</text>
                    <text x="68" y="80" text-anchor="middle" font-size="7.8" font-weight="600" font-family="monospace" fill="var(--lgb-subtext)">${fCable}</text>
                    <text x="68" y="94" text-anchor="middle" font-size="8.2" font-weight="700" font-family="sans-serif" fill="var(--lgb-text)">${fTitle}</text>
                    ${activeNode === 'feeder' ? focusPointer(68) : ''}
                ` : `
                    <line x1="24" y1="58" x2="112" y2="58" stroke="var(--lgb-wire)" stroke-width="2" stroke-dasharray="4 3"/>
                    <rect x="26" y="24" width="84" height="68" rx="8" fill="var(--lgb-ghost-fill)" stroke="${activeNode === 'feeder' ? 'var(--lgb-focus)' : 'var(--lgb-card-stroke)'}" stroke-width="${activeNode === 'feeder' ? '2' : '1.4'}" stroke-dasharray="4 3" opacity="0.92"/>
                    <circle cx="68" cy="48" r="10" fill="var(--lgb-card-fill)" stroke="var(--lgb-card-stroke)" stroke-width="1.2"/>
                    <text x="68" y="52" text-anchor="middle" font-size="13" font-weight="800" fill="var(--lgb-subtext)">+</text>
                    <text x="68" y="72" text-anchor="middle" font-size="8.5" font-weight="700" font-family="sans-serif" fill="var(--lgb-subtext)">Şalter Ekle</text>
                    <text x="68" y="83" text-anchor="middle" font-size="7" font-family="sans-serif" fill="var(--lgb-subtext)" opacity="0.8">(Şaltersiz)</text>
                    ${activeNode === 'feeder' ? focusPointer(68) : ''}
                `}
            </g>

            <!-- 2. BLOK: KAÇAK AKIM (KAKR / RCCB) -->
            <g class="lgb-svg-node" onclick="selectOrToggleLinyeSvgNode('rcd')">
                ${st.rcdEnabled ? `
                    ${activeNode === 'rcd' ? `<rect x="127" y="11" width="94" height="94" rx="10" fill="none" stroke="var(--lgb-focus)" stroke-width="2.4"/>` : ''}
                    <rect x="130" y="14" width="88" height="88" rx="8" fill="var(--lgb-card-fill)" stroke="var(--lgb-rcd-accent)" stroke-width="1.6"/>
                    <path d="M 130 22 Q 130 14 138 14 L 210 14 Q 218 14 218 22 L 218 31 L 130 31 Z" fill="var(--lgb-rcd-accent)"/>
                    <text x="137" y="25.5" font-size="7.5" font-weight="800" font-family="sans-serif" fill="#ffffff" letter-spacing="0.4">KAKR · RCCB</text>
                    <!-- Kapat X -->
                    <g onclick="event.stopPropagation(); toggleLinyeSvgNodeEnabled('rcd')" style="cursor:pointer;">
                        <circle cx="209" cy="22.5" r="6" fill="rgba(255,255,255,0.22)"/>
                        <text x="209" y="25.3" text-anchor="middle" font-size="9" font-weight="800" fill="#ffffff">×</text>
                    </g>
                    <!-- Test butonu + toroid sembolü -->
                    <rect x="143" y="37" width="14" height="13" rx="2.5" fill="var(--lgb-rcd-accent)" opacity="0.18" stroke="var(--lgb-rcd-accent)" stroke-width="1.2"/>
                    <text x="150" y="46.5" text-anchor="middle" font-size="8.5" font-weight="800" font-family="monospace" fill="var(--lgb-rcd-accent)">T</text>
                    <ellipse cx="182" cy="43.5" rx="11" ry="6" fill="none" stroke="var(--lgb-rcd-accent)" stroke-width="1.6"/>
                    <line x1="166" y1="43.5" x2="198" y2="43.5" stroke="var(--lgb-wire)" stroke-width="1.3"/>
                    <text x="174" y="67" text-anchor="middle" font-size="10.5" font-weight="800" font-family="monospace" fill="var(--lgb-text)">${rRating}</text>
                    <text x="174" y="80" text-anchor="middle" font-size="8" font-weight="700" font-family="monospace" fill="var(--lgb-rcd-accent)">${rSub}</text>
                    <text x="174" y="94" text-anchor="middle" font-size="8.2" font-weight="700" font-family="sans-serif" fill="var(--lgb-text)">${rTitle}</text>
                    ${activeNode === 'rcd' ? focusPointer(174) : ''}
                ` : `
                    <line x1="130" y1="58" x2="218" y2="58" stroke="${wire23Color}" stroke-width="2" stroke-dasharray="4 3"/>
                    <rect x="132" y="24" width="84" height="68" rx="8" fill="var(--lgb-ghost-fill)" stroke="${activeNode === 'rcd' ? 'var(--lgb-focus)' : 'var(--lgb-card-stroke)'}" stroke-width="${activeNode === 'rcd' ? '2' : '1.4'}" stroke-dasharray="4 3" opacity="0.92"/>
                    <circle cx="174" cy="48" r="10" fill="var(--lgb-card-fill)" stroke="var(--lgb-card-stroke)" stroke-width="1.2"/>
                    <text x="174" y="52" text-anchor="middle" font-size="13" font-weight="800" fill="var(--lgb-subtext)">+</text>
                    <text x="174" y="72" text-anchor="middle" font-size="8.5" font-weight="700" font-family="sans-serif" fill="var(--lgb-subtext)">KAKR Ekle</text>
                    <text x="174" y="83" text-anchor="middle" font-size="7" font-family="sans-serif" fill="var(--lgb-subtext)" opacity="0.8">(KAKR yok)</text>
                    ${activeNode === 'rcd' ? focusPointer(174) : ''}
                `}
            </g>

            <!-- 3. BLOK: ÇIKIŞ SİGORTALARI -->
            <g class="lgb-svg-node" onclick="selectOrToggleLinyeSvgNode('exits')">
                ${hasExits ? `
                    <!-- Çoklu sigorta yığın efekti -->
                    ${prev.totalExits > 1 ? `<rect x="246" y="18" width="104" height="86" rx="8" fill="var(--lgb-card-fill)" stroke="var(--lgb-exit-accent)" stroke-width="1.1" opacity="0.45"/>` : ''}
                    ${activeNode === 'exits' ? `<rect x="237" y="11" width="110" height="94" rx="10" fill="none" stroke="var(--lgb-focus)" stroke-width="2.4"/>` : ''}
                    <rect x="240" y="14" width="104" height="88" rx="8" fill="var(--lgb-card-fill)" stroke="var(--lgb-exit-accent)" stroke-width="1.6"/>
                    <path d="M 240 22 Q 240 14 248 14 L 336 14 Q 344 14 344 22 L 344 31 L 240 31 Z" fill="var(--lgb-exit-accent)"/>
                    <text x="247" y="25.5" font-size="7.3" font-weight="800" font-family="sans-serif" fill="#ffffff" letter-spacing="0.3">ÇIKIŞLAR</text>
                    <!-- Adet Rozeti -->
                    <rect x="309" y="16.5" width="31" height="12" rx="4" fill="#0f172a"/>
                    <text x="324.5" y="25" text-anchor="middle" font-size="8.2" font-weight="800" font-family="monospace" fill="#ffffff">×${prev.totalExits}</text>
                    <!-- Mini DIN-ray MCB çizimi (3 sigorta) -->
                    <g opacity="0.9">
                        <rect x="253" y="36" width="22" height="17" rx="2.5" fill="var(--lgb-exit-accent)" opacity="0.14" stroke="var(--lgb-exit-accent)" stroke-width="1.1"/>
                        <line x1="259" y1="45" x2="269" y2="45" stroke="var(--lgb-exit-accent)" stroke-width="2.2" stroke-linecap="round"/>
                        <rect x="281" y="36" width="22" height="17" rx="2.5" fill="var(--lgb-exit-accent)" opacity="0.14" stroke="var(--lgb-exit-accent)" stroke-width="1.1"/>
                        <line x1="287" y1="45" x2="297" y2="45" stroke="var(--lgb-exit-accent)" stroke-width="2.2" stroke-linecap="round"/>
                        <rect x="309" y="36" width="22" height="17" rx="2.5" fill="var(--lgb-exit-accent)" opacity="0.14" stroke="var(--lgb-exit-accent)" stroke-width="1.1"/>
                        <line x1="315" y1="45" x2="325" y2="45" stroke="var(--lgb-exit-accent)" stroke-width="2.2" stroke-linecap="round"/>
                    </g>
                    <text x="292" y="70" text-anchor="middle" font-size="8.8" font-weight="800" font-family="monospace" fill="var(--lgb-text)">${exitLine1}</text>
                    <text x="292" y="84" text-anchor="middle" font-size="8" font-weight="600" font-family="sans-serif" fill="var(--lgb-subtext)">${exitLine2}</text>
                    <text x="292" y="96" text-anchor="middle" font-size="7" font-weight="600" font-family="sans-serif" fill="var(--lgb-exit-accent)">${st.autoNum ? 'Numaralı (1,2,3)' : 'Otomatik gruplanır'}</text>
                    ${activeNode === 'exits' ? focusPointer(292) : ''}
                ` : `
                    <rect x="242" y="24" width="102" height="68" rx="8" fill="var(--lgb-ghost-fill)" stroke="${activeNode === 'exits' ? 'var(--lgb-focus)' : 'var(--lgb-card-stroke)'}" stroke-width="${activeNode === 'exits' ? '2' : '1.4'}" stroke-dasharray="4 3" opacity="0.92"/>
                    <circle cx="293" cy="48" r="10" fill="var(--lgb-card-fill)" stroke="var(--lgb-card-stroke)" stroke-width="1.2"/>
                    <text x="293" y="52" text-anchor="middle" font-size="13" font-weight="800" fill="var(--lgb-subtext)">+</text>
                    <text x="293" y="72" text-anchor="middle" font-size="8.5" font-weight="700" font-family="sans-serif" fill="var(--lgb-subtext)">Çıkış Sigortası Ekle</text>
                    <text x="293" y="83" text-anchor="middle" font-size="7" font-family="sans-serif" fill="var(--lgb-subtext)" opacity="0.8">(Tekli şalter)</text>
                    ${activeNode === 'exits' ? focusPointer(293) : ''}
                `}
            </g>

            <!-- ALT AKIŞ ÖZETİ -->
            <text x="180" y="128" text-anchor="middle" font-size="8.3" font-weight="700" font-family="monospace" fill="var(--lgb-subtext)">${escapeHtml(flowCaption)}</text>
        </svg>
    `;
}

function getDefaultLinyeGroupBuilderState(tKey = 'topic_3_3') {
    const base = JSON.parse(JSON.stringify(LINYE_GROUP_BUILTIN_TEMPLATES[0].config));
    return Object.assign({ tKey, activeTemplateId: 'full_set', activeNode: 'exits' }, base);
}

function openLinyeGroupBuilderModal(tKey = 'topic_3_3') {
    if (!AppState.linyeGroupBuilder) {
        AppState.linyeGroupBuilder = getDefaultLinyeGroupBuilderState(tKey);
    } else {
        AppState.linyeGroupBuilder.tKey = tKey;
        if (!AppState.linyeGroupBuilder.activeNode) {
            AppState.linyeGroupBuilder.activeNode = AppState.linyeGroupBuilder.feederEnabled ? 'feeder' : (AppState.linyeGroupBuilder.rcdEnabled ? 'rcd' : 'exits');
        }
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
    const exitsTab = document.getElementById('lgbTabExitsBtn');
    if (exitsTab) {
        exitsTab.textContent = prev.totalExits > 0 ? `● Çıkış (${prev.totalExits})` : '○ Çıkış';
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

function renderLinyeGroupNodeInspector(st) {
    const activeNode = st.activeNode || 'exits';
    const mcbFeeders = LINYE_FEEDER_PRESETS.filter(p => !p.isTms);
    const tmsFeeders = LINYE_FEEDER_PRESETS.filter(p => p.isTms);

    if (activeNode === 'feeder') {
        const fSpec = LINYE_FEEDER_PRESETS.find(x => x.id === st.feederPresetId) || LINYE_FEEDER_PRESETS[0];
        return `
            <div class="p-2.5 rounded-xl border border-slate-300 border-l-4 ${fSpec.isTms ? 'border-l-amber-600' : 'border-l-slate-900'} bg-white space-y-2">
                <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 min-w-0">
                        <span class="font-bold text-xs text-slate-900 truncate">Grup Şalteri / Ana TMŞ</span>
                    </div>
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
                ${st.feederEnabled ? `
                    <div class="space-y-1.5">
                        <div class="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Grup Şalteri (MCB)</div>
                        <div class="flex items-center gap-1 flex-wrap">
                            ${mcbFeeders.map(p => {
                                const active = st.feederPresetId === p.id;
                                return `
                                    <button type="button" onclick="selectLinyeGroupFeederPreset('${p.id}')"
                                        class="h-7 px-2 rounded-md font-mono text-[10px] font-semibold border transition ${
                                            active
                                                ? 'bg-slate-900 text-white border-slate-900'
                                                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                                        }">
                                        ${p.label}
                                    </button>
                                `;
                            }).join('')}
                        </div>
                        <div class="text-[10px] font-bold text-slate-500 uppercase tracking-wide pt-0.5">Kompakt Şalter (TMŞ)</div>
                        <div class="flex items-center gap-1 flex-wrap">
                            ${tmsFeeders.map(p => {
                                const active = st.feederPresetId === p.id;
                                return `
                                    <button type="button" onclick="selectLinyeGroupFeederPreset('${p.id}')"
                                        class="h-7 px-2 rounded-md font-mono text-[10px] font-semibold border transition ${
                                            active
                                                ? 'bg-amber-700 text-white border-amber-700'
                                                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                                        }">
                                        ${p.label}
                                    </button>
                                `;
                            }).join('')}
                        </div>
                    </div>
                ` : `
                    <div class="text-[11px] text-slate-500 py-1">Bu grup şaltersiz kuruluyor. Eklemek için yukarıdaki <strong>Ekle</strong> butonuna veya şemadaki <strong>+ Şalter</strong> kutusuna dokunun.</div>
                `}
            </div>
        `;
    }

    if (activeNode === 'rcd') {
        return `
            <div class="p-2.5 rounded-xl border border-slate-300 border-l-4 border-l-emerald-600 bg-white space-y-2">
                <div class="flex items-center justify-between gap-2">
                    <span class="font-bold text-xs text-slate-900">Kaçak Akım Rölesi (KAKR)</span>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <input type="text" value="${escapeHtml(st.rcdName || '')}" placeholder="kakr"
                            oninput="setLinyeGroupBuilderField('rcdName', this.value, false)"
                            class="w-24 h-7 border border-slate-300 rounded-md px-2 text-[11px] font-medium bg-white text-slate-800 focus:border-slate-500 focus:outline-none">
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
                    <div class="flex items-center gap-1 flex-wrap">
                        ${LINYE_RCD_PRESETS.map(p => {
                            const active = st.rcdPresetId === p.id;
                            return `
                                <button type="button" onclick="selectLinyeGroupRcdPreset('${p.id}')"
                                    class="h-7 px-2 rounded-md font-mono text-[10px] font-semibold border transition ${
                                        active
                                            ? 'bg-emerald-700 text-white border-emerald-700'
                                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                                    }">
                                    ${p.label}
                                </button>
                            `;
                        }).join('')}
                    </div>
                ` : `
                    <div class="text-[11px] text-slate-500 py-1">Bu grupta kaçak akım rölesi yok. Eklemek için <strong>Ekle</strong> veya şemadaki <strong>+ KAKR</strong> kutusuna dokunun.</div>
                `}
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
                <div class="text-[11px] text-slate-500 py-1">Çıkış sigortası yok. Eklemek için <strong>+ Farklı Çıkış</strong> butonuna dokunun.</div>
            ` : `
                <div class="space-y-2">
                    ${st.exits.map((ex, eIdx) => `
                        <div class="p-2 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1.5">
                            <div class="flex items-center gap-1.5">
                                <select onchange="updateLinyeGroupExit(${eIdx}, 'presetId', this.value, true)"
                                    class="flex-1 h-7 border border-slate-300 rounded-md px-1.5 text-[11px] font-mono font-semibold bg-white text-slate-900 focus:outline-none">
                                    ${LINYE_EXIT_PRESETS.map(ep => `
                                        <option value="${ep.id}" ${ex.presetId === ep.id ? 'selected' : ''}>${ep.label}</option>
                                    `).join('')}
                                </select>
                                <input type="text" value="${escapeHtml(ex.suffix || '')}" placeholder="sigorta"
                                    oninput="updateLinyeGroupExit(${eIdx}, 'suffix', this.value, false)"
                                    class="w-24 h-7 border border-slate-300 rounded-md px-2 text-[11px] font-medium bg-white text-slate-800 focus:outline-none">
                                <button type="button" onclick="removeLinyeGroupExitLine(${eIdx})" title="Bu çıkışı kaldır"
                                    class="h-7 w-7 rounded-md bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 text-xs font-bold shrink-0">
                                    ×
                                </button>
                            </div>
                            <div class="flex items-center justify-between gap-2 flex-wrap">
                                <div class="flex items-center gap-1">
                                    <button type="button" onclick="stepLinyeGroupExitCount(${eIdx}, -1)"
                                        class="h-7 w-8 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-bold text-xs active:scale-95">−</button>
                                    <input type="number" min="1" max="100" value="${ex.count}"
                                        oninput="updateLinyeGroupExit(${eIdx}, 'count', Math.max(0, Math.min(100, parseInt(this.value || '0', 10) || 0)), false)"
                                        class="w-14 h-7 border border-slate-300 rounded-md text-center font-mono font-bold text-xs bg-white text-slate-900">
                                    <button type="button" onclick="stepLinyeGroupExitCount(${eIdx}, 1)"
                                        class="h-7 w-8 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-bold text-xs active:scale-95">+</button>
                                </div>
                                <div class="flex items-center gap-1">
                                    <button type="button" onclick="stepLinyeGroupExitCount(${eIdx}, 5)"
                                        class="h-7 px-2 rounded-md bg-white hover:bg-slate-100 border border-slate-300 font-mono text-[10px] font-semibold text-slate-700 active:scale-95">+5</button>
                                    <button type="button" onclick="stepLinyeGroupExitCount(${eIdx}, 10)"
                                        class="h-7 px-2 rounded-md bg-white hover:bg-slate-100 border border-slate-300 font-mono text-[10px] font-semibold text-slate-700 active:scale-95">+10</button>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `}
        </div>
    `;
}

function renderLinyeGroupBuilderModal(useOpenModal = false) {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    const savedSets = getSavedLinyeGroupSets();
    const prev = computeLinyeGroupPreview(st);
    const activeNode = st.activeNode || 'exits';

    const bodyHtml = `
        <div class="space-y-2.5 text-xs">
            <!-- 1) GÖRSEL SVG ŞEMA KARTLARI (HIZLI GRUP SEÇİCİ) -->
            <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                    <span class="text-[10px] font-bold uppercase tracking-wide text-slate-500">1. Grup Şemasını Seçin</span>
                    <span class="text-[10px] text-slate-400">Kaydır →</span>
                </div>
                <div class="flex items-stretch gap-2 overflow-x-auto pb-1 no-scrollbar">
                    ${LINYE_GROUP_BUILTIN_TEMPLATES.map(tpl => {
                        const isActive = st.activeTemplateId === tpl.id;
                        return `
                            <button type="button" onclick="applyLinyeGroupBuiltinTemplate('${tpl.id}')"
                                class="lgb-topo-card ${isActive ? 'is-active bg-sky-50/40' : 'bg-white hover:bg-slate-50'} w-[116px] p-1.5 rounded-xl border border-slate-300 shrink-0 text-left flex flex-col gap-1 active:scale-95 transition">
                                ${renderLinyeTopologyMiniSvg(tpl.config)}
                                <div class="text-[10px] font-bold text-slate-900 leading-tight text-center truncate w-full">${escapeHtml(tpl.shortLabel || tpl.label)}</div>
                            </button>
                        `;
                    }).join('')}
                </div>
                ${savedSets.length ? `
                    <div class="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                        <span class="text-[10px] font-bold text-slate-500 shrink-0">Setlerim:</span>
                        ${savedSets.map((cs, idx) => `
                            <div class="inline-flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden shrink-0">
                                <button type="button" onclick="applySavedLinyeGroupSet(${idx})"
                                    class="h-7 px-2 text-[10px] font-semibold text-slate-800 hover:bg-slate-100 inline-flex items-center gap-1.5 transition">
                                    <span class="w-11 block">${renderLinyeTopologyMiniSvg(cs.config || {})}</span>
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

            <!-- 2) CANLI İNTERAKTİF SVG PANO ŞEMASI -->
            <div class="space-y-1">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-[10px] font-bold uppercase tracking-wide text-slate-500">2. Şemaya Dokunup Özelleştirin</span>
                    <span class="text-[10px] text-slate-500">Bloğa dokun = Düzenle / Ekle</span>
                </div>
                <div id="lgbLiveSvgWrap">
                    ${renderLinyeLiveInteractiveSvg(st)}
                </div>
            </div>

            <!-- 3) KOMPAKT ÖN EK & NUMARALANDIRMA ÇUBUĞU -->
            <div class="p-2 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5">
                <div class="flex items-center gap-1.5">
                    <input type="text" value="${escapeHtml(st.prefix || '')}" placeholder="Grup adı (Ayd, Priz, Ana...)"
                        oninput="setLinyeGroupBuilderField('prefix', this.value, false)"
                        class="flex-1 h-7 border border-slate-300 rounded-md px-2 text-xs font-semibold bg-white text-slate-900 focus:border-slate-500 focus:outline-none">
                    <label class="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 cursor-pointer select-none shrink-0 px-1.5">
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
            </div>

            <!-- 4) SEÇİLİ BLOK DÜZENLEYİCİ (SVG İLE SENKRON) -->
            <div class="space-y-1.5">
                <div class="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-slate-100 border border-slate-200">
                    <button type="button" onclick="selectLinyeSvgInspectorTab('feeder')"
                        class="h-7 rounded-md text-[11px] font-bold transition ${activeNode === 'feeder' ? 'bg-white text-slate-900 shadow-2xs border border-slate-200' : 'text-slate-600 hover:text-slate-900'}">
                        ${st.feederEnabled ? '● ' : '○ '}Şalter
                    </button>
                    <button type="button" onclick="selectLinyeSvgInspectorTab('rcd')"
                        class="h-7 rounded-md text-[11px] font-bold transition ${activeNode === 'rcd' ? 'bg-white text-slate-900 shadow-2xs border border-slate-200' : 'text-slate-600 hover:text-slate-900'}">
                        ${st.rcdEnabled ? '● ' : '○ '}KAKR
                    </button>
                    <button id="lgbTabExitsBtn" type="button" onclick="selectLinyeSvgInspectorTab('exits')"
                        class="h-7 rounded-md text-[11px] font-bold transition ${activeNode === 'exits' ? 'bg-white text-slate-900 shadow-2xs border border-slate-200' : 'text-slate-600 hover:text-slate-900'}">
                        ${prev.totalExits > 0 ? `● Çıkış (${prev.totalExits})` : '○ Çıkış'}
                    </button>
                </div>
                ${renderLinyeGroupNodeInspector(st)}
            </div>
        </div>
    `;

    const footerHtml = `
        <div class="w-full flex items-center justify-between gap-2 flex-wrap">
            <button type="button" onclick="saveCurrentLinyeGroupSet()"
                class="h-8 px-2.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-semibold text-[11px] inline-flex items-center gap-1 transition"
                title="Bu kombinasyonu daha sonra tek tıkla kullanmak için kaydet">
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
        if (bodyEl) bodyEl.innerHTML = bodyHtml;
        if (footerEl) footerEl.innerHTML = footerHtml;
    }
}

function selectLinyeSvgInspectorTab(node) {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    st.activeNode = node;
    renderLinyeGroupBuilderModal(false);
}
window.selectLinyeSvgInspectorTab = selectLinyeSvgInspectorTab;

function selectOrToggleLinyeSvgNode(node) {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    st.activeTemplateId = null;
    if (node === 'feeder' && !st.feederEnabled) {
        st.feederEnabled = true;
    } else if (node === 'rcd' && !st.rcdEnabled) {
        st.rcdEnabled = true;
    } else if (node === 'exits' && (!st.exits || st.exits.length === 0)) {
        st.exits = [{ presetId: 'mcb_1p_c16', suffix: 'sigorta', count: 6 }];
    }
    st.activeNode = node;
    renderLinyeGroupBuilderModal(false);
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
        if (!st.rcdEnabled && st.activeNode === 'rcd') {
            st.activeNode = (st.exits && st.exits.length) ? 'exits' : 'feeder';
        }
    }
    renderLinyeGroupBuilderModal(false);
}
window.toggleLinyeSvgNodeEnabled = toggleLinyeSvgNodeEnabled;

function applyLinyeGroupBuiltinTemplate(tplId) {
    const tpl = LINYE_GROUP_BUILTIN_TEMPLATES.find(t => t.id === tplId);
    if (!tpl || !AppState.linyeGroupBuilder) return;
    const tKey = AppState.linyeGroupBuilder.tKey || 'topic_3_3';
    const nextNode = (tpl.config.exits && tpl.config.exits.length > 0) ? 'exits' : (tpl.config.feederEnabled ? 'feeder' : 'rcd');
    AppState.linyeGroupBuilder = Object.assign({ tKey, activeTemplateId: tplId, activeNode: nextNode }, JSON.parse(JSON.stringify(tpl.config)));
    renderLinyeGroupBuilderModal(false);
}
window.applyLinyeGroupBuiltinTemplate = applyLinyeGroupBuiltinTemplate;

function selectLinyeGroupPrefix(chip) {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    st.prefix = chip;
    if (chip === 'Ana') {
        st.feederName = 'şalter';
    } else if (st.feederName === 'şalter') {
        const fSpec = LINYE_FEEDER_PRESETS.find(x => x.id === st.feederPresetId);
        if (!fSpec || !fSpec.isTms) st.feederName = 'besleme';
    }
    renderLinyeGroupBuilderModal(false);
}
window.selectLinyeGroupPrefix = selectLinyeGroupPrefix;

function setLinyeGroupBuilderField(field, value, rerender = false) {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    st[field] = value;
    if (field === 'feederEnabled' || field === 'rcdEnabled') st.activeTemplateId = null;
    if (rerender) renderLinyeGroupBuilderModal(false);
    else updateLinyeGroupPreviewOnly();
}
window.setLinyeGroupBuilderField = setLinyeGroupBuilderField;

function selectLinyeGroupFeederPreset(presetId) {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    st.feederPresetId = presetId;
    const fSpec = LINYE_FEEDER_PRESETS.find(x => x.id === presetId);
    if (fSpec) {
        if (fSpec.isTms && st.feederName === 'besleme') st.feederName = 'şalter';
        if (!fSpec.isTms && st.feederName === 'şalter' && st.prefix !== 'Ana') st.feederName = 'besleme';
        if (st.rcdEnabled && fSpec.rcdMatch) {
            st.rcdPresetId = fSpec.rcdMatch;
        }
    }
    renderLinyeGroupBuilderModal(false);
}
window.selectLinyeGroupFeederPreset = selectLinyeGroupFeederPreset;

function selectLinyeGroupRcdPreset(presetId) {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    st.rcdPresetId = presetId;
    renderLinyeGroupBuilderModal(false);
}
window.selectLinyeGroupRcdPreset = selectLinyeGroupRcdPreset;

function addLinyeGroupExitLine() {
    const st = AppState.linyeGroupBuilder;
    if (!st) return;
    if (!Array.isArray(st.exits)) st.exits = [];
    const defaultPreset = st.exits.length === 0 ? 'mcb_1p_c16' : 'mcb_1p_b10';
    st.exits.push({ presetId: defaultPreset, suffix: 'sigorta', count: 4 });
    st.activeNode = 'exits';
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
    delete cfg.tKey;
    delete cfg.activeTemplateId;
    delete cfg.activeNode;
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
    const nextNode = (item.config.exits && item.config.exits.length > 0) ? 'exits' : (item.config.feederEnabled ? 'feeder' : 'rcd');
    AppState.linyeGroupBuilder = Object.assign({ tKey, activeTemplateId: null, activeNode: nextNode }, JSON.parse(JSON.stringify(item.config)));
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
    const isSingleEmpty = rows.length === 1 && !Object.values(rows[0] || {}).some(v => String(v || '').trim());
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
    if (!keepOpen) closeModal();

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

// ============================================================================

// B) SPECIALIZED TEMPLATES EDITOR (Topraklama, Paratoner, Jeneratör, Yangın, Kapı, Raf, Klima...)

// ============================================================================



function normalizeSpecializedRowsArray(rows, cols) {

    if (!Array.isArray(rows) || !rows.length) return [];

    return rows.map((r, rIdx) => {

        if (Array.isArray(r)) return r;

        if (r && typeof r === 'object') {

            return (cols || []).map((col, cIdx) => {

                const k = col.key || col.id;

                if (k && r[k] !== undefined) return r[k];

                if (cIdx === 0) return String(rIdx + 1);

                return col.default || '';

            });

        }

        return [];

    });

}



