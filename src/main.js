import { LIGHTING_PRESETS, ZONES_DEF } from './config/defaultData.js';
import { loadPortfolioData, savePortfolioData, applyThemeCss } from './utils/storage.js';
import { escapeHtml, showToast } from './utils/dom.js';
import { ensureAudio, isSfxEnabled, setSfxEnabled, playSfx, updateEngineSound } from './audio/sfx.js';
import { createIslandWorld } from './engine/island.js';
import { createToyCar } from './engine/car.js';
import { createPhysics } from './engine/physics.js';
import { createArtifactViewer } from './engine/artifactViewer.js';
import { createInspectModal } from './ui/inspectModal.js';
import { createAdminPanel } from './ui/adminPanel.js';

let portfolioData = loadPortfolioData();
applyThemeCss(portfolioData.theme);

const canvas = document.getElementById('world-canvas');
const hudNameEl = document.getElementById('hud-name');
const hudStarsEl = document.getElementById('hud-stars');
const hudZoneEl = document.getElementById('hud-zone');
const hudSpeedEl = document.getElementById('hud-speed');
const zonePromptEl = document.getElementById('zone-prompt');
const zonePromptNameEl = document.getElementById('zone-prompt-name');
const honkBubbleEl = document.getElementById('honk-bubble');
const mapModalEl = document.getElementById('map-modal');

hudNameEl.textContent = (portfolioData.profile.name || 'VINAY SINGH').toUpperCase();

const artifactViewer = createArtifactViewer(document.getElementById('artifact-canvas'));
let island = null;
let car = null;
let physics = null;

const inspectModal = createInspectModal({
    modalEl: document.getElementById('inspect-modal'),
    artifactViewer,
    getData: () => portfolioData,
    onInboxUpdated: () => adminPanel.refreshIfOpen()
});

const adminPanel = createAdminPanel({
    drawerEl: document.getElementById('admin-drawer'),
    backdropEl: document.getElementById('admin-backdrop'),
    bodyEl: document.getElementById('admin-body'),
    getData: () => portfolioData,
    setData: (next) => {
        portfolioData = next;
        savePortfolioData(portfolioData);
        applyThemeCss(portfolioData.theme);
        hudNameEl.textContent = (portfolioData.profile.name || 'VINAY SINGH').toUpperCase();
        if (car) car.setPaintColor(portfolioData.theme.primary);
        if (island) island.rebuildProjectBillboards(portfolioData.projects);
        inspectModal.refreshIfOpen();
    }
});

function isBlocked() {
    return inspectModal.isOpen() || mapModalEl.classList.contains('flex') || adminPanel.isOpen();
}

function closeAllModals() {
    inspectModal.close();
    mapModalEl.classList.remove('flex');
    adminPanel.close();
}

function openZone(zoneId, projectIdx = null) {
    if (!zoneId) return;
    playSfx('open');
    inspectModal.open(zoneId, projectIdx);
}

// Initialize 3D world with WebGL fallback
try {
    island = createIslandWorld({ canvas, initialData: portfolioData, initialLighting: 'day' });
    car = createToyCar(island.THREE, portfolioData.theme.primary);
    island.scene.add(car.root);
    island.scene.add(car.shadowDisc);
    physics = createPhysics({
        island,
        car,
        onStarCollected: (count, total) => {
            hudStarsEl.textContent = `★ ${count}/${total}`;
            showToast(count >= total ? 'ALL 6 STARS FOUND! ISLAND EXPLORER!' : `STAR COLLECTED (${count}/${total})`, 'success');
        },
        onStrike: () => {
            showToast('STRIKE! ALL 10 PINS DOWN!', 'success');
        }
    });
} catch (err) {
    document.getElementById('webgl-error-msg').textContent = err.message || 'WebGL failed to initialize.';
    document.getElementById('webgl-error').classList.add('flex');
    document.getElementById('btn-admin').addEventListener('click', () => adminPanel.open());
    document.getElementById('close-admin').addEventListener('click', () => adminPanel.close());
    document.getElementById('admin-backdrop').addEventListener('click', () => adminPanel.close());
    throw err;
}

