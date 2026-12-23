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
    if (!fd) return { linyeTotal: 0, linyeDefectCount: 0, otherMeasDefectCount: 0, measurementDefectCount: 0 };
    const answers = fd.answers || {};
    const panelIk3 = parseElectricalNumber(answers[`q_${ELEC_61_GUIDS.IK3}`]);
    const tr = fd.tableRows || {};
    const linyeRows = Array.isArray(tr.topic_3_3) ? tr.topic_3_3 : [];
    let linyeDefectCount = 0;
    let otherMeasDefectCount = 0;

    ELECTRICAL_61_X_DEFECTS.forEach(item => {
        if (isElectricalMarkedX(answers[`q_${item.guid}`])) otherMeasDefectCount++;
    });

    linyeRows.forEach(r => {
        if (!r || typeof r !== 'object') return;
        const evalRes = evaluateLinyeRowStatus(r, panelIk3);
        if (evalRes.isBad) linyeDefectCount++;
    });

    if (fd.loadScheduleStatus === 'Uygun Değil') {
        linyeDefectCount++;
    }

    (tr.topic_3_4 || []).forEach(r => {
        if (!r || typeof r !== 'object') return;
        const resVal = String(r[TOPIC_3_4_RES_GUID] || '').trim();
        const hasX = Object.keys(TOPIC_3_4_MEASURED_COLS).some(g => isElectricalMarkedX(r[g]));
        if (hasX || resVal === 'Uygun Değil' || resVal === 'X') otherMeasDefectCount++;
    });

    (tr.topic_3_5 || []).forEach(r => {
        if (!r || typeof r !== 'object') return;
        const resVal = String(r[TOPIC_3_5_RES_GUID] || '').trim();
        const hasX = Object.keys(TOPIC_3_5_MEASURED_COLS).some(g => isElectricalMarkedX(r[g]));
        if (hasX || resVal === 'Uygun Değil' || resVal === 'X') otherMeasDefectCount++;
    });

    return {
        linyeTotal: linyeRows.length,
        linyeDefectCount,
        otherMeasDefectCount,
        measurementDefectCount: linyeDefectCount + otherMeasDefectCount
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

    if (fd.loadScheduleStatus === 'Uygun Değil') {
        lines.push('• [6.1 Yükleme Cetveli]: Pano yükleme cetveli ve faz/devre yük dağılımı uygun değildir.');
    }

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
    const linyeDefectCount = measStats.linyeDefectCount || 0;
    const otherMeasDefectCount = measStats.otherMeasDefectCount || 0;
    const photoCount = (fd.photos || []).length;

    // 6 Net, Kompakt Adım — 6.1 Linye ayrı tam sayfa sekmesinde
    const steps = [
        { short: 'Genel', id: 0 },
        { short: 'Gözle', id: 2, defectCount: visualDefectCount },
        { short: 'Ölçüm', id: 3, defectCount: otherMeasDefectCount },
        { short: linyeDefectCount > 0 ? 'Linye' : `Linye (${linyeCount})`, id: 31, defectCount: linyeDefectCount },
        { short: photoCount > 0 ? `Foto (${photoCount})` : 'Foto', id: 4 },
        { short: 'Sonuç', id: 5, isBad: fd.overallResult === 'UYGUN DEĞİL' }
    ];

    const tabsHtml = `
        <div id="editorStepTabsBar" class="sticky top-0 z-20 bg-white/95 backdrop-blur-sm p-1 rounded-xl border border-slate-200 flex items-center gap-0.5 overflow-x-auto no-scrollbar">
            ${steps.map(s => {
                const isActive = activeIdx === s.id;
                const badgeHtml = s.defectCount > 0
                    ? `<span class="ml-0.5 px-1 py-0.5 rounded-full text-[9px] font-bold leading-none shrink-0 ${isActive ? 'bg-rose-500 text-white' : 'bg-rose-600 text-white'}">${s.defectCount}✕</span>`
                    : (s.isBad ? `<span class="ml-0.5 w-1.5 h-1.5 rounded-full shrink-0 ${isActive ? 'bg-rose-400' : 'bg-rose-600'}" aria-label="Uygun Değil"></span>` : '');
                return `
                    <button type="button" onclick="AppState.showAllAreas = false; AppState.activeAreaIndex = ${s.id}; paintInspectionEditorUI(); document.getElementById('pageContent')?.scrollTo({top: 0, behavior: 'smooth'});"
                        class="h-8 px-1.5 flex-auto min-w-0 rounded-lg text-[10.5px] font-semibold text-center whitespace-nowrap transition flex items-center justify-center ${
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

    const showTabLinye = (activeIdx === 31);

    const showTab4 = (activeIdx === 4);

    const showTab5 = (activeIdx === 5);



    const section1Html = showTab0 ? renderSharedCompanyInfoSection() : '';

    const area0Html = (showTab0 && areas[0]) ? renderElectrical2201AreaBlock(areas[0], '2') : '';

    const area1Html = (showTab0 && areas[1]) ? renderElectrical2201AreaBlock(areas[1], '3') : '';

    const section4Html = showTab0 ? renderSharedMeasuringDevicesSection('4. Ölçüm Aletleri Bilgileri') : '';

    const area2Html = (showTab2 && areas[2]) ? renderElectrical2201AreaBlock(areas[2], '5') : '';

    const area3Html = (showTab3 && areas[3]) ? renderElectrical2201AreaBlock(areas[3], '6', { excludeLinye: true }) : '';

    const linyeTopicObj = areas[3]?.topics?.find(t => t.index === 3);
    const linyeTabHtml = (showTabLinye && areas[3] && linyeTopicObj) ? `
        <div class="bg-white rounded-xl border border-slate-300 shadow-xs overflow-hidden">
            ${renderElectrical2201Topic(areas[3], linyeTopicObj, '6')}
        </div>
    ` : '';

    const photosHtml = showTab4 ? renderPhotoSectionUI() : '';

    const evaluationHtml = showTab5 ? renderEvaluationAndFooterSection() : '';

    const inlineFooterHtml = typeof renderElectricalInlineStepFooter === 'function' ? renderElectricalInlineStepFooter() : '';

    return `

        <div class="space-y-5">

            ${tabsHtml}

            ${section1Html}

            ${area0Html}

            ${area1Html}
            ${section4Html}

            ${area2Html}

            ${area3Html}

            ${linyeTabHtml}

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
    const order = [0, 2, 3, 31, 4, 5];
    const labels = { 0: 'Genel', 2: 'Gözle', 3: 'Ölçüm', 31: 'Linye', 4: 'Foto', 5: 'Sonuç' };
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

function renderElectrical2201AreaBlock(area, secNum, opts = {}) {

    const areaHeading = getConciseAreaHeading(area);
    const stdApplied = Boolean(AppState.currentFormData?._standard21Applied);
    const comp = area.index === 2 ? getElectricalCompletionReport(AppState.currentInspection, AppState.currentFormData) : null;
    const onlyDefects = Boolean(AppState.visualOnlyDefects);
    const visibleTopics = (opts && opts.excludeLinye && area.index === 3)
        ? area.topics.filter(t => t.index !== 3)
        : area.topics;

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

                <div class="px-3 py-2 bg-white border-b border-slate-200">

                    <div class="flex items-center gap-1.5">
                        <div class="relative flex-1 min-w-[140px]">

                            <i class="fa-solid fa-magnifying-glass absolute left-2.5 top-3 text-slate-500 text-[11px] pointer-events-none"></i>

                            <input type="text" id="visualCheckSearchInput" value="${escapeHtml(AppState.visualSearchQuery || '')}"

                                oninput="AppState.visualSearchQuery=this.value; filterVisualCheckQuestionsLive(this.value);"

                                placeholder="Maddelerde ara..."

                                class="w-full h-9 bg-slate-50 border border-slate-300 rounded-lg pl-8 pr-8 text-xs text-slate-900 focus:bg-white focus:border-slate-500 focus:outline-none">

                            <button type="button" id="visualCheckSearchClearBtn"
                                onclick="AppState.visualSearchQuery=''; const inp=document.getElementById('visualCheckSearchInput'); if(inp){inp.value=''; inp.focus();} filterVisualCheckQuestionsLive('');"
                                aria-label="Aramayı temizle"
                                class="${AppState.visualSearchQuery ? '' : 'hidden'} absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 flex items-center justify-center text-xs font-bold">
                                ×
                            </button>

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

                </div>

            ` : ''}

            <div class="${(area.index === 0 || area.index === 2 || area.index === 3) ? 'bg-slate-200/70 space-y-5' : 'p-2.5 space-y-4'}">

                ${visibleTopics.map(topic => renderElectrical2201Topic(area, topic, secNum)).join('')}

            </div>

        </div>

    `;

}

function toggleVisualCustomTextInput(qKey) {
    if (!AppState.openVisualCustomText) AppState.openVisualCustomText = {};
    const fd = AppState.currentFormData;
    const hasVal = Boolean(String(fd?.visualCustomText?.[qKey] || '').trim());
    const currentlyOpen = AppState.openVisualCustomText[qKey] === undefined ? hasVal : Boolean(AppState.openVisualCustomText[qKey]);
    AppState.openVisualCustomText[qKey] = !currentlyOpen;
    paintInspectionEditorUI();
    if (AppState.openVisualCustomText[qKey]) {
        setTimeout(() => {
            const inp = document.getElementById(`visualCustomText_${qKey}`);
            if (inp) inp.focus();
        }, 20);
    }
}
window.toggleVisualCustomTextInput = toggleVisualCustomTextInput;

function handleVisualCustomTextInput(qKey, value) {
    const fd = AppState.currentFormData;
    if (!fd) return;
    if (!fd.visualCustomText || typeof fd.visualCustomText !== 'object') fd.visualCustomText = {};
    const strVal = String(value ?? '');
    if (strVal.trim()) {
        fd.visualCustomText[qKey] = strVal;
        if (!String(fd.answers?.[qKey] || '').trim()) {
            fd.answers[qKey] = 'Uygun';
        }
    } else {
        delete fd.visualCustomText[qKey];
    }
    triggerAutoSave();
}
window.handleVisualCustomTextInput = handleVisualCustomTextInput;

function fillVisualCustomTextToday(qKey) {
    const todayIso = typeof getLocalTodayIso === 'function' ? getLocalTodayIso() : new Date().toISOString().slice(0, 10);
    const fmt = /^\d{4}-\d{2}-\d{2}$/.test(todayIso) ? todayIso.split('-').reverse().join('.') : todayIso;
    if (!AppState.openVisualCustomText) AppState.openVisualCustomText = {};
    AppState.openVisualCustomText[qKey] = true;
    handleVisualCustomTextInput(qKey, fmt);
    paintInspectionEditorUI();
    setTimeout(() => {
        const inp = document.getElementById(`visualCustomText_${qKey}`);
        if (inp) {
            inp.focus();
            try { inp.setSelectionRange(fmt.length, fmt.length); } catch (e) {}
        }
    }, 20);
}
window.fillVisualCustomTextToday = fillVisualCustomTextToday;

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
            const lowQTitle = String(q.question || '').trim().toLocaleLowerCase('tr-TR');
            const isThermalDateQ = (lowQTitle === 'fotoğraf tarihi');
            const isThermalNoQ = (lowQTitle === 'fotoğraf no.' || lowQTitle === 'fotoğraf no');
            const isThermalCustomField = isThermalDateQ || isThermalNoQ;
            const customText = isThermalCustomField ? String(AppState.currentFormData?.visualCustomText?.[qKey] || '') : '';
            const explicitCustomState = AppState.openVisualCustomText?.[qKey];
            const isCustomOpen = isThermalCustomField && (explicitCustomState === undefined ? Boolean(customText.trim()) : Boolean(explicitCustomState));

            // Kompakt 4'lü segmented kontrol [✓|✕|N|G] (+ termal tarih/foto no için ek yazı butonu)
            const btnWCls = isThermalCustomField ? 'w-9' : 'w-10';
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
                        class="${btnWCls} h-9 text-[13px] font-bold flex items-center justify-center transition ${
                            isSel ? b.activeCls : 'bg-white hover:bg-slate-50 text-slate-700'
                        }">
                        ${b.lbl}
                    </button>
                `;
            }).join('');

            const customTextBtnHtml = isThermalCustomField ? `
                <button type="button" onclick="toggleVisualCustomTextInput('${qKey}')"
                    title="Ek yazı / değer yaz" aria-label="Ek yazı yaz"
                    class="h-9 px-2 rounded-lg border text-[11px] font-bold flex items-center gap-1 shrink-0 transition active:scale-95 ${
                        (isCustomOpen || customText.trim())
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                    }">
                    <i class="fa-solid fa-pen text-[10px]"></i>
                    <span>Yazı</span>
                </button>
            ` : '';

            return `

                <div data-visual-row="1" data-visual-defect="${isDefect ? '1' : '0'}" data-visual-q-title="${escapeHtml(q.question)}" data-visual-code="${escapeHtml(itemCode)}" class="border-b border-slate-200 last:border-b-0 ${isDefect ? 'bg-rose-50/45' : ''}">

                    <div class="px-3 py-2 flex items-center justify-between gap-2 text-xs">

                        <div class="min-w-0 flex-1 text-slate-900 leading-snug">

                            <span class="font-bold text-slate-600 mr-1">${letters[qIdx] || (qIdx + 1)}.</span>${q.question}
                            ${(!isCustomOpen && customText.trim()) ? `<div class="mt-0.5 inline-block px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 text-[10px] font-semibold text-slate-700">${escapeHtml(customText.trim())}</div>` : ''}

                        </div>

                        <div class="flex items-center gap-1.5 shrink-0">
                            <div class="inline-flex rounded-lg border border-slate-300 overflow-hidden divide-x divide-slate-200 shrink-0 bg-white">
                                ${quickBtns}
                            </div>
                            ${customTextBtnHtml}
                        </div>

                    </div>

                    ${isCustomOpen ? `
                        <div class="mx-3 mb-2.5 p-2 rounded-lg bg-slate-50 border border-slate-300 flex items-center gap-1.5">
                            <input type="text" id="visualCustomText_${qKey}" value="${escapeHtml(customText)}"
                                oninput="handleVisualCustomTextInput('${qKey}', this.value)"
                                placeholder="${isThermalDateQ ? 'Örn: 23.12.2026 veya ek açıklama...' : 'Örn: IR_0045, F1-F3...'}"
                                class="flex-1 min-w-0 h-8 border border-slate-400/80 bg-white rounded-md px-2.5 text-xs font-semibold text-slate-900 focus:border-slate-900 focus:outline-none">
                            ${isThermalDateQ ? `
                                <button type="button" onclick="fillVisualCustomTextToday('${qKey}')"
                                    class="h-8 px-2 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-[11px] font-semibold shrink-0 transition">
                                    Bugün
                                </button>
                            ` : ''}
                        </div>
                    ` : ''}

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

            <div data-visual-topic="1" class="bg-white border-y border-slate-300/90 first:border-t-0 last:border-b-0">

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
            'ddb49ead-c7b4-42b9-b449-0cc456ce6fbc': { good: ['evet'], bad: [] }, // DKD kullanılmış mı? (Olmaması uygunsuz değildir)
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
                    ${opts.disabledHint ? `<span class="text-[10px] font-semibold text-slate-600 shrink-0">${escapeHtml(opts.disabledHint)}</span>` : ''}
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
        ? 'border-slate-300 bg-slate-100 text-slate-600 font-medium cursor-not-allowed'
        : (isMarkedX || rangeSeverity === 'error')
            ? 'border-rose-500 bg-rose-50/60 text-rose-800 font-bold'
            : rangeSeverity === 'warn'
                ? 'border-amber-500 bg-amber-50/60 text-amber-900 font-bold'
                : 'border-slate-400/90 bg-white focus:border-slate-900 font-semibold text-slate-900';

    return `

        <div class="${isFlatRow ? 'px-3 py-2.5' : 'p-2.5 rounded-lg border border-slate-200 bg-white'} ${(isMarkedX || rangeSeverity === 'error') ? 'bg-rose-50/45' : ''} ${isDkdDisabled ? 'bg-slate-50/80' : ''} flex flex-col justify-between">

            <div class="flex items-center justify-between gap-1.5 mb-1">
                <label class="block text-[11px] font-bold ${isDkdDisabled ? 'text-slate-600' : 'text-slate-800'} leading-snug">${cleanTitle}</label>
                ${isVFF ? `<button type="button" onclick="randomizeElectrical61Voltage()" class="h-5 px-1.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-[10px] font-semibold shrink-0 transition" title="393-397 V arası rastgele seç">393-397</button>` : ''}
                ${isDkdDisabled ? `<span class="text-[10px] font-semibold text-slate-600 shrink-0">DKD yok</span>` : ''}
                ${isIk3 ? `<button type="button" onclick="AppState._unlockComputedIk3=false; syncElectrical61AutoCalculations(AppState.currentFormData); paintInspectionEditorUI();" class="text-[10px] font-semibold text-slate-600 underline shrink-0">Otomatiğe dön</button>` : ''}
            </div>

            <input type="text" data-qkey="${qKey}" value="${String(val || '').replace(/"/g, '&quot;')}"
                ${isDkdDisabled ? 'disabled' : ''}

                oninput="handleAnswerInput('${qKey}', this.value)"
                onblur="if(${isVFF || isVLN || isVNPE}) paintInspectionEditorUI();"

                placeholder=""

                class="w-full h-9 border-[1.5px] ${xInputCls} rounded-lg px-2.5 text-xs focus:outline-none">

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

