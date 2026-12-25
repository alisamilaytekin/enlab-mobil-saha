// ============================================================================
// HIZLI RAPOR - 11A-BACKUP-AND-FIELD-TOOLS.JS
// Açıklama: Acil Yedekleme, Çökme Kalkanı, Fotoğraf Çizim/Annotator ve Saha Araçları
// ============================================================================

function exportEmergencyBackup() {

    try {

        if (AppState.currentInspection && AppState.currentFormData) {

            try {

                localStorage.setItem(`enlab_insp_${AppState.currentInspection.id}`, JSON.stringify(AppState.currentFormData));

            } catch (e) {}

        }



        const backupData = OfflineDB.exportFullBackupObject();

        const jsonStr = JSON.stringify(backupData, null, 2);

        const blob = new Blob([jsonStr], { type: 'application/json' });

        

        const now = new Date();

        const pad = (n) => String(n).padStart(2, '0');

        const timeStamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;

        const fileName = `Hizli_Rapor_Yedek_${timeStamp}.json`;



        if (window.AndroidBridge && typeof window.AndroidBridge.exportBackupFile === 'function') {

            const savedOk = window.AndroidBridge.exportBackupFile(jsonStr, fileName);

            if (savedOk !== false) {

                showToast('Yedek İndirilenler/HizliRapor_Yedekler klasörüne kaydedildi: ' + fileName);

                return;

            }

            if (typeof window.AndroidBridge.shareJsonBackup === 'function') {

                window.AndroidBridge.shareJsonBackup(fileName, jsonStr);

                return;

            }

        }



        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');

        a.href = url;

        a.download = fileName;

        document.body.appendChild(a);

        a.click();

        document.body.removeChild(a);

        setTimeout(() => URL.revokeObjectURL(url), 1500);



        showToast('Acil durum yedeği başarıyla indirildi!');

    } catch (err) {

        console.error('Yedek alma hatası:', err);

        showToast('Yedek alınırken hata oluştu: ' + (err.message || ''), 'error');

    }

}



function openBackupManagerModal() {

    OfflineDB.init();

    const db = OfflineDB.state || {};

    const workOrderCount = (db.workOrders || []).length;

    const inspectionCount = (db.inspections || []).length;

    

    let customDefectCount = 0;

    try {

        const raw = localStorage.getItem('enlab_item_custom_defects_v2');

        if (raw) {

            const parsed = JSON.parse(raw);

            Object.values(parsed).forEach(arr => {

                if (Array.isArray(arr)) customDefectCount += arr.length;

            });

        }

    } catch (e) {}



    const titleEl = document.getElementById('modalTitle');

    const bodyEl = document.getElementById('modalBody');

    const footerEl = document.getElementById('modalFooter');



    if (titleEl) {

        titleEl.innerHTML = `<i class="fa-solid fa-shield-halved text-amber-400 mr-2"></i>Veri Yedekleme ve Kurtarma Merkezi`;

    }



    if (bodyEl) {

        bodyEl.innerHTML = `

            <div class="space-y-4">

                <!-- İstatistikler -->

                <div class="grid grid-cols-3 gap-2 text-center">

                    <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-xl">

                        <div class="text-base font-black text-slate-800">${workOrderCount}</div>

                        <div class="text-xs font-bold text-slate-700">Şirket / Klasör</div>

                    </div>

                    <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-xl">

                        <div class="text-base font-black text-sky-700">${inspectionCount}</div>

                        <div class="text-xs font-bold text-slate-700">Rapor</div>

                    </div>

                    <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-xl">

                        <div class="text-base font-black text-emerald-700">${customDefectCount}</div>

                        <div class="text-xs font-bold text-slate-700">Özel Cümle</div>

                    </div>

                </div>



                <!-- Aksiyonlar -->

                <div class="space-y-2.5 pt-1">

                    <button onclick="exportEmergencyBackup()" class="w-full p-3 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs rounded-xl flex items-center justify-between shadow-sm transition">

                        <div class="flex items-center gap-2.5">

                            <i class="fa-solid fa-file-arrow-down text-base"></i>

                            <div class="text-left">Tek Tıkla Tam Yedek İndir (JSON)</div>

                        </div>

                        <i class="fa-solid fa-chevron-right text-xs opacity-70"></i>

                    </button>



                    <label class="w-full p-3 bg-slate-800 hover:bg-slate-900 active:scale-95 text-white font-bold text-xs rounded-xl flex items-center justify-between shadow-sm transition cursor-pointer">

                        <div class="flex items-center gap-2.5">

                            <i class="fa-solid fa-file-arrow-up text-base text-sky-400"></i>

                            <div class="text-left">Yedekten Geri Yükle (JSON İçe Aktar)</div>

                        </div>

                        <i class="fa-solid fa-chevron-right text-xs opacity-70"></i>

                        <input type="file" accept=".json,application/json" class="hidden" onchange="importBackupFromFile(this)">

                    </label>

                </div>

            </div>

        `;

    }



    const modalTitle = '<i class="fa-solid fa-shield-halved text-amber-400 mr-2"></i>Veri Yedekleme ve Kurtarma Merkezi';

    const modalFooter = `

        <button onclick="closeModal()" class="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-lg active:scale-95 transition">

            Kapat

        </button>

    `;



    openModal(modalTitle, bodyEl ? bodyEl.innerHTML : '', modalFooter);

}



function importBackupFromFile(fileInput) {

    const file = fileInput.files && fileInput.files[0];

    if (!file) return;



    const reader = new FileReader();

    reader.onload = (e) => {

        try {

            const parsed = JSON.parse(e.target.result);

            const success = OfflineDB.importFullBackupObject(parsed);

            if (success) {

                showToast('Yedek başarıyla geri yüklendi! Yenileniyor...');

                setTimeout(() => {

                    location.reload();

                }, 800);

            } else {

                showToast('Geçersiz yedek dosyası formatı!', 'error');

            }

        } catch (err) {

            console.error('Yedek okuma hatası:', err);

            showToast('Yedek dosyası okunamadı: ' + err.message, 'error');

        } finally {

            fileInput.value = '';

        }

    };

    reader.readAsText(file);

}



function showGlobalCrashShield(message, error, forceVisible = false) {

    try {
        if (window.EnlabDiagnostics && typeof window.EnlabDiagnostics.record === 'function') {
            window.EnlabDiagnostics.record('shield', message || 'Unknown error', {
                stack: error && error.stack ? error.stack : ''
            });
        }
    } catch (e) {}

    if (!forceVisible) return;

    const shieldEl = document.getElementById('globalCrashShield');

    const msgEl = document.getElementById('crashShieldErrorMessage');

    if (shieldEl) {

        shieldEl.classList.remove('hidden');

        if (msgEl) {

            const errStr = (message || 'Bilinmeyen Hata') + (error && error.stack ? '\n' + error.stack : '');

            msgEl.textContent = errStr;

        }

    }

}



function dismissCrashShield() {

    const shieldEl = document.getElementById('globalCrashShield');

    if (shieldEl) {

        shieldEl.classList.add('hidden');

    }

}

window.showGlobalCrashShield = showGlobalCrashShield;

window.dismissCrashShield = dismissCrashShield;

window.exportEmergencyBackup = exportEmergencyBackup;

window.openBackupManagerModal = openBackupManagerModal;

window.importBackupFromFile = importBackupFromFile;





// ============================================================================

// 12. SAHA UX FAZ-1: SESLE DİKTE, FOTOĞRAF KUSUR İŞARETLEME VE BAŞPARMAK BARI

// ============================================================================



// (Voice dictation removed as requested)



// --- 12.2 FOTOĞRAF KUSUR İŞARETLEYİCİ (PHOTO ANNOTATOR) ---

let currentAnnotatingPhotoIdx = -1;

let annotatorTool = 'arrow'; // 'arrow', 'circle', 'rect'

let annotatorHistory = [];

let annotatorBaseImg = null;

let isDrawingAnnotation = false;

let drawStartX = 0;

let drawStartY = 0;