/* ---------------- Camera, Lighting & Controls ---------------- */
const lightKeys = ['day', 'sunset', 'night'];
let lightIdx = 0;
let highQuality = true;
let camMode = 'iso'; // 'iso' | 'chase'
let camYawOffset = 0;
let camZoom = 1.0;
let isDragging = false;
let dragStartX = 0;
let dragMoved = false;
let lastDragX = 0;

function applyLighting(idx) {
    lightIdx = idx % lightKeys.length;
    const key = lightKeys[lightIdx];
    const preset = island.setLighting(key);
    document.documentElement.setAttribute('data-lighting', key);
    document.getElementById('btn-light').textContent = preset.label;
    car.setNightLights(key === 'night');
}

function triggerHonk() {
    ensureAudio();
    playSfx('horn');
    honkBubbleEl.classList.add('show');
    clearTimeout(honkBubbleEl._t);
    honkBubbleEl._t = setTimeout(() => honkBubbleEl.classList.remove('show'), 460);
}

function openMap() {
    const grid = document.getElementById('map-grid');
    grid.innerHTML = ZONES_DEF.map(z => `
        <button type="button" data-zone="${escapeHtml(z.id)}" class="map-tp-btn">
            <div class="map-tp-name">[${escapeHtml(z.hotkey)}] ${escapeHtml(z.name)}</div>
            <div class="map-tp-sub">DRIVE &amp; EXPLORE →</div>
        </button>`).join('');
    grid.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', () => {
            const z = ZONES_DEF.find(item => item.id === btn.dataset.zone);
            if (z) {
                physics.state.x = z.padX;
                physics.state.z = z.padZ;
                physics.state.y = 0.5;
                physics.state.speed = 0;
                physics.state.grounded = false;
                closeAllModals();
                openZone(z.id);
            }
        });
    });
    mapModalEl.classList.add('flex');
}

const keys = Object.create(null);
let pendingJump = false;
let mobileBoost = false;
const joy = { x: 0, y: 0 };

function clearInputs() {
    for (const k of Object.keys(keys)) delete keys[k];
    joy.x = 0;
    joy.y = 0;
    mobileBoost = false;
    isDragging = false;
}
window.addEventListener('blur', clearInputs);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearInputs(); });

window.addEventListener('keydown', (e) => {
    if (isBlocked()) {
        if (e.key === 'Escape') closeAllModals();
        return;
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
    }
    ensureAudio();
    keys[e.code] = true;
    if (e.code === 'Space') pendingJump = true;
    else if (e.code === 'KeyH') triggerHonk();
    else if (e.code === 'KeyR') { physics.resetCar(); showToast('Car respawned!'); }
    else if (e.code === 'KeyX') { physics.resetProps(); showToast('All props & bowling pins reset!'); }
    else if (e.code === 'KeyM') openMap();
    else if ((e.code === 'KeyE' || e.code === 'Enter') && physics.state.activeZoneId) openZone(physics.state.activeZoneId);
    else if (/^Digit[1-5]$/.test(e.code)) {
        const z = ZONES_DEF[Number(e.code.slice(5)) - 1];
        if (z) {
            physics.state.x = z.padX;
            physics.state.z = z.padZ;
            physics.state.speed = 0;
            openZone(z.id);
        }
    }
});

window.addEventListener('keyup', (e) => { delete keys[e.code]; });

// Clickable 3D Project Billboards & Zone Pads + Smooth Camera Orbit Drag
const raycaster = new island.THREE.Raycaster();
const pointer = new island.THREE.Vector2();

canvas.addEventListener('pointerdown', (e) => {
    if (isBlocked()) return;
    ensureAudio();
    isDragging = true;
    dragStartX = e.clientX;
    lastDragX = e.clientX;
    dragMoved = false;
});
window.addEventListener('pointermove', (e) => {
    if (!isDragging || isBlocked()) return;
    const dx = e.clientX - lastDragX;
    lastDragX = e.clientX;
    if (Math.abs(e.clientX - dragStartX) > 6) dragMoved = true;
    camYawOffset -= dx * 0.006;
});
window.addEventListener('pointerup', (e) => {
    if (!isDragging) return;
    isDragging = false;
    if (!dragMoved && !isBlocked()) {
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(pointer, island.camera);
        const hits = raycaster.intersectObjects(island.clickableMeshes, false);
        if (hits.length) {
            const { zoneId, projectIndex } = hits[0].object.userData;
            openZone(zoneId, projectIndex !== undefined ? projectIndex : null);
        }
    }
});

