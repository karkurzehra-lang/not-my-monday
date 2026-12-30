// The pixel world: a night city, one open-topped room for each weekday, and seven yous.
// Everything is drawn from rectangles on a small canvas that the page shows 3 times as big.

export const PIXEL = 3;
const FOOT = 44; // height of the ground under the rooms, in pixels of the world
const WALL = 78;
const INK = "#0c0822";

const legs = (squash) => Math.max(2, 7 - Math.ceil(squash / 2));
const torso = (squash) => Math.max(5, 11 - Math.floor(squash / 2));
/** How high the hands are above the floor, in pixels of the world. */
export const handHeight = (squash) => legs(squash) + torso(squash) + 19;

const LOOK = [
  { shirt: "#9b8cff", dark: "#6a58d6", pants: "#6a58d6" },
  { shirt: "#ff7a4d", dark: "#c94a2a", pants: "#34406e" },
  { shirt: "#28c9b0", dark: "#13897c", pants: "#34406e" },
  { shirt: "#ff5fa8", dark: "#c22f78", pants: "#2a2350" },
  { shirt: "#f4f4ff", dark: "#b9bbdc", pants: "#2a2350" },
  { shirt: "#ffd23f", dark: "#d18f17", pants: "#8a2be2" },
  { shirt: "#5be36b", dark: "#2a9c49", pants: "#e8b36b" },
];

const small = (width, height) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
};

// ---- The seven yous ----

const drawn = new Map();

