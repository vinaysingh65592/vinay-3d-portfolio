import { WORLD_BOUNDS } from './config/defaultData.js';
import { loadPortfolioData, savePortfolioData, applyThemeCss } from './utils/storage.js';
import { escapeHtml, showToast } from './utils/dom.js';
import { ensureAudio, isSfxEnabled, setSfxEnabled, playSfx } from './audio/sfx.js';
import { createWorld } from './engine/world.js';
import { createArtifactViewer } from './engine/artifactViewer.js';
import { createCombatSystem } from './engine/combat.js';
import { createHud } from './ui/hud.js';
import { createInspectModal } from './ui/inspectModal.js';
import { createAdminPanel } from './ui/adminPanel.js';

let portfolioData = loadPortfolioData();
applyThemeCss(portfolioData.theme);

const hud = createHud({
    radarCanvas: document.getElementById('radar-canvas'),
    threatLayer: document.getElementById('threat-indicators')
});
hud.setName(portfolioData.profile.name);

const artifactViewer = createArtifactViewer(document.getElementById('artifact-canvas'));
const mapModalEl = document.getElementById('map-modal');
const gameoverEl = document.getElementById('gameover-overlay');
const edgeLeftGlow = document.getElementById('edge-left-glow');
const edgeRightGlow = document.getElementById('edge-right-glow');
const interactPromptEl = document.getElementById('interact-prompt');
const interactNameEl = document.getElementById('interact-name');
const sectorEl = document.getElementById('hud-sector');
const canvas = document.getElementById('world-canvas');

let world = null;
let combat = null;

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
        hud.setName(portfolioData.profile.name);
        if (world) world.syncTheme(portfolioData.theme);
        inspectModal.refreshIfOpen();
    }
});

function isUiBlocking() {
    return inspectModal.isOpen() ||
        mapModalEl.classList.contains('flex') ||
        adminPanel.isOpen() ||
        gameoverEl.classList.contains('flex');
}

function closeAllModals() {
    inspectModal.close();
    mapModalEl.classList.add('hidden');
    mapModalEl.classList.remove('flex');
    adminPanel.close();
    if (combat) combat.stopFiring();
}

function openLandmark(lm) {
    if (!lm) return;
    inspectAngle = 0;
    playSfx('open');
    if (document.pointerLockElement === canvas && document.exitPointerLock) {
        try { document.exitPointerLock(); } catch (_) {}
    }
    if (combat) combat.stopFiring();
    inspectModal.open(lm);
}

// Initialize 3D world with graceful fallback
try {
    world = createWorld({
        canvas,
        labelsContainer: document.getElementById('world-labels'),
        initialTheme: portfolioData.theme,
        onLandmarkClick: openLandmark
    });
} catch (err) {
    document.getElementById('webgl-error-msg').textContent = err.message || 'Unable to start WebGL.';
    mapModalEl.classList.remove('flex');
    document.getElementById('webgl-error').classList.add('flex');
    document.getElementById('btn-admin').addEventListener('click', () => adminPanel.open());
    document.getElementById('close-admin').addEventListener('click', () => adminPanel.close());
    document.getElementById('admin-backdrop').addEventListener('click', () => adminPanel.close());
    throw err;
}

combat = createCombatSystem({
    world,
    enemyBarsLayer: document.getElementById('enemy-bars-layer'),
    popupsLayer: document.getElementById('float-popups-layer'),
    crosshairEl: document.getElementById('crosshair'),
    targetLabelEl: document.getElementById('target-label'),
    damageVignetteEl: document.getElementById('damage-vignette'),
    gameoverEl,
    champBadgeEl: document.getElementById('hud-champ-badge'),
    onOpenLandmark: openLandmark,
    isBlocked: isUiBlocking
});

/* ---------------- Camera, Input & Lifecycle ---------------- */
let cameraYaw = 0;
let cameraPitch = 0.36;
let cameraDist = 20;
let edgeLookEnabled = true;
let fullMouseLook = false;
let quickTurnRemaining = 0;
let isDraggingCamera = false;
let hudRotateDir = 0;
let playerVelY = 0;
let nearbyLandmark = null;
let inspectAngle = 0;
let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let lastMouseX = mouseX;
let lastMouseY = mouseY;

