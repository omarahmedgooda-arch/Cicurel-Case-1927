// villa.js - the Cicurel villa in Giza as ONE walkable place: garden + 5 rooms connected by doors.
// Map (seen from above, north is -z):
//
//            z=-4 ┌──────────┬──────────┬──────────┐
//                 │ chauffeur│          │ dressing │
//            z= 0 ├──────────┤   HALL   ├───┬door──┤
//                 │  study   │          │ bedroom  │
//            z= 6 └──────────┴──front───┴──────────┘
//                              garden
//            z=21 ─────────────gate──────────────── street (the car)
//               x=-9        x=-3       x=3        x=9
import * as THREE from 'three';
import { materials as M } from '../3d/materials.js';
import * as F from '../3d/furniture.js';
import { Level, floor, ceiling, wall, put, lamp, sign } from './world.js';

const H = 3.4;   // ceiling height

export function buildVilla(models) {
    const level = new Level('villa');
    const outside = M.plaster('#d6c4a0');
    const W = {
        study: M.wallpaperGreen(),
        chauffeur: M.plaster('#8d8778'),
        hall: M.plaster('#cbb88f'),
        bedroom: M.wallpaperRed(),
        dressing: M.wallpaperGreen(),
    };

    // ---------------- floors + ceilings ----------------
    floor(level, -9, 0, -3, 6, M.woodFloor());            // study
    floor(level, -9, -4, -3, 0, M.plaster('#6f6a5e'));    // chauffeur room
    floor(level, -3, -4, 3, 6, M.tiles());        // hall
    floor(level, 3, 0, 9, 6, M.woodFloor());              // bedroom
    floor(level, 3, -4, 9, 0, M.woodFloor());             // dressing room
    ceiling(level, -9, -4, 9, 6, H, M.plaster('#a89b80'));

    // ---------------- walls (A = +z / +x face, B = -z / -x face) ----------------
    wall(level, -9, 6, -3, 6, H, outside, W.study);
    wall(level, -3, 6, 3, 6, H, outside, W.hall, [[0, 1.6]]);          // front door
    wall(level, 3, 6, 9, 6, H, outside, W.bedroom);
    wall(level, -9, -4, -3, -4, H, W.chauffeur, outside);
    wall(level, -3, -4, 3, -4, H, W.hall, outside);
    wall(level, 3, -4, 9, -4, H, W.dressing, outside);
    wall(level, -9, -4, -9, 0, H, W.chauffeur, outside, [[-2, 1.1]]);   // the chauffeur's own door, from the garden
    wall(level, -9, 0, -9, 6, H, W.study, outside);
    wall(level, 9, -4, 9, 0, H, outside, W.dressing);
    wall(level, 9, 0, 9, 6, H, outside, W.bedroom);
    wall(level, -3, -4, -3, 0, H, W.hall, W.chauffeur);   // a servant's room: no door into the family's hall
    wall(level, -3, 0, -3, 6, H, W.hall, W.study, [[3, 1.1]]);
    wall(level, 3, -4, 3, 0, H, W.dressing, W.hall);
    wall(level, 3, 0, 3, 6, H, W.bedroom, W.hall, [[3, 1.1]]);
    wall(level, -9, 0, -3, 0, H, W.study, W.chauffeur);
    wall(level, 3, 0, 9, 0, H, W.bedroom, W.dressing, [[6, 1.1]]);

    // roof + low wall on top: seen from the garden
    level.add(F.box(18.6, 0.3, 10.6, outside, 0, H + 0.15, 1));
    level.add(F.box(18.6, 0.6, 0.2, outside, 0, H + 0.5, 6.2));

    level.area('study', 'المكتب', -9, 0, -3, 6);
    level.area('chauffeur_room', 'أوضة الشوفير', -9, -4, -3, 0);
    level.area('hall', 'الصالة', -3, -4, 3, 6);
    level.area('bedroom', 'أوضة النوم', 3, 0, 9, 6);
    level.area('dressing_room', 'أوضة اللبس', 3, -4, 9, 0);
    level.area('garden', 'جنينة الفيلا', -12, 6, 12, 21);
    level.area('gate', 'باب الفيلا', -12, 21, 12, 27);

    level.crimeScene = [];
    hall(level, models);
    bedroom(level);
    dressing(level);
    study(level);
    chauffeur(level);
    garden(level, models);
    facade(level, outside);

    level.spawn = { x: 0, z: 18.5, rotation: 0 };   // facing the house (-z)
    level.spots = {
        kaissi:    { x: 0, z: 15.8, rotation: 0 },
        elvire:    { x: -2.2, z: 1.5, rotation: 1.2, seated: true },          // on a hall chair, in shock
        doorman:   { x: 2.75, z: 19.6, rotation: -Math.PI / 2, seated: true },  // on his stool by the booth
        officer:   { x: 4.1, z: 4.4, rotation: -Math.PI / 2 },                  // guards the bedroom, facing its door
    };
    // after he has talked, the guard walks out: bedroom door -> hall -> front door -> gate -> street
    level.officerExit = [{ x: 4.1, z: 3 }, { x: 2.2, z: 3 }, { x: 0.5, z: 4.8 }, { x: 0.5, z: 7.6 }, { x: 0.6, z: 21.8 }, { x: -1.5, z: 25.2 }, { x: -16, z: 25.2 }];
    return level;
}

