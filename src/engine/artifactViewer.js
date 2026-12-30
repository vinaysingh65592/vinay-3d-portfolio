export function createArtifactViewer(canvas) {
    const THREE = window.THREE;
    if (!canvas || !THREE) {
        return { build() {}, render() {}, dispose() {} };
    }

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch (_) {
        return { build() {}, render() {}, dispose() {} };
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 2, 0.1, 100);
    camera.position.set(0, 1.4, 5.5);

    scene.add(new THREE.AmbientLight(0xffffff, 0.92));
    const pointLight = new THREE.PointLight(0x00f0ff, 2.0, 22);
    pointLight.position.set(4, 5, 5);
    scene.add(pointLight);

    let group = new THREE.Group();
    scene.add(group);
    let lastW = 0;
    let lastH = 0;

    function disposeGroup(target) {
        const geos = new Set();
        const mats = new Set();
        target.traverse(child => {
            if (child.geometry) geos.add(child.geometry);
            if (child.material) {
                if (Array.isArray(child.material)) child.material.forEach(m => mats.add(m));
                else mats.add(child.material);
            }
        });
        geos.forEach(g => g.dispose());
        mats.forEach(m => m.dispose());
    }

    function build(kind, hexColor = '#00f0ff') {
        scene.remove(group);
        disposeGroup(group);
        group = new THREE.Group();

        const color = new THREE.Color(hexColor);
        pointLight.color.copy(color);

        const solidMat = new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.45,
            metalness: 0.6,
            roughness: 0.25
        });
        const wireMat = new THREE.MeshBasicMaterial({ color, wireframe: true });

        if (kind === 'cubes') {
            const boxGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
            for (let x = -1; x <= 1; x++) {
                for (let y = -1; y <= 1; y++) {
                    const c = new THREE.Mesh(boxGeo, (x + y) % 2 === 0 ? solidMat : wireMat);
                    c.position.set(x * 0.9, y * 0.9, 0);
                    group.add(c);
                }
            }
        } else if (kind === 'ring') {
            group.add(new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.22, 16, 48), solidMat));
            group.add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 0.15), wireMat));
        } else if (kind === 'helix') {
            const sphereGeo = new THREE.SphereGeometry(0.18, 12, 12);
            for (let i = 0; i < 14; i++) {
                const a = i * 0.55;
                const s1 = new THREE.Mesh(sphereGeo, solidMat);
                s1.position.set(Math.cos(a) * 1.1, (i - 6.5) * 0.25, Math.sin(a) * 1.1);
                const s2 = new THREE.Mesh(sphereGeo, wireMat);
                s2.position.set(-s1.position.x, s1.position.y, -s1.position.z);
                group.add(s1, s2);
            }
        } else if (kind === 'orbital') {
            group.add(new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 20), wireMat));
            const r = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.08, 8, 40), solidMat);
            r.rotation.x = Math.PI / 3;
            group.add(r);
        } else if (kind === 'skills') {
            group.add(new THREE.Mesh(new THREE.TorusKnotGeometry(1.05, 0.28, 64, 10), wireMat));
        } else if (kind === 'timeline') {
            for (let i = 0; i < 5; i++) {
                const r = new THREE.Mesh(new THREE.TorusGeometry(0.6 + i * 0.28, 0.06, 8, 32), solidMat);
                r.position.z = (i - 2) * 0.55;
                group.add(r);
            }
        } else if (kind === 'contact') {
            group.add(new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.8, 8, 1, true), wireMat));
            group.add(new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), solidMat));
        } else {
            group.add(new THREE.Mesh(new THREE.OctahedronGeometry(1.45, 0), wireMat));
            group.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 0), solidMat));
        }

        scene.add(group);
    }

    function render(dt) {
        const rect = canvas.getBoundingClientRect();
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        if (w > 0 && h > 0 && (w !== lastW || h !== lastH)) {
            lastW = w;
            lastH = h;
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        }
        group.rotation.y += dt * 0.9;
        group.rotation.x += dt * 0.3;
        renderer.render(scene, camera);
    }

    function dispose() {
        disposeGroup(group);
        renderer.dispose();
    }

    return { build, render, dispose };
}
