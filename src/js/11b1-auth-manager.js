// ============================================================================
// HIZLI RAPOR - 11B1-AUTH-MANAGER.JS
// Açıklama: Kullanıcı Hesapları, Kimlik Yönetimi ve Oturum Arayüzü (Offline-First)
// ============================================================================


// ============================================================================

// 14. ENLAB KULLANICI HESAP, ŞİFRE & KİMLİK YÖNETİM SİSTEMİ (OFFLINE-FIRST)

// ============================================================================



const AuthManager = {

    STORAGE_USERS_KEY: 'enlab_user_accounts_v1',

    STORAGE_SESSION_KEY: 'enlab_current_user_id',

    // Offline-uyumlu senkron SHA-256 (WebView file:// ortamında WebCrypto kısıtına takılmaz)
    _sha256Hex(str) {
        const bytes = typeof TextEncoder !== 'undefined'
            ? Array.from(new TextEncoder().encode(String(str || '')))
            : Array.from(unescape(encodeURIComponent(String(str || ''))), c => c.charCodeAt(0));
        const K = [
            0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
            0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
            0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
            0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
            0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
            0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
            0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
            0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
        ];
        let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
        const bitLen = bytes.length * 8;
        bytes.push(0x80);
        while ((bytes.length % 64) !== 56) bytes.push(0);
        for (let i = 7; i >= 0; i--) bytes.push(Math.floor(bitLen / Math.pow(2, i * 8)) & 0xff);
        const rotr = (n, x) => (x >>> n) | (x << (32 - n));
        const W = new Uint32Array(64);
        for (let off = 0; off < bytes.length; off += 64) {
            for (let i = 0; i < 16; i++) {
                W[i] = ((bytes[off + i*4] << 24) | (bytes[off + i*4 + 1] << 16) | (bytes[off + i*4 + 2] << 8) | bytes[off + i*4 + 3]) >>> 0;
            }
            for (let i = 16; i < 64; i++) {
                const s0 = rotr(7, W[i-15]) ^ rotr(18, W[i-15]) ^ (W[i-15] >>> 3);
                const s1 = rotr(17, W[i-2]) ^ rotr(19, W[i-2]) ^ (W[i-2] >>> 10);
                W[i] = (W[i-16] + s0 + W[i-7] + s1) >>> 0;
            }
            let [a, b, c, d, e, f, g, h] = H;
            for (let i = 0; i < 64; i++) {
                const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
                const ch = (e & f) ^ ((~e) & g);
                const t1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
                const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
                const maj = (a & b) ^ (a & c) ^ (b & c);
                const t2 = (S0 + maj) >>> 0;
                h = g; g = f; f = e; e = (d + t1) >>> 0;
                d = c; c = b; b = a; a = (t1 + t2) >>> 0;
            }
            H = [
                (H[0] + a) >>> 0, (H[1] + b) >>> 0, (H[2] + c) >>> 0, (H[3] + d) >>> 0,
                (H[4] + e) >>> 0, (H[5] + f) >>> 0, (H[6] + g) >>> 0, (H[7] + h) >>> 0
            ];
        }
        return H.map(x => x.toString(16).padStart(8, '0')).join('');
    },

    hashPassword(plain) {
        const clean = String(plain || '').trim();
        if (!clean) return '';
        let salt = '';
        if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
            const buf = new Uint8Array(8);
            crypto.getRandomValues(buf);
            salt = Array.from(buf, b => b.toString(16).padStart(2, '0')).join('');
        } else {
            salt = (Date.now().toString(16) + Math.random().toString(16).slice(2)).slice(0, 16);
        }
        return `sha256$${salt}$${this._sha256Hex(`${salt}:${clean}`)}`;
    },

    verifyPassword(user, enteredPlain) {
        if (!user) return false;
        const entered = String(enteredPlain || '').trim();
        if (!entered) return false;
        const storedHash = String(user.passwordHash || '').trim();
        if (storedHash.startsWith('sha256$')) {
            const parts = storedHash.split('$');
            if (parts.length === 3) {
                const expected = this._sha256Hex(`${parts[1]}:${entered}`);
                if (expected.length !== parts[2].length) return false;
                let diff = 0;
                for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ parts[2].charCodeAt(i);
                return diff === 0;
            }
        }
        // Eski düz-metin hesaplar için geriye dönük uyumluluk
        const legacyPlain = String(user.password || '').trim();
        return Boolean(legacyPlain) && legacyPlain === entered;
    },



    getUsers() {

        try {

            const raw = localStorage.getItem(this.STORAGE_USERS_KEY);

            if (raw) {

                const list = JSON.parse(raw);

                if (Array.isArray(list)) return list;

            }

        } catch (e) {}

        return [];

    },



    saveUsers(users) {

        try {

            localStorage.setItem(this.STORAGE_USERS_KEY, JSON.stringify(users));

        } catch (e) {}

    },

    setSessionUserId(userId) {

        try {

            localStorage.setItem(this.STORAGE_SESSION_KEY, userId);

        } catch (e) {}

    },



    getCurrentUser() {

        const users = this.getUsers();

        const curId = localStorage.getItem(this.STORAGE_SESSION_KEY);

        if (curId) {

            const found = users.find(u => String(u.id) === String(curId));

            if (found) return found;

        }

        return null;

    },



    ensureDefaultLocalUser() {

        const existing = this.getCurrentUser();

        if (existing) return existing;

        const users = this.getUsers();

        if (users.length > 0) {

            this.setSessionUserId(users[0].id);

            if (typeof updateHeaderUserWidget === 'function') updateHeaderUserWidget();

            return users[0];

        }

        const defaultUser = {

            id: 'usr_local_default',

            username: 'saha',

            fullName: 'Saha Mühendisi',

            title: 'Elektrik Mühendisi',

            ministryRegNo: '',

            diplomaNoDate: '',

            emoNo: '',

            isAutoLocal: true,

            createdAt: new Date().toISOString()

        };

        users.push(defaultUser);

        this.saveUsers(users);

        this.setSessionUserId(defaultUser.id);

        if (typeof updateHeaderUserWidget === 'function') updateHeaderUserWidget();

        return defaultUser;

    },



    upsertCloudUser(data) {

        const users = this.getUsers();

        const cloudId = String(data.cloudId || data.id || '').trim();

        const uname = String(data.username || '').trim();

        const localId = 'cloud_' + cloudId;

        const idx = users.findIndex(u =>
            (cloudId && String(u.cloudId) === cloudId)
            || String(u.id) === localId
            || (uname && String(u.username || '').trim().toLowerCase() === uname.toLowerCase())
        );

        const existing = idx >= 0 ? users[idx] : {};

        const record = {

            id: localId,

            cloudId,

            tenantId: String(data.tenantId || existing.tenantId || ''),

            tenantName: String(data.tenantName || existing.tenantName || ''),

            username: uname || existing.username || '',

            passwordHash: (data.password !== null && data.password !== undefined && String(data.password).trim() !== '')
                ? this.hashPassword(String(data.password).trim())
                : (existing.passwordHash || (existing.password ? this.hashPassword(existing.password) : '')),

            role: String(data.role || existing.role || 'inspector'),

            fullName: String(data.fullName || existing.fullName || uname).trim(),

            title: String(data.title || existing.title || 'Elektrik Mühendisi').trim(),

            ministryRegNo: String(data.ministryRegNo !== undefined ? data.ministryRegNo : (existing.ministryRegNo || '')).trim(),

            diplomaNoDate: String(data.diplomaNoDate !== undefined ? data.diplomaNoDate : (existing.diplomaNoDate || '')).trim(),

            emoNo: String(data.emoNo !== undefined ? data.emoNo : (existing.emoNo || '')).trim(),

            cloudToken: data.cloudToken || existing.cloudToken || '',

            isCloudManaged: true,

            lastSyncedAt: data.lastSyncedAt || new Date().toISOString(),

            createdAt: existing.createdAt || new Date().toISOString()

        };

        if (idx >= 0) {

            users[idx] = record;

        } else {

            users.push(record);

        }

        this.saveUsers(users);

        this.setSessionUserId(record.id);

        if (typeof updateHeaderUserWidget === 'function') updateHeaderUserWidget();

        return record;

    },



    login(username, password) {

        const users = this.getUsers();

        const uTrim = String(username || '').trim().toLowerCase();

        const pTrim = String(password || '').trim();



        const user = users.find(u => 

            u.username.trim().toLowerCase() === uTrim && 

            this.verifyPassword(u, pTrim)

        );



        if (user) {

            // Eski düz-metin parolayı otomatik olarak tuzlu SHA-256 özetine yükselt
            if (user.password && !user.passwordHash) {
                user.passwordHash = this.hashPassword(pTrim);
                delete user.password;
                this.saveUsers(users);
            }

            this.setSessionUserId(user.id);

            updateHeaderUserWidget();

            return { success: true, user };

        }

        return { success: false, message: 'Kullanıcı adı veya şifre hatalı!' };

    },



    register(data) {

        const users = this.getUsers();

        const uTrim = String(data.username || '').trim().toLowerCase();



        if (!data.fullName || !data.username || !data.password) {

            return { success: false, message: 'Lütfen Ad Soyad, Kullanıcı Adı ve Şifre alanlarını doldurun.' };

        }



        const exists = users.find(u => u.username.trim().toLowerCase() === uTrim);

        if (exists) {

            return { success: false, message: 'Bu kullanıcı adı zaten kullanılmaktadır!' };

        }



        const newUser = {

            id: 'usr_' + Date.now(),

            username: String(data.username).trim(),

            passwordHash: this.hashPassword(String(data.password).trim()),

            fullName: String(data.fullName).trim(),

            title: String(data.title || 'Elektrik Mühendisi').trim(),

            ministryRegNo: String(data.ministryRegNo || '').trim(),

            diplomaNoDate: String(data.diplomaNoDate || '').trim(),

            emoNo: String(data.emoNo || '').trim(),

            createdAt: new Date().toISOString()

        };



        users.push(newUser);

        this.saveUsers(users);

        this.setSessionUserId(newUser.id);

        updateHeaderUserWidget();

        return { success: true, user: newUser };

    },



    updateProfile(userId, fields) {

        const users = this.getUsers();

        const idx = users.findIndex(u => String(u.id) === String(userId));

        if (idx >= 0) {

            const safeFields = Object.assign({}, fields);
            if (safeFields.password !== undefined) {
                const newPass = String(safeFields.password || '').trim();
                if (newPass) {
                    safeFields.passwordHash = this.hashPassword(newPass);
                }
                delete safeFields.password;
                delete users[idx].password;
            }
            Object.assign(users[idx], safeFields);

            this.saveUsers(users);

            updateHeaderUserWidget();

            return { success: true, user: users[idx] };

        }

        return { success: false, message: 'Kullanıcı bulunamadı.' };

    },



    logout() {

        localStorage.removeItem(this.STORAGE_SESSION_KEY);

        updateHeaderUserWidget();

        const dock = document.getElementById('bottomActionDock');

        if (dock) dock.classList.add('hidden');

        renderAuthScreen('login');

        showToast('Oturum kapatıldı.');

    }

};



