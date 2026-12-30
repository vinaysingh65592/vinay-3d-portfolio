import { LANDMARKS_DEF } from '../config/defaultData.js';
import { escapeHtml } from '../utils/dom.js';

function createBuildingTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#091124';
    ctx.fillRect(0, 0, c.width, c.height);

    for (let y = 10; y < 246; y += 16) {
        for (let x = 8; x < 120; x += 18) {
            const lit = Math.random();
            if (lit > 0.45) {
                ctx.fillStyle = lit > 0.86 ? '#00f0ff' : (lit > 0.72 ? '#8b5cf6' : '#1e3a8a');
                ctx.fillRect(x, y, 10, 8);
            }
        }
    }
    const tex = new window.THREE.CanvasTexture(c);
    tex.wrapS = window.THREE.RepeatWrapping;
    tex.wrapT = window.THREE.RepeatWrapping;
    return tex;
}

function createLandmarkGeometry(THREE, shape) {
    switch (shape) {
        case 'octa': return new THREE.OctahedronGeometry(2.8, 0);
        case 'icosa': return new THREE.IcosahedronGeometry(2.6, 0);
        case 'knot': return new THREE.TorusKnotGeometry(1.9, 0.55, 64, 10);
        case 'cube': return new THREE.BoxGeometry(3.4, 3.4, 3.4);
        case 'cone': return new THREE.ConeGeometry(2.6, 5.2, 6);
        default: return new THREE.DodecahedronGeometry(2.5, 0);
    }
}

