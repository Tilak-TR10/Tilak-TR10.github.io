const DRAFT_STORAGE_KEY = 'tr_portfolio_draft_v1';

function cloneData(obj) {
    return JSON.parse(JSON.stringify(obj));
}

function migrateDraftData(parsed) {
    if (!parsed || !parsed.profile || !Array.isArray(parsed.projects)) return null;
    const def = DEFAULT_PORTFOLIO_DATA;
    const defProjById = new Map((def.projects || []).map((p) => [p.id, p]));
    const defEduById = new Map((def.education || []).map((e) => [e.id, e]));
    const defAwById = new Map((def.awards || []).map((a) => [a.id, a]));
    const defExpById = new Map((def.experience || []).map((ex) => [ex.id, ex]));

    if (Array.isArray(parsed.education)) {
        parsed.education.forEach((ed) => {
            const d = defEduById.get(ed.id);
            if (!d) return;
            if (!ed.startDate) ed.startDate = d.startDate;
            if (!ed.endDate) ed.endDate = d.endDate;
            if (!ed.shortLabel) ed.shortLabel = d.shortLabel;
            if (ed.inTimeline === undefined) ed.inTimeline = true;
            if (ed.year === '2025 \u2013 2027') ed.year = d.year;
            if (ed.year === '2021 \u2013 2024') ed.year = d.year;
            if (ed.year === '2018 \u2013 2021') ed.year = d.year;
        });
    }

    if (!Array.isArray(parsed.experience)) parsed.experience = [];
    const existingExpIds = new Set(parsed.experience.map((ex) => ex.id));
    (def.experience || []).forEach((d) => {
        if (!existingExpIds.has(d.id)) {
            parsed.experience.push(cloneData(d));
        }
    });
    parsed.experience.forEach((ex) => {
        const d = defExpById.get(ex.id);
        if (d) {
            if (!ex.sortDate) ex.sortDate = d.sortDate;
            if (!ex.kind) ex.kind = d.kind;
            if (ex.isVolunteer === undefined) ex.isVolunteer = Boolean(d.isVolunteer);
            if (ex.inTimeline === undefined) ex.inTimeline = true;
        } else if (ex.inTimeline === undefined) {
            ex.inTimeline = true;
        }
    });

    parsed.projects.forEach((p) => {
        const d = defProjById.get(p.id);
        if (d) {
            if (!p.sortDate) p.sortDate = d.sortDate;
            if (!p.timelineSlot) p.timelineSlot = d.timelineSlot;
            if (p.inElaboratedTimeline === undefined) p.inElaboratedTimeline = d.inElaboratedTimeline;
        } else {
            if (p.inElaboratedTimeline === undefined) p.inElaboratedTimeline = true;
            if (!p.timelineSlot) p.timelineSlot = 'edu-meng';
        }
    });

    if (Array.isArray(parsed.awards)) {
        parsed.awards.forEach((aw) => {
            const d = defAwById.get(aw.id);
            if (d) {
                if (!aw.date) aw.date = d.date;
                if (!aw.sortDate) aw.sortDate = d.sortDate;
                if (!aw.projectId) aw.projectId = d.projectId;
            }
        });
    }

    if ((parsed.draftSchemaVersion || 0) < 3) {
        const legacyIds = new Set([
            'tl-diploma', 'tl-cortana', 'tl-be', 'tl-hackathon',
            'tl-competitions', 'tl-tech-infinity', 'tl-pruthvi',
            'tl-uwaterloo', 'tl-edgeai', 'tl-erab', 'tl-spring26'
        ]);
        parsed.timeline = (parsed.timeline || []).filter((t) => !legacyIds.has(t.id));
        if (parsed.profile?.scrollingHighlightsTitle === 'Featured & Highlighted Projects') {
            parsed.profile.scrollingHighlightsTitle = 'Featured Projects';
        }
        parsed.draftSchemaVersion = 3;
        try {
            localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(parsed));
        } catch {
            // ignore quota
        }
    }

    return parsed;
}

function loadPortfolioData() {
    try {
        const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            const migrated = migrateDraftData(parsed);
            if (migrated) return migrated;
        }
    } catch {
        // Fall back to default data
    }
    const fresh = cloneData(DEFAULT_PORTFOLIO_DATA);
    fresh.draftSchemaVersion = 3;
    return fresh;
}

let portfolioData = loadPortfolioData();

const state = {
    timelineFilter: 'all',
    selectedTimelineId: null,
    activeTimelineSlotFilter: null,
    projectFilter: 'all',
    projectQuery: '',
    repoMetaByUrl: {},
    roleTimer: null,
    editingTarget: null,
    addingTimeline: false
};

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text == null ? '' : String(text);
    return div.innerHTML;
}

