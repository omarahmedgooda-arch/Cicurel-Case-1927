// materials.js - materials for the 1927 rooms.
// Some textures are photos (assets/textures), others are DRAWN with a <canvas> here
// (wallpaper, rugs, fabric). Drawing them in code keeps the game small and needs no licence.
import * as THREE from 'three';

const loader = new THREE.TextureLoader();
const cache = new Map();

// Load a photo texture once and reuse it (repeat = how many times it tiles)
function photo(file, repeat = 1, isColor = true) {
    const key = `${file}-${repeat}`;
    if (!cache.has(key)) {
        const texture = loader.load(`assets/textures/${file}`);
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(repeat, repeat);
        texture.anisotropy = 4;
        if (isColor) texture.colorSpace = THREE.SRGBColorSpace;
        cache.set(key, texture);
    }
    return cache.get(key);
}

// Make a texture by drawing on a canvas: draw(ctx, size) does the painting
function drawn(key, size, draw, repeat = 1) {
    if (!cache.has(key)) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        draw(canvas.getContext('2d'), size);
        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        cache.set(key, texture);
    }
    const texture = cache.get(key).clone();
    texture.repeat.set(repeat, repeat);
    return texture;
}

// Old damask wallpaper: repeating diamond + flower shapes on a dark green/red base
function damask(ctx, size, base, ink) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = size / 128;
    const half = size / 2;
    for (const [x, y] of [[half, half], [0, 0], [size, 0], [0, size], [size, size]]) {
        ctx.beginPath();
        ctx.ellipse(x, y, size / 6, size / 4, 0, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.ellipse(x + Math.cos(a) * size / 10, y + Math.sin(a) * size / 7, size / 40, size / 18, a, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    // stains and age: random soft dark spots
    for (let i = 0; i < 40; i++) {
        ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`;
        ctx.beginPath();
        ctx.arc(Math.random() * size, Math.random() * size, Math.random() * size / 6, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Persian-style rug: border bands + central medallion
function rug(ctx, size) {
    const colors = ['#6e1a1a', '#1f2d4a', '#b08d57', '#e8d9b5'];
    ctx.fillStyle = colors[0];
    ctx.fillRect(0, 0, size, size);
    for (let band = 0; band < 4; band++) {
        ctx.strokeStyle = colors[(band + 1) % colors.length];
        ctx.lineWidth = size / 40;
        const m = size * (0.04 + band * 0.05);
        ctx.strokeRect(m, m, size - 2 * m, size - 2 * m);
    }
    ctx.translate(size / 2, size / 2);
    for (let ring = 5; ring > 0; ring--) {
        ctx.fillStyle = colors[ring % colors.length];
        ctx.beginPath();
        for (let i = 0; i <= 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            const r = (ring / 5) * size * 0.28 * (i % 2 ? 0.75 : 1);
            ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.fill();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // wool fibres
    for (let i = 0; i < 4000; i++) {
        ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
        ctx.fillRect(Math.random() * size, Math.random() * size, 1, 3);
    }
}

// Rough lime plaster for simple walls and ceilings
function plaster(ctx, size, base) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 3000; i++) {
        const shade = Math.random() > 0.5 ? 255 : 0;
        ctx.fillStyle = `rgba(${shade},${shade},${shade},${Math.random() * 0.05})`;
        ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 4, 2 + Math.random() * 4);
    }
}

// Woven fabric (sheets, curtains): fine criss-cross lines
function fabric(ctx, size, base) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    ctx.globalAlpha = 0.08;
    for (let i = 0; i < size; i += 3) {
        ctx.fillStyle = i % 6 ? '#000' : '#fff';
        ctx.fillRect(i, 0, 1, size);
        ctx.fillRect(0, i, size, 1);
    }
    ctx.globalAlpha = 1;
}

// Morning sky seen through a window: pale blue, lighter near the horizon
function daySky(ctx, size) {
    const gradient = ctx.createLinearGradient(0, 0, 0, size);
    gradient.addColorStop(0, '#8fb6dc');
    gradient.addColorStop(1, '#e8dcc0');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
}

// Night sky seen through a window: dark blue gradient + a few stars + the moon glow
function nightSky(ctx, size) {
    const gradient = ctx.createLinearGradient(0, 0, 0, size);
    gradient.addColorStop(0, '#0b1424');
    gradient.addColorStop(1, '#22344f');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 60; i++) {
        ctx.fillStyle = `rgba(255,255,240,${Math.random() * 0.8})`;
        ctx.fillRect(Math.random() * size, Math.random() * size * 0.7, 1, 1);
    }
    const moon = ctx.createRadialGradient(size * 0.7, size * 0.25, 2, size * 0.7, size * 0.25, size * 0.25);
    moon.addColorStop(0, 'rgba(230,235,255,0.9)');
    moon.addColorStop(0.1, 'rgba(200,210,240,0.35)');
    moon.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = moon;
    ctx.fillRect(0, 0, size, size);
}

// Small oil painting: the Nile at sunset with the pyramids (Egyptian identity of the house)
function nilePainting(ctx, size) {
    const sky = ctx.createLinearGradient(0, 0, 0, size * 0.6);
    sky.addColorStop(0, '#3b2a3f');
    sky.addColorStop(1, '#d98c4a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#2a1f1a';
    for (const [x, w] of [[0.55, 0.28], [0.78, 0.2]]) {
        ctx.beginPath();
        ctx.moveTo(size * (x - w / 2), size * 0.6);
        ctx.lineTo(size * x, size * (0.6 - w * 0.7));
        ctx.lineTo(size * (x + w / 2), size * 0.6);
        ctx.fill();
    }
    const river = ctx.createLinearGradient(0, size * 0.6, 0, size);
    river.addColorStop(0, '#c07a45');
    river.addColorStop(1, '#2c3b4a');
    ctx.fillStyle = river;
    ctx.fillRect(0, size * 0.6, size, size * 0.4);
    ctx.fillStyle = '#1a1410';   // felucca sail
    ctx.beginPath();
    ctx.moveTo(size * 0.25, size * 0.75);
    ctx.lineTo(size * 0.3, size * 0.45);
    ctx.lineTo(size * 0.36, size * 0.75);
    ctx.fill();
    for (let i = 0; i < 2500; i++) {   // brush strokes
        ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`;
        ctx.fillRect(Math.random() * size, Math.random() * size, 4, 1);
    }
}

export const materials = {
    painting: () => new THREE.MeshStandardMaterial({ map: drawn('nile', 256, nilePainting), roughness: 0.6 }),
    woodFloor: () => new THREE.MeshStandardMaterial({
        map: photo('wood_color.webp', 3), roughnessMap: photo('wood_rough.webp', 3, false), roughness: 0.8,
    }),
    tiles: () => new THREE.MeshStandardMaterial({
        map: photo('tiles_color.webp', 4), normalMap: photo('tiles_normal.webp', 4, false), roughness: 0.35,
    }),
    brick: (repeat = 3) => new THREE.MeshStandardMaterial({
        map: photo('brick_color.webp', repeat), bumpMap: photo('brick_bump.webp', repeat, false), bumpScale: 2, roughness: 0.9,
    }),
    wallpaperGreen: () => new THREE.MeshStandardMaterial({
        map: drawn('damask-green', 512, (c, s) => damask(c, s, '#2c3727', '#3a4732'), 6), roughness: 0.85,
    }),
    wallpaperRed: () => new THREE.MeshStandardMaterial({
        map: drawn('damask-red', 512, (c, s) => damask(c, s, '#3f1a1a', '#552521'), 6), roughness: 0.85,
    }),
    plaster: (base = '#cbbd9e', repeat = 2) => new THREE.MeshStandardMaterial({
        map: drawn(`plaster-${base}`, 256, (c, s) => plaster(c, s, base), repeat), roughness: 0.95,
    }),
    rug: () => new THREE.MeshStandardMaterial({ map: drawn('rug', 512, rug), roughness: 1 }),
    linen: () => new THREE.MeshStandardMaterial({ map: drawn('linen', 256, (c, s) => fabric(c, s, '#e9e2d0'), 4), roughness: 0.9 }),
    velvet: (color = '#5a1414') => new THREE.MeshStandardMaterial({
        map: drawn(`velvet-${color}`, 256, (c, s) => fabric(c, s, color), 3), roughness: 0.75,
    }),
    darkWood: () => new THREE.MeshStandardMaterial({ map: photo('wood_color.webp', 1), color: '#4a2e1c', roughness: 0.45 }),
    brass: () => new THREE.MeshStandardMaterial({ color: '#b08d57', metalness: 1, roughness: 0.3 }),
    iron: () => new THREE.MeshStandardMaterial({ color: '#2a2a2a', metalness: 0.8, roughness: 0.5 }),
    mirror: () => new THREE.MeshStandardMaterial({ color: '#d8d8d8', metalness: 1, roughness: 0.04 }),
    paper: () => new THREE.MeshStandardMaterial({ color: '#efe3c8', roughness: 0.95 }),
    rope: () => new THREE.MeshStandardMaterial({ color: '#a8875a', roughness: 1 }),
    windowSky: () => windowSky,   // one shared material, so all windows change together
};

// All windows share this material: the intro (night) and the investigation (morning)
// only swap its picture.
const windowSky = new THREE.MeshBasicMaterial({ map: drawn('night-sky', 256, nightSky) });
export function setWindowSky(isDay) {
    windowSky.map = isDay ? drawn('day-sky', 256, daySky) : drawn('night-sky', 256, nightSky);
    windowSky.needsUpdate = true;
}