// ------------------------------------------------------------------
function hall(level, models) {
    level.add(F.rugMesh(3.4, 4.5)).position.set(0, 0.005, 0.5);
    put(level, F.sofa(), 0, -3.3, 0, [2, 0.8]);
    put(level, F.sideTable(), 2.3, -3.3, 0, [0.6, 0.6]);
    // the gramophone is silent; E switches the old song (Sayed Darwish) on, E again switches it off
    const player = put(level, gramophone(), 2.3, -3.3, Math.PI, null, 0.67);
    level.interactive(player, { kind: 'gramophone', id: 'gramophone', label: 'الجرامافون' });
    level.gramophone = player;
    put(level, grandfatherClock(), 2.75, -1.8, -Math.PI / 2, [0.32, 0.5]);   // its ticking is the only sound in the quiet house
    if (models.chair) put(level, models.chair.clone(), -2.2, 1.5, 1.2, [0.6, 0.6]);
    if (models.chair) put(level, models.chair.clone(), 2.2, 1.5, -1.2, [0.6, 0.6]);
    put(level, F.painting(1.2, 0.8), 0, -3.9, 0, null, 2.1);
    put(level, F.bookshelf(), -2.75, -2.5, Math.PI / 2, [0.35, 1.2]);
    level.add(F.ceilingLamp(H)).position.set(0, 0, 1);
    level.lamp = lamp(level, 0, 2.6, 1, 0xffc070, 7, 11);
    // the front door (open) and a sign so players know where they are
    put(level, F.door(), 1.3, 5.6, -1.2);
}

// The crime scene: the body under a white sheet, the bed pulled apart, a chair on the floor,
// papers everywhere. No blood (project rule). Yellow numbered markers show the police found
// something there, so the player knows where to look.
// Things that only exist AFTER the crime (the covered body, the mess, the police markers).
// The intro film happens during the crime, so it hides them.
function crime(level, object) {
    level.add(object);
    level.crimeScene.push(object);
    return object;
}