function safeUrl(url, allowDataImage = false) {
    if (!url) return '#';
    const trimmed = String(url).trim();
    if (!trimmed) return '#';
    if (allowDataImage && /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
        return trimmed;
    }
    if (/^(https?:|mailto:|#)/i.test(trimmed)) return trimmed;
    if (/^[a-zA-Z0-9._/-]+\.(jpg|jpeg|png|webp|gif|svg|html)$/i.test(trimmed) && !trimmed.includes('..')) {
        return trimmed;
    }
    return '#';
}

function extractYouTubeId(input) {
    if (!input) return '';
    const trimmed = String(input).trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const patterns = [
        /[?&]v=([A-Za-z0-9_-]{11})/,
        /youtu\.be\/([A-Za-z0-9_-]{11})/,
        /youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/,
        /youtube\.com\/embed\/([A-Za-z0-9_-]{11})/
    ];
    for (const re of patterns) {
        const m = trimmed.match(re);
        if (m) return m[1];
    }
    return '';
}

function isOwnerLoggedIn() {
    return Boolean(window.OwnerAuth?.isAuthenticated?.());
}

function isEditing(kind, key) {
    return state.editingTarget && state.editingTarget.kind === kind && state.editingTarget.key === key;
}

function saveMutation(mutator, clearEditor = false) {
    const next = cloneData(portfolioData);
    mutator(next);
    if (clearEditor) state.editingTarget = null;
    window.PortfolioApp.setData(next);
}

function resizeImageFileToDataUrl(file, maxSize = 600) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error('Invalid image format.'));
            img.onload = () => {
                let w = img.width;
                let h = img.height;
                if (w > maxSize || h > maxSize) {
                    if (w >= h) {
                        h = Math.round((h * maxSize) / w);
                        w = maxSize;
                    } else {
                        w = Math.round((w * maxSize) / h);
                        h = maxSize;
                    }
                }
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);
                resolve(canvas.toDataURL('image/jpeg', 0.86));
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

function moveItem(arr, index, delta) {
    const target = index + delta;
    if (target < 0 || target >= arr.length) return;
    const [item] = arr.splice(index, 1);
    arr.splice(target, 0, item);
}

function makeId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function isAnyModalOpen() {
    return Boolean(document.querySelector('.auth-modal.active, .video-modal.active'));
}

/* ==========================================
   NEURAL NETWORK FIRING SYNAPSES CANVAS
   ========================================== */
function initNeuralNetworkCanvas() {
    const canvas = document.getElementById('globalParticleCanvas');
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let neurons = [];
    const impulses = [];
    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
    const MAX_LINK_DIST = 140;
    const MAX_LINK_SQ = MAX_LINK_DIST * MAX_LINK_DIST;
    const CURSOR_REACH = 215;
    const CURSOR_REACH_SQ = CURSOR_REACH * CURSOR_REACH;

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const count = Math.min(130, Math.max(75, Math.floor((width * height) / 13000)));
        neurons = Array.from({ length: count }, () => {
            const ox = Math.random() * width;
            const oy = Math.random() * height;
            return {
                ox,
                oy,
                x: ox,
                y: oy,
                vx: (Math.random() - 0.5) * 0.45,
                vy: (Math.random() - 0.5) * 0.45,
                ovx: (Math.random() - 0.5) * 0.28,
                ovy: (Math.random() - 0.5) * 0.28,
                r: 1.8 + Math.random() * 1.4,
                charge: 0,
                cooldown: 0
            };
        });
    }

    function fireNeuron(idx, depth = 0) {
        const src = neurons[idx];
        if (!src || src.cooldown > 0) return;

        src.charge = 1;
        src.cooldown = 44;

        if (depth >= 3 || impulses.length > 100) return;

        let sent = 0;
        for (let j = 0; j < neurons.length; j += 1) {
            if (j === idx) continue;
            const dst = neurons[j];
            const dx = src.x - dst.x;
            const dy = src.y - dst.y;
            if (dx * dx + dy * dy < MAX_LINK_SQ) {
                impulses.push({
                    fromIdx: idx,
                    toIdx: j,
                    t: 0,
                    speed: 0.036 + Math.random() * 0.025,
                    depth: depth + 1
                });
                sent += 1;
                if (sent >= 3) break;
            }
        }
    }

    document.addEventListener('mousemove', (e) => {
        if (isAnyModalOpen()) {
            pointer.active = false;
            return;
        }
        pointer.vx = pointer.active ? e.clientX - pointer.x : 0;
        pointer.vy = pointer.active ? e.clientY - pointer.y : 0;
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;

        const rSq = 240 * 240;
        const fireSq = 125 * 125;
        for (let i = 0; i < neurons.length; i += 1) {
            const n = neurons[i];
            const dx = pointer.x - n.x;
            const dy = pointer.y - n.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < rSq) {
                const influence = 1 - Math.sqrt(dSq) / 240;
                n.vx += Math.max(-4, Math.min(4, pointer.vx)) * 0.032 * influence;
                n.vy += Math.max(-4, Math.min(4, pointer.vy)) * 0.032 * influence;
            }
            if (dSq < fireSq && n.cooldown === 0) {
                fireNeuron(i, 0);
            }
        }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
        pointer.active = false;
    });

    document.addEventListener('click', (e) => {
        if (isAnyModalOpen()) return;
        let fired = 0;
        const clickSq = 190 * 190;
        for (let i = 0; i < neurons.length; i += 1) {
            const dx = neurons[i].x - e.clientX;
            const dy = neurons[i].y - e.clientY;
            if (dx * dx + dy * dy < clickSq) {
                neurons[i].cooldown = 0;
                fireNeuron(i, 0);
                fired += 1;
                if (fired >= 5) break;
            }
        }
    }, { passive: true });

    let frameCount = 0;
    function frame() {
        if (isAnyModalOpen()) {
            window.requestAnimationFrame(frame);
            return;
        }

        frameCount += 1;
        ctx.clearRect(0, 0, width, height);

        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        const baseNodeColor = isLight ? '29, 78, 216' : '96, 165, 250';
        const fireColor = isLight ? '5, 150, 105' : '52, 211, 153';
        const linkBaseAlpha = isLight ? 0.13 : 0.16;

        if (frameCount % 50 === 0 && neurons.length > 0) {
            fireNeuron(Math.floor(Math.random() * neurons.length), 0);
        }

        for (let i = 0; i < neurons.length; i += 1) {
            const n = neurons[i];
            n.ox += n.ovx;
            n.oy += n.ovy;
            if (n.ox < 0) n.ox = width;
            if (n.ox > width) n.ox = 0;
            if (n.oy < 0) n.oy = height;
            if (n.oy > height) n.oy = 0;

            n.vx += (n.ox - n.x) * 0.008;
            n.vy += (n.oy - n.y) * 0.008;

            if (pointer.active) {
                const dx = pointer.x - n.x;
                const dy = pointer.y - n.y;
                const dSq = dx * dx + dy * dy;
                if (dSq > 1 && dSq < 260 * 260) {
                    const dist = Math.sqrt(dSq);
                    const strength = 1 - dist / 260;
                    const radialForce = (dist - 85) * 0.0014 * strength;
                    n.vx += (dx / dist) * radialForce + (-dy / dist) * 0.028 * strength;
                    n.vy += (dy / dist) * radialForce + (dx / dist) * 0.028 * strength;
                }
            }

            n.vx *= 0.93;
            n.vy *= 0.93;
            n.x += n.vx;
            n.y += n.vy;

            if (n.charge > 0) n.charge = Math.max(0, n.charge - 0.026);
            if (n.cooldown > 0) n.cooldown -= 1;
        }

        ctx.beginPath();
        ctx.strokeStyle = `rgba(${baseNodeColor}, ${linkBaseAlpha})`;
        ctx.lineWidth = 0.72;
        const firedLinks = [];
        const cursorLinks = [];

        for (let i = 0; i < neurons.length; i += 1) {
            const a = neurons[i];
            for (let j = i + 1; j < neurons.length; j += 1) {
                const b = neurons[j];
                const dx = a.x - b.x;
                const dy = a.y - b.y;
                const dSq = dx * dx + dy * dy;
                if (dSq < MAX_LINK_SQ) {
                    const energy = Math.max(a.charge, b.charge);
                    if (energy > 0.14) {
                        firedLinks.push({ a, b, dSq, energy });
                    } else {
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(b.x, b.y);
                    }
                }
            }

            if (pointer.active) {
                const dx = a.x - pointer.x;
                const dy = a.y - pointer.y;
                const dSq = dx * dx + dy * dy;
                if (dSq < CURSOR_REACH_SQ) {
                    cursorLinks.push({ a, dSq });
                }
            }
        }
        ctx.stroke();

        for (let i = 0; i < cursorLinks.length; i += 1) {
            const { a, dSq } = cursorLinks[i];
            const strength = 1 - Math.sqrt(dSq) / CURSOR_REACH;
            ctx.beginPath();
            ctx.moveTo(pointer.x, pointer.y);
            ctx.lineTo(a.x, a.y);
            ctx.strokeStyle = a.charge > 0.2
                ? `rgba(${fireColor}, ${(strength * 0.58).toFixed(3)})`
                : `rgba(${baseNodeColor}, ${(strength * 0.35).toFixed(3)})`;
            ctx.lineWidth = 0.75 + strength * 0.9;
            ctx.stroke();
        }

        for (let i = 0; i < firedLinks.length; i += 1) {
            const { a, b, dSq, energy } = firedLinks[i];
            const proximity = 1 - Math.sqrt(dSq) / MAX_LINK_DIST;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(${fireColor}, ${(proximity * (0.18 + energy * 0.48)).toFixed(3)})`;
            ctx.lineWidth = 0.8 + energy * 0.9;
            ctx.stroke();
        }

        const disconnectSq = (MAX_LINK_DIST * 1.25) * (MAX_LINK_DIST * 1.25);
        for (let i = impulses.length - 1; i >= 0; i -= 1) {
            const imp = impulses[i];
            const src = neurons[imp.fromIdx];
            const dst = neurons[imp.toIdx];
            if (!src || !dst) {
                impulses.splice(i, 1);
                continue;
            }
            const dx = src.x - dst.x;
            const dy = src.y - dst.y;
            if (dx * dx + dy * dy > disconnectSq) {
                impulses.splice(i, 1);
                continue;
            }

            imp.t += imp.speed;
            if (imp.t >= 1) {
                if (dst.cooldown === 0) {
                    fireNeuron(imp.toIdx, imp.depth);
                }
                impulses.splice(i, 1);
                continue;
            }

            const px = src.x + (dst.x - src.x) * imp.t;
            const py = src.y + (dst.y - src.y) * imp.t;

            ctx.beginPath();
            ctx.arc(px, py, 2.2, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${fireColor}, 0.95)`;
            ctx.fill();
        }

        for (let i = 0; i < neurons.length; i += 1) {
            const n = neurons[i];
            if (n.charge > 0.05) {
                ctx.beginPath();
                ctx.arc(n.x, n.y, n.r + (1 - n.charge) * 7.5, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(${fireColor}, ${(n.charge * 0.45).toFixed(3)})`;
                ctx.lineWidth = 1.2;
                ctx.stroke();
            }

            ctx.beginPath();
            ctx.arc(n.x, n.y, n.r + n.charge * 1.15, 0, Math.PI * 2);
            ctx.fillStyle = n.charge > 0.25
                ? `rgba(${fireColor}, ${(0.55 + n.charge * 0.45).toFixed(3)})`
                : `rgba(${baseNodeColor}, 0.58)`;
            ctx.fill();
        }

        window.requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', resize);
    window.requestAnimationFrame(frame);
}

/* ==========================================
   CURSOR AURA, SPOTLIGHTS & MAGNETIC HOVER
   ========================================== */
function initCursorEffects() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const aura = document.getElementById('cursorAura');
    let targetX = -400;
    let targetY = -400;
    let auraX = -400;
    let auraY = -400;

    document.addEventListener('mousemove', (e) => {
        if (isAnyModalOpen()) {
            if (aura) aura.style.opacity = '0';
            return;
        }
        targetX = e.clientX;
        targetY = e.clientY;
        if (aura) aura.style.opacity = '1';

        const card = e.target instanceof Element ? e.target.closest('.spotlight-card') : null;
        if (card) {
            const rect = card.getBoundingClientRect();
            card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
            card.style.setProperty('--my', `${e.clientY - rect.top}px`);
        }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
        if (aura) aura.style.opacity = '0';
    });

    function animateAura() {
        if (!isAnyModalOpen() && aura) {
            auraX += (targetX - auraX) * 0.16;
            auraY += (targetY - auraY) * 0.16;
            aura.style.transform = `translate(${auraX}px, ${auraY}px) translate(-50%, -50%)`;
        }
        window.requestAnimationFrame(animateAura);
    }
    window.requestAnimationFrame(animateAura);

    document.querySelectorAll('.magnetic').forEach((el) => {
        el.addEventListener('mousemove', (e) => {
            const rect = el.getBoundingClientRect();
            const relX = (e.clientX - rect.left - rect.width / 2) * 0.15;
            const relY = (e.clientY - rect.top - rect.height / 2) * 0.15;
            el.style.transform = `translate(${relX.toFixed(1)}px, ${relY.toFixed(1)}px)`;
        });
        el.addEventListener('mouseleave', () => {
            el.style.transform = '';
        });
    });
}

function initTypedRoles() {
    const el = document.getElementById('typedRole');
    if (!el) return;
    if (state.roleTimer) window.clearInterval(state.roleTimer);

    const roles = portfolioData.profile.roles?.length
        ? portfolioData.profile.roles
        : ['AI, Robotics & Embedded Systems Engineer'];

    let roleIdx = 0;
    let charIdx = roles[0].length;
    let deleting = false;
    el.textContent = roles[0];

    state.roleTimer = window.setInterval(() => {
        const current = roles[roleIdx] || roles[0];
        if (!deleting) {
            charIdx += 1;
            if (charIdx > current.length + 14) {
                deleting = true;
            }
        } else {
            charIdx -= 1;
            if (charIdx <= 0) {
                deleting = false;
                roleIdx = (roleIdx + 1) % roles.length;
            }
        }
        const activeRole = roles[roleIdx] || roles[0];
        el.textContent = activeRole.slice(0, Math.max(0, Math.min(charIdx, activeRole.length)));
    }, 65);
}

function initScrollReveal() {
    const els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
        els.forEach((el) => el.classList.add('in-view'));
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('in-view');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.08 });

    els.forEach((el) => observer.observe(el));
}

function pencilIconSvg() {
    return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" /></svg>`;
}

/* ==========================================
   PROFILE, PHOTO & METRICS (IN-PAGE EDIT)
   ========================================== */
function renderProfileAndMetrics() {
    const p = portfolioData.profile;
    const c = portfolioData.contact;

    document.getElementById('navBadge').textContent = p.brandBadge || 'TR-10';
    document.getElementById('navName').textContent = p.name;
    document.getElementById('heroStatusPill').textContent = p.statusPill;
    document.getElementById('heroTitle').textContent = p.name;
    document.getElementById('heroBio').textContent = p.bio;
    document.getElementById('heroLocation').textContent = p.location;
    document.getElementById('heroEduTag').textContent = p.educationTag;

    const photoEl = document.getElementById('heroPhoto');
    photoEl.src = safeUrl(p.photoUrl || 'profile.jpg', true);
    photoEl.alt = `${p.name} portrait`;

    document.getElementById('heroCardName').textContent = p.name;
    document.getElementById('heroCardRole').textContent = p.cardRole;

    const labUrl = safeUrl(p.labUrl || 'https://www.erablab.com/people.html');
    document.getElementById('heroBtnLab').href = labUrl;
    document.getElementById('cardLinkLab').href = labUrl;
    document.getElementById('cardLinkLab').textContent = p.labLabel || 'ERAB Lab People';

    document.getElementById('heroBtnLinkedin').href = safeUrl(c.linkedinUrl);
    document.getElementById('heroBtnGithub').href = safeUrl(c.githubUrl);
    document.getElementById('heroBtnYoutube').href = safeUrl(c.youtubeUrl);

    document.getElementById('cardLinkYoutube').href = safeUrl(c.youtubeUrl);
    document.getElementById('cardLinkYoutube').textContent = `YouTube ${c.youtubeLabel}`;
    document.getElementById('cardLinkLinkedin').href = safeUrl(c.linkedinUrl);
    document.getElementById('cardLinkEmail').href = safeUrl(`mailto:${c.email}`);
    document.getElementById('cardLinkEmail').textContent = c.email;

    document.getElementById('footerText').textContent = p.footerText;

    // Hero inline editor toggle
    const heroView = document.getElementById('heroViewBlock');
    const heroEditor = document.getElementById('heroInlineEditor');
    if (isEditing('hero', 'main') && isOwnerLoggedIn()) {
        heroView.style.display = 'none';
        heroEditor.style.display = 'flex';
        heroEditor.innerHTML = `
            <strong style="color:var(--amber);font-size:0.9rem;">Editing Hero &amp; Profile In-Page</strong>
            <div class="studio-grid-2">
                <div class="studio-field"><label>Name</label><input class="studio-input" id="heName" value="${escapeHtml(p.name)}"></div>
                <div class="studio-field"><label>Navbar Badge</label><input class="studio-input" id="heBadge" value="${escapeHtml(p.brandBadge)}"></div>
            </div>
            <div class="studio-field"><label>Status Pill</label><input class="studio-input" id="hePill" value="${escapeHtml(p.statusPill)}"></div>
            <div class="studio-field"><label>Rotating Roles (one per line)</label><textarea class="studio-textarea" id="heRoles">${escapeHtml((p.roles || []).join('\n'))}</textarea></div>
            <div class="studio-field"><label>Bio</label><textarea class="studio-textarea" id="heBio">${escapeHtml(p.bio)}</textarea></div>
            <div class="studio-grid-2">
                <div class="studio-field"><label>Location</label><input class="studio-input" id="heLoc" value="${escapeHtml(p.location)}"></div>
                <div class="studio-field"><label>Education Tag</label><input class="studio-input" id="heEdu" value="${escapeHtml(p.educationTag)}"></div>
            </div>
            <div class="studio-grid-2">
                <div class="studio-field"><label>ERAB Lab URL</label><input class="studio-input" id="heLabUrl" value="${escapeHtml(labUrl)}"></div>
                <div class="studio-field"><label>Card Role</label><input class="studio-input" id="heCardRole" value="${escapeHtml(p.cardRole)}"></div>
            </div>
            <div class="studio-field"><label>Footer Text</label><input class="studio-input" id="heFooter" value="${escapeHtml(p.footerText)}"></div>
            <div class="inline-editor-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-inline-cancel="1">Cancel</button>
                <button type="button" class="btn btn-primary btn-sm" id="heSaveBtn">Save Hero</button>
            </div>
        `;
        document.getElementById('heSaveBtn')?.addEventListener('click', () => {
            saveMutation((d) => {
                d.profile.name = document.getElementById('heName').value;
                d.profile.brandBadge = document.getElementById('heBadge').value;
                d.profile.statusPill = document.getElementById('hePill').value;
                d.profile.roles = document.getElementById('heRoles').value.split('\n').map((s) => s.trim()).filter(Boolean);
                d.profile.bio = document.getElementById('heBio').value;
                d.profile.location = document.getElementById('heLoc').value;
                d.profile.educationTag = document.getElementById('heEdu').value;
                d.profile.labUrl = document.getElementById('heLabUrl').value.trim();
                d.profile.cardRole = document.getElementById('heCardRole').value;
                d.profile.footerText = document.getElementById('heFooter').value;
            }, true);
        });
    } else {
        heroView.style.display = '';
        heroEditor.style.display = 'none';
        heroEditor.innerHTML = '';
    }

    // Photo inline editor toggle
    const photoEditor = document.getElementById('photoInlineEditor');
    if (isEditing('photo', 'main') && isOwnerLoggedIn()) {
        photoEditor.style.display = 'flex';
        photoEditor.innerHTML = `
            <strong style="color:var(--amber);font-size:0.84rem;">Change Profile Picture</strong>
            <div class="studio-field">
                <label>Upload Photo File</label>
                <input type="file" id="peFileInput" accept="image/*" class="studio-input" style="padding:0.35rem;">
            </div>
            <div class="studio-field">
                <label>Or Image Path / URL</label>
                <input class="studio-input" id="peUrlInput" value="${escapeHtml(p.photoUrl || 'profile.jpg')}">
            </div>
            <div class="inline-editor-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-inline-cancel="1">Cancel</button>
                <button type="button" class="btn btn-primary btn-sm" id="peSaveBtn">Save Photo</button>
            </div>
        `;
        document.getElementById('peFileInput')?.addEventListener('change', async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
                const dataUrl = await resizeImageFileToDataUrl(file, 520);
                document.getElementById('peUrlInput').value = dataUrl;
                document.getElementById('heroPhoto').src = dataUrl;
            } catch (err) {
                alert(err.message);
            }
        });
        document.getElementById('peSaveBtn')?.addEventListener('click', () => {
            const val = document.getElementById('peUrlInput').value.trim() || 'profile.jpg';
            saveMutation((d) => {
                d.profile.photoUrl = val;
            }, true);
        });
    } else {
        photoEditor.style.display = 'none';
        photoEditor.innerHTML = '';
    }

    // Metrics Strip (each card editable inline)
    const metricsStrip = document.getElementById('metricsStrip');
    metricsStrip.innerHTML = (portfolioData.metrics || []).map((m, idx) => {
        if (isEditing('metric', idx) && isOwnerLoggedIn()) {
            return `
                <div class="metric-card inline-editor-box">
                    <div class="studio-field"><label>Value</label><input class="studio-input" id="meVal-${idx}" value="${escapeHtml(m.value)}"></div>
                    <div class="studio-field"><label>Label</label><input class="studio-input" id="meLbl-${idx}" value="${escapeHtml(m.label)}"></div>
                    <div class="inline-editor-actions">
                        <button type="button" class="owner-mini-btn" data-inline-cancel="1">Cancel</button>
                        <button type="button" class="owner-mini-btn" data-save-metric="${idx}">Save</button>
                    </div>
                </div>
            `;
        }
        const val = idx === 1 && /\d+\s+Builds/i.test(m.value)
            ? `${portfolioData.projects.length} Builds`
            : m.value;
        const pencil = isOwnerLoggedIn()
            ? `<button type="button" class="pencil-edit-btn" data-inline-edit="metric" data-inline-key="${idx}" title="Edit Metric">${pencilIconSvg()}</button>`
            : '';
        return `
            <div class="metric-card spotlight-card">
                <div class="metric-top-row">
                    <div class="metric-value">${escapeHtml(val)}</div>
                    ${pencil}
                </div>
                <div class="metric-label">${escapeHtml(m.label)}</div>
            </div>
        `;
    }).join('');
}

/* ==========================================
   SIMPLE RECRUITER TIMELINE (EDUCATION + EXPERIENCE + ELABORATED PANEL)
   ========================================== */
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseDateScore(value) {
    if (!value) return 0;
    const str = String(value).trim();
    const ym = str.match(/^(\d{4})-(\d{1,2})/);
    if (ym) {
        return Number(ym[1]) * 100 + Math.min(12, Math.max(1, Number(ym[2])));
    }
    if (/present|current/i.test(str)) return 202700;

    const monthMap = {
        jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
        jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
        winter: 2, spring: 5, summer: 7, fall: 10, autumn: 10
    };
    const mMatch = str.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|winter|spring|summer|fall|autumn)[a-z]*[\s,-]*(\d{4})/i);
    if (mMatch) {
        return Number(mMatch[2]) * 100 + (monthMap[mMatch[1].toLowerCase()] || 6);
    }
    const years = str.match(/20\d{2}/g);
    if (years && years.length > 0) {
        return Number(years[years.length - 1]) * 100 + 6;
    }
    return 202400;
}

