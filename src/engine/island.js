import { ISLAND_RADIUS, LIGHTING_PRESETS, RAMPS_DEF, STARS_DEF, ZONES_DEF } from '../config/defaultData.js';
import {
    createBillboardTexture,
    createGroundTexture,
    createHintDecalTexture,
    createLetterTexture,
    createRoadTexture,
    createZonePadTexture
} from './textures.js';

function createPineTree(THREE, scale = 1) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.42, 1.8, 6),
        new THREE.MeshStandardMaterial({ color: 0x8b5a3c, roughness: 0.9 })
    );
    trunk.position.y = 0.9;
    trunk.castShadow = true;
    g.add(trunk);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b9d5d, roughness: 0.85, flatShading: true });
    const leafTopMat = new THREE.MeshStandardMaterial({ color: 0x4fb870, roughness: 0.82, flatShading: true });

    const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.7, 7), leafMat);
    c1.position.y = 2.6;
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.2, 7), leafTopMat);
    c2.position.y = 4.0;
    c2.castShadow = true;
    const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.7, 7), leafTopMat);
    c3.position.y = 5.2;
    c3.castShadow = true;
    g.add(c1, c2, c3);

    g.scale.setScalar(scale);
    return g;
}

function createCloud(THREE) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
    const parts = [
        [0, 0, 0, 2.2],
        [1.9, -0.3, 0.4, 1.6],
        [-1.8, -0.35, -0.3, 1.7],
        [0.4, 0.8, -0.4, 1.4]
    ];
    parts.forEach(([x, y, z, r]) => {
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mat);
        m.position.set(x, y, z);
        g.add(m);
    });
    return g;
}

function createRampMesh(THREE, ramp) {
    const g = new THREE.Group();
    g.position.set(ramp.x, 0, ramp.z);
    g.rotation.y = ramp.yaw;

    // Wedge shape running along local Z: low at +l/2, high at -l/2
    const shape = new THREE.Shape();
    shape.moveTo(-ramp.l / 2, 0);
    shape.lineTo(ramp.l / 2, 0);
    shape.lineTo(ramp.l / 2, ramp.maxH);
    shape.closePath();

    const extrude = new THREE.ExtrudeGeometry(shape, { depth: ramp.w, bevelEnabled: false });
    // Center width on X, orient so shape X=+l/2 maps to local -Z (high lip!)
    extrude.translate(0, 0, -ramp.w / 2);
    extrude.rotateY(Math.PI / 2);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.78 });
    const wedge = new THREE.Mesh(extrude, woodMat);
    wedge.castShadow = true;
    wedge.receiveShadow = true;
    g.add(wedge);

    // Side guard stripes
    const railLen = Math.hypot(ramp.l, ramp.maxH);
    const slopeAngle = Math.atan2(ramp.maxH, ramp.l);
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xff5e3a, roughness: 0.5 });
    [-ramp.w / 2 + 0.14, ramp.w / 2 - 0.14].forEach(sx => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, railLen), stripeMat);
        rail.position.set(sx, ramp.maxH / 2 + 0.12, 0);
        rail.rotation.x = slopeAngle;
        g.add(rail);
    });

    return g;
}