function updateHeaderUserWidget() {

    const el = document.getElementById('headerUserWidget');

    if (!el) return;

    const cur = AuthManager.getCurrentUser();

    if (cur) {

        const isSettings = AppState.currentRoute === 'settings';
        const inSettingsSub = Boolean(isSettings && AppState.settingsSection);

        el.innerHTML = `

            <button onclick="${inSettingsSub ? 'openSettingsSection(null)' : `navigateTo('${isSettings ? 'home' : 'settings'}')`}"

                class="h-7 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200/80 active:scale-95 text-slate-700 border border-slate-200/80 text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer"

                title="${inSettingsSub ? 'Ayarlar Menüsüne Dön' : (isSettings ? 'Ana Sayfaya Dön' : 'Uygulama, Şirket ve Rapor Ayarları')}">

                <i class="fa-solid ${isSettings ? 'fa-arrow-left text-slate-600' : 'fa-gear text-slate-500'} text-[11px]"></i>

                <span>${isSettings ? 'Geri' : 'Ayarlar'}</span>

            </button>

        `;

    } else {

        el.innerHTML = `

            <button onclick="renderAuthScreen('login')" class="h-7 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 active:scale-95 text-white text-[11px] font-semibold flex items-center gap-1 transition">

                <i class="fa-solid fa-right-to-bracket text-[10px]"></i>

                <span>Giriş</span>

            </button>

        `;

    }

}



