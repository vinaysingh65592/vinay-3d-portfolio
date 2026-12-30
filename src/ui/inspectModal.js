import { escapeHtml, sanitizeUrl, attachTiltCards, showToast } from '../utils/dom.js';
import { saveInboxMessage } from '../utils/storage.js';
import { playSfx } from '../audio/sfx.js';

export function createInspectModal({ modalEl, artifactViewer, getData, onInboxUpdated }) {
    const kickerEl = document.getElementById('inspect-kicker');
    const titleEl = document.getElementById('inspect-title');
    const contentEl = document.getElementById('inspect-content');
    const captionEl = document.getElementById('artifact-caption');

    let currentZoneId = null;
    let activeProjectIdx = 0;

    function open(zoneId, projectIdx = null) {
        currentZoneId = zoneId;
        if (projectIdx !== null && Number.isInteger(projectIdx)) {
            activeProjectIdx = projectIdx;
        }
        modalEl.classList.remove('hidden');
        modalEl.classList.add('flex');
        const titles = {
            about: 'ABOUT GARAGE',
            projects: 'PROJECTS DECK',
            skills: 'SKILLS & BOWLING',
            timeline: 'TIMELINE TOWER',
            contact: 'CONTACT LIGHTHOUSE'
        };
        kickerEl.textContent = `ISLAND DISTRICT • ${titles[zoneId] || zoneId.toUpperCase()}`;
        titleEl.textContent = titles[zoneId] || zoneId.toUpperCase();
        renderContent(zoneId);
    }

    function close() {
        currentZoneId = null;
        modalEl.classList.add('hidden');
        modalEl.classList.remove('flex');
    }

    function refreshIfOpen() {
        if (currentZoneId) renderContent(currentZoneId);
    }

    function renderContent(id) {
        const data = getData();
        const p = data.profile;

        if (id === 'about') {
            artifactViewer.build('hero', data.theme.primary || '#ff5e3a');
            captionEl.textContent = `${(p.name || 'VINAY SINGH').toUpperCase()} • ${p.location || 'BENGALURU'}`;
            contentEl.innerHTML = `
                <div class="holo-card tilt-3d">
                    <div class="glare-layer"></div>
                    <div class="eyebrow">${escapeHtml(p.location)}</div>
                    <h3 class="hero-name">${escapeHtml(p.name)}</h3>
                    <p class="hero-role">${escapeHtml(p.role)}</p>
                    <p class="card-copy">${escapeHtml(p.tagline)}</p>
                    <p class="card-copy mt-sm">${escapeHtml(p.bio)}</p>
                </div>
                <div class="stats-grid">
                    ${p.stats.map(s => `
                        <div class="holo-card stat-card tilt-3d">
                            <div class="glare-layer"></div>
                            <div class="stat-val">${escapeHtml(s.value)}</div>
                            <div class="stat-lbl">${escapeHtml(s.label)}</div>
                        </div>`).join('')}
                </div>`;
        } else if (id === 'skills') {
            artifactViewer.build('skills', data.theme.emerald || '#10b981');
            captionEl.textContent = 'SKILLS FOUNDRY • TECH STACK';
            contentEl.innerHTML = `
                <div class="holo-card">
                    <h3 class="card-title">Core Engineering Stack</h3>
                    <div class="chip-grid">
                        ${data.skills.map(sk => `<span class="skill-chip">${escapeHtml(sk)}</span>`).join('')}
                    </div>
                    <p class="card-copy sm mt-sm">Tip: Drive through the 10 bowling pins right behind this arch to score a Strike!</p>
                </div>`;
        } else if (id === 'projects') {
            const projs = data.projects;
            if (activeProjectIdx >= projs.length || activeProjectIdx < 0) activeProjectIdx = 0;
            const pr = projs[activeProjectIdx];
            artifactViewer.build(pr.artifact || 'cubes', pr.color || '#0ea5e9');
            captionEl.textContent = `PROJECT ${activeProjectIdx + 1} OF ${projs.length} • ${(pr.category || 'BUILD').toUpperCase()}`;
            contentEl.innerHTML = `
                <div class="carousel-bar">
                    <button id="proj-prev" type="button" class="pill-btn">◀ PREV</button>
                    <span class="carousel-count">${activeProjectIdx + 1} / ${projs.length}</span>
                    <button id="proj-next" type="button" class="pill-btn">NEXT ▶</button>
                </div>
                <div class="holo-card tilt-3d">
                    <div class="glare-layer"></div>
                    <div class="eyebrow">${escapeHtml(pr.category)}</div>
                    <h3 class="card-title">${escapeHtml(pr.title)}</h3>
                    <p class="card-copy">${escapeHtml(pr.summary)}</p>
                    <div class="chip-grid mt-sm">
                        ${(pr.tech || []).map(t => `<span class="tech-chip">${escapeHtml(t)}</span>`).join('')}
                    </div>
                    ${Array.isArray(pr.highlights) && pr.highlights.length ? `
                        <ul class="highlight-list">
                            ${pr.highlights.map(h => `<li>${escapeHtml(h)}</li>`).join('')}
                        </ul>` : ''}
                </div>`;
            document.getElementById('proj-prev').addEventListener('click', () => {
                activeProjectIdx = (activeProjectIdx - 1 + projs.length) % projs.length;
                playSfx('ui');
                renderContent('projects');
            });
            document.getElementById('proj-next').addEventListener('click', () => {
                activeProjectIdx = (activeProjectIdx + 1) % projs.length;
                playSfx('ui');
                renderContent('projects');
            });
        } else if (id === 'timeline') {
            artifactViewer.build('timeline', '#f59e0b');
            captionEl.textContent = 'TIMELINE TOWER • JOURNEY & MILESTONES';
            contentEl.innerHTML = `<div class="stack-list">
                ${data.timeline.map(item => `
                    <div class="holo-card tilt-3d">
                        <div class="glare-layer"></div>
                        <div class="row-between">
                            <span class="timeline-title">${escapeHtml(item.title)}</span>
                            <span class="period-badge">${escapeHtml(item.period)}</span>
                        </div>
                        <div class="timeline-org">${escapeHtml(item.org)}</div>
                        <p class="card-copy sm">${escapeHtml(item.desc)}</p>
                    </div>`).join('')}
            </div>`;
        } else if (id === 'contact') {
            artifactViewer.build('contact', '#ec4899');
            captionEl.textContent = 'CONTACT LIGHTHOUSE • SEND A NOTE';
            const c = data.contact;
            const mailHref = sanitizeUrl(`mailto:${c.email}`, '#');
            const ghHref = sanitizeUrl(c.github, '#');
            const liHref = sanitizeUrl(c.linkedin, '#');
            contentEl.innerHTML = `
                <div class="holo-card overflow-hidden">
                    <div id="packet-orb" class="packet-orb hidden"></div>
                    <h3 class="card-title">Say Hello</h3>
                    <p class="card-copy sm">Messages save locally in the Admin Inbox tab—or click Email / GitHub / LinkedIn below.</p>
                    <form id="contact-form" class="form-stack">
                        <input name="sender" type="text" required maxlength="80" placeholder="Your Name" class="admin-input">
                        <input name="email" type="email" required maxlength="120" placeholder="Your Email" class="admin-input">
                        <textarea name="message" rows="3" required maxlength="1000" placeholder="Your Message..." class="admin-input"></textarea>
                        <button type="submit" class="btn-primary">SEND MESSAGE</button>
                    </form>
                    <div class="link-row">
                        <a href="${escapeHtml(mailHref)}" class="link-pill">EMAIL</a>
                        <a href="${escapeHtml(ghHref)}" target="_blank" rel="noopener noreferrer" class="link-pill">GITHUB</a>
                        <a href="${escapeHtml(liHref)}" target="_blank" rel="noopener noreferrer" class="link-pill">LINKEDIN</a>
                    </div>
                </div>`;
            document.getElementById('contact-form').addEventListener('submit', (e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                saveInboxMessage({
                    sender: String(fd.get('sender') || '').trim(),
                    email: String(fd.get('email') || '').trim(),
                    message: String(fd.get('message') || '').trim()
                });
                const orb = document.getElementById('packet-orb');
                orb.classList.remove('hidden', 'packet-fly');
                void orb.offsetWidth;
                orb.classList.add('packet-fly');
                playSfx('star');
                showToast('Message saved to Admin Inbox!', 'success');
                if (onInboxUpdated) onInboxUpdated();
                e.target.reset();
            });
        }

        attachTiltCards(contentEl);
    }

    return {
        open,
        close,
        refreshIfOpen,
        isOpen: () => Boolean(currentZoneId),
        getCurrent: () => currentZoneId
    };
}