canvas.addEventListener('wheel', (e) => {
    if (isBlocked()) return;
    camZoom = Math.max(0.68, Math.min(1.55, camZoom + e.deltaY * 0.0008));
}, { passive: true });

// Mobile Touch Joystick & Buttons
const joyPad = document.getElementById('mobile-joystick');
const joyKnob = document.getElementById('mobile-joystick-knob');
let joyPid = null;

function setJoy(clientX, clientY) {
    const r = joyPad.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const maxR = r.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
    joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    joy.x = dx / maxR;
    joy.y = dy / maxR;
}
joyPad.addEventListener('pointerdown', (e) => { e.preventDefault(); ensureAudio(); joyPid = e.pointerId; joyPad.setPointerCapture(e.pointerId); setJoy(e.clientX, e.clientY); });
joyPad.addEventListener('pointermove', (e) => { if (e.pointerId === joyPid) setJoy(e.clientX, e.clientY); });
const endJoy = (e) => { if (e.pointerId === joyPid) { joyPid = null; joy.x = 0; joy.y = 0; joyKnob.style.transform = 'translate(-50%, -50%)'; } };
joyPad.addEventListener('pointerup', endJoy);
joyPad.addEventListener('pointercancel', endJoy);

const mBoostBtn = document.getElementById('btn-m-boost');
mBoostBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); mobileBoost = true; });
mBoostBtn.addEventListener('pointerup', () => { mobileBoost = false; });
mBoostBtn.addEventListener('pointercancel', () => { mobileBoost = false; });
document.getElementById('btn-m-jump').addEventListener('pointerdown', (e) => { e.preventDefault(); ensureAudio(); pendingJump = true; });
document.getElementById('btn-m-honk').addEventListener('pointerdown', (e) => { e.preventDefault(); triggerHonk(); });

// Top Buttons
document.getElementById('btn-map').addEventListener('click', openMap);
document.getElementById('close-map').addEventListener('click', closeAllModals);
document.getElementById('btn-close-inspect').addEventListener('click', closeAllModals);
document.getElementById('btn-admin').addEventListener('click', () => adminPanel.open());
document.getElementById('close-admin').addEventListener('click', closeAllModals);
document.getElementById('admin-backdrop').addEventListener('click', closeAllModals);
document.getElementById('btn-light').addEventListener('click', () => applyLighting(lightIdx + 1));
document.getElementById('btn-cam').addEventListener('click', () => {
    camMode = camMode === 'iso' ? 'chase' : 'iso';
    document.getElementById('btn-cam').textContent = camMode === 'iso' ? 'CAM: ISO' : 'CAM: CHASE';
    showToast(camMode === 'iso' ? 'Diorama Isometric View' : 'Close Chase View');
});
document.getElementById('btn-quality').addEventListener('click', () => {
    highQuality = !highQuality;
    island.setQuality(highQuality);
    document.getElementById('btn-quality').textContent = highQuality ? 'Q: HIGH' : 'Q: LOW';
});
document.getElementById('btn-sfx').addEventListener('click', () => {
    const next = setSfxEnabled(!isSfxEnabled());
    document.getElementById('btn-sfx').textContent = next ? 'SFX: ON' : 'SFX: OFF';
});
document.getElementById('btn-reset-props').addEventListener('click', () => { physics.resetProps(); showToast('All props & bowling pins reset!'); });
document.getElementById('btn-respawn').addEventListener('click', () => { physics.resetCar(); showToast('Car respawned!'); });
zonePromptEl.addEventListener('click', () => openZone(physics.state.activeZoneId));

window.addEventListener('resize', () => island.resize());