function bedroom(level) {
    level.add(F.rugMesh(2.6, 2.2)).position.set(6, 0.005, 3.2);
    put(level, F.bed(false), 7.6, 3.2, -Math.PI / 2, [2.1, 1.7]);
    crime(level, coveredBody()).position.set(7.45, 0, 3.2);
    put(level, F.nightstand(), 8.6, 1.9, -Math.PI / 2, [0.45, 0.5]);
    put(level, F.nightstand(), 8.6, 4.5, -Math.PI / 2, [0.45, 0.5]);
    put(level, F.curtainWindow(), 6, 5.9, Math.PI, null, 1.7);
    put(level, F.painting(), 8.95, 3.2, -Math.PI / 2, null, 2.2);
    level.add(F.ceilingLamp(H)).position.set(6, 0, 3);
    lamp(level, 6, 2.5, 3, 0xff9a50, 2.2, 7);

    // morning light from the window onto the bed
    const sun = new THREE.SpotLight('#fff0d0', 7, 9, 0.5, 0.6, 1.2);
    sun.position.set(6, 2.4, 6.4);
    sun.target.position.set(7.4, 0.7, 3.2);
    level.add(sun, sun.target);

    // signs of a struggle: a pillow and a chair on the floor, papers from the open drawer
    const pillow = F.box(0.5, 0.12, 0.32, M.linen(), 6.3, 0.06, 1.6);
    pillow.rotation.y = 0.6;
    crime(level, pillow);
    crime(level, fallenChair()).position.set(5.0, 0, 2.0);
    const drawer = F.box(0.42, 0.14, 0.4, M.darkWood(), 8.15, 0.42, 4.5);
    crime(level, drawer);
    for (let i = 0; i < 7; i++) {
        const sheet = F.box(0.21, 0.004, 0.29, M.paper(), 7.1 + Math.sin(i * 2.3) * 0.7, 0.004 + i * 0.001, 4.9 + Math.cos(i * 1.7) * 0.4);
        sheet.rotation.y = i * 0.9;
        crime(level, sheet);
    }

    // EVIDENCE 1: the cut rope with its tight knot, on the floor at the foot of the bed
    const rope = new THREE.Group();
    const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.07, 0.02, 80, 8, 2, 3), M.rope());
    knot.position.y = 0.07;
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.016, 8, 32), M.rope());
    coil.rotation.x = -Math.PI / 2;
    coil.position.set(0.2, 0.017, 0.1);
    const end = F.cylinder(0.016, 0.016, 0.5, M.rope(), -0.3, 0.017, -0.05, 8);
    end.rotation.set(Math.PI / 2, 0, 1.1);
    rope.add(knot, coil, end);
    rope.traverse((o) => { o.castShadow = true; });
    rope.position.set(6.15, 0, 3.3);
    crime(level, rope);
    level.interactive(rope, { kind: 'evidence', id: 'knot', label: 'عقدة الحبل' });
    marker(level, 1, 6.15, 3.75);

    // EVIDENCE 2: the ether bottle, knocked over next to the cloth they used
    const bottle = new THREE.Group();
    const glass = new THREE.MeshStandardMaterial({ color: '#5a3415', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 });
    bottle.add(F.cylinder(0.055, 0.055, 0.2, glass, 0, 0, 0, 16));
    bottle.add(F.cylinder(0.02, 0.03, 0.07, glass, 0, 0.13, 0, 12));
    bottle.add(F.cylinder(0.057, 0.057, 0.08, M.paper(), 0, 0, 0, 16));   // the pharmacy label
    bottle.rotation.z = Math.PI / 2;
    bottle.position.set(8.0, 0.057, 1.55);
    crime(level, bottle);
    const cloth = F.box(0.3, 0.01, 0.3, M.linen(), 7.75, 0.006, 1.45);
    cloth.rotation.y = 0.4;
    crime(level, cloth);
    level.interactive(bottle, { kind: 'evidence', id: 'bottle', label: 'زجاجة البنج' });
    marker(level, 2, 7.8, 1.15);
}

// A body-shaped lump under a white sheet, lying on the bed (head towards the wall, +x)
// height of the body under the sheet along its length (0 = feet, 1 = head)
function bodyHeight(along) {
    if (along > 0.82) return 0.26;                                   // the head
    return 0.16 + 0.2 * Math.sin(Math.min(along, 0.8) * Math.PI * 0.8);   // legs -> chest
}

