// ============================================================================
// HIZLI RAPOR - 02-WORK-ORDERS.JS
// Açıklama: İşyeri / Saha Klasörleri, İş Listesi ve Klasör Detayları
// Satır Aralığı: 1686 - 3274 (1589 satır)
// ============================================================================

function openQuickFieldJobModal() {

    const _curUser = (typeof AuthManager !== 'undefined' && AuthManager.getCurrentUser()) || null;

    if (_curUser && _curUser.isCloudManaged) {

        showToast('Yeni iş klasörleri yalnızca firma yöneticisi web panelinden açılabilir.', 'warning');

        return;

    }

    const templates = window.ENLAB_REPORT_TEMPLATES || [];

    const renderStudioCheckboxesHtml = (list) => {
        if (!Array.isArray(list) || !list.length) return '';
        return `
            <div data-studio-qj-group="1" class="pt-1.5 mt-1.5 border-t border-slate-200 space-y-1.5">
                <div class="text-[10.5px] font-extrabold text-sky-700 px-1 flex items-center gap-1">
                    <i class="fa-solid fa-layer-group"></i>
                    <span>Studio Şablonları (${list.length})</span>
                </div>
                ${list.map(st => `
                    <label class="quick-tpl-item flex items-center p-2.5 rounded-xl border border-sky-200 bg-sky-50/60 hover:border-sky-500 cursor-pointer transition-all shadow-2xs">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <input type="checkbox" name="quickJobTpl" value="${escapeHtml(st.template_id)}" class="w-4 h-4 accent-sky-600 rounded shrink-0">
                            <div class="min-w-0">
                                <div class="font-bold text-slate-900 text-xs truncate">${escapeHtml(st.title)}</div>
                                <div class="text-[10px] text-sky-700 font-semibold">${escapeHtml(st.form_code || 'Studio')} · ${escapeHtml(st.version_label || 'v1')}</div>
                            </div>
                        </div>
                    </label>
                `).join('')}
            </div>
        `;
    };

    const studioListInitial = (window.StudioTemplateManager && typeof window.StudioTemplateManager.getAll === 'function')
        ? window.StudioTemplateManager.getAll()
        : [];

    const tplCheckboxes = templates.map((t) => {

        const cleanName = typeof getCleanTemplateTypeLabel === 'function' ? getCleanTemplateTypeLabel(t.id, t.code) : t.name;

        return `

        <label class="quick-tpl-item flex items-center p-2.5 rounded-xl border border-slate-200 bg-white hover:border-sky-500 cursor-pointer transition-all shadow-2xs">

            <div class="flex items-center gap-2.5 min-w-0">

                <input type="checkbox" name="quickJobTpl" value="${t.id}" class="w-4 h-4 accent-sky-600 rounded shrink-0">

                <div class="min-w-0">

                    <div class="font-bold text-slate-800 text-xs truncate">${cleanName}</div>

                </div>

            </div>

        </label>

    `;}).join('') + renderStudioCheckboxesHtml(studioListInitial);



    openModal(

        'Yeni İşyeri / Saha Klasörü Aç',

        `<div class="space-y-2.5 text-xs">

            <div>

                <label class="block font-bold text-slate-800 mb-1">İşyeri / Firma Adı <span class="text-rose-500">*</span></label>

                <input type="text" id="qjCompanyName" placeholder=""

                    class="w-full border border-slate-300 focus:border-sky-500 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none">

            </div>

            <div>

                <label class="block font-bold text-slate-700 mb-1">Periyodik Kontrol Adresi</label>

                <input type="text" id="qjAddress" placeholder=""

                    class="w-full border border-slate-300 focus:border-sky-500 rounded-lg px-3 py-2 text-xs">

            </div>

            <div class="grid grid-cols-2 gap-2">

                <div>

                    <label class="block font-bold text-slate-700 mb-1">İSG-KATİP Sözleşme ID</label>

                    <input type="text" id="qjIsgKatipNo" placeholder=""

                        class="w-full border border-slate-300 focus:border-sky-500 rounded-lg px-2.5 py-1.5 text-xs font-medium">

                </div>

                <div>

                    <label class="block font-bold text-slate-700 mb-1">SGK Sicil No</label>

                    <input type="text" id="qjSgkSicilNo" placeholder=""

                        class="w-full border border-slate-300 focus:border-sky-500 rounded-lg px-2.5 py-1.5 text-xs font-medium">

                </div>

            </div>

            <div>

                <label class="block font-bold text-slate-700 mb-1"><i class="fa-solid fa-envelope text-sky-600 mr-1"></i>Yetkili E-posta Adresi</label>

                <input type="email" id="qjContactEmail" placeholder="yetkili@firma.com"

                    class="w-full border border-slate-300 focus:border-sky-500 rounded-lg px-3 py-1.5 text-xs">

            </div>

            <div>

                <label class="font-bold text-slate-800 flex items-center gap-1.5 mb-1.5">

                    <i class="fa-solid fa-bolt text-amber-500"></i>

                    <span>Oluşturulacak Raporlar</span>

                </label>

                <div id="qjTemplatesGrid" class="space-y-1.5 p-2 border border-slate-200 rounded-xl bg-slate-50 max-h-44 overflow-y-auto">

                    ${tplCheckboxes}

                </div>

            </div>

        </div>`,

        `<button onclick="closeModal()" class="px-3 py-2 rounded-lg bg-slate-200 text-slate-700 font-bold text-xs">İptal</button>

         <button onclick="submitQuickFieldJob(false)" class="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-2xs">

            <i class="fa-solid fa-folder-plus"></i>

            <span>Klasörü Aç</span>

         </button>`

    );

    setTimeout(() => document.getElementById('qjCompanyName')?.focus(), 100);

    // Arka planda en güncel yayınlanmış Studio şablonlarını çek ve listeye ekle
    if (window.StudioTemplateManager && typeof window.StudioTemplateManager.refreshFromPortal === 'function') {
        window.StudioTemplateManager.refreshFromPortal(true).then(() => {
            const grid = document.getElementById('qjTemplatesGrid');
            if (!grid) return;
            const checkedSet = new Set(Array.from(grid.querySelectorAll('input[name="quickJobTpl"]:checked')).map(c => c.value));
            const oldGroup = grid.querySelector('[data-studio-qj-group="1"]');
            if (oldGroup) oldGroup.remove();
            const latest = window.StudioTemplateManager.getAll();
            if (latest.length > 0) {
                grid.insertAdjacentHTML('beforeend', renderStudioCheckboxesHtml(latest));
                grid.querySelectorAll('input[name="quickJobTpl"]').forEach(cb => {
                    if (checkedSet.has(cb.value)) cb.checked = true;
                });
            }
        }).catch(() => {});
    }

}



