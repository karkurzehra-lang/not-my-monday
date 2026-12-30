// The rules of the week. No page in here, so the page and the tests share them.
// Seven days start today. Each day is a version of you who can carry so many hours.
// A box is one job. Some boxes are bolted down: a shift or a class can't move.

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const DEFAULT_LIMIT = 8;
const MANY_THROWS = 3;

export const isoOf = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const dateOf = (iso) => {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
};
export const plusDays = (iso, count) => {
  const date = dateOf(iso);
  date.setDate(date.getDate() + count);
  return isoOf(date);
};
export const dayName = (iso) => DAY_NAMES[dateOf(iso).getDay()];
const hoursText = (hours) => `${hours} hour${hours === 1 ? "" : "s"}`;
const half = (hours) => Math.round(hours * 2) / 2;

export class Week {
  /** @param {string} today an ISO date. @param {object} [saved] what toJSON returned earlier. */
  constructor(today, saved = {}) {
    this.today = today;
    this.boxes = (saved.boxes ?? []).map((box) => ({ ...box }));
    this.limits = { ...(saved.limits ?? {}) };
    this.repeats = (saved.repeats ?? []).map((item) => ({ ...item }));
    this.nextId = saved.nextId ?? 1;
    this.inherited = this.moveOldBoxes();
    this.placeRepeats();
  }

  toJSON() {
    return { boxes: this.boxes, limits: this.limits, repeats: this.repeats, nextId: this.nextId };
  }

  get dates() {
    return Array.from({ length: 7 }, (_, index) => plusDays(this.today, index));
  }

  /** Jobs nobody did on earlier days land on today. Old shifts and old done boxes go. */
  moveOldBoxes() {
    const late = [];
    this.boxes = this.boxes.filter((box) => box.date >= this.today || !(box.done || box.fixed));
    for (const box of this.boxes) {
      if (box.date >= this.today) continue;
      late.push(box);
      box.date = this.today;
      box.throws += 1;
    }
    return late;
  }

  /** A weekly shift or class appears once in the seven days that show. */
  placeRepeats() {
    for (const repeat of this.repeats) {
      for (const date of this.dates) {
        if (dateOf(date).getDay() !== repeat.weekday || (repeat.lastPlaced && repeat.lastPlaced >= date)) continue;
        repeat.lastPlaced = date;
        this.put({ name: repeat.name, hours: repeat.hours, date, due: date, fixed: true, repeatId: repeat.id });
      }
    }
  }

  put(box) {
    const full = { id: `b${this.nextId++}`, throws: 0, done: false, fixed: false, ...box };
    this.boxes.push(full);
    return full;
  }

  /** Add a job. A fixed one stays on its day, and can come back every week. */
  add({ name, hours, date, due, fixed = false, weekly = false }) {
    const title = String(name ?? "").trim().slice(0, 40);
    const size = half(Number(hours));
    if (!title) return { ok: false, reason: "Give the box a name." };
    if (!(size >= 0.5 && size <= 12)) return { ok: false, reason: "A box holds between half an hour and 12 hours." };
    if (!this.dates.includes(date)) return { ok: false, reason: "Pick one of the seven days." };
    if (!fixed && due < date) return { ok: false, reason: `It's due before ${dayName(date)}. Pick an earlier day.` };
    if (fixed && weekly) {
      this.repeats.push({ id: `r${this.nextId++}`, name: title, hours: size, weekday: dateOf(date).getDay() });
      this.placeRepeats();
      return { ok: true };
    }
    return { ok: true, box: this.put({ name: title, hours: size, date, due: fixed ? date : due, fixed }) };
  }

  find(id) {
    return this.boxes.find((box) => box.id === id);
  }

  /** Remove a box. A weekly one stops coming back too. */
  remove(id) {
    const box = this.find(id);
    this.boxes = this.boxes.filter((other) => other !== box && !(box?.repeatId && other.repeatId === box.repeatId));
    if (box?.repeatId) this.repeats = this.repeats.filter((repeat) => repeat.id !== box.repeatId);
  }

  on(date) {
    return this.boxes.filter((box) => box.date === date);
  }

  limit(date) {
    return this.limits[dateOf(date).getDay()] ?? DEFAULT_LIMIT;
  }

  setLimit(date, hours) {
    this.limits[dateOf(date).getDay()] = Math.min(16, Math.max(0, hours));
  }

  load(date) {
    return this.on(date).reduce((sum, box) => sum + (box.done ? 0 : box.hours), 0);
  }

  room(date) {
    return this.limit(date) - this.load(date);
  }