function coveredBody() {
    const geometry = new THREE.PlaneGeometry(1.95, 1.6, 60, 36);
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        const along = (x + 1) / 2;
        const width = along > 0.82 ? 0.03 : 0.07;          // the head is narrower than the body
        const neck = along > 0.78 && along < 0.84 ? 0.6 : 1;
        const body = Math.exp(-(y * y) / width) * bodyHeight(along) * neck;
        const edge = Math.max(0, Math.abs(y) - 0.72) * 1.6;  // the sheet falls over the sides
        pos.setZ(i, body - edge + Math.sin(x * 9 + y * 5) * 0.008);
    }
    geometry.computeVertexNormals();
    const sheet = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: '#e4e1d8', roughness: 0.9, side: THREE.DoubleSide }));
    sheet.rotation.x = -Math.PI / 2;
    sheet.position.y = 0.72;
    sheet.castShadow = sheet.receiveShadow = true;
    const g = new THREE.Group();
    g.add(sheet);

    // a dark stain that came through the sheet at the chest (small, no wounds shown)
    const shape = new THREE.Shape();
    for (let i = 0; i <= 24; i++) {
        const angle = (i / 24) * Math.PI * 2;
        const r = 0.15 + Math.sin(i * 2.7) * 0.03 + Math.cos(i * 1.3) * 0.025;
        if (i === 0) shape.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
        else shape.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    }
    const stain = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: '#5e1010', roughness: 1 }));
    stain.rotation.x = -Math.PI / 2;
    stain.position.set(0.12, 0.72 + bodyHeight(0.56) + 0.012, 0.03);
    g.add(stain);

    // his shoes stick out at the end of the sheet: you see at once that someone lies there
    for (const z of [-0.1, 0.1]) {
        const shoe = F.box(0.07, 0.13, 0.1, new THREE.MeshStandardMaterial({ color: '#1a1410', roughness: 0.4 }), -1.0, 0.8, z);
        g.add(shoe);
    }
    return g;
}

// A simple wooden chair lying on its side
function fallenChair() {
    const g = new THREE.Group();
    const wood = M.darkWood();
    const chair = new THREE.Group();
    chair.add(F.box(0.45, 0.05, 0.45, wood, 0, 0.45, 0));
    chair.add(F.box(0.45, 0.5, 0.05, wood, 0, 0.72, -0.2));
    for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) chair.add(F.box(0.04, 0.45, 0.04, wood, x, 0.22, z));
    chair.rotation.z = Math.PI / 2;
    chair.rotation.y = 0.5;
    chair.position.y = 0.23;
    g.add(chair);
    return g;
}

// A 1920s gramophone: wooden box, black record, brass arm and a big flower-shaped horn
function gramophone() {
    const g = new THREE.Group();
    g.add(F.box(0.36, 0.16, 0.36, M.darkWood(), 0, 0.08, 0));
    const record = F.cylinder(0.15, 0.15, 0.012, new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.3 }), 0, 0.166, 0, 32);
    g.add(record);
    g.add(F.cylinder(0.012, 0.012, 0.3, M.brass(), 0.13, 0.3, -0.12, 8));          // the arm going up
    const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.012, 0.42, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#b08d57', metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide }));
    horn.rotation.x = -Math.PI / 3;   // the open end looks forward and up
    horn.position.set(0.05, 0.55, 0.08);
    g.add(horn);
    g.traverse((o) => { o.castShadow = true; });
    // an invisible box around the whole thing, so aiming at the gap between horn and box still works
    const aim = F.box(0.46, 0.85, 0.46, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.42, 0);
    aim.castShadow = aim.receiveShadow = false;
    g.add(aim);
    return g;
}

// A tall wooden clock for the hall
function grandfatherClock() {
    const g = new THREE.Group();
    g.add(F.box(0.5, 2.1, 0.32, M.darkWood(), 0, 1.05, 0));
    const face = F.cylinder(0.17, 0.17, 0.02, M.paper(), 0, 1.75, 0.17, 24);
    face.rotation.x = Math.PI / 2;
    g.add(face);
    g.add(F.box(0.02, 0.6, 0.02, M.brass(), 0, 0.9, 0.17));   // the pendulum
    return g;
}