function renderAuthScreen(activeTab = 'login') {

    const container = document.getElementById('pageContent');

    if (!container) return;

    container.scrollTop = 0;



    const dock = document.getElementById('bottomActionDock');

    if (dock) dock.classList.add('hidden');

    const gh = document.getElementById('appGlobalHeader');
    const eh = document.getElementById('editorTopHeader');
    if (gh) gh.classList.remove('hidden');
    if (eh) eh.classList.add('hidden');



    const users = AuthManager.getUsers();



    container.innerHTML = `

        <div class="max-w-md mx-auto my-4 sm:my-8 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden modal-sheet-animate">

            <!-- BRAND HEADER -->

            <div class="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-4 text-center flex items-center justify-center gap-3">

                <div class="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-amber-400 text-slate-950 text-lg font-black shadow-md shrink-0">

                    <i class="fa-solid fa-bolt"></i>

                </div>

                <h1 class="font-black text-base tracking-tight">Personel Girişi</h1>

            </div>



            <!-- FORM AREA -->

            <div class="p-4 space-y-4">

                ${renderLoginFormHtml(users)}

            </div>

        </div>

    `;

}



function renderLoginFormHtml(users) {

    return `

        <div class="space-y-3.5 text-xs">

            ${users.length > 0 ? `

                <div>

                    <label class="block font-bold text-slate-700 mb-1">Cihazdaki Kayıtlı Hesaplar</label>

                    <div class="grid grid-cols-1 gap-1.5 max-h-36 overflow-y-auto p-1 border border-slate-200 rounded-xl bg-slate-50">

                        ${users.map(u => `

                            <button type="button" onclick="selectQuickUser('${escapeForJs(u.username)}')"

                                class="p-2 rounded-lg bg-white border border-slate-200 hover:border-sky-500 text-left flex items-center justify-between transition active:scale-98">

                                <div class="min-w-0">

                                    <div class="font-bold text-slate-900 truncate">${escapeHtml(u.fullName)}</div>

                                    <div class="text-[10px] text-slate-500 truncate">${escapeHtml(u.tenantName || u.title || 'Mühendis')}</div>

                                </div>

                                <span class="text-[10px] text-sky-700 font-mono font-bold bg-sky-50 px-1.5 py-0.5 rounded">@${escapeHtml(u.username)}</span>

                            </button>

                        `).join('')}

                    </div>

                </div>

            ` : ''}



            <div>

                <label class="block font-bold text-slate-700 mb-1">Kullanıcı Adı</label>

                <input type="text" id="loginUsername" placeholder="Kullanıcı adı"

                    class="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold focus:border-sky-500 focus:outline-none bg-white">

            </div>



            <div>

                <label class="block font-bold text-slate-700 mb-1">Şifre</label>

                <div class="relative">

                    <input type="password" id="loginPassword" placeholder="••••••••"

                        onkeydown="if(event.key==='Enter') handleLoginSubmit()"

                        class="w-full border border-slate-300 rounded-xl px-3 py-2 pr-10 text-xs font-semibold focus:border-sky-500 focus:outline-none bg-white">

                    <button type="button" onclick="togglePasswordVisibility('loginPassword', this)"

                        class="absolute right-3 top-2 text-slate-400 hover:text-slate-600 p-0.5 text-xs">

                        <i class="fa-solid fa-eye"></i>

                    </button>

                </div>

            </div>



            <div id="loginSyncStatus" class="hidden p-2.5 rounded-xl text-[11px] font-semibold"></div>



            <button type="button" id="loginSubmitBtn" onclick="handleLoginSubmit()"

                class="w-full py-3 bg-sky-600 hover:bg-sky-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5">

                <i class="fa-solid fa-right-to-bracket"></i>

                <span>Giriş Yap</span>

            </button>

        </div>

    `;

}



