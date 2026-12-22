// people.js - the characters standing in the world (3D, animated).
// Two free CC0 models (Quaternius "Ultimate Modular" man + woman) are loaded once, then cloned
// and dressed differently for every character: suit colour, skin tone, and a 1920s hat
// (tarboosh, turban, chauffeur cap) attached to the head bone.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// How every character looks. suit = jacket colour, hat = what is on the head
export const LOOKS = {
    kaissi:     { model: 'man', suit: '#1c2233', skin: '#9a6b4a', hat: 'tarboosh', tie: '#1a1a1a' },
    elvire:     { model: 'woman', suit: '#1e1416', skin: '#d9b08c', hat: null, hair: '#2a1c14' },
    moramarco:  { model: 'man', suit: '#55595e', skin: '#d6a47e', hat: 'cap', tie: '#222' },
    doorman:    { model: 'man', suit: '#3b2f24', skin: '#7b5236', hat: 'turban', tie: '#3b2f24' },
    christo:    { model: 'man', suit: '#4a4a46', skin: '#c99a76', hat: null, tie: '#1b1b1b' },
    jacoel:     { model: 'man', suit: '#2b2f3a', skin: '#caa07c', hat: null, tie: '#6b1a1a' },
    bishara:    { model: 'man', suit: '#3a2a1c', skin: '#b08560', hat: 'tarboosh', tie: '#5a1a1a' },
    dagaro:     { model: 'man', suit: '#3e4246', skin: '#d6a47e', hat: 'cap', tie: '#222' },
    officer:    { model: 'man', suit: '#8a7a50', skin: '#8f6243', hat: 'tarboosh', tie: '#5a4a2a' },   // عسكري بوليس (khaki)
    escort:     { model: 'man', suit: '#5f5a3c', skin: '#b5855c', hat: 'tarboosh', tie: '#3a3420' },   // another soldier, in the station
    sergeant:   { model: 'man', suit: '#2b3122', skin: '#7a5236', hat: 'tarboosh', tie: '#b08d57' },   // الشاويش: dark green uniform, brass
};

let base = null;
const SIT_THIGH = -Math.PI / 2;   // bone angles for the sitting pose (radians)
const SIT_SHIN = Math.PI / 2;
// right arm bent up, hand at the temple: the police salute (found by trying angles on the model)
const SALUTE_UPPER = [1.6, 0.8, -0.6];
const SALUTE_LOWER = [0, 0, 2.4];

export async function loadPeople() {
    if (base) return base;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const [man, woman] = await Promise.all([
        loader.loadAsync('assets/models/people/man.glb'),
        loader.loadAsync('assets/models/people/woman.glb'),
    ]);
    base = { man, woman };
    return base;
}

function hat(type) {
    const g = new THREE.Group();
    if (type === 'tarboosh') {
        const felt = new THREE.MeshStandardMaterial({ color: '#8e1414', roughness: 0.8 });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 0.17, 20), felt);
        body.position.y = 0.085;
        const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.02, 0.12, 6), new THREE.MeshStandardMaterial({ color: '#111' }));
        tassel.position.set(-0.08, 0.1, -0.06);
        tassel.rotation.z = 0.5;
        g.add(body, tassel);
    } else if (type === 'turban') {
        const cloth = new THREE.MeshStandardMaterial({ color: '#eee6d6', roughness: 1 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.05, 10, 24), cloth);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.04;
        const top = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), cloth);
        top.position.y = 0.05;
        g.add(ring, top);
    } else if (type === 'cap') {
        const cloth = new THREE.MeshStandardMaterial({ color: '#2a2d33', roughness: 0.7 });
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.08, 20), cloth);
        crown.position.y = 0.05;
        const peak = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.015, 0.1), new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.3 }));
        peak.position.set(0, 0.015, 0.14);
        g.add(crown, peak);
    }
    return g;
}

