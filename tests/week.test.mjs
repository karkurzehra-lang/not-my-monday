// Run: node --test "tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { Week, dayName, plusDays, sampleWeek } from "../js/week.js";

const MONDAY = "2027-01-04";
const total = (week) => week.boxes.reduce((sum, box) => sum + box.hours, 0);
const argue = (week) => {
  let steps = 0;
  for (let step = week.nextArgument(); step; step = week.nextArgument()) {
    week.settle(step);
    assert.ok((steps += 1) < 200, "the argument never ends");
  }
  return steps;
};

test("the sample week starts broken and the seven can fix it", () => {
  const week = sampleWeek(MONDAY);
  assert.ok(week.dates.some((date) => week.room(date) < 0));
  const before = total(week);
  assert.ok(argue(week) > 1);
  assert.equal(week.tooMuch(), null);
  assert.equal(total(week), before);
});

test("arguing never loses hours, breaks a deadline or moves a bolted box, in 3,000 random weeks", () => {
  let seed = 7;
  const random = (count) => (seed = (seed * 48271) % 2147483647) % count;
  for (let round = 0; round < 3000; round += 1) {
    const week = new Week(MONDAY);
    for (let index = 0; index < 4 + random(12); index += 1) {
      const from = random(7);
      const fixed = random(4) === 0;
      week.add({ name: `Job ${index}`, hours: 0.5 + random(12) / 2, date: week.dates[from], due: week.dates[from + random(7 - from)], fixed });
    }
    const before = total(week);
    const bolted = week.boxes.filter((box) => box.fixed).map((box) => box.id + box.date + box.hours).join();
    argue(week);
    assert.ok(Math.abs(total(week) - before) < 1e-9);
    assert.equal(week.boxes.filter((box) => box.fixed).map((box) => box.id + box.date + box.hours).join(), bolted);
    for (const box of week.boxes) assert.ok(box.date <= box.due && box.hours > 0);
  }
});

test("a day refuses a box after its deadline and a box that is bolted down", () => {
  const week = new Week(MONDAY);
  const { box } = week.add({ name: "Essay", hours: 2, date: MONDAY, due: plusDays(MONDAY, 1) });
  const shift = week.add({ name: "Shift", hours: 5, date: MONDAY, fixed: true }).box;
  assert.equal(week.ask(box.id, plusDays(MONDAY, 3)).answer, "no");
  assert.equal(week.ask(shift.id, plusDays(MONDAY, 1)).answer, "no");
});

test("after three throws, the next day wants the first hour done today", () => {
  const week = new Week(MONDAY);
  const { box } = week.add({ name: "Essay", hours: 4, date: MONDAY, due: plusDays(MONDAY, 6) });
  for (let day = 1; day <= 3; day += 1) week.move(box.id, plusDays(MONDAY, day));
  const reply = week.ask(box.id, plusDays(MONDAY, 4));
  assert.equal(reply.deal.kind, "firstHour");
  week.accept(reply.deal);
  assert.equal(week.load(plusDays(MONDAY, 3)), 1);
  assert.equal(week.load(plusDays(MONDAY, 4)), 3);
});

test("yesterday's undone box lands on today, and yesterday's shift doesn't", () => {
  const week = new Week(MONDAY);
  week.add({ name: "Essay", hours: 2, date: MONDAY, due: plusDays(MONDAY, 3) });
  week.add({ name: "Shift", hours: 5, date: MONDAY, fixed: true });
  const next = new Week(plusDays(MONDAY, 1), JSON.parse(JSON.stringify(week)));
  assert.deepEqual(next.inherited.map((box) => box.name), ["Essay"]);
  assert.equal(next.load(plusDays(MONDAY, 1)), 2);
});

test("a weekly shift comes back once each week", () => {
  let week = new Week(MONDAY);
  week.add({ name: "Shift", hours: 5, date: plusDays(MONDAY, 4), fixed: true, weekly: true });
  for (let day = 1; day <= 10; day += 1) {
    week = new Week(plusDays(MONDAY, day), JSON.parse(JSON.stringify(week)));
    const shifts = week.boxes.filter((box) => box.name === "Shift");
    assert.equal(shifts.length, 1);
    assert.equal(dayName(shifts[0].date), "Friday");
  }
});

test("a full day never takes a box, even the fourth time it is thrown", () => {
  const week = new Week(MONDAY);
  const { box } = week.add({ name: "Essay", hours: 4, date: MONDAY, due: plusDays(MONDAY, 6) });
  box.throws = 3;
  const tuesday = plusDays(MONDAY, 1);
  week.add({ name: "Shift", hours: 8, date: tuesday, fixed: true });
  const reply = week.ask(box.id, tuesday);
  assert.equal(reply.answer, "no");
  assert.doesNotMatch(reply.line, /1 boxes/);
});