export function createIslandWorld({ canvas, initialData, initialLighting = 'day' }) {
    const THREE = window.THREE;
    if (!THREE) {
        throw new Error('Three.js failed to load from CDN.');
    }

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    } catch (_) {
        throw new Error('WebGL could not be initialized on this device.');
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.5, 420);

    // Lights
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x7cb35b, 0.85);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff5dc, 1.15);
    sunLight.position.set(38, 56, 32);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 160;
    const sc = 62;
    sunLight.shadow.camera.left = -sc;
    sunLight.shadow.camera.right = sc;
    sunLight.shadow.camera.top = sc;
    sunLight.shadow.camera.bottom = -sc;
    sunLight.shadow.bias = -0.0006;
    scene.add(sunLight);

    // Ocean plane
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x22b3c7, roughness: 0.25, metalness: 0.12 });
    const ocean = new THREE.Mesh(new THREE.CircleGeometry(280, 48), waterMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -2.2;
    scene.add(ocean);

    // Foam ring around island
    const foamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.58 });
    const foam = new THREE.Mesh(new THREE.RingGeometry(ISLAND_RADIUS + 4.5, ISLAND_RADIUS + 6.5, 64), foamMat);
    foam.rotation.x = -Math.PI / 2;
    foam.position.y = -2.05;
    scene.add(foam);

    // Sandy beach slab
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xf0d79e, roughness: 0.92 });
    const beach = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND_RADIUS + 5.2, ISLAND_RADIUS + 7.2, 2.2, 48), sandMat);
    beach.position.y = -1.2;
    beach.receiveShadow = true;
    scene.add(beach);

    // Lush grass island plateau (neutral grain texture tinted accurately by lighting preset)
    const grassTex = createGroundTexture(THREE, '#f4f7f2');
    const grassMat = new THREE.MeshStandardMaterial({ color: LIGHTING_PRESETS.day.grass, map: grassTex, roughness: 0.94 });
    const islandTop = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND_RADIUS, ISLAND_RADIUS + 1.4, 1.0, 48), grassMat);
    islandTop.position.y = -0.5;
    islandTop.receiveShadow = true;
    scene.add(islandTop);

    // Cobblestone road loop + spokes
    const roadTex = createRoadTexture(THREE);
    const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 });
    const ringRoad = new THREE.Mesh(new THREE.RingGeometry(15.5, 22.5, 56), roadMat);
    ringRoad.rotation.x = -Math.PI / 2;
    ringRoad.position.y = 0.03;
    ringRoad.receiveShadow = true;
    scene.add(ringRoad);

    // Dashed centerline ring
    const dashGeo = new THREE.BoxGeometry(0.32, 0.04, 1.9);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xfff8ed, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const d = new THREE.Mesh(dashGeo, dashMat);
        d.position.set(Math.cos(a) * 19, 0.04, Math.sin(a) * 19);
        d.rotation.y = -a;
        scene.add(d);
    }

    // Center plaza & painted control decal
    const plaza = new THREE.Mesh(
        new THREE.CircleGeometry(10.5, 36),
        new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: 0.9 })
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0.025;
    plaza.receiveShadow = true;
    scene.add(plaza);

    const hintDecal = new THREE.Mesh(
        new THREE.PlaneGeometry(11.5, 5.75),
        new THREE.MeshBasicMaterial({ map: createHintDecalTexture(THREE), transparent: true })
    );
    hintDecal.rotation.x = -Math.PI / 2;
    hintDecal.position.set(0, 0.05, 8.2);
    scene.add(hintDecal);

    // Spokes to Contact Lighthouse
    const spoke = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 16), roadMat);
    spoke.rotation.x = -Math.PI / 2;
    spoke.position.set(0, 0.032, -26);
    spoke.receiveShadow = true;
    scene.add(spoke);

    // Static colliders for car bounce ({ x, z, r })
    const staticColliders = [];

    // Clouds drifting overhead
    const clouds = [];
    for (let i = 0; i < 9; i++) {
        const cl = createCloud(THREE);
        cl.position.set(
            (Math.random() - 0.5) * 120,
            24 + Math.random() * 14,
            (Math.random() - 0.5) * 120
        );
        cl.scale.setScalar(0.8 + Math.random() * 0.7);
        cl.userData.speed = 0.8 + Math.random() * 1.1;
        scene.add(cl);
        clouds.push(cl);
    }

    // Pine trees around perimeter
    const treePositions = [
        [-45, -16], [-42, -30], [-36, -38], [-16, -44], [18, -43], [34, -36],
        [44, -22], [46, -6], [46, 16], [40, 32], [28, 42], [12, 46],
        [-10, 46], [-28, 42], [-42, 30], [-47, 12], [-46, -2], [-34, 8],
        [32, -16], [-2, -48], [6, -47]
    ];
    treePositions.forEach(([x, z], i) => {
        const t = createPineTree(THREE, 0.85 + (i % 4) * 0.16);
        t.position.set(x, 0, z);
        t.rotation.y = i * 1.2;
        scene.add(t);
        staticColliders.push({ x, z, r: 1.15 });
    });

    // Ramps
    RAMPS_DEF.forEach(r => scene.add(createRampMesh(THREE, r)));

    // Bowling Alley Wooden Lane (near Skills zone)
    const bowlingLane = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 0.08, 16),
        new THREE.MeshStandardMaterial({ color: 0xe9c48b, roughness: 0.45 })
    );
    bowlingLane.position.set(-31, 0.04, 21);
    bowlingLane.receiveShadow = true;
    scene.add(bowlingLane);

    // Night-time street lamps
    const lampBulbs = [];
    const lampPositions = [[-13, -13], [13, -13], [-13, 13], [13, 13], [0, -25]];
    lampPositions.forEach(([lx, lz]) => {
        const pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.12, 0.16, 4.6, 6),
            new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
        );
        pole.position.set(lx, 2.3, lz);
        pole.castShadow = true;
        const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff7c2 });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), bulbMat);
        bulb.position.set(lx, 4.75, lz);
        const pt = new THREE.PointLight(0xffdf8c, 0, 18);
        pt.position.set(lx, 4.5, lz);
        scene.add(pole, bulb, pt);
        lampBulbs.push(pt);
    });

    /* ---------- 5 Interactive Portfolio Districts ---------- */
    const zones = [];
    const clickableMeshes = [];
    let beaconLight = null;
    let lighthouseSpinner = null;

    function addZonePad(def, sub = 'DRIVE OR PRESS E') {
        const padTex = createZonePadTexture(THREE, def.name.split(' ')[0], sub, def.color);
        const pad = new THREE.Mesh(
            new THREE.PlaneGeometry(7.2, 7.2),
            new THREE.MeshBasicMaterial({ map: padTex, transparent: true })
        );
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(def.padX, 0.06, def.padZ);
        pad.userData.zoneId = def.id;
        scene.add(pad);
        clickableMeshes.push(pad);
        return pad;
    }

    // 1. ABOUT GARAGE
    {
        const def = ZONES_DEF.find(z => z.id === 'about');
        const g = new THREE.Group();
        g.position.set(def.x, 0, def.z);
        g.rotation.y = Math.PI / 4;
        const wall = new THREE.Mesh(
            new THREE.BoxGeometry(9, 5.2, 6.5),
            new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: 0.72 })
        );
        wall.position.y = 2.6;
        wall.castShadow = true;
        wall.receiveShadow = true;
        const roof = new THREE.Mesh(
            new THREE.BoxGeometry(10.2, 1.0, 7.8),
            new THREE.MeshStandardMaterial({ color: def.hex, roughness: 0.55 })
        );
        roof.position.y = 5.6;
        roof.castShadow = true;
        const door = new THREE.Mesh(
            new THREE.BoxGeometry(4.8, 3.3, 0.2),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
        );
        door.position.set(0, 1.65, 3.26);
        g.add(wall, roof, door);
        scene.add(g);
        staticColliders.push({ x: def.x, z: def.z, r: 5.0 });
        const pad = addZonePad(def, 'ABOUT VINAY');
        zones.push({ ...def, pad });
    }

    // 2. PROJECTS DECK & 4 Dynamic Billboards
    const billboardGroup = new THREE.Group();
    scene.add(billboardGroup);
    let billboardMats = [];

    function rebuildProjectBillboards(projects) {
        while (billboardGroup.children.length) {
            const child = billboardGroup.children.pop();
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (child.material.map) child.material.map.dispose();
                child.material.dispose();
            }
        }
        // Remove old billboard clickable meshes
        for (let i = clickableMeshes.length - 1; i >= 0; i--) {
            if (clickableMeshes[i].userData.projectIndex !== undefined) {
                clickableMeshes.splice(i, 1);
            }
        }
        billboardMats = [];

        const list = (projects || []).slice(0, 4);
        const startX = 14;
        const spacing = 7.4;
        list.forEach((pr, idx) => {
            const bx = startX + idx * spacing - ((list.length - 1) * spacing) / 2 + 8;
            const bz = -20 - (idx % 2) * 3.5;

            const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 });
            const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.6, 8), postMat);
            postL.position.set(bx - 2.3, 2.3, bz);
            postL.castShadow = true;
            const postR = postL.clone();
            postR.position.x = bx + 2.3;
            billboardGroup.add(postL, postR);

            const tex = createBillboardTexture(THREE, pr);
            const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
            billboardMats.push(mat);

            const board = new THREE.Mesh(new THREE.BoxGeometry(6.4, 4.0, 0.3), mat);
            board.position.set(bx, 4.3, bz);
            board.rotation.y = -0.35;
            board.castShadow = true;
            board.userData.zoneId = 'projects';
            board.userData.projectIndex = idx;
            billboardGroup.add(board);
            clickableMeshes.push(board);
        });
    }

    {
        const def = ZONES_DEF.find(z => z.id === 'projects');
        const deck = new THREE.Mesh(
            new THREE.BoxGeometry(26, 0.28, 12),
            new THREE.MeshStandardMaterial({ color: 0xc9965b, roughness: 0.85 })
        );
        deck.position.set(def.x + 2, 0.14, def.z);
        deck.rotation.y = -0.18;
        deck.receiveShadow = true;
        scene.add(deck);
        rebuildProjectBillboards(initialData.projects);
        const pad = addZonePad(def, '4 PROJECTS');
        zones.push({ ...def, pad });
    }

    // 3. SKILLS & BOWLING YARD
    {
        const def = ZONES_DEF.find(z => z.id === 'skills');
        const arch = new THREE.Group();
        arch.position.set(def.x, 0, def.z);
        const pMat = new THREE.MeshStandardMaterial({ color: def.hex, roughness: 0.5 });
        const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6, 0.9), pMat);
        pillarL.position.set(-4.2, 3, 0);
        pillarL.castShadow = true;
        const pillarR = pillarL.clone();
        pillarR.position.x = 4.2;
        const beam = new THREE.Mesh(new THREE.BoxGeometry(10.2, 1.0, 1.1), new THREE.MeshStandardMaterial({ color: 0xfff8ed, roughness: 0.6 }));
        beam.position.y = 6.2;
        beam.castShadow = true;
        arch.add(pillarL, pillarR, beam);
        scene.add(arch);
        const pad = addZonePad(def, 'TECH & PINS');
        zones.push({ ...def, pad });
    }

    // 4. TIMELINE TOWER
    {
        const def = ZONES_DEF.find(z => z.id === 'timeline');
        const tGroup = new THREE.Group();
        tGroup.position.set(def.x, 0, def.z);
        const tierColors = [0xfff3e0, 0xfcd34d, 0xf59e0b, 0x0ea5e9];
        tierColors.forEach((col, i) => {
            const box = new THREE.Mesh(
                new THREE.BoxGeometry(6.2 - i * 1.1, 2.2, 6.2 - i * 1.1),
                new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 })
            );
            box.position.y = 1.1 + i * 2.2;
            box.castShadow = true;
            box.receiveShadow = true;
            tGroup.add(box);
        });
        const flag = new THREE.Mesh(
            new THREE.ConeGeometry(1.1, 2.4, 4),
            new THREE.MeshStandardMaterial({ color: 0xff5e3a, roughness: 0.4 })
        );
        flag.position.y = 10.2;
        tGroup.add(flag);
        scene.add(tGroup);
        staticColliders.push({ x: def.x, z: def.z, r: 3.8 });
        const pad = addZonePad(def, 'MY JOURNEY');
        zones.push({ ...def, pad });
    }

    // 5. CONTACT LIGHTHOUSE
    {
        const def = ZONES_DEF.find(z => z.id === 'contact');
        const lh = new THREE.Group();
        lh.position.set(def.x, 0, def.z);
        for (let i = 0; i < 5; i++) {
            const stripe = new THREE.Mesh(
                new THREE.CylinderGeometry(2.6 - i * 0.25, 2.85 - i * 0.25, 2.4, 12),
                new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xff5e3a : 0xfff8ed, roughness: 0.62 })
            );
            stripe.position.y = 1.2 + i * 2.4;
            stripe.castShadow = true;
            lh.add(stripe);
        }
        const cap = new THREE.Mesh(
            new THREE.ConeGeometry(1.9, 2.2, 12),
            new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.45 })
        );
        cap.position.y = 14.3;
        lh.add(cap);

        lighthouseSpinner = new THREE.Group();
        lighthouseSpinner.position.y = 12.6;
        const lampCore = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        beaconLight = new THREE.PointLight(0xfef08a, 0.5, 36);
        lighthouseSpinner.add(lampCore, beaconLight);
        lh.add(lighthouseSpinner);

        scene.add(lh);
        staticColliders.push({ x: def.x, z: def.z, r: 3.4 });
        const pad = addZonePad(def, 'SAY HELLO');
        zones.push({ ...def, pad });
    }

    /* ---------- Knockable Toy Props ---------- */
    const props = [];

    function registerProp({ mesh, x, y, z, r, h, kind, isPin = false }) {
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);
        props.push({
            mesh,
            kind,
            isPin,
            knocked: false,
            home: { x, y, z, rx: 0, ry: mesh.rotation.y, rz: 0 },
            x, y, z,
            vx: 0, vy: 0, vz: 0,
            rx: 0, ry: mesh.rotation.y, rz: 0,
            vrx: 0, vrz: 0,
            r,
            h
        });
    }

    // Giant knockable "VINAY" toy letter blocks near spawn
    const letters = 'VINAY';
    const blockColors = ['#ff5e3a', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6'];
    letters.split('').forEach((ch, idx) => {
        const tex = createLetterTexture(THREE, ch, blockColors[idx % blockColors.length]);
        const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.1, 2.1), mat);
        registerProp({
            mesh,
            x: (idx - 2) * 2.65,
            y: 1.05,
            z: -7.2,
            r: 1.15,
            h: 2.1,
            kind: 'block'
        });
    });

    // 10-Pin Bowling Alley Triangle (near Skills)
    const pinGeo = new THREE.CylinderGeometry(0.18, 0.34, 1.55, 10);
    const pinMat = new THREE.MeshStandardMaterial({ color: 0xfff8ed, roughness: 0.42 });
    const pinStripeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    let rowCount = 0;
    for (let row = 0; row < 4; row++) {
        for (let col = 0; col <= row; col++) {
            const g = new THREE.Group();
            const body = new THREE.Mesh(pinGeo, pinMat);
            const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.22, 10), pinStripeMat);
            band.position.y = 0.28;
            g.add(body, band);
            registerProp({
                mesh: g,
                x: -31 + (col - row / 2) * 1.15,
                y: 0.78,
                z: 24 + row * 1.15,
                r: 0.45,
                h: 1.55,
                kind: 'pin',
                isPin: true
            });
            rowCount++;
        }
    }

    // Colorful stacked toy brick pyramid near center-right
    const brickPalette = [0xff5e3a, 0x0ea5e9, 0x10b981, 0xfbbf24];
    for (let lvl = 0; lvl < 3; lvl++) {
        const count = 3 - lvl;
        for (let i = 0; i < count; i++) {
            const m = new THREE.Mesh(
                new THREE.BoxGeometry(1.3, 1.3, 1.3),
                new THREE.MeshStandardMaterial({ color: brickPalette[(lvl + i) % brickPalette.length], roughness: 0.48 })
            );
            registerProp({
                mesh: m,
                x: 11 + (i - (count - 1) / 2) * 1.42,
                y: 0.65 + lvl * 1.32,
                z: 10,
                r: 0.75,
                h: 1.3,
                kind: 'brick'
            });
        }
    }

    // Traffic Cones lining the ramp approaches
    const coneGeo = new THREE.ConeGeometry(0.42, 1.15, 8);
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
    [[9, 24.5], [9, 31.5], [30, 8.5], [38, 8.5]].forEach(([cx, cz]) => {
        const m = new THREE.Mesh(coneGeo, coneMat);
        registerProp({ mesh: m, x: cx, y: 0.58, z: cz, r: 0.48, h: 1.15, kind: 'cone' });
    });

    // Giant bouncy beach / soccer ball
    const ball = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.65, 1),
        new THREE.MeshStandardMaterial({ color: 0xfff8ed, emissive: 0x0ea5e9, emissiveIntensity: 0.08, flatShading: true, roughness: 0.38 })
    );
    registerProp({ mesh: ball, x: -9, y: 1.65, z: 3, r: 1.65, h: 3.3, kind: 'ball' });

    // 6 Collectible Golden Stars
    const starGeo = new THREE.OctahedronGeometry(0.85, 0);
    const starMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.55, metalness: 0.4, roughness: 0.25 });
    const stars = STARS_DEF.map(s => {
        const m = new THREE.Mesh(starGeo, starMat);
        m.position.set(s.x, s.y, s.z);
        m.castShadow = true;
        scene.add(m);
        return { mesh: m, baseY: s.y, collected: false, x: s.x, y: s.y, z: s.z };
    });

    // Lighting / Quality controls
    let currentLighting = initialLighting;
    function setLighting(key) {
        const p = LIGHTING_PRESETS[key] || LIGHTING_PRESETS.day;
        currentLighting = key;
        scene.background = new THREE.Color(p.sky);
        scene.fog = new THREE.FogExp2(p.fog, p.fogDensity);
        hemiLight.color.setHex(p.hemiSky);
        hemiLight.groundColor.setHex(p.hemiGround);
        hemiLight.intensity = p.hemiIntensity;
        sunLight.color.setHex(p.sunColor);
        sunLight.intensity = p.sunIntensity;
        sunLight.position.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]);
        waterMat.color.set(p.water);
        sandMat.color.set(p.sand);
        grassMat.color.set(p.grass);
        lampBulbs.forEach(pt => { pt.intensity = p.ambientLights ? 1.5 : 0; });
        if (beaconLight) beaconLight.intensity = p.ambientLights ? 2.4 : 0.45;
        return p;
    }
    setLighting(initialLighting);

    function setQuality(high) {
        renderer.setPixelRatio(high ? Math.min(window.devicePixelRatio || 1, 2) : 1);
        renderer.shadowMap.enabled = high;
        sunLight.castShadow = high;
        scene.traverse(obj => {
            if (obj.material) {
                if (Array.isArray(obj.material)) obj.material.forEach(m => { m.needsUpdate = true; });
                else obj.material.needsUpdate = true;
            }
        });
        renderer.setSize(window.innerWidth, window.innerHeight);
    }

    function updateEnvironment(dt, now) {
        clouds.forEach(cl => {
            cl.position.x += cl.userData.speed * dt;
            if (cl.position.x > 74) cl.position.x = -74;
        });
        if (lighthouseSpinner) lighthouseSpinner.rotation.y += dt * 1.4;
        foam.scale.setScalar(1 + Math.sin(now * 0.002) * 0.012);

        stars.forEach((st, idx) => {
            if (!st.collected) {
                st.mesh.rotation.y += dt * 2.1;
                st.mesh.position.y = st.baseY + Math.sin(now * 0.004 + idx) * 0.35;
            }
        });
    }

    function resize() {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }

    return {
        THREE,
        scene,
        camera,
        renderer,
        zones,
        ramps: RAMPS_DEF,
        staticColliders,
        props,
        stars,
        clickableMeshes,
        rebuildProjectBillboards,
        setLighting,
        getLighting: () => currentLighting,
        setQuality,
        updateEnvironment,
        resize
    };
}
