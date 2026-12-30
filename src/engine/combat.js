import { playSfx } from '../audio/sfx.js';
import { showToast } from '../utils/dom.js';

export function createCombatSystem({
    world,
    enemyBarsLayer,
    popupsLayer,
    crosshairEl,
    targetLabelEl,
    damageVignetteEl,
    gameoverEl,
    champBadgeEl,
    onOpenLandmark,
    isBlocked
}) {
    const { THREE, scene, camera, landmarks, playerGroup, projectToScreen, getMuzzlePositions } = world;

    const stats = {
        hp: 500,
        maxHp: 500,
        shield: 200,
        maxShield: 200,
        score: 0,
        level: 1,
        baseFireRate: 1.0,
        spinUp: 0,
        novaCooldown: 0,
        champion: false
    };

    const enemies = [];
    const enemyBullets = [];
    const playerLasers = [];
    const lootBoxes = [];
    const debrisShards = [];
    const shockwaves = [];

    // Shared geometries & materials (prevents per-shot GPU leaks)
    const shared = {
        debrisGeo: new THREE.TetrahedronGeometry(0.45),
        shockGeo: new THREE.RingGeometry(0.6, 1.1, 32),
        bulletSmallGeo: new THREE.SphereGeometry(0.28, 8, 8),
        bulletBossGeo: new THREE.SphereGeometry(0.45, 8, 8),
        bulletMat: new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
        lootGeo: new THREE.BoxGeometry(1.55, 1.55, 1.55),
        debrisMats: new Map(),
        lootMats: new Map()
    };

    function getDebrisMat(color) {
        if (!shared.debrisMats.has(color)) {
            shared.debrisMats.set(color, new THREE.MeshBasicMaterial({ color }));
        }
        return shared.debrisMats.get(color);
    }
    function getLootMat(color) {
        if (!shared.lootMats.has(color)) {
            shared.lootMats.set(color, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.65 }));
        }
        return shared.lootMats.get(color);
    }

    // Reusable scratch vectors
    const muzzleL = new THREE.Vector3();
    const muzzleR = new THREE.Vector3();
    const tmpVec = new THREE.Vector3();
    const tmpVec2 = new THREE.Vector3();
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    let nextWaveTimer = null;
    let timeSinceHit = 10;
    let camShake = 0;
    let isFiring = false;
    let fireHoldTime = 0;
    let fireCooldown = 0;
    let currentLock = null;

    function clearNextWaveTimer() {
        if (nextWaveTimer !== null) {
            clearTimeout(nextWaveTimer);
            nextWaveTimer = null;
        }
    }

    function disposeObject(obj) {
        obj.traverse(child => {
            if (child.geometry && child.geometry !== shared.debrisGeo && child.geometry !== shared.bulletSmallGeo && child.geometry !== shared.bulletBossGeo && child.geometry !== shared.lootGeo && child.geometry !== shared.shockGeo) {
                child.geometry.dispose();
            }
            if (child.material && child.material !== shared.bulletMat && !Array.from(shared.debrisMats.values()).includes(child.material) && !Array.from(shared.lootMats.values()).includes(child.material)) {
                if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
                else child.material.dispose();
            }
        });
    }

    function spawnPopup(worldPos, text, color = '#00f0ff') {
        const p = projectToScreen(worldPos);
        if (!p.visible) return;
        const el = document.createElement('div');
        el.className = 'float-popup';
        el.style.left = `${p.x}px`;
        el.style.top = `${p.y}px`;
        el.style.color = color;
        el.textContent = text;
        popupsLayer.appendChild(el);
        setTimeout(() => el.remove(), 860);
    }

    function spawnShockwave(pos, color = 0x00f0ff, maxScale = 10) {
        const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
        const mesh = new THREE.Mesh(shared.shockGeo, mat);
        mesh.position.copy(pos);
        mesh.position.y = Math.max(0.28, pos.y);
        mesh.rotation.x = -Math.PI / 2;
        scene.add(mesh);
        shockwaves.push({ mesh, scale: 1, maxScale, life: 1.0 });
    }

    function spawnDebris(pos, color, count = 10) {
        const mat = getDebrisMat(color);
        for (let i = 0; i < count; i++) {
            const m = new THREE.Mesh(shared.debrisGeo, mat);
            m.position.copy(pos);
            scene.add(m);
            debrisShards.push({
                mesh: m,
                vel: new THREE.Vector3((Math.random() - 0.5) * 18, 4 + Math.random() * 10, (Math.random() - 0.5) * 18),
                rot: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8),
                life: 1.0
            });
        }
    }

    function createEnemy(type, level) {
        const group = new THREE.Group();
        const angle = Math.random() * Math.PI * 2;
        const dist = 26 + Math.random() * 28;
        group.position.set(
            playerGroup.position.x + Math.cos(angle) * dist,
            type === 'sky' ? 11 + Math.random() * 5 : (type === 'boss' ? 8 : 3.2),
            playerGroup.position.z + Math.sin(angle) * dist
        );

        let hp = 90 + level * 15;
        let name = 'CYBER-DRONE';
        let color = 0xf43f5e;
        let dmg = 5;
        let radius = 2.2;
        let scoreVal = 100;

        if (type === 'heavy') {
            hp = 180 + level * 25;
            name = 'HEAVY SENTINEL';
            color = 0xf97316;
            dmg = 9;
            radius = 2.8;
            scoreVal = 180;
            group.add(
                new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 0), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6 })),
                new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.2, 8, 24), new THREE.MeshBasicMaterial({ color: 0xfef08a }))
            );
        } else if (type === 'sky') {
            hp = 60 + level * 10;
            name = 'SKY-DRONE';
            color = 0xa855f7;
            dmg = 4;
            radius = 1.9;
            scoreVal = 80;
            group.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 0), new THREE.MeshBasicMaterial({ color, wireframe: true })));
        } else if (type === 'boss') {
            hp = 420 + level * 60;
            name = 'CYBER-BOSS CORE';
            color = 0xf43f5e;
            dmg = 12;
            radius = 4.6;
            scoreVal = 600;
            const r2 = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.18, 10, 32), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
            r2.rotation.x = Math.PI / 2;
            group.add(
                new THREE.Mesh(new THREE.DodecahedronGeometry(3.0, 0), new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.75 })),
                new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.22, 10, 32), new THREE.MeshBasicMaterial({ color: 0x00f0ff })),
                r2
            );
        } else {
            const core = new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 12), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.65 }));
            const eye = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 0.6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
            eye.position.z = 1.0;
            group.add(core, eye);
        }

        scene.add(group);

        const hpEl = document.createElement('div');
        hpEl.className = 'enemy-hp-wrap' + (type === 'boss' ? ' boss' : '');
        hpEl.innerHTML = `<div class="enemy-hp-name">${name}</div><div class="enemy-hp-track"><div class="enemy-hp-fill" style="width:100%"></div></div>`;
        enemyBarsLayer.appendChild(hpEl);

        enemies.push({
            type, name, group, hp, maxHp: hp, dmg, radius, scoreVal, color, hpEl,
            fireTimer: 1.5 + Math.random() * 2.0,
            orbitDir: Math.random() < 0.5 ? 1 : -1
        });
    }

    function clearEnemies() {
        while (enemies.length) {
            const e = enemies.pop();
            scene.remove(e.group);
            disposeObject(e.group);
            e.hpEl.remove();
        }
        while (enemyBullets.length) {
            const b = enemyBullets.pop();
            scene.remove(b.mesh);
        }
    }

    function spawnWave(lvl, forceBoss = false) {
        clearNextWaveTimer();
        clearEnemies();
        stats.level = lvl;

        const isBossLvl = forceBoss || (lvl % 5 === 0);
        const droneCount = Math.min(10, 2 + lvl);
        for (let i = 0; i < droneCount; i++) createEnemy('drone', lvl);
        if (lvl >= 2) {
            const skyCount = Math.min(4, Math.floor(lvl / 2));
            for (let i = 0; i < skyCount; i++) createEnemy('sky', lvl);
        }
        if (lvl >= 3) {
            const heavyCount = Math.min(3, Math.floor((lvl - 1) / 2));
            for (let i = 0; i < heavyCount; i++) createEnemy('heavy', lvl);
        }
        if (isBossLvl) {
            createEnemy('boss', lvl);
            showToast(`⚠ LEVEL ${lvl} — CYBER-BOSS CORE DETECTED!`, 'danger');
        } else {
            showToast(`LEVEL ${lvl} WAVE SPAWNED`);
        }
    }

    function maybeDropLoot(pos) {
        if (Math.random() > 0.65) return;
        const roll = Math.random();
        let kind = 'health';
        let color = 0x10b981;
        let label = 'HEALTH BOX [+100 HP]';
        if (roll < 0.34) {
            kind = 'health'; color = 0x10b981; label = 'HEALTH BOX [+100 HP]';
        } else if (roll < 0.68) {
            kind = 'firerate'; color = 0xf59e0b; label = 'FIRE RATE [+0.35x]';
        } else {
            kind = 'shield'; color = 0x00f0ff; label = 'SHIELD BOX [+75 SHD]';
        }

        const mesh = new THREE.Mesh(shared.lootGeo, getLootMat(color));
        mesh.position.set(pos.x, 1.4, pos.z);
        scene.add(mesh);
        lootBoxes.push({ kind, color, label, mesh, radius: 2.2 });
    }

    function collectLoot(box) {
        const pos = box.mesh.position;
        spawnDebris(pos, box.color, 10);
        playSfx('powerup');
        if (box.kind === 'health') {
            stats.hp = Math.min(stats.maxHp, stats.hp + 100);
            spawnPopup(pos, '+100 HP!', '#10b981');
        } else if (box.kind === 'firerate') {
            stats.baseFireRate = Math.min(3.5, +(stats.baseFireRate + 0.35).toFixed(2));
            spawnPopup(pos, `RATE ${stats.baseFireRate}x!`, '#f59e0b');
        } else {
            stats.shield = Math.min(stats.maxShield, stats.shield + 75);
            spawnPopup(pos, '+75 SHIELD!', '#00f0ff');
        }
        scene.remove(box.mesh);
        const idx = lootBoxes.indexOf(box);
        if (idx !== -1) lootBoxes.splice(idx, 1);
    }

    function triggerNova() {
        if (stats.novaCooldown > 0 || stats.hp <= 0) return;
        stats.novaCooldown = 6.0;
        playSfx('nova');
        spawnShockwave(playerGroup.position, 0x8b5cf6, 34);
        camShake = 0.6;
        for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            if (e.group.position.distanceTo(playerGroup.position) < 34) {
                damageEnemy(e, 140, true);
            }
        }
        showToast('NOVA SHOCKWAVE UNLEASHED!');
    }

    function damageEnemy(enemy, amount, isCrit) {
        enemy.hp -= amount;
        const pct = Math.max(0, (enemy.hp / enemy.maxHp) * 100);
        enemy.hpEl.querySelector('.enemy-hp-fill').style.width = `${pct}%`;
        spawnPopup(enemy.group.position, isCrit ? `CRIT -${amount}!` : `-${amount}`, isCrit ? '#facc15' : '#fb7185');
        playSfx('hit');

        if (enemy.hp <= 0) {
            const idx = enemies.indexOf(enemy);
            if (idx !== -1) enemies.splice(idx, 1);
            scene.remove(enemy.group);
            disposeObject(enemy.group);
            enemy.hpEl.remove();
            spawnDebris(enemy.group.position, enemy.color, enemy.type === 'boss' ? 24 : 10);
            spawnShockwave(enemy.group.position, enemy.color, enemy.type === 'boss' ? 14 : 6);
            playSfx('explode');
            stats.score += enemy.scoreVal;
            spawnPopup(enemy.group.position, `+${enemy.scoreVal}`, '#00f0ff');
            maybeDropLoot(enemy.group.position);

            if (enemy.type === 'boss') {
                stats.champion = true;
                champBadgeEl.classList.remove('hidden');
                showToast('★ CYBER-BOSS DEFEATED! CITY CHAMPION UNLOCKED!', 'success');
            }
            if (enemies.length === 0) {
                clearNextWaveTimer();
                const nextLvl = stats.level + 1;
                nextWaveTimer = setTimeout(() => {
                    nextWaveTimer = null;
                    spawnWave(nextLvl);
                }, 1400);
            }
        }
    }

    function damagePlayer(dmg) {
        if (stats.hp <= 0) return;
        timeSinceHit = 0;
        if (stats.shield > 0) {
            const absorbed = Math.min(stats.shield, dmg);
            stats.shield -= absorbed;
            dmg -= absorbed;
        }
        if (dmg > 0) stats.hp = Math.max(0, stats.hp - dmg);
        camShake = 0.35;
        damageVignetteEl.classList.add('hit');
        setTimeout(() => damageVignetteEl.classList.remove('hit'), 150);

        if (stats.hp <= 0) {
            stopFiring();
            clearNextWaveTimer();
            gameoverEl.classList.remove('hidden');
            gameoverEl.classList.add('flex');
        }
    }

    function reboot() {
        stats.hp = stats.maxHp;
        stats.shield = stats.maxShield;
        timeSinceHit = 10;
        playerGroup.position.set(0, 0, 0);
        gameoverEl.classList.add('hidden');
        gameoverEl.classList.remove('flex');
        spawnWave(stats.level);
        showToast('MECH SYSTEMS REBOOTED!', 'success');
    }

    function spawnLaserBeam(fromPos, toPos, color = 0x00f0ff) {
        const geo = new THREE.BufferGeometry().setFromPoints([fromPos.clone(), toPos.clone()]);
        const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 });
        const line = new THREE.Line(geo, mat);
        scene.add(line);
        playerLasers.push({ line, geo, mat, life: 0.12 });
    }

    function performShot(isInitialTap, mouseX, mouseY) {
        const rate = Math.min(3.5, stats.baseFireRate + stats.spinUp * 1.6);
        fireCooldown = 0.24 / rate;
        playSfx('laser');

        crosshairEl.classList.add('recoil');
        setTimeout(() => crosshairEl.classList.remove('recoil'), 70);

        // Accurate local-space shoulder cannon positions!
        getMuzzlePositions(muzzleL, muzzleR);

        if (currentLock && currentLock.kind === 'enemy') {
            const targetPos = currentLock.obj.group.position;
            spawnLaserBeam(muzzleL, targetPos, 0xf43f5e);
            spawnLaserBeam(muzzleR, targetPos, 0x00f0ff);
            const isCrit = Math.random() < 0.28;
            damageEnemy(currentLock.obj, isCrit ? 100 : 55, isCrit);
        } else if (currentLock && currentLock.kind === 'loot') {
            const box = currentLock.obj;
            spawnLaserBeam(muzzleL, box.mesh.position, box.color);
            spawnLaserBeam(muzzleR, box.mesh.position, box.color);
            collectLoot(box);
        } else if (currentLock && currentLock.kind === 'landmark' && isInitialTap && fireHoldTime < 0.22) {
            const lm = currentLock.obj;
            tmpVec.set(lm.x, lm.hitCenterY, lm.z);
            spawnLaserBeam(muzzleL, tmpVec, lm.color);
            spawnLaserBeam(muzzleR, tmpVec, lm.color);
            spawnShockwave(tmpVec2.set(lm.x, 0.5, lm.z), lm.color, 12);
            stopFiring();
            onOpenLandmark(lm);
        } else {
            ndc.set((mouseX / window.innerWidth) * 2 - 1, -(mouseY / window.innerHeight) * 2 + 1);
            raycaster.setFromCamera(ndc, camera);
            tmpVec.copy(raycaster.ray.origin).addScaledVector(raycaster.ray.direction, 88);
            spawnLaserBeam(muzzleL, tmpVec, 0x00f0ff);
            spawnLaserBeam(muzzleR, tmpVec, 0x8b5cf6);
        }
    }

    function startFiring(mouseX, mouseY) {
        if (isBlocked() || stats.hp <= 0) return;
        isFiring = true;
        fireHoldTime = 0;
        if (fireCooldown <= 0) performShot(true, mouseX, mouseY);
    }

    function stopFiring() {
        isFiring = false;
    }

    function updateMagneticTarget(mouseX, mouseY) {
        crosshairEl.style.left = `${mouseX}px`;
        crosshairEl.style.top = `${mouseY}px`;
        targetLabelEl.style.left = `${mouseX}px`;
        targetLabelEl.style.top = `${mouseY + 28}px`;

        crosshairEl.classList.remove('locked-enemy', 'locked-landmark', 'locked-loot');
        targetLabelEl.textContent = '';
        currentLock = null;

        if (isBlocked()) return;

        let best = null;
        const conePx = 86;

        for (const e of enemies) {
            const p = projectToScreen(e.group.position);
            if (!p.visible) continue;
            const d = Math.hypot(p.x - mouseX, p.y - mouseY);
            if (d < conePx && (!best || d < best.screenDist)) {
                best = { kind: 'enemy', obj: e, screenDist: d };
            }
        }
        if (!best) {
            for (const b of lootBoxes) {
                const p = projectToScreen(b.mesh.position);
                if (!p.visible) continue;
                const d = Math.hypot(p.x - mouseX, p.y - mouseY);
                if (d < conePx && (!best || d < best.screenDist)) {
                    best = { kind: 'loot', obj: b, screenDist: d };
                }
            }
        }
        if (!best && (!isFiring || fireHoldTime < 0.2)) {
            for (const lm of landmarks) {
                tmpVec.set(lm.x, lm.hitCenterY, lm.z);
                const p = projectToScreen(tmpVec);
                if (!p.visible) continue;
                const d = Math.hypot(p.x - mouseX, p.y - mouseY);
                if (d < 92 && (!best || d < best.screenDist)) {
                    best = { kind: 'landmark', obj: lm, screenDist: d };
                }
            }
        }

        if (best) {
            currentLock = best;
            if (best.kind === 'enemy') {
                crosshairEl.classList.add('locked-enemy');
                targetLabelEl.style.color = '#fb7185';
                targetLabelEl.textContent = `LOCKED: ${best.obj.name} [${Math.ceil(best.obj.hp)} HP]`;
            } else if (best.kind === 'loot') {
                crosshairEl.classList.add('locked-loot');
                targetLabelEl.style.color = '#34d399';
                targetLabelEl.textContent = `COLLECT: ${best.obj.label}`;
            } else {
                crosshairEl.classList.add('locked-landmark');
                targetLabelEl.style.color = '#00f0ff';
                targetLabelEl.textContent = `FIRE TO OPEN: ${best.obj.name}`;
            }
        }
    }

    function update(dt, now, mouseX, mouseY, modalOpen) {
        if (fireCooldown > 0) fireCooldown -= dt;
        if (stats.novaCooldown > 0) stats.novaCooldown = Math.max(0, stats.novaCooldown - dt);

        if (!modalOpen && stats.hp > 0) {
            // Auto-regenerating shield after 4.5s safe window
            timeSinceHit += dt;
            if (timeSinceHit > 4.5 && stats.shield < stats.maxShield) {
                stats.shield = Math.min(stats.maxShield, stats.shield + 18 * dt);
            }

            // Firing spin-up
            if (isFiring) {
                fireHoldTime += dt;
                stats.spinUp = Math.min(1, stats.spinUp + dt * 0.55);
                if (fireCooldown <= 0) performShot(false, mouseX, mouseY);
            } else {
                stats.spinUp = Math.max(0, stats.spinUp - dt * 0.8);
            }

            // Enemies
            for (const e of enemies) {
                tmpVec.copy(playerGroup.position).sub(e.group.position);
                const dist = tmpVec.length() || 0.001;
                e.group.lookAt(playerGroup.position.x, e.group.position.y, playerGroup.position.z);

                const desiredDist = e.type === 'boss' ? 22 : 15;
                if (dist > desiredDist) {
                    e.group.position.x += (tmpVec.x / dist) * 6.5 * dt;
                    e.group.position.z += (tmpVec.z / dist) * 6.5 * dt;
                } else {
                    e.group.position.x += (-tmpVec.z / dist) * e.orbitDir * 5.2 * dt;
                    e.group.position.z += (tmpVec.x / dist) * e.orbitDir * 5.2 * dt;
                }

                e.fireTimer -= dt;
                if (e.fireTimer <= 0 && dist < 56) {
                    e.fireTimer = e.type === 'boss' ? 1.4 : 2.3 + Math.random();
                    const bMesh = new THREE.Mesh(
                        e.type === 'boss' ? shared.bulletBossGeo : shared.bulletSmallGeo,
                        shared.bulletMat
                    );
                    bMesh.position.copy(e.group.position);
                    scene.add(bMesh);
                    const dir = tmpVec2.copy(playerGroup.position).add(new THREE.Vector3(0, 2, 0)).sub(e.group.position).normalize().clone();
                    enemyBullets.push({ mesh: bMesh, vel: dir.multiplyScalar(28), dmg: e.dmg, life: 3.0 });
                }

                const hpPos = projectToScreen(tmpVec2.set(e.group.position.x, e.group.position.y + e.radius + 1.1, e.group.position.z));
                if (hpPos.visible) {
                    e.hpEl.style.display = 'block';
                    e.hpEl.style.left = `${hpPos.x}px`;
                    e.hpEl.style.top = `${hpPos.y}px`;
                } else {
                    e.hpEl.style.display = 'none';
                }
            }

            // Enemy bullets
            tmpVec.set(playerGroup.position.x, playerGroup.position.y + 2, playerGroup.position.z);
            for (let i = enemyBullets.length - 1; i >= 0; i--) {
                const b = enemyBullets[i];
                b.mesh.position.addScaledVector(b.vel, dt);
                b.life -= dt;
                if (b.mesh.position.distanceTo(tmpVec) < 1.8) {
                    damagePlayer(b.dmg);
                    scene.remove(b.mesh);
                    enemyBullets.splice(i, 1);
                } else if (b.life <= 0) {
                    scene.remove(b.mesh);
                    enemyBullets.splice(i, 1);
                }
            }

            // Walk-over loot collection + spin
            for (let i = lootBoxes.length - 1; i >= 0; i--) {
                const b = lootBoxes[i];
                b.mesh.rotation.y += dt * 1.9;
                b.mesh.position.y = 1.4 + Math.sin(now * 0.004) * 0.3;
                const d = Math.hypot(b.mesh.position.x - playerGroup.position.x, b.mesh.position.z - playerGroup.position.z);
                if (d < 3.4) collectLoot(b);
            }
        } else {
            for (const e of enemies) e.hpEl.style.display = 'none';
        }

        // Lasers (explicit GPU disposal on expiry!)
        for (let i = playerLasers.length - 1; i >= 0; i--) {
            const l = playerLasers[i];
            l.life -= dt;
            if (l.life <= 0) {
                scene.remove(l.line);
                l.geo.dispose();
                l.mat.dispose();
                playerLasers.splice(i, 1);
            }
        }

        // Debris
        for (let i = debrisShards.length - 1; i >= 0; i--) {
            const d = debrisShards[i];
            d.vel.y -= 24 * dt;
            d.mesh.position.addScaledVector(d.vel, dt);
            if (d.mesh.position.y < 0.2) { d.mesh.position.y = 0.2; d.vel.y *= -0.45; }
            d.mesh.rotation.x += d.rot.x * dt;
            d.mesh.rotation.y += d.rot.y * dt;
            d.life -= dt * 1.1;
            if (d.life <= 0) {
                scene.remove(d.mesh);
                debrisShards.splice(i, 1);
            }
        }

        // Shockwaves
        for (let i = shockwaves.length - 1; i >= 0; i--) {
            const s = shockwaves[i];
            s.life -= dt * 2.2;
            s.scale += (s.maxScale - s.scale) * dt * 6;
            s.mesh.scale.set(s.scale, s.scale, 1);
            s.mesh.material.opacity = Math.max(0, s.life);
            if (s.life <= 0) {
                scene.remove(s.mesh);
                s.mesh.material.dispose();
                shockwaves.splice(i, 1);
            }
        }

        updateMagneticTarget(mouseX, mouseY);
    }

    function consumeCamShake() {
        const val = camShake;
        if (camShake > 0.01) camShake *= 0.85;
        else camShake = 0;
        return val;
    }

    return {
        stats,
        enemies,
        lootBoxes,
        spawnWave,
        triggerNova,
        reboot,
        startFiring,
        stopFiring,
        update,
        consumeCamShake
    };
}
