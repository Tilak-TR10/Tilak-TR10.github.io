// Owner Authentication, RFC 6238 TOTP 2FA, Offline QR Generator & Password Management
// Note: Static sites store salted SHA-256 credentials & TOTP secret in localStorage on the owner's browser;
// live publishing to GitHub Pages remains cryptographically gated by Tilak's GitHub Personal Access Token.

(function initOwnerAuth() {
    const AUTH_CREDS_KEY = 'tr_owner_creds_v1';
    const AUTH_SESSION_KEY = 'tr_owner_session_v1';

    // Default onboarding credentials (salted SHA-256 hash; plaintext is never stored in source)
    const DEFAULT_ADMIN_USER = 'Admin';
    const DEFAULT_ADMIN_SALT = 'a5a95f46cc7ba79f0fa1d659dd4965b1';
    const DEFAULT_ADMIN_PASS_HASH = 'd99f6a367d99b8a373c0844f28532e70f18172b09fd19b64a086ccf476554aad';
    const FAILED_ATTEMPTS_KEY = 'tr_owner_auth_guard_v1';

    let pendingAuthCallback = null;
    let pendingSetupSecret = '';
    let authModalOpen = false;
    let authViewMode = 'login'; // 'login' | 'first-setup' | 'forgot'

    /* ==========================================
       CRYPTOGRAPHIC HELPERS (PBKDF2, SHA-256 & TOTP)
       ========================================== */
    function toHex(bytes) {
        return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    }

    function randomBytes(len) {
        const arr = new Uint8Array(len);
        crypto.getRandomValues(arr);
        return arr;
    }

    function constantTimeEqual(a, b) {
        if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
        let diff = 0;
        for (let i = 0; i < a.length; i += 1) {
            diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
        }
        return diff === 0;
    }

    async function hashPassword(password, saltHex) {
        const enc = new TextEncoder().encode(`${saltHex}:${password}`);
        const digest = await crypto.subtle.digest('SHA-256', enc);
        return toHex(new Uint8Array(digest));
    }

    async function derivePbkdf2Hash(password, saltHex) {
        const keyMaterial = await crypto.subtle.importKey(
            'raw',
            new TextEncoder().encode(password),
            'PBKDF2',
            false,
            ['deriveBits']
        );
        const derivedBits = await crypto.subtle.deriveBits(
            {
                name: 'PBKDF2',
                salt: new TextEncoder().encode(saltHex),
                iterations: 100000,
                hash: 'SHA-256'
            },
            keyMaterial,
            256
        );
        return toHex(new Uint8Array(derivedBits));
    }

    async function verifyStoredPassword(password, creds) {
        if (!creds || !creds.saltHex || !creds.passHash) return false;
        const candidate = creds.kdf === 'pbkdf2-100k'
            ? await derivePbkdf2Hash(password, creds.saltHex)
            : await hashPassword(password, creds.saltHex);
        return constantTimeEqual(candidate, creds.passHash);
    }

    function getLoginCooldownRemaining() {
        try {
            const raw = sessionStorage.getItem(FAILED_ATTEMPTS_KEY);
            if (!raw) return 0;
            const guard = JSON.parse(raw);
            if (guard.lockedUntil && guard.lockedUntil > Date.now()) {
                return Math.ceil((guard.lockedUntil - Date.now()) / 1000);
            }
            return 0;
        } catch {
            return 0;
        }
    }

    function recordFailedLoginAttempt() {
        try {
            const raw = sessionStorage.getItem(FAILED_ATTEMPTS_KEY);
            const guard = raw ? JSON.parse(raw) : { count: 0, lockedUntil: 0 };
            guard.count = (guard.count || 0) + 1;
            if (guard.count >= 5) {
                guard.lockedUntil = Date.now() + 30 * 1000;
                guard.count = 0;
            }
            sessionStorage.setItem(FAILED_ATTEMPTS_KEY, JSON.stringify(guard));
        } catch {
            // ignore
        }
    }

    function resetLoginAttempts() {
        sessionStorage.removeItem(FAILED_ATTEMPTS_KEY);
    }

    const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

    function generateBase32Secret(byteLen = 20) {
        const bytes = randomBytes(byteLen);
        let bits = 0;
        let value = 0;
        let out = '';
        for (const b of bytes) {
            value = (value << 8) | b;
            bits += 8;
            while (bits >= 5) {
                out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
                bits -= 5;
            }
        }
        if (bits > 0) {
            out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
        }
        return out;
    }

    function base32Decode(str) {
        const clean = str.toUpperCase().replace(/[^A-Z2-7]/g, '');
        let bits = 0;
        let value = 0;
        const out = [];
        for (const ch of clean) {
            const idx = BASE32_ALPHABET.indexOf(ch);
            if (idx === -1) continue;
            value = (value << 5) | idx;
            bits += 5;
            if (bits >= 8) {
                out.push((value >>> (bits - 8)) & 0xff);
                bits -= 8;
            }
        }
        return new Uint8Array(out);
    }

    async function computeTotpAt(secretBase32, counter) {
        const keyBytes = base32Decode(secretBase32);
        const key = await crypto.subtle.importKey(
            'raw',
            keyBytes,
            { name: 'HMAC', hash: 'SHA-1' },
            false,
            ['sign']
        );
        const buf = new ArrayBuffer(8);
        const view = new DataView(buf);
        const hi = Math.floor(counter / 0x100000000);
        const lo = counter >>> 0;
        view.setUint32(0, hi, false);
        view.setUint32(4, lo, false);

        const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, buf));
        const offset = sig[19] & 0x0f;
        const binCode =
            ((sig[offset] & 0x7f) << 24) |
            ((sig[offset + 1] & 0xff) << 16) |
            ((sig[offset + 2] & 0xff) << 8) |
            (sig[offset + 3] & 0xff);
        return String(binCode % 1000000).padStart(6, '0');
    }

    async function verifyTotp(secretBase32, codeInput) {
        const code = String(codeInput || '').replace(/\s+/g, '');
        if (!/^\d{6}$/.test(code)) return false;
        const step = Math.floor(Date.now() / 1000 / 30);
        for (let delta = -1; delta <= 1; delta += 1) {
            const expected = await computeTotpAt(secretBase32, step + delta);
            if (constantTimeEqual(expected, code)) return true;
        }
        return false;
    }

    /* ==========================================
       OFFLINE QR CODE RENDERER (ISO 18004 V5-L)
       ========================================== */
    const GF_EXP = new Uint8Array(512);
    const GF_LOG = new Uint8Array(256);
    (function initGalois() {
        let x = 1;
        for (let i = 0; i < 255; i += 1) {
            GF_EXP[i] = x;
            GF_LOG[x] = i;
            x <<= 1;
            if (x & 0x100) x ^= 0x11d;
        }
        for (let i = 255; i < 512; i += 1) {
            GF_EXP[i] = GF_EXP[i - 255];
        }
    })();

    function gfMul(a, b) {
        if (a === 0 || b === 0) return 0;
        return GF_EXP[GF_LOG[a] + GF_LOG[b]];
    }

    function rsGenerator(degree) {
        let poly = [1];
        for (let i = 0; i < degree; i += 1) {
            const next = new Array(poly.length + 1).fill(0);
            const factor = GF_EXP[i];
            for (let j = 0; j < poly.length; j += 1) {
                next[j] ^= poly[j];
                next[j + 1] ^= gfMul(poly[j], factor);
            }
            poly = next;
        }
        return poly;
    }

    function rsEncode(data, ecCount) {
        const gen = rsGenerator(ecCount);
        const msg = new Uint8Array(data.length + ecCount);
        msg.set(data, 0);
        for (let i = 0; i < data.length; i += 1) {
            const coef = msg[i];
            if (coef !== 0) {
                for (let j = 0; j < gen.length; j += 1) {
                    msg[i + j] ^= gfMul(gen[j], coef);
                }
            }
        }
        return msg.slice(data.length);
    }

    function buildQrMatrixV5L(text) {
        const bytes = new TextEncoder().encode(text);
        if (bytes.length > 106) {
            throw new Error('QR payload exceeds 106 bytes');
        }

        // 1. Encode data codewords (108 bytes total for Version 5-L)
        const bits = [];
        const pushBits = (val, count) => {
            for (let i = count - 1; i >= 0; i -= 1) {
                bits.push((val >>> i) & 1);
            }
        };

        pushBits(0b0100, 4); // Byte mode
        pushBits(bytes.length, 8);
        for (const b of bytes) pushBits(b, 8);
        const maxDataBits = 108 * 8;
        const terminator = Math.min(4, maxDataBits - bits.length);
        pushBits(0, terminator);
        while (bits.length % 8 !== 0) bits.push(0);

        const dataBytes = new Uint8Array(108);
        let idx = 0;
        for (let i = 0; i < bits.length; i += 8) {
            let b = 0;
            for (let j = 0; j < 8; j += 1) b = (b << 1) | bits[i + j];
            dataBytes[idx++] = b;
        }
        const padBytes = [0xec, 0x11];
        let pIdx = 0;
        while (idx < 108) {
            dataBytes[idx++] = padBytes[pIdx % 2];
            pIdx += 1;
        }

        const ecBytes = rsEncode(dataBytes, 26);
        const allBytes = new Uint8Array(134);
        allBytes.set(dataBytes, 0);
        allBytes.set(ecBytes, 108);

        // 2. Build 37x37 module grid
        const size = 37;
        const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
        const reserved = Array.from({ length: size }, () => new Uint8Array(size));

        const setMod = (r, c, val, isRes = true) => {
            if (r < 0 || r >= size || c < 0 || c >= size) return;
            grid[r][c] = val ? 1 : 0;
            if (isRes) reserved[r][c] = 1;
        };

        const drawFinder = (r0, c0) => {
            for (let r = -1; r <= 7; r += 1) {
                for (let c = -1; c <= 7; c += 1) {
                    const rr = r0 + r;
                    const cc = c0 + c;
                    if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
                    const inSep = r === -1 || r === 7 || c === -1 || c === 7;
                    const isDark =
                        !inSep &&
                        (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
                    setMod(rr, cc, isDark ? 1 : 0, true);
                }
            }
        };

        drawFinder(0, 0);
        drawFinder(0, size - 7);
        drawFinder(size - 7, 0);

        // Alignment pattern at (30, 30)
        for (let r = -2; r <= 2; r += 1) {
            for (let c = -2; c <= 2; c += 1) {
                const isDark = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
                setMod(30 + r, 30 + c, isDark ? 1 : 0, true);
            }
        }

        // Timing patterns
        for (let i = 8; i < size - 8; i += 1) {
            setMod(6, i, i % 2 === 0 ? 1 : 0, true);
            setMod(i, 6, i % 2 === 0 ? 1 : 0, true);
        }

        // Dark module
        setMod(4 * 5 + 9, 8, 1, true);

        // Reserve format areas
        for (let i = 0; i < 9; i += 1) {
            if (i !== 6) {
                reserved[8][i] = 1;
                reserved[i][8] = 1;
            }
        }
        for (let i = 0; i < 8; i += 1) {
            reserved[8][size - 1 - i] = 1;
            if (i < 7) reserved[size - 1 - i][8] = 1;
        }

        // 3. Place data & EC bits zig-zag
        const bitStream = [];
        for (const b of allBytes) {
            for (let i = 7; i >= 0; i -= 1) bitStream.push((b >>> i) & 1);
        }
        while (bitStream.length < 1079) bitStream.push(0);

        let bitIdx = 0;
        let up = true;
        for (let col = size - 1; col > 0; col -= 2) {
            if (col === 6) col -= 1;
            for (let rowOffset = 0; rowOffset < size; rowOffset += 1) {
                const r = up ? size - 1 - rowOffset : rowOffset;
                for (let cOff = 0; cOff < 2; cOff += 1) {
                    const c = col - cOff;
                    if (!reserved[r][c]) {
                        grid[r][c] = bitIdx < bitStream.length ? bitStream[bitIdx++] : 0;
                    }
                }
            }
            up = !up;
        }

        // 4. Evaluate 8 masks and pick best
        const maskFns = [
            (r, c) => (r + c) % 2 === 0,
            (r) => r % 2 === 0,
            (r, c) => c % 3 === 0,
            (r, c) => (r + c) % 3 === 0,
            (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
            (r, c) => ((r * c) % 2 + (r * c) % 3) === 0,
            (r, c) => (((r * c) % 2 + (r * c) % 3) % 2) === 0,
            (r, c) => (((r + c) % 2 + (r * c) % 3) % 2) === 0
        ];

        const applyFormat = (mGrid, maskId) => {
            const data = (0b01 << 3) | maskId; // Level L = 01
            let rem = data << 10;
            for (let i = 4; i >= 0; i -= 1) {
                if ((rem >>> (i + 10)) & 1) rem ^= 0x537 << i;
            }
            const fmt = ((data << 10) | rem) ^ 0x5412;

            const getBit = (b) => (fmt >>> b) & 1;
            const tlCoords = [
                [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
                [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
            ];
            for (let i = 0; i < 15; i += 1) {
                const bit = getBit(14 - i);
                mGrid[tlCoords[i][0]][tlCoords[i][1]] = bit;
                if (i < 7) {
                    mGrid[size - 1 - i][8] = bit;
                } else {
                    mGrid[8][size - 15 + i] = bit;
                }
            }
        };

        const scorePenalty = (mGrid) => {
            let score = 0;
            for (let r = 0; r < size; r += 1) {
                let run = 1;
                for (let c = 1; c < size; c += 1) {
                    if (mGrid[r][c] === mGrid[r][c - 1]) {
                        run += 1;
                        if (run === 5) score += 3;
                        else if (run > 5) score += 1;
                    } else {
                        run = 1;
                    }
                }
            }
            for (let c = 0; c < size; c += 1) {
                let run = 1;
                for (let r = 1; r < size; r += 1) {
                    if (mGrid[r][c] === mGrid[r - 1][c]) {
                        run += 1;
                        if (run === 5) score += 3;
                        else if (run > 5) score += 1;
                    } else {
                        run = 1;
                    }
                }
            }
            for (let r = 0; r < size - 1; r += 1) {
                for (let c = 0; c < size - 1; c += 1) {
                    const v = mGrid[r][c];
                    if (v === mGrid[r][c + 1] && v === mGrid[r + 1][c] && v === mGrid[r + 1][c + 1]) {
                        score += 3;
                    }
                }
            }
            return score;
        };

        let bestGrid = null;
        let bestScore = Infinity;

        for (let m = 0; m < 8; m += 1) {
            const candidate = grid.map((row, r) =>
                row.map((val, c) => (!reserved[r][c] && maskFns[m](r, c) ? val ^ 1 : val))
            );
            applyFormat(candidate, m);
            const sc = scorePenalty(candidate);
            if (sc < bestScore) {
                bestScore = sc;
                bestGrid = candidate;
            }
        }

        return bestGrid;
    }

    function escapeAttr(val) {
        return String(val == null ? '' : val)
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function renderQrToCanvas(canvas, text) {
        if (!canvas) return;
        try {
            const matrix = buildQrMatrixV5L(text);
            const quiet = 3;
            const modules = matrix.length + quiet * 2;
            const scale = 5;
            canvas.width = modules * scale;
            canvas.height = modules * scale;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#0a0e17';
            for (let r = 0; r < matrix.length; r += 1) {
                for (let c = 0; c < matrix.length; c += 1) {
                    if (matrix[r][c] === 1) {
                        ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
                    }
                }
            }
        } catch (err) {
            setAuthError(`QR error: ${err.message}`);
        }
    }

    /* ==========================================
       CREDENTIAL & SESSION STORAGE
       ========================================== */
    function getStoredCreds() {
        try {
            const raw = localStorage.getItem(AUTH_CREDS_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }

    function saveStoredCreds(creds) {
        localStorage.setItem(AUTH_CREDS_KEY, JSON.stringify(creds));
    }

    function isAuthenticated() {
        try {
            const raw = sessionStorage.getItem(AUTH_SESSION_KEY);
            if (!raw) return false;
            const session = JSON.parse(raw);
            return Boolean(session && session.loggedIn && session.expiresAt > Date.now());
        } catch {
            return false;
        }
    }

    function getSessionUsername() {
        try {
            const session = JSON.parse(sessionStorage.getItem(AUTH_SESSION_KEY) || '{}');
            return session.username || 'admin';
        } catch {
            return 'admin';
        }
    }

    function setAuthenticatedSession(username) {
        sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({
            loggedIn: true,
            username,
            expiresAt: Date.now() + 8 * 60 * 60 * 1000 // 8 hours
        }));
        syncAuthUi();
    }

    function logout() {
        sessionStorage.removeItem(AUTH_SESSION_KEY);
        sessionStorage.removeItem('tr_studio_pat_v1');
        localStorage.removeItem('tr_studio_pat_v1');
        syncAuthUi();
        if (window.PortfolioStudio?.isOpen?.()) {
            window.PortfolioStudio.close();
        }
    }

    function syncAuthUi() {
        const authed = isAuthenticated();
        document.body.classList.toggle('is-owner-logged-in', authed);
        const bar = document.getElementById('ownerAdminBar');
        const userEl = document.getElementById('ownerBarUser');
        const lockLabel = document.getElementById('ownerLockLabel');

        if (bar) bar.classList.toggle('active', authed);
        if (userEl) userEl.textContent = getSessionUsername();
        if (lockLabel) lockLabel.textContent = authed ? 'Owner Studio' : 'Owner Login';

        window.PortfolioApp?.renderAll?.();
    }

    /* ==========================================
       LOGIN / 2FA SETUP MODAL UI
       ========================================== */
    function buildTotpUri(username, secret) {
        const cleanUser = encodeURIComponent((username || DEFAULT_ADMIN_USER).slice(0, 20));
        return `otpauth://totp/TR10:${cleanUser}?secret=${secret}&issuer=TR10`;
    }

    function renderAuthModal() {
        const body = document.getElementById('authModalBody');
        const titleEl = document.getElementById('authModalTitle');
        if (!body || !titleEl) return;

        const creds = getStoredCreds();
        const isFirstSetupDone = Boolean(creds && creds.setupComplete);

        // View 1: One-time First-Login Security Setup (triggered ONLY right after default first-login verification)
        if (!isFirstSetupDone && authViewMode === 'first-setup') {
            pendingSetupSecret = generateBase32Secret(20);
            titleEl.textContent = 'First-Login Setup (New Password + 2FA)';
            body.innerHTML = `
                <form id="authSetupForm" style="display:flex;flex-direction:column;gap:0.85rem;">
                    <p class="auth-note">
                        Welcome! Since this is your first login with the default account, set your permanent password and scan the QR code in your Authenticator app (Google / Microsoft Authenticator / Authy). You will not be asked to set this up again.
                    </p>
                    <div class="studio-grid-2">
                        <div class="studio-field">
                            <label>Admin Username</label>
                            <input class="studio-input" id="setupUserInput" value="${DEFAULT_ADMIN_USER}" maxlength="20" autocomplete="off">
                        </div>
                        <div class="studio-field">
                            <label>New Password (min 8 chars)</label>
                            <input class="studio-input" type="password" id="setupPassInput" autocomplete="new-password" placeholder="Create strong password">
                        </div>
                    </div>
                    <div class="studio-field">
                        <label>Confirm New Password</label>
                        <input class="studio-input" type="password" id="setupPassConfirm" autocomplete="new-password" placeholder="Re-enter password">
                    </div>
                    <div class="qr-setup-box">
                        <canvas id="setupQrCanvas" class="qr-canvas"></canvas>
                        <div class="qr-details">
                            <div class="qr-label">Manual Authenticator Key (Base32)</div>
                            <div class="qr-secret-row">
                                <code id="setupSecretText">${pendingSetupSecret}</code>
                                <button type="button" class="btn btn-secondary btn-sm" id="copySecretBtn">Copy</button>
                            </div>
                            <div class="studio-field" style="margin-top:0.65rem;">
                                <label>Enter 6-Digit Authenticator Code to Verify</label>
                                <input class="studio-input" id="setupTotpInput" maxlength="6" inputmode="numeric" autocomplete="one-time-code" placeholder="000000">
                            </div>
                        </div>
                    </div>
                    <div class="auth-error" id="authErrorMsg"></div>
                    <div class="auth-actions">
                        <button type="submit" class="btn btn-primary" id="completeSetupBtn">Save Password &amp; Activate 2FA</button>
                    </div>
                </form>
            `;

            const userInput = document.getElementById('setupUserInput');
            const qrCanvas = document.getElementById('setupQrCanvas');
            const updateQr = () => {
                renderQrToCanvas(qrCanvas, buildTotpUri(userInput.value.trim() || DEFAULT_ADMIN_USER, pendingSetupSecret));
            };
            updateQr();
            userInput.addEventListener('input', updateQr);

            document.getElementById('copySecretBtn')?.addEventListener('click', () => {
                navigator.clipboard?.writeText(pendingSetupSecret);
                document.getElementById('copySecretBtn').textContent = 'Copied!';
            });

            document.getElementById('authSetupForm')?.addEventListener('submit', (e) => {
                e.preventDefault();
                handleCompleteSetup();
            });
            return;
        }

        // View 2: Forgot Password (ONLY asks for 2FA code + new password, never 2FA/setup again)
        if (isFirstSetupDone && authViewMode === 'forgot') {
            titleEl.textContent = 'Reset Password via 2FA';
            body.innerHTML = `
                <form id="authForgotForm" style="display:flex;flex-direction:column;gap:0.85rem;">
                    <p class="auth-note">
                        Enter your 6-digit Authenticator 2FA code to verify your identity and set a new password.
                    </p>
                    <div class="studio-field">
                        <label>Admin Username</label>
                        <input class="studio-input" id="forgotUserInput" value="${escapeAttr(creds.username)}" autocomplete="off">
                    </div>
                    <div class="studio-field">
                        <label>2FA Authenticator Code</label>
                        <input class="studio-input" id="forgotTotpInput" maxlength="6" inputmode="numeric" autocomplete="one-time-code" placeholder="6-digit code from Authenticator">
                    </div>
                    <div class="studio-grid-2">
                        <div class="studio-field">
                            <label>New Password (min 8 chars)</label>
                            <input class="studio-input" type="password" id="forgotPassInput" autocomplete="new-password" placeholder="New password">
                        </div>
                        <div class="studio-field">
                            <label>Confirm Password</label>
                            <input class="studio-input" type="password" id="forgotPassConfirm" autocomplete="new-password" placeholder="Re-enter password">
                        </div>
                    </div>
                    <div class="auth-error" id="authErrorMsg"></div>
                    <div class="auth-actions" style="justify-content:space-between;">
                        <button type="button" class="btn btn-secondary btn-sm" id="backToLoginBtn">&larr; Back to Login</button>
                        <button type="submit" class="btn btn-primary" id="forgotSubmitBtn">Verify 2FA &amp; Reset Password</button>
                    </div>
                </form>
            `;

            document.getElementById('backToLoginBtn')?.addEventListener('click', () => {
                authViewMode = 'login';
                renderAuthModal();
            });
            document.getElementById('authForgotForm')?.addEventListener('submit', (e) => {
                e.preventDefault();
                handleForgotReset();
            });
            return;
        }

        // View 3: Standard Owner Login (First time verifies default onboarding hash; after first setup uses PBKDF2 password + 2FA)
        titleEl.textContent = 'Owner Login';
        body.innerHTML = `
            <form id="authLoginForm" style="display:flex;flex-direction:column;gap:0.85rem;">
                <p class="auth-note">
                    ${isFirstSetupDone
                        ? 'Sign in with your Admin username, password, and 6-digit Authenticator 2FA code.'
                        : 'Sign in with your Admin username and password to unlock Owner editing.'}
                </p>
                <div class="studio-field">
                    <label>Admin Username</label>
                    <input class="studio-input" id="loginUserInput" autocomplete="off" value="${isFirstSetupDone ? escapeAttr(creds.username) : ''}" placeholder="Admin">
                </div>
                <div class="studio-field">
                    <label>Password</label>
                    <input class="studio-input" type="password" id="loginPassInput" autocomplete="off" placeholder="Enter password">
                </div>
                ${isFirstSetupDone ? `
                    <div class="studio-field">
                        <label>2FA Authenticator Code</label>
                        <input class="studio-input" id="loginTotpInput" maxlength="6" inputmode="numeric" autocomplete="one-time-code" placeholder="6-digit code from Authenticator">
                    </div>
                ` : ''}
                <div class="auth-error" id="authErrorMsg"></div>
                <div class="auth-actions" style="justify-content:space-between;align-items:center;">
                    ${isFirstSetupDone
                        ? '<button type="button" class="card-link" id="openForgotBtn">Forgot Password?</button>'
                        : '<span></span>'}
                    <button type="submit" class="btn btn-primary" id="loginSubmitBtn">Sign In</button>
                </div>
            </form>
        `;

        document.getElementById('openForgotBtn')?.addEventListener('click', () => {
            authViewMode = 'forgot';
            renderAuthModal();
        });
        document.getElementById('authLoginForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            handleLogin();
        });
        document.getElementById('loginUserInput')?.focus();
    }

    function setAuthError(msg) {
        const el = document.getElementById('authErrorMsg');
        if (el) el.textContent = msg;
    }

    async function handleCompleteSetup() {
        const username = (document.getElementById('setupUserInput')?.value || '').trim();
        const pass = document.getElementById('setupPassInput')?.value || '';
        const confirm = document.getElementById('setupPassConfirm')?.value || '';
        const totp = document.getElementById('setupTotpInput')?.value || '';

        if (username.length < 2) {
            setAuthError('Enter a valid admin username (at least 2 characters).');
            return;
        }
        if (pass.length < 8) {
            setAuthError('Password must be at least 8 characters.');
            return;
        }
        if (pass !== confirm) {
            setAuthError('Passwords do not match.');
            return;
        }
        const okTotp = await verifyTotp(pendingSetupSecret, totp);
        if (!okTotp) {
            setAuthError('Invalid 6-digit Authenticator code. Check your device clock and try again.');
            return;
        }

        const saltHex = toHex(randomBytes(16));
        const passHash = await derivePbkdf2Hash(pass, saltHex);

        saveStoredCreds({
            username,
            saltHex,
            passHash,
            kdf: 'pbkdf2-100k',
            totpEnabled: true,
            totpSecret: pendingSetupSecret,
            setupComplete: true
        });

        authViewMode = 'login';
        setAuthenticatedSession(username);
        closeAuthModal();
        if (pendingAuthCallback) {
            const cb = pendingAuthCallback;
            pendingAuthCallback = null;
            cb();
        }
    }

    async function handleLogin() {
        try {
            const waitSec = getLoginCooldownRemaining();
            if (waitSec > 0) {
                setAuthError(`Too many failed attempts. Wait ${waitSec}s before trying again.`);
                return;
            }

            const creds = getStoredCreds();
            const username = (document.getElementById('loginUserInput')?.value || '').trim();
            const pass = document.getElementById('loginPassInput')?.value || '';
            const totp = document.getElementById('loginTotpInput')?.value || '';

            // Before first setup completes, verify against salted default hash then launch one-time 2FA setup
            if (!creds || !creds.setupComplete) {
                const candidateDefaultHash = await hashPassword(pass, DEFAULT_ADMIN_SALT);
                if (username.toLowerCase() !== DEFAULT_ADMIN_USER.toLowerCase() || !constantTimeEqual(candidateDefaultHash, DEFAULT_ADMIN_PASS_HASH)) {
                    recordFailedLoginAttempt();
                    setAuthError('Incorrect username or password.');
                    return;
                }
                resetLoginAttempts();
                authViewMode = 'first-setup';
                window.requestAnimationFrame(() => renderAuthModal());
                return;
            }

            if (username.toLowerCase() !== creds.username.toLowerCase()) {
                recordFailedLoginAttempt();
                setAuthError('Incorrect username or password.');
                return;
            }

            const passValid = await verifyStoredPassword(pass, creds);
            if (!passValid) {
                recordFailedLoginAttempt();
                setAuthError('Incorrect username or password.');
                return;
            }

            if (creds.totpEnabled) {
                const okTotp = await verifyTotp(creds.totpSecret, totp);
                if (!okTotp) {
                    recordFailedLoginAttempt();
                    setAuthError('Invalid 2FA Authenticator code.');
                    return;
                }
            }

            resetLoginAttempts();
            setAuthenticatedSession(creds.username);
            closeAuthModal();
            if (pendingAuthCallback) {
                const cb = pendingAuthCallback;
                pendingAuthCallback = null;
                cb();
            }
        } catch (err) {
            setAuthError(`Login error: ${err.message}`);
        }
    }

    async function handleForgotReset() {
        const creds = getStoredCreds();
        if (!creds || !creds.setupComplete) return;

        const username = (document.getElementById('forgotUserInput')?.value || '').trim();
        const totp = document.getElementById('forgotTotpInput')?.value || '';
        const pass = document.getElementById('forgotPassInput')?.value || '';
        const confirm = document.getElementById('forgotPassConfirm')?.value || '';

        if (username.toLowerCase() !== creds.username.toLowerCase()) {
            setAuthError('Username does not match Admin account.');
            return;
        }
        const okTotp = await verifyTotp(creds.totpSecret, totp);
        if (!okTotp) {
            setAuthError('Invalid 2FA Authenticator code.');
            return;
        }
        if (pass.length < 8) {
            setAuthError('New password must be at least 8 characters.');
            return;
        }
        if (pass !== confirm) {
            setAuthError('Passwords do not match.');
            return;
        }

        const newSalt = toHex(randomBytes(16));
        const newHash = await derivePbkdf2Hash(pass, newSalt);
        saveStoredCreds({ ...creds, saltHex: newSalt, passHash: newHash, kdf: 'pbkdf2-100k' });

        authViewMode = 'login';
        setAuthenticatedSession(creds.username);
        closeAuthModal();
        if (pendingAuthCallback) {
            const cb = pendingAuthCallback;
            pendingAuthCallback = null;
            cb();
        }
    }

    function openAuthModal(onSuccess) {
        pendingAuthCallback = typeof onSuccess === 'function' ? onSuccess : null;
        authViewMode = 'login';
        const modal = document.getElementById('authModal');
        if (!modal) return;
        authModalOpen = true;
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
        renderAuthModal();
    }

    function closeAuthModal() {
        const modal = document.getElementById('authModal');
        if (!modal) return;
        authModalOpen = false;
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }

    function requireLogin(onSuccess) {
        if (isAuthenticated()) {
            if (typeof onSuccess === 'function') onSuccess();
            return true;
        }
        openAuthModal(onSuccess);
        return false;
    }

    async function changePassword(currentPass, newPass, confirmPass) {
        const creds = getStoredCreds();
        if (!creds) return { ok: false, message: 'No admin account configured.' };
        if (newPass.length < 8) return { ok: false, message: 'New password must be at least 8 characters.' };
        if (newPass !== confirmPass) return { ok: false, message: 'New passwords do not match.' };

        const curOk = await verifyStoredPassword(currentPass, creds);
        if (!curOk) return { ok: false, message: 'Current password is incorrect.' };

        const newSalt = toHex(randomBytes(16));
        const newHash = await derivePbkdf2Hash(newPass, newSalt);
        saveStoredCreds({ ...creds, saltHex: newSalt, passHash: newHash, kdf: 'pbkdf2-100k' });
        return { ok: true, message: 'Password updated successfully.' };
    }

    async function regenerate2fa(currentPass) {
        const creds = getStoredCreds();
        if (!creds) return { ok: false, message: 'No admin account configured.' };
        const curOk = await verifyStoredPassword(currentPass, creds);
        if (!curOk) return { ok: false, message: 'Current password is incorrect.' };

        const newSecret = generateBase32Secret(20);
        saveStoredCreds({ ...creds, totpEnabled: true, totpSecret: newSecret });
        return {
            ok: true,
            secret: newSecret,
            uri: buildTotpUri(creds.username, newSecret),
            message: 'New 2FA secret generated. Scan the updated QR code immediately!'
        };
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('authModalClose')?.addEventListener('click', closeAuthModal);
        document.getElementById('authModal')?.addEventListener('click', (e) => {
            if (e.target.id === 'authModal') closeAuthModal();
        });
        document.getElementById('ownerBarLogout')?.addEventListener('click', logout);

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && authModalOpen) {
                closeAuthModal();
            }
        });

        syncAuthUi();
    });

    window.OwnerAuth = {
        isAuthenticated,
        getSessionUsername,
        getStoredCreds,
        requireLogin,
        openAuthModal,
        logout,
        changePassword,
        regenerate2fa,
        renderQrToCanvas,
        buildTotpUri,
        syncAuthUi
    };
})();
