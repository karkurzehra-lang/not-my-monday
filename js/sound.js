// Small game noises, made on the spot. Silent until the visitor turns them on.
const TUNES = {
  throw: [[330, 0], [440, 0.05], [587, 0.1]],
  land: [[110, 0], [82, 0.05]],
  no: [[196, 0], [147, 0.12], [98, 0.24]],
  deal: [[523, 0], [659, 0.08], [784, 0.16]],
  win: [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3], [784, 0.42], [1047, 0.52]],
};
let audio = null;

export const sound = {
  on: false,
  toggle() {
    this.on = !this.on;
    if (this.on) {
      audio ??= new AudioContext();
      audio.resume();
      this.play("deal");
    }
    return this.on;
  },
  play(name) {
    if (!this.on || !audio) return;
    for (const [pitch, delay] of TUNES[name]) {
      const at = audio.currentTime + delay;
      const tone = audio.createOscillator();
      const level = audio.createGain();
      tone.type = "square";
      tone.frequency.value = pitch;
      level.gain.setValueAtTime(0.05, at);
      level.gain.exponentialRampToValueAtTime(0.0005, at + 0.13);
      tone.connect(level).connect(audio.destination);
      tone.start(at);
      tone.stop(at + 0.14);
    }
  },
};