function openPhotoAnnotatorModal(idx) {

    const fd = AppState.currentFormData;

    if (!fd.photos || !fd.photos[idx]) return;

    

    currentAnnotatingPhotoIdx = idx;

    annotatorHistory = [];

    annotatorTool = 'arrow';

    

    const modal = document.getElementById('photoAnnotatorModal');

    if (!modal) return;

    modal.classList.remove('hidden');

    

    updateAnnotatorToolButtons();

    

    const photo = fd.photos[idx];

    const canvas = document.getElementById('annotatorCanvas');

    const ctx = canvas.getContext('2d');

    

    annotatorBaseImg = new Image();

    annotatorBaseImg.onload = () => {

        // Fit canvas to natural dimensions of image

        canvas.width = annotatorBaseImg.naturalWidth || 1280;

        canvas.height = annotatorBaseImg.naturalHeight || 960;

        ctx.drawImage(annotatorBaseImg, 0, 0, canvas.width, canvas.height);

        

        // Save initial state to history

        saveAnnotatorHistorySnapshot();

        initAnnotatorCanvasListeners();

    };

    annotatorBaseImg.src = photo.dataUrl;

}



function closePhotoAnnotatorModal() {

    const modal = document.getElementById('photoAnnotatorModal');

    if (modal) modal.classList.add('hidden');

    currentAnnotatingPhotoIdx = -1;

    annotatorBaseImg = null;

}



function setAnnotatorTool(tool) {

    annotatorTool = tool;

    updateAnnotatorToolButtons();

}



function updateAnnotatorToolButtons() {

    const tools = ['arrow', 'circle', 'rect'];

    tools.forEach(t => {

        const btn = document.getElementById('toolBtn' + t.charAt(0).toUpperCase() + t.slice(1));

        if (btn) {

            if (t === annotatorTool) {

                btn.className = 'px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold flex items-center gap-1 text-[11px] border border-rose-400';

            } else {

                btn.className = 'px-2.5 py-1 rounded-lg bg-slate-700 text-slate-300 font-bold flex items-center gap-1 text-[11px] border border-slate-600';

            }

        }

    });

}



function saveAnnotatorHistorySnapshot() {

    const canvas = document.getElementById('annotatorCanvas');

    if (canvas && annotatorHistory.length < 15) {

        annotatorHistory.push(canvas.toDataURL('image/jpeg', 0.88));

    }

}



function undoPhotoAnnotation() {

    if (annotatorHistory.length <= 1) {

        showToast('Geri alınacak çizim bulunmuyor', 'warning');

        return;

    }

    annotatorHistory.pop(); // Remove current

    const prev = annotatorHistory[annotatorHistory.length - 1];

    const canvas = document.getElementById('annotatorCanvas');

    const ctx = canvas.getContext('2d');

    const img = new Image();

    img.onload = () => {

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        ctx.drawImage(img, 0, 0);

    };

    img.src = prev;

}



function clearPhotoAnnotation() {

    if (!annotatorBaseImg) return;

    const canvas = document.getElementById('annotatorCanvas');

    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.drawImage(annotatorBaseImg, 0, 0, canvas.width, canvas.height);

    annotatorHistory = [canvas.toDataURL('image/jpeg', 0.88)];

    showToast('Tüm çizimler temizlendi');

}



function savePhotoAnnotation() {

    if (currentAnnotatingPhotoIdx < 0) return;

    const canvas = document.getElementById('annotatorCanvas');

    const fd = AppState.currentFormData;

    if (!fd.photos || !fd.photos[currentAnnotatingPhotoIdx]) return;

    

    // Save high quality compressed JPEG

    const finalDataUrl = canvas.toDataURL('image/jpeg', 0.82);

    fd.photos[currentAnnotatingPhotoIdx].dataUrl = finalDataUrl;

    fd.photos[currentAnnotatingPhotoIdx].annotated = true;

    

    triggerAutoSave();

    paintInspectionEditorUI();

    closePhotoAnnotatorModal();

    showToast('Kusur işareti fotoğrafa uygulandı ve rapora kaydedildi!');

}



function getCanvasCoordinates(canvas, clientX, clientY) {

    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;

    const scaleY = canvas.height / rect.height;

    return {

        x: (clientX - rect.left) * scaleX,

        y: (clientY - rect.top) * scaleY

    };

}



let annotatorListenersInitialized = false;

function initAnnotatorCanvasListeners() {

    if (annotatorListenersInitialized) return;

    annotatorListenersInitialized = true;

    

    const canvas = document.getElementById('annotatorCanvas');

    if (!canvas) return;

    

    let lastSnapshotImg = new Image();



    function startDraw(clientX, clientY) {

        isDrawingAnnotation = true;

        const coords = getCanvasCoordinates(canvas, clientX, clientY);

        drawStartX = coords.x;

        drawStartY = coords.y;

        lastSnapshotImg.src = canvas.toDataURL('image/jpeg', 0.88);

    }



    function moveDraw(clientX, clientY) {

        if (!isDrawingAnnotation) return;

        const coords = getCanvasCoordinates(canvas, clientX, clientY);

        const ctx = canvas.getContext('2d');

        

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        ctx.drawImage(lastSnapshotImg, 0, 0);

        

        drawShape(ctx, annotatorTool, drawStartX, drawStartY, coords.x, coords.y);

    }



    function endDraw(clientX, clientY) {

        if (!isDrawingAnnotation) return;

        isDrawingAnnotation = false;

        saveAnnotatorHistorySnapshot();

    }



    // Touch events for mobile

    canvas.addEventListener('touchstart', (e) => {

        e.preventDefault();

        if (e.touches.length > 0) startDraw(e.touches[0].clientX, e.touches[0].clientY);

    }, { passive: false });



    canvas.addEventListener('touchmove', (e) => {

        e.preventDefault();

        if (e.touches.length > 0) moveDraw(e.touches[0].clientX, e.touches[0].clientY);

    }, { passive: false });



    canvas.addEventListener('touchend', (e) => {

        e.preventDefault();

        endDraw();

    }, { passive: false });



    // Mouse events for desktop testing

    canvas.addEventListener('mousedown', (e) => startDraw(e.clientX, e.clientY));

    window.addEventListener('mousemove', (e) => { if (isDrawingAnnotation) moveDraw(e.clientX, e.clientY); });

    window.addEventListener('mouseup', (e) => { if (isDrawingAnnotation) endDraw(e.clientX, e.clientY); });

}



function drawShape(ctx, tool, x1, y1, x2, y2) {

    ctx.strokeStyle = '#ef4444'; // High contrast red

    ctx.fillStyle = '#ef4444';

    ctx.lineWidth = Math.max(6, Math.round(ctx.canvas.width / 160));

    ctx.lineCap = 'round';

    ctx.lineJoin = 'round';



    if (tool === 'arrow') {

        // Draw main line

        ctx.beginPath();

        ctx.moveTo(x1, y1);

        ctx.lineTo(x2, y2);

        ctx.stroke();



        // Draw arrowhead at (x2, y2)

        const angle = Math.atan2(y2 - y1, x2 - x1);

        const headLen = Math.max(24, Math.round(ctx.canvas.width / 40));

        ctx.beginPath();

        ctx.moveTo(x2, y2);

        ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));

        ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));

        ctx.closePath();

        ctx.fill();

    } else if (tool === 'circle') {

        const rx = Math.abs(x2 - x1) / 2;

        const ry = Math.abs(y2 - y1) / 2;

        const cx = Math.min(x1, x2) + rx;

        const cy = Math.min(y1, y2) + ry;

        ctx.beginPath();

        ctx.ellipse(cx, cy, Math.max(rx, 10), Math.max(ry, 10), 0, 0, 2 * Math.PI);

        ctx.stroke();

    } else if (tool === 'rect') {

        const w = x2 - x1;

        const h = y2 - y1;

        ctx.beginPath();

        ctx.strokeRect(x1, y1, w, h);

    }

}



window.openPhotoAnnotatorModal = openPhotoAnnotatorModal;

window.closePhotoAnnotatorModal = closePhotoAnnotatorModal;

window.setAnnotatorTool = setAnnotatorTool;

window.undoPhotoAnnotation = undoPhotoAnnotation;

window.clearPhotoAnnotation = clearPhotoAnnotation;

window.savePhotoAnnotation = savePhotoAnnotation;



// --- 12.3 MOBİL BAŞPARMAK HIZLI EYLEM BARI (BOTTOM ACTION DOCK) ---

function triggerQuickCameraCapture() {

    const input = document.getElementById('quickCameraInput');

    if (input) {

        input.click();

    } else {

        showToast('Kamera açılıyor...');

    }

}