const keys = Object.create(null);
const joyVec = { x: 0, y: 0 };

function resetHeldInputs() {
    for (const k of Object.keys(keys)) delete keys[k];
    isDraggingCamera = false;
    hudRotateDir = 0;
    joyVec.x = 0;
    joyVec.y = 0;
    combat.stopFiring();
}

function updateLookModeBtn() {
    const btn = document.getElementById('btn-look-mode');
    btn.textContent = fullMouseLook ? 'LOOK: FREE 360°' : 'LOOK: CURSOR';
}

function toggleLookMode() {
    fullMouseLook = !fullMouseLook;
    updateLookModeBtn();
    if (fullMouseLook && canvas.requestPointerLock) {
        try { canvas.requestPointerLock(); } catch (_) {}
    } else if (!fullMouseLook && document.pointerLockElement === canvas && document.exitPointerLock) {
        try { document.exitPointerLock(); } catch (_) {}
    }
    showToast(fullMouseLook ? 'FREE 360° MOUSE-LOOK ACTIVE' : 'CURSOR AIM + EDGE-PAN MODE');
}

document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvas;
    if (!locked && fullMouseLook) {
        fullMouseLook = false;
        updateLookModeBtn();
    }
});

window.addEventListener('blur', resetHeldInputs);
document.addEventListener('visibilitychange', () => {
    if (document.hidden) resetHeldInputs();
});

function openMapModal() {
    const grid = document.getElementById('map-tp-grid');
    grid.innerHTML = world.landmarks.map(lm => `
        <button type="button" data-tp="${escapeHtml(lm.id)}" class="map-tp-btn">
            <div class="map-tp-name">[${escapeHtml(lm.hotkey)}] ${escapeHtml(lm.name)}</div>
            <div class="map-tp-sub">TELEPORT &amp; INSPECT</div>
        </button>`).join('');
    grid.querySelectorAll('button').forEach(b => {
        b.addEventListener('click', () => {
            const lm = world.landmarks.find(x => x.id === b.dataset.tp);
            if (lm) {
                world.playerGroup.position.set(lm.x, 0, lm.z + 10);
                closeAllModals();
                openLandmark(lm);
            }
        });
    });
    mapModalEl.classList.add('flex');
}

window.addEventListener('keydown', (e) => {
    if (isUiBlocking()) {
        if (e.key === 'Escape') closeAllModals();
        return;
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
    }
    keys[e.code] = true;
    if (e.code === 'KeyR') { quickTurnRemaining += Math.PI; playSfx('open'); }
    else if (e.code === 'KeyV') toggleLookMode();
    else if (e.code === 'KeyQ') combat.triggerNova();
    else if (e.code === 'KeyM') openMapModal();
    else if (e.code === 'KeyH') document.getElementById('controls-hint').classList.toggle('hidden');
    else if (e.code === 'KeyE' && nearbyLandmark) openLandmark(nearbyLandmark);
    else if (e.code === 'KeyF') combat.startFiring(mouseX, mouseY);
    else if (e.code === 'Space' && world.playerGroup.position.y <= 0.05) playerVelY = 12.5;
    else if (/^Digit[1-6]$/.test(e.code)) {
        const idx = Number(e.code.slice(5)) - 1;
        const lm = world.landmarks[idx];
        if (lm) {
            world.playerGroup.position.set(lm.x, 0, lm.z + 10);
            openLandmark(lm);
        }
    }
});

window.addEventListener('keyup', (e) => {
    delete keys[e.code];
    if (e.code === 'KeyF') combat.stopFiring();
});

window.addEventListener('contextmenu', (e) => {
    if (e.target === canvas) e.preventDefault();
});

window.addEventListener('mousemove', (e) => {
    const dx = document.pointerLockElement === canvas ? e.movementX : (e.clientX - lastMouseX);
    const dy = document.pointerLockElement === canvas ? e.movementY : (e.clientY - lastMouseY);
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;

    if (document.pointerLockElement === canvas) {
        mouseX = window.innerWidth / 2;
        mouseY = window.innerHeight / 2;
    } else {
        mouseX = e.clientX;
        mouseY = e.clientY;
    }

    if (isUiBlocking()) return;
    if (isDraggingCamera || e.altKey || fullMouseLook) {
        cameraYaw -= dx * 0.0055;
        cameraPitch = Math.max(0.15, Math.min(1.05, cameraPitch + dy * 0.004));
    }
});