const DEFAULT_CABLE_AMPACITY_ROWS = [
    { sec: '0,75', pe: '0,75', g1: { amp: '-',   fuse: '-'   }, g2: { amp: '13',  fuse: '10'  }, g3: { amp: '16',  fuse: '16'  } },
    { sec: '1',    pe: '1',    g1: { amp: '12',  fuse: '10'  }, g2: { amp: '16',  fuse: '16'  }, g3: { amp: '20',  fuse: '20'  } },
    { sec: '1,5',  pe: '1,5',  g1: { amp: '16',  fuse: '16'  }, g2: { amp: '20',  fuse: '20'  }, g3: { amp: '25',  fuse: '25'  } },
    { sec: '2,5',  pe: '2,5',  g1: { amp: '21',  fuse: '20'  }, g2: { amp: '27',  fuse: '25'  }, g3: { amp: '34',  fuse: '35'  } },
    { sec: '4',    pe: '4',    g1: { amp: '27',  fuse: '25'  }, g2: { amp: '36',  fuse: '35'  }, g3: { amp: '45',  fuse: '50'  } },
    { sec: '6',    pe: '6',    g1: { amp: '35',  fuse: '35'  }, g2: { amp: '47',  fuse: '50'  }, g3: { amp: '57',  fuse: '63'  } },
    { sec: '10',   pe: '10',   g1: { amp: '48',  fuse: '50'  }, g2: { amp: '65',  fuse: '63'  }, g3: { amp: '78',  fuse: '80'  } },
    { sec: '16',   pe: '16',   g1: { amp: '65',  fuse: '63'  }, g2: { amp: '87',  fuse: '80'  }, g3: { amp: '104', fuse: '100' } },
    { sec: '25',   pe: '16',   g1: { amp: '88',  fuse: '80'  }, g2: { amp: '115', fuse: '100' }, g3: { amp: '137', fuse: '125' } },
    { sec: '35',   pe: '16',   g1: { amp: '110', fuse: '100' }, g2: { amp: '143', fuse: '125' }, g3: { amp: '168', fuse: '160' } },
    { sec: '50',   pe: '25',   g1: { amp: '140', fuse: '125' }, g2: { amp: '178', fuse: '160' }, g3: { amp: '210', fuse: '200' } },
    { sec: '70',   pe: '35',   g1: { amp: '175', fuse: '160' }, g2: { amp: '220', fuse: '224' }, g3: { amp: '260', fuse: '250' } },
    { sec: '95',   pe: '50',   g1: { amp: '210', fuse: '200' }, g2: { amp: '265', fuse: '250' }, g3: { amp: '310', fuse: '300' } },
    { sec: '120',  pe: '70',   g1: { amp: '250', fuse: '250' }, g2: { amp: '310', fuse: '300' }, g3: { amp: '365', fuse: '355' } },
    { sec: '150',  pe: '70',   g1: { amp: '-',   fuse: '-'   }, g2: { amp: '355', fuse: '355' }, g3: { amp: '415', fuse: '425' } },
    { sec: '185',  pe: '95',   g1: { amp: '-',   fuse: '-'   }, g2: { amp: '405', fuse: '355' }, g3: { amp: '475', fuse: '425' } },
    { sec: '240',  pe: '120',  g1: { amp: '-',   fuse: '-'   }, g2: { amp: '480', fuse: '425' }, g3: { amp: '560', fuse: '500' } },
    { sec: '300',  pe: '150',  g1: { amp: '-',   fuse: '-'   }, g2: { amp: '555', fuse: '500' }, g3: { amp: '645', fuse: '600' } },
    { sec: '400',  pe: '185',  g1: { amp: '-',   fuse: '-'   }, g2: { amp: '-',   fuse: '-'   }, g3: { amp: '770', fuse: '710' } },
    { sec: '500',  pe: '240',  g1: { amp: '-',   fuse: '-'   }, g2: { amp: '-',   fuse: '-'   }, g3: { amp: '880', fuse: '850' } }
];