function setInspectionActiveTab(tabId) {
    const insp = AppState.currentInspection;
    if (!insp) return;
    const tplId = String(insp.template_id || '');
    if (tplId === '2201') {
        AppState.showAllAreas = (tabId === -1);
        AppState.activeAreaIndex = (tabId === -1 ? 0 : tabId);
    } else if (tplId === '2202') {
        AppState.activeGroundingTab = tabId;
    } else if (tplId === '2205') {
        AppState.activeGenTab = tabId;
    } else {
        AppState.activeSpecTab = tabId;
    }
    if (typeof paintInspectionEditorUI === 'function') {
        paintInspectionEditorUI();
    }
    document.getElementById('pageContent')?.scrollTo({ top: 0, behavior: 'smooth' });
}
window.setInspectionActiveTab = setInspectionActiveTab;

function openTabNavSheet() {

    const insp = AppState.currentInspection;

    if (!insp) return;



    let tabs = [];
    const tplId = String(insp.template_id || '');

    if (tplId === '2201') {
        tabs = [
            { label: '1. Genel & Cihaz', id: 0 },
            { label: '2. Gözle Kontrol', id: 2 },
            { label: '3. Ölçüm & Test', id: 3 },
            { label: '4. Linye / Pano Tablosu (6.1)', id: 31 },
            { label: `5. Fotoğraf (${(AppState.currentFormData.photos || []).length})`, id: 4 },
            { label: '6. Kusur & Sonuç', id: 5 },
            { label: 'Tüm Bölümler (1-11)', id: -1 }
        ];

    } else if (tplId === '2202') {

        tabs = [

            { label: '1. Firma & Rapor Bilgileri', id: 0 },

            { label: '2. Tesisat & Dağıtım Bilgileri', id: 1 },

            { label: '3. Ölçüm Noktaları Tablosu', id: 2 },

            { label: '4. Selektivite & Artık Akım', id: 3 },

            { label: `5. Fotoğraflar (${(AppState.currentFormData.photos || []).length})`, id: 4 },

            { label: '6. Sonuç & Onay', id: 5 },

            { label: 'Tüm Sayfayı Göster', id: -1 }

        ];

    } else if (tplId === '2205') {

        tabs = [

            { label: '1. Firma & Genel Bilgiler', id: 0 },

            { label: '2. Jeneratör Etiket & Karakteristik', id: 1 },

            { label: '3. Kontrol Kriterleri (Gözle)', id: 2 },

            { label: '4. Elektriksel Ölçümler', id: 3 },

            { label: `5. Fotoğraflar (${(AppState.currentFormData.photos || []).length})`, id: 4 },

            { label: '6. Sonuç & Onay', id: 5 },

            { label: 'Tüm Sayfayı Göster', id: -1 }

        ];

    } else {

        tabs = [

            { label: '1. Firma Bilgileri', id: 0 },

            { label: '2. Genel & Ölçüm Cihazı', id: 1 },

            { label: '3. Kontrol Kriterleri', id: 2 },

            { label: '4. Ölçüm Verileri', id: 3 },

            { label: '5. Fotoğraflar', id: 4 },

            { label: '6. Sonuç & Onay', id: 5 },

            { label: 'Tümü', id: -1 }

        ];

    }

    const currentTab = tplId === '2201'
        ? (AppState.showAllAreas ? -1 : (AppState.activeAreaIndex ?? 0))
        : tplId === '2202'
            ? (AppState.activeGroundingTab ?? 0)
            : tplId === '2205'
                ? (AppState.activeGenTab ?? 0)
                : (AppState.activeSpecTab ?? 0);



    const titleEl = document.getElementById('modalTitle');

    const bodyEl = document.getElementById('modalBody');

    const footerEl = document.getElementById('modalFooter');



    if (titleEl) {

        titleEl.innerHTML = `<i class="fa-solid fa-layer-group text-amber-400 mr-2"></i>Rapor Bölümleri (Hızlı Geçiş)`;

    }



    if (bodyEl) {

        bodyEl.innerHTML = `

            <div class="space-y-2">

                ${tabs.map(t => `

                    <button onclick="setInspectionActiveTab(${t.id}); closeModal();"

                        class="w-full p-3 rounded-xl border text-left font-bold text-xs flex items-center justify-between transition active:scale-98 ${

                            currentTab === t.id 

                                ? 'bg-sky-500 text-white border-sky-600 shadow-sm' 

                                : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'

                        }">

                        <span>${t.label}</span>

                        <i class="fa-solid fa-chevron-right text-xs opacity-70"></i>

                    </button>

                `).join('')}

            </div>

        `;

    }



    if (footerEl) {

        footerEl.innerHTML = `

            <button onclick="closeModal()" class="w-full py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl active:scale-95 transition">

                Kapat

            </button>

        `;

    }



    openModal();

}



window.triggerQuickCameraCapture = triggerQuickCameraCapture;

window.openTabNavSheet = openTabNavSheet;



window.previewA4ReportModal = printOfficialReport;





// ============================================================================

// 13. SAHA SÜPER PAKET FONKSİYONLARI (OTOMASYON, KLONLAMA, SENKRONİZASYON)

// ============================================================================



// --- 13.1 TOPRAKLAMA OTOMATİK DOKUNMA GERİLİMİ HESAPLAYICI (TN: 230/Ia, TT: 50/Ia) ---

function updateGroundingNetworkType(newType) {

    if (!AppState.currentFormData?.grounding) return;

    if (!AppState.currentFormData.grounding.details) AppState.currentFormData.grounding.details = {};

    AppState.currentFormData.grounding.details.networkType = newType;



    const isTN = (newType || '').trim().toUpperCase().startsWith('TN');

    const voltageLimit = isTN ? 230 : 50;



    // Tüm mevcut linye satırlarının Zs sınırlarını yeni şebeke tipine göre otomatik güncelle

    const pts = AppState.currentFormData.grounding.points || [];

    let updatedCount = 0;

    pts.forEach((p, idx) => {

        const inNum = parseFloat(String(p.inAmp || '').replace(',', '.'));

        const curve = (p.curve || 'C').toUpperCase();

        let mult = curve === 'B' ? 5 : curve === 'C' ? 10 : curve === 'D' ? 20 : curve === 'K' ? 14 : curve === 'Z' ? 3 : 10;



        if (!isNaN(inNum) && inNum > 0) {

            const ia = inNum * mult;

            p.iaAmp = String(ia);

            const zsLimit = parseFloat((voltageLimit / ia).toFixed(2));

            p.zsRa = String(zsLimit);

            updatedCount++;



            // Uygunluk durumunu da sınır değişimine göre yeniden değerlendir

            const zxCheck = parseFloat(String(p.zxRx || '').replace(',', '.'));

            if (!isNaN(zxCheck) && zxCheck > 0) {

                if (zxCheck <= zsLimit) {

                    p.result = 'Not-1';

                } else {

                    const hasRcd = (p.rcdSpec && p.rcdSpec.trim() && p.rcdSpec.trim() !== '-') || (p.rcdId && parseFloat(p.rcdId) > 0);

                    p.result = hasRcd ? 'Not-4' : 'Not-2';

                }

            }

        }

    });



    triggerAutoSave();

    showToast(`Şebeke Tipi: ${newType || 'Belirtilmedi'} → Zs Formülü: ${voltageLimit}/Ia (${isTN ? 'TN-S / 230V' : 'TT / 50V'})`);

    paintInspectionEditorUI();

}