// A small yellow police marker (a folded card, readable from both sides) next to a clue
function marker(level, number, x, z) {
    const tent = new THREE.Group();
    for (const side of [0, Math.PI]) {
        const plate = sign('٠١٢٣٤٥٦٧٨٩'[number], 0.2, 0.17, { bg: '#e0b52a', ink: '#1a1a1a', font: 'Amiri, serif' });
        const face = new THREE.Group();
        plate.position.set(0, 0.08, 0.04);
        plate.rotation.x = -0.45;
        face.add(plate);
        face.rotation.y = side;
        tent.add(face);
    }
    tent.position.set(x, 0, z);
    tent.rotation.y = Math.PI / 2;   // the two faces look east and west
    crime(level, tent);
    return tent;
}

function dressing(level) {
    // EVIDENCE: only the jewellery drawer is open
    const chest = put(level, F.drawers(5, 6), 6, -3.6, 0, [1.2, 0.6]);
    level.interactive(chest, { kind: 'evidence', id: 'drawer', label: 'الدرج المفتوح' });
    marker(level, 3, 6.85, -3.05);
    put(level, F.wardrobe(), 8.6, -2, -Math.PI / 2, [1.4, 0.6]);
    put(level, dressingTable(), 3.35, -2, Math.PI / 2, [1.1, 0.5]);   // Madame's dressing table, against the wall
    lamp(level, 6, 2.6, -2, 0xffb070, 3, 6);
}

// A dressing table (تسريحة): a small wooden table with a framed oval mirror standing on it
function dressingTable() {
    const g = new THREE.Group();
    const wood = M.darkWood();
    g.add(F.box(1.1, 0.06, 0.5, wood, 0, 0.75, 0));                       // the top
    for (const x of [-0.5, 0.5]) g.add(F.box(0.08, 0.72, 0.45, wood, x, 0.36, 0));   // the sides
    g.add(F.box(0.9, 0.16, 0.42, wood, 0, 0.64, 0));                       // the small drawer
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 8, 32), M.brass());
    frame.scale.set(0.8, 1.15, 1);
    frame.position.set(0, 1.25, -0.2);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.35, 32), M.mirror());
    glass.scale.set(0.8, 1.15, 1);
    glass.position.set(0, 1.25, -0.21);
    g.add(frame, glass);
    g.add(F.box(0.05, 0.12, 0.05, wood, 0, 0.84, -0.2));                   // the mirror's foot
    g.add(F.cylinder(0.04, 0.05, 0.12, M.brass(), 0.35, 0.84, 0.05, 12));   // a perfume bottle
    return g;
}

function study(level) {
    const desk = put(level, F.desk(), -6, 2, 0, [1.5, 0.75]);
    put(level, F.bookshelf(), -8.8, 3, Math.PI / 2, [0.35, 1.2]);
    put(level, F.bookshelf(), -8.8, 4.3, Math.PI / 2, [0.35, 1.2]);
    put(level, F.curtainWindow(), -6, 5.9, Math.PI, null, 1.7);
    // the safe invoice on the desk (inspect: explains why the thieves came THAT night)
    const paper = F.box(0.3, 0.005, 0.4, M.paper(), -6.2, 0.82, 2);
    paper.rotation.y = 0.2;
    level.add(paper);
    level.interactive(paper, { kind: 'inspect', id: 'invoice', label: 'فاتورة الخزنة' });
    const deskLamp = new THREE.Group();
    deskLamp.add(F.cylinder(0.08, 0.1, 0.03, M.brass(), 0, 0.015, 0));
    deskLamp.add(F.cylinder(0.01, 0.01, 0.35, M.brass(), 0, 0.2, 0, 6));
    deskLamp.add(F.cylinder(0.08, 0.15, 0.14, new THREE.MeshStandardMaterial({ color: '#2f5a3a', emissive: '#203a20', roughness: 0.4 }), 0, 0.4, 0));
    deskLamp.position.set(-5.5, 0.8, 1.85);
    level.add(deskLamp);
    lamp(level, -5.5, 1.5, 2, 0xffd38a, 4, 7);
}