function filterQuickJobTemplates(query) {

    const q = (query || '').toLowerCase();

    document.querySelectorAll('.quick-tpl-item').forEach(el => {

        const s = el.getAttribute('data-search') || '';

        el.style.display = s.includes(q) ? '' : 'none';

    });

}



async function submitQuickFieldJob(openFirstReportDirectly = false) {

    const nameInput = document.getElementById('qjCompanyName');

    const rawName = (nameInput?.value || '').trim();

    if (!rawName) {

        showToast('Lütfen başlık adını yazın', 'warning');

        nameInput?.focus();

        return;

    }



    const address = (document.getElementById('qjAddress')?.value || '').trim();
    const isgKatipNo = (document.getElementById('qjIsgKatipNo')?.value || '').trim();
    const sgkSicilNo = (document.getElementById('qjSgkSicilNo')?.value || '').trim();
    const contactEmail = (document.getElementById('qjContactEmail')?.value || '').trim();
    if (contactEmail) { try { localStorage.setItem('enlab_last_recipient_email', contactEmail); } catch (e) {} }
    const fieldNotes = (document.getElementById('qjFieldNotes')?.value || '').trim();

    const checkedTpls = Array.from(document.querySelectorAll('input[name="quickJobTpl"]:checked')).map(cb => cb.value);



    const res = await fetch('/api/work-orders', {

        method: 'POST',

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify({

            company_name: rawName,

            company_branch: address,

            company_address: address,

            isg_katip_no: isgKatipNo,

            sgk_sicil_no: sgkSicilNo,

            contact_email: contactEmail,

            field_notes: fieldNotes,

            initial_templates: checkedTpls

        })

    });

    const data = await res.json();

    closeModal();

    await loadInitData();

    navigateTo('work-order-details', { id: data.id });

}



async function renderFieldNotebookPage() {

    const container = document.getElementById('pageContent');

    const curUser = (typeof AuthManager !== 'undefined' && AuthManager.getCurrentUser()) || null;

    const isManaged = Boolean(curUser && curUser.isCloudManaged);

    const userCloudId = curUser && curUser.cloudId ? String(curUser.cloudId) : '';

    const [woRes, notesRes] = await Promise.all([

        fetch('/api/work-orders'),

        fetch('/api/quick-notes')

    ]);

    const wos = (await woRes.json()).map(normalizeWorkOrder).filter(w => {

        if (userCloudId && w.assigned_user_cloud_id) return String(w.assigned_user_cloud_id) === userCloudId;

        return true;

    });

    const quickNotes = await notesRes.json();



    const jobOptions = wos.map(w => `<option value="${escapeHtml(w.id)}" data-name="${escapeHtml(w.customer_name)}">${escapeHtml(w.customer_name)} (${escapeHtml(w.work_order_no)})</option>`).join('');



    const quickNotesHtml = (quickNotes || []).map(n => `

        <div class="bg-slate-200/80 rounded-xl border border-slate-300 p-4 space-y-2.5 shadow-2xs">

            <div class="flex flex-wrap items-start justify-between gap-2">

                <div>

                    <h3 class="font-black text-slate-900 text-sm">${escapeHtml(n.title || 'Saha Notu')}</h3>

                    <div class="text-[11px] text-slate-600 font-semibold">${escapeHtml(n.job_name || 'Genel Offline Not')} · <span class="font-mono">${escapeHtml(n.updated_at || '')}</span></div>

                </div>

                <div class="flex items-center gap-1.5">

                    ${n.work_order_id ? `

                        <button onclick="navigateTo('work-order-details', {id: '${escapeForJs(n.work_order_id)}', tab: 'inspections'})" class="px-2.5 py-1 bg-slate-700 hover:bg-slate-800 text-white rounded text-[11px] font-bold">

                            İşe Git →

                        </button>

                    ` : ''}

                    ${isManaged ? '' : `

                        <button onclick="convertQuickNoteToJob(${n.id})" class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold" title="Bu nottan yeni iş ve rapor taslağı oluştur">

                            <i class="fa-solid fa-file-circle-plus mr-1"></i>Rapor Taslağına Dönüştür

                        </button>

                    `}

                    <button onclick="deleteQuickNote(${n.id})" class="px-2 py-1 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded text-[11px] font-bold">

                        <i class="fa-solid fa-trash-can"></i>

                    </button>

                </div>

            </div>

            <textarea rows="4" oninput="updateExistingQuickNote(${n.id}, this.value)"

                class="w-full border border-slate-300 bg-white rounded-lg p-2.5 text-xs text-slate-800 font-medium focus:border-slate-500 focus:outline-none">${escapeHtml(n.content || '')}</textarea>

        </div>

    `).join('');



    const jobsWithNotesHtml = wos.slice(0, 10).map(w => `

        <div class="bg-slate-100 rounded-xl border border-slate-300 p-4 space-y-2 shadow-2xs">

            <div class="flex flex-wrap items-center justify-between gap-2">

                <div>

                    <span class="font-mono text-[11px] font-bold text-slate-600">${escapeHtml(w.work_order_no)}</span>

                    <h4 class="font-bold text-slate-900 text-xs sm:text-sm">${escapeHtml(w.customer_name)} ${w.customer_branch ? `- ${escapeHtml(w.customer_branch)}` : ''}</h4>

                </div>

                <button onclick="navigateTo('work-order-details', {id: '${escapeForJs(w.id)}', tab: 'inspections'})" class="px-3 py-1.5 bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-xs font-bold">

                    İşi &amp; Raporları Aç (${w.actual_inspection_count ?? 0}) →

                </button>

            </div>

            <textarea rows="3" placeholder="Saha notları..."

                oninput="saveWorkOrderNotesRealtime('${escapeForJs(w.id)}', this.value)"

                class="w-full border border-slate-300 bg-white rounded-lg p-2.5 text-xs text-slate-800 focus:border-slate-500 focus:outline-none">${escapeHtml(w.field_notes || '')}</textarea>

        </div>

    `).join('');



    container.innerHTML = `

        <div class="max-w-4xl mx-auto space-y-4 pb-6">

            <div class="bg-slate-200 rounded-xl border border-slate-300 shadow-xs p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">

                <div class="flex items-center gap-3">

                    <button onclick="navigateTo('home')" class="px-2.5 py-1.5 bg-white hover:bg-slate-100 active:scale-95 text-slate-700 rounded-xl font-bold text-xs shrink-0 transition border border-slate-300">

                        <i class="fa-solid fa-arrow-left mr-1"></i>Geri

                    </button>

                    <h1 class="text-lg font-black text-slate-900 flex items-center gap-2">

                        <i class="fa-solid fa-folder text-slate-600"></i> Offline Not Alma Klasörü

                    </h1>

                </div>

                ${isManaged ? '' : `

                    <button onclick="openQuickFieldJobModal()" class="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow flex items-center gap-2">

                        <i class="fa-solid fa-plus"></i> Yeni İş & Rapor Taslağı Aç

                    </button>

                `}

            </div>



            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">

                <!-- Left: Add New Standalone Note + Quick Notes List -->

                <div class="lg:col-span-6 space-y-4">

                    <div class="bg-slate-100 rounded-xl border border-slate-300 shadow-xs overflow-hidden">

                        <div class="px-4 py-3 bg-slate-700 text-white font-bold text-xs uppercase flex items-center justify-between">

                            <span><i class="fa-solid fa-pen-clip text-slate-200 mr-2"></i>Yeni Saha Notu</span>

                        </div>

                        <div class="p-4 space-y-3 text-xs">

                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">

                                <div>

                                    <label class="block font-bold text-slate-700 mb-1">Not Başlığı / Mahal</label>

                                    <input type="text" id="newNoteTitle" placeholder="Örn: Bodrum Ana Pano Ölçümleri"

                                        class="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 font-semibold">

                                </div>

                                <div>

                                    <label class="block font-bold text-slate-700 mb-1">İlgili İş</label>

                                    <select id="newNoteWoSelect" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">

                                        <option value="">-- Genel Not --</option>

                                        ${jobOptions}

                                    </select>

                                </div>

                            </div>

                            <div>

                                <label class="block font-bold text-slate-700 mb-1">Saha Notu İçeriği</label>

                                <textarea id="newNoteContent" rows="4" placeholder="Panolar, kablo kesitleri, topraklama dirençleri, eksiklikler..."

                                    class="w-full border border-slate-300 bg-white rounded-lg p-3 font-medium focus:border-slate-500 focus:outline-none"></textarea>

                            </div>

                            <div class="flex justify-end">

                                <button onclick="createNewQuickNote()" class="px-4 py-2 bg-slate-700 hover:bg-slate-800 text-white font-black rounded-lg shadow-xs flex items-center gap-1.5">

                                    <i class="fa-solid fa-floppy-disk"></i> Notu Kaydet

                                </button>

                            </div>

                        </div>

                    </div>



                    <div class="space-y-3">

                        <h2 class="font-bold text-xs uppercase text-slate-600 px-1">Kayıtlı Offline Notlarım (${quickNotes.length})</h2>

                        ${quickNotesHtml || '<div class="p-6 bg-slate-100 rounded-xl border border-slate-300 text-center text-xs text-slate-500">Henüz bağımsız hızlı not eklenmemiş.</div>'}

                    </div>

                </div>



                <!-- Right: Per-Job Notebook Cards -->

                <div class="lg:col-span-6 space-y-3">

                    <h2 class="font-bold text-xs uppercase text-slate-600 px-1">İş Klasörlerine Ait Saha Notları</h2>

                    ${jobsWithNotesHtml || '<div class="p-6 bg-slate-100 rounded-xl border border-slate-300 text-center text-xs text-slate-500">Size atanmış iş klasörü bulunmuyor.</div>'}

                </div>

            </div>

        </div>

    `;

}