const CableAmpacityTableManager = {
    STORAGE_KEY: 'enlab_cable_ampacity_table_v1',
    _cache: null,
    _draft: null,

    normalizeSecKey(val) {
        return String(val || '').trim().replace(/\s*mm²?\s*$/i, '').replace('.', ',');
    },

    getDefaultConfig() {
        return {
            activeGroup: 3,
            rows: JSON.parse(JSON.stringify(DEFAULT_CABLE_AMPACITY_ROWS))
        };
    },

    getConfig() {
        if (this._cache) return this._cache;
        const def = this.getDefaultConfig();
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            if (!raw) {
                this._cache = def;
                return def;
            }
            const parsed = JSON.parse(raw);
            const grp = [1, 2, 3].includes(Number(parsed?.activeGroup)) ? Number(parsed.activeGroup) : 3;
            const rows = (Array.isArray(parsed?.rows) && parsed.rows.length > 0)
                ? parsed.rows.map(r => ({
                    sec: this.normalizeSecKey(r.sec),
                    pe: this.normalizeSecKey(r.pe || r.sec),
                    g1: { amp: String(r.g1?.amp ?? '-').trim() || '-', fuse: String(r.g1?.fuse ?? '-').trim() || '-' },
                    g2: { amp: String(r.g2?.amp ?? '-').trim() || '-', fuse: String(r.g2?.fuse ?? '-').trim() || '-' },
                    g3: { amp: String(r.g3?.amp ?? '-').trim() || '-', fuse: String(r.g3?.fuse ?? '-').trim() || '-' }
                })).filter(r => r.sec)
                : def.rows;
            this._cache = { activeGroup: grp, rows };
            return this._cache;
        } catch (e) {
            this._cache = def;
            return def;
        }
    },

    saveConfig(cfg) {
        const clean = {
            activeGroup: [1, 2, 3].includes(Number(cfg?.activeGroup)) ? Number(cfg.activeGroup) : 3,
            rows: Array.isArray(cfg?.rows) ? cfg.rows.map(r => ({
                sec: this.normalizeSecKey(r.sec),
                pe: this.normalizeSecKey(r.pe || r.sec),
                g1: { amp: String(r.g1?.amp ?? '-').trim() || '-', fuse: String(r.g1?.fuse ?? '-').trim() || '-' },
                g2: { amp: String(r.g2?.amp ?? '-').trim() || '-', fuse: String(r.g2?.fuse ?? '-').trim() || '-' },
                g3: { amp: String(r.g3?.amp ?? '-').trim() || '-', fuse: String(r.g3?.fuse ?? '-').trim() || '-' }
            })).filter(r => r.sec) : JSON.parse(JSON.stringify(DEFAULT_CABLE_AMPACITY_ROWS))
        };
        this._cache = clean;
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(clean));
        } catch (e) {}
        return clean;
    },

    setActiveGroup(groupNum) {
        const cfg = this.getConfig();
        cfg.activeGroup = [1, 2, 3].includes(Number(groupNum)) ? Number(groupNum) : 3;
        this.saveConfig(cfg);
        if (AppState.linyeGroupBuilder && typeof syncLinyeGroupDerivedValues === 'function') {
            syncLinyeGroupDerivedValues(AppState.linyeGroupBuilder);
        }
        if (typeof renderSettingsPage === 'function' && AppState.currentRoute === 'settings') {
            renderSettingsPage();
        }
        if (typeof paintInspectionEditorUI === 'function' && AppState.currentRoute === 'editor') {
            paintInspectionEditorUI();
        }
        if (typeof showToast === 'function') {
            showToast(`Kablo akım taşıma grubu: ${cfg.activeGroup}. Grup seçildi`);
        }
    },

    resetToDefaults() {
        const def = this.getDefaultConfig();
        this.saveConfig(def);
        this._draft = JSON.parse(JSON.stringify(def));
        if (AppState.linyeGroupBuilder && typeof syncLinyeGroupDerivedValues === 'function') {
            syncLinyeGroupDerivedValues(AppState.linyeGroupBuilder);
        }
        this.renderEditorModal(false);
        if (typeof renderSettingsPage === 'function' && AppState.currentRoute === 'settings') {
            renderSettingsPage();
        }
        if (typeof paintInspectionEditorUI === 'function' && AppState.currentRoute === 'editor') {
            paintInspectionEditorUI();
        }
        if (typeof showToast === 'function') {
            showToast('Kablo akım taşıma tablosu varsayılana sıfırlandı');
        }
    },

    getSections() {
        return this.getConfig().rows.map(r => r.sec);
    },

    lookup(sectionVal, groupOverride = null) {
        const key = this.normalizeSecKey(sectionVal);
        if (!key) return null;
        const cfg = this.getConfig();
        const row = cfg.rows.find(r => this.normalizeSecKey(r.sec) === key);
        if (!row) return null;
        const grp = [1, 2, 3].includes(Number(groupOverride)) ? Number(groupOverride) : cfg.activeGroup;
        const gObj = row[`g${grp}`] || row.g3 || {};
        const rawAmp = String(gObj.amp || '').trim();
        const rawFuse = String(gObj.fuse || '').trim();
        const iz = (rawAmp && rawAmp !== '-') ? rawAmp : '';
        const fuse = (rawFuse && rawFuse !== '-') ? rawFuse : '';
        return {
            sec: row.sec,
            pe: row.pe || row.sec,
            iz,
            fuse,
            group: grp,
            row
        };
    },

    renderSettingsCardHtml() {
        const cfg = this.getConfig();
        const grp = cfg.activeGroup;
        const previewSecs = ['1,5', '2,5', '4', '6', '10', '16', '25', '35', '50', '70', '95', '120'];
        const chipsHtml = previewSecs.map(s => {
            const entry = this.lookup(s, grp);
            const izVal = entry && entry.iz ? `${entry.iz}A` : '-';
            return `<span class="px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200 font-mono text-[10px] text-slate-700"><strong class="text-slate-900">${s}</strong>→${izVal}</span>`;
        }).join('');

        return `
            <div class="card-craft-white p-3 space-y-2.5">
                <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div class="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <i class="fa-solid fa-table-cells text-amber-600"></i>
                        <span>Kablo Akım Taşıma Tablosu (Iz)</span>
                    </div>
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">${grp}. Grup Aktif</span>
                </div>

                <div class="space-y-1.5">
                    <div class="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Aktif Döşeme Grubu</div>
                    <div class="grid grid-cols-3 gap-1.5">
                        ${[1, 2, 3].map(g => {
                            const active = grp === g;
                            return `
                                <button type="button" onclick="CableAmpacityTableManager.setActiveGroup(${g})"
                                    class="h-8 rounded-lg border text-xs font-bold transition active:scale-95 ${
                                        active
                                            ? 'bg-slate-900 text-white border-slate-900'
                                            : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                                    }">
                                    ${g}. Grup
                                </button>
                            `;
                        }).join('')}
                    </div>
                </div>

                <div class="flex items-center gap-1 flex-wrap">
                    ${chipsHtml}
                </div>

                <button type="button" onclick="CableAmpacityTableManager.openEditorModal()"
                    class="w-full py-2 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition">
                    <i class="fa-solid fa-pen-to-square text-[11px]"></i>
                    <span>Akım Taşıma Tablosunu Gör / Düzenle (${cfg.rows.length} Kesit)</span>
                </button>
            </div>
        `;
    },

    openEditorModal() {
        this._draft = JSON.parse(JSON.stringify(this.getConfig()));
        this.renderEditorModal(true);
    },

    updateDraftGroup(g) {
        if (!this._draft) return;
        this._draft.activeGroup = Number(g);
        this.renderEditorModal(false);
    },

    updateDraftCell(rowIdx, path, val) {
        if (!this._draft || !this._draft.rows[rowIdx]) return;
        const r = this._draft.rows[rowIdx];
        if (path === 'sec') r.sec = val;
        else if (path === 'pe') r.pe = val;
        else {
            const [gk, fk] = path.split('.');
            if (r[gk]) r[gk][fk] = val;
        }
    },

    addDraftRow() {
        if (!this._draft) return;
        this._draft.rows.push({
            sec: '',
            pe: '',
            g1: { amp: '-', fuse: '-' },
            g2: { amp: '-', fuse: '-' },
            g3: { amp: '-', fuse: '-' }
        });
        this.renderEditorModal(false);
    },

    removeDraftRow(rowIdx) {
        if (!this._draft || !this._draft.rows[rowIdx]) return;
        this._draft.rows.splice(rowIdx, 1);
        this.renderEditorModal(false);
    },

    saveDraftAndClose() {
        if (!this._draft) return;
        this.saveConfig(this._draft);
        this._draft = null;
        if (AppState.linyeGroupBuilder && typeof syncLinyeGroupDerivedValues === 'function') {
            syncLinyeGroupDerivedValues(AppState.linyeGroupBuilder);
        }
        if (typeof closeModal === 'function') closeModal();
        if (typeof renderSettingsPage === 'function' && AppState.currentRoute === 'settings') {
            renderSettingsPage();
        }
        if (typeof paintInspectionEditorUI === 'function' && AppState.currentRoute === 'editor') {
            paintInspectionEditorUI();
        }
        if (typeof showToast === 'function') {
            showToast('Kablo akım taşıma tablosu kaydedildi');
        }
    },

    renderEditorModal(useOpenModal = false) {
        const d = this._draft || this.getConfig();
        const ag = d.activeGroup;
        const grpHdrCls = (g) => ag === g ? 'bg-rose-600 text-white' : 'bg-slate-800 text-white';
        const grpCellBg = (g) => ag === g ? 'bg-rose-50/50' : '';

        const bodyHtml = `
            <div class="space-y-2.5 text-xs">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                    <div class="inline-flex rounded-lg border border-slate-300 overflow-hidden divide-x divide-slate-200 bg-white">
                        ${[1, 2, 3].map(g => `
                            <button type="button" onclick="CableAmpacityTableManager.updateDraftGroup(${g})"
                                class="h-7 px-2.5 text-[11px] font-bold transition ${ag === g ? 'bg-rose-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'}">
                                ${g}. Grup${ag === g ? ' ✓' : ''}
                            </button>
                        `).join('')}
                    </div>
                    <button type="button" onclick="CableAmpacityTableManager.addDraftRow()"
                        class="h-7 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-[11px] font-bold">
                        + Kesit Ekle
                    </button>
                </div>

                <div class="overflow-x-auto border border-slate-300 rounded-xl">
                    <table class="w-full text-[10px] border-collapse min-w-[460px]">
                        <thead>
                            <tr>
                                <th rowspan="2" class="bg-slate-900 text-white px-1.5 py-1.5 border border-slate-700 text-center">Kesit<br>(mm²)</th>
                                <th colspan="2" class="${grpHdrCls(1)} px-1 py-1 border border-slate-700 text-center">1. GRUP</th>
                                <th colspan="2" class="${grpHdrCls(2)} px-1 py-1 border border-slate-700 text-center">2. GRUP</th>
                                <th colspan="2" class="${grpHdrCls(3)} px-1 py-1 border border-slate-700 text-center">3. GRUP</th>
                                <th rowspan="2" class="bg-slate-900 text-white px-1 py-1 border border-slate-700 text-center">PE</th>
                                <th rowspan="2" class="bg-slate-900 text-white px-1 py-1 border border-slate-700 text-center w-6"></th>
                            </tr>
                            <tr class="bg-slate-100 text-slate-700 font-bold">
                                <th class="px-1 py-1 border border-slate-300 text-center">Akım</th>
                                <th class="px-1 py-1 border border-slate-300 text-center">Sig.</th>
                                <th class="px-1 py-1 border border-slate-300 text-center">Akım</th>
                                <th class="px-1 py-1 border border-slate-300 text-center">Sig.</th>
                                <th class="px-1 py-1 border border-slate-300 text-center">Akım</th>
                                <th class="px-1 py-1 border border-slate-300 text-center">Sig.</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${d.rows.map((r, idx) => `
                                <tr class="bg-white">
                                    <td class="p-0.5 border border-slate-200">
                                        <input type="text" value="${escapeHtml(r.sec)}" oninput="CableAmpacityTableManager.updateDraftCell(${idx}, 'sec', this.value)"
                                            class="w-11 h-6 px-1 text-center font-mono font-bold text-[10px] border border-slate-200 rounded bg-slate-50 text-slate-900">
                                    </td>
                                    <td class="p-0.5 border border-slate-200 ${grpCellBg(1)}">
                                        <input type="text" value="${escapeHtml(r.g1.amp)}" oninput="CableAmpacityTableManager.updateDraftCell(${idx}, 'g1.amp', this.value)"
                                            class="w-11 h-6 px-1 text-center font-mono font-semibold text-[10px] border border-slate-200 rounded bg-white text-slate-900">
                                    </td>
                                    <td class="p-0.5 border border-slate-200 ${grpCellBg(1)}">
                                        <input type="text" value="${escapeHtml(r.g1.fuse)}" oninput="CableAmpacityTableManager.updateDraftCell(${idx}, 'g1.fuse', this.value)"
                                            class="w-11 h-6 px-1 text-center font-mono text-[10px] border border-slate-200 rounded bg-white text-slate-700">
                                    </td>
                                    <td class="p-0.5 border border-slate-200 ${grpCellBg(2)}">
                                        <input type="text" value="${escapeHtml(r.g2.amp)}" oninput="CableAmpacityTableManager.updateDraftCell(${idx}, 'g2.amp', this.value)"
                                            class="w-11 h-6 px-1 text-center font-mono font-semibold text-[10px] border border-slate-200 rounded bg-white text-slate-900">
                                    </td>
                                    <td class="p-0.5 border border-slate-200 ${grpCellBg(2)}">
                                        <input type="text" value="${escapeHtml(r.g2.fuse)}" oninput="CableAmpacityTableManager.updateDraftCell(${idx}, 'g2.fuse', this.value)"
                                            class="w-11 h-6 px-1 text-center font-mono text-[10px] border border-slate-200 rounded bg-white text-slate-700">
                                    </td>
                                    <td class="p-0.5 border border-slate-200 ${grpCellBg(3)}">
                                        <input type="text" value="${escapeHtml(r.g3.amp)}" oninput="CableAmpacityTableManager.updateDraftCell(${idx}, 'g3.amp', this.value)"
                                            class="w-11 h-6 px-1 text-center font-mono font-bold text-[10px] border border-slate-200 rounded bg-white text-slate-900">
                                    </td>
                                    <td class="p-0.5 border border-slate-200 ${grpCellBg(3)}">
                                        <input type="text" value="${escapeHtml(r.g3.fuse)}" oninput="CableAmpacityTableManager.updateDraftCell(${idx}, 'g3.fuse', this.value)"
                                            class="w-11 h-6 px-1 text-center font-mono text-[10px] border border-slate-200 rounded bg-white text-slate-700">
                                    </td>
                                    <td class="p-0.5 border border-slate-200">
                                        <input type="text" value="${escapeHtml(r.pe || '')}" oninput="CableAmpacityTableManager.updateDraftCell(${idx}, 'pe', this.value)"
                                            class="w-10 h-6 px-1 text-center font-mono text-[10px] border border-slate-200 rounded bg-slate-50 text-slate-700">
                                    </td>
                                    <td class="p-0.5 border border-slate-200 text-center">
                                        <button type="button" onclick="CableAmpacityTableManager.removeDraftRow(${idx})" class="text-rose-500 hover:text-rose-700 font-bold px-1">×</button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        const footerHtml = `
            <div class="w-full flex items-center justify-between gap-2">
                <button type="button" onclick="CableAmpacityTableManager.resetToDefaults()"
                    class="h-8 px-2.5 rounded-lg bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[11px]">
                    Varsayılana Sıfırla
                </button>
                <div class="flex items-center gap-1.5">
                    <button type="button" onclick="closeModal()"
                        class="h-8 px-3 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold text-xs">
                        İptal
                    </button>
                    <button type="button" onclick="CableAmpacityTableManager.saveDraftAndClose()"
                        class="h-8 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs">
                        Kaydet
                    </button>
                </div>
            </div>
        `;

        if (useOpenModal) {
            openModal('Kablo Akım Taşıma Tablosu', bodyHtml, footerHtml);
        } else {
            const bodyEl = document.getElementById('modalBody');
            const footerEl = document.getElementById('modalFooter');
            if (bodyEl) bodyEl.innerHTML = bodyHtml;
            if (footerEl) footerEl.innerHTML = footerHtml;
        }
    }
};
window.CableAmpacityTableManager = CableAmpacityTableManager;

