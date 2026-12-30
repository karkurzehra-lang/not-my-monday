# Not My Monday

Every day of your week is a different you. Throw your work over the wall, and tomorrow's you is allowed to say no.

An entry for [Cosmo Hacks 2026](https://cosmohacks.devpost.com/).

## The problem

Students who also work put things off to "tomorrow". Tomorrow looks empty, because nobody asks tomorrow. By the end of the week, one day is carrying everything.

## How it works

Seven versions of you stand in seven rooms, starting today. A box is a job, and its height is its hours. Steel boxes are shifts and classes, which can't move.

- Throw a box to another day. That day answers: yes, no, or "only if you take this one".
- A day refuses a box after its deadline, or one it can't carry.
- Put the same job off three times and the next day wants the first hour done now.
- **Let them argue** makes the seven swap and split boxes until everyone can stand. If the week can't fit, it says by how many hours.
- Take the plan away as text or a calendar file.

The week is saved in your own browser. There is no account, no server and no AI in the app.

## Files

- `js/week.js`: the rules, with no page in them
- `js/page.js`: the rooms, the throwing and the talking
- `js/scene.js`: the pixel world, drawn from rectangles in code
- `js/sound.js`: small game noises, off until you turn them on
- `tests/week.test.mjs`: run with `node --test "tests/*.test.mjs"`

To run it, serve this folder over HTTP.

## Credits

Built by Zehra Karkur with Claude, an AI assistant, which helped with the idea, code and text. Fonts: Press Start 2P and Jersey 15, under the SIL Open Font License.
