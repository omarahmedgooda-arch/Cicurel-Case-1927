// furniture.js - 1920s furniture built from simple shapes (boxes, cylinders).
// Each function returns a THREE.Group placed at (0,0,0) on the floor; villa.js and station.js place it.
import * as THREE from 'three';
import { materials as M } from './materials.js';

// Small helper: a box with a material, positioned by its centre, casting/receiving shadows
export function box(w, h, d, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
}

export function cylinder(rTop, rBottom, h, material, x = 0, y = 0, z = 0, segments = 24) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, segments), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
}

// A plane bent with small random waves: used for messy sheets and curtains
function wavyPlane(w, h, waves, height, material) {
    const geometry = new THREE.PlaneGeometry(w, h, 40, 40);
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        pos.setZ(i, Math.sin(x * waves) * height + Math.sin(y * waves * 0.7 + x) * height * 0.6);
    }
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
}

export function bed(messy = true) {
    const g = new THREE.Group();
    const wood = M.darkWood();
    g.add(box(1.7, 0.35, 2.1, wood, 0, 0.25, 0));                 // frame
    g.add(box(1.7, 1.3, 0.08, wood, 0, 0.65, -1.05));             // headboard
    g.add(box(1.7, 0.7, 0.08, wood, 0, 0.35, 1.05));              // footboard
    g.add(box(1.6, 0.22, 2.0, M.linen(), 0, 0.53, 0));            // mattress
    g.add(box(0.6, 0.15, 0.35, M.linen(), -0.4, 0.71, -0.75));    // pillows
    g.add(box(0.6, 0.15, 0.35, M.linen(), 0.4, 0.71, -0.75));
    const sheet = wavyPlane(1.75, 1.5, messy ? 4 : 2, messy ? 0.02 : 0.005, M.velvet('#bfb08c'));
    sheet.rotation.x = -Math.PI / 2;
    sheet.position.set(0, 0.68, 0.25);
    g.add(sheet);
    return g;
}

export function ironBed() {
    const g = new THREE.Group();
    const iron = M.iron();
    for (const [x, z] of [[-0.45, -0.95], [0.45, -0.95], [-0.45, 0.95], [0.45, 0.95]]) {
        g.add(cylinder(0.02, 0.02, 0.9, iron, x, 0.45, z, 8));
    }
    g.add(box(0.95, 0.04, 1.95, iron, 0, 0.35, 0));
    g.add(box(0.9, 0.14, 1.9, M.plaster('#8f8a7a', 1), 0, 0.44, 0));   // thin mattress
    g.add(box(0.9, 0.03, 0.03, iron, 0, 0.88, -0.95));
    return g;
}

export function nightstand() {
    const g = new THREE.Group();
    g.add(box(0.5, 0.6, 0.45, M.darkWood(), 0, 0.3, 0));
    g.add(box(0.05, 0.03, 0.02, M.brass(), 0, 0.45, 0.235));      // drawer knob
    return g;
}

export function wardrobe() {
    const g = new THREE.Group();
    g.add(box(1.4, 2.2, 0.6, M.darkWood(), 0, 1.1, 0));
    g.add(box(0.5, 1.5, 0.01, M.mirror(), 0, 1.25, 0.305));       // mirror in the middle door
    g.add(box(1.5, 0.1, 0.65, M.darkWood(), 0, 2.25, 0));         // crown
    return g;
}

// Chest of drawers. openIndex = which drawer is pulled out (or -1)
export function drawers(rows = 5, openIndex = -1) {
    const g = new THREE.Group();
    const wood = M.darkWood();
    g.add(box(1.2, 1.2, 0.5, wood, 0, 0.6, 0));
    let openDrawer = null;
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < 2; c++) {
            const index = r * 2 + c;
            const isOpen = index === openIndex;
            const y = 0.15 + r * 0.21;
            const x = c === 0 ? -0.29 : 0.29;
            const drawer = new THREE.Group();
            drawer.add(box(0.55, 0.18, 0.04, wood, 0, 0, 0));
            drawer.add(box(0.06, 0.025, 0.03, M.brass(), 0, 0, 0.03));
            if (isOpen) {
                // an open drawer shows its empty inside (velvet lining)
                drawer.add(box(0.5, 0.02, 0.4, M.velvet('#3a1020'), 0, -0.07, -0.2));
                drawer.add(box(0.02, 0.14, 0.4, wood, -0.25, 0, -0.2));
                drawer.add(box(0.02, 0.14, 0.4, wood, 0.25, 0, -0.2));
            }
            drawer.position.set(x, y, isOpen ? 0.6 : 0.255);
            g.add(drawer);
            if (isOpen) openDrawer = drawer;
        }
    }
    g.userData.openDrawer = openDrawer;
    return g;
}

export function desk() {
    const g = new THREE.Group();
    const wood = M.darkWood();
    g.add(box(1.5, 0.06, 0.75, wood, 0, 0.76, 0));
    g.add(box(0.45, 0.73, 0.7, wood, -0.5, 0.365, 0));
    g.add(box(0.45, 0.73, 0.7, wood, 0.5, 0.365, 0));
    g.add(box(1.4, 0.02, 0.6, M.velvet('#20331f'), 0, 0.8, 0));   // green leather top
    return g;
}