const STANDARD_CABLE_IZ_MAP = {
    '0,75': { pe: '0,75', iz: '16' },
    '1':    { pe: '1',    iz: '20' },
    '1,5':  { pe: '1,5',  iz: '25' },
    '1.5':  { pe: '1,5',  iz: '25' },
    '2,5':  { pe: '2,5',  iz: '34' },
    '2.5':  { pe: '2,5',  iz: '34' },
    '4':    { pe: '4',    iz: '45' },
    '6':    { pe: '6',    iz: '57' },
    '10':   { pe: '10',   iz: '78' },
    '16':   { pe: '16',   iz: '104' },
    '25':   { pe: '16',   iz: '137' },
    '35':   { pe: '16',   iz: '168' },
    '50':   { pe: '25',   iz: '210' },
    '70':   { pe: '35',   iz: '260' },
    '95':   { pe: '50',   iz: '310' },
    '120':  { pe: '70',   iz: '365' },
    '150':  { pe: '70',   iz: '415' },
    '185':  { pe: '95',   iz: '475' },
    '240':  { pe: '120',  iz: '560' },
    '300':  { pe: '150',  iz: '645' },
    '400':  { pe: '185',  iz: '770' },
    '500':  { pe: '240',  iz: '880' }
};

const QUICK_LINYE_PRESETS = [
    { label: 'B10 (1,5mm²)', curve: 'B', poles: '1', inAmp: '10', icu: '6', phase: '1,5', npen: '1,5', pe: '1,5', ib: '2,5', iz: '25', rcdI: '30', rcdT: '25' },
    { label: 'B16 (2,5mm²)', curve: 'B', poles: '1', inAmp: '16', icu: '6', phase: '2,5', npen: '2,5', pe: '2,5', ib: '4', iz: '34', rcdI: '30', rcdT: '25' },
    { label: 'C16 (2,5mm²)', curve: 'C', poles: '1', inAmp: '16', icu: '6', phase: '2,5', npen: '2,5', pe: '2,5', ib: '4', iz: '34', rcdI: '30', rcdT: '25' },
    { label: 'C20 (4mm²)',   curve: 'C', poles: '1', inAmp: '20', icu: '6', phase: '4',   npen: '4',   pe: '4',   ib: '5', iz: '45', rcdI: '30', rcdT: '25' },
    { label: 'C25 (4mm²)',   curve: 'C', poles: '1', inAmp: '25', icu: '6', phase: '4',   npen: '4',   pe: '4',   ib: '6,25', iz: '45', rcdI: '30', rcdT: '25' },
    { label: 'C32 (6mm²)',   curve: 'C', poles: '1', inAmp: '32', icu: '6', phase: '6',   npen: '6',   pe: '6',   ib: '8', iz: '57', rcdI: '30', rcdT: '25' },
    { label: '3P C25 (4mm²)', curve: 'C', poles: '3', inAmp: '25', icu: '6', phase: '4',  npen: '4',   pe: '4',   ib: '20', iz: '45', rcdI: '30', rcdT: '25' },
    { label: '3P C32 (6mm²)', curve: 'C', poles: '3', inAmp: '32', icu: '6', phase: '6',  npen: '6',   pe: '6',   ib: '25', iz: '57', rcdI: '30', rcdT: '25' },
    { label: '3P C40 (10mm²)', curve: 'C', poles: '3', inAmp: '40', icu: '6', phase: '10', npen: '10', pe: '10',  ib: '32', iz: '78', rcdI: '300', rcdT: '35' },
    { label: '3P C63 (16mm²)', curve: 'C', poles: '3', inAmp: '63', icu: '6', phase: '16', npen: '16', pe: '16',  ib: '50', iz: '104', rcdI: '300', rcdT: '35' },
    { label: '3P C100 (35mm²)', curve: 'C', poles: '3', inAmp: '100', icu: '36', phase: '35', npen: '35', pe: '16', ib: '80', iz: '168', rcdI: '300', rcdT: '35' }
];

