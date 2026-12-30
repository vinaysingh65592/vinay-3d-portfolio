import { DEFAULT_DATA, STORAGE_KEY, INBOX_STORAGE_KEY } from '../config/defaultData.js';
import { cloneDeep, deepMerge, sanitizeHexColor } from './dom.js';

export function normalizePortfolioData(raw) {
    const merged = deepMerge(DEFAULT_DATA, raw || {});
    merged.theme = {
        bg: sanitizeHexColor(merged.theme?.bg, DEFAULT_DATA.theme.bg),
        primary: sanitizeHexColor(merged.theme?.primary, DEFAULT_DATA.theme.primary),
        secondary: sanitizeHexColor(merged.theme?.secondary, DEFAULT_DATA.theme.secondary),
        emerald: sanitizeHexColor(merged.theme?.emerald, DEFAULT_DATA.theme.emerald)
    };
    if (!Array.isArray(merged.skills)) merged.skills = cloneDeep(DEFAULT_DATA.skills);
    if (!Array.isArray(merged.projects) || merged.projects.length === 0) {
        merged.projects = cloneDeep(DEFAULT_DATA.projects);
    }
    if (!Array.isArray(merged.timeline)) merged.timeline = cloneDeep(DEFAULT_DATA.timeline);
    if (!merged.profile || typeof merged.profile !== 'object') merged.profile = cloneDeep(DEFAULT_DATA.profile);
    if (!Array.isArray(merged.profile.stats)) merged.profile.stats = cloneDeep(DEFAULT_DATA.profile.stats);
    if (!merged.contact || typeof merged.contact !== 'object') merged.contact = cloneDeep(DEFAULT_DATA.contact);
    return merged;
}

export function loadPortfolioData() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return cloneDeep(DEFAULT_DATA);
        return normalizePortfolioData(JSON.parse(raw));
    } catch (_) {
        return cloneDeep(DEFAULT_DATA);
    }
}

export function savePortfolioData(data) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
        // Ignore quota / privacy mode failures
    }
}

export function applyThemeCss(theme) {
    const root = document.documentElement.style;
    root.setProperty('--bg-color', theme.bg);
    root.setProperty('--accent-primary', theme.primary);
    root.setProperty('--accent-secondary', theme.secondary);
    root.setProperty('--accent-emerald', theme.emerald);
}

export function loadInboxMessages() {
    try {
        const raw = localStorage.getItem(INBOX_STORAGE_KEY);
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
    } catch (_) {
        return [];
    }
}

export function saveInboxMessage(entry) {
    const list = loadInboxMessages();
    list.unshift({ ...entry, createdAt: new Date().toISOString() });
    try {
        localStorage.setItem(INBOX_STORAGE_KEY, JSON.stringify(list.slice(0, 50)));
    } catch (_) {}
    return list;
}

export function clearInboxMessages() {
    try {
        localStorage.removeItem(INBOX_STORAGE_KEY);
    } catch (_) {}
}