function formatMonthYear(value) {
    if (!value) return '';
    const str = String(value).trim();
    const ym = str.match(/^(\d{4})-(\d{1,2})$/);
    if (ym) {
        const mIdx = Number(ym[2]) - 1;
        if (mIdx >= 0 && mIdx < 12) return `${SHORT_MONTHS[mIdx]} ${ym[1]}`;
    }
    return str;
}

function getTimelineSlotOptions() {
    const edus = (portfolioData.education || []).map((ed) => ({
        id: ed.id,
        label: `Education: ${ed.shortLabel || ed.degree} (${ed.year})`
    }));
    const exps = (portfolioData.experience || []).map((ex) => ({
        id: ex.id,
        label: `${ex.isVolunteer ? 'Volunteer' : 'Experience'}: ${ex.title} (${ex.date})`
    }));
    return [...edus, ...exps];
}

function getCombinedTimelineEntries() {
    const awardsByProjId = {};
    (portfolioData.awards || []).forEach((aw) => {
        if (!aw.projectId) return;
        if (!awardsByProjId[aw.projectId]) awardsByProjId[aw.projectId] = [];
        awardsByProjId[aw.projectId].push(aw);
    });

    const getLinkedProjects = (slotId) => (portfolioData.projects || [])
        .map((p, realIdx) => ({ p, realIdx }))
        .filter(({ p }) => p.inElaboratedTimeline !== false && p.timelineSlot === slotId)
        .sort((a, b) => parseDateScore(b.p.sortDate || b.p.term) - parseDateScore(a.p.sortDate || a.p.term))
        .map(({ p, realIdx }) => ({
            ...p,
            realIdx,
            awards: awardsByProjId[p.id] || []
        }));

    const entries = [];

    // 1. All Education spans
    (portfolioData.education || []).forEach((ed, realIdx) => {
        if (ed.inTimeline === false) return;
        const startLabel = formatMonthYear(ed.startDate) || '';
        const endLabel = formatMonthYear(ed.endDate) || '';
        const span = ed.year || `${startLabel} – ${endLabel}`;
        entries.push({
            id: ed.id,
            slotId: ed.id,
            year: endLabel || span,
            term: span,
            type: 'education',
            visualKind: 'education',
            color: '#38bdf8',
            badgeLabel: 'Education',
            title: ed.shortLabel || ed.degree,
            fullTitle: ed.degree,
            subtitle: `${ed.school} · ${ed.gpa}`,
            desc: `${ed.degree} — ${ed.school} (${ed.gpa}).`,
            courses: ed.courses || [],
            bullets: [],
            linkedProjects: getLinkedProjects(ed.id),
            sortScore: parseDateScore(ed.endDate || ed.year),
            targetSection: '#education',
            sourceKind: 'education',
            sourceIdx: realIdx
        });
    });

    // 2. All Experience & Volunteer roles
    (portfolioData.experience || []).forEach((exp, realIdx) => {
        if (exp.inTimeline === false) return;
        const visualKind = exp.isVolunteer || exp.kind === 'volunteer'
            ? 'volunteer'
            : (exp.kind === 'self-employed' ? 'self' : 'experience');
        const color = visualKind === 'volunteer'
            ? '#fbbf24'
            : (visualKind === 'self' ? '#a855f7' : '#22c55e');
        const badgeLabel = visualKind === 'volunteer'
            ? 'Volunteer Experience'
            : (visualKind === 'self' ? 'Self-Employed' : 'Experience');

        entries.push({
            id: exp.id,
            slotId: exp.id,
            year: formatMonthYear(exp.sortDate) || exp.date,
            term: exp.date,
            type: 'experience',
            visualKind,
            color,
            badgeLabel,
            title: exp.title,
            fullTitle: exp.title,
            subtitle: exp.organization,
            desc: `${exp.organization}. ${(exp.bullets || [])[0] || ''}`,
            bullets: exp.bullets || [],
            linkUrl: exp.linkUrl,
            linkLabel: exp.linkLabel,
            linkedProjects: getLinkedProjects(exp.id),
            sortScore: parseDateScore(exp.sortDate || exp.date),
            targetSection: '#experience',
            sourceKind: 'experience',
            sourceIdx: realIdx
        });
    });

    // 3. Any custom timeline entries manually added via "+ Add Milestone"
    (portfolioData.timeline || []).forEach((item, realIdx) => {
        if (item.inTimeline === false) return;
        entries.push({
            id: item.id,
            slotId: item.id,
            year: item.year,
            term: item.term || item.year,
            type: item.type === 'education' ? 'education' : 'experience',
            visualKind: item.type === 'education' ? 'education' : 'experience',
            color: item.color || '#38bdf8',
            badgeLabel: item.type === 'education' ? 'Education' : 'Experience',
            title: item.title,
            fullTitle: item.title,
            subtitle: item.term || '',
            desc: item.desc || '',
            bullets: [],
            linkedProjects: getLinkedProjects(item.id),
            sortScore: parseDateScore(item.sortDate || item.term || item.year),
            targetSection: item.targetSection || '#experience',
            sourceKind: 'timeline',
            sourceIdx: realIdx
        });
    });

    // Strictly Descending Chronological Order (2027 -> 2018)
    return entries.sort((a, b) => b.sortScore - a.sortScore);
}

function renderTimeline() {
    const track = document.getElementById('timelineTrack');
    const pillsEl = document.getElementById('timelineYearPills');
    const addBox = document.getElementById('timelineAddEditor');

    if (addBox) {
        if (state.addingTimeline && isOwnerLoggedIn()) {
            addBox.style.display = 'flex';
            addBox.innerHTML = `
                <strong style="color:var(--amber);font-size:0.88rem;">Add New Timeline Entry</strong>
                <div class="studio-grid-2">
                    <div class="studio-field"><label>Date Display (e.g. Jan 2026 – Present)</label><input class="studio-input" id="newTlYear" value="2026"></div>
                    <div class="studio-field"><label>Sort Date (YYYY-MM)</label><input class="studio-input" id="newTlTerm" value="2026-06" placeholder="2026-06"></div>
                </div>
                <div class="studio-grid-2">
                    <div class="studio-field">
                        <label>Category</label>
                        <select class="studio-select" id="newTlType">
                            <option value="experience">Experience</option>
                            <option value="education">Education</option>
                        </select>
                    </div>
                    <div class="studio-field"><label>Color</label><input class="studio-input" type="color" id="newTlColor" value="#22c55e" style="height:38px;padding:2px;"></div>
                </div>
                <div class="studio-field"><label>Title</label><input class="studio-input" id="newTlTitle" placeholder="Degree or Role Title"></div>
                <div class="studio-field"><label>Summary</label><textarea class="studio-textarea" id="newTlDesc" placeholder="Brief summary..."></textarea></div>
                <div class="inline-editor-actions">
                    <button type="button" class="btn btn-secondary btn-sm" id="cancelAddTlBtn">Cancel</button>
                    <button type="button" class="btn btn-primary btn-sm" id="saveAddTlBtn">Add to Timeline</button>
                </div>
            `;
            document.getElementById('cancelAddTlBtn')?.addEventListener('click', () => {
                state.addingTimeline = false;
                renderTimeline();
            });
            document.getElementById('saveAddTlBtn')?.addEventListener('click', () => {
                const title = document.getElementById('newTlTitle').value.trim();
                if (!title) return;
                const sortDateVal = document.getElementById('newTlTerm').value.trim() || '2026-06';
                const newItem = {
                    id: makeId('tl'),
                    year: document.getElementById('newTlYear').value.trim() || formatMonthYear(sortDateVal),
                    term: document.getElementById('newTlYear').value.trim() || sortDateVal,
                    sortDate: sortDateVal,
                    type: document.getElementById('newTlType').value,
                    color: document.getElementById('newTlColor').value,
                    title,
                    desc: document.getElementById('newTlDesc').value.trim(),
                    inTimeline: true,
                    targetSection: '#experience'
                };
                state.addingTimeline = false;
                state.selectedTimelineId = newItem.id;
                saveMutation((d) => {
                    d.timeline.push(newItem);
                }, false);
            });
        } else {
            addBox.style.display = 'none';
            addBox.innerHTML = '';
        }
    }

    const allEntries = getCombinedTimelineEntries();
    const items = state.timelineFilter === 'all'
        ? allEntries
        : allEntries.filter((item) => item.type === state.timelineFilter);

    if (!items.some((item) => item.id === state.selectedTimelineId)) {
        state.selectedTimelineId = items[0]?.id || null;
    }

    if (pillsEl) {
        pillsEl.innerHTML = items.map((item) => {
            const activeClass = item.id === state.selectedTimelineId ? 'active' : '';
            const countBadge = item.linkedProjects.length ? ` (${item.linkedProjects.length})` : '';
            return `<button type="button" class="year-pill ${activeClass}" data-tl-id="${escapeHtml(item.id)}">${escapeHtml(item.title)}${countBadge}</button>`;
        }).join('');
    }

    track.innerHTML = items.map((item, idx) => {
        const isBelowCard = idx % 2 === 0;
        const posClass = isBelowCard ? 'tl-below-card' : 'tl-above-card';
        const selectedClass = item.id === state.selectedTimelineId ? 'is-selected' : '';
        const cardClass = `tl-card-${item.visualKind}`;
        const badgeClass = `tl-type-${item.visualKind}`;
        const projCountText = item.linkedProjects.length > 0
            ? `${item.linkedProjects.length} Project${item.linkedProjects.length === 1 ? '' : 's'}`
            : 'Role Details';

        const yearBlock = `
            <div>
                <div class="tl-year">${escapeHtml(item.year)}</div>
                <div class="tl-term-sub">${escapeHtml(item.term)}</div>
            </div>
        `;

        const cardBlock = `
            <div class="tl-card ${cardClass}">
                <div style="display:flex;gap:0.35rem;flex-wrap:wrap;align-items:center;justify-content:space-between;">
                    <span class="tl-type-badge ${badgeClass}">${escapeHtml(item.badgeLabel)}</span>
                    <span class="tl-proj-count-pill">${escapeHtml(projCountText)}</span>
                </div>
                <h3 class="tl-card-title">${escapeHtml(item.title)}</h3>
                <p class="tl-card-desc">${escapeHtml(item.desc)}</p>
                <span class="tl-card-action">Click to elaborate work &amp; projects &rarr;</span>
            </div>
        `;

        return `
            <article class="tl-node ${posClass} ${selectedClass}"
                data-tl-id="${escapeHtml(item.id)}"
                style="--tl-color: ${escapeHtml(item.color)};"
                tabindex="0"
                role="button"
                aria-label="Elaborate ${escapeHtml(item.title)}">
                <div class="tl-slot-top">
                    ${isBelowCard ? yearBlock : cardBlock}
                </div>
                <div class="tl-bar"></div>
                <div class="tl-slot-bottom">
                    ${isBelowCard ? cardBlock : yearBlock}
                </div>
            </article>
        `;
    }).join('');

    renderTimelineInspector(items);
}

