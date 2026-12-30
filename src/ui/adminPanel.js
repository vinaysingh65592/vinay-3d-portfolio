import { DEFAULT_DATA } from '../config/defaultData.js';
import { cloneDeep, escapeHtml, showToast } from '../utils/dom.js';
import { loadInboxMessages, clearInboxMessages, normalizePortfolioData } from '../utils/storage.js';

export function createAdminPanel({ drawerEl, backdropEl, bodyEl, getData, setData }) {
    let activeTab = 'theme';

    function open() {
        backdropEl.classList.remove('hidden');
        drawerEl.classList.add('is-open');
        render();
    }

    function close() {
        drawerEl.classList.remove('is-open');
        backdropEl.classList.add('hidden');
    }

    function isOpen() {
        return drawerEl.classList.contains('is-open');
    }

    drawerEl.querySelectorAll('.admin-tab').forEach(btn => {
        btn.addEventListener('click', () => {
            drawerEl.querySelectorAll('.admin-tab').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeTab = btn.dataset.tab;
            render();
        });
    });

    function commit(nextData, shouldRerender = false) {
        setData(nextData);
        if (shouldRerender) render();
    }

    function render() {
        const data = getData();

        if (activeTab === 'theme') {
            bodyEl.innerHTML = `
                <label class="field-lbl">Background Color
                    <input id="adm-bg" type="color" value="${escapeHtml(data.theme.bg)}" class="color-input">
                </label>
                <label class="field-lbl">Primary Neon Accent (HUD + 3D Scene)
                    <input id="adm-prim" type="color" value="${escapeHtml(data.theme.primary)}" class="color-input">
                </label>
                <label class="field-lbl">Secondary Neon Accent
                    <input id="adm-sec" type="color" value="${escapeHtml(data.theme.secondary)}" class="color-input">
                </label>
                <label class="field-lbl">Emerald Accent
                    <input id="adm-em" type="color" value="${escapeHtml(data.theme.emerald)}" class="color-input">
                </label>
                <p class="hint-text">Changes immediately sync to both the CSS HUD and the live 3D metropolis lighting, grid, sky halo, and hover-mech visor.</p>`;

            const bindColor = (id, key) => {
                bodyEl.querySelector(id).oninput = (e) => {
                    data.theme[key] = e.target.value;
                    commit(data);
                };
            };
            bindColor('#adm-bg', 'bg');
            bindColor('#adm-prim', 'primary');
            bindColor('#adm-sec', 'secondary');
            bindColor('#adm-em', 'emerald');
        } else if (activeTab === 'profile') {
            const p = data.profile;
            bodyEl.innerHTML = `
                <label class="field-lbl">Name<input id="adm-name" class="admin-input" value="${escapeHtml(p.name)}"></label>
                <label class="field-lbl">Role<input id="adm-role" class="admin-input" value="${escapeHtml(p.role)}"></label>
                <label class="field-lbl">Location<input id="adm-loc" class="admin-input" value="${escapeHtml(p.location)}"></label>
                <label class="field-lbl">Tagline<input id="adm-tag" class="admin-input" value="${escapeHtml(p.tagline)}"></label>
                <label class="field-lbl">Bio<textarea id="adm-bio" rows="4" class="admin-input">${escapeHtml(p.bio)}</textarea></label>
                <div class="section-divider">Highlight Stats</div>
                <div class="stack-list">
                    ${p.stats.map((s, i) => `
                        <div class="admin-card stat-row">
                            <input data-si="${i}" data-f="label" class="admin-input" placeholder="Label" value="${escapeHtml(s.label)}">
                            <input data-si="${i}" data-f="value" class="admin-input" placeholder="Value" value="${escapeHtml(s.value)}">
                            <button type="button" data-del-stat="${i}" class="btn-danger-sm">✕</button>
                        </div>`).join('')}
                </div>
                <button type="button" id="adm-add-stat" class="btn-secondary-full">+ ADD STAT</button>`;

            bodyEl.querySelector('#adm-name').oninput = (e) => { p.name = e.target.value; commit(data); };
            bodyEl.querySelector('#adm-role').oninput = (e) => { p.role = e.target.value; commit(data); };
            bodyEl.querySelector('#adm-loc').oninput = (e) => { p.location = e.target.value; commit(data); };
            bodyEl.querySelector('#adm-tag').oninput = (e) => { p.tagline = e.target.value; commit(data); };
            bodyEl.querySelector('#adm-bio').oninput = (e) => { p.bio = e.target.value; commit(data); };
            bodyEl.querySelectorAll('[data-si]').forEach(inp => {
                inp.oninput = () => {
                    p.stats[Number(inp.dataset.si)][inp.dataset.f] = inp.value;
                    commit(data);
                };
            });
            bodyEl.querySelectorAll('[data-del-stat]').forEach(btn => {
                btn.onclick = () => {
                    p.stats.splice(Number(btn.dataset.delStat), 1);
                    commit(data, true);
                };
            });
            bodyEl.querySelector('#adm-add-stat').onclick = () => {
                p.stats.push({ label: 'New Stat', value: '—' });
                commit(data, true);
            };
        } else if (activeTab === 'skills') {
            bodyEl.innerHTML = `
                <label class="field-lbl">Skills (comma separated)
                    <textarea id="adm-skills" rows="6" class="admin-input">${escapeHtml(data.skills.join(', '))}</textarea>
                </label>
                <div class="chip-grid">
                    ${data.skills.map(s => `<span class="skill-chip">${escapeHtml(s)}</span>`).join('')}
                </div>`;
            bodyEl.querySelector('#adm-skills').oninput = (e) => {
                data.skills = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                commit(data);
            };
        } else if (activeTab === 'projects') {
            const shapes = ['cubes', 'ring', 'helix', 'orbital', 'hero'];
            bodyEl.innerHTML = `
                <button type="button" id="adm-add-proj" class="btn-secondary-full">+ ADD PROJECT</button>
                <div class="stack-list">
                    ${data.projects.map((pr, i) => `
                        <div class="admin-card">
                            <div class="row-between">
                                <span class="eyebrow">PROJECT ${i + 1}</span>
                                ${data.projects.length > 1 ? `<button type="button" data-del-proj="${i}" class="btn-danger-sm">DELETE</button>` : ''}
                            </div>
                            <input data-pi="${i}" data-f="title" class="admin-input" placeholder="Title" value="${escapeHtml(pr.title)}">
                            <input data-pi="${i}" data-f="category" class="admin-input" placeholder="Category" value="${escapeHtml(pr.category)}">
                            <input data-pi="${i}" data-f="tech" class="admin-input" placeholder="Tech (comma separated)" value="${escapeHtml((pr.tech || []).join(', '))}">
                            <textarea data-pi="${i}" data-f="summary" rows="2" class="admin-input" placeholder="Summary">${escapeHtml(pr.summary)}</textarea>
                            <select data-pi="${i}" data-f="artifact" class="admin-input">
                                ${shapes.map(sh => `<option value="${sh}" ${pr.artifact === sh ? 'selected' : ''}>3D Model: ${sh}</option>`).join('')}
                            </select>
                        </div>`).join('')}
                </div>`;

            bodyEl.querySelector('#adm-add-proj').onclick = () => {
                data.projects.push({
                    id: `proj-${Date.now()}`,
                    title: 'New Project',
                    category: 'Full-Stack App',
                    tech: ['JavaScript'],
                    summary: 'Describe what this project solves and how you built it.',
                    highlights: [],
                    artifact: 'cubes'
                });
                commit(data, true);
            };
            bodyEl.querySelectorAll('[data-del-proj]').forEach(btn => {
                btn.onclick = () => {
                    if (data.projects.length <= 1) return;
                    data.projects.splice(Number(btn.dataset.delProj), 1);
                    commit(data, true);
                };
            });
            bodyEl.querySelectorAll('[data-pi]').forEach(inp => {
                inp.oninput = () => {
                    const pr = data.projects[Number(inp.dataset.pi)];
                    if (inp.dataset.f === 'tech') {
                        pr.tech = inp.value.split(',').map(s => s.trim()).filter(Boolean);
                    } else {
                        pr[inp.dataset.f] = inp.value;
                    }
                    commit(data);
                };
            });
        } else if (activeTab === 'timeline') {
            bodyEl.innerHTML = `
                <button type="button" id="adm-add-tl" class="btn-secondary-full">+ ADD MILESTONE</button>
                <div class="stack-list">
                    ${data.timeline.map((t, i) => `
                        <div class="admin-card">
                            <div class="row-between">
                                <span class="eyebrow">MILESTONE ${i + 1}</span>
                                <button type="button" data-del-tl="${i}" class="btn-danger-sm">DELETE</button>
                            </div>
                            <input data-ti="${i}" data-f="period" class="admin-input" placeholder="Period" value="${escapeHtml(t.period)}">
                            <input data-ti="${i}" data-f="title" class="admin-input" placeholder="Title" value="${escapeHtml(t.title)}">
                            <input data-ti="${i}" data-f="org" class="admin-input" placeholder="Organization" value="${escapeHtml(t.org)}">
                            <textarea data-ti="${i}" data-f="desc" rows="2" class="admin-input" placeholder="Description">${escapeHtml(t.desc)}</textarea>
                        </div>`).join('')}
                </div>`;

            bodyEl.querySelector('#adm-add-tl').onclick = () => {
                data.timeline.unshift({ period: '2027', title: 'New Milestone', org: 'Organization', desc: 'Details about this role or achievement.' });
                commit(data, true);
            };
            bodyEl.querySelectorAll('[data-del-tl]').forEach(btn => {
                btn.onclick = () => {
                    data.timeline.splice(Number(btn.dataset.delTl), 1);
                    commit(data, true);
                };
            });
            bodyEl.querySelectorAll('[data-ti]').forEach(inp => {
                inp.oninput = () => {
                    data.timeline[Number(inp.dataset.ti)][inp.dataset.f] = inp.value;
                    commit(data);
                };
            });
        } else if (activeTab === 'contact') {
            const c = data.contact;
            bodyEl.innerHTML = `
                <label class="field-lbl">Email<input id="adm-email" class="admin-input" value="${escapeHtml(c.email)}"></label>
                <label class="field-lbl">GitHub URL<input id="adm-gh" class="admin-input" value="${escapeHtml(c.github)}"></label>
                <label class="field-lbl">LinkedIn URL<input id="adm-li" class="admin-input" value="${escapeHtml(c.linkedin)}"></label>
                <label class="field-lbl">Location<input id="adm-cloc" class="admin-input" value="${escapeHtml(c.location || '')}"></label>`;
            bodyEl.querySelector('#adm-email').oninput = (e) => { c.email = e.target.value; commit(data); };
            bodyEl.querySelector('#adm-gh').oninput = (e) => { c.github = e.target.value; commit(data); };
            bodyEl.querySelector('#adm-li').oninput = (e) => { c.linkedin = e.target.value; commit(data); };
            bodyEl.querySelector('#adm-cloc').oninput = (e) => { c.location = e.target.value; commit(data); };
        } else if (activeTab === 'inbox') {
            const msgs = loadInboxMessages();
            bodyEl.innerHTML = msgs.length === 0
                ? `<p class="hint-text">No contact messages logged yet. Submit the form inside the Contact Station landmark to test.</p>`
                : `<button type="button" id="adm-clear-inbox" class="btn-danger-full">CLEAR INBOX (${msgs.length})</button>
                   <div class="stack-list">
                       ${msgs.map(m => `
                           <div class="admin-card">
                               <div class="row-between">
                                   <strong class="timeline-title">${escapeHtml(m.sender)}</strong>
                                   <span class="hint-text">${escapeHtml(String(m.createdAt || '').slice(0, 10))}</span>
                               </div>
                               <div class="timeline-org">${escapeHtml(m.email)}</div>
                               <p class="card-copy sm">${escapeHtml(m.message)}</p>
                           </div>`).join('')}
                   </div>`;
            const clearBtn = bodyEl.querySelector('#adm-clear-inbox');
            if (clearBtn) {
                clearBtn.onclick = () => {
                    clearInboxMessages();
                    showToast('INBOX CLEARED');
                    render();
                };
            }
        } else if (activeTab === 'data') {
            bodyEl.innerHTML = `
                <button type="button" id="adm-copy-json" class="btn-secondary-full">COPY JSON TO CLIPBOARD</button>
                <button type="button" id="adm-download-json" class="btn-secondary-full">DOWNLOAD JSON FILE</button>
                <label class="field-lbl">Upload JSON File
                    <input id="adm-upload-file" type="file" accept="application/json" class="admin-input">
                </label>
                <textarea id="adm-import-txt" rows="5" placeholder="Or paste JSON here to import..." class="admin-input"></textarea>
                <button type="button" id="adm-import" class="btn-emerald-full">IMPORT PASTED JSON</button>
                <button type="button" id="adm-reset" class="btn-danger-full">RESET TO DEFAULT</button>`;

            bodyEl.querySelector('#adm-copy-json').onclick = async () => {
                const text = JSON.stringify(data, null, 2);
                try {
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        await navigator.clipboard.writeText(text);
                    } else {
                        throw new Error('fallback');
                    }
                    showToast('PORTFOLIO JSON COPIED!', 'success');
                } catch (_) {
                    const ta = document.createElement('textarea');
                    ta.value = text;
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    ta.remove();
                    showToast('PORTFOLIO JSON COPIED!', 'success');
                }
            };

            bodyEl.querySelector('#adm-download-json').onclick = () => {
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'vinay-3d-portfolio-data.json';
                a.click();
                URL.revokeObjectURL(url);
                showToast('JSON DOWNLOADED!', 'success');
            };

            bodyEl.querySelector('#adm-upload-file').onchange = async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                    const text = await file.text();
                    commit(normalizePortfolioData(JSON.parse(text)), true);
                    showToast('JSON FILE IMPORTED!', 'success');
                } catch (_) {
                    showToast('INVALID JSON FILE', 'danger');
                }
            };

            bodyEl.querySelector('#adm-import').onclick = () => {
                try {
                    const parsed = JSON.parse(bodyEl.querySelector('#adm-import-txt').value);
                    commit(normalizePortfolioData(parsed), true);
                    showToast('JSON IMPORTED!', 'success');
                } catch (_) {
                    showToast('INVALID JSON FORMAT', 'danger');
                }
            };

            bodyEl.querySelector('#adm-reset').onclick = () => {
                commit(cloneDeep(DEFAULT_DATA), true);
                showToast('RESET TO DEFAULT!');
            };
        }
    }

    return {
        open,
        close,
        isOpen,
        refreshIfOpen: () => { if (isOpen()) render(); }
    };
}
