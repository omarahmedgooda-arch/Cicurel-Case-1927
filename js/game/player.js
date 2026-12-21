// player.js - walking in first person.
// Laptop: W A S D (or arrows) to walk, mouse to look (click the scene to lock the mouse), Shift to run.
// Phone: left thumb = joystick to walk, right thumb = drag to look.
// Collisions: the player is a small circle that cannot enter the level's boxes (walls, furniture).
import * as THREE from 'three';

const EYE = 1.62;
const RADIUS = 0.28;
const WALK = 2.4;     // meters per second
const RUN = 4.2;

export class Player {
    constructor(camera, dom) {
        this.camera = camera;
        this.dom = dom;
        this.yaw = 0;          // left/right
        this.pitch = 0;        // up/down
        this.keys = new Set();
        this.enabled = false;  // false while talking / in menus
        this.move = { x: 0, y: 0 };   // joystick (-1..1)
        this.level = null;
        this.bob = 0;

        window.addEventListener('keydown', (e) => this.keys.add(e.code));
        window.addEventListener('keyup', (e) => this.keys.delete(e.code));
        window.addEventListener('blur', () => this.keys.clear());

        document.addEventListener('mousemove', (e) => {
            if (!this.enabled || document.pointerLockElement !== this.dom) return;
            this.turn(e.movementX * 0.0022, e.movementY * 0.0022);
        });
        this.setupTouch();
    }

    // click on the scene = take the mouse (desktop only)
    lockMouse() {
        if (this.isTouch || !this.dom.requestPointerLock) return;
        try {
            const request = this.dom.requestPointerLock();
            request?.catch?.(() => {});   // the browser may refuse right after Esc; the next click works
        } catch { /* ignore */ }
    }

    unlockMouse() {
        if (document.pointerLockElement) document.exitPointerLock();
    }

    get isTouch() {
        return matchMedia('(pointer: coarse)').matches;
    }

    turn(dx, dy) {
        this.yaw -= dx;
        this.pitch = THREE.MathUtils.clamp(this.pitch - dy, -1.2, 1.2);
    }

    placeAt(spawn, level) {
        this.level = level;
        this.position = new THREE.Vector3(spawn.x, EYE, spawn.z);
        this.yaw = spawn.rotation;
        this.pitch = 0;
        this.apply();
    }

    apply() {
        this.camera.position.copy(this.position);
        this.camera.position.y = EYE + Math.sin(this.bob) * 0.025;
        this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    }

    update(dt) {
        if (!this.enabled) return;
        // input -> direction in the player's own space
        let forward = this.move.y;
        let right = this.move.x;
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) right += 1;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) right -= 1;
        const length = Math.hypot(forward, right);
        if (length > 1) { forward /= length; right /= length; }

        const speed = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? RUN : WALK;
        const sin = Math.sin(this.yaw);
        const cos = Math.cos(this.yaw);
        const dx = (-sin * forward + cos * right) * speed * dt;
        const dz = (-cos * forward - sin * right) * speed * dt;

        // move one axis at a time: the player slides along walls instead of sticking
        this.tryMove(dx, 0);
        this.tryMove(0, dz);
        if (length > 0.1) this.bob += dt * (speed === RUN ? 13 : 9);
        this.apply();
    }

    tryMove(dx, dz) {
        const x = this.position.x + dx;
        const z = this.position.z + dz;
        for (const box of this.level.colliders) {
            if (x > box.min.x - RADIUS && x < box.max.x + RADIUS && z > box.min.z - RADIUS && z < box.max.z + RADIUS) return;
        }
        // people are round obstacles: you can walk away from them, never into them
        for (const o of this.obstacles ?? []) {
            const before = Math.hypot(this.position.x - o.x, this.position.z - o.z);
            const after = Math.hypot(x - o.x, z - o.z);
            if (after < 0.6 && after < before) return;
        }
        this.position.x = x;
        this.position.z = z;
    }

    // Phone controls: joystick on the left half, look on the right half
    setupTouch() {
        const stick = document.querySelector('#stick');
        const knob = document.querySelector('#stick-knob');
        let stickId = null;
        let lookId = null;
        let stickStart = null;
        let lookLast = null;

        this.dom.addEventListener('touchstart', (e) => {
            for (const t of e.changedTouches) {
                const leftHalf = t.clientX < window.innerWidth / 2;
                if (leftHalf && stickId === null) {
                    stickId = t.identifier;
                    stickStart = { x: t.clientX, y: t.clientY };
                    stick?.style.setProperty('left', `${t.clientX - 60}px`);
                    stick?.style.setProperty('top', `${t.clientY - 60}px`);
                    stick?.classList.add('active');
                } else if (!leftHalf && lookId === null) {
                    lookId = t.identifier;
                    lookLast = { x: t.clientX, y: t.clientY };
                }
            }
        }, { passive: true });

        this.dom.addEventListener('touchmove', (e) => {
            for (const t of e.changedTouches) {
                if (t.identifier === stickId) {
                    const dx = THREE.MathUtils.clamp((t.clientX - stickStart.x) / 50, -1, 1);
                    const dy = THREE.MathUtils.clamp((t.clientY - stickStart.y) / 50, -1, 1);
                    this.move = { x: dx, y: -dy };
                    knob?.style.setProperty('transform', `translate(${dx * 35}px, ${dy * 35}px)`);
                } else if (t.identifier === lookId && this.enabled) {
                    this.turn((t.clientX - lookLast.x) * 0.006, (t.clientY - lookLast.y) * 0.006);
                    lookLast = { x: t.clientX, y: t.clientY };
                }
            }
        }, { passive: true });

        const end = (e) => {
            for (const t of e.changedTouches) {
                if (t.identifier === stickId) {
                    stickId = null;
                    this.move = { x: 0, y: 0 };
                    knob?.style.setProperty('transform', 'translate(0, 0)');
                    stick?.classList.remove('active');
                }
                if (t.identifier === lookId) lookId = null;
            }
        };
        this.dom.addEventListener('touchend', end);
        this.dom.addEventListener('touchcancel', end);
    }
}