  /** calm, busy, wobbling, or on strike. */
  mood(date) {
    const over = -this.room(date);
    if (over > 3) return "strike";
    if (over > 0) return "wobbling";
    return this.load(date) > this.limit(date) * 0.6 ? "busy" : "calm";
  }

  // ---- Throwing one box over the wall ----

  /**
   * What the day on the other side says. Changes nothing.
   * @returns {{answer: "yes"|"no"|"deal", line: string, deal?: object}}
   */
  ask(id, date) {
    const box = this.find(id);
    const name = dayName(date);
    if (!box || box.date === date) return { answer: "no", line: "That's already mine." };
    if (box.fixed) return { answer: "no", line: "That's bolted down. It stays where it is." };
    if (box.due < this.today) return { answer: "no", line: "It's already late. Today keeps it." };
    if (date > box.due) return { answer: "no", line: `It's due ${dayName(box.due)}. I'm ${name}. Read the label.` };
    const later = date > box.date;
    if (later && box.throws >= MANY_THROWS && box.hours > 1 && this.room(date) >= box.hours - 1) {
      return {
        answer: "deal", line: `Throw number ${box.throws + 1}. I'll take it if ${this.nameFor(box.date)} does the first hour.`,
        deal: { kind: "firstHour", id, date },
      };
    }
    if (this.room(date) >= box.hours) return { answer: "yes", line: this.yesLine(box, date) };
    const swap = this.findSwap(box, date);
    if (swap) {
      return {
        answer: "deal", line: `Only if you take “${swap.name}”. ${hoursText(swap.hours)}, it's nothing.`,
        deal: { kind: "swap", id, date, other: swap.id },
      };
    }
    const spare = Math.floor(this.room(date) * 2) / 2;
    if (spare >= 1 && box.hours - spare >= 0.5) {
      return { answer: "deal", line: `I can carry ${hoursText(spare)} of it. Not one minute more.`, deal: { kind: "split", id, date, hours: spare } };
    }
    return { answer: "no", line: this.noLine(date) };
  }

  yesLine(box, date) {
    if (date < box.date) return "Finally, someone plans ahead. Give it here.";
    return [`Fine. ${hoursText(box.hours)}, I can do that.`, "This again? All right.", "It has my name on it by now."][Math.min(box.throws, 2)];
  }

  noLine(date) {
    const boxes = this.on(date).filter((box) => !box.done).length;
    const lines = [boxes > 1 ? `I already have ${boxes} boxes. No.` : "I only have two hands. No.", "Look at my knees. No.", "Not my problem. Not my day.", "Ask Sunday. Sunday owes me."];
    const day = dateOf(date).getDay();
    return day === 0 ? "I'm Sunday. I'm asleep. No." : lines[(day + boxes) % lines.length];
  }

  nameFor(date) {
    return date === this.today ? "today" : dayName(date);
  }

  /** A smaller box the other day could hand back so that both days hold up. */
  findSwap(box, date) {
    return this.on(date)
      .filter((other) => !other.fixed && !other.done && other.hours < box.hours && other.due >= box.date)
      .filter((other) => this.room(date) + other.hours >= box.hours)
      .sort((a, b) => a.hours - b.hours)[0];
  }

  /** Move a box, once the other day said yes. */
  move(id, date) {
    const box = this.find(id);
    if (date > box.date) box.throws += 1;
    box.date = date;
  }

  /** Cut hours off a box and put them on another day. */
  cut(id, hours, date) {
    const box = this.find(id);
    const same = this.on(date).find((other) => other.pieceOf === (box.pieceOf ?? box.id) && !other.done);
    box.pieceOf ??= box.id;
    box.hours -= hours;
    if (same) same.hours += hours;
    else this.put({ name: box.name, hours, date, due: box.due, throws: box.throws, pieceOf: box.pieceOf });
  }

  accept(deal) {
    if (deal.kind === "swap") {
      const from = this.find(deal.id).date;
      this.move(deal.id, deal.date);
      this.move(deal.other, from);
    } else if (deal.kind === "split") {
      this.cut(deal.id, deal.hours, deal.date);
    } else if (deal.kind === "firstHour") {
      const rest = this.find(deal.id).hours - 1;
      this.cut(deal.id, rest, deal.date);
    }
  }

  // ---- Letting them argue ----