/* ---------------- Gamepad API Support ---------------- */
let prevPadA = false;
let prevPadY = false;
function readGamepad() {
    if (!navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    for (let i = 0; i < pads.length; i++) {
        if (pads[i]) return pads[i];
    }
    return null;
}

/* ---------------- Main Animation Loop ---------------- */
const camTargetPos = new island.THREE.Vector3();
const lookTargetPos = new island.THREE.Vector3();
let lastTime = performance.now();

function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    const blocked = isBlocked();
    let throttle = 0;
    let steerInput = 0;
    let boost = Boolean(keys.ShiftLeft || keys.ShiftRight || mobileBoost);
    let jumpNow = pendingJump;
    pendingJump = false;

    if (!blocked) {
        if (keys.KeyW || keys.ArrowUp) throttle += 1;
        if (keys.KeyS || keys.ArrowDown) throttle -= 1;
        if (keys.KeyA || keys.ArrowLeft) steerInput += 1;
        if (keys.KeyD || keys.ArrowRight) steerInput -= 1;

        if (Math.abs(joy.y) > 0.08) throttle += -joy.y;
        if (Math.abs(joy.x) > 0.08) steerInput += -joy.x;

        const pad = readGamepad();
        if (pad) {
            const lx = Math.abs(pad.axes[0] || 0) > 0.14 ? pad.axes[0] : 0;
            const rt = pad.buttons[7]?.value || 0;
            const lt = pad.buttons[6]?.value || 0;
            const ly = Math.abs(pad.axes[1] || 0) > 0.14 ? -pad.axes[1] : 0;
            if (Math.abs(lx) > 0) steerInput = -lx;
            if (rt > 0.05 || lt > 0.05) throttle = rt - lt;
            else if (Math.abs(ly) > 0) throttle = ly;
            if (pad.buttons[1]?.pressed) boost = true;
            if (pad.buttons[0]?.pressed && !prevPadA) jumpNow = true;
            if (pad.buttons[3]?.pressed && !prevPadY) physics.resetCar();
            prevPadA = Boolean(pad.buttons[0]?.pressed);
            prevPadY = Boolean(pad.buttons[3]?.pressed);
        }

        throttle = Math.max(-1, Math.min(1, throttle));
        steerInput = Math.max(-1, Math.min(1, steerInput));
    }

    const activeZone = physics.step({ dt, throttle, steerInput, boost, jumpPressed: jumpNow, now });
    island.updateEnvironment(dt, now);
    updateEngineSound(physics.state.speed / 22, physics.state.isBoosting);

    // Smooth camera (Diorama ISO or Dynamic Chase)
    if (camMode === 'iso') {
        const angle = 0.65 + camYawOffset;
        const dist = 25 * camZoom;
        const height = 19 * camZoom;
        camTargetPos.set(
            physics.state.x + Math.sin(angle) * dist,
            physics.state.y + height,
            physics.state.z + Math.cos(angle) * dist
        );
    } else {
        const behindAngle = physics.state.yaw + camYawOffset;
        const dist = 13.5 * camZoom;
        const height = 7.8 * camZoom;
        camTargetPos.set(
            physics.state.x + Math.sin(behindAngle) * dist,
            physics.state.y + height,
            physics.state.z + Math.cos(behindAngle) * dist
        );
    }
    island.camera.position.lerp(camTargetPos, Math.min(1, dt * 6.5));
    lookTargetPos.set(physics.state.x, physics.state.y + 1.2, physics.state.z);
    island.camera.lookAt(lookTargetPos);

    // HUD updates
    hudSpeedEl.textContent = Math.round(Math.abs(physics.state.speed) * 3.1);
    if (activeZone && !blocked) {
        hudZoneEl.textContent = activeZone.name;
        zonePromptEl.classList.remove('hidden');
        zonePromptNameEl.textContent = activeZone.name;
    } else {
        hudZoneEl.textContent = 'ISLAND PLAYGROUND';
        zonePromptEl.classList.add('hidden');
    }

    island.renderer.render(island.scene, island.camera);

    if (inspectModal.isOpen()) {
        artifactViewer.render(dt);
    }
}

showToast('Welcome! Smash the VINAY blocks or drive onto any district pad.');
requestAnimationFrame(animate);
