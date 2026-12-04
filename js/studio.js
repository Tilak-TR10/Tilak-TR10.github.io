(() => {
    const REPO_OWNER = 'Tilak-TR10';
    const REPO_NAME = 'Tilak-TR10.github.io';
    const DATA_PATH = 'js/data.js';
    const PAT_KEY = 'tr_studio_pat_v1';

    let utilityOpen = false;
    let activeMode = 'publish';

    const dom = {
        triggerBtn: () => document.getElementById('ownerStudioTrigger'),
        barAccountBtn: () => document.getElementById('ownerBarAccountBtn'),
        barPublishBtn: () => document.getElementById('ownerBarPublishBtn'),
        modal: () => document.getElementById('utilityModal'),
        title: () => document.getElementById('utilityModalTitle'),
        closeBtn: () => document.getElementById('utilityModalClose'),
        body: () => document.getElementById('utilityModalBody')
    };

    function escapeHtml(text) {
        return String(text ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function utf8ToBase64(str) {
        const bytes = new TextEncoder().encode(str);
        let binary = '';
        const chunkSize = 0x8000;
        for (let i = 0; i < bytes.length; i += chunkSize) {
            binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
        }
        return btoa(binary);
    }

    function buildDataJsSource() {
        const data = window.PortfolioApp.getData();
        return `const DEFAULT_PORTFOLIO_DATA = ${JSON.stringify(data, null, 4)};\n`;
    }

    function renderUtilityBody() {
        const body = dom.body();
        const titleEl = dom.title();
        if (!body || !titleEl) return;

        if (activeMode === 'password') {
            titleEl.textContent = 'Change Owner Password';
            body.innerHTML = `
                <p style="font-size:0.84rem; color:var(--text-secondary); margin-bottom:14px;">
                    Update your Owner Admin password. Your Authenticator 2FA secret remains linked for future logins and resets.
                </p>
                <div class="studio-field">
                    <label for="utilCurrPass">Current Password</label>
                    <input class="studio-input" id="utilCurrPass" type="password" autocomplete="current-password" placeholder="Current password">
                </div>
                <div class="studio-grid-2">
                    <div class="studio-field">
                        <label for="utilNewPass">New Password (min 8 chars)</label>
                        <input class="studio-input" id="utilNewPass" type="password" autocomplete="new-password" placeholder="New password">
                    </div>
                    <div class="studio-field">
                        <label for="utilConfirmPass">Confirm New Password</label>
                        <input class="studio-input" id="utilConfirmPass" type="password" autocomplete="new-password" placeholder="Confirm password">
                    </div>
                </div>
                <div id="utilPassStatus" style="font-size:0.8rem; min-height:20px; margin-bottom:12px;"></div>
                <div class="inline-editor-actions">
                    <button type="button" class="btn-secondary" id="utilPassCancelBtn">Cancel</button>
                    <button type="button" class="btn-primary" id="utilPassSaveBtn">Update Password</button>
                </div>
            `;

            document.getElementById('utilPassCancelBtn')?.addEventListener('click', closeUtilityModal);
            document.getElementById('utilPassSaveBtn')?.addEventListener('click', async () => {
                const curr = document.getElementById('utilCurrPass')?.value || '';
                const next = document.getElementById('utilNewPass')?.value || '';
                const conf = document.getElementById('utilConfirmPass')?.value || '';
                const status = document.getElementById('utilPassStatus');

                const res = await window.OwnerAuth?.changePassword?.(curr, next, conf);
                if (!status) return;
                if (res?.ok) {
                    status.style.color = 'var(--accent-emerald)';
                    status.textContent = res.message;
                    setTimeout(closeUtilityModal, 900);
                } else {
                    status.style.color = '#f87171';
                    status.textContent = res?.message || 'Unable to update password.';
                }
            });
            return;
        }

        titleEl.textContent = 'Publish Live to GitHub Pages';
        localStorage.removeItem(PAT_KEY);
        const savedPat = sessionStorage.getItem(PAT_KEY) || '';
        const data = window.PortfolioApp.getData();
        const featuredCount = (data.projects || []).filter(p => p.highlighted).length;
        const timelineCount =
            (data.education || []).filter(e => e.inTimeline !== false).length +
            (data.experience || []).filter(ex => ex.inTimeline !== false).length +
            (data.timeline || []).length;

        body.innerHTML = `
            <p style="font-size:0.84rem; color:var(--text-secondary); margin-bottom:14px;">
                Inline edits are saved immediately in this browser. Publish commits updated <code>js/data.js</code> directly to <code>${REPO_OWNER}/${REPO_NAME}</code> so everyone sees your changes.
            </p>
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:14px; font-family:var(--font-mono); font-size:0.75rem; color:var(--accent-blue);">
                <span>Projects: ${(data.projects || []).length}</span>
                <span>•</span>
                <span>Top Strip: ${featuredCount}</span>
                <span>•</span>
                <span>Timeline Nodes: ${timelineCount}</span>
            </div>
            <div class="studio-field">
                <label for="utilGithubPat">GitHub Fine-Grained PAT (Contents: Read & Write)</label>
                <input class="studio-input" id="utilGithubPat" type="password" autocomplete="off" value="${escapeHtml(savedPat)}" placeholder="github_pat_...">
            </div>
            <label class="studio-checkbox" style="margin-bottom:14px;">
                <input type="checkbox" id="utilRememberPat" ${savedPat ? 'checked' : ''}>
                Keep token for this tab session only (cleared when tab closes or on logout)
            </label>
            <div class="inline-editor-actions" style="justify-content:flex-start; margin-bottom:12px;">
                <button type="button" class="btn-primary" id="utilPublishBtn">Publish Live Now</button>
                <button type="button" class="btn-secondary" id="utilDownloadBtn">Download data.js</button>
                <button type="button" class="studio-btn-danger" id="utilResetDraftBtn">Reset to Repo Default</button>
            </div>
            <div id="utilPublishStatus" style="font-size:0.8rem; color:var(--text-secondary); min-height:20px;"></div>
        `;

        document.getElementById('utilPublishBtn')?.addEventListener('click', publishToGitHub);
        document.getElementById('utilDownloadBtn')?.addEventListener('click', downloadDataJs);
        document.getElementById('utilResetDraftBtn')?.addEventListener('click', () => {
            if (!window.confirm('Discard unsaved browser edits and revert to the published repo js/data.js?')) return;
            window.PortfolioApp.resetData();
            const status = document.getElementById('utilPublishStatus');
            if (status) {
                status.style.color = 'var(--accent-emerald)';
                status.textContent = 'Browser draft reset to default js/data.js.';
            }
            renderUtilityBody();
        });
    }

    async function publishToGitHub() {
        const patInput = document.getElementById('utilGithubPat');
        const remember = document.getElementById('utilRememberPat')?.checked;
        const status = document.getElementById('utilPublishStatus');
        const token = patInput?.value.trim() || '';

        if (!token) {
            if (status) {
                status.style.color = '#f87171';
                status.textContent = 'Please paste a GitHub Fine-Grained PAT with Contents Read/Write permission.';
            }
            return;
        }

        localStorage.removeItem(PAT_KEY);
        if (remember) sessionStorage.setItem(PAT_KEY, token);
        else sessionStorage.removeItem(PAT_KEY);

        if (status) {
            status.style.color = 'var(--accent-blue)';
            status.textContent = 'Fetching current file SHA and publishing js/data.js...';
        }

        try {
            const headers = {
                Authorization: `Bearer ${token}`,
                Accept: 'application/vnd.github+json',
                'X-GitHub-Api-Version': '2022-11-28'
            };
            const url = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${DATA_PATH}`;
            const getRes = await fetch(url, { headers });
            if (!getRes.ok) {
                const err = await getRes.json().catch(() => ({}));
                throw new Error(err.message || `GitHub GET failed (${getRes.status})`);
            }

            const existing = await getRes.json();
            const contentBase64 = utf8ToBase64(buildDataJsSource());

            const putRes = await fetch(url, {
                method: 'PUT',
                headers: { ...headers, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: 'Update portfolio content via inline editor',
                    content: contentBase64,
                    sha: existing.sha
                })
            });

            if (!putRes.ok) {
                const err = await putRes.json().catch(() => ({}));
                throw new Error(err.message || `GitHub PUT failed (${putRes.status})`);
            }

            if (status) {
                status.style.color = 'var(--accent-emerald)';
                status.textContent = 'Published live! GitHub Pages will reflect updates in ~30-60 seconds.';
            }
        } catch (error) {
            if (status) {
                status.style.color = '#f87171';
                status.textContent = `Publish failed: ${error.message}`;
            }
        }
    }

    function downloadDataJs() {
        const blob = new Blob([buildDataJsSource()], { type: 'application/javascript;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'data.js';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }

    function openUtilityModal(mode = 'publish') {
        const proceed = () => {
            activeMode = mode === 'password' ? 'password' : 'publish';
            utilityOpen = true;
            dom.modal()?.classList.add('active');
            document.body.style.overflow = 'hidden';
            renderUtilityBody();
        };

        if (window.OwnerAuth && !window.OwnerAuth.isAuthenticated()) {
            window.OwnerAuth.requireLogin(proceed);
            return;
        }
        proceed();
    }

    function closeUtilityModal() {
        utilityOpen = false;
        dom.modal()?.classList.remove('active');
        if (!document.querySelector('.auth-modal.active, .video-modal.active')) {
            document.body.style.overflow = '';
        }
    }

    function bindEvents() {
        dom.triggerBtn()?.addEventListener('click', () => {
            if (window.OwnerAuth && !window.OwnerAuth.isAuthenticated()) {
                window.OwnerAuth.requireLogin(() => {});
            } else {
                openUtilityModal('publish');
            }
        });

        dom.barPublishBtn()?.addEventListener('click', () => openUtilityModal('publish'));
        dom.barAccountBtn()?.addEventListener('click', () => openUtilityModal('password'));
        dom.closeBtn()?.addEventListener('click', closeUtilityModal);

        dom.modal()?.addEventListener('click', e => {
            if (e.target === dom.modal()) closeUtilityModal();
        });

        document.addEventListener('keydown', e => {
            if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'e') {
                e.preventDefault();
                if (window.OwnerAuth && !window.OwnerAuth.isAuthenticated()) {
                    window.OwnerAuth.requireLogin(() => {});
                } else {
                    openUtilityModal('publish');
                }
            } else if (e.key === 'Escape' && utilityOpen) {
                closeUtilityModal();
            }
        });

        if (new URLSearchParams(window.location.search).get('studio') === '1') {
            setTimeout(() => {
                if (window.OwnerAuth && !window.OwnerAuth.isAuthenticated()) {
                    window.OwnerAuth.requireLogin(() => {});
                } else {
                    openUtilityModal('publish');
                }
            }, 300);
        }
    }

    window.PortfolioStudio = {
        open: openUtilityModal,
        close: closeUtilityModal,
        isOpen: () => utilityOpen
    };

    document.addEventListener('DOMContentLoaded', bindEvents);
})();