canvas.addEventListener('mousedown', (e) => {
    if (isUiBlocking()) return;
    ensureAudio();
    if (e.button === 2 || e.button === 1) {
        isDraggingCamera = true;
    } else if (e.button === 0) {
        combat.startFiring(mouseX, mouseY);
    }
});

window.addEventListener('mouseup', (e) => {
    if (e.button === 2 || e.button === 1) isDraggingCamera = false;
    if (e.button === 0) combat.stopFiring();
});

canvas.addEventListener('wheel', (e) => {
    if (isUiBlocking()) return;
    cameraDist = Math.max(12, Math.min(34, cameraDist + e.deltaY * 0.015));
}, { passive: true });

// Mobile Virtual Joystick
const joyPad = document.getElementById('mobile-joystick');
const joyKnob = document.getElementById('mobile-joystick-knob');
let joyPointerId = null;

function updateJoystick(clientX, clientY) {
    const rect = joyPad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > maxR) {
        dx = (dx / len) * maxR;
        dy = (dy / len) * maxR;
    }
    joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    joyVec.x = dx / maxR;
    joyVec.y = dy / maxR;
}

joyPad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    joyPointerId = e.pointerId;
    joyPad.setPointerCapture(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
});
joyPad.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPointerId) return;
    updateJoystick(e.clientX, e.clientY);
});
const endJoy = (e) => {
    if (e.pointerId !== joyPointerId) return;
    joyPointerId = null;
    joyVec.x = 0;
    joyVec.y = 0;
    joyKnob.style.transform = 'translate(-50%, -50%)';
};
joyPad.addEventListener('pointerup', endJoy);
joyPad.addEventListener('pointercancel', endJoy);

// Holdable Rotate Buttons
function bindHoldRotate(id, dir) {
    const btn = document.getElementById(id);
    const start = (e) => { e.preventDefault(); hudRotateDir = dir; btn.classList.add('active-hold'); };
    const end = () => { if (hudRotateDir === dir) hudRotateDir = 0; btn.classList.remove('active-hold'); };
    btn.addEventListener('pointerdown', start);
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointerleave', end);
    btn.addEventListener('pointercancel', end);
}
bindHoldRotate('btn-rot-left', 1);
bindHoldRotate('btn-rot-right', -1);
document.getElementById('btn-rot-180').addEventListener('click', () => { quickTurnRemaining += Math.PI; playSfx('open'); });

// Top HUD buttons
document.getElementById('btn-edge-look').addEventListener('click', () => {
    edgeLookEnabled = !edgeLookEnabled;
    document.getElementById('btn-edge-look').textContent = edgeLookEnabled ? 'EDGE LOOK: ON' : 'EDGE LOOK: OFF';
});
document.getElementById('btn-look-mode').addEventListener('click', toggleLookMode);
document.getElementById('btn-next-lvl').addEventListener('click', () => combat.spawnWave(combat.stats.level + 1));
document.getElementById('btn-boss-wave').addEventListener('click', () => combat.spawnWave(Math.max(5, combat.stats.level), true));
document.getElementById('btn-map-tp').addEventListener('click', openMapModal);
document.getElementById('close-map-modal').addEventListener('click', closeAllModals);
document.getElementById('btn-back-world').addEventListener('click', closeAllModals);
document.getElementById('btn-nova').addEventListener('click', () => combat.triggerNova());
document.getElementById('btn-reboot-mech').addEventListener('click', () => combat.reboot());
document.getElementById('btn-interact-now').addEventListener('click', () => openLandmark(nearbyLandmark));
document.getElementById('btn-admin').addEventListener('click', () => { combat.stopFiring(); adminPanel.open(); });
document.getElementById('close-admin').addEventListener('click', closeAllModals);
document.getElementById('admin-backdrop').addEventListener('click', closeAllModals);
document.getElementById('btn-sfx').addEventListener('click', () => {
    const next = setSfxEnabled(!isSfxEnabled());
    document.getElementById('btn-sfx').textContent = next ? 'SFX: ON' : 'SFX: OFF';
});