function chauffeur(level) {
    // the bed stands against the far wall, away from the door, so the way in is free
    put(level, F.ironBed(), -3.55, -2.6, 0, [0.95, 1.95]);
    // EVIDENCE: a torch and a black cloth mask pushed under the bed; they stick out a little,
    // so a sharp eye sees them from the middle of the room
    const torch = new THREE.Group();
    torch.add(F.cylinder(0.04, 0.04, 0.24, M.iron(), 0, 0, 0, 12));
    torch.add(F.cylinder(0.06, 0.04, 0.07, M.brass(), 0, 0.15, 0, 12));
    torch.rotation.z = Math.PI / 2;
    torch.rotation.y = 0.5;
    torch.position.set(-4.12, 0.05, -2.2);
    level.add(torch);
    level.interactive(torch, { kind: 'evidence', id: 'torch', label: 'الكشاف' });
    const mask = maskCloth();
    mask.position.set(-4.15, 0.012, -2.85);
    mask.rotation.y = -0.4;
    level.add(mask);
    level.interactive(mask, { kind: 'evidence', id: 'torch', label: 'القناع' });
    marker(level, 4, -4.75, -2.45);
    // his own door, from the side garden: hinged on the frame, opened outwards
    const hinge = new THREE.Group();
    hinge.position.set(-9.1, 0, -2.55);
    hinge.rotation.y = Math.PI - 0.35;   // closed would be -PI/2; open = swung out into the garden, away from the path
    const leaf = F.door();
    leaf.position.x = 0.5;               // the door turns around its edge, not its middle
    hinge.add(leaf);
    level.add(hinge);
    const plate = sign('أوضة الشوفير', 1.1, 0.3);
    plate.position.set(-9.12, 2.45, -2);
    plate.rotation.y = -Math.PI / 2;
    level.add(plate);
    put(level, F.nightstand(), -8.6, -0.6, Math.PI / 2, [0.45, 0.5]);
    lamp(level, -5.2, 2.4, -2.2, 0xffa860, 2.6, 6);
}

// A black cloth mask with two eye holes, lying flat on the floor
function maskCloth() {
    const shape = new THREE.Shape();
    shape.absellipse(0, 0, 0.16, 0.1, 0, Math.PI * 2);
    for (const x of [-0.06, 0.06]) {
        const eye = new THREE.Path();
        eye.absellipse(x, 0.02, 0.03, 0.018, 0, Math.PI * 2);
        shape.holes.push(eye);
    }
    const mask = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: '#141414', roughness: 1, side: THREE.DoubleSide }));
    mask.rotation.x = -Math.PI / 2;
    const g = new THREE.Group();
    g.add(mask);
    return g;
}