export function createWorld({ canvas, labelsContainer, initialTheme, onLandmarkClick }) {
    const THREE = window.THREE;
    if (!THREE) {
        throw new Error('Three.js failed to load from CDN.');
    }

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    } catch (err) {
        throw new Error('WebGL could not be initialized on this device.');
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(initialTheme.bg);
    scene.fog = new THREE.FogExp2(initialTheme.bg, 0.0072);

    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.2, 420);

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0x88ccff, 0x0b1020, 0.9);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(initialTheme.primary, 1.05);
    dirLight.position.set(45, 80, 35);
    scene.add(dirLight);

    const secondaryLight = new THREE.PointLight(initialTheme.secondary, 1.6, 170);
    secondaryLight.position.set(-40, 36, -40);
    scene.add(secondaryLight);

    // Ground
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x060a14, roughness: 0.85, metalness: 0.25 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), groundMat);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    // Grid helper (recreated cleanly on theme color change)
    let gridHelper = null;
    function rebuildGrid(primaryHex) {
        if (gridHelper) {
            scene.remove(gridHelper);
            gridHelper.geometry.dispose();
            gridHelper.material.dispose();
        }
        gridHelper = new THREE.GridHelper(320, 64, new THREE.Color(primaryHex), 0x162447);
        gridHelper.position.y = 0.05;
        gridHelper.material.opacity = 0.42;
        gridHelper.material.transparent = true;
        scene.add(gridHelper);
    }
    rebuildGrid(initialTheme.primary);

    // Starfield
    const starGeo = new THREE.BufferGeometry();
    const starCount = 950;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
        starPos[i * 3] = (Math.random() - 0.5) * 340;
        starPos[i * 3 + 1] = 28 + Math.random() * 145;
        starPos[i * 3 + 2] = (Math.random() - 0.5) * 340;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: initialTheme.primary, size: 0.9, transparent: true, opacity: 0.78 });
    scene.add(new THREE.Points(starGeo, starMat));

    // Roads & Central Plaza Ring
    const roadMat = new THREE.MeshBasicMaterial({ color: initialTheme.primary, transparent: true, opacity: 0.2 });
    const plazaRingMat = new THREE.MeshBasicMaterial({ color: initialTheme.primary, side: THREE.DoubleSide, transparent: true, opacity: 0.36 });
    const haloMat = new THREE.MeshBasicMaterial({ color: initialTheme.secondary, transparent: true, opacity: 0.28 });

    LANDMARKS_DEF.forEach(lm => {
        const len = Math.hypot(lm.x, lm.z);
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, len), roadMat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(lm.x / 2, 0.08, lm.z / 2);
        mesh.rotation.z = -Math.atan2(lm.x, lm.z);
        scene.add(mesh);
    });

    const plazaRing = new THREE.Mesh(new THREE.RingGeometry(10, 11.2, 48), plazaRingMat);
    plazaRing.rotation.x = -Math.PI / 2;
    plazaRing.position.y = 0.09;
    scene.add(plazaRing);

    // Floating orbital sky halo above plaza
    const skyHalo = new THREE.Mesh(new THREE.TorusGeometry(34, 0.22, 8, 96), haloMat);
    skyHalo.rotation.x = Math.PI / 2.25;
    skyHalo.position.y = 42;
    scene.add(skyHalo);

    // Procedural Cyberpunk Skyline Towers
    const buildingTex = createBuildingTexture();
    const towerMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: buildingTex,
        emissiveMap: buildingTex,
        emissive: new THREE.Color(0x5588ff),
        emissiveIntensity: 0.42,
        roughness: 0.55,
        metalness: 0.5
    });
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x1e3a8a, transparent: true, opacity: 0.42 });

    for (let i = 0; i < 44; i++) {
        const angle = (i / 44) * Math.PI * 2;
        const radius = 68 + Math.random() * 48;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const h = 16 + Math.random() * 38;
        const w = 4.5 + Math.random() * 6.5;
        const geo = new THREE.BoxGeometry(w, h, w);
        const mesh = new THREE.Mesh(geo, towerMat);
        mesh.position.set(x, h / 2, z);
        scene.add(mesh);

        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat);
        edges.position.copy(mesh.position);
        scene.add(edges);
    }

    // 6 Interactive Portfolio District Landmarks
    const landmarks = [];
    LANDMARKS_DEF.forEach(def => {
        const group = new THREE.Group();
        group.position.set(def.x, 0, def.z);

        const base = new THREE.Mesh(
            new THREE.CylinderGeometry(5.5, 6.4, 1.4, 8),
            new THREE.MeshStandardMaterial({ color: 0x0d172e, metalness: 0.72, roughness: 0.3 })
        );
        base.position.y = 0.7;
        group.add(base);

        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(4.4, 0.16, 12, 36),
            new THREE.MeshBasicMaterial({ color: def.color })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 1.6;
        group.add(ring);

        const core = new THREE.Mesh(
            createLandmarkGeometry(THREE, def.shape),
            new THREE.MeshStandardMaterial({
                color: def.color,
                emissive: def.color,
                emissiveIntensity: 0.48,
                wireframe: true
            })
        );
        core.position.y = 6.2;
        group.add(core);

        const beam = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.65, 30, 12, 1, true),
            new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.15, side: THREE.DoubleSide })
        );
        beam.position.y = 15;
        group.add(beam);

        scene.add(group);

        const labelEl = document.createElement('button');
        labelEl.type = 'button';
        labelEl.className = 'world-label';
        labelEl.innerHTML = `<span class="world-label-badge">
            <span class="world-label-dot" style="background:${def.hex};box-shadow:0 0 8px ${def.hex}"></span>
            <span class="world-label-key">${escapeHtml(def.hotkey)}</span>
            <span class="world-label-name">${escapeHtml(def.name)}</span>
            <span class="dist-txt">0m</span>
        </span>`;

        const lmObj = { ...def, group, core, ring, labelEl, hitCenterY: 5.5, hitRadius: 7.2 };
        labelEl.addEventListener('click', (e) => {
            e.stopPropagation();
            if (onLandmarkClick) onLandmarkClick(lmObj);
        });
        labelsContainer.appendChild(labelEl);
        landmarks.push(lmObj);
    });

    // Hover-Mech Player Avatar
    const playerGroup = new THREE.Group();
    const playerBody = new THREE.Group();
    playerGroup.add(playerBody);
    scene.add(playerGroup);

    const torso = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 2.0, 1.3),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.82, roughness: 0.22 })
    );
    torso.position.y = 2.4;
    playerBody.add(torso);

    const visorMat = new THREE.MeshBasicMaterial({ color: initialTheme.primary });
    const visor = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.44, 0.26), visorMat);
    visor.position.set(0, 2.95, -0.62);
    playerBody.add(visor);

    const cannonGeo = new THREE.CylinderGeometry(0.16, 0.2, 1.55, 8);
    const cannonMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        emissive: new THREE.Color(initialTheme.primary),
        emissiveIntensity: 0.4
    });
    const leftCannon = new THREE.Mesh(cannonGeo, cannonMat);
    leftCannon.rotation.x = Math.PI / 2;
    leftCannon.position.set(-1.05, 2.75, -0.45);
    const rightCannon = leftCannon.clone();
    rightCannon.position.x = 1.05;
    playerBody.add(leftCannon, rightCannon);

    // Local-space muzzle markers (fixes beams drifting sideways when rotated!)
    const leftMuzzle = new THREE.Object3D();
    leftMuzzle.position.set(-1.05, 2.75, -1.25);
    const rightMuzzle = new THREE.Object3D();
    rightMuzzle.position.set(1.05, 2.75, -1.25);
    playerBody.add(leftMuzzle, rightMuzzle);

    const hoverRingMat = new THREE.MeshBasicMaterial({ color: initialTheme.primary });
    const hoverRing = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.12, 10, 28), hoverRingMat);
    hoverRing.rotation.x = Math.PI / 2;
    hoverRing.position.y = 0.72;
    playerBody.add(hoverRing);

    const playerLight = new THREE.PointLight(initialTheme.primary, 1.25, 20);
    playerLight.position.set(0, 3.0, 0);
    playerBody.add(playerLight);

    // Reusable vector for projections
    const projVec = new THREE.Vector3();

    function projectToScreen(vec3) {
        projVec.copy(vec3).project(camera);
        return {
            x: (projVec.x * 0.5 + 0.5) * window.innerWidth,
            y: (-projVec.y * 0.5 + 0.5) * window.innerHeight,
            visible: projVec.z >= -1 && projVec.z <= 1
        };
    }

    function getMuzzlePositions(outLeft, outRight) {
        playerGroup.updateMatrixWorld(true);
        leftMuzzle.getWorldPosition(outLeft);
        rightMuzzle.getWorldPosition(outRight);
    }

    function syncTheme(theme) {
        scene.background.set(theme.bg);
        scene.fog.color.set(theme.bg);
        dirLight.color.set(theme.primary);
        secondaryLight.color.set(theme.secondary);
        starMat.color.set(theme.primary);
        roadMat.color.set(theme.primary);
        plazaRingMat.color.set(theme.primary);
        haloMat.color.set(theme.secondary);
        visorMat.color.set(theme.primary);
        hoverRingMat.color.set(theme.primary);
        cannonMat.emissive.set(theme.primary);
        playerLight.color.set(theme.primary);
        rebuildGrid(theme.primary);
    }

    function resize() {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }

    function updateAtmosphere(dt, now, isMoving) {
        skyHalo.rotation.z += dt * 0.08;
        playerBody.position.y = Math.sin(now * 0.0045) * (isMoving ? 0.14 : 0.22);
        hoverRing.rotation.z += dt * (isMoving ? 3.2 : 1.4);
    }

    return {
        THREE,
        scene,
        camera,
        renderer,
        landmarks,
        playerGroup,
        playerBody,
        projectToScreen,
        getMuzzlePositions,
        syncTheme,
        resize,
        updateAtmosphere
    };
}
