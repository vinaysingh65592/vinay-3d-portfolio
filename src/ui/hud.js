export function createHud({ radarCanvas, threatLayer }) {
    const radarCtx = radarCanvas.getContext('2d');
    const elScore = document.getElementById('hud-score');
    const elLevel = document.getElementById('hud-level-badge');
    const elEnemies = document.getElementById('hud-enemies-left');
    const elRate = document.getElementById('hud-firerate');
    const elHpText = document.getElementById('hud-hp-text');
    const elHpBar = document.getElementById('hud-hp-bar');
    const elShdText = document.getElementById('hud-shd-text');
    const elShdBar = document.getElementById('hud-shd-bar');
    const elSpinText = document.getElementById('hud-spin-text');
    const elSpinBar = document.getElementById('hud-spin-bar');
    const elNovaBtn = document.getElementById('btn-nova');
    const elCompassCenter = document.getElementById('compass-center');
    const elCompassLeft = document.getElementById('compass-left');
    const elCompassRight = document.getElementById('compass-right');
    const elCompassTicks = document.getElementById('compass-ticks');
    const elName = document.getElementById('hud-name');

    // Persistent threat badge nodes (zero per-frame DOM thrashing!)
    const rearBadge = document.createElement('div');
    rearBadge.className = 'threat-badge threat-rear';
    rearBadge.style.display = 'none';
    const leftBadge = document.createElement('div');
    leftBadge.className = 'threat-badge threat-left';
    leftBadge.style.display = 'none';
    const rightBadge = document.createElement('div');
    rightBadge.className = 'threat-badge threat-right';
    rightBadge.style.display = 'none';
    threatLayer.append(rearBadge, leftBadge, rightBadge);

    const lastThreatText = { rear: '', left: '', right: '' };

    function setName(name) {
        elName.textContent = String(name || 'VINAY SINGH').toUpperCase();
    }

    function updateCombat(stats, enemyCount) {
        elScore.textContent = stats.score;
        elLevel.textContent = `LVL ${stats.level}`;
        elEnemies.textContent = enemyCount;
        const totalRate = Math.min(3.5, stats.baseFireRate + stats.spinUp * 1.6);
        elRate.textContent = `${totalRate.toFixed(1)}x`;

        elHpText.textContent = `${Math.ceil(stats.hp)} / ${stats.maxHp}`;
        elHpBar.style.width = `${(stats.hp / stats.maxHp) * 100}%`;
        elShdText.textContent = `${Math.ceil(stats.shield)} / ${stats.maxShield}`;
        elShdBar.style.width = `${(stats.shield / stats.maxShield) * 100}%`;

        const spinPct = Math.round(stats.spinUp * 100);
        elSpinText.textContent = `${spinPct}%`;
        elSpinBar.style.width = `${spinPct}%`;

        elNovaBtn.textContent = stats.novaCooldown > 0 ? `NOVA (${Math.ceil(stats.novaCooldown)}s)` : 'NOVA [Q]';
    }

    function updateCompass(cameraYaw) {
        const deg = ((-cameraYaw * 180 / Math.PI) % 360 + 360) % 360;
        const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
        const idx = Math.round(deg / 45) % 8;
        elCompassCenter.textContent = `${dirs[idx]} • ${String(Math.round(deg)).padStart(3, '0')}°`;
        elCompassLeft.textContent = dirs[(idx + 7) % 8];
        elCompassRight.textContent = dirs[(idx + 1) % 8];
        const shift = ((deg > 180 ? deg - 360 : deg) / 180) * 90;
        elCompassTicks.style.transform = `translateX(calc(-50% - ${shift}px))`;
    }

    function drawRadar({ cameraYaw, playerPos, landmarks, lootBoxes, enemies }) {
        const w = radarCanvas.width;
        const h = radarCanvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const scale = 0.88;

        radarCtx.clearRect(0, 0, w, h);

        radarCtx.strokeStyle = 'rgba(0, 240, 255, 0.16)';
        radarCtx.lineWidth = 1;
        [22, 44, 64].forEach(r => {
            radarCtx.beginPath();
            radarCtx.arc(cx, cy, r, 0, Math.PI * 2);
            radarCtx.stroke();
        });

        const lookAngle = Math.atan2(-Math.cos(cameraYaw), -Math.sin(cameraYaw));
        radarCtx.save();
        radarCtx.beginPath();
        radarCtx.moveTo(cx, cy);
        radarCtx.arc(cx, cy, 58, lookAngle - 0.52, lookAngle + 0.52);
        radarCtx.closePath();
        radarCtx.fillStyle = 'rgba(0, 240, 255, 0.2)';
        radarCtx.fill();
        radarCtx.restore();

        landmarks.forEach(lm => {
            const rx = cx + (lm.x - playerPos.x) * scale;
            const ry = cy + (lm.z - playerPos.z) * scale;
            if (rx > 4 && rx < w - 4 && ry > 4 && ry < h - 4) {
                radarCtx.fillStyle = lm.hex;
                radarCtx.fillRect(rx - 3, ry - 3, 6, 6);
            }
        });

        lootBoxes.forEach(b => {
            const rx = cx + (b.mesh.position.x - playerPos.x) * scale;
            const ry = cy + (b.mesh.position.z - playerPos.z) * scale;
            radarCtx.fillStyle = '#10b981';
            radarCtx.beginPath();
            radarCtx.arc(rx, ry, 2.5, 0, Math.PI * 2);
            radarCtx.fill();
        });

        enemies.forEach(e => {
            const rx = cx + (e.group.position.x - playerPos.x) * scale;
            const ry = cy + (e.group.position.z - playerPos.z) * scale;
            radarCtx.fillStyle = e.type === 'boss' ? '#facc15' : '#f43f5e';
            radarCtx.beginPath();
            radarCtx.arc(rx, ry, e.type === 'boss' ? 4.5 : 3, 0, Math.PI * 2);
            radarCtx.fill();
        });

        radarCtx.fillStyle = '#ffffff';
        radarCtx.beginPath();
        radarCtx.arc(cx, cy, 3.5, 0, Math.PI * 2);
        radarCtx.fill();
    }

    function updateThreats({ cameraYaw, playerPos, enemies, modalOpen }) {
        if (modalOpen) {
            rearBadge.style.display = 'none';
            leftBadge.style.display = 'none';
            rightBadge.style.display = 'none';
            return;
        }

        const fX = -Math.sin(cameraYaw);
        const fZ = -Math.cos(cameraYaw);
        const rX = Math.cos(cameraYaw);
        const rZ = -Math.sin(cameraYaw);

        let rearClosest = null;
        let leftClosest = null;
        let rightClosest = null;

        for (const e of enemies) {
            const dx = e.group.position.x - playerPos.x;
            const dz = e.group.position.z - playerPos.z;
            const dist = Math.hypot(dx, dz) || 0.001;
            const rounded = Math.round(dist);
            const dotF = (fX * dx + fZ * dz) / dist;
            const dotR = (rX * dx + rZ * dz) / dist;

            if (dotF < -0.25) {
                if (rearClosest === null || rounded < rearClosest) rearClosest = rounded;
            } else if (dotF < 0.45) {
                if (dotR < 0 && (leftClosest === null || rounded < leftClosest)) leftClosest = rounded;
                if (dotR >= 0 && (rightClosest === null || rounded < rightClosest)) rightClosest = rounded;
            }
        }

        const applyBadge = (el, key, dist, label) => {
            if (dist === null) {
                el.style.display = 'none';
                return;
            }
            el.style.display = 'block';
            if (lastThreatText[key] !== label) {
                el.textContent = label;
                lastThreatText[key] = label;
            }
        };

        applyBadge(rearBadge, 'rear', rearClosest, `▼ REAR ENEMY (${rearClosest}m) — R`);
        applyBadge(leftBadge, 'left', leftClosest, `◀ ENEMY ${leftClosest}m`);
        applyBadge(rightBadge, 'right', rightClosest, `ENEMY ${rightClosest}m ▶`);
    }

    return { setName, updateCombat, updateCompass, drawRadar, updateThreats };
}