// The outside of the house: tall windows with green wooden shutters, a stone frame and a small
// arch on top, a front porch with two columns, and a stone band under the roof (1920s Giza villa).
function facade(level, outside) {
    const stone = M.plaster('#efe6d2');
    const shutter = new THREE.MeshStandardMaterial({ color: '#3d5a3c', roughness: 0.8 });
    const dark = new THREE.MeshStandardMaterial({ color: '#0d0f14', roughness: 0.3, metalness: 0.2 });
    const glow = new THREE.MeshStandardMaterial({ color: '#2a1d10', emissive: '#c8742e', emissiveIntensity: 0.45 });

    // one window, built facing +z, then turned to face outwards
    const makeWindow = (lit) => {
        const g = new THREE.Group();
        g.add(F.box(1.0, 1.8, 0.04, lit ? glow : dark, 0, 0, 0));
        g.add(F.box(1.25, 0.12, 0.12, stone, 0, -0.96, 0.04));            // sill
        g.add(F.box(0.1, 1.9, 0.08, stone, -0.58, 0, 0.03));
        g.add(F.box(0.1, 1.9, 0.08, stone, 0.58, 0, 0.03));
        // round top: glass half-circle inside a stone half-ring
        const top = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20, 0, Math.PI), lit ? glow : dark);
        top.position.set(0, 0.9, 0);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 6, 20, Math.PI), stone);
        ring.position.set(0, 0.9, 0.03);
        g.add(top, ring);
        // window bars: makes the glass read as a real old window
        g.add(F.box(0.04, 2.3, 0.05, stone, 0, 0.2, 0.03), F.box(1.0, 0.04, 0.05, stone, 0, 0.35, 0.03), F.box(1.0, 0.04, 0.05, stone, 0, -0.35, 0.03));
        g.add(F.box(0.45, 1.75, 0.04, shutter, -0.78, 0, 0.12));          // shutters, half open
        g.add(F.box(0.45, 1.75, 0.04, shutter, 0.78, 0, 0.12));
        return g;
    };
    const place = (x, z, rotation, lit = false) => {
        const w = makeWindow(lit);
        w.position.set(x, 1.75, z);
        w.rotation.y = rotation;
        level.add(w);
    };
    for (const x of [-7.2, -4.8, 4.8, 7.2]) place(x, 6.13, 0, x === 4.8 || x === -4.8);
    for (const x of [-6, 0, 6]) place(x, -4.13, Math.PI);
    for (const z of [-2, 3]) place(9.13, z, Math.PI / 2, z === 3);
    place(-9.13, 3, -Math.PI / 2);   // (at z -2 on this side is the chauffeur's door)

    // porch: two columns, a small roof and a step in front of the door
    for (const x of [-1.5, 1.5]) {
        const column = F.cylinder(0.16, 0.19, H - 0.2, stone, 0, (H - 0.2) / 2, 0, 16);
        put(level, column, x, 7.7, 0, [0.4, 0.4]);
    }
    level.add(F.box(3.8, 0.22, 2.0, stone, 0, H - 0.1, 6.95));
    level.add(F.box(3.2, 0.14, 1.0, stone, 0, 0.07, 6.5));
    // stone band under the roof, all around
    level.add(F.box(18.8, 0.18, 10.8, stone, 0, H - 0.05, 1));
}

function garden(level, models) {
    // ground, path and fence
    floor(level, -13, -8, 13, 21, M.plaster('#4f5532', 2), -0.01, 6);
    floor(level, -1.2, 6, 1.2, 21, M.tiles(), 0.005);
    const brick = M.brick();
    wall(level, -12, 21, 12, 21, 2.4, brick, brick, [[0, 3]]);
    wall(level, -12, -8, -12, 21, 2.4, brick, brick);
    wall(level, 12, -8, 12, 21, 2.4, brick, brick);
    wall(level, -12, -8, 12, -8, 2.4, brick, brick);
    level.block(-13, 26.5, 13, 27.5);   // end of the street outside
    street(level);
    level.block(-13, 21, -12.5, 27);
    level.block(12.5, 21, 13, 27);

    const gate = put(level, F.ironGate(), -2.6, 21.4, 0.9);   // swung open
    gate.scale.set(1, 1, 1);
    for (const [x, z] of [[-7, 10], [7, 10], [-9, 16], [9, 17], [-5, 19], [10, 0]]) {
        put(level, F.palm(), x, z, Math.random() * 6, [0.4, 0.4]);
    }

    // doorman's little booth by the gate
    const booth = new THREE.Group();
    booth.add(F.box(1.4, 2.3, 1.4, M.plaster('#bda97c'), 0, 1.15, 0));
    booth.add(F.box(1.7, 0.12, 1.7, M.darkWood(), 0, 2.36, 0));
    booth.add(F.box(0.8, 1.6, 0.02, new THREE.MeshStandardMaterial({ color: '#1b140d' }), 0, 0.8, -0.71));
    put(level, booth, 4.2, 19.6, Math.PI / 2, [1.4, 1.4]);
    put(level, F.box(0.36, 0.45, 0.36, M.darkWood(), 0, 0.225, 0), 2.55, 19.6, 0, [0.4, 0.4]);   // the doorman's stool

    // tyre tracks of a big automobile outside the gate (inspect)
    const tracks = new THREE.Group();
    for (const dx of [-0.8, 0.8]) tracks.add(F.box(0.2, 0.01, 4, new THREE.MeshStandardMaterial({ color: '#6b5d46', roughness: 1 }), dx, 0.01, 0));
    tracks.rotation.y = Math.PI / 2;
    tracks.position.set(5, 0, 24);
    level.add(tracks);
    level.interactive(tracks, { kind: 'inspect', id: 'tracks', label: 'آثار عجل' });

    // the police automobile: takes the player to the police station once all clues are found
    const car = automobile('#1d2740');
    for (const side of [1, -1]) {   // "بوليس" written on both doors
        const word = sign('بوليس', 0.9, 0.3, { bg: '#1d2740', ink: '#f2e6c0' });
        word.position.set(-0.6, 1.45, side * 0.74);
        if (side < 0) word.rotation.y = Math.PI;
        car.add(word);
    }
    put(level, car, -5, 24, Math.PI / 2, [3.6, 1.7]);
    level.interactive(car, { kind: 'car', label: 'عربية البوليس' });
    level.car = car;

    // lanterns on the gate pillars
    if (models.lantern) {
        for (const x of [-2.2, 2.2]) {
            const l = models.lantern.clone();
            l.scale.setScalar(0.07);
            l.position.set(x, 0, 21.6);
            level.add(l);
        }
    }
    lamp(level, 0, 2.6, 21.5, 0xffb060, 6, 12);
    lamp(level, 0, 2.6, 7, 0xffc080, 4, 9);     // light over the front door

    const plate = sign('فيلا شيكوريل', 1.6, 0.4);
    plate.position.set(0, 2.75, 21.1);
    plate.rotation.y = Math.PI;
    level.add(plate);
}

