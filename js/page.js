// The page: seven rooms, the boxes, the throwing and the talking.
import { PIXEL, Scene, handHeight } from "./scene.js";
import { sound } from "./sound.js";
import { Week, dateOf, dayName, isoOf, sampleWeek } from "./week.js";

const KEY = "not-my-monday";
const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const calmMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const make = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const h = (hours) => `${hours} h`;
const scene = new Scene($("world"), $("back"), $("front"), calmMotion);
const middle = (node) => { const box = node.getBoundingClientRect(); return [box.left + box.width / 2, box.top + box.height / 2]; };

let week;
let isSample = true;
let before = null; // the last state, for Undo
let busy = false;
let openBox = null;

// ---- Keeping it in this browser ----

function load() {
  const today = isoOf(new Date());
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY));
  } catch { /* private window: the week lives until the tab closes */ }
  isSample = !saved?.week;
  try {
    week = saved?.week ? new Week(today, saved.week) : sampleWeek(today);
  } catch { // the saved copy is damaged
    isSample = true;
    week = sampleWeek(today);
  }
}

function save() {
  if (isSample) return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ week }));
  } catch { /* the page still works without it */ }
}

/** While the seven argue, nobody else may touch the week. */
function setBusy(state) {
  busy = state;
  for (const id of ["add", "fresh"]) $(id).disabled = state;
}

/** Change the week, remember how it was, and fly every box that moved. */
async function change(work, sources = {}) {
  before = { data: JSON.stringify(week), isSample };
  await fly(work, sources);
  save();
}

// ---- Drawing ----

const squashOf = (date) => {
  const over = Math.max(0, week.load(date) - week.limit(date));
  return Math.min(11, Math.round(over * 1.4 + (week.load(date) / Math.max(1, week.limit(date)))));
};

function draw() {
  const longest = Math.max(10, ...week.dates.map((date) => week.load(date)));
  $("garden").style.setProperty("--hour", `${Math.min(24, (innerHeight <= 820 && innerWidth > 1000 ? 235 : 320) / longest)}px`);
  $("days").replaceChildren(...week.dates.map(drawDay));
  $("sample").hidden = !isSample;
  $("undo").disabled = busy || !before;
  $("argue").disabled = busy || !week.dates.some((date) => week.room(date) < 0);
  drawScene();
}

function drawScene() {
  const columns = [...$("days").children];
  scene.show(week.dates.map((date, index) => ({
    weekday: dateOf(date).getDay(), mood: week.mood(date), squash: squashOf(date), loaded: week.load(date) > 0,
    left: columns[index].offsetLeft, width: columns[index].offsetWidth,
  })), $("world").offsetWidth, $("world").offsetHeight);
}

function drawDay(date, index) {
  const mood = week.mood(date);
  const load = week.load(date);
  const limit = week.limit(date);
  const day = make("section", `day ${mood}`);
  day.dataset.date = date;
  day.setAttribute("aria-label", `${dayName(date)}, ${load} of ${limit} hours`);

  const bubble = make("div", "bubble");
  bubble.hidden = true;
  bubble.setAttribute("role", "status");

  const stack = make("div", "stack");
  const boxes = week.on(date).sort((a, b) => b.fixed - a.fixed || b.hours - a.hours);
  for (const box of boxes.filter((item) => !item.done)) stack.append(drawBox(box));

  const me = make("div", "me");
  me.style.height = `${handHeight(squashOf(date)) * PIXEL}px`;

  const foot = make("div", "foot");
  foot.append(make("h2", "", dayName(date)), make("p", "when", index === 0 ? "Today" : index === 1 ? "Tomorrow" : dateOf(date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })));
  const bar = make("div", "energy");
  const cells = Math.max(limit, Math.ceil(load));
  for (let cell = 0; cell < Math.min(cells, 16); cell += 1) bar.append(make("i", cell >= load ? "" : cell >= limit ? "over" : "full"));
  const carry = make("div", "carry");
  const less = make("button", "", "-");
  const more = make("button", "", "+");
  less.type = more.type = "button";
  less.disabled = busy || limit <= 0;
  more.disabled = busy || limit >= 16;
  less.setAttribute("aria-label", `${dayName(date)} can carry an hour less`);
  more.setAttribute("aria-label", `${dayName(date)} can carry an hour more`);
  less.addEventListener("click", () => change(() => week.setLimit(date, limit - 1)));
  more.addEventListener("click", () => change(() => week.setLimit(date, limit + 1)));
  carry.append(less, make("span", "", `${load}/${limit} h`), more);
  const done = boxes.filter((box) => box.done).length;
  foot.append(bar, carry);
  if (done) foot.append(make("p", "done", `${done} done!`));

  day.append(bubble, stack, me, foot);
  return day;
}

