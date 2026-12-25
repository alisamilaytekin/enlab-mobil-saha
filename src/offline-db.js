// ============================================================================
// ENLAB OFFLINE-FIRST DATABASE ENGINE & ANDROID NATIVE BRIDGE (offline-db.js)
// Works 100% offline with zero internet connection (Android APK & Browser)
// ============================================================================

(function () {
    const DB_STORAGE_KEY = 'enlab_offline_db_v3_clean';

    function mapEquipmentToTemplate(eqName) {
        const eq = (eqName || '').toLowerCase();
        if (eq.includes('topraklama')) return { tplId: '2202', tplCode: 'TKM-FR.317' };
        if (eq.includes('jeneratör') || eq.includes('jenerator')) return { tplId: '2205', tplCode: 'TKM-FR.164' };
        if (eq.includes('yıldırım') || eq.includes('paratoner')) return { tplId: '2074', tplCode: 'TKM-FR.320' };
        if (eq.includes('yangın algılama')) return { tplId: '2042', tplCode: 'TKM-FR.322' };
        if (eq.includes('kompanzasyon')) return { tplId: '2139', tplCode: 'TKM-FR.323' };
        if (eq.includes('kapı')) return { tplId: '2159', tplCode: 'TKM-FR.112' };
        if (eq.includes('yağmurlama') || eq.includes('sprinkler')) return { tplId: '2150', tplCode: 'TKM-FR.210' };
        if (eq.includes('raf')) return { tplId: '2096', tplCode: 'TKM-FR.145' };
        if (eq.includes('havalandırma') || eq.includes('klima')) return { tplId: '2153', tplCode: 'TKM-FR.180' };
        if (eq.includes('yangın dolap')) return { tplId: '2160', tplCode: 'TKM-FR.215' };
        if (eq.includes('tüp') || eq.includes('söndürme')) return { tplId: '2196', tplCode: 'TKM-FR.220' };
        return { tplId: '2201', tplCode: 'TKM-FR.318' };
    }

    function buildInitialDatabase() {
        // Start completely clean with 0 headings and 0 reports
        const workOrders = [];
        const inspections = [];
        const documents = [];
        const instruments = [];
        const calibrations = [];
        const calendarEvents = [];
        const qualityRecords = [];
        const quickNotes = [];

        return {
            version: 3,
            workOrders,
            inspections,
            documents,
            instruments,
            calibrations,
            calendarEvents,
            qualityRecords,
            quickNotes,
            portalConfig: {},
            customerPortalAccounts: {},
            userDevicesCatalog: null,
            pendingCloudDeletes: []
        };
    }

    const OfflineDB = {
        state: null,

        init() {
            if (this.state) return this.state;
            let raw = null;
            // 1. Try loading from Android Native File Storage first if available
            try {
                if (window.AndroidBridge && typeof window.AndroidBridge.loadDatabase === 'function') {
                    const androidJson = window.AndroidBridge.loadDatabase();
                    if (androidJson && androidJson.length > 10 && androidJson.trim().startsWith('{')) {
                        const parsed = JSON.parse(androidJson);
                        if (parsed && Array.isArray(parsed.workOrders) && Array.isArray(parsed.inspections)) {
                            raw = androidJson;
                        }
                    }
                }
            } catch (e) {
                console.warn('AndroidBridge load warning:', e);
            }

            // 2. Fallback to localStorage
            if (!raw) {
                try {
                    raw = localStorage.getItem(DB_STORAGE_KEY);
                } catch (e) {}
            }

            if (raw) {
                try {
                    this.state = JSON.parse(raw);
                    if (!this.state.workOrders || !this.state.inspections) {
                        this.state = buildInitialDatabase();
                    }
                    if (!this.state.quickNotes) this.state.quickNotes = [];
                    if (!this.state.portalConfig) this.state.portalConfig = {};
                    if (!this.state.customerPortalAccounts || typeof this.state.customerPortalAccounts !== 'object') {
                        this.state.customerPortalAccounts = {};
                    }
                    if (this.state.userDevicesCatalog === undefined) this.state.userDevicesCatalog = null;
                    if (!Array.isArray(this.state.pendingCloudDeletes)) this.state.pendingCloudDeletes = [];
                } catch (e) {
                    this.state = buildInitialDatabase();
                }
            } else {
                this.state = buildInitialDatabase();
                this.save();
            }
            this.pruneOrphanInspectionCache();
            return this.state;
        },

        lastSaveStatus: { ok: true, localStorageOk: true, nativeOk: true, at: 0 },
        _lastSavedJson: null,

        pruneOrphanInspectionCache() {
            if (!this.state || !Array.isArray(this.state.inspections)) return 0;
            let removed = 0;
            try {
                const validIds = new Set(this.state.inspections.map(i => String(i.id)));
                const keysToRemove = [];
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (k && k.startsWith('enlab_insp_')) {
                        const idPart = k.slice('enlab_insp_'.length);
                        if (!validIds.has(idPart)) {
                            keysToRemove.push(k);
                        }
                    }
                }
                keysToRemove.forEach(k => {
                    try {
                        localStorage.removeItem(k);
                        removed++;
                    } catch (e) {}
                });
            } catch (e) {}
            return removed;
        },

        pruneAllInspectionCaches() {
            let removed = 0;
            try {
                const keysToRemove = [];
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (k && k.startsWith('enlab_insp_')) {
                        keysToRemove.push(k);
                    }
                }
                keysToRemove.forEach(k => {
                    try {
                        localStorage.removeItem(k);
                        removed++;
                    } catch (e) {}
                });
            } catch (e) {}
            return removed;
        },

        save() {
            if (!this.state) {
                return { ok: false, localStorageOk: false, nativeOk: false, at: Date.now() };
            }
            const jsonStr = JSON.stringify(this.state);
            if (jsonStr === this._lastSavedJson && this.lastSaveStatus && this.lastSaveStatus.ok) {
                return this.lastSaveStatus;
            }

            const hasNativeBridge = Boolean(window.AndroidBridge && typeof window.AndroidBridge.saveDatabase === 'function');
            let localStorageOk = false;
            if (!(hasNativeBridge && jsonStr.length > 3500000)) {
                try {
                    localStorage.setItem(DB_STORAGE_KEY, jsonStr);
                    localStorageOk = true;
                } catch (e) {
                    try {
                        // QuotaExceededError durumunda ikincil enlab_insp_* onbellegini temizleyip yeniden dene
                        this.pruneAllInspectionCaches();
                        localStorage.setItem(DB_STORAGE_KEY, jsonStr);
                        localStorageOk = true;
                    } catch (retryErr) {
                        if (window.EnlabDiagnostics && typeof window.EnlabDiagnostics.record === 'function') {
                            window.EnlabDiagnostics.record('storage', 'localStorage save failed', {
                                len: jsonStr.length,
                                stack: retryErr && retryErr.message
                            });
                        }
                    }
                }
            }

            let nativeOk = !hasNativeBridge;
            if (hasNativeBridge) {
                try {
                    const res = window.AndroidBridge.saveDatabase(jsonStr);
                    nativeOk = (res !== false);
                } catch (e) {
                    nativeOk = false;
                    if (window.EnlabDiagnostics && typeof window.EnlabDiagnostics.record === 'function') {
                        window.EnlabDiagnostics.record('storage', 'AndroidBridge.saveDatabase threw', {
                            len: jsonStr.length,
                            stack: e && e.message
                        });
                    }
                }
            }

            const ok = hasNativeBridge ? nativeOk : localStorageOk;
            this.lastSaveStatus = { ok, localStorageOk, nativeOk, at: Date.now() };
            if (ok) {
                this._lastSavedJson = jsonStr;
            } else if (window.EnlabDiagnostics && typeof window.EnlabDiagnostics.record === 'function') {
                window.EnlabDiagnostics.record('storage', 'OfflineDB.save failed', {
                    len: jsonStr.length,
                    localStorageOk,
                    nativeOk
                });
            }
            return this.lastSaveStatus;
        },

        exportFullBackupObject() {
            this.init();
            // Include all per-inspection localStorage form data & custom defect memories
            const localForms = {};
            let customDefects = null;
            let defectLibrary = null;
            let userAccounts = null;
            let userDevices = null;
            let currentUserId = '';
            try {
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (k && k.startsWith('enlab_insp_')) {
                        try {
                            localForms[k] = JSON.parse(localStorage.getItem(k));
                        } catch (e) {}
                    }
                }
                const rawCustom = localStorage.getItem('enlab_item_custom_defects_v2');
                if (rawCustom) customDefects = JSON.parse(rawCustom);
                const rawLib = localStorage.getItem('enlab_defects_library_v1');
                if (rawLib) defectLibrary = JSON.parse(rawLib);
                const rawUsers = localStorage.getItem('enlab_user_accounts_v1');
                if (rawUsers) userAccounts = JSON.parse(rawUsers);
                const rawUserDevs = localStorage.getItem('enlab_user_devices_v1');
                if (rawUserDevs) userDevices = JSON.parse(rawUserDevs);
                currentUserId = localStorage.getItem('enlab_current_user_id') || '';
            } catch (e) {}
            return {
                version: 4,
                exported_at: new Date().toLocaleString('tr-TR'),
                timestamp: Date.now(),
                app: 'ENLAB Mobil Saha & Rapor Sistemi (Offline)',
                db: this.state,
                localForms,
                customDefects,
                defectLibrary,
                userAccounts,
                userDevices,
                currentUserId,
                diagnostics: (window.EnlabDiagnostics && typeof window.EnlabDiagnostics.getAll === 'function')
                    ? window.EnlabDiagnostics.getAll()
                    : []
            };
        },

        importFullBackupObject(backupObj) {
            if (!backupObj) return false;
            try {
                if (backupObj.db && backupObj.db.workOrders) {
                    this.state = backupObj.db;
                    if (backupObj.localForms) {
                        Object.keys(backupObj.localForms).forEach(k => {
                            try {
                                localStorage.setItem(k, JSON.stringify(backupObj.localForms[k]));
                            } catch (e) {}
                        });
                    }
                    if (backupObj.customDefects) {
                        try {
                            localStorage.setItem('enlab_item_custom_defects_v2', JSON.stringify(backupObj.customDefects));
                        } catch (e) {}
                    }
                    if (backupObj.defectLibrary) {
                        try {
                            localStorage.setItem('enlab_defects_library_v1', JSON.stringify(backupObj.defectLibrary));
                        } catch (e) {}
                    }
                    if (backupObj.userAccounts) {
                        try {
                            localStorage.setItem('enlab_user_accounts_v1', JSON.stringify(backupObj.userAccounts));
                        } catch (e) {}
                    }
                    if (backupObj.currentUserId && !localStorage.getItem('enlab_current_user_id')) {
                        try {
                            localStorage.setItem('enlab_current_user_id', String(backupObj.currentUserId));
                        } catch (e) {}
                    }
                    if (backupObj.userDevices) {
                        try {
                            localStorage.setItem('enlab_user_devices_v1', JSON.stringify(backupObj.userDevices));
                            this.state.userDevicesCatalog = backupObj.userDevices;
                        } catch (e) {}
                    } else if (backupObj.db && backupObj.db.userDevicesCatalog) {
                        try {
                            localStorage.setItem('enlab_user_devices_v1', JSON.stringify(backupObj.db.userDevicesCatalog));
                        } catch (e) {}
                    }
                    this.save();
                    return true;
                } else if (Array.isArray(backupObj)) {
                    // Legacy array of inspections backup
                    this.init();
                    backupObj.forEach(insp => {
                        const idx = this.state.inspections.findIndex(x => String(x.id) === String(insp.id));
                        if (idx >= 0) this.state.inspections[idx] = insp;
                        else this.state.inspections.unshift(insp);
                    });
                    this.save();
                    return true;
                }
            } catch (err) {
                console.error('Yedek içe aktarma hatası:', err);
            }
            return false;
        },

        handleApiRequest(pathname, method, body) {
            this.init();
            const db = this.state;

            // GET /api/init
            if (pathname === '/api/init' && method === 'GET') {
                const counts = {
                    allOpenWO: db.workOrders.filter(w => w.status === 'Açık').length,
                    allClosedWO: db.workOrders.filter(w => w.status !== 'Açık').length,
                    myOpenWO: db.workOrders.filter(w => w.status === 'Açık' && w.is_mine == 1).length,
                    myClosedWO: db.workOrders.filter(w => w.status !== 'Açık' && w.is_mine == 1).length,
                    allActiveInsp: db.inspections.filter(i => i.status !== 'Rapor Gönderilmiş').length,
                    myActiveInsp: db.inspections.filter(i => i.status !== 'Rapor Gönderilmiş' && i.is_mine == 1).length,
                    myToCompleteInsp: db.inspections.filter(i => ['Başlayacak', 'Tamamlanacak'].includes(i.status) && i.is_mine == 1).length,
                    myToSignInsp: db.inspections.filter(i => i.status === 'İmzalanacak' && i.is_mine == 1).length,
                    toApproveInsp: db.inspections.filter(i => ['İmzalandı / Onay Bekliyor', 'Onaylanacak'].includes(i.status)).length,
                    editRequiredInsp: db.inspections.filter(i => i.status === 'Düzenlenecek').length,
                    activeInst: db.instruments.filter(i => i.status === 'Aktif').length,
                    activeCal: db.calibrations.filter(c => c.is_current == 1).length
                };
                return {
                    counts,
                    events: db.calendarEvents,
                    electricalTemplate: (window.OFFLINE_SEED_DATA && window.OFFLINE_SEED_DATA.electricalTemplate) || []
                };
            }

            // GET /api/work-orders
            if (pathname === '/api/work-orders' && method === 'GET') {
                const rows = db.workOrders.map(w => {
                    const woInsps = db.inspections.filter(i => String(i.work_order_id) === String(w.id));
                    return Object.assign({}, w, {
                        actual_inspection_count: woInsps.length,
                        started_count: woInsps.filter(i => i.status !== 'Başlayacak').length
                    });
                });
                // Sort custom newly created jobs first, then 43129 (Teknosa), then by id DESC
                rows.sort((a, b) => {
                    if ((b.is_custom_job || 0) !== (a.is_custom_job || 0)) return (b.is_custom_job || 0) - (a.is_custom_job || 0);
                    if (String(a.id) === '43129') return -1;
                    if (String(b.id) === '43129') return 1;
                    return Number(b.id) - Number(a.id);
                });
                return rows;
            }

            // POST /api/work-orders (Create New Job / Work Order + Optional Initial Templates)
            if (pathname === '/api/work-orders' && method === 'POST') {
                const newId = Date.now();
                const code = body.code || `TKM-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;
                const todayStr = new Date().toLocaleDateString('tr-TR');
                const newWO = {
                    id: newId,
                    code,
                    type: body.type || 'Saha Muayene & Rapor',
                    company_name: body.company_name || 'YENİ İŞ / FİRMA KAYDI',
                    company_branch: body.company_branch || '',
                    company_address: body.company_address || '',
                    isg_katip_no: body.isg_katip_no || '',
                    sgk_sicil_no: body.sgk_sicil_no || '',
                    contact_email: body.contact_email || '',
                    proposal_no: body.proposal_no || code,
                    open_date: todayStr,
                    start_date: body.start_date || todayStr,
                    end_date: body.end_date || todayStr,
                    planner: body.planner || 'Ali Şamil Aytekin',
                    inspectors: body.inspectors || 'Ali Şamil Aytekin',
                    inspection_count: 0,
                    status: 'Açık',
                    is_mine: 1,
                    is_custom_job: 1,
                    field_notes: body.field_notes || '',
                    files_json: '[]'
                };
                db.workOrders.unshift(newWO);

                const createdInspectionIds = [];
                if (Array.isArray(body.initial_templates) && body.initial_templates.length > 0) {
                    const allTpls = window.ENLAB_REPORT_TEMPLATES || [];
                    body.initial_templates.forEach((tplId, idx) => {
                        let tplObj = allTpls.find(t => String(t.id) === String(tplId));
                        if (!tplObj && window.StudioTemplateManager && window.StudioTemplateManager.isStudioTemplateId(tplId)) {
                            const stTpl = window.StudioTemplateManager.getById(tplId);
                            tplObj = stTpl
                                ? { id: stTpl.template_id, code: stTpl.form_code || 'FR.100', name: stTpl.title || 'Studio Raporu' }
                                : { id: String(tplId), code: 'STUDIO', name: 'Studio Raporu' };
                        }
                        if (!tplObj) tplObj = { id: tplId, code: 'TKM-FR.318', name: 'Elektrik İç Tesisatı' };
                        const inspId = Date.now() + idx + 1;
                        const rNo = `TKM-26-02-${Math.floor(54300 + Math.random() * 5500)}`;
                        const inspFormData = {
                            generalNotes: newWO.field_notes || '',
                            companyInfo: {
                                firmName: newWO.company_name,
                                address: newWO.company_address,
                                isgKatipNo: newWO.isg_katip_no,
                                sgkSicilNo: newWO.sgk_sicil_no,
                                contactEmail: newWO.contact_email || '',
                                reportNo: rNo,
                                reportDate: todayStr
                            }
                        };
                        if (window.MeasuringDevicesManager && typeof window.MeasuringDevicesManager.applyDefaultsToFormData === 'function') {
                            window.MeasuringDevicesManager.applyDefaultsToFormData(inspFormData, tplObj.id, false);
                        }
                        db.inspections.unshift({
                            id: inspId,
                            work_order_id: newId,
                            work_order_code: code,
                            report_no: rNo,
                            template_id: String(tplObj.id),
                            template_code: tplObj.code,
                            company_name: newWO.company_name,
                            company_branch: newWO.company_branch,
                            address: newWO.company_address,
                            isg_katip_no: newWO.isg_katip_no,
                            sgk_sicil_no: newWO.sgk_sicil_no,
                            contact_email: newWO.contact_email || '',
                            equipment_name: body.equipment_name || (tplObj.name.includes('TOPRAKLAMA') ? 'Topraklama Tesisi' : (tplObj.name.includes('JENERATÖR') ? 'Jeneratör-1' : 'Ana Dağıtım Panosu (ADP)')),
                            accreditation: 'AK',
                            serial_no: body.default_serial || '',
                            location: body.default_location || '',
                            inspector: 'Ali Şamil Aytekin',
                            approver: 'Onur Yılmaz',
                            status: 'Tamamlanacak',
                            result: 'UYGUN',
                            inspection_date: todayStr,
                            end_date: todayStr,
                            report_date: todayStr,
                            is_mine: 1,
                            data_json: JSON.stringify(inspFormData)
                        });
                        createdInspectionIds.push(inspId);
                    });
                    newWO.inspection_count = createdInspectionIds.length;
                }

                this.save();
                return { id: newId, code, created_inspection_ids: createdInspectionIds };
            }

            // GET /api/work-orders/:id
            const woMatch = pathname.match(/^\/api\/work-orders\/(\d+)$/);
            if (woMatch && method === 'GET') {
                const woId = woMatch[1];
                const wo = db.workOrders.find(w => String(w.id) === String(woId));
                if (!wo) return { error: 'İş kaydı bulunamadı' };
                const inspections = db.inspections.filter(i => String(i.work_order_id) === String(woId));
                return { workOrder: wo, inspections };
            }

            // POST /api/work-orders/:id/notes (Update Job Field Notes or Details)
            const woNotesMatch = pathname.match(/^\/api\/work-orders\/(\d+)\/notes$/);
            if (woNotesMatch && method === 'POST') {
                const woId = woNotesMatch[1];
                const wo = db.workOrders.find(w => String(w.id) === String(woId));
                if (wo) {
                    if (body.field_notes !== undefined) wo.field_notes = body.field_notes;
                    if (body.company_name !== undefined) wo.company_name = body.company_name;
                    if (body.company_branch !== undefined) wo.company_branch = body.company_branch;
                    if (body.company_address !== undefined) wo.company_address = body.company_address;
                    if (body.contact_email !== undefined) wo.contact_email = body.contact_email;
                    if (body.portal_folder_slug !== undefined) wo.portal_folder_slug = body.portal_folder_slug;
                    if (body.portal_folder_url !== undefined) wo.portal_folder_url = body.portal_folder_url;
                    if (body.portal_write_token !== undefined) wo.portal_write_token = body.portal_write_token;
                    if (body.portal_customer_username !== undefined) wo.portal_customer_username = body.portal_customer_username;
                    if (body.portal_customer_password !== undefined) wo.portal_customer_password = body.portal_customer_password;
                    if (body.portal_account_write_token !== undefined) wo.portal_account_write_token = body.portal_account_write_token;
                    if (body.portal_pin !== undefined) wo.portal_pin = body.portal_pin;
                    if (body.portal_last_sync !== undefined) wo.portal_last_sync = body.portal_last_sync;
                    this.save();
                }
                return { success: true, workOrder: wo };
            }

            // DELETE /api/work-orders/:id
            if (woMatch && method === 'DELETE') {
                const woId = woMatch[1];
                const removedInsps = db.inspections.filter(i => String(i.work_order_id) === String(woId));
                removedInsps.forEach(i => {
                    try { localStorage.removeItem(`enlab_insp_${i.id}`); } catch (e) {}
                });
                db.workOrders = db.workOrders.filter(w => String(w.id) !== String(woId));
                db.inspections = db.inspections.filter(i => String(i.work_order_id) !== String(woId));
                this.save();
                return { success: true };
            }

            // POST /api/work-orders/:id/files
            const woFileMatch = pathname.match(/^\/api\/work-orders\/(\d+)\/files$/);
            if (woFileMatch && method === 'POST') {
                const woId = woFileMatch[1];
                const wo = db.workOrders.find(w => String(w.id) === String(woId));
                let files = [];
                try {
                    const parsedFiles = JSON.parse(wo?.files_json || '[]');
                    if (Array.isArray(parsedFiles)) files = parsedFiles;
                } catch (e) {
                    files = [];
                }
                files.unshift({
                    id: Date.now(),
                    name: body.name || 'Saha_Dosyasi.pdf',
                    ext: (body.name || 'PDF').split('.').pop().toUpperCase(),
                    uploader: 'Ali Şamil Aytekin',
                    date: new Date().toLocaleDateString('tr-TR')
                });
                if (wo) wo.files_json = JSON.stringify(files);
                this.save();
                return { success: true, files };
            }

            // GET /api/inspections
            if (pathname === '/api/inspections' && method === 'GET') {
                return db.inspections;
            }

            // POST /api/inspections/new
            if (pathname === '/api/inspections/new' && method === 'POST') {
                const woId = body.work_order_id || 43129;
                const wo = db.workOrders.find(w => String(w.id) === String(woId)) || {};
                const reportNo = body.report_no || `TKM-26-02-${Math.floor(54100 + Math.random() * 5800)}`;
                let initialData = body.data_json || {};
                if (body.copy_from_id) {
                    const source = db.inspections.find(i => String(i.id) === String(body.copy_from_id));
                    let sourceData = null;
                    if (source && source.data_json) {
                        try { sourceData = JSON.parse(source.data_json); } catch (e) {}
                    }
                    let localData = null;
                    try {
                        const localRaw = localStorage.getItem(`enlab_insp_${body.copy_from_id}`);
                        if (localRaw) localData = JSON.parse(localRaw);
                    } catch (e) {}
                    const srcTs = Number((sourceData && sourceData._savedAt) || 0);
                    const locTs = Number((localData && localData._savedAt) || 0);
                    if (localData && (locTs > srcTs || (!sourceData && locTs === 0))) {
                        initialData = localData;
                    } else if (sourceData) {
                        initialData = sourceData;
                    }
                }
                const newId = Date.now();
                const todayStr = new Date().toLocaleDateString('tr-TR');
                let parsedInitialData = {};
                try {
                    parsedInitialData = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : (initialData || {});
                } catch (e) { parsedInitialData = {}; }

                if (!parsedInitialData.companyInfo) parsedInitialData.companyInfo = {};
                if (!parsedInitialData.companyInfo.firmName) parsedInitialData.companyInfo.firmName = body.company_name || wo.company_name || '';
                if (!parsedInitialData.companyInfo.address) parsedInitialData.companyInfo.address = body.address || wo.company_address || '';
                if (!parsedInitialData.companyInfo.isgKatipNo) parsedInitialData.companyInfo.isgKatipNo = wo.isg_katip_no || '';
                if (!parsedInitialData.companyInfo.sgkSicilNo) parsedInitialData.companyInfo.sgkSicilNo = wo.sgk_sicil_no || '';
                if (!parsedInitialData.companyInfo.contactEmail) parsedInitialData.companyInfo.contactEmail = wo.contact_email || '';
                if (!parsedInitialData.companyInfo.reportNo) parsedInitialData.companyInfo.reportNo = reportNo;
                if (!parsedInitialData.companyInfo.reportDate) parsedInitialData.companyInfo.reportDate = todayStr;

                if (!body.copy_from_id && window.MeasuringDevicesManager && typeof window.MeasuringDevicesManager.applyDefaultsToFormData === 'function') {
                    window.MeasuringDevicesManager.applyDefaultsToFormData(parsedInitialData, body.template_id || '2201', false);
                }

                const nowIso = new Date().toISOString();
                const isCloudWo = Boolean(wo && wo.cloud_wo_id);
                const newInsp = {
                    id: newId,
                    work_order_id: Number(woId),
                    work_order_code: wo.code || 'TKM-SAHA',
                    cloud_wo_id: isCloudWo ? String(wo.cloud_wo_id) : '',
                    cloud_report_key: isCloudWo ? `insp_${newId}` : '',
                    cloud_dirty: isCloudWo,
                    local_updated_at: nowIso,
                    report_no: reportNo,
                    template_id: String(body.template_id || '2201'),
                    template_code: body.template_code || 'TKM-FR.318',
                    company_name: body.company_name || wo.company_name || '',
                    company_branch: body.company_branch || wo.company_branch || '',
                    address: body.address || wo.company_address || '',
                    isg_katip_no: wo.isg_katip_no || '',
                    sgk_sicil_no: wo.sgk_sicil_no || '',
                    equipment_name: body.equipment_name || 'Elektrik İç Tesisatı Gözle Kontrol ve Fonksiyon Testleri',
                    accreditation: body.accreditation || 'AK',
                    serial_no: body.serial_no || '',
                    location: body.location || '',
                    inspector: body.inspector || 'Ali Şamil Aytekin',
                    approver: 'Onur Yılmaz',
                    status: body.status || 'Tamamlanacak',
                    result: body.result || 'UYGUN',
                    inspection_date: body.inspection_date || todayStr,
                    end_date: todayStr,
                    report_date: body.report_date || todayStr,
                    is_mine: 1,
                    data_json: JSON.stringify(parsedInitialData)
                };
                db.inspections.unshift(newInsp);
                if (wo) {
                    wo.inspection_count = db.inspections.filter(i => String(i.work_order_id) === String(woId)).length;
                }
                this.save();
                if (isCloudWo && window.CloudAppSync && typeof window.CloudAppSync.queueInspectionPush === 'function') {
                    window.CloudAppSync.queueInspectionPush(newInsp, parsedInitialData);
                }
                return { id: newId, report_no: reportNo, inspection: newInsp };
            }

            // GET / POST / DELETE /api/inspections/:id
            const inspMatch = pathname.match(/^\/api\/inspections\/(\d+)$/);
            if (inspMatch) {
                const inspId = inspMatch[1];
                const insp = db.inspections.find(i => String(i.id) === String(inspId));
                if (method === 'GET') {
                    return insp || { error: 'Muayene bulunamadı' };
                }
                if (method === 'POST') {
                    let saveRes = { ok: true };
                    if (insp) {
                        if (body.report_no !== undefined) insp.report_no = body.report_no;
                        if (body.template_id !== undefined) insp.template_id = String(body.template_id);
                        if (body.template_code !== undefined) insp.template_code = body.template_code;
                        if (body.equipment_name !== undefined) insp.equipment_name = body.equipment_name;
                        if (body.accreditation !== undefined) insp.accreditation = body.accreditation;
                        if (body.serial_no !== undefined) insp.serial_no = body.serial_no;
                        if (body.location !== undefined) insp.location = body.location;
                        if (body.address !== undefined) insp.address = body.address;
                        if (body.inspector !== undefined) insp.inspector = body.inspector;
                        if (body.approver !== undefined) insp.approver = body.approver;
                        if (body.status !== undefined) insp.status = body.status;
                        if (body.result !== undefined) insp.result = body.result;
                        if (body.inspection_date !== undefined) insp.inspection_date = body.inspection_date;
                        if (body.end_date !== undefined) insp.end_date = body.end_date;
                        if (body.report_date !== undefined) insp.report_date = body.report_date;
                        if (body.portal_report_slug !== undefined) insp.portal_report_slug = body.portal_report_slug;
                        if (body.portal_report_url !== undefined) insp.portal_report_url = body.portal_report_url;
                        if (body.portal_verify_code !== undefined) insp.portal_verify_code = body.portal_verify_code;
                        if (body.portal_uploaded_at !== undefined) insp.portal_uploaded_at = body.portal_uploaded_at;
                        if (body.portal_folder_slug !== undefined) insp.portal_folder_slug = body.portal_folder_slug;
                        if (body.portal_folder_url !== undefined) insp.portal_folder_url = body.portal_folder_url;
                        if (body.form_data !== undefined) {
                            if (typeof body.form_data === 'string') {
                                try {
                                    const parsedFd = JSON.parse(body.form_data);
                                    if (parsedFd && typeof parsedFd === 'object' && !parsedFd._savedAt) {
                                        parsedFd._savedAt = Date.now();
                                        insp.data_json = JSON.stringify(parsedFd);
                                    } else {
                                        insp.data_json = body.form_data;
                                    }
                                } catch (e) {
                                    insp.data_json = body.form_data;
                                }
                            } else if (body.form_data && typeof body.form_data === 'object') {
                                if (!body.form_data._savedAt) body.form_data._savedAt = Date.now();
                                insp.data_json = JSON.stringify(body.form_data);
                            } else {
                                insp.data_json = JSON.stringify(body.form_data);
                            }
                        }
                        const parentWo = db.workOrders.find(w => String(w.id) === String(insp.work_order_id));
                        if (parentWo && parentWo.cloud_wo_id && !insp.cloud_wo_id) {
                            insp.cloud_wo_id = String(parentWo.cloud_wo_id);
                        }
                        if (insp.cloud_wo_id && !insp.cloud_report_key) {
                            insp.cloud_report_key = `insp_${insp.id}`;
                        }
                        if (!body._fromCloudSync) {
                            insp.local_updated_at = new Date().toISOString();
                            if (insp.cloud_wo_id) insp.cloud_dirty = true;
                        }
                        saveRes = this.save();
                        if (!body._fromCloudSync && insp.cloud_wo_id && body.form_data === undefined &&
                            window.CloudAppSync && typeof window.CloudAppSync.queueInspectionPush === 'function') {
                            window.CloudAppSync.queueInspectionPush(insp, null);
                        }
                    }
                    return { success: saveRes.ok, save_ok: saveRes.ok, saved_at: new Date().toLocaleTimeString('tr-TR') };
                }
                if (method === 'DELETE') {
                    if (insp && insp.cloud_wo_id && insp.cloud_report_key) {
                        if (!Array.isArray(db.pendingCloudDeletes)) db.pendingCloudDeletes = [];
                        db.pendingCloudDeletes.push({
                            work_order_id: String(insp.cloud_wo_id),
                            client_report_key: String(insp.cloud_report_key)
                        });
                    }
                    try { localStorage.removeItem(`enlab_insp_${inspId}`); } catch (e) {}
                    db.inspections = db.inspections.filter(i => String(i.id) !== String(inspId));
                    if (insp) {
                        const parentWo = db.workOrders.find(w => String(w.id) === String(insp.work_order_id));
                        if (parentWo) {
                            parentWo.inspection_count = db.inspections.filter(i => String(i.work_order_id) === String(insp.work_order_id)).length;
                        }
                    }
                    this.save();
                    if (insp && insp.cloud_wo_id && window.CloudAppSync && typeof window.CloudAppSync.flushPendingCloudChanges === 'function') {
                        window.CloudAppSync.flushPendingCloudChanges().catch(() => {});
                    }
                    return { success: true };
                }
            }

            // GET / POST / DELETE /api/quick-notes
            if (pathname === '/api/quick-notes' && method === 'GET') {
                return db.quickNotes || [];
            }
            if (pathname === '/api/quick-notes' && method === 'POST') {
                if (!db.quickNotes) db.quickNotes = [];
                if (body.id) {
                    const existing = db.quickNotes.find(n => String(n.id) === String(body.id));
                    if (existing) {
                        existing.title = body.title ?? existing.title;
                        existing.job_name = body.job_name ?? existing.job_name;
                        existing.content = body.content ?? existing.content;
                        existing.updated_at = new Date().toLocaleDateString('tr-TR') + ' ' + new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
                        this.save();
                        return existing;
                    }
                }
                const newNote = {
                    id: Date.now(),
                    title: body.title || 'Saha Notu',
                    job_name: body.job_name || 'Genel Saha Notu',
                    work_order_id: body.work_order_id || null,
                    content: body.content || '',
                    updated_at: new Date().toLocaleDateString('tr-TR') + ' ' + new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
                };
                db.quickNotes.unshift(newNote);
                this.save();
                return newNote;
            }
            const qNoteDel = pathname.match(/^\/api\/quick-notes\/(\d+)$/);
            if (qNoteDel && method === 'DELETE') {
                db.quickNotes = (db.quickNotes || []).filter(n => String(n.id) !== String(qNoteDel[1]));
                this.save();
                return { success: true };
            }

            // GET /api/documents
            if (pathname === '/api/documents' && method === 'GET') {
                return db.documents || [];
            }

            // GET & POST /api/quality-records
            if (pathname === '/api/quality-records' && method === 'GET') {
                return db.qualityRecords || [];
            }
            if (pathname === '/api/quality-records' && method === 'POST') {
                db.qualityRecords.unshift({
                    id: Date.now(),
                    record_type: body.record_type || 'Uygunsuzluk / DÖF Kaydı',
                    subject: body.subject || '',
                    department: body.department || 'Elektriksel Kontroller',
                    owner: body.owner || 'Ali Şamil Aytekin',
                    description: body.description || '',
                    action_plan: body.action_plan || '',
                    status: 'Açık',
                    created_at: new Date().toLocaleDateString('tr-TR')
                });
                this.save();
                return { success: true };
            }

            // GET /api/instruments
            if (pathname === '/api/instruments' && method === 'GET') {
                return {
                    instruments: db.instruments || [],
                    calibrations: db.calibrations || [],
                    instrumentUsers: []
                };
            }

            // GET & POST /api/calendar
            if (pathname === '/api/calendar' && method === 'GET') {
                return db.calendarEvents || [];
            }
            if (pathname === '/api/calendar' && method === 'POST') {
                db.calendarEvents.unshift({
                    id: Date.now(),
                    title: body.title || 'Yeni Saha Etkinliği',
                    event_type: body.event_type || 'Saha Muayenesi',
                    start_date: body.start_date || new Date().toISOString().slice(0, 10),
                    end_date: body.end_date || new Date().toISOString().slice(0, 10),
                    location: body.location || '',
                    inspector: body.inspector || 'Ali Şamil Aytekin',
                    notes: body.notes || ''
                });
                this.save();
                return { success: true };
            }

            return { success: true };
        }
    };

    window.OfflineDB = OfflineDB;
    OfflineDB.init();

    // Intercept window.fetch so all internal /api/ calls work 100% offline with zero network dependency!
    const originalFetch = window.fetch ? window.fetch.bind(window) : null;
    window.__ENLAB_REAL_FETCH__ = originalFetch;
    window.fetch = async function (input, init = {}) {
        const urlStr = typeof input === 'string' ? input : (input && input.url) || '';
        let pathname = urlStr;
        let isCrossOrigin = false;
        try {
            if (/^https?:\/\//i.test(urlStr)) {
                const parsed = new URL(urlStr);
                pathname = parsed.pathname;
                isCrossOrigin = parsed.origin !== window.location.origin;
            }
        } catch (e) {}

        const bypassOfflineDb = Boolean(init && init.bypassOfflineDb);

        if (!bypassOfflineDb && !isCrossOrigin && pathname.startsWith('/api/')) {
            const method = (init.method || 'GET').toUpperCase();
            let bodyObj = {};
            if (init.body) {
                try {
                    bodyObj = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
                } catch (e) {}
            }

            // Always execute against OfflineDB first so offline persistence is immediate and guaranteed
            const localResult = OfflineDB.handleApiRequest(pathname, method, bodyObj);

            // If running on http/https (e.g., PC server.js), also sync to server in background if online
            const isHttpServer = window.location.protocol === 'http:' || window.location.protocol === 'https:';
            if (isHttpServer && originalFetch && navigator.onLine !== false) {
                try {
                    originalFetch(input, init).catch(() => {});
                } catch (e) {}
            }

            return new Response(JSON.stringify(localResult), {
                status: 200,
                headers: { 'Content-Type': 'application/json; charset=utf-8' }
            });
        }

        if (originalFetch) {
            if (bypassOfflineDb && init && typeof init === 'object') {
                const cleanInit = Object.assign({}, init);
                delete cleanInit.bypassOfflineDb;
                return originalFetch(input, cleanInit);
            }
            return originalFetch(input, init);
        }
        throw new Error('Offline mode');
    };
})();