function you(weekday, mood, squash, frame, loaded) {
  const key = [weekday, mood, squash, frame, loaded].join();
  if (drawn.has(key)) return drawn.get(key);
  const art = small(48, 60);
  const c = art.getContext("2d");
  const put = (color, ...rects) => { c.fillStyle = color; for (const [x, y, w, h] of rects) c.fillRect(24 + x, y, w, h); };
  const { shirt, dark, pants } = LOOK[weekday];
  const hair = "#6b2f4a";
  const shine = "#9a4a68";
  const skin = "#ffcfa3";
  const floor = 57;
  const bob = mood === "calm" && frame % 2 ? 1 : 0;
  const L = legs(squash);
  const T = torso(squash) + bob;
  const ty = floor - L - T;
  const hy = ty - 15;
  const wide = squash > 4 ? 1 : 0;
  put(pants, [-5 - wide, floor - L, 4, L], [1 + wide, floor - L, 4, L]);
  put("#fff", [-6 - wide, floor - 2, 5, 2], [1 + wide, floor - 2, 5, 2]);
  put(hair, [-8, hy - 1, 16, 1], [-9, hy, 18, 18], [-10, hy + 4, 20, 13]);
  put(shirt, [-6 - wide, ty, 12 + wide * 2, T]);
  put(dark, [3 + wide, ty, 3, T], [-6 - wide, ty + T - 1, 12 + wide * 2, 1]);
  if (loaded) {
    put(shirt, [-13, hy - 1, 4, 17], [9, hy - 1, 4, 17], [-11, hy + 14, 6, 4], [5, hy + 14, 6, 4]);
    put(dark, [11, hy - 1, 2, 17]);
    put(skin, [-14, hy - 4, 5, 4], [9, hy - 4, 5, 4]);
  } else {
    const up = frame % 2;
    put(shirt, [-10, ty + 1, 4, 7], up ? [6, ty - 6, 4, 9] : [6, ty + 1, 4, 7]);
    put(skin, [-10, ty + 8, 4, 3], up ? [6, ty - 9, 4, 3] : [6, ty + 8, 4, 3]);
  }
  put(skin, [-7, hy + 3, 14, 11], [-6, hy + 14, 12, 1]);
  put(hair, [-7, hy + 2, 14, 3], [-7, hy + 5, 4, 1], [3, hy + 5, 4, 1]);
  put(shine, [-6, hy, 7, 1], [-7, hy + 1, 3, 1]);
  put("#ff9a9a", [-6, hy + 11, 2, 1], [4, hy + 11, 2, 1]);
  const eye = "#1d1238";
  if (mood === "calm") put(eye, [-5, hy + 9, 1, 1], [-4, hy + 8, 1, 1], [-3, hy + 9, 1, 1], [2, hy + 9, 1, 1], [3, hy + 8, 1, 1], [4, hy + 9, 1, 1], [-2, hy + 11, 1, 1], [-1, hy + 12, 2, 1], [1, hy + 11, 1, 1]);
  else if (mood === "busy") {
    put(eye, [-5, hy + 7, 3, 4], [2, hy + 7, 3, 4], [-1, hy + 12, 2, 1]);
    put("#fff", [-5, hy + 7, 1, 1], [2, hy + 7, 1, 1]);
  } else if (mood === "wobbling") {
    put("#fff", [-6, hy + 6, 4, 5], [2, hy + 6, 4, 5]);
    put(eye, [frame % 2 ? -5 : -4, hy + 8, 1, 2], [frame % 2 ? 3 : 4, hy + 8, 1, 2], [-2, hy + 12, 1, 1], [-1, hy + 11, 1, 1], [0, hy + 12, 1, 1], [1, hy + 11, 1, 1]);
    put("#6fd6ff", [8, hy + 2 + (frame % 4), 2, 3]);
  } else {
    put(eye, [-6, hy + 6, 2, 1], [-4, hy + 7, 2, 1], [4, hy + 6, 2, 1], [2, hy + 7, 2, 1], [-5, hy + 9, 3, 1], [2, hy + 9, 3, 1], [-3, hy + 11, 6, 3]);
    put("#fff", [-2, hy + 12, 4, 1]);
  }
  if (weekday === 0) put("#40c4ff", [-8, hy + 2, 16, 3]), put("#b9ecff", [-6, hy + 3, 4, 1], [2, hy + 3, 4, 1]);
  if (weekday === 1) put("#fff", [-4, ty + 3, 5, 4], [1, ty + 4, 1, 2]), put("#7a3d1d", [-3, ty + 3, 3, 1]);
  if (weekday === 2) put("#ffe066", [-7, hy + 6, 6, 1], [-7, hy + 11, 6, 1], [-7, hy + 6, 1, 6], [-2, hy + 6, 1, 6], [1, hy + 6, 6, 1], [1, hy + 11, 6, 1], [1, hy + 6, 1, 6], [6, hy + 6, 1, 6], [-1, hy + 8, 2, 1]);
  if (weekday === 3) put("#25e0ff", [-9, hy - 3, 18, 2], [-11, hy - 1, 3, 4], [8, hy - 1, 3, 4], [-12, hy + 6, 4, 7], [8, hy + 6, 4, 7]);
  if (weekday === 4) put("#fff", [-7, hy - 3, 14, 5], [-9, hy - 8, 18, 5], [-6, hy - 10, 12, 2]), put("#d9dbf2", [-7, hy + 1, 14, 1], [-3, hy - 7, 1, 5], [3, hy - 7, 1, 5]), put("#ff5d5d", [-3, ty, 6, 3]);
  if (weekday === 5) put("#ff3fa4", [-5, hy - 3, 10, 3], [-4, hy - 6, 8, 3], [-2, hy - 9, 4, 3]), put("#ffe066", [-3, hy - 5, 2, 2], [1, hy - 3, 2, 2], [-1, hy - 11, 2, 2]);
  if (weekday === 6) put(eye, [-7, hy + 7, 14, 1], [-7, hy + 7, 6, 4], [1, hy + 7, 6, 4]), put("#ff8bd0", [-6, hy + 8, 2, 1], [2, hy + 8, 2, 1]), put("#ff5d5d", [-8, hy - 2, 16, 4], [-11, hy + 1, 10, 2]);

  // A dark line around the whole figure.
  const out = small(48, 60);
  const o = out.getContext("2d");
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) o.drawImage(art, dx, dy);
  o.globalCompositeOperation = "source-in";
  o.fillStyle = INK;
  o.fillRect(0, 0, 48, 60);
  o.globalCompositeOperation = "source-over";
  o.drawImage(art, 0, 0);
  drawn.set(key, out);
  return out;
}