  /**
   * The next thing the seven would agree on, or null when nobody is overloaded or nobody
   * can help. Changes nothing: pass the result to settle().
   */
  nextArgument() {
    const over = this.dates.filter((date) => this.room(date) < 0).sort((a, b) => this.room(a) - this.room(b));
    for (const from of over) {
      const boxes = this.on(from).filter((box) => !box.fixed && !box.done);
      const others = (box) => this.dates.filter((date) => date !== from && date <= box.due);
      const excess = -this.room(from);
      const whole = boxes.flatMap((box) => others(box)
        .filter((date) => this.room(date) >= box.hours)
        .map((date) => ({ box, date, miss: Math.abs(box.hours - excess), left: this.room(date) - box.hours })))
        .sort((a, b) => a.miss - b.miss || b.left - a.left)[0];
      if (whole) {
        return { kind: "move", id: whole.box.id, from, date: whole.date, ask: `${dayName(whole.date)}? “${whole.box.name}”. Please.`, line: this.yesLine(whole.box, whole.date) };
      }
      for (const box of boxes) {
        for (const date of others(box)) {
          const swap = this.findSwap(box, date);
          if (swap) return { kind: "swap", id: box.id, other: swap.id, from, date, ask: `Take “${box.name}”?`, line: `If you take “${swap.name}”. Deal?` };
        }
      }
      const part = boxes.flatMap((box) => others(box).map((date) => ({
        box, date, hours: Math.floor(Math.min(this.room(date), excess, box.hours - 0.5) * 2) / 2,
      }))).filter((item) => item.hours >= 0.5).sort((a, b) => b.hours - a.hours)[0];
      if (part) {
        return { kind: "split", id: part.box.id, from, date: part.date, hours: part.hours, ask: `“${part.box.name}”. Even a bit of it?`, line: `${hoursText(part.hours)}. That's my final offer.` };
      }
    }
    return null;
  }

  settle(step) {
    if (step.kind === "move") this.move(step.id, step.date);
    else this.accept(step);
  }

  /** Hours that fit nowhere, and the boxes a person could drop, shrink or ask more time for. */
  tooMuch() {
    const hours = this.dates.reduce((sum, date) => sum + Math.max(0, -this.room(date)), 0);
    if (!hours) return null;
    const names = this.dates.filter((date) => this.room(date) < 0)
      .flatMap((date) => this.on(date).filter((box) => !box.done).sort((a, b) => a.fixed - b.fixed || b.hours - a.hours))
      .map((box) => box.name);
    return { hours, names: [...new Set(names)].slice(0, 3) };
  }

  /** The plan as plain text, one line a day. */
  planText() {
    return this.dates.map((date) => {
      const boxes = this.on(date).filter((box) => !box.done).map((box) => `${box.name} (${box.hours} h)`);
      return `${dayName(date)}: ${boxes.join(", ") || "nothing. Enjoy it."}`;
    }).join("\n");
  }

  /** The plan as a calendar file, one all-day entry for each day that has work. */
  calendar(stamp) {
    const flat = (iso) => iso.replaceAll("-", "");
    const safe = (text) => text.replace(/[\\;,]/g, (mark) => `\\${mark}`);
    const entries = this.dates.flatMap((date) => {
      const boxes = this.on(date).filter((box) => !box.done);
      if (!boxes.length) return [];
      return [
        "BEGIN:VEVENT", `UID:${flat(date)}@not-my-monday`, `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${flat(date)}`, `DTEND;VALUE=DATE:${flat(plusDays(date, 1))}`,
        `SUMMARY:${safe(boxes.map((box) => `${box.name} ${box.hours}h`).join(", "))}`, "END:VEVENT",
      ];
    });
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Not My Monday//EN", ...entries, "END:VCALENDAR", ""].join("\r\n");
  }
}

/** An invented student's week, so the page opens with something to throw. */
export function sampleWeek(today) {
  const week = new Week(today);
  const [d0, d1, d2, d3, d4, d5, d6] = week.dates;
  const fixed = [["Lecture", 3, d0], ["Restaurant shift", 5, d1], ["Lecture", 4, d2], ["Restaurant shift", 6, d4], ["Restaurant shift", 6, d5], ["Lunch with family", 4, d6]];
  for (const [name, hours, date] of fixed) week.add({ name, hours, date, fixed: true });
  const jobs = [
    ["Marketing essay", 7, d1, d3], ["Read chapter 4", 2, d1, d2], ["Laundry", 1, d1, d6],
    ["Call home", 1, d0, d6], ["Food shop", 1, d3, d5], ["Gym", 1.5, d3, d6],
    ["Group slides", 3, d4, d4], ["Exam revision", 4, d4, d6],
  ];
  for (const [name, hours, date, due] of jobs) week.add({ name, hours, date, due });
  return week;
}