function renderTimelineInspector(items) {
    const inspector = document.getElementById('timelineInspector');
    if (!inspector) return;
    const selected = items.find((item) => item.id === state.selectedTimelineId) || items[0];
    if (!selected) {
        inspector.innerHTML = '<div style="color:var(--text-muted);">No items in timeline.</div>';
        return;
    }

    if (selected.sourceKind === 'timeline' && isEditing('timeline', selected.sourceIdx) && isOwnerLoggedIn()) {
        const idx = selected.sourceIdx;
        const raw = portfolioData.timeline[idx];
        inspector.className = 'timeline-inspector inline-editor-box';
        inspector.style.display = 'flex';
        inspector.innerHTML = `
            <strong style="color:var(--amber);font-size:0.88rem;">Editing Timeline Entry</strong>
            <div class="studio-grid-2">
                <div class="studio-field"><label>Date Display</label><input class="studio-input" id="etYear" value="${escapeHtml(raw.year)}"></div>
                <div class="studio-field"><label>Sort Date (YYYY-MM)</label><input class="studio-input" id="etTerm" value="${escapeHtml(raw.sortDate || raw.term)}"></div>
            </div>
            <div class="studio-grid-2">
                <div class="studio-field">
                    <label>Category</label>
                    <select class="studio-select" id="etType">
                        <option value="education" ${raw.type === 'education' ? 'selected' : ''}>Education</option>
                        <option value="experience" ${raw.type === 'experience' ? 'selected' : ''}>Experience</option>
                    </select>
                </div>
                <div class="studio-field"><label>Color</label><input class="studio-input" type="color" id="etColor" value="${escapeHtml(raw.color || '#38bdf8')}" style="height:38px;padding:2px;"></div>
            </div>
            <div class="studio-field"><label>Title</label><input class="studio-input" id="etTitle" value="${escapeHtml(raw.title)}"></div>
            <div class="studio-field"><label>Summary</label><textarea class="studio-textarea" id="etDesc">${escapeHtml(raw.desc)}</textarea></div>
            <div class="inline-editor-actions">
                <button type="button" class="btn btn-sm studio-btn-danger" id="etDeleteBtn">Delete</button>
                <button type="button" class="btn btn-secondary btn-sm" data-inline-cancel="1">Cancel</button>
                <button type="button" class="btn btn-primary btn-sm" id="etSaveBtn">Save Entry</button>
            </div>
        `;
        document.getElementById('etSaveBtn')?.addEventListener('click', () => {
            saveMutation((d) => {
                const t = d.timeline[idx];
                t.year = document.getElementById('etYear').value.trim();
                t.sortDate = document.getElementById('etTerm').value.trim();
                t.term = t.year;
                t.type = document.getElementById('etType').value;
                t.color = document.getElementById('etColor').value;
                t.title = document.getElementById('etTitle').value.trim();
                t.desc = document.getElementById('etDesc').value.trim();
            }, true);
        });
        document.getElementById('etDeleteBtn')?.addEventListener('click', () => {
            saveMutation((d) => {
                d.timeline.splice(idx, 1);
            }, true);
        });
        return;
    }

    inspector.className = 'timeline-inspector spotlight-card';
    inspector.style.display = 'flex';

    const ownerBtn = isOwnerLoggedIn()
        ? `<button type="button" class="pencil-edit-btn" data-inline-edit="${escapeHtml(selected.sourceKind === 'experience' ? 'exp' : (selected.sourceKind === 'education' ? 'edu' : 'timeline'))}" data-inline-key="${selected.sourceIdx}" title="Edit Item">${pencilIconSvg()}</button>`
        : '';

    const extLinkHtml = selected.linkUrl
        ? `<a class="btn btn-secondary btn-sm" href="${escapeHtml(safeUrl(selected.linkUrl))}" target="_blank" rel="noopener noreferrer">${escapeHtml(selected.linkLabel || 'Visit Website')} &#8599;</a>`
        : '';

    const bulletsHtml = selected.bullets?.length
        ? `<ul class="inspector-bullets">${selected.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
        : '';

    const coursesHtml = selected.courses?.length
        ? `<div class="course-list" style="margin-top:0.65rem;">${selected.courses.map((c) => `<span>${escapeHtml(c)}</span>`).join('')}</div>`
        : '';

    const projects = selected.linkedProjects || [];
    const filterGridBtn = projects.length > 0
        ? `<button type="button" class="btn btn-primary btn-sm" data-focus-slot-projects="${escapeHtml(selected.slotId)}">Show Only These ${projects.length} Projects in Grid &darr;</button>`
        : '';

    const elaboratedCardsHtml = projects.length > 0
        ? `
            <div class="elaborated-section">
                <div class="elaborated-head">
                    <span class="elaborated-title">Elaborated Work &amp; Projects (${projects.length} of ${(portfolioData.projects || []).length} Projects)</span>
                    ${filterGridBtn}
                </div>
                <div class="elaborated-projects-grid">
                    ${projects.map((p) => {
                        const vid = extractYouTubeId(p.videoId);
                        const awardBadge = p.award
                            ? `<div class="elaborated-award-pill">&#127942; ${escapeHtml(p.award)}</div>`
                            : (p.awards?.[0] ? `<div class="elaborated-award-pill">&#127942; ${escapeHtml(p.awards[0].rank)} — ${escapeHtml(p.awards[0].title)}</div>` : '');
                        const videoBtn = vid
                            ? `<button type="button" class="btn btn-primary btn-sm" data-video-id="${escapeHtml(vid)}" data-video-title="${escapeHtml(p.title)}">&#9654; Video</button>`
                            : '';
                        const repoBtn = p.githubUrl
                            ? `<a class="btn btn-secondary btn-sm" href="${escapeHtml(safeUrl(p.githubUrl))}" target="_blank" rel="noopener noreferrer">GitHub &rarr;</a>`
                            : `<span class="pending-badge" style="align-self:center;">(Pending Github)</span>`;
                        return `
                            <article class="elaborated-proj-card">
                                ${awardBadge}
                                <div class="elaborated-proj-top">
                                    <span>${escapeHtml(p.badge)}</span>
                                    <span>${escapeHtml(p.term)}</span>
                                </div>
                                <h4 class="elaborated-proj-title">${escapeHtml(p.title)}</h4>
                                <p class="elaborated-proj-desc">${escapeHtml(p.description)}</p>
                                <div class="elaborated-proj-actions">
                                    ${videoBtn}
                                    ${repoBtn}
                                    <a class="btn btn-secondary btn-sm" href="#proj-${escapeHtml(p.id)}" data-jump-proj="${escapeHtml(p.id)}">View Card &darr;</a>
                                </div>
                            </article>
                        `;
                    }).join('')}
                </div>
            </div>
        `
        : `
            <div class="elaborated-section">
                <span style="font-size:0.86rem;color:var(--text-muted);">No engineering projects assigned to this entry yet. When logged in as Owner, edit any project and check <strong>Elaborated Timeline</strong> to link it here.</span>
            </div>
        `;

    inspector.innerHTML = `
        <div class="inspector-top-row">
            <div style="flex:1;min-width:260px;">
                <div class="inspector-meta">
                    <span class="tl-type-badge tl-type-${escapeHtml(selected.visualKind)}">${escapeHtml(selected.badgeLabel)}</span>
                    <span class="inspector-term">${escapeHtml(selected.term)}</span>
                    ${ownerBtn}
                </div>
                <h3 class="inspector-title">${escapeHtml(selected.fullTitle || selected.title)}</h3>
                <div style="color:var(--text-secondary);font-size:0.9rem;font-weight:500;">${escapeHtml(selected.subtitle || '')}</div>
                ${bulletsHtml}
                ${coursesHtml}
            </div>
            <div class="inspector-actions">
                ${extLinkHtml}
                <a class="btn btn-secondary btn-sm" href="${escapeHtml(selected.targetSection || '#projects')}">Go to Section &darr;</a>
            </div>
        </div>
        ${elaboratedCardsHtml}
    `;
}

function selectTimelineNode(id, centerNode = true) {
    state.selectedTimelineId = id;
    renderTimeline();
    renderProjects();

    if (centerNode) {
        const viewport = document.getElementById('timelineViewport');
        const activeNode = viewport?.querySelector(`.tl-node[data-tl-id="${CSS.escape(id)}"]`);
        if (viewport && activeNode) {
            const targetLeft = activeNode.offsetLeft - (viewport.clientWidth / 2) + (activeNode.clientWidth / 2);
            viewport.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
        }
    }
}

function initTimelineInteractions() {
    const viewport = document.getElementById('timelineViewport');
    const track = document.getElementById('timelineTrack');
    const pillsEl = document.getElementById('timelineYearPills');
    const tlPrev = document.getElementById('tlPrevBtn');
    const tlNext = document.getElementById('tlNextBtn');

    if (!viewport || !track) return;

    track.addEventListener('click', (e) => {
        const node = e.target instanceof Element ? e.target.closest('.tl-node') : null;
        if (node?.dataset.tlId) {
            selectTimelineNode(node.dataset.tlId, false);
        }
    });

    track.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof Element && e.target.matches('.tl-node')) {
            e.preventDefault();
            selectTimelineNode(e.target.dataset.tlId, true);
        }
    });

    pillsEl?.addEventListener('click', (e) => {
        const pill = e.target instanceof Element ? e.target.closest('.year-pill') : null;
        if (pill?.dataset.tlId) {
            selectTimelineNode(pill.dataset.tlId, true);
        }
    });

    tlPrev?.addEventListener('click', () => {
        viewport.scrollBy({ left: -480, behavior: 'smooth' });
    });

    tlNext?.addEventListener('click', () => {
        viewport.scrollBy({ left: 480, behavior: 'smooth' });
    });

    let isDown = false;
    let startX = 0;
    let scrollStart = 0;
    let dragged = false;

    viewport.addEventListener('mousedown', (e) => {
        isDown = true;
        dragged = false;
        startX = e.pageX - viewport.offsetLeft;
        scrollStart = viewport.scrollLeft;
        viewport.classList.add('is-dragging');
    });

    window.addEventListener('mouseup', () => {
        isDown = false;
        viewport.classList.remove('is-dragging');
    });

    viewport.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        const x = e.pageX - viewport.offsetLeft;
        const walk = (x - startX) * 1.25;
        if (Math.abs(walk) > 6) dragged = true;
        if (dragged) {
            e.preventDefault();
            viewport.scrollLeft = scrollStart - walk;
        }
    });

    viewport.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            const maxScroll = viewport.scrollWidth - viewport.clientWidth;
            if (maxScroll > 0) {
                const atStart = viewport.scrollLeft <= 0 && e.deltaY < 0;
                const atEnd = viewport.scrollLeft >= maxScroll - 1 && e.deltaY > 0;
                if (!atStart && !atEnd) {
                    e.preventDefault();
                    viewport.scrollLeft += e.deltaY;
                }
            }
        }
    }, { passive: false });
}

/* ==========================================
   EXPERIENCE & VOLUNTEERING (DESCENDING + LINKED PROJECTS)
   ========================================== */
function renderExperience() {
    const list = document.getElementById('experienceList');
    if (!list) return;

    const sortedExps = (portfolioData.experience || [])
        .map((exp, realIdx) => ({ exp, realIdx }))
        .sort((a, b) => parseDateScore(b.exp.sortDate || b.exp.date) - parseDateScore(a.exp.sortDate || a.exp.date));

    list.innerHTML = sortedExps.map(({ exp, realIdx: idx }) => {
        if (isEditing('exp', idx) && isOwnerLoggedIn()) {
            return `
                <article class="exp-card inline-editor-box">
                    <strong style="color:var(--amber);font-size:0.88rem;">Editing Experience Role</strong>
                    <div class="studio-grid-2">
                        <div class="studio-field"><label>Role Title</label><input class="studio-input" id="eeTitle-${idx}" value="${escapeHtml(exp.title)}"></div>
                        <div class="studio-field"><label>Date Range</label><input class="studio-input" id="eeDate-${idx}" value="${escapeHtml(exp.date)}"></div>
                    </div>
                    <div class="studio-grid-2">
                        <div class="studio-field"><label>Sort Date (YYYY-MM)</label><input class="studio-input" id="eeSortDate-${idx}" placeholder="2026-06" value="${escapeHtml(exp.sortDate || '')}"></div>
                        <div class="studio-field">
                            <label>Category</label>
                            <select class="studio-select" id="eeKind-${idx}">
                                <option value="experience" ${exp.kind !== 'self-employed' && !exp.isVolunteer ? 'selected' : ''}>Experience</option>
                                <option value="self-employed" ${exp.kind === 'self-employed' ? 'selected' : ''}>Self-Employed</option>
                                <option value="volunteer" ${exp.isVolunteer || exp.kind === 'volunteer' ? 'selected' : ''}>Volunteer Experience</option>
                            </select>
                        </div>
                    </div>
                    <div class="studio-field"><label>Organization &amp; Location</label><input class="studio-input" id="eeOrg-${idx}" value="${escapeHtml(exp.organization)}"></div>
                    <div class="studio-grid-2">
                        <div class="studio-field"><label>External / Lab Link URL (optional)</label><input class="studio-input" id="eeLinkUrl-${idx}" value="${escapeHtml(exp.linkUrl || '')}"></div>
                        <div class="studio-field"><label>Link Label</label><input class="studio-input" id="eeLinkLbl-${idx}" value="${escapeHtml(exp.linkLabel || '')}"></div>
                    </div>
                    <div class="studio-field"><label>Bullets (one per line)</label><textarea class="studio-textarea" id="eeBullets-${idx}">${escapeHtml((exp.bullets || []).join('\n'))}</textarea></div>
                    <div class="inline-editor-actions">
                        <button type="button" class="btn btn-sm studio-btn-danger" data-del-exp="${idx}">Delete</button>
                        <button type="button" class="btn btn-secondary btn-sm" data-inline-cancel="1">Cancel</button>
                        <button type="button" class="btn btn-primary btn-sm" data-save-exp="${idx}">Save Role</button>
                    </div>
                </article>
            `;
        }

        const ownerBar = isOwnerLoggedIn()
            ? `
                <div class="owner-card-controls">
                    <label class="owner-check-pill"><input type="checkbox" data-exp-tl="${idx}" ${exp.inTimeline !== false ? 'checked' : ''}> Show in Timeline</label>
                    <button type="button" class="pencil-edit-btn" data-inline-edit="exp" data-inline-key="${idx}" title="Edit Experience">${pencilIconSvg()}</button>
                </div>
            `
            : '';

        const volunteerBadge = exp.isVolunteer || exp.kind === 'volunteer'
            ? `<div class="exp-volunteer-badge">Volunteer Experience</div>`
            : (exp.kind === 'self-employed' ? `<div class="exp-volunteer-badge" style="background:rgba(168,85,247,0.16);color:#c084fc;">Self-Employed</div>` : '');

        const linkedProjects = (portfolioData.projects || []).filter(
            (p) => p.inElaboratedTimeline !== false && p.timelineSlot === exp.id
        );

        const chipsHtml = linkedProjects.length > 0
            ? `
                <div class="exp-projects-strip">
                    <span style="font-family:var(--font-mono);font-size:0.72rem;color:var(--text-muted);font-weight:600;">Built Here:</span>
                    ${linkedProjects.map((p) => `<a href="#proj-${escapeHtml(p.id)}" class="exp-project-chip">${escapeHtml(p.title)}</a>`).join('')}
                </div>
            `
            : '';

        const linkHtml = exp.linkUrl
            ? `<div style="margin-top:0.85rem;"><a href="${escapeHtml(safeUrl(exp.linkUrl))}" target="_blank" rel="noopener noreferrer" class="card-link">${escapeHtml(exp.linkLabel || exp.linkUrl)} &#8599;</a></div>`
            : '';

        return `
            <article class="exp-card spotlight-card ${exp.isVolunteer || exp.kind === 'volunteer' ? 'is-volunteer' : ''}">
                ${ownerBar}
                ${volunteerBadge}
                <div class="exp-top">
                    <div>
                        <h3 class="exp-title">${escapeHtml(exp.title)}</h3>
                        <div class="exp-org">${escapeHtml(exp.organization)}</div>
                    </div>
                    <span class="exp-date">${escapeHtml(exp.date)}</span>
                </div>
                <ul class="exp-list">
                    ${(exp.bullets || []).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
                </ul>
                ${chipsHtml}
                ${linkHtml}
            </article>
        `;
    }).join('');
}