function updateGroundingPointField(pIdx, field, val) {

    const gd = AppState.currentFormData.grounding;

    if (!gd || !gd.points || !gd.points[pIdx]) return;

    const p = gd.points[pIdx];

    p[field] = val;



    // Şebeke tipine göre gerilim sınırını belirle: TN-S/TN-C ise 230V, TT ise 50V

    const netType = (gd.details && gd.details.networkType) ? gd.details.networkType.trim().toUpperCase() : '';

    const isTN = netType.startsWith('TN');

    const voltageLimit = isTN ? 230 : 50;



    // 1. In (A) veya Açma Eğrisi (Curve) girildiğinde Ia (açma akımı) ve Zs Sınır (TN: 230/Ia, TT: 50/Ia) hesapla

    const inNum = parseFloat(String(p.inAmp || '').replace(',', '.'));

    const curve = (p.curve || 'C').toUpperCase();

    let mult = 10;

    if (curve === 'B') mult = 5;

    else if (curve === 'C') mult = 10;

    else if (curve === 'D') mult = 20;

    else if (curve === 'K') mult = 14;

    else if (curve === 'Z') mult = 3;



    if (!isNaN(inNum) && inNum > 0) {

        const ia = inNum * mult;

        p.iaAmp = String(ia);

        const zsLimit = parseFloat((voltageLimit / ia).toFixed(2));

        p.zsRa = String(zsLimit);



        const elIa = document.getElementById(`pt_ia_${pIdx}`);

        if (elIa && field !== 'iaAmp') elIa.value = p.iaAmp;



        const elZs = document.getElementById(`pt_zs_${pIdx}`);

        if (elZs && field !== 'zsRa') elZs.value = p.zsRa;

    }



    // 2. EMPEDANS (Zx/Rx) GİRİLDİĞİNDE OTOMATİK Ik1 HESAPLA: Ik1 = 230 / Empedans

    if (field === 'zxRx') {

        const zx = parseFloat(String(val || '').replace(',', '.'));

        if (!isNaN(zx) && zx > 0) {

            const ik1Val = 230 / zx;

            let formattedIk1 = '';

            if (ik1Val >= 100) {

                formattedIk1 = String(Math.round(ik1Val));

            } else if (ik1Val >= 10) {

                formattedIk1 = String(parseFloat(ik1Val.toFixed(1)));

            } else {

                formattedIk1 = String(parseFloat(ik1Val.toFixed(2)));

            }

            p.ik1Amp = formattedIk1;

            const elIk1 = document.getElementById(`pt_ik1_${pIdx}`);

            if (elIk1) elIk1.value = formattedIk1;

        } else if (val === '') {

            p.ik1Amp = '';

            const elIk1 = document.getElementById(`pt_ik1_${pIdx}`);

            if (elIk1) elIk1.value = '';

        }

    } else if (field !== 'ik1Amp' && p.zxRx && !p.ik1Amp) {

        // Eğer daha önce zx girilmiş ama ik1 boş kalmışsa tamamla

        const zx = parseFloat(String(p.zxRx).replace(',', '.'));

        if (!isNaN(zx) && zx > 0) {

            const ik1Val = 230 / zx;

            p.ik1Amp = ik1Val >= 100 ? String(Math.round(ik1Val)) : String(parseFloat(ik1Val.toFixed(1)));

            const elIk1 = document.getElementById(`pt_ik1_${pIdx}`);

            if (elIk1) elIk1.value = p.ik1Amp;

        }

    }



    // 3. Empedans (Zx) ve Zs Sınır varsa Uygunluk Notunu Otomatik Belirle

    const zxCheck = parseFloat(String(p.zxRx || '').replace(',', '.'));

    const zsCheck = parseFloat(String(p.zsRa || '').replace(',', '.'));

    if (!isNaN(zxCheck) && zxCheck > 0 && !isNaN(zsCheck) && zsCheck > 0) {

        if (zxCheck <= zsCheck) {

            p.result = 'Not-1'; // Uygun

        } else {

            // Sınır aşıldı: RCD aktifse Not-4, yoksa Not-2

            const hasRcd = (p.rcdSpec && p.rcdSpec.trim() && p.rcdSpec.trim() !== '-') || (p.rcdId && parseFloat(p.rcdId) > 0);

            p.result = hasRcd ? 'Not-4' : 'Not-2';

        }

        const elRes = document.getElementById(`pt_res_${pIdx}`);

        if (elRes && field !== 'result') elRes.value = p.result;

    }



    // Güncellenen alanı inputun kendisine de yaz (özellikle preset butonları için)

    if (field === 'rcdSpec') {

        const elRcd = document.getElementById(`pt_rcdSpec_${pIdx}`);

        if (elRcd) elRcd.value = val;

    }



    triggerAutoSave();

}



function setGroundingPointPresetIn(pIdx, inVal) {

    updateGroundingPointField(pIdx, 'inAmp', inVal);

    paintInspectionEditorUI();

}



// --- 13.2 SERİ SATIR ÇOĞALTICI (BATCH ROW GENERATOR) ---

function openBatchRowGeneratorModal() {

    openModal(

        '<i class="fa-solid fa-layer-group mr-2 text-sky-500"></i>Toplu Ölçüm Satırı Üretici',

        `

        <div class="space-y-3.5 text-xs">

            <div class="grid grid-cols-2 gap-2.5">

                <div>

                    <label class="block font-bold text-slate-700 mb-1">Satır Sayısı</label>

                    <select id="batchRowCountInput" class="w-full border border-slate-300 rounded-lg p-2 font-bold text-xs bg-white">

                        <option value="5">5 Adet Satır</option>

                        <option value="10" selected>10 Adet Satır</option>

                        <option value="15">15 Adet Satır</option>

                        <option value="20">20 Adet Satır</option>

                    </select>

                </div>

                <div>

                    <label class="block font-bold text-slate-700 mb-1">Pano / Linye Ön Adı</label>

                    <input type="text" id="batchPrefixInput" value="Linye" placeholder="Örn: Linye, Pano, Priz"

                        class="w-full border border-slate-300 rounded-lg p-2 font-bold text-xs bg-white">

                </div>

            </div>

            <div class="grid grid-cols-2 gap-2.5">

                <div>

                    <label class="block font-bold text-slate-700 mb-1">Varsayılan Sigorta (In)</label>

                    <select id="batchDefaultInInput" class="w-full border border-slate-300 rounded-lg p-2 font-bold text-xs bg-white">

                        <option value="10">10 A</option>

                        <option value="16" selected>16 A</option>

                        <option value="20">20 A</option>

                        <option value="25">25 A</option>

                        <option value="32">32 A</option>

                    </select>

                </div>

                <div>

                    <label class="block font-bold text-slate-700 mb-1">Açma Eğrisi</label>

                    <select id="batchDefaultCurveInput" class="w-full border border-slate-300 rounded-lg p-2 font-bold text-xs bg-white">

                        <option value="B">B Tipi</option>

                        <option value="C" selected>C Tipi</option>

                        <option value="D">D Tipi</option>

                    </select>

                </div>

            </div>

        </div>

        `,

        `

        <button onclick="closeModal()" class="px-3 py-2 bg-slate-200 text-slate-800 font-bold text-xs rounded-lg">İptal</button>

        <button onclick="submitBatchRowGenerator()" class="px-4 py-2 bg-sky-600 text-white font-bold text-xs rounded-lg active:scale-95 shadow-sm">

            <i class="fa-solid fa-plus mr-1"></i>Satırları Üret

        </button>

        `

    );

}



function submitBatchRowGenerator() {

    const count = parseInt(document.getElementById('batchRowCountInput')?.value || '10', 10);

    const prefix = document.getElementById('batchPrefixInput')?.value || 'Linye';

    const defIn = document.getElementById('batchDefaultInInput')?.value || '16';

    const defCurve = document.getElementById('batchDefaultCurveInput')?.value || 'C';



    const gd = AppState.currentFormData.grounding;

    if (!gd.points) gd.points = [];



    const startNum = gd.points.length + 1;

    const netType = (gd.details && gd.details.networkType) ? gd.details.networkType.trim().toUpperCase() : '';

    const isTN = netType.startsWith('TN');

    const voltageLimit = isTN ? 230 : 50;



    const inNum = parseFloat(defIn);

    let mult = defCurve === 'B' ? 5 : defCurve === 'C' ? 10 : 20;

    const ia = inNum * mult;

    const zsLimit = parseFloat((voltageLimit / ia).toFixed(2));



    for (let i = 0; i < count; i++) {

        gd.points.push({

            point: `${prefix} ${startNum + i}`,

            inAmp: defIn,

            curve: defCurve,

            iaAmp: String(ia),

            ik1Amp: '',

            zxRx: '',

            zsRa: String(zsLimit),

            rcdSpec: '',

            rcdId: '',

            rcdTd: '',

            result: ''

        });

    }



    triggerAutoSave();

    closeModal();

    paintInspectionEditorUI();

    showToast(`${count} adet yeni ölçüm satırı otomatik formüllerle üretildi!`);

}