function renderRegisterFormHtml() {

    return `

        <div class="space-y-3 text-xs">

            <div>

                <label class="block font-bold text-slate-700 mb-0.5">Adı Soyadı <span class="text-rose-500">*</span></label>

                <input type="text" id="regFullName" placeholder="Örn: Yusuf Kılıç"

                    class="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 bg-white">

            </div>



            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">

                <div>

                    <label class="block font-bold text-slate-700 mb-0.5">Meslek / Unvan</label>

                    <select id="regTitle" class="w-full border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-semibold bg-white">

                        <option value="Elektrik Mühendisi">Elektrik Mühendisi</option>

                        <option value="Elektrik-Elektronik Mühendisi">Elektrik-Elektronik Mühendisi</option>

                        <option value="Elektrik Teknikeri">Elektrik Teknikeri</option>

                        <option value="Teknik Öğretmen">Teknik Öğretmen</option>

                        <option value="Muayene Uzmanı">Muayene Uzmanı</option>

                    </select>

                </div>

                <div>

                    <label class="block font-bold text-slate-700 mb-0.5">Bakanlık Kayıt No</label>

                    <input type="text" id="regMinistry" placeholder="Örn: K2024119876"

                        class="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono bg-white">

                </div>

            </div>



            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">

                <div>

                    <label class="block font-bold text-slate-700 mb-0.5">Diploma No / Mezuniyet</label>

                    <input type="text" id="regDiploma" placeholder="Örn: 249538 / 28.09.2022"

                        class="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono bg-white">

                </div>

                <div>

                    <label class="block font-bold text-slate-700 mb-0.5">Oda / EMO Sicil No</label>

                    <input type="text" id="regEmo" placeholder="Örn: 64215"

                        class="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono bg-white">

                </div>

            </div>



            <div class="pt-1 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2">

                <div>

                    <label class="block font-bold text-slate-700 mb-0.5">Kullanıcı Adı <span class="text-rose-500">*</span></label>

                    <input type="text" id="regUsername" placeholder="Örn: yusuf"

                        class="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold bg-white">

                </div>

                <div>

                    <label class="block font-bold text-slate-700 mb-0.5">Şifre <span class="text-rose-500">*</span></label>

                    <input type="password" id="regPassword" placeholder="Şifrenizi belirleyin"

                        class="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold bg-white">

                </div>

            </div>



            <button type="button" onclick="handleRegisterSubmit()"

                class="w-full mt-2 py-3 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5">

                <i class="fa-solid fa-user-check"></i>

                <span>Hesabı Oluştur ve Giriş Yap</span>

            </button>

        </div>

    `;

}