// ---- The seven rooms. L and Rt are the left and right inner walls, F is the floor. ----

const ROOMS = [
  { wall: "#2b2f7a", line: "#363c93", trim: "#7c86ff", floor: "#4a3b8f" },
  { wall: "#12646b", line: "#1b7a80", trim: "#6ff0d8", floor: "#c97b3d" },
  { wall: "#5a2f3f", line: "#6e3b4d", trim: "#ffb86b", floor: "#7a4526" },
  { wall: "#7a1f6b", line: "#932a82", trim: "#ff7ae0", floor: "#3a2a7a" },
  { wall: "#8c2f2a", line: "#a63d33", trim: "#ffd166", floor: "#d8d4ea" },
  { wall: "#34107a", line: "#43189a", trim: "#25e0ff", floor: "#1c0d4a" },
  { wall: "#0f5fa8", line: "#1b74c4", trim: "#ffe066", floor: "#e8b36b" },
];

const FURNITURE = [
  // Sunday: bed, lamp, moon in the window
  (r, L, Rt, F, t) => {
    r("#8fd3ff", L + 3, F - 66, 17, 17); r("#13225c", L + 4, F - 65, 15, 15); r("#ffeaa0", L + 9, F - 62, 6, 6); r("#13225c", L + 8, F - 63, 4, 4);
    r("#b5651d", L, F - 20, 3, 20); r("#fff", L + 3, F - 13, 7, 5); r("#ff7aa8", L + 3, F - 9, 14, 6); r("#c94a7c", L + 3, F - 4, 14, 2);
    r("#b5651d", Rt - 11, F - 10, 11, 10); r("#7a3d1d", Rt - 9, F - 6, 7, 1); r("#ffd23f", Rt - 9, F - 20, 7, 5); r("#8a6a1a", Rt - 6, F - 15, 1, 5);
    const z = t % 24; r("#fff", Rt - 12, F - 30 - z, 4, 1); r("#fff", Rt - 10, F - 29 - z, 1, 1); r("#fff", Rt - 11, F - 28 - z, 1, 1); r("#fff", Rt - 12, F - 27 - z, 4, 1);
  },
  // Monday: kitchen, fridge and coffee
  (r, L, Rt, F, t) => {
    for (let x = L + 1; x < Rt - 6; x += 8) r("#1b7a80", x, F - 40, 7, 7);
    r("#e8f7ff", L, F - 36, 13, 36); r("#a9c8dd", L, F - 23, 13, 1); r("#a9c8dd", L + 10, F - 32, 1, 6); r("#a9c8dd", L + 10, F - 19, 1, 8); r("#ff5d5d", L + 3, F - 32, 2, 2); r("#ffd23f", L + 6, F - 29, 2, 2);
    r("#f2c48a", Rt - 14, F - 17, 14, 3); r("#a85a2a", Rt - 13, F - 14, 13, 14); r("#7a3d1d", Rt - 11, F - 11, 4, 8); r("#7a3d1d", Rt - 5, F - 11, 4, 8);
    r("#2a2350", Rt - 11, F - 28, 9, 11); r("#ff3b3b", Rt - 9, F - 26, 1, 1); r("#fff", Rt - 9, F - 20, 4, 3);
    const s = t % 12; r("#ffffffaa", Rt - 8 + (s % 4 < 2 ? 0 : 1), F - 30 - s, 1, 3);
  },
  // Tuesday: library
  (r, L, Rt, F, t) => {
    r("#3a1c12", L, F - 62, 14, 62);
    const books = ["#ff5d5d", "#25e0ff", "#ffd23f", "#5be36b", "#ff8bd0", "#9b8cff", "#ff9d4d"];
    for (let shelf = 0; shelf < 5; shelf += 1) {
      r("#8a4f2a", L, F - 50 + shelf * 12, 14, 2);
      for (let b = 0; b < 6; b += 1) r(books[(b * 3 + shelf * 2) % 7], L + 1 + b * 2, F - 59 + shelf * 12 + ((b + shelf) % 3), 2, 9 - ((b + shelf) % 3));
    }
    r("#8a4f2a", Rt - 14, F - 15, 14, 3); r("#5e3318", Rt - 12, F - 12, 2, 12); r("#5e3318", Rt - 3, F - 12, 2, 12);
    r("#28c9b0", Rt - 10, F - 25, 8, 4); r("#ffe9a8", Rt - 9, F - 21, 6, 1); r("#d18f17", Rt - 6, F - 21, 1, 6); r(t % 20 < 18 ? "#ffe9a855" : "#ffe9a822", Rt - 13, F - 20, 13, 5);
  },
  // Wednesday: music room
  (r, L, Rt, F, t) => {
    const beat = t % 6 < 3 ? 1 : 0;
    r("#1a1236", L, F - 34, 13, 34); r("#3b2f6e", L + 1, F - 33, 11, 32);
    for (const y of [F - 27, F - 13]) { r("#0c0822", L + 3 - beat, y - beat, 7 + beat * 2, 7 + beat * 2); r("#ff5fa8", L + 5, y + 2, 3, 3); }
    r("#ffd23f", Rt - 9, F - 14, 9, 9); r("#ffd23f", Rt - 8, F - 20, 7, 6); r("#7a3d1d", Rt - 6, F - 36, 2, 20); r("#fff", Rt - 7, F - 39, 4, 3); r("#1a1236", Rt - 6, F - 12, 3, 3);
    const n = t % 30; r("#25e0ff", L + 16, F - 34 - n, 2, 2); r("#25e0ff", L + 17, F - 39 - n, 1, 6); r("#25e0ff", L + 17, F - 39 - n, 3, 1);
  },
  // Thursday: restaurant kitchen
  (r, L, Rt, F, t) => {
    r("#e9d9c0", L, F - 60, Rt - L, 1);
    for (let i = 0; i < 4; i += 1) { r("#c0c6e0", L + 4 + i * 5, F - 59, 1, 4); r(i % 2 ? "#e07b39" : "#8b93b8", L + 2 + i * 5, F - 55, 4, 5); }
    r("#c0c6e0", L, F - 20, 14, 20); r("#6e7599", L + 2, F - 12, 10, 9); r("#ffb021", L + 3, F - 10, 8, 5); r("#2a2350", L + 2, F - 18, 2, 2); r("#2a2350", L + 6, F - 18, 2, 2);
    r("#2a2350", L + 2, F - 28, 10, 5); r("#2a2350", L + 12, F - 26, 4, 1);
    const f = t % 4; r("#ff7a00", L + 3, F - 23, 2, 3); r("#ffe066", L + 6 + (f % 2), F - 24 + (f > 1 ? 1 : 0), 2, 3); r("#ff7a00", L + 10, F - 23, 1, 3); r("#ff5d5d", L + 4, F - 31 - (f % 2), 2, 2); r("#5be36b", L + 8, F - 30 + (f % 2), 2, 2);
    r("#f2c48a", Rt - 14, F - 17, 14, 3); r("#a85a2a", Rt - 12, F - 14, 12, 14); for (let i = 0; i < 5; i += 1) r(i % 2 ? "#d9dbf2" : "#fff", Rt - 12, F - 19 - i * 2, 10, 2); r("#ffd23f", Rt - 8, F - 31, 3, 3);
  },
  // Friday: disco
  (r, L, Rt, F, t, c) => {
    const colors = ["#ff3fa4", "#25e0ff", "#ffe066", "#5be36b"];
    const mid = Math.round((L + Rt) / 2);
    c.globalAlpha = 0.3;
    for (let i = 0; i < 4; i += 1) {
      const swing = Math.round(Math.sin(t / 9 + i * 1.6) * 22);
      for (let y = 0; y < WALL - 8; y += 3) r(colors[(i + Math.floor(t / 12)) % 4], mid + Math.round((swing * y) / 60) - 2, F - WALL + 8 + y, 3 + Math.floor(y / 14), 3);
    }
    c.globalAlpha = 1;
    for (let x = L; x < Rt; x += 6) r(colors[(Math.floor(x / 6) + Math.floor(t / 5)) % 4], x, F, 5, 3);
    r("#c0c6e0", mid, F - WALL, 1, 6); r("#e8ecff", mid - 4, F - WALL + 6, 9, 9); for (let i = 0; i < 9; i += 1) r((i + Math.floor(t / 2)) % 3 ? "#8b93b8" : "#fff", mid - 4 + (i % 3) * 3, F - WALL + 6 + Math.floor(i / 3) * 3, 2, 2);
    r("#0c0822", L, F - 30, 11, 30); r(colors[Math.floor(t / 6) % 4], L + 2, F - 26, 7, 7); r("#0c0822", L + 4, F - 24, 3, 3); r(colors[Math.floor(t / 6 + 1) % 4], L + 2, F - 13, 7, 7); r("#0c0822", L + 4, F - 11, 3, 3);
    r("#0c0822", Rt - 11, F - 30, 11, 30); for (let i = 0; i < 4; i += 1) r(colors[(i + Math.floor(t / 3)) % 4], Rt - 9 + i * 2, F - 5 - ((t * (i + 2)) % 19), 1, 4 + ((t * (i + 2)) % 19));
  },
  // Saturday: arcade and a palm
  (r, L, Rt, F, t) => {
    r("#ff3fa4", L, F - 44, 14, 44); r("#c22f78", L + 11, F - 44, 3, 44); r("#ffe066", L + 1, F - 42, 10, 5); r("#ff3fa4", L + 3, F - 40, 6, 1); r("#0c0822", L + 1, F - 35, 10, 11);
    r("#5be36b", L + 2 + (Math.floor(t / 3) % 7), F - 27, 3, 1); r("#fff", L + 3 + (t % 6), F - 33 + (Math.floor(t / 2) % 5), 1, 1); r("#25e0ff", L + 2, F - 34, 2, 1); r("#25e0ff", L + 6, F - 34, 2, 1); r("#ffe066", L + 4, F - 32, 2, 1);
    r("#2a2350", L, F - 23, 13, 3); r("#ff5d5d", L + 2, F - 25, 2, 2); r("#ffe066", L + 8, F - 24, 2, 1); r("#0c0822", L + 4, F - 13, 5, 7); r("#ffe066", L + 6, F - 11, 1, 2);
    const s = t % 16 < 8 ? 0 : 1;
    r("#e07b39", Rt - 11, F - 9, 10, 9); r("#b5531f", Rt - 11, F - 9, 10, 2); r("#8a5a2a", Rt - 7, F - 28, 2, 19); r("#a8743c", Rt - 7, F - 24, 2, 2); r("#a8743c", Rt - 7, F - 17, 2, 2);
    r("#2fd46a", Rt - 14 + s, F - 33, 8, 2); r("#2fd46a", Rt - 6 + s, F - 33, 7, 2); r("#1f9c4d", Rt - 15 + s, F - 31, 3, 4); r("#1f9c4d", Rt - 1 + s, F - 31, 2, 4); r("#5be36b", Rt - 10 + s, F - 36, 9, 3);
  },
];

