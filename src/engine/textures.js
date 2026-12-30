function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

export function createZonePadTexture(THREE, label, sublabel, accent = '#ff5e3a') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.clearRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(255, 250, 240, 0.88)';
    roundRect(ctx, 22, 22, 468, 468, 72);
    ctx.fill();

    ctx.lineWidth = 22;
    ctx.strokeStyle = accent;
    roundRect(ctx, 34, 34, 444, 444, 62);
    ctx.stroke();

    ctx.setLineDash([28, 18]);
    ctx.lineWidth = 7;
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.45;
    roundRect(ctx, 64, 64, 384, 384, 44);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#1f2937';
    ctx.font = '800 50px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.toUpperCase(), 256, 232, 370);

    ctx.fillStyle = accent;
    ctx.font = '700 28px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText(sublabel.toUpperCase(), 256, 304, 360);

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
}

export function createBillboardTexture(THREE, project) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const ctx = c.getContext('2d');
    const accent = project.color || '#0ea5e9';

    ctx.fillStyle = '#fffdf8';
    roundRect(ctx, 0, 0, 512, 320, 28);
    ctx.fill();

    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 512, 68);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText((project.category || 'PROJECT').toUpperCase(), 28, 34, 456);

    ctx.fillStyle = '#1e293b';
    ctx.font = '800 32px "Space Grotesk", system-ui, sans-serif';
    const words = String(project.title || 'Project').split(' ');
    let line = '';
    let y = 118;
    for (let i = 0; i < words.length; i++) {
        const test = line ? `${line} ${words[i]}` : words[i];
        if (ctx.measureText(test).width > 450 && line) {
            ctx.fillText(line, 28, y);
            line = words[i];
            y += 38;
        } else {
            line = test;
        }
    }
    if (line && y < 220) ctx.fillText(line, 28, y);

    const techs = (project.tech || []).slice(0, 4);
    let tx = 28;
    ctx.font = '700 18px "Inter", system-ui, sans-serif';
    techs.forEach(t => {
        const tw = ctx.measureText(t).width + 24;
        if (tx + tw > 484) return;
        ctx.fillStyle = '#e2e8f0';
        roundRect(ctx, tx, 232, tw, 36, 10);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillText(t, tx + 12, 251);
        tx += tw + 10;
    });

    ctx.fillStyle = accent;
    ctx.font = '800 18px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('CLICK OR DRIVE TO OPEN →', 484, 294);

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
}

export function createLetterTexture(THREE, letter, bgColor) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 118, 118);

    ctx.fillStyle = '#fffdf8';
    ctx.font = '900 76px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 64, 68);

    return new THREE.CanvasTexture(c);
}

export function createRoadTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#535b6d';
    ctx.fillRect(0, 0, 128, 128);

    // Subtle asphalt speckles
    for (let i = 0; i < 160; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(Math.random() * 128, Math.random() * 128, 3, 3);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 8);
    return tex;
}

export function createHintDecalTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 256);

    ctx.fillStyle = 'rgba(255, 253, 246, 0.72)';
    roundRect(ctx, 20, 20, 472, 216, 40);
    ctx.fill();

    ctx.fillStyle = '#1f2937';
    ctx.font = '800 32px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DRIVE & EXPLORE', 256, 86);

    ctx.fillStyle = '#ff5e3a';
    ctx.font = '700 24px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText('WASD / ARROWS  •  SHIFT BOOST', 256, 138);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillText('SPACE JUMP  •  H HONK  •  R RESPAWN', 256, 184);

    return new THREE.CanvasTexture(c);
}

export function createGroundTexture(THREE, baseHex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 420; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
        const s = 3 + Math.random() * 5;
        ctx.fillRect(Math.random() * 256, Math.random() * 256, s, s);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 10);
    return tex;
}