const mobileFireBtn = document.getElementById('btn-mobile-fire');
mobileFireBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); ensureAudio(); combat.startFiring(window.innerWidth / 2, window.innerHeight / 2); });
mobileFireBtn.addEventListener('pointerup', () => combat.stopFiring());
mobileFireBtn.addEventListener('pointercancel', () => combat.stopFiring());

window.addEventListener('resize', () => world.resize());

/* ---------------- Main Animation Loop ---------------- */
const { THREE, scene, camera, renderer, landmarks, playerGroup, playerBody, projectToScreen } = world;
const targetCamPos = new THREE.Vector3();
const moveDir = new THREE.Vector3();
const forwardVec = new THREE.Vector3();
const rightVec = new THREE.Vector3();
const lmLabelPos = new THREE.Vector3();

function shortestAngleDiff(current, target) {
    let diff = (target - current + Math.PI) % (Math.PI * 2) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
}

let lastTime = performance.now();

function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    const blocked = isUiBlocking();
    let isMoving = false;
    edgeLeftGlow.style.opacity = '0';
    edgeRightGlow.style.opacity = '0';

    if (!blocked) {
        const rotSpeed = 2.25;
        if (keys.ArrowLeft || keys.KeyJ || keys.Comma) cameraYaw += rotSpeed * dt;
        if (keys.ArrowRight || keys.KeyL || keys.Period) cameraYaw -= rotSpeed * dt;
        if (keys.ArrowUp) cameraPitch = Math.min(1.05, cameraPitch + 1.2 * dt);
        if (keys.ArrowDown) cameraPitch = Math.max(0.15, cameraPitch - 1.2 * dt);
        if (hudRotateDir !== 0) cameraYaw += hudRotateDir * 2.4 * dt;

        const isTouchLike = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        if (edgeLookEnabled && !isTouchLike && !fullMouseLook && document.pointerLockElement !== canvas) {
            const edgeZone = window.innerWidth * 0.18;
            if (mouseX < edgeZone) {
                const s = (edgeZone - mouseX) / edgeZone;
                cameraYaw += s * 2.35 * dt;
                edgeLeftGlow.style.opacity = String(Math.min(1, s));
            } else if (mouseX > window.innerWidth - edgeZone) {
                const s = (mouseX - (window.innerWidth - edgeZone)) / edgeZone;
                cameraYaw -= s * 2.35 * dt;
                edgeRightGlow.style.opacity = String(Math.min(1, s));
            }
        }

        if (quickTurnRemaining > 0.001) {
            const step = Math.min(quickTurnRemaining, (Math.PI / 0.24) * dt);
            cameraYaw += step;
            quickTurnRemaining -= step;
        }

        forwardVec.set(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
        rightVec.set(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));
        moveDir.set(0, 0, 0);

        if (keys.KeyW) moveDir.add(forwardVec);
        if (keys.KeyS) moveDir.sub(forwardVec);
        if (keys.KeyD) moveDir.add(rightVec);
        if (keys.KeyA) moveDir.sub(rightVec);
        if (Math.abs(joyVec.x) > 0.08 || Math.abs(joyVec.y) > 0.08) {
            moveDir.addScaledVector(forwardVec, -joyVec.y);
            moveDir.addScaledVector(rightVec, joyVec.x);
        }

        const speed = (keys.ShiftLeft || keys.ShiftRight) ? 29 : 16.5;
        if (moveDir.lengthSq() > 0.001) {
            isMoving = true;
            moveDir.normalize();
            playerGroup.position.addScaledVector(moveDir, speed * dt);
            playerGroup.position.x = Math.max(-WORLD_BOUNDS, Math.min(WORLD_BOUNDS, playerGroup.position.x));
            playerGroup.position.z = Math.max(-WORLD_BOUNDS, Math.min(WORLD_BOUNDS, playerGroup.position.z));

            const targetRot = Math.atan2(-moveDir.x, -moveDir.z);
            playerBody.rotation.y += shortestAngleDiff(playerBody.rotation.y, targetRot) * Math.min(1, dt * 12);
            playerBody.rotation.x += (-0.12 - playerBody.rotation.x) * Math.min(1, dt * 8);
        } else {
            playerBody.rotation.y += shortestAngleDiff(playerBody.rotation.y, cameraYaw) * Math.min(1, dt * 8);
            playerBody.rotation.x += (0 - playerBody.rotation.x) * Math.min(1, dt * 8);
        }

        playerVelY -= 28 * dt;
        playerGroup.position.y += playerVelY * dt;
        if (playerGroup.position.y < 0) {
            playerGroup.position.y = 0;
            playerVelY = 0;
        }
    }

    world.updateAtmosphere(dt, now, isMoving);

    // Camera positioning
    const activeLm = inspectModal.getCurrent();
    if (activeLm) {
        inspectAngle += dt * 0.45;
        targetCamPos.set(
            activeLm.x + Math.sin(inspectAngle) * 14,
            8.5,
            activeLm.z + Math.cos(inspectAngle) * 14
        );
        camera.position.lerp(targetCamPos, 0.08);
        camera.lookAt(activeLm.x, 5.2, activeLm.z);
    } else {
        targetCamPos.set(
            playerGroup.position.x + Math.sin(cameraYaw) * Math.cos(cameraPitch) * cameraDist,
            playerGroup.position.y + 3.5 + Math.sin(cameraPitch) * cameraDist,
            playerGroup.position.z + Math.cos(cameraYaw) * Math.cos(cameraPitch) * cameraDist
        );
        camera.position.lerp(targetCamPos, 0.16);
        const shake = combat.consumeCamShake();
        if (shake > 0) {
            camera.position.x += (Math.random() - 0.5) * shake;
            camera.position.y += (Math.random() - 0.5) * shake;
        }
        camera.lookAt(playerGroup.position.x, playerGroup.position.y + 2.5, playerGroup.position.z);
    }

    // Update landmarks & proximity
    nearbyLandmark = null;
    let closestDist = Infinity;
    landmarks.forEach(lm => {
        lm.core.rotation.y += dt * 0.8;
        lm.core.rotation.x += dt * 0.35;
        lm.ring.rotation.z += dt * 0.5;

        const d = Math.hypot(lm.x - playerGroup.position.x, lm.z - playerGroup.position.z);
        if (d < 13 && d < closestDist) {
            closestDist = d;
            nearbyLandmark = lm;
        }

        lmLabelPos.set(lm.x, 10.6, lm.z);
        const proj = projectToScreen(lmLabelPos);
        if (proj.visible && !blocked) {
            lm.labelEl.style.display = 'block';
            lm.labelEl.style.left = `${proj.x}px`;
            lm.labelEl.style.top = `${proj.y}px`;
            lm.labelEl.querySelector('.dist-txt').textContent = `${Math.round(d)}m`;
            lm.labelEl.classList.toggle('nearby', d < 14);
        } else {
            lm.labelEl.style.display = 'none';
        }
    });

    if (nearbyLandmark && !blocked) {
        interactPromptEl.classList.remove('hidden');
        interactNameEl.textContent = nearbyLandmark.name;
        sectorEl.textContent = `SECTOR: ${nearbyLandmark.name}`;
    } else {
        interactPromptEl.classList.add('hidden');
        sectorEl.textContent = 'SECTOR: CYBER METROPOLIS';
    }

    // Combat + HUD
    combat.update(dt, now, mouseX, mouseY, blocked);
    hud.updateCombat(combat.stats, combat.enemies.length);
    hud.updateCompass(cameraYaw);
    hud.drawRadar({
        cameraYaw,
        playerPos: playerGroup.position,
        landmarks,
        lootBoxes: combat.lootBoxes,
        enemies: combat.enemies
    });
    hud.updateThreats({
        cameraYaw,
        playerPos: playerGroup.position,
        enemies: combat.enemies,
        modalOpen: blocked
    });

    renderer.render(scene, camera);

    if (activeLm) {
        artifactViewer.render(dt);
    }
}

combat.spawnWave(1);
showToast('READY • PRESS 1–6 TO JUMP TO DISTRICTS OR M FOR MAP');
requestAnimationFrame(animate);