async function createNewQuickNote() {

    const title = (document.getElementById('newNoteTitle')?.value || '').trim() || 'Saha Tespit Notu';

    const content = (document.getElementById('newNoteContent')?.value || '').trim();

    const sel = document.getElementById('newNoteWoSelect');

    const woId = sel?.value || null;

    const jobName = woId ? sel.options[sel.selectedIndex].getAttribute('data-name') : 'Genel Saha Notu';



    if (!content) {

        showToast('Lütfen not içeriği yazınız', 'warning');

        return;

    }

    await fetch('/api/quick-notes', {

        method: 'POST',

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify({ title, content, work_order_id: woId, job_name: jobName })

    });

    showToast('Saha notu kaydedildi!');

    renderFieldNotebookPage();

}



let quickNoteTimer = null;

function updateExistingQuickNote(noteId, newContent) {

    clearTimeout(quickNoteTimer);

    quickNoteTimer = setTimeout(async () => {

        await fetch('/api/quick-notes', {

            method: 'POST',

            headers: { 'Content-Type': 'application/json' },

            body: JSON.stringify({ id: noteId, content: newContent })

        });

    }, 350);

}



async function deleteQuickNote(noteId) {

    await fetch(`/api/quick-notes/${noteId}`, { method: 'DELETE' });

    showToast('Not silindi');

    renderFieldNotebookPage();

}



async function convertQuickNoteToJob(noteId) {

    const _curUser = (typeof AuthManager !== 'undefined' && AuthManager.getCurrentUser()) || null;

    if (_curUser && _curUser.isCloudManaged) {

        showToast('İş klasörleri yalnızca firma yöneticisi web panelinden açılabilir.', 'warning');

        return;

    }

    const res = await fetch('/api/quick-notes');

    const notes = await res.json();

    const note = notes.find(n => String(n.id) === String(noteId));

    if (!note) return;

    openQuickFieldJobModal();

    setTimeout(() => {

        const compEl = document.getElementById('qjCompanyName');

        const notesEl = document.getElementById('qjFieldNotes');

        if (compEl) compEl.value = note.title || 'Yeni Saha İşi';

        if (notesEl) notesEl.value = note.content || '';

    }, 120);

}



let woNoteSaveTimer = null;

function saveWorkOrderNotesRealtime(woId, notesText) {

    if (AppState.currentWorkOrder && String(AppState.currentWorkOrder.id) === String(woId)) {

        AppState.currentWorkOrder.field_notes = notesText;

    }

    const previewEl = document.getElementById(`woFieldNotePreview_${woId}`);

    if (previewEl) {

        const trimmed = (notesText || '').replace(/\n/g, ' ').trim();

        previewEl.textContent = trimmed || 'Not ekle...';

        previewEl.className = trimmed ? 'text-[11px] text-amber-800 font-medium truncate' : 'text-[11px] text-slate-400 truncate';

    }

    const statusEl = document.getElementById(`woNoteSaveStatus_${woId}`);

    if (statusEl) statusEl.innerHTML = `<i class="fa-solid fa-rotate fa-spin mr-1"></i>Kaydediliyor...`;

    clearTimeout(woNoteSaveTimer);

    woNoteSaveTimer = setTimeout(async () => {

        await fetch(`/api/work-orders/${woId}/notes`, {

            method: 'POST',

            headers: { 'Content-Type': 'application/json' },

            body: JSON.stringify({ field_notes: notesText })

        });

        if (statusEl) statusEl.innerHTML = `<i class="fa-solid fa-check-double text-emerald-600 mr-1"></i>Not Defterine Kaydedildi`;

    }, 300);

}