export function bookshelf() {
    const g = new THREE.Group();
    const wood = M.darkWood();
    g.add(box(1.2, 2.0, 0.35, wood, 0, 1.0, 0));
    const colors = ['#5a1414', '#1f2d4a', '#3e4a2a', '#6b4f32', '#2b2118'];
    for (let shelf = 0; shelf < 4; shelf++) {
        let x = -0.52;
        while (x < 0.5) {
            const w = 0.03 + Math.random() * 0.04;
            const h = 0.25 + Math.random() * 0.12;
            const book = box(w, h, 0.25, new THREE.MeshStandardMaterial({ color: colors[Math.floor(Math.random() * colors.length)], roughness: 0.8 }),
                x, 0.12 + shelf * 0.47 + h / 2, 0.06);
            g.add(book);
            x += w + 0.005;
        }
    }
    return g;
}

export function curtainWindow(width = 1.4, height = 1.8) {
    const g = new THREE.Group();
    g.add(box(width, height, 0.02, M.windowSky(), 0, 0, -0.02));      // the sky outside
    const frame = M.darkWood();
    g.add(box(width + 0.1, 0.06, 0.08, frame, 0, height / 2, 0));
    g.add(box(width + 0.1, 0.06, 0.08, frame, 0, -height / 2, 0));
    g.add(box(0.05, height, 0.06, frame, 0, 0, 0));
    g.add(box(width, 0.04, 0.05, frame, 0, 0, 0));
    for (const side of [-1, 1]) {
        const curtain = wavyPlane(0.55, height + 0.4, 18, 0.03, M.velvet('#4a1010'));
        curtain.position.set(side * (width / 2 + 0.1), 0.1, 0.08);
        g.add(curtain);
    }
    return g;
}

export function rugMesh(w, d) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M.rug());
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.005;
    mesh.receiveShadow = true;
    return mesh;
}

export function sideTable() {
    const g = new THREE.Group();
    g.add(cylinder(0.3, 0.3, 0.04, M.darkWood(), 0, 0.65, 0));
    g.add(cylinder(0.04, 0.06, 0.63, M.darkWood(), 0, 0.32, 0, 12));
    return g;
}

export function sofa() {
    const g = new THREE.Group();
    const v = M.velvet('#3b2030');
    g.add(box(2.0, 0.45, 0.8, v, 0, 0.3, 0));
    g.add(box(2.0, 0.6, 0.18, v, 0, 0.75, -0.32));
    g.add(box(0.18, 0.35, 0.8, v, -0.95, 0.6, 0));
    g.add(box(0.18, 0.35, 0.8, v, 0.95, 0.6, 0));
    return g;
}

export function door() {
    const g = new THREE.Group();
    g.add(box(1.0, 2.2, 0.06, M.darkWood(), 0, 1.1, 0));
    g.add(cylinder(0.03, 0.03, 0.06, M.brass(), 0.38, 1.05, 0.05, 12));
    return g;
}

export function ironGate() {
    const g = new THREE.Group();
    const iron = M.iron();
    for (let i = -10; i <= 10; i++) {
        g.add(cylinder(0.015, 0.015, 2.4, iron, i * 0.12, 1.2, 0, 6));
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 6), iron);
        tip.position.set(i * 0.12, 2.45, 0);
        g.add(tip);
    }
    g.add(box(2.5, 0.05, 0.04, iron, 0, 2.1, 0));
    g.add(box(2.5, 0.05, 0.04, iron, 0, 0.3, 0));
    return g;
}

export function palm() {
    const g = new THREE.Group();
    g.add(cylinder(0.12, 0.18, 5, new THREE.MeshStandardMaterial({ color: '#4a3a28', roughness: 1 }), 0, 2.5, 0, 10));
    const leaf = new THREE.MeshStandardMaterial({ color: '#1f3a1f', roughness: 0.9, side: THREE.DoubleSide });
    for (let i = 0; i < 9; i++) {
        const frond = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 2.2), leaf);
        frond.position.set(0, 5, 0);
        frond.rotation.set(-1.0, (i / 9) * Math.PI * 2, 0);
        frond.translateY(1);
        g.add(frond);
    }
    return g;
}

// Framed painting for the walls
export function painting(w = 0.8, h = 0.6) {
    const g = new THREE.Group();
    g.add(box(w + 0.1, h + 0.1, 0.04, M.brass(), 0, 0, 0));
    g.add(box(w, h, 0.01, M.painting(), 0, 0, 0.022));
    return g;
}

// Ceiling lamp: brass stem + frosted glass bowl
export function ceilingLamp(height) {
    const g = new THREE.Group();
    g.add(cylinder(0.01, 0.01, 0.6, M.brass(), 0, height - 0.3, 0, 6));
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: 0.3, side: THREE.DoubleSide }));
    bowl.position.y = height - 0.6;
    g.add(bowl);
    return g;
}
