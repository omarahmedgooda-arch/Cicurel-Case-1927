// engine.js - the 3D world: renderer, camera, lights, levels, people and the "press E" system.
// main.js tells it what to do (load a level, start a talk); the engine never talks to the server.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildVilla } from './villa.js';
import { buildStation } from './station.js';
import { Player } from './player.js';
import { loadPeople, Person, LOOKS } from './people.js';
import { setWindowSky } from '../3d/materials.js';

const REACH = 2.6;   // how far "press E" works (meters)

export function webglAvailable() {
    try {
        const canvas = document.createElement('canvas');
        return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
    } catch {
        return false;
    }
}

export class Engine {
    constructor(container) {
        this.container = container;
        this.phone = matchMedia('(pointer: coarse)').matches;

        this.renderer = new THREE.WebGLRenderer({ antialias: !this.phone, powerPreference: 'high-performance' });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.phone ? 1.25 : 1.75));
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.05;
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        // The shadows are drawn again only 20 times a second, not every frame (see frame()):
        // the house never moves, only the people, so nobody notices, and the GPU does half the work
        this.renderer.shadowMap.autoUpdate = false;
        this.frameCount = 0;
        // Slow device? frame() lowers the resolution a little (this is the lowest it goes)
        this.minPixelRatio = this.phone ? 0.75 : 1;
        this.slowTime = 0;
        this.slowFrames = 0;
        container.prepend(this.renderer.domElement);
        this.canvas = this.renderer.domElement;

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color('#05070d');
        this.scene.fog = new THREE.FogExp2('#06080e', 0.045);
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        this.scene.environmentIntensity = 0.12;

        this.camera = new THREE.PerspectiveCamera(70, 1, 0.05, 120);
        this.scene.add(this.camera);

        // sky light + one "sun" (it plays the moon at night). setTimeOfDay() changes their colours.
        this.sky = new THREE.HemisphereLight('#4a5a80', '#1a140c', 0.35);
        this.scene.add(this.sky);
        this.sun = new THREE.DirectionalLight('#8fa6d6', 0.7);
        this.sun.position.set(-12, 20, 18);
        this.sun.castShadow = true;
        this.sun.shadow.mapSize.set(this.phone ? 1024 : 2048, this.phone ? 1024 : 2048);
        Object.assign(this.sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 70 });
        this.scene.add(this.sun, this.sun.target);

        // the detective's torch: a spot light that follows the camera (F to switch)
        this.torch = new THREE.SpotLight('#ffe9c0', 18, 16, 0.5, 0.45, 1.4);
        this.torch.position.set(0.2, -0.15, 0);
        this.torch.target.position.set(0, -0.2, -3);
        this.camera.add(this.torch, this.torch.target);

        this.player = new Player(this.camera, this.canvas);
        this.clock = new THREE.Clock();
        this.level = null;
        this.people = {};          // id -> Person (only the ones in the current level)
        this.focus = null;         // the interactable the player is looking at
        this.onFocus = () => {};   // (info|null) -> HUD prompt
        this.onArea = () => {};    // (area|null) -> HUD place name
        this.director = null;      // cinematic camera control (intro, talks)
        this.raycaster = new THREE.Raycaster();
        this.raycaster.far = REACH;

        new ResizeObserver(() => this.resize()).observe(container);
        this.resize();
        this.renderer.setAnimationLoop(() => this.frame());
    }

    // The intro happens at night (the crime); the investigation happens the next morning.
    setTimeOfDay(time) {
        const day = time === 'day';
        this.scene.background.set(day ? '#a9c4dc' : '#05070d');
        this.scene.fog.color.set(day ? '#c9d3d8' : '#06080e');
        this.sky.color.set(day ? '#dfe8f0' : '#4a5a80');
        this.sky.groundColor.set(day ? '#6b5a40' : '#1a140c');
        this.sky.intensity = day ? 1.6 : 0.35;
        this.sun.color.set(day ? '#fff1d6' : '#8fa6d6');
        this.sun.intensity = day ? 2.4 : 0.7;
        this.scene.environmentIntensity = day ? 0.35 : 0.12;
        this.scene.fog.density = day ? 0.012 : 0.045;
        this.torchOn = !day;   // no torch needed in daylight (F still switches it)
        setWindowSky(day);
    }

    // As the clock runs out the afternoon turns into sunset (progress 0 = start, 1 = maghrib).
    // The last third of the game the sky and the sunlight slowly go orange.
    setSunset(progress) {
        if (this.scene.background.getHexString() === '05070d') return;   // the night intro
        const t = Math.min(1, Math.max(0, (progress - 0.4) / 0.6));
        const mix = (day, dusk) => new THREE.Color(day).lerp(new THREE.Color(dusk), t);
        this.scene.background.copy(mix('#a9c4dc', '#e0905a'));
        this.scene.fog.color.copy(mix('#c9d3d8', '#d49a72'));
        this.sun.color.copy(mix('#fff1d6', '#ff9a50'));
        this.sky.color.copy(mix('#dfe8f0', '#f0b080'));
        this.sky.intensity = 1.6 - 0.5 * t;
    }

    async loadAssets() {
        const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
        const load = (file) => loader.loadAsync(`assets/models/${file}`).then((g) => g.scene).catch(() => null);
        const [chair, lantern] = await Promise.all([load('ChairDamaskPurplegold.glb'), load('Lantern.glb'), loadPeople()]);
        this.models = { chair, lantern };
        this.models.chair?.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    }

    resize() {
        const { clientWidth: w, clientHeight: h } = this.container;
        if (!w || !h) return;
        this.renderer.setSize(w, h, false);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
    }

    // Build and show a level ('villa' or 'station'), with the people who stand in it
    showLevel(name, who = []) {
        if (this.level) this.scene.remove(this.level.group);
        this.levels ??= {};
        this.levels[name] ??= name === 'villa' ? buildVilla(this.models) : buildStation();
        this.level = this.levels[name];
        this.scene.add(this.level.group);

        // phones: fewer lamps (each light costs a lot on a phone GPU)
        if (this.phone) {
            let n = 0;
            this.level.group.traverse((o) => { if (o.isPointLight) o.visible = (n++ % 2 === 0) || o.intensity >= 6; });
        }

        for (const person of Object.values(this.people)) this.scene.remove(person.root);
        this.people = {};
        for (const id of who) this.addPerson(id);

        this.player.placeAt(this.level.spawn, this.level);
        this.scene.fog.density = name === 'station' ? 0.02 : 0.012;
    }

    addPerson(id, spotName = id) {
        const spot = this.level.spots[spotName];
        if (!spot) return null;
        const look = LOOKS[id.replace(/_.*$/, '')] ?? LOOKS.christo;
        const person = new Person(id, look);
        person.place(spot);
        this.scene.add(person.root);
        person.hitbox.userData.interact = { kind: 'npc', id, spot: spotName, label: id };
        this.people[spotName] = person;
        return person;
    }

    // keep a person in the world under another name (a suspect who now sits in the cell)
    renamePerson(spotName, newName) {
        this.people[newName] = this.people[spotName];
        delete this.people[spotName];
    }

    removePerson(spotName) {
        const person = this.people[spotName];
        if (person) this.scene.remove(person.root);
        delete this.people[spotName];
    }

    // What is in front of the player? (centre of the screen, within reach)
    findFocus() {
        if (!this.player.enabled) return null;
        const targets = [...this.level.interactables, ...Object.values(this.people).map((p) => p.hitbox).filter((h) => h.userData.interact)];
        this.raycaster.setFromCamera({ x: 0, y: 0 }, this.camera);
        this.raycaster.far = REACH;
        // walls hide things behind them: include them in the test
        const hits = this.raycaster.intersectObjects([...targets, ...this.level.group.children.filter((o) => o.isMesh && o.geometry.type === 'PlaneGeometry')], true);
        for (const hit of hits) {
            let o = hit.object;
            while (o && !o.userData.interact) o = o.parent;
            if (o) return o;
            if (hit.object.geometry?.type === 'PlaneGeometry') return null;   // a wall is in the way
        }
        // phones: no exact aiming, so also accept the nearest person/clue in front of the player
        if (this.phone) return this.nearestInFront(targets);
        return null;
    }

    nearestInFront(targets) {
        const forward = new THREE.Vector3();
        this.camera.getWorldDirection(forward);
        let best = null;
        let bestDist = 2.2;
        const p = new THREE.Vector3();
        for (const t of targets) {
            t.getWorldPosition(p);
            const to = p.clone().sub(this.camera.position);
            to.y = 0;
            const dist = to.length();
            if (dist < bestDist && to.normalize().dot(new THREE.Vector3(forward.x, 0, forward.z).normalize()) > 0.6) {
                best = t;
                bestDist = dist;
            }
        }
        return best;
    }

    // Find the Person that owns a hitbox
    personOf(object) {
        return Object.values(this.people).find((p) => p.hitbox === object) ?? null;
    }

    frame() {
        const realDt = this.clock.getDelta();
        const dt = Math.min(realDt, 0.05);
        this.frameCount++;
        this.renderer.shadowMap.needsUpdate = this.frameCount % 3 === 0;
        this.adaptResolution(realDt);
        if (!this.level) {
            this.renderer.render(this.scene, this.camera);
            return;
        }
        this.player.obstacles = Object.values(this.people).map((p) => p.root.position);
        this.player.update(dt);
        if (this.director) this.director(dt, this.camera);
        for (const person of Object.values(this.people)) person.update(dt);
        this.level?.update?.(dt);   // small moving parts of a level (the cell door)

        // what the player looks at: checked 10 times a second is enough (it saves work)
        const focus = this.frameCount % 6 === 0 ? this.findFocus() : this.focus;
        if (focus !== this.focus) {
            this.focus = focus;
            this.onFocus(focus ? focus.userData.interact : null);
        }
        const area = this.level.areaAt(this.camera.position.x, this.camera.position.z);
        if (area !== this.area) {
            this.area = area;
            this.onArea(area);
        }

        // the torch flickers very slightly: feels like an old battery
        this.torch.intensity = this.torchOn ? 16 + Math.sin(performance.now() * 0.013) * 0.6 : 0;
        this.renderer.render(this.scene, this.camera);
    }

    // If the game runs slower than about 40 frames a second for 2 seconds, draw it a bit
    // smaller (fewer pixels = faster). It only goes down, never up, so it does not flicker.
    adaptResolution(realDt) {
        if (realDt > 0.5) return;   // the tab was hidden or a file was loading: not a real frame
        this.slowTime += realDt;
        this.slowFrames++;
        if (this.slowTime < 2) return;
        const average = this.slowTime / this.slowFrames;
        this.slowTime = 0;
        this.slowFrames = 0;
        const ratio = this.renderer.getPixelRatio();
        if (average > 1 / 40 && ratio > this.minPixelRatio) {
            this.renderer.setPixelRatio(Math.max(this.minPixelRatio, ratio - 0.25));
            this.resize();
        }
    }

    set torchOn(on) { this._torch = on; }
    get torchOn() { return this._torch ?? true; }

    // Smoothly move the camera to look at a point (talks, cinematic shots). Resolves when done.
    lookAtPoint(x, y, z, seconds = 0.6) {
        return this.lookAtSmooth(new THREE.Vector3(x, y, z), seconds);
    }

    lookAtSmooth(target, seconds = 0.6) {
        const start = new THREE.Quaternion().copy(this.camera.quaternion);
        const helper = this.camera.clone();
        helper.lookAt(target);
        const end = helper.quaternion.clone();
        let t = 0;
        return new Promise((resolve) => {
            this.director = (dt, camera) => {
                t += dt / seconds;
                camera.quaternion.slerpQuaternions(start, end, Math.min(1, t * t * (3 - 2 * t)));
                if (t >= 1) {
                    this.director = null;
                    // keep the player's yaw/pitch in sync with where the camera now looks
                    const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
                    this.player.yaw = e.y;
                    this.player.pitch = e.x;
                    resolve();
                }
            };
        });
    }
}