let woEmailSaveTimer = null;
function saveWorkOrderEmailRealtime(woId, emailText) {
    const clean = (emailText || '').trim();
    if (AppState.currentWorkOrder && String(AppState.currentWorkOrder.id) === String(woId)) {
        AppState.currentWorkOrder.contact_email = clean;
    }
    if (clean) {
        try { localStorage.setItem('enlab_last_recipient_email', clean); } catch (e) {}
    }
    const statusEl = document.getElementById(`woEmailSaveStatus_${woId}`);
    if (statusEl) {
        statusEl.classList.remove('hidden');
        statusEl.innerHTML = `<i class="fa-solid fa-rotate fa-spin"></i>`;
    }
    clearTimeout(woEmailSaveTimer);
    woEmailSaveTimer = setTimeout(async () => {
        await fetch(`/api/work-orders/${woId}/notes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contact_email: clean })
        });
        if (statusEl) statusEl.innerHTML = `<i class="fa-solid fa-check text-emerald-600"></i> Kaydedildi`;
    }, 300);
}

function openWorkOrderFieldNotesModal(woId) {

    const wo = (AppState.currentWorkOrder && String(AppState.currentWorkOrder.id) === String(woId))

        ? AppState.currentWorkOrder

        : (AppState.workOrdersCache || []).find(w => String(w.id) === String(woId)) || { id: woId, field_notes: '' };

    openModal(

        '<i class="fa-solid fa-note-sticky mr-2 text-amber-400"></i>Saha Notu',

        `<div class="space-y-2 text-xs">

            <textarea id="woFieldNotesTextarea_${escapeHtml(woId)}" rows="5"

                oninput="saveWorkOrderNotesRealtime('${escapeForJs(woId)}', this.value)"

                placeholder="Saha notlarınızı buraya yazın..."

                class="w-full border border-slate-300 bg-amber-50/20 rounded-xl p-2.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none">${escapeHtml(wo.field_notes || '')}</textarea>

            <div class="flex items-center justify-between text-[11px] text-slate-400 min-h-[16px]">

                <span id="woNoteSaveStatus_${escapeHtml(woId)}"></span>

            </div>

        </div>`,

        `<button type="button" onclick="closeModal()" class="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-lg active:scale-95 transition">Tamam</button>`

    );

    setTimeout(() => {

        const ta = document.getElementById(`woFieldNotesTextarea_${woId}`);

        if (ta) {

            ta.focus();

            ta.setSelectionRange(ta.value.length, ta.value.length);

        }

    }, 100);

}

window.openWorkOrderFieldNotesModal = openWorkOrderFieldNotesModal;



function appendQuickSnippetToJobNotes(woId, snippet) {

    const ta = document.getElementById(`woFieldNotesTextarea_${woId}`);

    if (!ta) return;

    const prefix = ta.value && !ta.value.endsWith('\n') ? '\n' : '';

    ta.value = ta.value + prefix + snippet;

    saveWorkOrderNotesRealtime(woId, ta.value);

    ta.focus();

}



// ============================================================================

// 2. WORK ORDERS LIST PAGES (Tüm İş Emirleri & Benim İş Emirlerim)

//    Tabs: Açık İş Emirleri | Kapanmış İş Emirleri

// ============================================================================



async function renderWorkOrdersPage(scope = 'all', tab = 'open') {

    AppState.activeTab = tab;

    const container = document.getElementById('pageContent');

    const curUser = (typeof AuthManager !== 'undefined' && AuthManager.getCurrentUser()) || null;

    const isManaged = Boolean(curUser && curUser.isCloudManaged);

    const userCloudId = curUser && curUser.cloudId ? String(curUser.cloudId) : '';

    const pageTitle = scope === 'my' ? 'Benim İş Emirlerim' : 'Tüm İş Emirleri';

    const routeName = scope === 'my' ? 'my-work-orders' : 'all-work-orders';



    const res = await fetch('/api/work-orders');

    const rawList = await res.json();

    const allNormalized = (Array.isArray(rawList) ? rawList : (rawList.workOrders || [])).map(normalizeWorkOrder).filter(w => {

        if (userCloudId && w.assigned_user_cloud_id) return String(w.assigned_user_cloud_id) === userCloudId;

        return true;

    });



    const openList = allNormalized.filter(w => (scope === 'my' ? w.is_mine == 1 : true) && w.is_open);

    const closedList = allNormalized.filter(w => (scope === 'my' ? w.is_mine == 1 : true) && !w.is_open);

    AppState.workOrdersCache = tab === 'open' ? openList : closedList;



    container.innerHTML = `

        <div class="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">

            <div class="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">

                <h1 class="text-lg font-bold text-slate-800">${pageTitle}</h1>

                <div class="flex items-center gap-2">

                    <input type="text" id="woSearchInput" oninput="filterWorkOrdersTable()" placeholder="İş emri no, müşteri, şube veya teklif ara..."

                        class="border border-slate-300 rounded-lg px-3 py-1.5 text-xs w-64 focus:outline-none focus:border-sky-500">

                    ${isManaged ? '' : `

                        <button onclick="openNewWorkOrderModal()" class="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs rounded-lg flex items-center gap-1.5">

                            <i class="fa-solid fa-plus"></i> Yeni İş Emri Ekle

                        </button>

                    `}

                </div>

            </div>



            <!-- Authentic ENLAB Tabs: Açık / Kapanmış -->

            <div class="px-5 bg-slate-50 border-b border-slate-200 flex items-center space-x-2 overflow-x-auto">

                <button onclick="navigateTo('${routeName}', {tab: 'open'})" class="enlab-tab-btn ${tab === 'open' ? 'active' : ''}">

                    <i class="fa-solid fa-folder-open text-sky-600"></i>

                    <span>Açık İş Emirleri (${openList.length})</span>

                </button>

                <button onclick="navigateTo('${routeName}', {tab: 'closed'})" class="enlab-tab-btn ${tab === 'closed' ? 'active' : ''}">

                    <i class="fa-solid fa-folder-closed text-slate-500"></i>

                    <span>Kapanmış İş Emirleri (${closedList.length})</span>

                </button>

            </div>



            <div class="overflow-x-auto">

                <table class="w-full text-left border-collapse">

                    <thead>

                        <tr class="bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">

                            <th class="py-3 px-4">İş Emri Kodu</th>

                            <th class="py-3 px-4">Müşteri Firma</th>

                            <th class="py-3 px-4">Şube / Muayene Adresi</th>

                            <th class="py-3 px-4">Başlangıç Tarihi</th>

                            <th class="py-3 px-4">Görevli Uzmanlar</th>

                            <th class="py-3 px-4">Durum</th>

                            <th class="py-3 px-4 text-right">İşlemler</th>

                        </tr>

                    </thead>

                    <tbody id="woTableBody" class="divide-y divide-slate-100 text-xs">

                        ${renderWorkOrderRows(AppState.workOrdersCache)}

                    </tbody>

                </table>

            </div>

        </div>

    `;

}



function renderWorkOrderRows(list) {

    if (!list.length) {

        return `<tr><td colspan="7" class="p-8 text-center text-slate-400">Bu sekmede kayıtlı iş emri bulunamadı.</td></tr>`;

    }

    return list.map(wo => `

        <tr class="hover:bg-sky-50/50 transition">

            <td class="py-3 px-4 font-mono font-bold text-sky-700">

                <a href="javascript:void(0)" onclick="navigateTo('work-order-details', {id: '${wo.id}', tab: 'inspections'})" class="hover:underline">

                    ${wo.work_order_no}

                </a>

            </td>

            <td class="py-3 px-4 font-bold text-slate-800">${wo.customer_name}</td>

            <td class="py-3 px-4 text-slate-600">${wo.customer_address || '-'}</td>

            <td class="py-3 px-4 font-mono text-slate-600">${wo.start_date || '-'}</td>

            <td class="py-3 px-4 text-slate-600">${wo.assigned_to || 'Ali Şamil Aytekin'}</td>

            <td class="py-3 px-4">

                <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${wo.is_open ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}">

                    ${wo.is_open ? 'Açık' : 'Kapanmış'}

                </span>

            </td>

            <td class="py-3 px-4 text-right space-x-1 whitespace-nowrap">

                <button onclick="navigateTo('work-order-details', {id: '${wo.id}', tab: 'info'})" class="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-semibold">

                    Detaylar

                </button>

                <button onclick="navigateTo('work-order-details', {id: '${wo.id}', tab: 'inspections'})" class="px-2.5 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded font-semibold">

                    <i class="fa-solid fa-list-check mr-1"></i>Muayeneler & Raporlar

                </button>

            </td>

        </tr>

    `).join('');

}



function filterWorkOrdersTable() {

    const q = (document.getElementById('woSearchInput')?.value || '').toLowerCase();

    const filtered = AppState.workOrdersCache.filter(w =>

        (w.work_order_no || '').toLowerCase().includes(q) ||

        (w.customer_name || '').toLowerCase().includes(q) ||

        (w.customer_address || '').toLowerCase().includes(q) ||

        (w.proposal_no || '').toLowerCase().includes(q)

    );

    const tbody = document.getElementById('woTableBody');

    if (tbody) tbody.innerHTML = renderWorkOrderRows(filtered);

}



function openNewWorkOrderModal() {

    const _curUser = (typeof AuthManager !== 'undefined' && AuthManager.getCurrentUser()) || null;

    if (_curUser && _curUser.isCloudManaged) {

        showToast('Yeni iş emirleri yalnızca firma yöneticisi web panelinden oluşturulabilir.', 'warning');

        return;

    }

    openModal(

        '<i class="fa-solid fa-folder-plus mr-2 text-sky-400"></i>Yeni İş Emri Oluştur',

        `<div class="space-y-3 text-xs">

            <div class="grid grid-cols-2 gap-3">

                <div>

                    <label class="block font-semibold text-slate-700 mb-1">İş Emri Kodu</label>

                    <input type="text" id="newWoNo" value="${(typeof CompanySettingsManager !== 'undefined' ? CompanySettingsManager.getSettings().reportNoPrefix : 'ENL-') || 'ENL-'}${new Date().toISOString().slice(2,10).replace(/-/g,'')}-${Math.floor(100+Math.random()*900)}" class="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono">

                </div>

                <div>

                    <label class="block font-semibold text-slate-700 mb-1">Teklif No</label>

                    <input type="text" id="newWoProposal" value="${(typeof CompanySettingsManager !== 'undefined' ? CompanySettingsManager.getSettings().reportNoPrefix : 'ENL-') || 'ENL-'}TKL-2026-${Math.floor(100+Math.random()*900)}" class="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono">

                </div>

            </div>

            <div>

                <label class="block font-semibold text-slate-700 mb-1">Müşteri Firma Ünvanı</label>

                <input type="text" id="newWoCustomer" placeholder="" class="w-full border border-slate-300 rounded-lg px-3 py-2">

            </div>

            <div class="grid grid-cols-2 gap-3">

                <div>

                    <label class="block font-semibold text-slate-700 mb-1">Şube / Tesis Adı</label>

                    <input type="text" id="newWoBranch" placeholder="" class="w-full border border-slate-300 rounded-lg px-3 py-2">

                </div>

                <div>

                    <label class="block font-semibold text-slate-700 mb-1">Muayene Adresi</label>

                    <input type="text" id="newWoAddress" placeholder="Kurtuluş Mah. Fatih Cad..." class="w-full border border-slate-300 rounded-lg px-3 py-2">

                </div>

            </div>

        </div>`,

        `<button onclick="closeModal()" class="px-4 py-2 rounded-lg bg-slate-200 text-slate-700 font-semibold text-xs">İptal</button>

         <button onclick="submitNewWorkOrder()" class="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs">İş Emrini Oluştur ve Aç</button>`

    );

}



async function submitNewWorkOrder() {

    const payload = {

        code: document.getElementById('newWoNo').value.trim(),

        proposal_no: document.getElementById('newWoProposal').value.trim(),

        company_name: document.getElementById('newWoCustomer').value.trim() || 'YENİ MÜŞTERİ FİRMA A.Ş.',

        company_branch: document.getElementById('newWoBranch').value.trim() || 'Merkez Tesis',

        company_address: document.getElementById('newWoAddress').value.trim() || 'Saha Adresi'

    };

    const res = await fetch('/api/work-orders', {

        method: 'POST',

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify(payload)

    });

    const data = await res.json();

    closeModal();

    await loadInitData();

    showToast('Yeni İş Emri oluşturuldu!');

    navigateTo('work-order-details', { id: data.id, tab: 'inspections' });

}



// ============================================================================

// 3. WORK ORDER DETAILS (/Inspection/WorkOrder/Details/:id)

//    Tabs: 1. İş Emri Bilgileri | 2. Muayeneler | 3. Dosyalar

// ============================================================================



async function renderWorkOrderDetails(workOrderId) {

    const container = document.getElementById('pageContent');

    const res = await fetch(`/api/work-orders/${workOrderId}`);

    const data = await res.json();

    const wo = normalizeWorkOrder(data.workOrder || { id: workOrderId, code: `TKM-${workOrderId}` });

    let inspections = (data.inspections || []).map(normalizeInspection);



    if (String(workOrderId) === '43129') {

        const teknosaItems = inspections.filter(i => (i.customer_name || '').includes('TEKNOSA') || Number(i.id) >= 500000);

        if (teknosaItems.length > 0) inspections = teknosaItems;

    }



    AppState.currentWorkOrder = wo;

    AppState.inspectionsCache = inspections;



    const suitableCount = inspections.filter(i => (i.result_status || 'UYGUN') === 'UYGUN').length;
    const defectCountTotal = inspections.length - suitableCount;

    container.innerHTML = `

        <div class="max-w-2xl mx-auto space-y-3 pb-8">

            <!-- HEADER (SWISS PRECISION) -->

            <div class="card-craft-white p-3 flex items-center justify-between gap-2.5">

                <div class="flex items-center gap-2.5 min-w-0 flex-1">

                    <button onclick="navigateTo('home')" class="h-9 px-3 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 rounded-xl font-bold text-xs shrink-0 transition border border-slate-200 flex items-center gap-1.5">

                        <i class="fa-solid fa-arrow-left text-[11px]"></i>
                        <span>Geri</span>

                    </button>

                    <div class="min-w-0 flex-1">

                        <h1 class="font-bold text-slate-900 text-sm sm:text-base truncate leading-tight">${escapeHtml(wo.customer_name)}</h1>

                        ${wo.customer_branch ? `<div class="text-xs text-slate-500 truncate mt-0.5">${escapeHtml(wo.customer_branch)}</div>` : ''}

                    </div>

                </div>

            </div>



            <!-- SAHA NOTU (KOMPAKT BUTON) -->

            <button type="button" onclick="openWorkOrderFieldNotesModal('${wo.id}')"

                class="w-full card-craft-white card-craft-interactive px-3.5 py-2.5 flex items-center justify-between gap-2 hover:border-amber-300 text-left">

                <div class="flex items-center gap-2 min-w-0 flex-1">

                    <i class="fa-solid fa-note-sticky text-amber-500 text-xs shrink-0"></i>

                    <span class="font-bold text-xs text-slate-800 shrink-0">Saha Notu</span>

                    <span id="woFieldNotePreview_${wo.id}" class="text-xs ${wo.field_notes && wo.field_notes.trim() ? 'text-amber-800 font-medium' : 'text-slate-400'} truncate">${wo.field_notes && wo.field_notes.trim() ? escapeHtml(wo.field_notes.replace(/\n/g, ' ').trim()) : 'Not ekle...'}</span>

                </div>

                <i class="fa-solid fa-pen text-[11px] text-slate-400 shrink-0"></i>

            </button>



            <!-- RAPORLAR (FLAT SWISS LAYOUT - NO NESTED CARDS) -->

            <div class="space-y-2.5 pt-1">

                <div class="flex flex-wrap items-center justify-between gap-2 px-0.5">

                    <div class="flex items-center gap-2 flex-wrap">

                        <span class="font-extrabold text-xs text-slate-800 flex items-center gap-1.5">
                            <i class="fa-solid fa-file-lines text-sky-600"></i>
                            <span>Raporlar (${inspections.length})</span>
                        </span>

                        ${inspections.length > 0 ? `
                            <div class="flex items-center gap-1 text-[10px] font-bold tabular-nums">
                                <span class="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">${suitableCount} Uygun</span>
                                ${defectCountTotal > 0 ? `<span class="px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">${defectCountTotal} Kusurlu</span>` : ''}
                            </div>
                        ` : ''}

                    </div>

                    <div class="flex items-center gap-1.5 flex-wrap justify-end">

                        <button onclick="openPortalUploadModal('${wo.id}')" class="h-9 px-3 bg-indigo-50 hover:bg-indigo-100 active:scale-95 text-indigo-700 border border-indigo-200 font-bold text-xs rounded-xl flex items-center gap-1.5 transition" title="Raporları İnternete Yükle ve Müşteri Linki Oluştur">

                            <i class="fa-solid fa-cloud-arrow-up"></i>

                            <span>İnternete Yükle</span>

                        </button>

                        <button onclick="openAddInspectionModal('${wo.id}')" class="h-9 px-3.5 btn-craft-emerald active:scale-95 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition">

                            <i class="fa-solid fa-plus"></i>

                            <span>Rapor Ekle</span>

                        </button>

                    </div>

                </div>



                <div id="woInspectionsTableBody" class="space-y-2.5">

                    ${renderWoInspectionRows(inspections, wo.id)}

                </div>

            </div>

        </div>

    `;

}



function escapeHtml(str) {

    if (str === null || str === undefined) return '';

    return String(str)

        .replace(/&/g, '&amp;')

        .replace(/</g, '&lt;')

        .replace(/>/g, '&gt;')

        .replace(/"/g, '&quot;')

        .replace(/'/g, '&#039;');

}



function escapeForJs(str) {

    if (str === null || str === undefined) return '';

    return String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');

}



function getCleanTemplateTypeLabel(templateId, templateCode) {

    const tid = String(templateId || '');

    const code = String(templateCode || '');

    if (window.StudioTemplateManager && window.StudioTemplateManager.isStudioTemplateId(tid)) {
        const stTpl = window.StudioTemplateManager.getById(tid);
        if (stTpl && stTpl.title) {
            return `${stTpl.title} (${stTpl.version_label || 'Studio'})`;
        }
        return code ? `Studio (${code})` : 'Studio Şablonu';
    }

    if (tid === 'U2201') {
        return 'Elektrik İç Tesisatı';
    } else if (tid === 'U2202') {
        return 'Alçak Gerilim Topraklama';
    } else if (tid === 'U2205') {
        return 'Jeneratör';
    } else if (tid === '2202' || code.includes('317')) {

        return 'Alçak Gerilim Topraklama';

    } else if (tid === '2205' || code.includes('164')) {

        return 'Jeneratör';

    } else if (tid === '2201' || code.includes('318')) {

        return 'Elektrik İç Tesisatı';

    }

    const catalogList = (window.UniversalSchemaRegistry && typeof window.UniversalSchemaRegistry.getAllCatalogTemplates === 'function')
        ? window.UniversalSchemaRegistry.getAllCatalogTemplates()
        : (window.ENLAB_ALL_REPORT_TEMPLATES_BACKUP || window.ENLAB_REPORT_TEMPLATES || []);

    const tpl = catalogList.find(t => String(t.id) === tid);

    if (tpl && tpl.name) {

        let n = tpl.name;

        n = n.replace(' GÖZLE KONTROL VE TESTLERİ', '')

             .replace(' GÖZLE KONTROL VE FONKSİYON TESTLERİ', '')

             .replace(' PERİYODİK KONTROLÜ', '')

             .replace(' TESİSATI', '')

             .replace(' Muayene Raporu', '');

        return n;

    }

    return 'Periyodik Kontrol';

}



function renderWoInspectionRows(list, workOrderId) {

    if (!list.length) {

        return `<div class="p-6 text-center text-slate-500 text-xs border border-dashed border-slate-200 rounded-xl bg-slate-50/50">

            <i class="fa-solid fa-folder-open text-slate-300 text-2xl mb-2 block"></i>

            Bu klasörde henüz rapor yok.

        </div>`;

    }

    return list.map((item, idx) => {

        const isSuitable = (item.result_status || 'UYGUN') === 'UYGUN';

        const isPublished = Boolean(item.portal_report_url);

        const typeLabel = getCleanTemplateTypeLabel(item.template_id, item.template_code);

        const seqTag = `R-${String(idx + 1).padStart(2, '0')}`;

        // Kusurlu raporlar için ilk kusur özetini yerel kayıttan çek (Stitch tasarım standardı)
        let firstDefectPreview = '';
        if (!isSuitable) {
            try {
                const rawFd = localStorage.getItem(`enlab_insp_${item.id}`);
                if (rawFd) {
                    const parsedFd = JSON.parse(rawFd);
                    const defText = String(parsedFd.defects || '').trim();
                    if (defText) {
                        const firstLine = defText.split('\n').map(l => l.replace(/^[•\-*\s]+/, '').trim()).find(Boolean);
                        if (firstLine) firstDefectPreview = firstLine;
                    } else if (parsedFd.itemDefectSelections) {
                        const firstSel = Object.values(parsedFd.itemDefectSelections).find(s => s && s.sentence);
                        if (firstSel) firstDefectPreview = firstSel.sentence;
                    }
                }
            } catch (e) {}
        }

        return `

        <div class="card-craft-white p-3.5 transition space-y-2.5 hover:border-slate-300 ${!isSuitable ? 'border-l-4 border-l-rose-600' : ''}">

            <!-- TIER 1: REPORT TITLE & STATUS (TAPPING OPENS EDITOR DIRECTLY) -->

            <div onclick="navigateTo('inspection-complete', {id: '${item.id}', templateId: '${item.template_id}'})" class="cursor-pointer">

                <div class="flex items-start justify-between gap-2">

                    <div class="flex items-center gap-2 min-w-0 flex-1">

                        <span class="px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-600 font-mono text-[10px] font-bold shrink-0 tabular-nums">${seqTag}</span>

                        <div class="font-bold text-slate-900 text-sm tracking-tight leading-snug truncate">

                            ${escapeHtml(item.equipment_name || 'İsimsiz Pano / Ekipman')}

                        </div>

                    </div>

                    <div class="flex items-center gap-1.5 shrink-0">

                        ${isPublished ? `<span class="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200" title="Doğrulama: ${escapeHtml(item.portal_verify_code || '')}"><i class="fa-solid fa-globe text-[9px]"></i>Yayında</span>` : ''}

                        <span class="inline-flex items-center gap-1 text-[11px] font-bold ${isSuitable ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-white bg-rose-600 border-rose-600'} px-2 py-0.5 rounded-md border tabular-nums">

                            <span class="w-1.5 h-1.5 rounded-full ${isSuitable ? 'bg-emerald-500' : 'bg-white'}"></span>

                            ${escapeHtml(item.result_status || 'UYGUN')}${(!isSuitable && item.defect_count > 0) ? ` (${item.defect_count})` : ''}

                        </span>

                    </div>

                </div>

                <div class="flex items-center gap-1.5 text-xs text-slate-500 mt-1.5 flex-wrap font-medium">

                    <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[11px]">${typeLabel}</span>

                    ${item.location ? `<span class="text-slate-300">•</span><span class="text-slate-600">${escapeHtml(item.location)}</span>` : ''}

                    ${item.serial_no ? `<span class="text-slate-300">•</span><span class="text-slate-500 font-mono text-[11px]">${escapeHtml(item.serial_no)}</span>` : ''}

                </div>

                ${firstDefectPreview ? `
                    <div class="mt-2 px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-semibold flex items-center gap-1.5">
                        <i class="fa-solid fa-triangle-exclamation text-rose-600 text-[10px] shrink-0"></i>
                        <span class="truncate">${escapeHtml(firstDefectPreview)}</span>
                    </div>
                ` : ''}

            </div>



            <!-- TIER 2: UNIFORM TACTILE ACTION BAR -->

            <div class="flex flex-wrap items-center justify-between gap-1.5 pt-2.5 border-t border-slate-100">

                <div class="flex items-center gap-1.5 flex-wrap flex-1 min-w-0">

                    <button onclick="navigateTo('inspection-complete', {id: '${item.id}', templateId: '${item.template_id}'})"

                        class="h-9 px-3 bg-sky-600 hover:bg-sky-500 active:scale-95 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition shadow-2xs">

                        <i class="fa-solid fa-pen-to-square text-[11px]"></i>

                        <span>Doldur</span>

                    </button>

                    <button onclick="quickPreviewReportFromList('${item.id}')"

                        class="h-9 px-3 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-800 font-bold rounded-xl text-xs flex items-center gap-1.5 transition border border-slate-200">

                        <i class="fa-solid fa-file-pdf text-amber-600 text-[11px]"></i>

                        <span>PDF</span>

                    </button>

                    <button onclick="openPortalUploadModal('${workOrderId}', ['${item.id}'])"

                        class="h-9 px-2.5 ${isPublished ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'} active:scale-95 font-bold rounded-xl text-xs flex items-center gap-1.5 transition border" title="${isPublished ? 'Raporu İnternette Güncelle' : 'İnternete Yükle'}">

                        <i class="fa-solid fa-cloud-arrow-up text-[11px] ${isPublished ? 'text-indigo-600' : 'text-sky-600'}"></i>

                        <span>${isPublished ? 'Güncelle' : 'Yükle'}</span>

                    </button>

                </div>

                <div class="flex items-center gap-1 shrink-0">

                    <button onclick="cloneInspectionReport('${item.id}', '${workOrderId}')"

                        class="h-9 px-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 active:scale-95 rounded-xl border border-slate-200 flex items-center gap-1 transition" title="Temiz Kopya / Panoyu Çoğalt">

                        <i class="fa-solid fa-clone text-[11px]"></i>
                        <span>Çoğalt</span>

                    </button>

                    <button onclick="event.stopPropagation(); openRenameInspectionModal('${item.id}', '${escapeForJs(item.equipment_name || '')}', '${workOrderId}')"

                        class="w-9 h-9 flex items-center justify-center text-slate-500 hover:text-sky-600 hover:bg-slate-100 active:scale-90 rounded-xl transition" title="Pano İsmini Düzenle">

                        <i class="fa-solid fa-pen text-xs"></i>

                    </button>

                    <button onclick="event.stopPropagation(); deleteInspectionItem('${item.id}', '${workOrderId}', '${escapeForJs(item.equipment_name || 'Muayene Raporu')}')"

                        class="w-9 h-9 flex items-center justify-center text-rose-500 hover:text-rose-700 hover:bg-rose-50 active:scale-90 rounded-xl transition" title="Raporu Sil">

                        <i class="fa-solid fa-trash-can text-xs"></i>

                    </button>

                </div>

            </div>

        </div>

        `;

    }).join('');

}



function openRenameInspectionModal(inspectionId, currentName, workOrderId) {

    openModal(

        '<i class="fa-solid fa-pen-to-square mr-2 text-sky-500"></i>Ekipman Adını Düzenle',

        `<div class="space-y-3 text-xs">

            <div>

                <label class="block font-bold text-slate-800 mb-1">Ekipman Adı <span class="text-rose-500">*</span></label>

                <input type="text" id="renameInspectionInput" value="${escapeHtml(currentName || '')}"

                    placeholder="Örn: ADP, TDP-1, Jeneratör-1..."

                    class="w-full border-2 border-slate-300 focus:border-sky-500 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none">

            </div>

        </div>`,

        `<button onclick="closeModal()" class="px-3 py-2 rounded-lg bg-slate-200 text-slate-700 font-bold text-xs">İptal</button>

         <button onclick="submitRenameInspection('${inspectionId}', '${workOrderId}')" class="px-4 py-2 rounded-lg bg-sky-600 text-white font-bold text-xs">Kaydet</button>`

    );

    setTimeout(() => {

        const inp = document.getElementById('renameInspectionInput');

        if (inp) { inp.focus(); inp.select(); }

    }, 120);

}



async function submitRenameInspection(inspectionId, workOrderId) {

    const input = document.getElementById('renameInspectionInput');

    const newName = (input?.value || '').trim();

    if (!newName) {

        showToast('Lütfen geçerli bir pano veya ekipman adı yazın (Örn: ADP, TDP-1)!', 'warning');

        if (input) input.focus();

        return;

    }



    const item = AppState.inspectionsCache.find(x => String(x.id) === String(inspectionId));

    if (item) item.equipment_name = newName;



    if (AppState.currentInspection && String(AppState.currentInspection.id) === String(inspectionId)) {

        AppState.currentInspection.equipment_name = newName;

        if (AppState.currentFormData) {

            if (!AppState.currentFormData.companyInfo) AppState.currentFormData.companyInfo = {};

            AppState.currentFormData.companyInfo.equipmentName = newName;

        }

    }



    try {

        await fetch(`/api/inspections/${inspectionId}`, {

            method: 'POST',

            headers: { 'Content-Type': 'application/json' },

            body: JSON.stringify({ equipment_name: newName })

        });

    } catch (e) {

        console.error(e);

    }



    closeModal();

    showToast(`Pano adı "${newName}" olarak güncellendi`);

    await loadInitData();

    if (workOrderId && (AppState.currentPage === 'work-order-details' || AppState.currentRoute === 'work-order-details')) {

        renderWorkOrderDetails(workOrderId, 'inspections');

    } else if (AppState.currentPage === 'inspection-complete') {

        paintInspectionEditorUI();

    }

}



async function quickPreviewReportFromList(inspectionId) {

    await renderInspectionEditor(inspectionId);

    setTimeout(() => printOfficialReport(false), 80);

}



function filterWoInspections() {

    const q = (document.getElementById('woInspFilterInput')?.value || '').toLowerCase();

    const filtered = AppState.inspectionsCache.filter(i =>

        (i.equipment_name || '').toLowerCase().includes(q) ||

        (i.report_no || '').toLowerCase().includes(q)

    );

    const tbody = document.getElementById('woInspectionsTableBody');

    if (tbody && AppState.currentWorkOrder) {

        tbody.innerHTML = renderWoInspectionRows(filtered, AppState.currentWorkOrder.id);

    }

}



function openStartInspectionModal(inspectionId) {

    const item = AppState.inspectionsCache.find(x => String(x.id) === String(inspectionId)) || {

        id: inspectionId,

        equipment_name: 'Muayene Kalemi',

        template_id: '2201'

    };



    const optionsHtml = (window.ENLAB_REPORT_TEMPLATES || []).map(t => `

        <option value="${t.id}" ${String(t.id) === String(item.template_id) ? 'selected' : ''}>

            ${t.code} - ${t.name} (${t.category})

        </option>

    `).join('');



    openModal(

        '<i class="fa-solid fa-play-circle mr-2 text-amber-400"></i>Muayene İşlemine Başla',

        `<div class="space-y-4 text-xs">

            <div class="p-3 bg-slate-50 rounded-lg border border-slate-200">

                <div class="text-slate-500">Seçili Ekipman / Muayene Kalemi:</div>

                <div class="font-bold text-slate-900 text-sm mt-0.5">${item.equipment_name}</div>

                <div class="text-slate-500 font-mono mt-0.5">Rapor No: ${item.report_no || 'Otomatik Atanacak'}</div>

            </div>

            <div>

                <label class="block font-bold text-slate-700 mb-1.5">Rapor Şablonu</label>

                <select id="startModalTemplateSelect" class="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-xs font-semibold bg-white focus:border-sky-500 focus:outline-none">

                    ${optionsHtml}

                </select>

            </div>

        </div>`,

        `<button onclick="closeModal()" class="px-4 py-2 rounded-lg bg-slate-200 text-slate-700 font-semibold text-xs">İptal</button>

         <button onclick="const tid = document.getElementById('startModalTemplateSelect').value; closeModal(); navigateTo('inspection-complete', {id: '${item.id}', templateId: tid});"

            class="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-xs">

            <i class="fa-solid fa-arrow-right mr-1"></i> Başla ve Raporu Aç

         </button>`

    );

}



window.setQuickInspEqName = function(val) {

    const inp = document.getElementById('newInspEqName');

    if (inp) {

        inp.value = val;

        inp.classList.remove('border-rose-500', 'ring-2', 'ring-rose-200');

        inp.focus();

        const box = document.getElementById('quickInspBox');
        if (box) box.style.display = 'none';

    }

};