function selectQuickUser(username) {

    const input = document.getElementById('loginUsername');

    if (input) {

        input.value = username;

        document.getElementById('loginPassword')?.focus();

    }

}



function togglePasswordVisibility(inputId, btn) {

    const el = document.getElementById(inputId);

    if (!el) return;

    if (el.type === 'password') {

        el.type = 'text';

        btn.innerHTML = '<i class="fa-solid fa-eye-slash"></i>';

    } else {

        el.type = 'password';

        btn.innerHTML = '<i class="fa-solid fa-eye"></i>';

    }

}



async function handleLoginSubmit() {

    const u = (document.getElementById('loginUsername')?.value || '').trim();

    const p = (document.getElementById('loginPassword')?.value || '').trim();

    if (!u || !p) return showToast('Lütfen kullanıcı adı ve şifre girin', 'warning');



    const btn = document.getElementById('loginSubmitBtn');

    const statusEl = document.getElementById('loginSyncStatus');

    const setStatus = (msg, cls) => {

        if (!statusEl) return;

        statusEl.textContent = msg;

        statusEl.className = `p-2.5 rounded-xl text-[11px] font-semibold ${cls}`;

        statusEl.classList.remove('hidden');

    };



    if (btn) {

        btn.disabled = true;

        btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i><span>Buluta bağlanılıyor...</span>';

    }

    setStatus('Firma hesabınız doğrulanıyor, cihazlarınız ve iş klasörleriniz alınıyor...', 'bg-sky-50 text-sky-800 border border-sky-200');



    try {

        if (window.CloudAppSync && typeof window.CloudAppSync.loginOnline === 'function') {

            const cloudRes = await window.CloudAppSync.loginOnline(u, p);

            if (cloudRes.success) {

                showToast(`Hoş geldiniz, ${cloudRes.user?.fullName || u}! (${cloudRes.deviceCount} cihaz, ${cloudRes.workOrderCount} iş klasörü)`);

                navigateTo('home');

                return;

            }

            if (cloudRes.authError) {

                setStatus(cloudRes.message || 'Kullanıcı adı veya şifre hatalı!', 'bg-rose-50 text-rose-800 border border-rose-200');

                showToast(cloudRes.message || 'Kullanıcı adı veya şifre hatalı!', 'error');

                return;

            }

        }



        // Yalnızca sunucuya ulaşılamadığında (çevrimdışı) daha önce giriş yapılmış yerel hesaba düş

        const res = AuthManager.login(u, p);

        if (res.success) {

            showToast(`Çevrimdışı giriş yapıldı: ${res.user.fullName}`, 'info');

            navigateTo('home');

        } else {

            const offlineMsg = 'İnternete ulaşılamadı ve bu cihazda kayıtlı çevrimdışı oturum bulunamadı. İlk girişte internet bağlantısı gereklidir.';

            setStatus(offlineMsg, 'bg-amber-50 text-amber-900 border border-amber-200');

            showToast(offlineMsg, 'error');

        }

    } finally {

        if (btn) {

            btn.disabled = false;

            btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i><span>Giriş Yap ve Cihazları / İşleri Yükle</span>';

        }

    }

}



