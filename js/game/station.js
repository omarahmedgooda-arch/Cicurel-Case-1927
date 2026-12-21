// station.js - the interrogation room at the Giza police station (قسم بوليس الجيزة).
// A small closed room: one table under one hanging lamp, the suspect on the other side.
// The player does not walk here: the camera stands still and the talk happens face to face.
//
//   z=-3  ──────── back wall (sign + barred window) ────────
//   ┌cell┐ suspect stands here (z=-1.1)
//   │    │ [ table (z=-0.3) ]          Kaissi Pasha (side)
//   └────┘ player / camera (z=1.4)
//   z=3   ──door─── wall with the door ────────
// When the player catches a lie, an officer comes in and locks the suspect in the cell (الحجز).
import * as THREE from 'three';
import { materials as M } from '../3d/materials.js';
import * as F from '../3d/furniture.js';
import { Level, floor, ceiling, wall, put, lamp, sign } from './world.js';

const H = 3.2;   // ceiling height

export function buildStation() {
    const level = new Level('station');
    const walls = M.plaster('#6f7466');      // old government green-grey paint
    const lower = M.plaster('#3f4a3e');      // darker paint on the lower half (easy to clean)

    floor(level, -3, -3, 3, 3, M.tiles());
    ceiling(level, -3, -3, 3, 3, H, M.plaster('#8a8a7c'));
    wall(level, -3, -3, 3, -3, H, walls, null);
    wall(level, -3, 3, 3, 3, H, null, walls, [[-1.8, 1.0]]);
    wall(level, -3, -3, -3, 3, H, walls, null);
    wall(level, 3, -3, 3, 3, H, null, walls);
    // darker band on the lower part of the walls
    level.add(F.box(5.98, 1.1, 0.02, lower, 0, 0.55, -2.91));
    level.add(F.box(0.02, 1.1, 5.98, lower, -2.91, 0.55, 0));
    level.add(F.box(0.02, 1.1, 5.98, lower, 2.91, 0.55, 0));

    // the table between the detective and the suspect
    put(level, F.desk(), 0, -0.3, 0, [1.5, 0.75]);

    // things on the table: the case file and an inkwell
    const file = F.box(0.32, 0.03, 0.42, new THREE.MeshStandardMaterial({ color: '#b48a52', roughness: 0.9 }), 0.25, 0.81, -0.15);
    file.rotation.y = -0.25;
    level.add(file);
    level.add(F.cylinder(0.04, 0.05, 0.07, M.iron(), -0.45, 0.84, -0.25, 12));

    // the hanging lamp: the only strong light in the room (hard shadows = tension)
    const shade = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.22, 24, 1, true),
        new THREE.MeshStandardMaterial({ color: '#2b3a2b', side: THREE.DoubleSide, roughness: 0.6, metalness: 0.3 }),
    );
    shade.position.set(0, 2.05, -0.4);
    level.add(shade);
    level.add(F.cylinder(0.006, 0.006, H - 2.15, M.iron(), 0, (H + 2.15) / 2, -0.4, 6));
    level.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff2c0' })))
        .position.set(0, 1.96, -0.4);
    const light = new THREE.SpotLight('#ffd890', 22, 8, 0.9, 0.5, 1.5);
    light.position.set(0, 1.95, -0.4);
    light.target.position.set(0, 0, -0.6);
    light.castShadow = true;
    level.add(light, light.target);
    lamp(level, 0, 2.4, 1.8, 0x8090a0, 0.6, 6);   // a little cold light so the walls are not black

    // back wall: high barred window + the station sign + the King's portrait frame
    const windowGlass = F.box(1.0, 0.6, 0.04, new THREE.MeshStandardMaterial({ color: '#b9cde0', emissive: '#a9c0d6', emissiveIntensity: 0.8 }), 1.4, 2.4, -2.95);
    level.add(windowGlass);
    for (let x = 1.0; x <= 1.85; x += 0.17) level.add(F.box(0.025, 0.62, 0.03, M.iron(), x, 2.4, -2.9));
    const plate = sign('قسم بوليس الجيزة', 1.8, 0.42);
    plate.position.set(-1.2, 2.45, -2.9);
    level.add(plate);
    put(level, F.painting(0.6, 0.8), -1.2, -2.92, 0, null, 1.55);

    // a cabinet of files on the side
    const cabinet = F.box(0.5, 1.6, 1.2, M.darkWood(), 2.65, 0.8, -1.6);
    level.add(cabinet);

    cell(level);

    level.area('station', 'قسم بوليس الجيزة - أوضة التحقيق', -3, -3, 3, 3);
    level.spawn = { x: 0, z: 1.4, rotation: 0 };      // facing the suspect (-z)
    level.spots = {
        suspect: { x: 0, z: -1.15, rotation: 0 },      // faces the player (+z)
        sergeant: { x: 1.9, z: 0.6, rotation: -1.2 },   // the station sergeant, beside the player
        officer: { x: -1.8, z: 2.6, rotation: Math.PI },   // at the door, looking in
    };
    return level;
}

// The holding cell on the left: iron bars with a door that swings open and shut
function cell(level) {
    const x = -1.9;               // the line of bars
    const iron = M.iron();
    const bar = (bx, bz) => level.add(F.cylinder(0.018, 0.018, 2.4, iron, bx, 1.2, bz, 6));
    for (let z = -1.2; z <= 1.61; z += 0.16) if (z < -0.02 || z > 0.82) bar(x, z);   // front, with a gap for the door
    for (let bx = -2.95; bx < x; bx += 0.16) { bar(bx, -1.2); bar(bx, 1.6); }        // the two sides
    level.add(F.box(0.05, 0.06, 2.85, iron, x, 2.4, 0.2));
    level.add(F.box(0.05, 0.06, 2.85, iron, x, 0.05, 0.2));

    // the door: a group turning on its hinge (z = 0)
    const door = new THREE.Group();
    for (let z = 0.08; z < 0.8; z += 0.16) door.add(F.cylinder(0.018, 0.018, 2.3, iron, 0, 1.2, z, 6));
    door.add(F.box(0.05, 0.06, 0.8, iron, 0, 2.3, 0.4), F.box(0.05, 0.06, 0.8, iron, 0, 0.1, 0.4));
    door.position.set(x, 0, 0);
    level.add(door);

    let target = 0;   // 0 = shut, PI/2 = open towards the room
    level.setCellDoor = (open) => { target = open ? Math.PI / 2 : 0; };
    level.update = (dt) => { door.rotation.y += (target - door.rotation.y) * Math.min(1, dt * 5); };

    const plate = sign('الحجز', 0.9, 0.3);
    plate.position.set(-2.95, 2.55, 0.2);
    plate.rotation.y = Math.PI / 2;
    level.add(plate);

    // where the officer walks a suspect: through the door, then to a free place inside
    level.cellPlaces = [{ x: -2.5, z: -0.7 }, { x: -2.55, z: 0.45 }, { x: -2.5, z: 1.15 }];
    level.cellDoorOutside = { x: -1.5, z: 0.4 };
    level.cellDoorInside = { x: -2.25, z: 0.4 };
    level.exit = { x: -1.8, z: 3.4 };
}