/* ==========================================
   SCROLLING PROJECT STRIP (IMAGE + TITLE ONLY)
   ========================================== */
function renderScrollingHighlights() {
    const wrap = document.getElementById('highlightsStripWrap');
    const track = document.getElementById('highlightsTrack');
    if (!wrap || !track) return;

    const enabled = portfolioData.profile.enableScrollingHighlights !== false;
    const featured = (portfolioData.projects || []).filter((p) => p.highlighted);

    if (!enabled || featured.length === 0) {
        wrap.style.display = 'none';
        return;
    }

    wrap.style.display = 'block';

    const renderStripCard = (p) => {
        const videoId = extractYouTubeId(p.videoId);
        const imgSrc = safeUrl(p.imageUrl, true) !== '#'
            ? safeUrl(p.imageUrl, true)
            : (videoId ? `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg` : '');
        const mediaHtml = imgSrc
            ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(p.title)}" loading="lazy">`
            : `<div class="highlight-fallback-visual">${escapeHtml(p.badge || 'Project')}</div>`;

        const actionAttr = videoId
            ? `data-video-id="${escapeHtml(videoId)}" data-video-title="${escapeHtml(p.title)}"`
            : `href="#proj-${escapeHtml(p.id)}"`;

        const tagName = videoId ? 'article' : 'a';

        return `
            <${tagName} class="highlight-card" ${actionAttr}>
                <div class="highlight-media">
                    ${mediaHtml}
                </div>
                <div class="highlight-caption">
                    <h3 class="highlight-title">${escapeHtml(p.title)}</h3>
                </div>
            </${tagName}>
        `;
    };

    const cardsHtml = featured.map(renderStripCard).join('');
    track.innerHTML = featured.length > 2 ? `${cardsHtml}${cardsHtml}` : cardsHtml;
}

/* ==========================================
   UNIFIED PROJECTS + HOVER VIDEOS + IN-PAGE EDIT
   ========================================== */
function buildHoverVideoBox(videoId, title, badgeText) {
    const cleanId = extractYouTubeId(videoId);
    const thumb = `https://i.ytimg.com/vi/${encodeURIComponent(cleanId)}/hqdefault.jpg`;
    const tagHtml = badgeText ? `<span class="video-tag">${escapeHtml(badgeText)}</span>` : '';

    return `
        <div class="hover-video-box"
            tabindex="0"
            role="button"
            data-video-id="${escapeHtml(cleanId)}"
            data-video-title="${escapeHtml(title)}"
            aria-label="Play video: ${escapeHtml(title)}">
            <img src="${thumb}" alt="${escapeHtml(title)}" loading="lazy">
            ${tagHtml}
            <div class="video-play"></div>
            <span class="hover-hint">Hover to play &middot; Click for full screen</span>
        </div>
    `;
}

function bindHoverVideoBoxes(container) {
    if (!container) return;
    container.querySelectorAll('.hover-video-box').forEach((box) => {
        let hoverTimer = null;

        box.addEventListener('mouseenter', () => {
            if (hoverTimer || box.classList.contains('is-playing')) return;
            hoverTimer = window.setTimeout(() => {
                hoverTimer = null;
                const videoId = box.dataset.videoId;
                if (!videoId || box.querySelector('iframe')) return;

                const iframe = document.createElement('iframe');
                const encodedId = encodeURIComponent(videoId);
                iframe.src = `https://www.youtube.com/embed/${encodedId}?autoplay=1&mute=1&controls=1&rel=0&playsinline=1&loop=1&playlist=${encodedId}`;
                iframe.title = box.dataset.videoTitle || 'YouTube preview';
                iframe.referrerPolicy = 'strict-origin-when-cross-origin';
                iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
                iframe.allowFullscreen = true;
                box.appendChild(iframe);
                box.classList.add('is-playing');
            }, 140);
        });

        box.addEventListener('mouseleave', () => {
            if (hoverTimer) {
                window.clearTimeout(hoverTimer);
                hoverTimer = null;
            }
            const iframe = box.querySelector('iframe');
            if (iframe) iframe.remove();
            box.classList.remove('is-playing');
        });
    });
}