function drawBox(box) {
  const paint = [...box.name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 4;
  const node = make("button", box.fixed ? "box fixed" : `box paint${paint}`);
  node.type = "button";
  node.dataset.id = box.id;
  node.style.setProperty("--hours", box.hours);
  if (box.name.length > 12) node.style.setProperty("--least", "44px");
  const side = make("span", "hours", h(box.hours));
  if (box.throws > 1) {
    const count = make("span", "throws", `×${box.throws}`);
    count.title = `Thrown ${box.throws} times`;
    side.append(count);
  }
  node.append(make("span", "name", box.name), side);
  node.setAttribute("aria-label", `${box.name}, ${box.hours} ${box.hours === 1 ? "hour" : "hours"}${box.fixed ? ", can't move" : box.due < week.today ? ", late" : `, due ${dayName(box.due)}`}`);
  node.addEventListener("pointerdown", (event) => startDrag(event, box));
  node.addEventListener("click", () => { if (!node.dataset.dragged) showBox(box.id); });
  return node;
}

const dayNode = (date) => $("garden").querySelector(`[data-date="${date}"]`);
const boxNode = (id) => $("garden").querySelector(`[data-id="${id}"]`);

function say(date, line, buttons = []) {
  const bubble = dayNode(date)?.querySelector(".bubble");
  if (!bubble) return;
  bubble.replaceChildren(make("p", "", line));
  if (buttons.length) {
    const row = make("div", "row");
    for (const [label, action] of buttons) {
      const button = make("button", "", label);
      button.type = "button";
      button.addEventListener("click", action);
      row.append(button);
    }
    bubble.append(row);
  }
  bubble.hidden = false;
  if (matchMedia("(max-width: 1000px)").matches) dayNode(date).scrollIntoView({ inline: "center", block: "nearest", behavior: calmMotion ? "auto" : "smooth" });
}

const hush = () => $("garden").querySelectorAll(".bubble").forEach((bubble) => { bubble.hidden = true; });
const tell = (text) => { $("status").textContent = text; };

// ---- Flying boxes ----

const arc = (from, to, lift) => {
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  return [
    { transform: `translate(${dx}px, ${dy}px)`, easing: "cubic-bezier(.2,.7,.5,1)" },
    { transform: `translate(${dx / 2}px, ${Math.min(dy, 0) - lift}px) rotate(${dx < 0 ? 16 : -16}deg)`, easing: "cubic-bezier(.5,0,.8,.4)" },
    { transform: "none" },
  ];
};

/** Put a flying box, and the day it hangs in, in front of the neighbours. */
function lift(node, level) {
  node.style.zIndex = level;
  const day = node.closest(".day");
  if (day) day.style.zIndex = level;
}

async function fly(work, sources = {}) {
  const old = new Map([...$("garden").querySelectorAll(".box")].map((node) => [node.dataset.id, { rect: node.getBoundingClientRect(), day: node.closest(".day").dataset.date }]));
  work();
  draw();
  if (calmMotion) return;
  const flights = [];
  for (const node of $("garden").querySelectorAll(".box")) {
    const from = old.get(node.dataset.id) ?? old.get(sources.newFrom);
    if (!from) {
      flights.push(node.animate([{ transform: "translateY(-260px) rotate(-8deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.5,0,.8,.4)" }).finished);
      continue;
    }
    const to = node.getBoundingClientRect();
    if (Math.abs(from.rect.left - to.left) < 2 && Math.abs(from.rect.top - to.top) < 2) continue;
    const crossed = from.day !== node.closest(".day").dataset.date;
    const stop = crossed ? scene.follow(node) : () => {};
    if (crossed) sound.play("throw");
    lift(node, crossed ? 30 : 5);
    flights.push(node.animate(arc(from.rect, to, crossed ? 150 : 0), { duration: crossed ? 720 : 300 }).finished.then(() => {
      lift(node, "");
      stop();
      if (!crossed) return;
      sound.play("land");
      scene.burst(...middle(node), ["#fff", "#ffe066", "#c9b6d9"], 18);
      node.closest(".day")?.animate([{ transform: "translateY(5px)" }, { transform: "translateY(-3px)" }, { transform: "none" }], { duration: 200 });
    }));
  }
  await Promise.all(flights);
}

/** Over the wall, and straight back. */
async function bounce(id, date) {
  const node = boxNode(id);
  const target = dayNode(date);
  if (calmMotion || !node || !target) return;
  const from = node.getBoundingClientRect();
  const to = target.querySelector(".stack").getBoundingClientRect();
  const dx = to.left - from.left;
  const dy = to.bottom - from.top - 60;
  lift(node, 30);
  sound.play("throw");
  const stop = scene.follow(node);
  setTimeout(() => {
    sound.play("no");
    scene.burst(...middle(node), ["#ff3355", "#ff7a00", "#fff"], 30);
    $("world").animate([{ transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-3px)" }, { transform: "none" }], { duration: 220 });
  }, 480);
  await node.animate([
    { transform: "none" }, { transform: `translate(${dx * 0.5}px, ${Math.min(dy, 0) - 150}px) rotate(14deg)` },
    { transform: `translate(${dx * 0.86}px, ${dy * 0.5}px)`, offset: 0.52 },
    { transform: `translate(${dx * 0.4}px, ${Math.min(dy, 0) - 90}px) rotate(-150deg)`, offset: 0.78 }, { transform: "rotate(-360deg)" },
  ], { duration: 950, easing: "ease-in-out" }).finished;
  stop();
  lift(node, "");
}

/** A big word over a day, for a moment. */
function shout(date, word) {
  const pop = make("b", "shout", word);
  dayNode(date)?.append(pop);
  setTimeout(() => pop.remove(), 1100);
}

// ---- Asking a day ----

async function throwBox(id, date) {
  if (busy || !date) return;
  const box = week.find(id);
  if (!box || box.date === date) return;
  hush();
  const reply = week.ask(id, date);
  if (reply.answer === "yes") {
    await change(() => week.move(id, date));
    say(date, reply.line);
    tell(`${box.name} is on ${dayName(date)} now.`);
  } else if (reply.answer === "no") {
    await bounce(id, date);
    shout(date, "NOPE");
    const news = `${dayName(date)} said no.`;
    tell(news);
    await wait(750);
    if ($("status").textContent === news && !busy) say(date, reply.line); // unless something else happened meanwhile
  } else {
    say(date, reply.line, [
      ["Deal", async () => {
        hush();
        await change(() => week.accept(reply.deal), { newFrom: id });
        shout(date, "DEAL!");
        sound.play("deal");
        tell("They shook hands on it.");
      }],
      ["No deal", () => { hush(); tell("The box stays where it is."); }],
    ]);
    tell(`${dayName(date)} wants something back.`);
  }
}

async function argue() {
  $("garden").scrollIntoView({ block: "end", behavior: calmMotion ? "auto" : "smooth" });
  if (busy) return;
  setBusy(true);
  hush();
  draw();
  const start = { data: JSON.stringify(week), isSample };
  const pace = calmMotion ? 700 : 1000;
  let deals = 0;
  tell("They're talking it over.");
  for (let step = week.nextArgument(); step; step = week.nextArgument()) {
    say(step.from, step.ask);
    await wait(pace);
    say(step.date, step.line);
    await wait(pace * 1.1);
    await change(() => week.settle(step), { newFrom: step.id });
    deals += 1;
    shout(step.date, "DEAL!");
    sound.play("deal");
    await wait(500);
  }
  before = start;
  setBusy(false);
  draw();
  const left = week.tooMuch();
  if (left) {
    const crushed = week.dates.reduce((a, b) => (week.room(a) <= week.room(b) ? a : b));
    say(crushed, "We tried. It doesn't fit.");
    tell(`${left.hours} ${left.hours === 1 ? "hour" : "hours"} too many, and no argument fixes that. Drop, shrink or ask for more time on: ${left.names.join(", ")}.`);
  } else {
    scene.celebrate(5000);
    sound.play("win");
    say(week.today, "See? We only had to talk.");
    tell(`${deals} ${deals === 1 ? "deal" : "deals"}. All seven are standing${week.boxes.some((box) => !box.done && box.due < week.today) ? "" : ", and nobody misses a deadline"}.`);
  }
}

// ---- Dragging, with a mouse. On a touch screen a tap opens the box. ----

function startDrag(event, box) {
  if (event.pointerType !== "mouse" || event.button !== 0 || busy) return;
  const node = event.currentTarget;
  const from = { x: event.clientX, y: event.clientY };
  let ghost = null;
  const over = (at) => document.elementsFromPoint(at.clientX, at.clientY).map((item) => item.closest?.(".day")).find(Boolean);
  const move = (at) => {
    if (!ghost && Math.hypot(at.clientX - from.x, at.clientY - from.y) > 6) {
      const rect = node.getBoundingClientRect();
      ghost = node.cloneNode(true);
      ghost.classList.add("ghost");
      Object.assign(ghost.style, { width: `${rect.width}px`, height: `${rect.height}px`, left: `${rect.left}px`, top: `${rect.top}px` });
      document.body.append(ghost);
      node.classList.add("lifted");
      node.dataset.dragged = "yes";
    }
    if (!ghost) return;
    ghost.style.transform = `translate(${at.clientX - from.x}px, ${at.clientY - from.y}px) rotate(-4deg)`;
    $("garden").querySelectorAll(".day").forEach((day) => day.classList.toggle("target", day === over(at)));
  };
  const drop = (at) => {
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", drop);
    removeEventListener("pointercancel", drop);
    if (!ghost) return;
    ghost.remove();
    node.classList.remove("lifted");
    setTimeout(() => delete node.dataset.dragged, 0);
    $("garden").querySelectorAll(".target").forEach((day) => day.classList.remove("target"));
    if (at.type === "pointerup") throwBox(box.id, over(at)?.dataset.date);
  };
  addEventListener("pointermove", move);
  addEventListener("pointerup", drop);
  addEventListener("pointercancel", drop);
}

// ---- The two dialogs ----

function options(select, dates, chosen) {
  select.replaceChildren(...dates.map((date) => {
    const option = make("option", "", dayName(date) + (date === week.today ? " (today)" : ""));
    option.value = date;
    option.selected = date === chosen;
    return option;
  }));
}

function showBox(id) {
  if (busy) return;
  const box = week.find(id);
  openBox = id;
  hush();
  $("box-name").textContent = box.name;
  $("box-about").textContent = box.fixed
    ? `${h(box.hours)}, bolted to ${dayName(box.date)}.`
    : `${h(box.hours)}, ${box.due < week.today ? "already late" : `due ${dayName(box.due)}`}.${box.throws ? ` You've put it off ${box.throws === 1 ? "once" : `${box.throws} times`}.` : ""}`;
  $("box-move").hidden = box.fixed || box.due < week.today;
  const tomorrow = week.dates[week.dates.indexOf(box.date) + 1];
  $("box-tomorrow").hidden = !tomorrow;
  if (tomorrow) $("box-tomorrow").textContent = `Throw to ${dayName(tomorrow)}`;
  options($("box-day"), week.dates.filter((date) => date !== box.date), tomorrow);
  $("box-dialog").showModal();
}

function showAdd() {
  if (busy) return;
  hush();
  $("add-form").reset();
  options($("add-date"), week.dates, week.today);
  options($("add-due"), week.dates, week.dates[6]);
  $("add-say").textContent = "";
  matchKind();
  $("add-dialog").showModal();
}

function matchKind() {
  const fixed = $("add-form").elements.kind.value === "fixed";
  $("due-row").hidden = fixed;
  $("weekly-row").hidden = !fixed;
}

async function addBox(event) {
  event.preventDefault();
  const form = $("add-form").elements;
  const fixed = form.kind.value === "fixed";
  const wasSample = isSample;
  const trial = new Week(week.today, JSON.parse(JSON.stringify(week)));
  const values = { name: form.name.value, hours: Number(form.hours.value), date: form.date.value, due: form.due.value, fixed, weekly: fixed && form.weekly.checked };
  const checked = trial.add(values);
  if (!checked.ok) {
    $("add-say").textContent = checked.reason;
    return;
  }
  $("add-dialog").close();
  form.name.value = "";
  await change(() => { week.add(values); isSample = false; });
  tell(`${values.name.trim()} landed on ${dayName(values.date)}.${wasSample ? " This is your week now, saved in this browser." : ""}`);
}

// ---- Start ----

function download() {
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  const link = make("a");
  link.href = URL.createObjectURL(new Blob([week.calendar(stamp)], { type: "text/calendar" }));
  link.download = "not-my-monday.ics";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  tell("The calendar file is in your downloads. Open it to add the plan to your calendar.");
}

function start() {
  load();
  draw();
  const late = week.inherited;
  if (late.length) {
    say(week.today, `Yesterday left me ${late.length === 1 ? "a box" : `${late.length} boxes`}. Not even a note.`);
    save();
  } else {
    const worst = week.dates.find((date) => week.mood(date) === "strike") ?? week.dates.find((date) => week.room(date) < 0);
    if (worst) say(worst, "Who keeps throwing these over my wall?");
  }
  $("argue").addEventListener("click", argue);
  $("sound").addEventListener("click", () => {
    const on = sound.toggle();
    $("sound").textContent = on ? "Sound: on" : "Sound: off";
    $("sound").setAttribute("aria-pressed", String(on));
  });
  new ResizeObserver(drawScene).observe($("world"));
  $("add").addEventListener("click", showAdd);
  $("fresh").addEventListener("click", async () => {
    await change(() => { week = new Week(week.today); isSample = false; });
    tell("Seven empty rooms. Start with what can't move: shifts and classes.");
    showAdd();
  });
  $("undo").addEventListener("click", async () => {
    if (!before || busy) return;
    const state = before;
    hush();
    await fly(() => { week = new Week(week.today, JSON.parse(state.data)); isSample = state.isSample; before = null; });
    if (isSample) { try { localStorage.removeItem(KEY); } catch { /* nothing was kept */ } } else save();
    draw();
    tell("Undone.");
  });
  $("copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(week.planText());
      tell("The plan is copied.");
    } catch {
      tell("This browser didn't allow copying.");
    }
  });
  $("calendar").addEventListener("click", download);
  $("add-form").addEventListener("submit", addBox);
  $("add-form").addEventListener("change", matchKind);
  for (const button of document.querySelectorAll("[data-close]")) button.addEventListener("click", () => button.closest("dialog").close());
  const fromBox = (action) => () => { $("box-dialog").close(); action(openBox); };
  $("box-done").addEventListener("click", fromBox(async (id) => {
    const { name, date } = week.find(id);
    await change(() => { week.find(id).done = true; });
    say(date, "One less. My knees say thank you.");
    tell(`${name} is done.`);
  }));
  $("box-remove").addEventListener("click", fromBox(async (id) => {
    const { name } = week.find(id);
    await change(() => week.remove(id));
    tell(`${name} is gone. Undo brings it back.`);
  }));
  $("box-tomorrow").addEventListener("click", fromBox((id) => throwBox(id, week.dates[week.dates.indexOf(week.find(id).date) + 1])));
  $("box-throw").addEventListener("click", fromBox((id) => throwBox(id, $("box-day").value)));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && week.today !== isoOf(new Date()) && !busy) location.reload();
  });
}

start();