// --- 13.3 ORTAK FİRMA VE CİHAZ SENKRONİZASYONU ---

function syncCompanyAndDevicesToAllReports() {

    const currentInsp = AppState.currentInspection;

    if (!currentInsp) return;

    const currentFd = AppState.currentFormData;

    if (!currentFd || !currentFd.companyInfo) return;



    OfflineDB.init();

    const woId = currentInsp.work_order_id;

    const targetInspections = (OfflineDB.state.inspections || []).filter(i => String(i.work_order_id) === String(woId));



    let updatedCount = 0;

    targetInspections.forEach(other => {

        if (String(other.id) !== String(currentInsp.id)) {

            const rawKey = `enlab_insp_${other.id}`;

            let otherFd = null;

            try {

                const stored = localStorage.getItem(rawKey);

                if (stored) otherFd = JSON.parse(stored);

            } catch (e) {}



            if (!otherFd) otherFd = {};

            if (!otherFd.companyInfo) otherFd.companyInfo = {};



            // Clone company info

            otherFd.companyInfo.firmName = currentFd.companyInfo.firmName;

            otherFd.companyInfo.address = currentFd.companyInfo.address;

            otherFd.companyInfo.sgkSicilNo = currentFd.companyInfo.sgkSicilNo;

            otherFd.companyInfo.isgKatipNo = currentFd.companyInfo.isgKatipNo;

            otherFd.companyInfo.inspectionDate = currentFd.companyInfo.inspectionDate;

            otherFd.companyInfo.nextDate = currentFd.companyInfo.nextDate;



            // Clone measuring devices if available

            if (currentFd.measuringDevices && currentFd.measuringDevices.length > 0) {

                otherFd.measuringDevices = JSON.parse(JSON.stringify(currentFd.measuringDevices));

                otherFd._devicesInitialized = true;

            }



            try {

                localStorage.setItem(rawKey, JSON.stringify(otherFd));

                updatedCount++;

            } catch (e) {}

        }

    });



    OfflineDB.save();

    showToast(`Firma ve cihaz bilgileri bu işteki diğer ${updatedCount} rapora başarıyla aktarıldı!`);

}



// --- 13.4 GEÇMİŞ RAPORU / PANOYU AKILLI ÇOĞALTMA (TEMİZ KOPYA) ---

function incrementTrailingNumber(rawStr) {
    const base = String(rawStr || '').trim().replace(/\s*\(Kopya\)\s*$/i, '');
    if (!base) return '';
    const m = base.match(/^(.*?)(\d+)$/);
    if (m) {
        const prefix = m[1];
        const numStr = m[2];
        const nextNum = String(parseInt(numStr, 10) + 1).padStart(numStr.length, '0');
        return `${prefix}${nextNum}`;
    }
    return `${base}-2`;
}

function suggestNextPanelName(rawName, existingNames = []) {
    const base = String(rawName || 'Pano').trim().replace(/\s*\(Kopya\)\s*$/i, '') || 'Pano';
    const taken = new Set(
        (existingNames || [])
            .map(n => String(n || '').trim().toLowerCase())
            .filter(Boolean)
    );
    let candidate = incrementTrailingNumber(base);
    let guard = 0;
    while (taken.has(candidate.toLowerCase()) && guard < 100) {
        candidate = incrementTrailingNumber(candidate);
        guard++;
    }
    return candidate;
}

function extractInspectionFormDataRaw(insp) {
    if (!insp) return {};
    try {
        const rawLocal = localStorage.getItem(`enlab_insp_${insp.id}`);
        if (rawLocal) return JSON.parse(rawLocal);
    } catch (e) {}
    try {
        if (insp.data_json) {
            return typeof insp.data_json === 'string'
                ? JSON.parse(insp.data_json)
                : JSON.parse(JSON.stringify(insp.data_json));
        }
        if (insp.form_data && typeof insp.form_data === 'object') {
            return JSON.parse(JSON.stringify(insp.form_data));
        }
    } catch (e) {}
    return {};
}