// The street outside the gate and the houses across it, so the world does not just end
function street(level) {
    floor(level, -40, 21, 40, 36, M.plaster('#8a7d66', 2), -0.03, 6);
    const colors = ['#d8c39a', '#c9b089', '#e0cfa8', '#bfa27a'];
    for (let i = 0, x = -36; x < 36; i++, x += 7) {
        const height = 5 + (i % 3) * 1.5;
        level.add(F.box(7.05, height, 5, M.plaster(colors[i % colors.length]), x + 3.3, height / 2, 38.5));
    }
}

// A 1920s automobile from simple shapes: long bonnet, high cabin, big wheels, round lamps
export function automobile(color) {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.6 });
    const black = new THREE.MeshStandardMaterial({ color: '#0b0b0b', roughness: 0.7 });
    g.add(F.box(3.4, 0.5, 1.5, paint, 0, 0.75, 0));        // body
    g.add(F.box(1.4, 0.45, 1.2, paint, 1.0, 1.15, 0));     // bonnet
    g.add(F.box(1.6, 0.9, 1.45, paint, -0.6, 1.45, 0));    // cabin
    g.add(F.box(1.5, 0.5, 1.47, new THREE.MeshStandardMaterial({ color: '#223', roughness: 0.1, metalness: 0.2 }), -0.6, 1.55, 0)); // windows
    for (const [x, z] of [[1.1, 0.78], [1.1, -0.78], [-1.1, 0.78], [-1.1, -0.78]]) {
        const wheel = F.cylinder(0.42, 0.42, 0.2, black, x, 0.42, z, 20);
        wheel.rotation.x = Math.PI / 2;
        g.add(wheel);
    }
    for (const z of [0.45, -0.45]) {
        const headlamp = F.cylinder(0.13, 0.13, 0.12, new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffdf8a', emissiveIntensity: 1.5 }), 1.75, 1.1, z, 16);
        headlamp.rotation.z = Math.PI / 2;
        g.add(headlamp);
    }
    g.add(F.box(0.1, 0.5, 1.0, M.brass(), 1.72, 1.15, 0));   // radiator grille
    return g;
}