function renderProjects() {
    const grid = document.getElementById('projectsGrid');
    const countEl = document.getElementById('projectsCount');
    const filterBanner = document.getElementById('timelineProjectFilterBanner');
    const query = state.projectQuery.trim().toLowerCase();
    const allProjects = portfolioData.projects || [];
    const slotOptions = getTimelineSlotOptions();

    if (filterBanner) {
        if (state.activeTimelineSlotFilter) {
            const matchedSlot = slotOptions.find((s) => s.id === state.activeTimelineSlotFilter);
            filterBanner.style.display = 'flex';
            filterBanner.innerHTML = `
                <span>Showing projects elaborated under <strong>${escapeHtml(matchedSlot?.label || state.activeTimelineSlotFilter)}</strong></span>
                <button type="button" class="btn btn-secondary btn-sm" id="clearTimelineSlotFilterBtn">Show All ${allProjects.length} Projects</button>
            `;
        } else {
            filterBanner.style.display = 'none';
            filterBanner.innerHTML = '';
        }
    }

    const items = allProjects
        .map((p, realIdx) => ({ p, realIdx }))
        .filter(({ p, realIdx }) => {
            if (isEditing('project', realIdx)) return true;
            if (state.activeTimelineSlotFilter) {
                if (p.inElaboratedTimeline === false || p.timelineSlot !== state.activeTimelineSlotFilter) return false;
            }
            const cat = Array.isArray(p.category) ? p.category : [];
            const matchesFilter =
                state.projectFilter === 'all' ||
                (state.projectFilter === 'has-video' ? Boolean(extractYouTubeId(p.videoId)) :
                    state.projectFilter === 'highlighted' ? Boolean(p.highlighted) : cat.includes(state.projectFilter));

            if (!matchesFilter) return false;
            if (!query) return true;

            const haystack = `${p.title} ${p.badge} ${p.context} ${p.description} ${(p.tech || []).join(' ')}`.toLowerCase();
            return haystack.includes(query);
        });

    if (countEl) {
        countEl.textContent = `Showing ${items.length} of ${allProjects.length} projects`;
    }

    if (items.length === 0) {
        grid.innerHTML = `<div class="empty-state">No projects match your filter.</div>`;
        return;
    }

    const categories = ['uwaterloo', 'embedded', 'vision', 'iot'];

    grid.innerHTML = items.map(({ p: project, realIdx }) => {
        if (isEditing('project', realIdx) && isOwnerLoggedIn()) {
            return `
                <article class="project-card inline-editor-box" id="proj-${escapeHtml(project.id)}">
                    <strong style="color:var(--amber);font-size:0.88rem;">Editing Project #${realIdx + 1} In-Page</strong>
                    <div class="studio-field"><label>Title</label><input class="studio-input" id="epTitle-${realIdx}" value="${escapeHtml(project.title)}"></div>
                    <div class="studio-grid-2">
                        <div class="studio-field"><label>Badge</label><input class="studio-input" id="epBadge-${realIdx}" value="${escapeHtml(project.badge)}"></div>
                        <div class="studio-field"><label>Display Term</label><input class="studio-input" id="epTerm-${realIdx}" value="${escapeHtml(project.term)}"></div>
                    </div>
                    <div class="studio-grid-2">
                        <div class="studio-field"><label>Date (YYYY-MM)</label><input class="studio-input" id="epSortDate-${realIdx}" placeholder="2026-06" value="${escapeHtml(project.sortDate || '')}"></div>
                        <div class="studio-field">
                            <label>Elaborated Timeline Placement</label>
                            <select class="studio-select" id="epTimelineSlot-${realIdx}">
                                ${slotOptions.map((opt) => `<option value="${escapeHtml(opt.id)}" ${project.timelineSlot === opt.id ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`).join('')}
                            </select>
                        </div>
                    </div>
                    <label class="studio-checkbox">
                        <input type="checkbox" id="epInElaborated-${realIdx}" ${project.inElaboratedTimeline !== false ? 'checked' : ''}>
                        Show in selected Timeline Elaborated section
                    </label>
                    <div class="studio-field"><label>Context</label><input class="studio-input" id="epContext-${realIdx}" value="${escapeHtml(project.context)}"></div>
                    <div class="studio-field"><label>Description</label><textarea class="studio-textarea" id="epDesc-${realIdx}">${escapeHtml(project.description)}</textarea></div>
                    <div class="studio-grid-2">
                        <div class="studio-field"><label>YouTube Video Link / ID</label><input class="studio-input" id="epVideo-${realIdx}" placeholder="https://youtube.com/watch?v=..." value="${escapeHtml(project.videoId || '')}"></div>
                        <div class="studio-field"><label>GitHub URL (blank = Pending Github)</label><input class="studio-input" id="epGithub-${realIdx}" placeholder="https://github.com/Tilak-TR10/..." value="${escapeHtml(project.githubUrl || '')}"></div>
                    </div>
                    <div class="studio-grid-2">
                        <div class="studio-field">
                            <label>Card Cover Image File (optional)</label>
                            <input type="file" accept="image/*" class="studio-input" style="padding:0.32rem;" data-ep-imgfile="${realIdx}">
                        </div>
                        <div class="studio-field">
                            <label>Or Cover Image URL</label>
                            <input class="studio-input" id="epImgUrl-${realIdx}" placeholder="Auto uses YouTube thumbnail" value="${escapeHtml(project.imageUrl || '')}">
                        </div>
                    </div>
                    <div class="studio-grid-2">
                        <div class="studio-field"><label>Tech Tags (comma-separated)</label><input class="studio-input" id="epTech-${realIdx}" value="${escapeHtml((project.tech || []).join(', '))}"></div>
                        <div class="studio-field"><label>Award Badge (optional)</label><input class="studio-input" id="epAward-${realIdx}" value="${escapeHtml(project.award || '')}"></div>
                    </div>
                    <div style="display:flex;gap:0.65rem;flex-wrap:wrap;align-items:center;">
                        ${categories.map((cat) => `
                            <label class="owner-check-pill">
                                <input type="checkbox" class="ep-cat-${realIdx}" value="${cat}" ${(project.category || []).includes(cat) ? 'checked' : ''}>
                                ${cat}
                            </label>
                        `).join('')}
                    </div>
                    <div class="inline-editor-actions">
                        <button type="button" class="btn btn-sm studio-btn-danger" data-del-proj="${realIdx}">Delete</button>
                        <button type="button" class="btn btn-secondary btn-sm" data-inline-cancel="1">Cancel</button>
                        <button type="button" class="btn btn-primary btn-sm" data-save-proj="${realIdx}">Save Project</button>
                    </div>
                </article>
            `;
        }

        const videoId = extractYouTubeId(project.videoId);
        const previewHtml = videoId
            ? buildHoverVideoBox(videoId, project.title, 'Video Mapped')
            : (safeUrl(project.imageUrl, true) !== '#'
                ? `<div class="hover-video-box" style="cursor:default;"><img src="${escapeHtml(safeUrl(project.imageUrl, true))}" alt="${escapeHtml(project.title)}" loading="lazy"></div>`
                : '');

        const ownerBar = isOwnerLoggedIn()
            ? `
                <div class="owner-card-controls">
                    <label class="owner-check-pill"><input type="checkbox" data-proj-hl="${realIdx}" ${project.highlighted ? 'checked' : ''}> Top Strip</label>
                    <label class="owner-check-pill"><input type="checkbox" data-proj-tl="${realIdx}" ${project.inElaboratedTimeline !== false ? 'checked' : ''}> Elaborated TL</label>
                    <button type="button" class="owner-mini-btn" data-proj-up="${realIdx}" title="Move Up">&uarr;</button>
                    <button type="button" class="owner-mini-btn" data-proj-down="${realIdx}" title="Move Down">&darr;</button>
                    <button type="button" class="pencil-edit-btn" data-inline-edit="project" data-inline-key="${realIdx}" title="Edit Project">${pencilIconSvg()}</button>
                </div>
            `
            : '';

        const isTimelineSpotlit = state.selectedTimelineId && project.inElaboratedTimeline !== false && project.timelineSlot === state.selectedTimelineId;

        const awardHtml = project.award
            ? `<div class="project-award">&#127942; ${escapeHtml(project.award)}</div>`
            : '';

        let githubHtml;
        if (project.githubUrl) {
            const meta = state.repoMetaByUrl[project.githubUrl];
            const metaBadge = meta?.language
                ? `<span class="repo-meta-badge">${escapeHtml(meta.language)}${meta.stars > 0 ? ` &middot; &#9733; ${meta.stars}` : ''}</span>`
                : '';
            githubHtml = `<span class="github-map"><a href="${escapeHtml(safeUrl(project.githubUrl))}" target="_blank" rel="noopener noreferrer" class="card-link">GitHub Repo &rarr;</a>${metaBadge}</span>`;
        } else {
            githubHtml = `<span class="github-map"><a href="${escapeHtml(safeUrl(portfolioData.contact.githubUrl))}" target="_blank" rel="noopener noreferrer" class="card-link">GitHub</a><span class="pending-badge">(Pending Github)</span></span>`;
        }

        const videoBtnHtml = videoId
            ? `<button type="button" class="card-link" data-video-id="${escapeHtml(videoId)}" data-video-title="${escapeHtml(project.title)}">&#9654; Watch Video</button>`
            : '';

        return `
            <article class="project-card spotlight-card ${isTimelineSpotlit ? 'is-timeline-spotlight' : ''}" id="proj-${escapeHtml(project.id)}">
                ${previewHtml}
                <div class="project-body">
                    ${ownerBar}
                    <div class="project-top">
                        <div class="project-badges">
                            <span class="project-badge">${escapeHtml(project.badge)}</span>
                        </div>
                        <span class="project-term">${escapeHtml(project.term)}</span>
                    </div>
                    <h3 class="project-title">${escapeHtml(project.title)}</h3>
                    <div class="project-context">${escapeHtml(project.context)}</div>
                    <p class="project-desc">${escapeHtml(project.description)}</p>
                    ${awardHtml}
                    <div class="tech-tags">
                        ${(project.tech || []).map((t) => `<span>${escapeHtml(t)}</span>`).join('')}
                    </div>
                    <div class="project-footer">
                        ${githubHtml}
                        ${videoBtnHtml}
                    </div>
                </div>
            </article>
        `;
    }).join('');

    bindHoverVideoBoxes(grid);
}

/* ==========================================
   EDUCATION, AWARDS, SKILLS, CONTACT (IN-PAGE EDIT)
   ========================================== */
function renderEducationAndAwards() {
    const eduList = document.getElementById('educationList');
    const awardList = document.getElementById('awardsList');

    if (eduList) {
        eduList.innerHTML = (portfolioData.education || []).map((edu, idx) => {
            if (isEditing('edu', idx) && isOwnerLoggedIn()) {
                return `
                    <article class="edu-card inline-editor-box">
                        <strong style="color:var(--amber);font-size:0.86rem;">Editing Degree</strong>
                        <div class="studio-grid-2">
                            <div class="studio-field"><label>Degree</label><input class="studio-input" id="eduDeg-${idx}" value="${escapeHtml(edu.degree)}"></div>
                            <div class="studio-field"><label>Display Span (e.g. Sep 2025 – Jan 2027)</label><input class="studio-input" id="eduYr-${idx}" value="${escapeHtml(edu.year)}"></div>
                        </div>
                        <div class="studio-grid-2">
                            <div class="studio-field"><label>Start Date (YYYY-MM)</label><input class="studio-input" id="eduStart-${idx}" placeholder="2025-09" value="${escapeHtml(edu.startDate || '')}"></div>
                            <div class="studio-field"><label>End Date (YYYY-MM)</label><input class="studio-input" id="eduEnd-${idx}" placeholder="2027-01" value="${escapeHtml(edu.endDate || '')}"></div>
                        </div>
                        <div class="studio-grid-2">
                            <div class="studio-field"><label>Short Era Label</label><input class="studio-input" id="eduShort-${idx}" value="${escapeHtml(edu.shortLabel || '')}"></div>
                            <div class="studio-field"><label>GPA / CGPA</label><input class="studio-input" id="eduGpa-${idx}" value="${escapeHtml(edu.gpa)}"></div>
                        </div>
                        <div class="studio-field"><label>School</label><input class="studio-input" id="eduSch-${idx}" value="${escapeHtml(edu.school)}"></div>
                        <div class="studio-field"><label>Courses (comma-separated)</label><input class="studio-input" id="eduCrs-${idx}" value="${escapeHtml((edu.courses || []).join(', '))}"></div>
                        <div class="inline-editor-actions">
                            <button type="button" class="btn btn-sm studio-btn-danger" data-del-edu="${idx}">Delete</button>
                            <button type="button" class="btn btn-secondary btn-sm" data-inline-cancel="1">Cancel</button>
                            <button type="button" class="btn btn-primary btn-sm" data-save-edu="${idx}">Save</button>
                        </div>
                    </article>
                `;
            }

            const ownerBar = isOwnerLoggedIn()
                ? `
                    <div class="owner-card-controls">
                        <label class="owner-check-pill"><input type="checkbox" data-edu-tl="${idx}" ${edu.inTimeline !== false ? 'checked' : ''}> Show in Timeline</label>
                        <button type="button" class="pencil-edit-btn" data-inline-edit="edu" data-inline-key="${idx}" title="Edit Degree">${pencilIconSvg()}</button>
                    </div>
                `
                : '';

            const coursesHtml = edu.courses?.length
                ? `<div class="course-list">${edu.courses.map((c) => `<span>${escapeHtml(c)}</span>`).join('')}</div>`
                : '';

            return `
                <article class="edu-card spotlight-card">
                    ${ownerBar}
                    <div class="edu-header">
                        <h3 class="edu-degree">${escapeHtml(edu.degree)}</h3>
                        <span class="edu-year">${escapeHtml(edu.year)}</span>
                    </div>
                    <div class="edu-school">${escapeHtml(edu.school)}</div>
                    <div class="edu-gpa">${escapeHtml(edu.gpa)}</div>
                    ${coursesHtml}
                </article>
            `;
        }).join('');
    }

    if (awardList) {
        awardList.innerHTML = (portfolioData.awards || []).map((aw, idx) => {
            if (isEditing('award', idx) && isOwnerLoggedIn()) {
                return `
                    <article class="award-card inline-editor-box">
                        <strong style="color:var(--amber);font-size:0.86rem;">Editing Award</strong>
                        <div class="studio-grid-2">
                            <div class="studio-field"><label>Rank</label><input class="studio-input" id="awRank-${idx}" value="${escapeHtml(aw.rank)}"></div>
                            <div class="studio-field"><label>Title</label><input class="studio-input" id="awTitle-${idx}" value="${escapeHtml(aw.title)}"></div>
                        </div>
                        <div class="studio-grid-2">
                            <div class="studio-field"><label>Display Date (e.g. Feb 2023)</label><input class="studio-input" id="awDate-${idx}" value="${escapeHtml(aw.date || '')}"></div>
                            <div class="studio-field"><label>Sort Date (YYYY-MM)</label><input class="studio-input" id="awSortDate-${idx}" placeholder="2023-02" value="${escapeHtml(aw.sortDate || '')}"></div>
                        </div>
                        <div class="studio-field">
                            <label>Linked Project (pairs Achievement in Gold above Project)</label>
                            <select class="studio-select" id="awProj-${idx}">
                                <option value="">None (Standalone)</option>
                                ${(portfolioData.projects || []).map((p) => `<option value="${escapeHtml(p.id)}" ${aw.projectId === p.id ? 'selected' : ''}>${escapeHtml(p.title)}</option>`).join('')}
                            </select>
                        </div>
                        <div class="studio-field"><label>Description</label><textarea class="studio-textarea" id="awDesc-${idx}">${escapeHtml(aw.desc)}</textarea></div>
                        <div class="inline-editor-actions">
                            <button type="button" class="btn btn-sm studio-btn-danger" data-del-aw="${idx}">Delete</button>
                            <button type="button" class="btn btn-secondary btn-sm" data-inline-cancel="1">Cancel</button>
                            <button type="button" class="btn btn-primary btn-sm" data-save-aw="${idx}">Save</button>
                        </div>
                    </article>
                `;
            }

            const ownerBar = isOwnerLoggedIn()
                ? `
                    <div class="owner-card-controls" style="width:100%;">
                        <button type="button" class="pencil-edit-btn" data-inline-edit="award" data-inline-key="${idx}" title="Edit Award">${pencilIconSvg()}</button>
                    </div>
                `
                : '';

            return `
                <article class="award-card spotlight-card" style="flex-direction:column;">
                    ${ownerBar}
                    <div style="display:flex;gap:0.9rem;align-items:flex-start;width:100%;">
                        <span class="award-rank">${escapeHtml(aw.rank)}</span>
                        <div style="flex:1;">
                            <div class="award-title">${escapeHtml(aw.title)}</div>
                            <div class="award-desc">${escapeHtml(aw.desc)}</div>
                        </div>
                    </div>
                </article>
            `;
        }).join('');
    }
}

function renderSkills() {
    const grid = document.getElementById('skillsGrid');
    if (!grid) return;
    grid.innerHTML = (portfolioData.skills || []).map((group, idx) => {
        if (isEditing('skill', idx) && isOwnerLoggedIn()) {
            return `
                <div class="skill-box inline-editor-box">
                    <strong style="color:var(--amber);font-size:0.86rem;">Editing Skill Group</strong>
                    <div class="studio-field"><label>Category</label><input class="studio-input" id="skCat-${idx}" value="${escapeHtml(group.category)}"></div>
                    <div class="studio-field"><label>Skills (comma-separated)</label><textarea class="studio-textarea" id="skItems-${idx}">${escapeHtml((group.items || []).join(', '))}</textarea></div>
                    <div class="inline-editor-actions">
                        <button type="button" class="btn btn-sm studio-btn-danger" data-del-sk="${idx}">Delete</button>
                        <button type="button" class="btn btn-secondary btn-sm" data-inline-cancel="1">Cancel</button>
                        <button type="button" class="btn btn-primary btn-sm" data-save-sk="${idx}">Save</button>
                    </div>
                </div>
            `;
        }
        const pencil = isOwnerLoggedIn()
            ? `<button type="button" class="pencil-edit-btn" data-inline-edit="skill" data-inline-key="${idx}" title="Edit Skill Group">${pencilIconSvg()}</button>`
            : '';
        return `
            <div class="skill-box spotlight-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.85rem;">
                    <h3 style="margin-bottom:0;">${escapeHtml(group.category)}</h3>
                    ${pencil}
                </div>
                <div class="skill-chips">
                    ${(group.items || []).map((item) => `<span>${escapeHtml(item)}</span>`).join('')}
                </div>
            </div>
        `;
    }).join('');
}

function renderContact() {
    const grid = document.getElementById('contactGrid');
    const editor = document.getElementById('contactInlineEditor');
    if (!grid) return;
    const c = portfolioData.contact;

    if (editor) {
        if (isEditing('contact', 'main') && isOwnerLoggedIn()) {
            editor.style.display = 'flex';
            editor.innerHTML = `
                <strong style="color:var(--amber);font-size:0.88rem;">Editing Contact &amp; Lab Links In-Page</strong>
                <div class="studio-field"><label>Email</label><input class="studio-input" id="ceEmail" value="${escapeHtml(c.email)}"></div>
                <div class="studio-grid-2">
                    <div class="studio-field"><label>ERAB Lab URL</label><input class="studio-input" id="ceLabUrl" value="${escapeHtml(c.labUrl || 'https://www.erablab.com/people.html')}"></div>
                    <div class="studio-field"><label>ERAB Lab Label</label><input class="studio-input" id="ceLabLbl" value="${escapeHtml(c.labLabel || 'erablab.com/people.html')}"></div>
                </div>
                <div class="studio-grid-2">
                    <div class="studio-field"><label>LinkedIn URL</label><input class="studio-input" id="ceLiUrl" value="${escapeHtml(c.linkedinUrl)}"></div>
                    <div class="studio-field"><label>LinkedIn Label</label><input class="studio-input" id="ceLiLbl" value="${escapeHtml(c.linkedinLabel)}"></div>
                </div>
                <div class="studio-grid-2">
                    <div class="studio-field"><label>GitHub URL</label><input class="studio-input" id="ceGhUrl" value="${escapeHtml(c.githubUrl)}"></div>
                    <div class="studio-field"><label>GitHub Label</label><input class="studio-input" id="ceGhLbl" value="${escapeHtml(c.githubLabel)}"></div>
                </div>
                <div class="studio-grid-2">
                    <div class="studio-field"><label>YouTube URL</label><input class="studio-input" id="ceYtUrl" value="${escapeHtml(c.youtubeUrl)}"></div>
                    <div class="studio-field"><label>YouTube Label</label><input class="studio-input" id="ceYtLbl" value="${escapeHtml(c.youtubeLabel)}"></div>
                </div>
                <div class="inline-editor-actions">
                    <button type="button" class="btn btn-secondary btn-sm" data-inline-cancel="1">Cancel</button>
                    <button type="button" class="btn btn-primary btn-sm" id="ceSaveBtn">Save Contact</button>
                </div>
            `;
            document.getElementById('ceSaveBtn')?.addEventListener('click', () => {
                saveMutation((d) => {
                    d.contact.email = document.getElementById('ceEmail').value.trim();
                    d.contact.labUrl = document.getElementById('ceLabUrl').value.trim();
                    d.contact.labLabel = document.getElementById('ceLabLbl').value.trim();
                    d.contact.linkedinUrl = document.getElementById('ceLiUrl').value.trim();
                    d.contact.linkedinLabel = document.getElementById('ceLiLbl').value.trim();
                    d.contact.githubUrl = document.getElementById('ceGhUrl').value.trim();
                    d.contact.githubLabel = document.getElementById('ceGhLbl').value.trim();
                    d.contact.youtubeUrl = document.getElementById('ceYtUrl').value.trim();
                    d.contact.youtubeLabel = document.getElementById('ceYtLbl').value.trim();
                }, true);
            });
        } else {
            editor.style.display = 'none';
            editor.innerHTML = '';
        }
    }

    const labUrl = safeUrl(c.labUrl || 'https://www.erablab.com/people.html');
    const labLabel = c.labLabel || 'erablab.com/people.html';

    grid.innerHTML = `
        <a href="${escapeHtml(safeUrl(`mailto:${c.email}`))}" class="contact-card spotlight-card magnetic">
            <div class="contact-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
            </div>
            <div>
                <div class="contact-label">Email</div>
                <div class="contact-value">${escapeHtml(c.email)}</div>
            </div>
        </a>

        <a href="${escapeHtml(labUrl)}" target="_blank" rel="noopener noreferrer" class="contact-card spotlight-card magnetic">
            <div class="contact-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M9 3h6M10 3v6l-5 8a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-8V3" />
                </svg>
            </div>
            <div>
                <div class="contact-label">ERAB Lab People</div>
                <div class="contact-value">${escapeHtml(labLabel)}</div>
            </div>
        </a>

        <a href="${escapeHtml(safeUrl(c.linkedinUrl))}" target="_blank" rel="noopener noreferrer" class="contact-card spotlight-card magnetic">
            <div class="contact-icon">
                <svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854V1.146zm4.943 12.248V6.169H2.542v7.225h2.401zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248-.822 0-1.359.54-1.359 1.248 0 .694.521 1.248 1.327 1.248h.016zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016a5.54 5.54 0 0 1 .016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225h2.4z" />
                </svg>
            </div>
            <div>
                <div class="contact-label">LinkedIn</div>
                <div class="contact-value">${escapeHtml(c.linkedinLabel)}</div>
            </div>
        </a>

        <a href="${escapeHtml(safeUrl(c.githubUrl))}" target="_blank" rel="noopener noreferrer" class="contact-card spotlight-card magnetic">
            <div class="contact-icon">
                <svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
                </svg>
            </div>
            <div>
                <div class="contact-label">GitHub</div>
                <div class="contact-value">${escapeHtml(c.githubLabel)}</div>
            </div>
        </a>

        <a href="${escapeHtml(safeUrl(c.youtubeUrl))}" target="_blank" rel="noopener noreferrer" class="contact-card spotlight-card magnetic">
            <div class="contact-icon">
                <svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M8.051 1.999h.089c.822.003 4.987.033 6.11.335a2.01 2.01 0 0 1 1.415 1.42c.101.38.172.883.22 1.402l.01.104.022.26.008.104c.065.914.073 1.77.074 1.957v.075c-.001.194-.01 1.108-.082 2.06l-.008.105-.009.104c-.05.572-.124 1.14-.235 1.558a2.007 2.007 0 0 1-1.415 1.42c-1.16.312-5.569.334-6.18.335h-.142c-.309 0-1.587-.006-2.927-.052l-.17-.006-.087-.004-.171-.007-.171-.007c-1.11-.049-2.167-.128-2.654-.26a2.007 2.007 0 0 1-1.415-1.419c-.111-.417-.185-.986-.235-1.558L.09 9.82l-.008-.104A31.4 31.4 0 0 1 0 7.68v-.123c.002-.215.01-.958.064-1.778l.007-.103.003-.052.008-.104.022-.26.01-.104c.048-.519.119-1.023.22-1.402a2.007 2.007 0 0 1 1.415-1.42c.487-.13 1.544-.21 2.654-.26l.17-.007.172-.006.086-.003.171-.007A99.788 99.788 0 0 1 7.858 2h.193zM6.4 5.209v4.818l4.157-2.408L6.4 5.209z" />
                </svg>
            </div>
            <div>
                <div class="contact-label">YouTube</div>
                <div class="contact-value">${escapeHtml(c.youtubeLabel)}</div>
            </div>
        </a>
    `;
}

/* ==========================================
   IN-PAGE EDITING EVENT DELEGATION
   ========================================== */
function bindInPageEditingEvents() {
    document.getElementById('editHeroInlineBtn')?.addEventListener('click', () => {
        state.editingTarget = isEditing('hero', 'main') ? null : { kind: 'hero', key: 'main' };
        renderProfileAndMetrics();
    });

    document.getElementById('editPhotoInlineBtn')?.addEventListener('click', () => {
        state.editingTarget = isEditing('photo', 'main') ? null : { kind: 'photo', key: 'main' };
        renderProfileAndMetrics();
    });

    document.getElementById('editContactInlineBtn')?.addEventListener('click', () => {
        state.editingTarget = isEditing('contact', 'main') ? null : { kind: 'contact', key: 'main' };
        renderContact();
    });

    document.getElementById('addTimelineBtn')?.addEventListener('click', () => {
        state.addingTimeline = !state.addingTimeline;
        renderTimeline();
    });

    document.getElementById('addProjectBtn')?.addEventListener('click', () => {
        saveMutation((d) => {
            d.projects.unshift({
                id: makeId('proj'),
                highlighted: true,
                inElaboratedTimeline: true,
                timelineSlot: 'edu-meng',
                sortDate: '2026-06',
                title: 'New Project',
                badge: 'Robotics / AI',
                term: '2026',
                context: 'Project Context',
                category: ['uwaterloo'],
                description: 'Describe what you built.',
                tech: ['Python'],
                videoId: null,
                imageUrl: null,
                githubUrl: null
            });
            state.editingTarget = { kind: 'project', key: 0 };
        }, false);
    });

    document.getElementById('addExperienceBtn')?.addEventListener('click', () => {
        saveMutation((d) => {
            d.experience.unshift({
                id: makeId('exp'),
                title: 'New Role',
                organization: 'Organization',
                date: '2026',
                sortDate: '2026-06',
                kind: 'experience',
                isVolunteer: false,
                inTimeline: true,
                bullets: ['Key achievement or responsibility.']
            });
            state.editingTarget = { kind: 'exp', key: 0 };
        }, false);
    });

    document.getElementById('addEduBtn')?.addEventListener('click', () => {
        saveMutation((d) => {
            d.education.unshift({
                id: makeId('edu'),
                degree: 'New Degree',
                shortLabel: 'New Degree',
                year: '2026',
                startDate: '2025-09',
                endDate: '2026-06',
                inTimeline: true,
                school: 'Institution',
                gpa: 'GPA',
                courses: []
            });
            state.editingTarget = { kind: 'edu', key: 0 };
        }, false);
    });

    document.getElementById('addAwardBtn')?.addEventListener('click', () => {
        saveMutation((d) => {
            d.awards.unshift({
                id: makeId('aw'),
                rank: '1st Place',
                title: 'New Award',
                desc: 'Award details.'
            });
            state.editingTarget = { kind: 'award', key: 0 };
        }, false);
    });

    document.getElementById('addSkillBtn')?.addEventListener('click', () => {
        saveMutation((d) => {
            d.skills.push({
                id: makeId('sk'),
                category: 'New Skill Group',
                items: ['Skill 1', 'Skill 2']
            });
            state.editingTarget = { kind: 'skill', key: d.skills.length - 1 };
        }, false);
    });

    document.addEventListener('click', (e) => {
        const target = e.target instanceof Element ? e.target : null;
        if (!target) return;

        const cancelBtn = target.closest('[data-inline-cancel]');
        if (cancelBtn) {
            state.editingTarget = null;
            renderAllSections();
            return;
        }

        const editBtn = target.closest('[data-inline-edit]');
        if (editBtn) {
            e.preventDefault();
            e.stopPropagation();
            const kind = editBtn.dataset.inlineEdit;
            const rawKey = editBtn.dataset.inlineKey;
            const key = /^\d+$/.test(rawKey) ? Number(rawKey) : rawKey;
            state.editingTarget = isEditing(kind, key) ? null : { kind, key };
            renderAllSections();
            return;
        }

        // Save Metric
        const saveMetric = target.closest('[data-save-metric]');
        if (saveMetric) {
            const idx = Number(saveMetric.dataset.saveMetric);
            saveMutation((d) => {
                d.metrics[idx].value = document.getElementById(`meVal-${idx}`).value.trim();
                d.metrics[idx].label = document.getElementById(`meLbl-${idx}`).value.trim();
            }, true);
            return;
        }

        // Save / Move / Delete Project
        const saveProj = target.closest('[data-save-proj]');
        if (saveProj) {
            const idx = Number(saveProj.dataset.saveProj);
            saveMutation((d) => {
                const p = d.projects[idx];
                p.title = document.getElementById(`epTitle-${idx}`).value.trim();
                p.badge = document.getElementById(`epBadge-${idx}`).value.trim();
                p.term = document.getElementById(`epTerm-${idx}`).value.trim();
                p.sortDate = document.getElementById(`epSortDate-${idx}`).value.trim() || p.sortDate || '2026-06';
                p.timelineSlot = document.getElementById(`epTimelineSlot-${idx}`).value || 'edu-meng';
                p.inElaboratedTimeline = Boolean(document.getElementById(`epInElaborated-${idx}`)?.checked);
                p.context = document.getElementById(`epContext-${idx}`).value.trim();
                p.description = document.getElementById(`epDesc-${idx}`).value.trim();
                p.videoId = extractYouTubeId(document.getElementById(`epVideo-${idx}`).value) || null;
                p.githubUrl = document.getElementById(`epGithub-${idx}`).value.trim() || null;
                p.imageUrl = document.getElementById(`epImgUrl-${idx}`).value.trim() || null;
                p.award = document.getElementById(`epAward-${idx}`).value.trim() || undefined;
                p.tech = document.getElementById(`epTech-${idx}`).value.split(',').map((s) => s.trim()).filter(Boolean);
                p.category = Array.from(document.querySelectorAll(`.ep-cat-${idx}:checked`)).map((cb) => cb.value);
            }, true);
            return;
        }

        const delProj = target.closest('[data-del-proj]');
        if (delProj) {
            const idx = Number(delProj.dataset.delProj);
            saveMutation((d) => d.projects.splice(idx, 1), true);
            return;
        }

        const upProj = target.closest('[data-proj-up]');
        if (upProj) {
            saveMutation((d) => moveItem(d.projects, Number(upProj.dataset.projUp), -1), false);
            return;
        }

        const downProj = target.closest('[data-proj-down]');
        if (downProj) {
            saveMutation((d) => moveItem(d.projects, Number(downProj.dataset.projDown), 1), false);
            return;
        }

        // Save / Delete Experience
        const saveExp = target.closest('[data-save-exp]');
        if (saveExp) {
            const idx = Number(saveExp.dataset.saveExp);
            saveMutation((d) => {
                const ex = d.experience[idx];
                ex.title = document.getElementById(`eeTitle-${idx}`).value.trim();
                ex.date = document.getElementById(`eeDate-${idx}`).value.trim();
                ex.sortDate = document.getElementById(`eeSortDate-${idx}`)?.value.trim() || ex.sortDate;
                const kindVal = document.getElementById(`eeKind-${idx}`)?.value || 'experience';
                ex.kind = kindVal;
                ex.isVolunteer = kindVal === 'volunteer';
                ex.organization = document.getElementById(`eeOrg-${idx}`).value.trim();
                ex.linkUrl = document.getElementById(`eeLinkUrl-${idx}`).value.trim() || undefined;
                ex.linkLabel = document.getElementById(`eeLinkLbl-${idx}`).value.trim() || undefined;
                ex.bullets = document.getElementById(`eeBullets-${idx}`).value.split('\n').map((s) => s.trim()).filter(Boolean);
            }, true);
            return;
        }

        const delExp = target.closest('[data-del-exp]');
        if (delExp) {
            saveMutation((d) => d.experience.splice(Number(delExp.dataset.delExp), 1), true);
            return;
        }

        // Save / Delete Education
        const saveEdu = target.closest('[data-save-edu]');
        if (saveEdu) {
            const idx = Number(saveEdu.dataset.saveEdu);
            saveMutation((d) => {
                const ed = d.education[idx];
                ed.degree = document.getElementById(`eduDeg-${idx}`).value.trim();
                ed.year = document.getElementById(`eduYr-${idx}`).value.trim();
                ed.startDate = document.getElementById(`eduStart-${idx}`).value.trim() || ed.startDate;
                ed.endDate = document.getElementById(`eduEnd-${idx}`).value.trim() || ed.endDate;
                ed.shortLabel = document.getElementById(`eduShort-${idx}`).value.trim() || ed.degree;
                ed.school = document.getElementById(`eduSch-${idx}`).value.trim();
                ed.gpa = document.getElementById(`eduGpa-${idx}`).value.trim();
                ed.courses = document.getElementById(`eduCrs-${idx}`).value.split(',').map((s) => s.trim()).filter(Boolean);
            }, true);
            return;
        }

        const delEdu = target.closest('[data-del-edu]');
        if (delEdu) {
            saveMutation((d) => d.education.splice(Number(delEdu.dataset.delEdu), 1), true);
            return;
        }

        // Save / Delete Award
        const saveAw = target.closest('[data-save-aw]');
        if (saveAw) {
            const idx = Number(saveAw.dataset.saveAw);
            saveMutation((d) => {
                const aw = d.awards[idx];
                aw.rank = document.getElementById(`awRank-${idx}`).value.trim();
                aw.title = document.getElementById(`awTitle-${idx}`).value.trim();
                aw.date = document.getElementById(`awDate-${idx}`).value.trim();
                aw.sortDate = document.getElementById(`awSortDate-${idx}`).value.trim() || aw.sortDate;
                aw.projectId = document.getElementById(`awProj-${idx}`).value || undefined;
                aw.desc = document.getElementById(`awDesc-${idx}`).value.trim();
            }, true);
            return;
        }

        const delAw = target.closest('[data-del-aw]');
        if (delAw) {
            saveMutation((d) => d.awards.splice(Number(delAw.dataset.delAw), 1), true);
            return;
        }

        // Save / Delete Skill
        const saveSk = target.closest('[data-save-sk]');
        if (saveSk) {
            const idx = Number(saveSk.dataset.saveSk);
            saveMutation((d) => {
                const sk = d.skills[idx];
                sk.category = document.getElementById(`skCat-${idx}`).value.trim();
                sk.items = document.getElementById(`skItems-${idx}`).value.split(',').map((s) => s.trim()).filter(Boolean);
            }, true);
            return;
        }

        const delSk = target.closest('[data-del-sk]');
        if (delSk) {
            saveMutation((d) => d.skills.splice(Number(delSk.dataset.delSk), 1), true);
        }
    });

    // Direct checkbox changes on cards (Highlight, Timeline, Pin TL) + Project image upload
    document.addEventListener('change', async (e) => {
        const input = e.target;
        if (!(input instanceof HTMLInputElement)) return;

        if (input.dataset.epImgfile !== undefined) {
            const idx = Number(input.dataset.epImgfile);
            const file = input.files?.[0];
            if (!file) return;
            try {
                const dataUrl = await resizeImageFileToDataUrl(file, 640);
                const urlInput = document.getElementById(`epImgUrl-${idx}`);
                if (urlInput) urlInput.value = dataUrl;
            } catch (err) {
                alert(err.message);
            }
            return;
        }

        if (input.dataset.projHl !== undefined) {
            saveMutation((d) => { d.projects[Number(input.dataset.projHl)].highlighted = input.checked; });
            return;
        }
        if (input.dataset.projTl !== undefined) {
            saveMutation((d) => { d.projects[Number(input.dataset.projTl)].inElaboratedTimeline = input.checked; });
            return;
        }

        if (input.dataset.expTl !== undefined) {
            saveMutation((d) => { d.experience[Number(input.dataset.expTl)].inTimeline = input.checked; });
            return;
        }

        if (input.dataset.eduTl !== undefined) {
            saveMutation((d) => { d.education[Number(input.dataset.eduTl)].inTimeline = input.checked; });
            return;
        }

        if (input.dataset.awTl !== undefined) {
            saveMutation((d) => { d.awards[Number(input.dataset.awTl)].inTimeline = input.checked; });
        }
    });
}

async function enrichGitHubMeta() {
    try {
        const cached = sessionStorage.getItem('tr_github_repos');
        let repos = cached ? JSON.parse(cached) : null;
        if (!repos) {
            const resp = await fetch('https://api.github.com/users/Tilak-TR10/repos?per_page=100');
            if (!resp.ok) return;
            repos = await resp.json();
            sessionStorage.setItem('tr_github_repos', JSON.stringify(repos));
        }
        repos.forEach((r) => {
            state.repoMetaByUrl[r.html_url] = {
                language: r.language,
                stars: r.stargazers_count || 0
            };
        });
        renderProjects();
    } catch {
        // Offline or rate-limited
    }
}

/* ==========================================
   MODAL PLAYER & THEME
   ========================================== */
function openVideo(videoId, title = 'Project Demo') {
    const cleanId = extractYouTubeId(videoId);
    if (!cleanId) return;
    const modal = document.getElementById('videoModal');
    const player = document.getElementById('modalPlayer');
    const titleEl = document.getElementById('modalTitle');
    const ytLink = document.getElementById('modalYoutubeLink');

    titleEl.textContent = title;
    ytLink.href = `https://www.youtube.com/watch?v=${encodeURIComponent(cleanId)}`;
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    player.src = `https://www.youtube.com/embed/${encodeURIComponent(cleanId)}?autoplay=1&rel=0`;
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeVideoModal() {
    const modal = document.getElementById('videoModal');
    const player = document.getElementById('modalPlayer');
    modal.classList.remove('active');
    player.src = '';
    document.body.style.overflow = '';
}

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('tr_theme', theme);
    const icon = document.getElementById('themeIcon');
    if (!icon) return;
    if (theme === 'dark') {
        icon.innerHTML = '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';
    } else {
        icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    }
}

function renderAllSections() {
    renderProfileAndMetrics();
    initTypedRoles();
    renderTimeline();
    renderExperience();
    renderScrollingHighlights();
    renderProjects();
    renderEducationAndAwards();
    renderSkills();
    renderContact();
}

window.PortfolioApp = {
    DRAFT_STORAGE_KEY,
    cloneData,
    extractYouTubeId,
    getData: () => portfolioData,
    setData: (nextData) => {
        portfolioData = nextData;
        try {
            localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(nextData));
        } catch {
            // Storage quota exceeded
        }
        renderAllSections();
    },
    resetData: () => {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        portfolioData = cloneData(DEFAULT_PORTFOLIO_DATA);
        state.editingTarget = null;
        renderAllSections();
        return portfolioData;
    },
    renderAll: renderAllSections
};

