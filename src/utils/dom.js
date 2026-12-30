export function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function sanitizeUrl(url, fallback = '#') {
    const raw = String(url ?? '').trim();
    if (!raw) return fallback;
    try {
        const parsed = new URL(raw, window.location.origin);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:') {
            return parsed.href;
        }
    } catch (_) {
        if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(raw)) return raw;
    }
    return fallback;
}

export function sanitizeHexColor(value, fallback = '#00f0ff') {
    return /^#[0-9a-fA-F]{6}$/.test(String(value ?? '').trim()) ? value.trim() : fallback;
}

export function cloneDeep(obj) {
    return JSON.parse(JSON.stringify(obj));
}

export function deepMerge(base, override) {
    if (!override || typeof override !== 'object' || Array.isArray(override)) {
        return override !== undefined ? cloneDeep(override) : cloneDeep(base);
    }
    const result = cloneDeep(base);
    for (const key of Object.keys(override)) {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
        const nextVal = override[key];
        const baseVal = base ? base[key] : undefined;
        if (Array.isArray(nextVal)) {
            result[key] = cloneDeep(nextVal);
        } else if (nextVal && typeof nextVal === 'object' && baseVal && typeof baseVal === 'object' && !Array.isArray(baseVal)) {
            result[key] = deepMerge(baseVal, nextVal);
        } else if (nextVal !== undefined) {
            result[key] = nextVal;
        }
    }
    return result;
}

export function showToast(msg, tone = 'info') {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.dataset.tone = tone;
    el.classList.add('is-visible');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => {
        el.classList.remove('is-visible');
    }, 2400);
}

export function attachTiltCards(container) {
    container.querySelectorAll('.tilt-3d').forEach(card => {
        card.addEventListener('pointermove', (e) => {
            const r = card.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) return;
            const x = (e.clientX - r.left) / r.width;
            const y = (e.clientY - r.top) / r.height;
            card.style.setProperty('--mx', `${x * 100}%`);
            card.style.setProperty('--my', `${y * 100}%`);
            card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 12}deg) rotateY(${(x - 0.5) * 12}deg)`;
        });
        card.addEventListener('pointerleave', () => {
            card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
        });
    });
}