function handleRegisterSubmit() {

    const fullName = document.getElementById('regFullName')?.value;

    const title = document.getElementById('regTitle')?.value;

    const ministryRegNo = document.getElementById('regMinistry')?.value;

    const diplomaNoDate = document.getElementById('regDiploma')?.value;

    const emoNo = document.getElementById('regEmo')?.value;

    const username = document.getElementById('regUsername')?.value;

    const password = document.getElementById('regPassword')?.value;



    const res = AuthManager.register({

        fullName, title, ministryRegNo, diplomaNoDate, emoNo, username, password

    });



    if (res.success) {

        showToast(`Hesabınız oluşturuldu! Hoş geldiniz, ${res.user.fullName}`);

        navigateTo('home');

    } else {

        showToast(res.message, 'error');

    }

}



// --- KULLANICI PROFİL DÜZENLEME & ÇIKIŞ MODALİ ---

function openUserProfileModal() {

    const user = AuthManager.getCurrentUser();

    if (!user) return renderAuthScreen('login');

    const isManaged = Boolean(user.isCloudManaged);



    openModal(

        '<i class="fa-solid fa-user-gear mr-2 text-amber-500"></i>Yetkili Muayene Personeli Profili',

        `

        <div class="space-y-3 text-xs">

            <div class="p-3 bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-xl flex items-center justify-between">

                <div class="flex items-center gap-2.5">

                    <div class="w-10 h-10 rounded-full bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center">

                        <i class="fa-solid fa-user-tie"></i>

                    </div>

                    <div>

                        <div class="font-bold text-sm">${escapeHtml(user.fullName)}</div>

                        <div class="text-[11px] text-slate-300">@${escapeHtml(user.username)} · ${escapeHtml(user.title || 'Mühendis')}</div>

                    </div>

                </div>

                <button type="button" onclick="closeModal(); AuthManager.logout();"

                    class="px-2.5 py-1.5 bg-rose-600/80 hover:bg-rose-600 active:scale-95 text-white font-bold text-[11px] rounded-lg flex items-center gap-1 transition">

                    <i class="fa-solid fa-power-off"></i>

                    <span>Çıkış Yap</span>

                </button>

            </div>



            <div>

                <label class="block font-bold text-slate-700 mb-0.5">Adı Soyadı</label>

                <input type="text" id="profFullName" value="${escapeHtml(user.fullName || '')}" ${isManaged ? 'readonly' : ''}

                    class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 ${isManaged ? 'bg-slate-100 text-slate-600' : 'bg-white'}">

            </div>



            <div class="grid grid-cols-2 gap-2">

                <div>

                    <label class="block font-bold text-slate-700 mb-0.5">Meslek / Unvan</label>

                    <input type="text" id="profTitle" value="${escapeHtml(user.title || 'Elektrik Mühendisi')}" ${isManaged ? 'readonly' : ''}

                        class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold ${isManaged ? 'bg-slate-100 text-slate-600' : 'bg-white'}">

                </div>

                <div>

                    <label class="block font-bold text-slate-700 mb-0.5">Bakanlık Kayıt No</label>

                    <input type="text" id="profMinistry" value="${escapeHtml(user.ministryRegNo || '')}" ${isManaged ? 'readonly' : ''}

                        class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono ${isManaged ? 'bg-slate-100 text-slate-600' : 'bg-white'}">

                </div>

            </div>



            <div class="grid grid-cols-2 gap-2">

                <div>

                    <label class="block font-bold text-slate-700 mb-0.5">Diploma No / Tarih</label>

                    <input type="text" id="profDiploma" value="${escapeHtml(user.diplomaNoDate || '')}" ${isManaged ? 'readonly' : ''}

                        class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono ${isManaged ? 'bg-slate-100 text-slate-600' : 'bg-white'}">

                </div>

                <div>

                    <label class="block font-bold text-slate-700 mb-0.5">EMO / Oda Sicil No</label>

                    <input type="text" id="profEmo" value="${escapeHtml(user.emoNo || '')}" ${isManaged ? 'readonly' : ''}

                        class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono ${isManaged ? 'bg-slate-100 text-slate-600' : 'bg-white'}">

                </div>

            </div>



            ${isManaged ? '' : `
            <div>

                <label class="block font-bold text-slate-700 mb-0.5">Şifre Değiştir (İsteğe Bağlı)</label>

                <input type="password" id="profPassword" value="" placeholder="Değiştirmek için yeni şifre girin (boş bırakılabilir)"

                    class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono bg-white">

            </div>
            `}

        </div>

        `,

        `

        <button onclick="closeModal()" class="px-3 py-2 bg-slate-200 text-slate-800 font-bold text-xs rounded-lg">Kapat</button>

        ${isManaged ? '' : `
        <button onclick="saveUserProfileSubmit('${user.id}')" class="px-4 py-2 bg-emerald-600 active:bg-emerald-700 text-white font-bold text-xs rounded-lg active:scale-95 shadow-sm">

            <i class="fa-solid fa-floppy-disk mr-1"></i>Bilgileri Kaydet

        </button>
        `}

        `

    );

}