document.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem('tr_theme') || 'dark';
    applyTheme(savedTheme);

    initNeuralNetworkCanvas();
    initCursorEffects();
    initScrollReveal();

    renderAllSections();
    initTimelineInteractions();
    bindInPageEditingEvents();
    enrichGitHubMeta();

    document.getElementById('timelineInspector')?.addEventListener('click', (e) => {
        const focusBtn = e.target instanceof Element ? e.target.closest('[data-focus-slot-projects]') : null;
        if (focusBtn?.dataset.focusSlotProjects) {
            state.activeTimelineSlotFilter = focusBtn.dataset.focusSlotProjects;
            state.projectFilter = 'all';
            document.querySelectorAll('#projectFilters .filter-btn').forEach((b) => {
                b.classList.toggle('active', b.dataset.filter === 'all');
            });
            renderProjects();
            document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
        }
    });

    document.getElementById('timelineProjectFilterBanner')?.addEventListener('click', (e) => {
        if (e.target instanceof Element && e.target.closest('#clearTimelineSlotFilterBtn')) {
            state.activeTimelineSlotFilter = null;
            renderProjects();
        }
    });

    document.getElementById('timelineFilters')?.addEventListener('click', (e) => {
        const btn = e.target instanceof Element ? e.target.closest('.filter-btn') : null;
        if (!btn) return;
        document.querySelectorAll('#timelineFilters .filter-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.timelineFilter = btn.dataset.filter;
        renderTimeline();
    });

    document.getElementById('projectFilters')?.addEventListener('click', (e) => {
        const btn = e.target instanceof Element ? e.target.closest('.filter-btn') : null;
        if (!btn) return;
        document.querySelectorAll('#projectFilters .filter-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.projectFilter = btn.dataset.filter;
        renderProjects();
    });

    document.getElementById('projectSearch')?.addEventListener('input', (e) => {
        state.projectQuery = e.target.value;
        renderProjects();
    });

    document.getElementById('themeToggle')?.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    const mobileBtn = document.getElementById('mobileMenuBtn');
    const navLinksList = document.getElementById('navLinks');
    mobileBtn?.addEventListener('click', () => {
        const isOpen = navLinksList.classList.toggle('open');
        mobileBtn.setAttribute('aria-expanded', String(isOpen));
    });

    navLinksList?.addEventListener('click', (e) => {
        if (e.target instanceof Element && e.target.tagName === 'A') {
            navLinksList.classList.remove('open');
            mobileBtn?.setAttribute('aria-expanded', 'false');
        }
    });

    document.addEventListener('click', (e) => {
        if (e.target instanceof Element && e.target.closest('.pencil-edit-btn, .owner-card-controls, .inline-editor-box')) {
            return;
        }
        const trigger = e.target instanceof Element ? e.target.closest('[data-video-id]') : null;
        if (trigger) {
            openVideo(trigger.dataset.videoId, trigger.dataset.videoTitle);
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeVideoModal();
            return;
        }
        if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof Element && e.target.matches('.hover-video-box[data-video-id]')) {
            e.preventDefault();
            openVideo(e.target.dataset.videoId, e.target.dataset.videoTitle);
        }
    });

    document.getElementById('closeModalBtn')?.addEventListener('click', closeVideoModal);
    document.getElementById('videoModal')?.addEventListener('click', (e) => {
        if (e.target.id === 'videoModal') {
            closeVideoModal();
        }
    });

    const sections = document.querySelectorAll('main section[id]');
    const navLinks = document.querySelectorAll('.nav-links a');

    window.addEventListener('scroll', () => {
        let current = 'about';
        sections.forEach((section) => {
            if (window.scrollY >= section.offsetTop - 180) {
                current = section.getAttribute('id');
            }
        });

        navLinks.forEach((link) => {
            const isActive = link.getAttribute('href') === `#${current}`;
            link.classList.toggle('active', isActive);
        });
    }, { passive: true });
});
