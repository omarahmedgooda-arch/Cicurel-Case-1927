// minimap.js - a small map of the villa in the corner of the screen (drawn on a <canvas>).
// It shows the rooms, where the player is (the arrow), and what is still left to do:
// the next step is a big yellow circle, the other steps are small dots.
// Seen from above: north (-z) is at the top, like the map in villa.js. The player stays in the middle.

const SPAN = 20;   // metres of the world shown across the map; the map follows the player

export function drawMap(canvas, engine, targets) {
    const level = engine.level;
    canvas.classList.toggle('d-none', level.name !== 'villa');   // the station needs no map
    if (level.name !== 'villa') return;

    const ctx = canvas.getContext('2d');
    const scale = canvas.width / SPAN;
    const { x, z } = engine.camera.position;
    const px = (wx) => canvas.width / 2 + (wx - x) * scale;    // world x -> canvas x (player in the middle)
    const pz = (wz) => canvas.height / 2 + (wz - z) * scale;   // world z -> canvas y
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const here = engine.area;

    // the whole plot inside the garden wall, then the street, garden and the rooms of the house
    ctx.fillStyle = '#3c4a2a';
    ctx.fillRect(px(-12), pz(-8), 24 * scale, 29 * scale);
    for (const area of level.areas) {
        const [x1, z1, x2, z2] = area.box;
        const outside = area.name === 'garden' || area.name === 'gate';
        ctx.fillStyle = outside ? (area.name === 'garden' ? '#3c4a2a' : '#5b5243') : (area === here ? '#8a6d3b' : '#3a2f25');
        ctx.fillRect(px(x1), pz(z1), (x2 - x1) * scale, (z2 - z1) * scale);
        if (outside) continue;
        ctx.strokeStyle = '#b08d57';
        ctx.lineWidth = 1;
        ctx.strokeRect(px(x1) + 0.5, pz(z1) + 0.5, (x2 - x1) * scale - 1, (z2 - z1) * scale - 1);
        ctx.fillStyle = '#f3e9d2';
        ctx.font = `${Math.max(8, scale * 1.4)}px Amiri, serif`;
        ctx.textAlign = 'center';
        ctx.direction = 'rtl';
        ctx.fillText(area.label.replace('أوضة ', ''), px((x1 + x2) / 2), pz((z1 + z2) / 2) + 3);
    }

    // what is left to do: the first one is the next step
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 250);
    targets.forEach((t, i) => {
        // a target outside the map stays on its edge, so it still shows the way
        const cx = Math.min(canvas.width - 5, Math.max(5, px(t.x)));
        const cy = Math.min(canvas.height - 5, Math.max(5, pz(t.z)));
        ctx.beginPath();
        ctx.arc(cx, cy, i === 0 ? 3 + pulse * 3 : 2.5, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? '#ffd23a' : 'rgba(224, 181, 42, 0.75)';
        ctx.fill();
    });

    // the player: an arrow that points where he looks
    const yaw = engine.player.yaw;
    ctx.save();
    ctx.translate(px(x), pz(z));
    ctx.rotate(-yaw);   // yaw 0 = looking at -z = up on the map
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4, 4);
    ctx.lineTo(0, 2);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fillStyle = '#ff5a4a';
    ctx.strokeStyle = '#fff';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}