function saveUserProfileSubmit(userId) {

    const fullName = document.getElementById('profFullName')?.value;

    const title = document.getElementById('profTitle')?.value;

    const ministryRegNo = document.getElementById('profMinistry')?.value;

    const diplomaNoDate = document.getElementById('profDiploma')?.value;

    const emoNo = document.getElementById('profEmo')?.value;

    const password = document.getElementById('profPassword')?.value;



    const res = AuthManager.updateProfile(userId, {

        fullName, title, ministryRegNo, diplomaNoDate, emoNo, password

    });



    if (res.success) {

        showToast('Profil ve rapor onay bilgileriniz güncellendi!');

        closeModal();

        if (AppState.currentRoute === 'inspection-complete') {

            paintInspectionEditorUI();

        }

    } else {

        showToast(res.message, 'error');

    }

}



window.AuthManager = AuthManager;

window.renderAuthScreen = renderAuthScreen;

window.handleLoginSubmit = handleLoginSubmit;

window.handleRegisterSubmit = handleRegisterSubmit;

window.selectQuickUser = selectQuickUser;

window.togglePasswordVisibility = togglePasswordVisibility;

window.openUserProfileModal = openUserProfileModal;

window.saveUserProfileSubmit = saveUserProfileSubmit;

window.updateHeaderUserWidget = updateHeaderUserWidget;



