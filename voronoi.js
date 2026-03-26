const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

let width = canvas.width = window.innerWidth;
let height = canvas.height = window.innerHeight;

const NUM_POINTS  = 60;
let DISTORTION    = 0.3;  // 歪みの強さ（スライダーで変更可）
const points = [];

for (let i = 0; i < NUM_POINTS; i++) {
    points.push(createPoint(
        Math.random() * width,
        Math.random() * height
    ));
}

function createPoint(x, y) {
    return {
        x,
        y,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        hue: Math.random() * 360,
        hueSpeed: (Math.random() - 0.5) * 0.5
    };
}

// Sutherland-Hodgman half-plane clipping
// Keep vertices on the side of seed point p (closer to p than q)
function clipPolygon(poly, px, py, qx, qy) {
    if (poly.length === 0) return [];

    const mx = (px + qx) / 2;
    const my = (py + qy) / 2;
    const dx = qx - px;
    const dy = qy - py;

    const out = [];

    for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];

        const da = (a.x - mx) * dx + (a.y - my) * dy;
        const db = (b.x - mx) * dx + (b.y - my) * dy;

        if (da <= 0) out.push(a);

        if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
            const t = da / (da - db);
            out.push({
                x: a.x + t * (b.x - a.x),
                y: a.y + t * (b.y - a.y)
            });
        }
    }

    return out;
}

function computeCell(idx) {
    const p = points[idx];

    let poly = [
        { x: 0,     y: 0 },
        { x: width, y: 0 },
        { x: width, y: height },
        { x: 0,     y: height }
    ];

    for (let j = 0; j < points.length; j++) {
        if (j === idx) continue;
        const q = points[j];
        poly = clipPolygon(poly, p.x, p.y, q.x, q.y);
        if (poly.length === 0) break;
    }

    return poly;
}

function clipPath(poly) {
    ctx.beginPath();
    ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) {
        ctx.lineTo(poly[i].x, poly[i].y);
    }
    ctx.closePath();
}

function update() {
    for (const p of points) {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0)     { p.x = 0;     p.vx *= -1; }
        if (p.x > width) { p.x = width; p.vx *= -1; }
        if (p.y < 0)     { p.y = 0;     p.vy *= -1; }
        if (p.y > height){ p.y = height; p.vy *= -1; }

        p.hue = (p.hue + p.hueSpeed + 360) % 360;
    }
}

function render(img) {
    ctx.clearRect(0, 0, width, height);

    const cells = points.map((_, i) => computeCell(i));

    // Pass 1: 各セルに歪んだ画像を描画
    for (let i = 0; i < points.length; i++) {
        const poly = cells[i];
        if (poly.length < 3) continue;

        const p = points[i];

        // セルの重心
        const cx = poly.reduce((s, v) => s + v.x, 0) / poly.length;
        const cy = poly.reduce((s, v) => s + v.y, 0) / poly.length;

        // シード点と重心のズレ（正規化）→ 非一様スケール
        const dx = (p.x - cx) / width;
        const dy = (p.y - cy) / height;
        const scaleX = 1 + dx * DISTORTION * 2;
        const scaleY = 1 + dy * DISTORTION * 2;

        ctx.save();
        clipPath(poly);
        ctx.clip();
        ctx.translate(cx, cy);
        ctx.scale(scaleX, scaleY);
        ctx.translate(-cx, -cy);
        ctx.drawImage(img, 0, 0, width, height);
        ctx.restore();
    }

}

function loop(img) {
    update();
    render(img);
    requestAnimationFrame(() => loop(img));
}

canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    points.push(createPoint(
        e.clientX - rect.left,
        e.clientY - rect.top
    ));
});

window.addEventListener('resize', () => {
    width  = canvas.width  = window.innerWidth;
    height = canvas.height = window.innerHeight;
});

const slider = document.getElementById('distSlider');
const distVal = document.getElementById('distVal');
slider.addEventListener('input', () => {
    DISTORTION = parseFloat(slider.value);
    distVal.textContent = DISTORTION.toFixed(3);
});

const img = new Image();
img.onload = () => loop(img);
img.src = 'background.jpg';