function computeChainedReportDateTime(sourceCi, templateId) {
    const todayIso = (typeof getLocalTodayIso === 'function') ? getLocalTodayIso() : new Date().toISOString().slice(0, 10);
    const nowHHMM = (typeof getLocalNowHHMM === 'function') ? getLocalNowHHMM() : '09:00';
    const srcStartIso = (typeof toIsoDate === 'function' ? toIsoDate(sourceCi?.controlStartDate || sourceCi?.reportDate) : '') || '';
    const srcEndIso = (typeof toIsoDate === 'function' ? toIsoDate(sourceCi?.controlEndDate || srcStartIso) : '') || srcStartIso;
    const parseMins = (hhmm) => {
        const m = String(hhmm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
        return m ? (parseInt(m[1], 10) * 60 + parseInt(m[2], 10)) : null;
    };
    const fmtMins = (totalMins) => {
        const rem = ((totalMins % 1440) + 1440) % 1440;
        return `${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}`;
    };

    const srcStartM = parseMins(sourceCi?.controlStartTime);
    const srcEndM = parseMins(sourceCi?.controlEndTime);
    let durationMins = 30;
    if (srcStartM !== null && srcEndM !== null) {
        const diff = srcEndM >= srcStartM ? (srcEndM - srcStartM) : ((srcEndM + 1440) - srcStartM);
        if (diff >= 5 && diff <= 240) durationMins = diff;
    }

    let nextStartIso = todayIso;
    let nextStartTime = nowHHMM;
    if (srcEndIso === todayIso && srcEndM !== null) {
        nextStartIso = todayIso;
        nextStartTime = fmtMins(srcEndM);
    }

    const startM = parseMins(nextStartTime) ?? 540;
    const endTotal = startM + durationMins;
    const dayShift = Math.floor(endTotal / 1440);
    const nextEndTime = fmtMins(endTotal);
    const nextEndIso = (dayShift > 0 && typeof addDaysIso === 'function') ? addDaysIso(nextStartIso, dayShift) : nextStartIso;

    const months = (typeof ReportDateTimePrefs !== 'undefined' && typeof ReportDateTimePrefs.getValidityMonths === 'function')
        ? ReportDateTimePrefs.getValidityMonths(templateId)
        : 12;
    const nextValidityIso = (typeof addMonthsIso === 'function') ? addMonthsIso(nextStartIso, months) : '';
    const trReportDate = (typeof toTrDate === 'function') ? toTrDate(nextStartIso) : nextStartIso;
    const trNextControlDate = (typeof toTrDate === 'function' && nextValidityIso) ? toTrDate(nextValidityIso) : '';
    const displayRange = (typeof formatStartEndTimeDisplay === 'function')
        ? formatStartEndTimeDisplay(nextStartIso, nextStartTime, nextEndIso, nextEndTime)
        : `${trReportDate} ${nextStartTime} - ${nextEndTime}`;

    return {
        controlStartDate: nextStartIso,
        controlStartTime: nextStartTime,
        controlEndDate: nextEndIso,
        controlEndTime: nextEndTime,
        startEndTime: displayRange,
        reportDate: trReportDate,
        nextControlDate: trNextControlDate
    };
}

function setCloneReportModalOption(group, value) {
    const st = AppState._cloneModalState;
    if (!st) return;
    st[group] = value;

    const syncButtons = (attr, activeVal, activeCls, idleCls) => {
        document.querySelectorAll(`[data-clone-${attr}]`).forEach(btn => {
            const isAct = btn.getAttribute(`data-clone-${attr}`) === activeVal;
            btn.className = isAct ? activeCls : idleCls;
        });
    };

    if (group === 'mode') {
        syncButtons(
            'mode',
            value,
            'flex-1 h-8 px-2.5 text-xs font-bold bg-emerald-600 text-white transition',
            'flex-1 h-8 px-2.5 text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 transition'
        );
        const cleanWrap = document.getElementById('cloneCleanOptionsWrap');
        const fullNote = document.getElementById('cloneFullModeNote');
        if (cleanWrap) cleanWrap.classList.toggle('hidden', value !== 'clean');
        if (fullNote) fullNote.classList.toggle('hidden', value === 'clean');
    } else if (group === 'linyeMode') {
        syncButtons(
            'linye',
            value,
            'flex-1 h-7 px-2 text-[11px] font-bold bg-slate-900 text-white transition',
            'flex-1 h-7 px-2 text-[11px] font-semibold bg-white hover:bg-slate-50 text-slate-700 transition'
        );
    } else if (group === 'visualMode') {
        syncButtons(
            'visual',
            value,
            'flex-1 h-7 px-2 text-[11px] font-bold bg-slate-900 text-white transition',
            'flex-1 h-7 px-2 text-[11px] font-semibold bg-white hover:bg-slate-50 text-slate-700 transition'
        );
    }
}
window.setCloneReportModalOption = setCloneReportModalOption;

function cloneInspectionReport(sourceId, workOrderId) {
    if (typeof flushPendingAutoSave === 'function') flushPendingAutoSave();
    OfflineDB.init();
    const allInsps = OfflineDB.state.inspections || [];
    const sourceInsp = allInsps.find(i => String(i.id) === String(sourceId))
        || (AppState.inspectionsCache || []).find(i => String(i.id) === String(sourceId));
    if (!sourceInsp) return showToast('Kaynak rapor bulunamadı', 'error');

    const safeWoId = workOrderId || sourceInsp.work_order_id || '';
    const sameWoNames = allInsps
        .filter(i => String(i.work_order_id || '') === String(safeWoId))
        .map(i => i.equipment_name);
    const suggestedName = suggestNextPanelName(sourceInsp.equipment_name, sameWoNames);

    const sourceFd = extractInspectionFormDataRaw(sourceInsp);
    const sourceSerial = String(sourceFd?.companyInfo?.serialCode || sourceInsp.serial_no || '').trim();
    const suggestedSerial = sourceSerial ? incrementTrailingNumber(sourceSerial) : '';
    const is2201 = String(sourceInsp.template_id) === '2201';
    const sourceLinyeRows = Array.isArray(sourceFd?.tableRows?.topic_3_3) ? sourceFd.tableRows.topic_3_3 : [];
    const hasPopulatedLinye = sourceLinyeRows.some(r =>
        r && Object.entries(r).some(([k, v]) => !k.startsWith('_') && String(v || '').trim())
    );

    AppState._cloneModalState = {
        mode: 'clean',
        linyeMode: 'empty',
        visualMode: 'clean_ok'
    };

    const safeSuggestedSerialJs = escapeForJs(suggestedSerial);

    openModal(
        'Temiz Kopya / Panoyu Çoğalt',
        `<div class="space-y-3 text-xs">
            <div class="px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                <span class="text-slate-600 truncate">Kaynak: <strong class="text-slate-900">${escapeHtml(sourceInsp.equipment_name || 'Rapor')}</strong></span>
                <span class="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-slate-300 text-slate-700 shrink-0">${escapeHtml(sourceInsp.template_code || sourceInsp.template_id || '')}</span>
            </div>

            <!-- Kopyalama Modu -->
            <div class="flex rounded-lg border border-slate-300 overflow-hidden divide-x divide-slate-200 bg-white">
                <button type="button" data-clone-mode="clean" onclick="setCloneReportModalOption('mode', 'clean')"
                    class="flex-1 h-8 px-2.5 text-xs font-bold bg-emerald-600 text-white transition">
                    ✓ Temiz Kopya
                </button>
                <button type="button" data-clone-mode="full" onclick="setCloneReportModalOption('mode', 'full')"
                    class="flex-1 h-8 px-2.5 text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 transition">
                    Tam Kopya
                </button>
            </div>

            <!-- Yeni Pano Adı & Seri No -->
            <div class="grid grid-cols-1 gap-2">
                <div>
                    <label class="block text-[11px] font-bold text-slate-800 mb-1">Yeni Pano / Ekipman Adı <span class="text-rose-500">*</span></label>
                    <input type="text" id="cloneNewEqNameInput" value="${escapeHtml(suggestedName)}"
                        placeholder="Örn: Kat-2 Panosu, ADP-02..."
                        class="w-full h-9 border border-slate-300 focus:border-slate-500 rounded-lg px-2.5 text-xs font-bold text-slate-900 bg-white focus:outline-none">
                </div>
                <div>
                    <div class="flex items-center justify-between gap-2 mb-1">
                        <label class="text-[11px] font-semibold text-slate-700">Yeni Seri No / Pano Kodu</label>
                        ${suggestedSerial ? `
                            <button type="button" onclick="const el=document.getElementById('cloneNewSerialCodeInput'); if(el){ el.value='${safeSuggestedSerialJs}'; el.focus(); }"
                                class="h-5 px-2 rounded bg-slate-100 hover:bg-slate-200 border border-slate-300 font-mono text-[10px] font-bold text-slate-700 transition">
                                Öneri: ${escapeHtml(suggestedSerial)}
                            </button>
                        ` : ''}
                    </div>
                    <input type="text" id="cloneNewSerialCodeInput" value=""
                        placeholder="Boş bırakılabilir (eski seri no kopyalanmaz)"
                        class="w-full h-8 border border-slate-300 focus:border-slate-500 rounded-lg px-2.5 text-xs font-semibold text-slate-900 bg-white focus:outline-none">
                </div>
            </div>

            <!-- Temiz Kopya Seçenekleri -->
            <div id="cloneCleanOptionsWrap" class="space-y-2.5">
                ${is2201 && hasPopulatedLinye ? `
                    <div class="space-y-1">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-[11px] font-bold text-slate-700">6.1 Linye Tablosu (${sourceLinyeRows.length} satır)</span>
                        </div>
                        <div class="flex rounded-lg border border-slate-300 overflow-hidden divide-x divide-slate-200 bg-white">
                            <button type="button" data-clone-linye="empty" onclick="setCloneReportModalOption('linyeMode', 'empty')"
                                class="flex-1 h-7 px-2 text-[11px] font-bold bg-slate-900 text-white transition">
                                Boş başlat
                            </button>
                            <button type="button" data-clone-linye="skeleton" onclick="setCloneReportModalOption('linyeMode', 'skeleton')"
                                class="flex-1 h-7 px-2 text-[11px] font-semibold bg-white hover:bg-slate-50 text-slate-700 transition">
                                İskeleti koru
                            </button>
                            <button type="button" data-clone-linye="keep" onclick="setCloneReportModalOption('linyeMode', 'keep')"
                                class="flex-1 h-7 px-2 text-[11px] font-semibold bg-white hover:bg-slate-50 text-slate-700 transition">
                                Aynen
                            </button>
                        </div>
                    </div>
                ` : ''}

                ${is2201 ? `
                    <div class="space-y-1">
                        <span class="block text-[11px] font-bold text-slate-700">5. Gözle Kontrol Maddeleri</span>
                        <div class="flex rounded-lg border border-slate-300 overflow-hidden divide-x divide-slate-200 bg-white">
                            <button type="button" data-clone-visual="clean_ok" onclick="setCloneReportModalOption('visualMode', 'clean_ok')"
                                class="flex-1 h-7 px-2 text-[11px] font-bold bg-slate-900 text-white transition">
                                ✓ Temiz Uygun
                            </button>
                            <button type="button" data-clone-visual="blank" onclick="setCloneReportModalOption('visualMode', 'blank')"
                                class="flex-1 h-7 px-2 text-[11px] font-semibold bg-white hover:bg-slate-50 text-slate-700 transition">
                                Boş başlat
                            </button>
                        </div>
                    </div>
                ` : ''}

                <div class="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 text-[11px] leading-snug space-y-1">
                    <div class="text-emerald-900"><strong>Korunur:</strong> Firma, ölçüm aletleri, termal kamera, şebeke / tesisat detayları.</div>
                    <div class="text-emerald-800"><strong>Sıfırlanır:</strong> Ölçüm değerleri, kusurlar, fotoğraflar, seri no, yükleme cetveli; kontrol saati ardışık devam eder.</div>
                </div>
            </div>

            <div id="cloneFullModeNote" class="hidden p-2.5 rounded-xl border border-amber-200 bg-amber-50/70 text-[11px] text-amber-900 leading-snug">
                <strong>Tam Kopya:</strong> Yalnızca pano adı ve rapor no yenilenir; eski ölçümler, kusurlar ve fotoğraflar olduğu gibi aktarılır.
            </div>
        </div>`,
        `<button type="button" onclick="closeModal()" class="h-8 px-3 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold text-xs">İptal</button>
         <button type="button" onclick="executeCloneInspectionReport('${escapeForJs(sourceId)}', '${escapeForJs(safeWoId)}', false)"
            class="h-8 px-3 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-900 font-bold text-xs active:scale-95 transition">
            Listeye Ekle
         </button>
         <button type="button" onclick="executeCloneInspectionReport('${escapeForJs(sourceId)}', '${escapeForJs(safeWoId)}', true)"
            class="h-8 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center gap-1 active:scale-95 transition">
            <i class="fa-solid fa-bolt text-amber-400 text-[10px]"></i>
            <span>Oluştur ve Aç</span>
         </button>`
    );

    setTimeout(() => {
        const inp = document.getElementById('cloneNewEqNameInput');
        if (inp) { inp.focus(); inp.select(); }
    }, 100);
}

function buildCleanClonedFormData(sourceFd, sourceInsp, newEqName, newReportNo, newSerialCode, opts = {}) {
    const mode = opts.mode || 'clean';
    const linyeMode = opts.linyeMode || 'empty';
    const visualMode = opts.visualMode || 'clean_ok';
    const clonedFd = JSON.parse(JSON.stringify(sourceFd && typeof sourceFd === 'object' ? sourceFd : {}));
    const tplId = String(sourceInsp?.template_id || '');
    const is2201 = (tplId === '2201');
    const is2202 = (tplId === '2202');
    const is2205 = (tplId === '2205');

    if (!clonedFd.companyInfo || typeof clonedFd.companyInfo !== 'object') clonedFd.companyInfo = {};
    clonedFd.companyInfo.equipmentName = newEqName;
    clonedFd.companyInfo.reportNo = newReportNo;

    if (!clonedFd.answers || typeof clonedFd.answers !== 'object') clonedFd.answers = {};
    // 5.1 & 6.1 Pano Adı her modda yeni ekipman adına eşitlenir
    if (is2201) {
        clonedFd.answers['q_4806ef6b-a811-4c26-b76f-6467779e5499'] = newEqName;
        clonedFd.answers['q_3e5cfce4-bb64-4339-b086-f0947d8dbccb'] = newEqName;
    }

    if (mode === 'full') {
        if (newSerialCode) clonedFd.companyInfo.serialCode = newSerialCode;
        return {
            clonedFd,
            inspectionDate: clonedFd.companyInfo.reportDate || sourceInsp.inspection_date || '',
            serialNo: newSerialCode || clonedFd.companyInfo.serialCode || sourceInsp.serial_no || '',
            result: clonedFd.overallResult || sourceInsp.result || 'UYGUN'
        };
    }

    // --- TEMİZ KOPYA: Eski panoya özgü tüm ölçüm, kusur, fotoğraf ve kimlik verilerini sıfırla ---
    clonedFd.companyInfo.serialCode = newSerialCode;
    const chainedDt = computeChainedReportDateTime(clonedFd.companyInfo, tplId);
    Object.assign(clonedFd.companyInfo, chainedDt);
    clonedFd.companyInfo._dateTimeInitialized = true;
    if (chainedDt.nextControlDate) {
        clonedFd.nextInspectionDate = chainedDt.nextControlDate;
    }

    clonedFd.overallResult = 'UYGUN';
    clonedFd.defectNotes = '';
    clonedFd.generalNotes = '';
    clonedFd.itemDefectSelections = {};
    clonedFd.photos = [];
    clonedFd.loadScheduleStatus = '';
    delete clonedFd._manual22Answers;

    // 1) 2201 Elektrik İç Tesisat Temizliği
    if (is2201) {
        // 6.1 Pano ölçümlerini sıfırla (Zx, Zln, Ik3, F-F, L-N, N-PE, DKD kA)
        const measGuids = [
            'c1229a3e-6354-4c60-a437-3f1b53e90729',
            'a07f1984-6eb3-48fe-ad63-5b3383d2fe7b',
            'fb491c19-e0ac-49f2-8144-b4719ad1fce5',
            '38645b9b-e756-4d53-8b3a-e32012f2ba24',
            'bfe4eebe-fd77-47fa-a152-df2a70f2c73f',
            'd4512880-a16c-4f08-ad98-f71be809ba6f',
            '675db3c1-9c92-49c2-b54a-3a7fb2b27959'
        ];
        measGuids.forEach(g => { clonedFd.answers[`q_${g}`] = ''; });

        // 2.2 Tespit Edilen Bilgiler: 'Uygunsuz' değerini kurallı varsayılana ('Var'/'Yok') döndür ('Uygun' yazma!)
        const sec22Rules = (typeof ELECTRICAL_22_LINK_RULES !== 'undefined' && Array.isArray(ELECTRICAL_22_LINK_RULES))
            ? ELECTRICAL_22_LINK_RULES
            : [];
        const sec22GuidSet = new Set(sec22Rules.map(r => `q_${r.guid}`));
        sec22Rules.forEach(r => {
            const key = `q_${r.guid}`;
            if (clonedFd.answers[key] === 'Uygunsuz' || clonedFd.answers[key] === 'Uygun') {
                clonedFd.answers[key] = r.defaultWhenEmpty || 'Var';
            }
        });

        // 5.2 - 5.8 Gözle Kontrol maddeleri
        const tplAreas = AppState.electricalTemplate?.areas;
        const visualGuidSet = new Set();
        if (Array.isArray(tplAreas) && tplAreas[2] && Array.isArray(tplAreas[2].topics)) {
            tplAreas[2].topics.forEach((tp, tpIdx) => {
                if (tpIdx === 0) return; // 5.1 Pano Adı hariç
                (tp.questions || []).forEach(q => {
                    if (q && q.guid) visualGuidSet.add(`q_${q.guid}`);
                });
            });
        }
        Object.keys(clonedFd.answers).forEach(k => {
            if (sec22GuidSet.has(k)) return;
            const val = clonedFd.answers[k];
            if (visualMode === 'blank' && visualGuidSet.has(k)) {
                clonedFd.answers[k] = '';
            } else if (val === 'Uygun Değil' || val === 'Kısmen Uygun' || val === 'X') {
                clonedFd.answers[k] = 'Uygun';
            } else if (val === 'Uygunsuz') {
                clonedFd.answers[k] = 'Var';
            }
        });

        // 6.1 Linye, 6.2 Potansiyel Dengeleme, 6.3 Zemin İzolasyonu tabloları
        if (!clonedFd.tableRows || typeof clonedFd.tableRows !== 'object') clonedFd.tableRows = {};
        const makeBlankTopicRow = (topicIdx) => {
            const area3 = tplAreas?.[3];
            const topicObj = area3?.topics?.[topicIdx];
            if (topicObj && typeof createDefaultTopicRow === 'function') {
                return createDefaultTopicRow(area3, topicObj, 1);
            }
            return {};
        };

        if (linyeMode === 'empty') {
            clonedFd.tableRows.topic_3_3 = [makeBlankTopicRow(3)];
        } else if (linyeMode === 'skeleton') {
            const srcRows = Array.isArray(clonedFd.tableRows.topic_3_3) ? clonedFd.tableRows.topic_3_3 : [];
            const rcdIGuid = 'e42d31e0-dbc3-4e34-88c2-5e95f8e85636';
            const rcdTGuid = '016eca98-d8f9-4a4d-bdfd-36160d324726';
            const resGuid = '241bf571-43dd-46d1-836d-ecdff0c7acd2';
            const cleanedRows = srcRows.map(row => {
                if (!row || typeof row !== 'object') return makeBlankTopicRow(3);
                const r = JSON.parse(JSON.stringify(row));
                delete r._manualOverride;
                // KAKR ölçüm değerlerini temizle ('-' olanları koru, sayısal ölçüm varsa boşalt)
                if (String(r[rcdIGuid] || '').trim() && String(r[rcdIGuid] || '').trim() !== '-') r[rcdIGuid] = '';
                if (String(r[rcdTGuid] || '').trim() && String(r[rcdTGuid] || '').trim() !== '-') r[rcdTGuid] = '';
                // Eski 'X' işaretli hücreleri temizle
                Object.keys(r).forEach(colKey => {
                    if (!colKey.startsWith('_') && String(r[colKey] || '').trim().toLowerCase() === 'x') {
                        r[colKey] = '';
                    }
                });
                r[resGuid] = 'Uygun';
                return r;
            });
            clonedFd.tableRows.topic_3_3 = cleanedRows.length ? cleanedRows : [makeBlankTopicRow(3)];
        }
        // 6.2 & 6.3 her zaman temiz başlar (önceki panonun potansiyel dengeleme ve halı ölçümü sızmasın)
        clonedFd.tableRows.topic_3_4 = [makeBlankTopicRow(4)];
        clonedFd.tableRows.topic_3_5 = [makeBlankTopicRow(5)];
    }

    // 2) 2202 Topraklama Temizliği (tesisat/şebeke detayları korunur, ölçüm noktaları sıfırlanır)
    if (is2202 && clonedFd.grounding && typeof clonedFd.grounding === 'object') {
        clonedFd.grounding.points = [];
        clonedFd.grounding.selectivity = [];
    }

    // 3) 2205 Jeneratör Temizliği
    if (is2205 && clonedFd.generator && typeof clonedFd.generator === 'object') {
        if (clonedFd.generator.equipment && typeof clonedFd.generator.equipment === 'object') {
            clonedFd.generator.equipment.serialNo = newSerialCode;
        }
        clonedFd.generator.measurements = {};
        clonedFd.generator.potential = {};
        clonedFd.generator.battery = {};
        if (clonedFd.generator.checks && typeof clonedFd.generator.checks === 'object') {
            Object.keys(clonedFd.generator.checks).forEach(k => {
                if (clonedFd.generator.checks[k] === 'Uygun Değil' || clonedFd.generator.checks[k] === 'Kısmen Uygun') {
                    clonedFd.generator.checks[k] = 'Uygun';
                }
            });
        }
    }

    // 4) Diğer özel / universal şablonlar
    if (clonedFd.specializedChecks && typeof clonedFd.specializedChecks === 'object') {
        Object.keys(clonedFd.specializedChecks).forEach(k => {
            if (clonedFd.specializedChecks[k] === 'Uygun Değil' || clonedFd.specializedChecks[k] === 'Kısmen Uygun') {
                clonedFd.specializedChecks[k] = 'Uygun';
            }
        });
    }
    if (clonedFd.universalChecksById && typeof clonedFd.universalChecksById === 'object') {
        Object.keys(clonedFd.universalChecksById).forEach(k => {
            if (clonedFd.universalChecksById[k] === 'Uygun Değil' || clonedFd.universalChecksById[k] === 'Kısmen Uygun') {
                clonedFd.universalChecksById[k] = 'Uygun';
            }
        });
    }
    if (Array.isArray(clonedFd.universalTableRows)) clonedFd.universalTableRows = [];
    if (Array.isArray(clonedFd.specializedRows)) clonedFd.specializedRows = [];
    if (clonedFd.universalSubTables && typeof clonedFd.universalSubTables === 'object') clonedFd.universalSubTables = {};

    return {
        clonedFd,
        inspectionDate: chainedDt.reportDate,
        serialNo: newSerialCode,
        result: 'UYGUN'
    };
}
window.buildCleanClonedFormData = buildCleanClonedFormData;

function executeCloneInspectionReport(sourceId, workOrderId, openImmediately = false) {
    OfflineDB.init();
    const allInsps = OfflineDB.state.inspections || [];
    const sourceInsp = allInsps.find(i => String(i.id) === String(sourceId))
        || (AppState.inspectionsCache || []).find(i => String(i.id) === String(sourceId));
    if (!sourceInsp) return showToast('Kaynak rapor bulunamadı', 'error');

    const safeWoId = workOrderId || sourceInsp.work_order_id || '';
    const sameWoNames = allInsps
        .filter(i => String(i.work_order_id || '') === String(safeWoId))
        .map(i => i.equipment_name);

    const nameInp = document.getElementById('cloneNewEqNameInput');
    const serialInp = document.getElementById('cloneNewSerialCodeInput');
    const newEqName = (nameInp?.value || '').trim() || suggestNextPanelName(sourceInsp.equipment_name, sameWoNames);
    const newSerialCode = (serialInp?.value || '').trim();
    const modalSt = AppState._cloneModalState || { mode: 'clean', linyeMode: 'empty', visualMode: 'clean_ok' };

    const newId = String(Date.now() + Math.floor(Math.random() * 1000));
    const newReportNo = `TKM-26-02-${newId.slice(-5)}`;
    const clonedInsp = JSON.parse(JSON.stringify(sourceInsp));

    clonedInsp.id = newId;
    clonedInsp.equipment_name = newEqName;
    clonedInsp.report_no = newReportNo;
    delete clonedInsp.portal_report_url;
    delete clonedInsp.portal_verify_code;
    delete clonedInsp.cloud_id;
    delete clonedInsp.portal_published_at;

    const sourceFd = extractInspectionFormDataRaw(sourceInsp);
    const built = buildCleanClonedFormData(sourceFd, sourceInsp, newEqName, newReportNo, newSerialCode, modalSt);

    clonedInsp.serial_no = built.serialNo;
    if (built.inspectionDate) clonedInsp.inspection_date = built.inspectionDate;
    clonedInsp.result = built.result;
    clonedInsp.result_status = built.result;
    clonedInsp.data_json = JSON.stringify(built.clonedFd);
    clonedInsp.form_data = built.clonedFd;

    try {
        localStorage.setItem(`enlab_insp_${newId}`, JSON.stringify(built.clonedFd));
    } catch (e) {}

    OfflineDB.state.inspections.push(clonedInsp);
    OfflineDB.save();

    closeModal();
    const modeLbl = modalSt.mode === 'clean' ? 'Temiz kopya oluşturuldu' : 'Tam kopya oluşturuldu';
    showToast(`"${newEqName}" — ${modeLbl}`);

    if (openImmediately) {
        navigateTo('inspection-complete', { id: newId, templateId: clonedInsp.template_id });
    } else if (AppState.currentRoute === 'inspection-complete') {
        showToast(`"${newEqName}" iş emri listesine eklendi`);
    } else {
        renderWorkOrderDetails(safeWoId);
    }
}
window.executeCloneInspectionReport = executeCloneInspectionReport;



// --- 13.5 GÖZLE KONTROL CANLI MADDE ARAMA ---

function filterVisualCheckQuestionsLive(query) {
    const qTrim = String(query || '').toLocaleLowerCase('tr-TR').trim();
    const clearBtn = document.getElementById('visualCheckSearchClearBtn');
    if (clearBtn) clearBtn.classList.toggle('hidden', !qTrim);

    const topics = document.querySelectorAll('#pageContent [data-visual-topic="1"]');
    if (topics.length > 0) {
        topics.forEach(topicEl => {
            const rows = topicEl.querySelectorAll('[data-visual-row="1"]');
            let visibleCount = 0;
            rows.forEach(r => {
                if (!qTrim) {
                    r.style.display = '';
                    visibleCount++;
                    return;
                }
                const title = String(r.getAttribute('data-visual-q-title') || r.textContent || '').toLocaleLowerCase('tr-TR');
                const code = String(r.getAttribute('data-visual-code') || '').toLocaleLowerCase('tr-TR');
                const matched = title.includes(qTrim) || code.includes(qTrim);
                r.style.display = matched ? '' : 'none';
                if (matched) visibleCount++;
            });
            topicEl.style.display = (!qTrim || visibleCount > 0) ? '' : 'none';
        });
        return;
    }

    const rows = document.querySelectorAll('#pageContent [data-visual-row="1"]');
    rows.forEach(r => {
        if (!qTrim) {
            r.style.display = '';
            return;
        }
        const title = String(r.getAttribute('data-visual-q-title') || r.textContent || '').toLocaleLowerCase('tr-TR');
        const code = String(r.getAttribute('data-visual-code') || '').toLocaleLowerCase('tr-TR');
        r.style.display = (title.includes(qTrim) || code.includes(qTrim)) ? '' : 'none';
    });
}



window.updateGroundingPointField = updateGroundingPointField;

window.setGroundingPointPresetIn = setGroundingPointPresetIn;

window.openBatchRowGeneratorModal = openBatchRowGeneratorModal;

window.submitBatchRowGenerator = submitBatchRowGenerator;

window.syncCompanyAndDevicesToAllReports = syncCompanyAndDevicesToAllReports;

window.cloneInspectionReport = cloneInspectionReport;

window.filterVisualCheckQuestionsLive = filterVisualCheckQuestionsLive;