// One character in the world
export class Person {
    constructor(id, look) {
        const source = base[look.model];
        this.id = id;
        this.root = SkeletonUtils.clone(source.scene);
        // make everyone a believable height, whatever units the model file uses
        this.root.updateMatrixWorld(true);   // skinned meshes are measured through their bones: bones must be placed first
        const size = new THREE.Box3().setFromObject(this.root).getSize(new THREE.Vector3());
        this.root.scale.multiplyScalar((look.model === 'woman' ? 1.66 : 1.76) / (size.y || 1));
        this.mixer = new THREE.AnimationMixer(this.root);
        this.actions = {};
        for (const clip of source.animations) this.actions[clip.name] = this.mixer.clipAction(clip);
        this.head = null;

        this.root.traverse((o) => {
            if (o.isBone && /^Head$/i.test(o.name)) this.head = o;
            if (!o.isMesh) return;
            o.castShadow = true;
            o.frustumCulled = false;   // skinned meshes can be culled wrongly when animated
            // each clone needs its own materials, otherwise all people get the same colours
            o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
            for (const m of [o.material].flat()) dress(m, look);
        });

        if (this.head && look.hat) {
            const h = hat(look.hat);
            // the hat sits on top of the head bone; bone space is in the model's own units
            const scale = 1 / this.worldScaleOf(this.head);
            h.scale.setScalar(scale);
            h.position.y = (look.hat === 'cap' ? 0.14 : 0.115) * scale;
            this.head.add(h);
        }

        // invisible, easy-to-hit body for "press E": raycasting thin skinned meshes is unreliable
        this.hitbox = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.9, 8), new THREE.MeshBasicMaterial({ visible: false }));
        this.hitbox.position.y = 0.95;
        this.root.add(this.hitbox);

        this.play('Idle');
        this.turnTarget = null;
    }

    worldScaleOf(object) {
        this.root.updateMatrixWorld(true);
        const s = new THREE.Vector3();
        object.getWorldScale(s);
        return s.x || 1;
    }

    place(spot) {
        this.root.position.set(spot.x, 0, spot.z);
        this.root.rotation.y = spot.rotation;
        this.homeRotation = spot.rotation;
        this.seated = Boolean(spot.seated);
        if (this.seated) this.root.position.y = -0.47;   // hips go down to the chair seat
    }

    play(name, fade = 0.3) {
        const next = this.actions[name] ?? this.actions.Idle;
        if (!next || next === this.current) return;
        next.reset().fadeIn(fade).play();
        this.current?.fadeOut(fade);
        this.current = next;
    }

    // a short gesture (Interact / HitRecieve), then back to idle
    gesture(name) {
        const action = this.actions[name];
        if (!action) return;
        action.reset().setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = false;
        this.play(name, 0.15);
        clearTimeout(this.backTimer);
        this.backTimer = setTimeout(() => this.play('Idle'), action.getClip().duration * 1000 - 200);
    }

    // walk along a list of points {x, z} on the floor; the promise ends when he arrives
    walkTo(points, speed = 1.3) {
        this.path = points.map((p) => new THREE.Vector3(p.x, 0, p.z));
        this.speed = speed;
        this.turnTarget = null;
        this.play('Walk', 0.2);
        return new Promise((resolve) => { this.arrived = resolve; });
    }

    // the police salute: the right hand goes up to the forehead for a moment
    salute(seconds = 1.6) {
        this.path = [];
        this.play('Idle', 0.2);
        this.saluting = true;
        clearTimeout(this.saluteTimer);
        this.saluteTimer = setTimeout(() => { this.saluting = false; }, seconds * 1000);
    }

    // slowly turn to face a point (the player) - or back home when target is null
    lookAt(target) {
        this.turnTarget = target;
    }

    headPosition() {
        const p = new THREE.Vector3();
        (this.head ?? this.root).getWorldPosition(p);
        if (!this.head) p.y += 1.6;
        return p;
    }

    update(dt) {
        this.mixer.update(dt);
        if (this.seated) this.sitPose();
        if (this.saluting) this.salutePose();
        if (this.path?.length) this.walkStep(dt);
        let goal = this.homeRotation;
        if (this.turnTarget) {
            goal = Math.atan2(this.turnTarget.x - this.root.position.x, this.turnTarget.z - this.root.position.z);
        }
        let diff = goal - this.root.rotation.y;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        this.root.rotation.y += diff * Math.min(1, dt * 4);
    }

    // The free models have no "sit" animation, so after each animation frame we bend the
    // legs ourselves: thighs forward (flat on the chair), shins straight down.
    sitPose() {
        this.legs ??= ['UpperLegL', 'UpperLegR', 'LowerLegL', 'LowerLegR'].map((name) => this.root.getObjectByName(name));
        const [thighL, thighR, shinL, shinR] = this.legs;
        if (!thighL) return;
        for (const thigh of [thighL, thighR]) thigh.rotation.x += SIT_THIGH;
        for (const shin of [shinL, shinR]) shin.rotation.x += SIT_SHIN;
    }

    // No "salute" animation in the free models either: we turn the arm bones after each frame
    salutePose() {
        this.arm ??= ['UpperArmR', 'LowerArmR'].map((name) => this.root.getObjectByName(name));
        const [upper, lower] = this.arm;
        if (!upper) return;
        upper.rotation.x += SALUTE_UPPER[0]; upper.rotation.y += SALUTE_UPPER[1]; upper.rotation.z += SALUTE_UPPER[2];
        lower.rotation.x += SALUTE_LOWER[0]; lower.rotation.y += SALUTE_LOWER[1]; lower.rotation.z += SALUTE_LOWER[2];
    }

    // one small step towards the next point of the path
    walkStep(dt) {
        const pos = this.root.position;
        const next = this.path[0];
        const dx = next.x - pos.x;
        const dz = next.z - pos.z;
        const distance = Math.hypot(dx, dz);
        const step = this.speed * dt;
        this.homeRotation = Math.atan2(dx, dz);   // face where he walks
        if (distance <= step) {
            pos.set(next.x, 0, next.z);
            this.path.shift();
            if (this.path.length === 0) {
                this.play('Idle', 0.2);
                this.arrived?.();
            }
        } else {
            pos.x += (dx / distance) * step;
            pos.z += (dz / distance) * step;
        }
    }
}

// Re-colour the model's materials by their names in the file
function dress(material, look) {
    const name = material.name;
    if (/^Suit$|^Black$|^Brown$/.test(name)) material.color.set(look.suit);
    else if (/^Skin$/.test(name)) material.color.set(look.skin);
    else if (/^Tie$/.test(name)) material.color.set(look.tie ?? '#222');
    else if (/^Hair/.test(name) && look.hair) material.color.set(look.hair);
    material.roughness = Math.max(material.roughness ?? 0.6, 0.6);
    material.metalness = 0;
}
