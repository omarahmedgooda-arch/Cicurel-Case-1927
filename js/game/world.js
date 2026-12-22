// world.js - small building blocks for the walkable levels (villa + police station).
// A Level is: a THREE.Group to draw + colliders (boxes the player cannot walk through)
// + interactables (things the player can press E on) + named spots (where people stand).
import * as THREE from 'three';
import { materials as M } from '../3d/materials.js';
import * as F from '../3d/furniture.js';

export class Level {
    constructor(name) {
        this.name = name;
        this.group = new THREE.Group();
        this.colliders = [];        // THREE.Box3 in world space (only x/z matter)
        this.interactables = [];    // meshes/groups with userData.interact
        this.spots = {};            // { name: { x, z, rotation } }
        this.areas = [];            // { name, label, box } -> "where am I" text in the HUD
        this.spawn = { x: 0, z: 0, rotation: 0 };
    }

    add(object) {
        this.group.add(object);
        return object;
    }

    // Block a rectangle on the floor (x1..x2, z1..z2)
    block(x1, z1, x2, z2) {
        this.colliders.push(new THREE.Box3(
            new THREE.Vector3(Math.min(x1, x2), 0, Math.min(z1, z2)),
            new THREE.Vector3(Math.max(x1, x2), 3, Math.max(z1, z2)),
        ));
    }

    // Something the player can use. info = { kind, id, label, location }
    interactive(object, info) {
        object.userData.interact = info;
        this.interactables.push(object);
        return object;
    }

    area(name, label, x1, z1, x2, z2) {
        this.areas.push({ name, label, box: [Math.min(x1, x2), Math.min(z1, z2), Math.max(x1, x2), Math.max(z1, z2)] });
    }

    // inside the house = in one of its rooms (not the garden, not the street)
    isIndoors(x, z) {
        const area = this.areaAt(x, z);
        return Boolean(area) && area.name !== 'garden' && area.name !== 'gate';
    }

    areaAt(x, z) {
        return this.areas.find(({ box }) => x >= box[0] && x <= box[2] && z >= box[1] && z <= box[3]) ?? null;
    }
}

// A flat rectangle (floor, ceiling, wall face). uvScale makes textures keep the same size
// on long and short walls (UVs follow the real size; every material already repeats its texture,
// so uvMeters = how many meters one full texture covers).
export function plane(w, h, material, uvMeters = 5) {
    const geometry = new THREE.PlaneGeometry(w, h);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / uvMeters, uv.getY(i) * h / uvMeters);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    return mesh;
}

export function floor(level, x1, z1, x2, z2, material, y = 0, uvMeters = 5) {
    const mesh = plane(x2 - x1, z2 - z1, material, uvMeters);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    return level.add(mesh);
}

export function ceiling(level, x1, z1, x2, z2, height, material) {
    const mesh = plane(x2 - x1, z2 - z1, material, 5);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set((x1 + x2) / 2, height, (z1 + z2) / 2);
    return level.add(mesh);
}

// A straight wall from (x1,z1) to (x2,z2) - must be along x or along z.
// doors = [[centre, width], ...] measured along the wall. sideA / sideB = materials of the two faces.
// sideA faces +z (wall along x) or +x (wall along z).
export function wall(level, x1, z1, x2, z2, height, sideA, sideB, doors = []) {
    const alongX = z1 === z2;
    const start = alongX ? Math.min(x1, x2) : Math.min(z1, z2);
    const end = alongX ? Math.max(x1, x2) : Math.max(z1, z2);
    const fixed = alongX ? z1 : x1;
    const thick = 0.16;
    const doorHeight = 2.3;

    // cut the wall into solid pieces between the doors
    const pieces = [];
    let cursor = start;
    for (const [centre, width] of [...doors].sort((a, b) => a[0] - b[0])) {
        pieces.push([cursor, centre - width / 2, 0, height]);       // full-height piece before the door
        pieces.push([centre - width / 2, centre + width / 2, doorHeight, height]); // piece above the door
        frame(level, alongX, fixed, centre, width, doorHeight);
        cursor = centre + width / 2;
    }
    pieces.push([cursor, end, 0, height]);

    for (const [a, b, bottom, top] of pieces) {
        const length = b - a;
        if (length <= 0.01) continue;
        const mid = (a + b) / 2;
        const h = top - bottom;
        for (const [material, sign] of [[sideA, 1], [sideB, -1]]) {
            if (!material) continue;
            const face = plane(length, h, material);
            face.position.y = bottom + h / 2;
            if (alongX) {
                face.position.set(mid, bottom + h / 2, fixed + sign * thick / 2);
                face.rotation.y = sign > 0 ? 0 : Math.PI;
            } else {
                face.position.set(fixed + sign * thick / 2, bottom + h / 2, mid);
                face.rotation.y = sign > 0 ? Math.PI / 2 : -Math.PI / 2;
            }
            level.add(face);
        }
        if (bottom === 0) {
            if (alongX) level.block(a, fixed - thick, b, fixed + thick);
            else level.block(fixed - thick, a, fixed + thick, b);
        }
    }
}

// Wooden door frame (jambs + top): small detail that makes the doorway look real
function frame(level, alongX, fixed, centre, width, height) {
    const wood = M.darkWood();
    const parts = [
        [centre - width / 2, height / 2, 0.08, height],
        [centre + width / 2, height / 2, 0.08, height],
        [centre, height, width + 0.16, 0.1],
    ];
    for (const [pos, y, size, h] of parts) {
        const mesh = alongX
            ? F.box(size, h, 0.24, wood, pos, y, fixed)
            : F.box(0.24, h, size, wood, fixed, y, pos);
        level.add(mesh);
    }
}

// Put an object at x,z with a rotation, add it, and optionally block its footprint
export function put(level, object, x, z, rotation = 0, blockSize = null, y = 0) {
    object.position.set(x, y, z);
    object.rotation.y = rotation;
    level.add(object);
    if (blockSize) {
        const [w, d] = Math.abs(Math.sin(rotation)) > 0.7 ? [blockSize[1], blockSize[0]] : blockSize;
        level.block(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
    }
    return object;
}

// A warm lamp light (no shadows: cheap enough for phones)
export function lamp(level, x, y, z, color = 0xffb766, intensity = 6, distance = 9) {
    const light = new THREE.PointLight(color, intensity, distance, 1.6);
    light.position.set(x, y, z);
    level.add(light);
    return light;
}

// Text drawn on a canvas: shop signs, door names
export function sign(text, width = 2.4, height = 0.55, { bg = '#2b1d12', ink = '#e9d9b0', font = 'Aref Ruqaa, Amiri, serif' } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = Math.round(512 * height / width);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#b08d57';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
    ctx.fillStyle = ink;
    ctx.font = `${Math.round(canvas.height * 0.5)}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8 }));
}