function applyQuickLinyePreset(rowIndex, presetIdx) {
    const fd = AppState.currentFormData;
    const rows = fd?.tableRows?.topic_3_3;
    const preset = QUICK_LINYE_PRESETS[presetIdx];
    if (!rows || !rows[rowIndex] || !preset) return;
    const r = rows[rowIndex];
    const insp = AppState.currentInspection || {};
    const ampEntry = CableAmpacityTableManager.lookup(preset.phase);
    if (!String(r['405e297d-cea7-45ec-9c1e-6e2116cfb541'] || '').trim()) {
        r['405e297d-cea7-45ec-9c1e-6e2116cfb541'] = (insp.equipment_name || `Linye-${rowIndex + 1}`) + (rows.length > 1 ? ` - L${rowIndex + 1}` : '');
    }
    r['7f4bdff7-97bd-47dd-8151-7eacc32f5d8e'] = preset.curve;
    r['8c397b2d-a229-4bc9-b4ff-5fc78dd5a102'] = preset.poles;
    r['bd17d9ca-3087-4406-9f16-867d10642df6'] = preset.inAmp;
    r['ee0ef618-52cb-4dd9-9361-15200dcee077'] = preset.icu;
    r['8e43f81a-34b3-4c8e-9baf-e4161f5ba11e'] = preset.phase;
    r['07697e7d-212a-4c84-be0e-fd64e539b5b0'] = preset.npen;
    r['e16540f3-b6b7-486a-8f40-2722add48bb7'] = (ampEntry && ampEntry.pe) || preset.pe;
    r['16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437'] = fd.loadScheduleStatus === 'Uygun' ? preset.ib : '';
    r['d3bb692d-56ca-4b1b-b609-81198be785b0'] = (ampEntry && ampEntry.iz) || preset.iz;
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
        gridClass = 'grid-cols-3 sm:grid-cols-4 gap-2';
    } else if (isSection65 || isSection66) {
        gridClass = 'grid-cols-2 gap-2.5';
    } else {
        gridClass = 'grid-cols-2 gap-2';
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

    // Aynı özellikteki ardışık 3+ satırı grupla (çoklu seçim kapalıyken; farklı pano grupları karışmaz)
    const groupMap = {};
    const expandedGroupStart = {};
    const expandedGroupEnd = {};
    const expandedGroupMembers = new Set();
    const skipIndices = new Set();
    if (isSection64 && !isMultiSelect) {
        let i = 0;
        while (i < rows.length) {
            const s = summaries[i];
            const gid = String(rows[i]?._linyeGroupId || '');
            if (s.title) {
                const sig = `${gid}|||${s.title}|||${s.meta}|||${s.status}`;
                let j = i + 1;
                while (j < rows.length) {
                    const sj = summaries[j];
                    const gj = String(rows[j]?._linyeGroupId || '');
                    if (`${gj}|||${sj.title}|||${sj.meta}|||${sj.status}` === sig) j++;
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

    const escJsArg = (v) => String(v || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');

    const rowHtmlArr = rows.map((rowObj, rIdx) => {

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
            const safeGrpTitle = escJsArg(s.title);
            return `
                <div onclick="toggleLinyeGroupExpand('${grp.gKey}', '${tKey}', ${grp.start}, ${grp.end})"
                    class="px-3 py-2.5 flex items-center gap-2 cursor-pointer hover:bg-slate-100/80 active:bg-slate-100 transition ${gBad ? 'bg-rose-50/40' : 'bg-slate-50/80'}">
                    <span class="font-mono text-[11px] font-bold text-slate-700 shrink-0 tabular-nums">#${grp.start + 1}–#${grp.end + 1}</span>
                    <div class="min-w-0 flex-1">
                        <div class="flex items-baseline gap-1.5 min-w-0">
                            <span class="font-bold text-xs text-slate-900 truncate">${escapeHtml(s.title)}</span>
                            <span class="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold shrink-0">×${grp.count}</span>
                            ${s.meta ? `<span class="font-mono text-[10px] text-slate-600 tabular-nums truncate">${escapeHtml(s.meta)}</span>` : ''}
                        </div>
                    </div>
                    ${gBadge}
                    <button type="button" onclick="event.stopPropagation(); removeLinyeRowRange('${tKey}', ${grp.start}, ${grp.end}, '${safeGrpTitle}')"
                        class="h-6 px-1.5 rounded-md bg-white hover:bg-rose-50 active:scale-95 text-rose-600 border border-rose-200 text-[10px] font-bold inline-flex items-center justify-center shrink-0 transition"
                        title="${grp.count} satırlık grubu toplu sil">
                        <i class="fa-regular fa-trash-can text-[10px]"></i>
                    </button>
                    <i class="fa-solid fa-angles-down text-[10px] text-slate-500 shrink-0 ml-0.5" title="Grubu aç"></i>
                </div>
            `;
        }

        const expGrpStart = expandedGroupStart[rIdx];
        const expGrpEnd = expandedGroupEnd[rIdx];
        const isInExpandedGroup = expandedGroupMembers.has(rIdx);

        const expGroupHeaderHtml = expGrpStart ? `
            <div onclick="toggleLinyeGroupExpand('${expGrpStart.gKey}', '${tKey}', ${expGrpStart.start}, ${expGrpStart.end})"
                class="px-3 py-2 flex items-center gap-2 cursor-pointer bg-slate-100/80 hover:bg-slate-200/70 active:bg-slate-200/80 transition">
                <span class="font-mono text-[11px] font-bold text-slate-800 shrink-0 tabular-nums">#${expGrpStart.start + 1}–#${expGrpStart.end + 1}</span>
                <div class="min-w-0 flex-1 flex items-baseline gap-1.5">
                    <span class="font-bold text-xs text-slate-900 truncate">${escapeHtml(expGrpStart.summary.title)}</span>
                    <span class="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold shrink-0">×${expGrpStart.count}</span>
                </div>
                <button type="button" onclick="event.stopPropagation(); removeLinyeRowRange('${tKey}', ${expGrpStart.start}, ${expGrpStart.end}, '${escJsArg(expGrpStart.summary.title)}')"
                    class="h-6 px-2 rounded-md bg-white hover:bg-rose-50 active:scale-95 text-rose-700 border border-rose-200 text-[10px] font-bold inline-flex items-center gap-1 shrink-0 transition"
                    title="${expGrpStart.count} satırlık grubu toplu sil">
                    <i class="fa-regular fa-trash-can text-[10px]"></i>
                    <span>Sil</span>
                </button>
                <span class="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 shrink-0" title="Grubu daralt">
                    <span>Daralt</span>
                    <i class="fa-solid fa-angles-up text-[10px]"></i>
                </span>
            </div>
        ` : '';

        const expGroupFooterHtml = (expGrpEnd && expGrpEnd.count >= 6) ? `
            <div onclick="toggleLinyeGroupExpand('${expGrpEnd.gKey}', '${tKey}', ${expGrpEnd.start}, ${expGrpEnd.end})"
                class="px-3 py-1.5 flex items-center justify-center gap-1.5 cursor-pointer bg-slate-50 hover:bg-slate-100 active:bg-slate-200/70 text-[11px] font-semibold text-slate-600 transition">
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
            const standaloneCardCls = !isSection64
                ? 'rounded-xl border border-slate-300 shadow-xs'
                : (isInExpandedGroup ? 'border-l-2 border-slate-300' : '');
            return `
                ${expGroupHeaderHtml}
                <div onclick="${isMultiSelect ? `toggleLinyeRowSelect(${rIdx})` : `toggleTopicTableRowExpand('${tKey}', ${rIdx})`}"
                    class="px-3 py-2.5 flex items-center gap-2 cursor-pointer hover:bg-slate-50 active:bg-slate-100 transition ${standaloneCardCls} ${isChecked ? 'bg-sky-50/70' : (isStatusBad ? 'bg-rose-50/40' : 'bg-white')}">
                    ${isMultiSelect ? `
                        <input type="checkbox" ${isChecked ? 'checked' : ''} onclick="event.stopPropagation(); toggleLinyeRowSelect(${rIdx});"
                            class="w-4 h-4 rounded border-slate-400 accent-slate-900 shrink-0">
                    ` : ''}
                    <span class="${!isSection64 ? 'px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 text-slate-700 font-mono text-[10px] font-bold shrink-0 tabular-nums' : 'font-mono text-[11px] font-semibold text-slate-500 w-7 shrink-0 tabular-nums'}">#${rIdx + 1}</span>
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
                <div class="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent"></div>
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
                            class="flex-1 h-9 px-2 text-[11px] font-bold text-center transition ${
                                isSel ? b.activeCls : 'bg-white hover:bg-slate-50 text-slate-700'
                            }">
                            ${b.lbl}
                        </button>
                    `;
                }).join('');

                const autoFailReasonHtml = (ev && (ev.violations.length > 0 || ev.xCols.length > 0)) ? `
                    <div class="mb-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-start gap-1.5 ${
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
                    <div class="col-span-full pt-2 mt-0.5 border-t border-slate-200">
                        ${autoFailReasonHtml}
                        <div class="flex rounded-lg border-[1.5px] border-slate-400/80 overflow-hidden divide-x divide-slate-300 bg-white">
                            ${rowStatusBtns}
                        </div>
                    </div>
                `;

            }

            const spanClass = (qIdx === 0) ? 'col-span-full' : '';
            const isXTableCell = (tKey === 'topic_3_3' || tKey === 'topic_3_4' || tKey === 'topic_3_5') && (isElectricalMarkedX(cellVal) || (ev && ev.badGuids.has(q.guid)));
            const cellCls = isLockedThermal
                ? 'border-slate-300 bg-slate-100 text-slate-600 font-medium'
                : isXTableCell
                    ? 'border-rose-500 bg-rose-50/70 text-rose-800 font-bold'
                    : 'border-slate-400/90 bg-white font-semibold text-slate-900 focus:border-slate-900';

            const fieldBoxCls = isSection64
                ? 'p-1.5 rounded-lg bg-slate-50/90 border border-slate-200/90'
                : 'p-2 rounded-lg bg-slate-50 border border-slate-200 flex flex-col justify-between';
            const fieldLabelCls = isSection64
                ? 'block text-[10.5px] font-bold text-slate-800 mb-1 leading-tight truncate'
                : 'block text-[11px] font-bold text-slate-800 mb-1.5 leading-snug';
            const inputHeightCls = isSection64 ? 'h-8' : 'h-9';

            return `

                <div class="${spanClass} ${fieldBoxCls}">

                    <label class="${fieldLabelCls}">${labelText}</label>

                    <input type="text" data-table-cell="${tKey}_${rIdx}_${q.guid}" value="${String(cellVal).replace(/"/g, '&quot;')}" ${isLockedThermal ? 'readonly' : ''}

                        oninput="handleTopicTableCell('${tKey}', ${rIdx}, '${q.guid}', this.value)"

                        class="w-full ${inputHeightCls} border-[1.5px] rounded-md px-2 text-xs ${qIdx > 0 ? 'font-mono tabular-nums' : ''} ${cellCls} focus:outline-none">

                </div>

            `;

        }).join('');

        if (isAccordionTable) {
            const hasNextRow = (rIdx + 1 < rows.length);
            const expandedWrapCls = !isSection64
                ? 'rounded-xl border-[1.5px] border-slate-400 bg-white shadow-sm overflow-hidden'
                : `bg-white border-y border-slate-300 first:border-t-0 ${isInExpandedGroup ? 'border-l-2 border-l-slate-400' : ''}`;
            return `
                ${expGroupHeaderHtml}
                <div class="${expandedWrapCls}">
                    <div onclick="toggleTopicTableRowExpand('${tKey}', ${rIdx})"
                        class="px-3 py-2 flex items-center justify-between gap-2 cursor-pointer border-b border-slate-300 bg-slate-100">
                        <div class="flex items-center gap-1.5 min-w-0 flex-1">
                            <span class="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold shrink-0 tabular-nums">#${rIdx + 1}</span>
                            <span class="font-bold text-xs text-slate-900 truncate">${escapeHtml(summary.title)}</span>
                            ${overridePillHtml}
                            ${statusBadgeHtml}
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0" onclick="event.stopPropagation()">
                            <button type="button" onclick="duplicateSpecificTopicRow('${tKey}', ${rIdx})" class="h-7 px-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-md text-[10px] font-semibold flex items-center gap-1">
                                <i class="fa-regular fa-copy text-[10px]"></i>
                                <span>Kopyala</span>
                            </button>
                            ${isSection64 ? `
                                <button type="button" onclick="openMultiplyLinyeRowModal('${tKey}', ${rIdx})" title="Bu satırı birden fazla çoğalt" class="h-7 px-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-md text-[10px] font-semibold">
                                    ×N
                                </button>
                            ` : ''}
                            <span class="w-px h-4 bg-slate-300 mx-0.5"></span>
                            <button type="button" onclick="removeTopicTableRow('${tKey}', ${rIdx})" title="Satırı sil (geri alınabilir)" class="h-7 px-2 bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 rounded-md text-[10px] font-semibold">
                                Sil
                            </button>
                            <button type="button" onclick="toggleTopicTableRowExpand('${tKey}', ${rIdx})" aria-label="Daralt" class="h-7 w-7 flex items-center justify-center text-slate-600 hover:text-slate-900">
                                <i class="fa-solid fa-chevron-up text-[10px]"></i>
                            </button>
                        </div>
                    </div>
                    <div class="p-2.5 bg-white space-y-2.5">
                        ${linyeQuickPresetBar}
                        <div class="grid ${gridClass}">
                            ${fieldsHtml}
                        </div>
                        ${hasNextRow ? `
                            <div class="flex justify-end pt-0.5">
                                <button type="button" onclick="toggleTopicTableRowExpand('${tKey}', ${rIdx + 1})"
                                    class="h-7 px-2.5 rounded-md bg-slate-100 hover:bg-slate-200/70 text-slate-800 border border-slate-300 text-[11px] font-semibold flex items-center gap-1 transition">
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

    });

    let cardsHtml = '';
    if (isSection64) {
        const blocks = [];
        let i = 0;
        while (i < rows.length) {
            const gid = String(rows[i]?._linyeGroupId || '').trim();
            if (gid) {
                let j = i + 1;
                while (j < rows.length && String(rows[j]?._linyeGroupId || '').trim() === gid) j++;
                const runLen = j - i;
                if (runLen >= 2) {
                    const fullIdentical = (!isMultiSelect) && (
                        (groupMap[i] && groupMap[i].end === j - 1) ||
                        (expandedGroupStart[i] && expandedGroupStart[i].end === j - 1)
                    );
                    if (fullIdentical) {
                        blocks.push({ type: 'identicalGroup', start: i, end: j - 1 });
                    } else {
                        const gName = String(rows[i]?._linyeGroupName || '').trim() || 'Grup';
                        blocks.push({ type: 'panelGroup', start: i, end: j - 1, name: gName, count: runLen });
                    }
                    i = j;
                    continue;
                }
            }
            if (!isMultiSelect && (groupMap[i] || expandedGroupStart[i])) {
                const grpObj = groupMap[i] || expandedGroupStart[i];
                blocks.push({ type: 'identicalGroup', start: grpObj.start, end: grpObj.end });
                i = grpObj.end + 1;
                continue;
            }
            const lastBlk = blocks[blocks.length - 1];
            if (lastBlk && lastBlk.type === 'singles') {
                lastBlk.indices.push(i);
            } else {
                blocks.push({ type: 'singles', indices: [i] });
            }
            i++;
        }

        cardsHtml = blocks.map(blk => {
            if (blk.type === 'panelGroup') {
                const innerHtml = [];
                for (let k = blk.start; k <= blk.end; k++) {
                    if (rowHtmlArr[k]) innerHtml.push(rowHtmlArr[k]);
                }
                const safeGrpName = escJsArg(blk.name);
                let allSelectedInRange = isMultiSelect;
                if (isMultiSelect) {
                    for (let k = blk.start; k <= blk.end; k++) {
                        if (!AppState.selectedLinyeRows.includes(k)) {
                            allSelectedInRange = false;
                            break;
                        }
                    }
                }
                return `
                    <div class="rounded-xl border border-slate-300 border-l-4 border-l-sky-600 bg-white overflow-hidden">
                        <div class="px-3 py-1.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2">
                            <div class="flex items-center gap-1.5 min-w-0">
                                <span class="font-bold text-[11px] text-slate-900 uppercase tracking-wide truncate">${escapeHtml(blk.name)}</span>
                                <span class="px-1.5 py-0.5 rounded bg-white border border-slate-300 font-mono text-[10px] font-bold text-slate-700 tabular-nums shrink-0">#${blk.start + 1}–#${blk.end + 1} · ${blk.count}</span>
                            </div>
                            ${isMultiSelect ? `
                                <button type="button" onclick="toggleLinyeRowRangeSelect(${blk.start}, ${blk.end})"
                                    class="h-6 px-2 rounded-md border text-[10px] font-bold shrink-0 transition ${
                                        allSelectedInRange
                                            ? 'bg-sky-600 text-white border-sky-600'
                                            : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                                    }">
                                    ${allSelectedInRange ? 'Seçimi Kaldır' : 'Grubu Seç'}
                                </button>
                            ` : `
                                <button type="button" onclick="removeLinyeRowRange('${tKey}', ${blk.start}, ${blk.end}, '${safeGrpName}')"
                                    class="h-6 px-2 rounded-md bg-white hover:bg-rose-50 active:scale-95 text-rose-700 border border-rose-200 text-[10px] font-bold inline-flex items-center gap-1 shrink-0 transition"
                                    title="Bu grubu toplu sil">
                                    <i class="fa-regular fa-trash-can text-[10px]"></i>
                                    <span>Grubu Sil</span>
                                </button>
                            `}
                        </div>
                        <div class="divide-y divide-slate-200">
                            ${innerHtml.join('')}
                        </div>
                    </div>
                `;
            }
            if (blk.type === 'identicalGroup') {
                const innerHtml = [];
                for (let k = blk.start; k <= blk.end; k++) {
                    if (rowHtmlArr[k]) innerHtml.push(rowHtmlArr[k]);
                }
                return `
                    <div class="rounded-xl border border-slate-300 border-l-4 border-l-sky-600 bg-white overflow-hidden divide-y divide-slate-200">
                        ${innerHtml.join('')}
                    </div>
                `;
            }
            const innerHtml = blk.indices.map(idx => rowHtmlArr[idx]).filter(Boolean);
            return `
                <div class="rounded-xl border border-slate-200 bg-white overflow-hidden divide-y divide-slate-200">
                    ${innerHtml.join('')}
                </div>
            `;
        }).join('');
    } else {
        cardsHtml = rowHtmlArr.join('');
    }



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

    const loadSchedStatus = isSection64 ? String(fd.loadScheduleStatus || '').trim() : '';
    const ampGrpNum = isSection64 ? CableAmpacityTableManager.getConfig().activeGroup : 3;
    const loadScheduleBarHtml = isSection64 ? `
        <div class="px-3 py-2 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap ${
            loadSchedStatus === 'Uygun Değil'
                ? 'bg-rose-50/70'
                : !loadSchedStatus
                    ? 'bg-amber-50/60'
                    : 'bg-slate-50/80'
        }">
            <div class="flex items-center gap-1.5 min-w-0">
                <span class="text-[11px] font-bold text-slate-800">Yükleme Cetveli</span>
                <button type="button" onclick="CableAmpacityTableManager.openEditorModal()"
                    class="h-6 px-2 rounded-md bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 font-mono text-[10px] font-semibold shrink-0 transition"
                    title="Kablo akım taşıma tablosunu aç">
                    ${ampGrpNum}. Grup Iz
                </button>
            </div>
            <div class="inline-flex rounded-lg border border-slate-300 overflow-hidden divide-x divide-slate-200 bg-white shrink-0">
                <button type="button" onclick="setElectricalLoadScheduleStatus('Uygun')"
                    class="h-7 px-2.5 text-[11px] font-bold transition ${
                        loadSchedStatus === 'Uygun'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white hover:bg-slate-50 text-slate-700'
                    }">✓ Uygun</button>
                <button type="button" onclick="setElectricalLoadScheduleStatus('Uygun Değil')"
                    class="h-7 px-2.5 text-[11px] font-bold transition ${
                        loadSchedStatus === 'Uygun Değil'
                            ? 'bg-rose-600 text-white'
                            : 'bg-white hover:bg-slate-50 text-slate-700'
                    }">✕ Uygun Değil</button>
            </div>
        </div>
    ` : '';

    return `

        <div class="${isAccordionTable ? 'bg-white border-y border-slate-300 first:border-t-0 last:border-b-0' : 'border border-slate-300/90 rounded-xl overflow-hidden bg-white'}">

            <div class="px-3 py-2.5 bg-slate-200/80 border-b border-slate-300 flex items-center justify-between gap-2 flex-wrap">

                <div class="font-bold text-xs text-slate-900 uppercase tracking-wide leading-snug flex-1 min-w-[140px] flex items-center gap-1.5">
                    <span class="px-1.5 py-0.5 rounded bg-white border border-slate-300 text-slate-900 font-mono text-[10px] font-bold leading-none shrink-0">${subNum}</span>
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

            ${loadScheduleBarHtml}
            ${bulkToolbarHtml}
            ${thermalToolbarHtml}

            ${!showBodyRows ? '' : isSection64 ? `
                <div class="p-2.5 bg-slate-200/70 space-y-3">
                    ${cardsHtml}
                </div>
            ` : isAccordionTable ? `
                <div class="p-2.5 bg-slate-200/70 space-y-2.5">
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

function createFallbackLinyeEmptyRow(tKey) {
    const tpl = AppState.electricalTemplate;
    if (tKey === 'topic_3_3') {
        const area = tpl?.areas?.[3];
        const topic = area?.topics?.[3];
        if (topic) return createDefaultTopicRow(area, topic, 1);
    }
    return {};
}

function bulkDeleteSelectedLinyeRows(tKey) {
    const fd = AppState.currentFormData;
    const rows = fd?.tableRows?.[tKey] || [];
    const sel = [...new Set(AppState.selectedLinyeRows || [])].sort((a, b) => b - a);
    if (!sel.length) return;
    const backup = JSON.parse(JSON.stringify(rows));
    sel.forEach(idx => {
        if (idx >= 0 && idx < rows.length) rows.splice(idx, 1);
    });
    if (rows.length === 0) {
        fd.tableRows[tKey] = [createFallbackLinyeEmptyRow(tKey)];
    } else {
        fd.tableRows[tKey] = rows;
    }
    if (AppState.expandedTableRows) AppState.expandedTableRows[tKey] = null;
    AppState.expandedLinyeGroups = {};
    AppState.selectedLinyeRows = [];
    AppState.linyeMultiSelectMode = false;
    if (tKey === 'topic_3_3' && typeof window.syncElectrical2201Section22FromTriggers === 'function') {
        window.syncElectrical2201Section22FromTriggers('topic_3_3', true);
    } else if (typeof syncAllDefectsToDefectNotes === 'function') {
        syncAllDefectsToDefectNotes();
    }
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast(`${sel.length} satır silindi`, 'info', {
        actionLabel: 'Geri al',
        duration: 6000,
        onAction: () => {
            AppState.currentFormData.tableRows[tKey] = backup;
            if (AppState.expandedTableRows) AppState.expandedTableRows[tKey] = null;
            AppState.expandedLinyeGroups = {};
            if (tKey === 'topic_3_3' && typeof window.syncElectrical2201Section22FromTriggers === 'function') {
                window.syncElectrical2201Section22FromTriggers('topic_3_3', true);
            } else if (typeof syncAllDefectsToDefectNotes === 'function') {
                syncAllDefectsToDefectNotes();
            }
            triggerAutoSave();
            paintInspectionEditorUI();
            showToast('Silinen satırlar geri yüklendi');
        }
    });
}
window.bulkDeleteSelectedLinyeRows = bulkDeleteSelectedLinyeRows;

function removeLinyeRowRange(tKey, startIdx, endIdx, label = '') {
    const fd = AppState.currentFormData;
    const rows = fd?.tableRows?.[tKey];
    if (!Array.isArray(rows) || startIdx < 0 || endIdx < startIdx || endIdx >= rows.length) return;
    const delCount = endIdx - startIdx + 1;
    const backup = JSON.parse(JSON.stringify(rows));
    rows.splice(startIdx, delCount);

    if (rows.length === 0) {
        fd.tableRows[tKey] = [createFallbackLinyeEmptyRow(tKey)];
    } else {
        fd.tableRows[tKey] = rows;
    }

    if (AppState.expandedTableRows) AppState.expandedTableRows[tKey] = null;
    AppState.expandedLinyeGroups = {};
    AppState.selectedLinyeRows = [];

    if (tKey === 'topic_3_3' && typeof window.syncElectrical2201Section22FromTriggers === 'function') {
        window.syncElectrical2201Section22FromTriggers('topic_3_3', true);
    } else if (typeof syncAllDefectsToDefectNotes === 'function') {
        syncAllDefectsToDefectNotes();
    }
    triggerAutoSave();
    paintInspectionEditorUI();

    const cleanLbl = String(label || '').trim();
    const toastText = cleanLbl
        ? `${cleanLbl} (${delCount} satır) silindi`
        : `${delCount} satırlık grup silindi`;
    showToast(toastText, 'info', {
        actionLabel: 'Geri al',
        duration: 6000,
        onAction: () => {
            if (AppState.currentFormData?.tableRows) {
                AppState.currentFormData.tableRows[tKey] = backup;
                if (AppState.expandedTableRows) AppState.expandedTableRows[tKey] = null;
                AppState.expandedLinyeGroups = {};
                if (tKey === 'topic_3_3' && typeof window.syncElectrical2201Section22FromTriggers === 'function') {
                    window.syncElectrical2201Section22FromTriggers('topic_3_3', true);
                } else if (typeof syncAllDefectsToDefectNotes === 'function') {
                    syncAllDefectsToDefectNotes();
                }
                triggerAutoSave();
                paintInspectionEditorUI();
                showToast('Silinen grup geri yüklendi');
            }
        }
    });
}
window.removeLinyeRowRange = removeLinyeRowRange;

function toggleLinyeRowRangeSelect(startIdx, endIdx) {
    if (!AppState.selectedLinyeRows) AppState.selectedLinyeRows = [];
    let allSelected = true;
    for (let i = startIdx; i <= endIdx; i++) {
        if (!AppState.selectedLinyeRows.includes(i)) {
            allSelected = false;
            break;
        }
    }
    if (allSelected) {
        AppState.selectedLinyeRows = AppState.selectedLinyeRows.filter(idx => idx < startIdx || idx > endIdx);
    } else {
        for (let i = startIdx; i <= endIdx; i++) {
            if (!AppState.selectedLinyeRows.includes(i)) AppState.selectedLinyeRows.push(i);
        }
    }
    paintInspectionEditorUI();
}
window.toggleLinyeRowRangeSelect = toggleLinyeRowRangeSelect;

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
    delete copy._linyeGroupId;
    delete copy._linyeGroupName;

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
        const autoFillCell = (g, v, forceReplace = false) => {
            if (!v) return;
            if (forceReplace || !String(rows[rowIndex][g] || '').trim()) {
                rows[rowIndex][g] = v;
                if (typeof document !== 'undefined') {
                    const el = document.querySelector(`[data-table-cell="${tKey}_${rowIndex}_${g}"]`);
                    if (el) el.value = v;
                }
            }
        };

        // 6.1 Linye Tablosu: Faz Kesiti girildiğinde ayarlı akım taşıma tablosundan N/PEN, PE, Iz ve Sonuç alanlarını (boşsa) tamamla
        if (tKey === 'topic_3_3' && qGuid === '8e43f81a-34b3-4c8e-9baf-e4161f5ba11e') {
            const mapEntry = CableAmpacityTableManager.lookup(value);
            if (mapEntry) {
                autoFillCell('07697e7d-212a-4c84-be0e-fd64e539b5b0', mapEntry.sec);
                autoFillCell('e16540f3-b6b7-486a-8f40-2722add48bb7', mapEntry.pe);
                if (mapEntry.iz) autoFillCell('d3bb692d-56ca-4b1b-b609-81198be785b0', mapEntry.iz);
                autoFillCell('241bf571-43dd-46d1-836d-ecdff0c7acd2', 'Uygun');
            }
        }

        // 6.1 Linye Tablosu: Eğri/Tip girildiğinde standart Icu (TMŞ: 36 kA, Sigorta/RCD: 6 kA) tamamla
        if (tKey === 'topic_3_3' && qGuid === '7f4bdff7-97bd-47dd-8151-7eacc32f5d8e') {
            const icuGuid = 'ee0ef618-52cb-4dd9-9361-15200dcee077';
            const curIcu = String(rows[rowIndex][icuGuid] || '').trim();
            const cleanCurve = String(value || '').trim().toLowerCase();
            if (isLinyeCurveTms(value)) {
                if (!curIcu || curIcu === '6') autoFillCell(icuGuid, '36', true);
            } else if (['b', 'c', 'd', 'rccb', 'rcbo'].includes(cleanCurve)) {
                if (!curIcu) autoFillCell(icuGuid, '6', false);
            }
        }

        // 6.1 Linye Tablosu: In (A) girildiğinde Yükleme Cetveli Uygunsa boş Ib alanını doldur
        if (tKey === 'topic_3_3' && qGuid === 'bd17d9ca-3087-4406-9f16-867d10642df6' && AppState.currentFormData?.loadScheduleStatus === 'Uygun') {
            const ibGuid = '16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437';
            if (!String(rows[rowIndex][ibGuid] || '').trim()) {
                const curCurve = String(rows[rowIndex]['7f4bdff7-97bd-47dd-8151-7eacc32f5d8e'] || '').trim();
                const curPoles = String(rows[rowIndex]['8c397b2d-a229-4bc9-b4ff-5fc78dd5a102'] || '').trim();
                const cleanCurve = curCurve.toLowerCase();
                if (isLinyeCurveTms(curCurve) || cleanCurve === 'rccb' || cleanCurve === 'rcbo') {
                    autoFillCell(ibGuid, getPrevStandardCurrentStep(value));
                } else if (['b', 'c', 'd'].includes(cleanCurve) && (!curPoles || curPoles === '1')) {
                    autoFillCell(ibGuid, computeQuarterLoadCurrent(value));
                }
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