export class Scene {
  /** @param {HTMLElement} world holds both canvases. @param {boolean} still draw without motion. */
  constructor(world, back, front, still) {
    Object.assign(this, { world, back, front, still, days: [], bits: [], followed: new Map(), t: 0, shake: 0 });
    const step = (now) => {
      if (now - (this.last ?? 0) > 82) {
        this.last = now;
        this.t += this.still ? 0 : 1;
        this.paint();
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /** @param {Array} days weekday, mood, squash, loaded and the left and width of each column in CSS pixels */
  show(days, width, height) {
    this.days = days;
    const w = Math.ceil(width / PIXEL);
    const hgt = Math.ceil(height / PIXEL);
    if (this.w !== w || this.h !== hgt) {
      Object.assign(this, { w, h: hgt });
      for (const canvas of [this.back, this.front]) {
        canvas.width = w;
        canvas.height = hgt;
        canvas.style.width = `${w * PIXEL}px`;
        canvas.style.height = `${hgt * PIXEL}px`;
      }
      this.city = this.drawCity();
    }
    this.paint();
  }

  get floor() {
    return this.h - FOOT;
  }

  drawCity() {
    const art = small(this.w, this.h);
    const c = art.getContext("2d");
    const r = (color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
    let seed = 11;
    const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
    const bands = ["#120a36", "#1a0f4a", "#26135e", "#3a1870", "#561f7e", "#7a2a86", "#a43a86", "#d0557f"];
    const top = this.floor - 20;
    bands.forEach((color, i) => {
      const y = Math.round((top * i) / bands.length);
      r(color, 0, y, this.w, this.h - y);
      if (i) for (let x = i % 2; x < this.w; x += 2) r(bands[i - 1], x, y, 1, 1), r(bands[i - 1], x + 1, y + 2, 1, 1);
    });
    const mx = Math.round(this.w * 0.83);
    for (let y = -13; y <= 13; y += 1) { const half = Math.floor(Math.sqrt(13.5 ** 2 - y * y)); r("#fff1b8", mx - half, 22 + y, half * 2, 1); }
    r("#e9cf86", mx - 6, 15, 4, 3); r("#e9cf86", mx + 3, 23, 5, 4); r("#e9cf86", mx - 5, 27, 3, 2); r("#e9cf86", mx + 4, 13, 2, 2);
    for (const [color, light, low, high, step] of [["#3b1a72", "#ff9ac1", 70, 125, 26], ["#1d0f4d", "#ffd97a", 40, 104, 20]]) {
      for (let x = -4; x < this.w;) {
        const w = step + random(14);
        const h = low + random(high - low);
        const y = this.floor - h;
        r(color, x, y, w, h);
        if (random(3) === 0) r(color, x + 5, y - 8, 2, 8), r("#ff4d6d", x + 5, y - 9, 2, 1);
        if (random(3) === 0) r(color, x + w - 11, y - 5, 8, 5);
        for (let yy = y + 5; yy < this.floor - 4; yy += 6) for (let xx = x + 3; xx < x + w - 3; xx += 5) if (random(5) < 2) r(light, xx, yy, 2, 3);
        x += w + random(3);
      }
    }
    // The ground
    r("#1a1040", 0, this.floor + 4, this.w, FOOT);
    for (let x = 0; x < this.w; x += 9) for (let y = 0; y < 5; y += 1) r(random(2) ? "#22154f" : "#140b33", x + (y % 2) * 4, this.floor + 6 + y * 8, 8, 7);
    return art;
  }

  paint() {
    if (!this.city) return;
    const c = this.back.getContext("2d");
    const { t, floor: F } = this;
    const r = (color, x, y, w, h) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h); };
    c.drawImage(this.city, 0, 0);
    for (let i = 0; i < 60; i += 1) if ((i * 7 + Math.floor(t / 4)) % 9) r(i % 5 ? "#fff" : "#9fe8ff", (i * 137) % this.w, (i * 61) % Math.round(F * 0.5), 1, 1);
    const star = t % 170;
    if (star < 14) for (let i = 0; i < 8; i += 1) r(i ? "#ffffff88" : "#fff", this.w * 0.2 + star * 9 - i * 2, 12 + star * 2 - Math.floor(i / 2), 2, 1);

    this.days.forEach((day, index) => {
      const L = Math.round(day.left / PIXEL);
      const R = Math.round((day.left + day.width) / PIXEL);
      const room = ROOMS[day.weekday];
      const bad = day.mood === "strike";
      r(room.wall, L, F - WALL, R - L, WALL);
      for (let y = 0; y < WALL; y += 6) { r(room.line, L, F - WALL + y, R - L, 1); for (let x = (y / 6) % 2 ? 4 : 0; x < R - L; x += 10) r(room.line, L + x, F - WALL + y, 1, 6); }
      r(room.floor, L, F, R - L, 4); r("#00000040", L, F + 3, R - L, 1);
      FURNITURE[day.weekday](r, L + 3, R - 3, F, t + index * 5, c);
      if (bad) { c.globalAlpha = t % 8 < 4 ? 0.42 : 0.12; r("#ff0033", L, F - WALL, R - L, WALL); c.globalAlpha = 1; }
      else if (day.mood === "wobbling" && t % 14 < 2) { c.globalAlpha = 0.4; r("#000", L, F - WALL, R - L, WALL); c.globalAlpha = 1; }
      const post = (x) => { r(INK, x - 1, F - WALL - 4, 5, WALL + 8); r(room.trim, x, F - WALL - 3, 3, WALL + 6); r("#ffffff66", x, F - WALL - 3, 1, WALL + 6); };
      if (index === 0) post(L);
      post(R - 2);
      if (bad) { const x = R - 3; r(INK, x - 1, F - WALL - 10, 7, 6); r(t % 8 < 4 ? "#ff3355" : "#7a1030", x, F - WALL - 9, 5, 5); }
      const jitter = bad ? (t % 2 ? 1 : -1) : day.mood === "wobbling" ? (t % 6 < 3 ? 1 : 0) : 0;
      const hop = this.party && !this.still ? [0, 3, 5, 3][(t + index) % 4] : 0;
      const art = you(day.weekday, this.party ? "calm" : day.mood, day.squash, Math.floor(t / 3) % 4, day.loaded);
      r("#00000055", (L + R) / 2 - 11, F + 1, 22, 2);
      c.drawImage(art, Math.round((L + R) / 2) - 24 + jitter, F - 57 - hop + 1);
      if (bad && t % 5 === 0) this.bits.push({ x: (L + R) / 2 + (Math.random() - 0.5) * 40, y: F - WALL * Math.random(), vx: 0, vy: 0.8, life: 14, color: "#c9b6d9", size: 1 });
    });

    const f = this.front.getContext("2d");
    f.clearRect(0, 0, this.w, this.h);
    const origin = this.world.getBoundingClientRect();
    for (const [node, colors] of this.followed) {
      const box = node.getBoundingClientRect();
      const x = (box.left + box.width / 2 - origin.left) / PIXEL;
      const y = (box.top + box.height / 2 - origin.top) / PIXEL;
      for (let i = 0; i < 7; i += 1) this.bits.push({ x: x + (Math.random() - 0.5) * 26, y: y + (Math.random() - 0.5) * 14, vx: 0, vy: 0.3, life: 9 + Math.random() * 8, color: colors[i % colors.length], size: Math.random() < 0.4 ? 3 : 2 });
    }
    this.bits = this.bits.filter((bit) => bit.life > 0);
    for (const bit of this.bits) {
      f.fillStyle = bit.color;
      f.fillRect(Math.round(bit.x), Math.round(bit.y), bit.size, bit.size);
      bit.x += bit.vx; bit.y += bit.vy; bit.vy += bit.fall ?? 0; bit.life -= 1;
    }
  }

  /** Leave a trail of pixels behind a box until the returned function is called. */
  follow(node) {
    if (this.still) return () => {};
    this.followed.set(node, ["#ffe066", "#ff7ae0", "#25e0ff", "#fff"]);
    return () => this.followed.delete(node);
  }

  /** A burst of pixels at a spot on the page. */
  burst(clientX, clientY, colors, count = 26) {
    if (this.still) return;
    const origin = this.world.getBoundingClientRect();
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      const speed = 1 + Math.random() * 3;
      this.bits.push({ x: (clientX - origin.left) / PIXEL, y: (clientY - origin.top) / PIXEL, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1, fall: 0.22, life: 12 + Math.random() * 10, color: colors[i % colors.length], size: 2 });
    }
  }

  celebrate(ms) {
    this.party = true;
    const colors = ["#ff3fa4", "#25e0ff", "#ffe066", "#5be36b", "#fff"];
    if (!this.still) for (let i = 0; i < 260; i += 1) this.bits.push({ x: Math.random() * this.w, y: -Math.random() * 90, vx: (Math.random() - 0.5) * 0.8, vy: 1.6 + Math.random() * 1.6, life: 60 + Math.random() * 40, color: colors[i % 5], size: i % 3 ? 2 : 3 });
    setTimeout(() => { this.party = false; }, ms);
  }
}
