export function createToyCar(THREE, primaryHex = '#ff5e3a') {
    const root = new THREE.Group();
    const chassisPivot = new THREE.Group();
    root.add(chassisPivot);

    const bodyMat = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.42, metalness: 0.12 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff8ed, roughness: 0.65 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x243b53, roughness: 0.18, metalness: 0.55 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
    const bumperMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.38, metalness: 0.35 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.9 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xfff7ed, roughness: 0.35 });
    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfff7b2 });
    const tailLightMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.92 });

    // Lower body chassis (car faces local -Z)
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 3.25), bodyMat);
    lower.position.y = 0.86;
    lower.castShadow = true;
    lower.receiveShadow = true;
    chassisPivot.add(lower);

    // Hood accent stripe
    const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 1.05), creamMat);
    hoodStripe.position.set(0, 1.24, -1.02);
    chassisPivot.add(hoodStripe);

    // Cabin / Jeep roof
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.82, 1.72), creamMat);
    cabin.position.set(0, 1.56, 0.28);
    cabin.castShadow = true;
    chassisPivot.add(cabin);

    // Windshield & side windows
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.52, 0.14), glassMat);
    windshield.position.set(0, 1.58, -0.58);
    chassisPivot.add(windshield);

    const rearWin = windshield.clone();
    rearWin.position.z = 1.13;
    chassisPivot.add(rearWin);

    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.46, 1.24), glassMat);
    sideWin.position.set(0, 1.58, 0.28);
    chassisPivot.add(sideWin);

    // Roof rack + tiny luggage pack
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 1.22), darkMat);
    rack.position.set(0, 2.02, 0.28);
    chassisPivot.add(rack);

    const suitcase = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.28, 0.62),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.5 })
    );
    suitcase.position.set(0, 2.2, 0.35);
    suitcase.castShadow = true;
    chassisPivot.add(suitcase);

    // Bumpers
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.24, 0.28), bumperMat);
    frontBumper.position.set(0, 0.64, -1.68);
    frontBumper.castShadow = true;
    const rearBumper = frontBumper.clone();
    rearBumper.position.z = 1.68;
    chassisPivot.add(frontBumper, rearBumper);

    // Spare wheel on back
    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 14), wheelMat);
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, 1.12, 1.72);
    chassisPivot.add(spare);

    // Headlights (-Z) & Taillights (+Z)
    const hlGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.12, 12);
    hlGeo.rotateX(Math.PI / 2);
    const hlL = new THREE.Mesh(hlGeo, headLightMat);
    hlL.position.set(-0.62, 0.94, -1.64);
    const hlR = hlL.clone();
    hlR.position.x = 0.62;
    chassisPivot.add(hlL, hlR);

    const tlGeo = new THREE.BoxGeometry(0.32, 0.2, 0.1);
    const tlL = new THREE.Mesh(tlGeo, tailLightMat);
    tlL.position.set(-0.64, 0.95, 1.64);
    const tlR = tlL.clone();
    tlR.position.x = 0.64;
    chassisPivot.add(tlL, tlR);

    // Night headlight spot beam
    const headBeam = new THREE.SpotLight(0xfff7c2, 0, 26, Math.PI / 5, 0.55, 1.1);
    headBeam.position.set(0, 1.1, -1.6);
    headBeam.target.position.set(0, 0, -14);
    chassisPivot.add(headBeam, headBeam.target);

    // RC Antenna (sways gently)
    const antennaPivot = new THREE.Group();
    antennaPivot.position.set(-0.74, 1.24, 1.38);
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.5, 6), darkMat);
    stalk.position.y = 0.75;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    tip.position.y = 1.5;
    antennaPivot.add(stalk, tip);
    chassisPivot.add(antennaPivot);

    // Twin Turbo Boost Flames
    const flameGeo = new THREE.ConeGeometry(0.18, 0.95, 8);
    flameGeo.rotateX(Math.PI / 2);
    const flameL = new THREE.Mesh(flameGeo, flameMat);
    flameL.position.set(-0.5, 0.56, 2.1);
    flameL.visible = false;
    const flameR = flameL.clone();
    flameR.position.x = 0.5;
    chassisPivot.add(flameL, flameR);

    // 4 Chunky Toy Wheels
    const wheelRadius = 0.52;
    const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.42, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.45, 12);
    rimGeo.rotateZ(Math.PI / 2);

    function makeWheel(x, z) {
        const pivot = new THREE.Group();
        pivot.position.set(x, wheelRadius, z);
        const spin = new THREE.Group();
        const tire = new THREE.Mesh(wheelGeo, wheelMat);
        tire.castShadow = true;
        const rim = new THREE.Mesh(rimGeo, rimMat);
        spin.add(tire, rim);
        pivot.add(spin);
        root.add(pivot);
        return { pivot, spin };
    }

    const wheels = {
        fl: makeWheel(-1.04, -1.06),
        fr: makeWheel(1.04, -1.06),
        rl: makeWheel(-1.04, 1.06),
        rr: makeWheel(1.04, 1.06)
    };

    // Soft grounded shadow disc (shrinks when jumping!)
    const shadowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(2.15, 24),
        new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.24 })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.04;

    function updateVisuals({ speed, steer, isBraking, isBoosting, groundY, carY, dt, now, accelImpulse }) {
        // Steer front wheels
        wheels.fl.pivot.rotation.y = steer * 0.55;
        wheels.fr.pivot.rotation.y = steer * 0.55;

        // Roll all wheels forward (-Z faces front -> negative X rotation rolls forward)
        const spinDelta = (speed * dt) / wheelRadius;
        wheels.fl.spin.rotation.x -= spinDelta;
        wheels.fr.spin.rotation.x -= spinDelta;
        wheels.rl.spin.rotation.x -= spinDelta;
        wheels.rr.spin.rotation.x -= spinDelta;

        // Suspension pitch & roll + idle engine bounce
        const idleBounce = Math.abs(speed) < 0.8 ? Math.sin(now * 0.012) * 0.025 : 0;
        const targetPitch = (isBoosting ? 0.095 : accelImpulse * 0.065) + (isBraking ? -0.1 : 0);
        const targetRoll = -steer * Math.min(1, Math.abs(speed) / 14) * 0.14;
        chassisPivot.rotation.x += (targetPitch - chassisPivot.rotation.x) * Math.min(1, dt * 10);
        chassisPivot.rotation.z += (targetRoll - chassisPivot.rotation.z) * Math.min(1, dt * 10);
        chassisPivot.position.y = idleBounce;

        // Swaying RC antenna
        const targetAntX = Math.max(-0.55, Math.min(0.55, speed * 0.028));
        antennaPivot.rotation.x += (targetAntX - antennaPivot.rotation.x) * Math.min(1, dt * 8);
        antennaPivot.rotation.z = Math.sin(now * 0.01) * 0.08 + targetRoll * 2;

        // Brake / reverse tail light glow
        tailLightMat.color.setHex(isBraking || speed < -0.5 ? 0xff2b2b : 0x991b1b);

        // Turbo flame visibility
        flameL.visible = isBoosting;
        flameR.visible = isBoosting;
        if (isBoosting) {
            const flicker = 0.8 + Math.sin(now * 0.06) * 0.35;
            flameL.scale.set(1, 1, flicker);
            flameR.scale.set(1, 1, flicker);
        }

        // Ground shadow scales with height above terrain
        const height = Math.max(0, carY - groundY);
        const s = Math.max(0.42, 1 - height * 0.08);
        shadowDisc.position.set(root.position.x, groundY + 0.05, root.position.z);
        shadowDisc.scale.set(s, s, 1);
        shadowDisc.material.opacity = Math.max(0.06, 0.24 - height * 0.03);
    }

    function setPaintColor(hex) {
        bodyMat.color.set(hex);
    }

    function setNightLights(on) {
        headBeam.intensity = on ? 1.85 : 0;
    }

    return { root, shadowDisc, updateVisuals, setPaintColor, setNightLights };
}
