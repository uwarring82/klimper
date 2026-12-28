/* Mechanical typewriter. Short, reusable mono impulses, rendered on first use. */
(() => {
  'use strict';
  const rate = 32000, cache = new Map(), voices = [];
  let ctx, muted = false;

  function unlock() {
    muted = false;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        // Start a silent frame in the touch event for mobile WebKit.
        const s = ctx.createBufferSource();
        s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
        s.connect(ctx.destination);
        s.start();
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch { /* Writing also works without audio. */ }
  }

  function render(kind) {
    const length = { letter: .15, space: .19, backspace: .18, return: .72, bell: .7 }[kind];
    const buffer = ctx.createBuffer(1, Math.ceil(length * rate), rate);
    const y = buffer.getChannelData(0);

    // Damped resonances of the platen, frame and metal type bar.
    function mode(start, hz, tau, amp) {
      const w = 2 * Math.PI * hz / rate, r = Math.exp(-1 / (rate * tau));
      const k = 2 * r * Math.cos(w), end = Math.min(y.length, (start + tau * 7) * rate);
      let a = 0, b = -amp * Math.sin(w) / r;
      for (let i = Math.round(start * rate); i < end; i++) {
        y[i] += a;
        const next = k * a - r * r * b;
        b = a;
        a = next;
      }
    }
    function noise(start, tau, amp, tone) {
      const r = Math.exp(-1 / (rate * tau));
      let low = 0, high = 0;
      for (let i = Math.round(start * rate); i < y.length && amp > .0001; i++) {
        low += tone * (Math.random() * 2 - 1 - low);
        high += .055 * (low - high);
        y[i] += amp * (low - high);
        amp *= r;
      }
    }
    function hit(t, volume, pitch) {
      noise(t, .0036, .86 * volume, .58);
      noise(t + .001, .011, .43 * volume, .22);
      mode(t, 181 * pitch, .014, .22 * volume);
      mode(t, 497 * pitch, .009, .18 * volume);
      mode(t, 1114 * pitch, .005, .12 * volume);
      mode(t, 2378 * pitch, .009, .055 * volume);
      mode(t, 3640 * pitch, .015, .019 * volume);
    }

    if (kind === 'bell' || kind === 'return') {
      if(kind === 'bell'){
      const level = 1.24;
      noise(0, .002, .14, .6);
      mode(0, 1306, .117, .109 * level);
      mode(0, 1314, .094, .040 * level);
      mode(0, 2847, .049, .036 * level);
      mode(0, 4461, .023, .017 * level);
      } else {
        hit(.019, .56, .8);
        noise(.033, .096, .172, .29);
        for (let i = 0; i < 17; i++) {
          const t = .042 + .008 * i + .00026 * i * i;
          noise(t, .0028, .19, .45);
          mode(t, 842 - 13 * i, .004, .038);
        }
        hit(.26, .77, .66);
        hit(.286, .26, .88);
      }
    } else {
      hit(0, .48, 1.16);
      if (kind === 'space') {
        hit(.014, .84, .64);
        mode(.015, 306, .023, .15);
        hit(.075, .37, .88);
      } else if (kind === 'backspace') {
        hit(.013, .72, .87);
        hit(.034, .48, 1.32);
        hit(.064, .22, .97);
      } else {
        hit(.011, 1, 1);
        hit(.048, .28, 1.23);
      }
    }
    return buffer;
  }

  function retire(voice) {
    const t = ctx.currentTime;
    voice.gain.gain.setValueAtTime(voice.gain.gain.value, t);
    voice.gain.gain.linearRampToValueAtTime(0, t + .008);
    voice.source.stop(t + .01);
  }

  function play(kind) {
    if (muted) return;
    if (ctx?.state !== 'running') unlock();
    if (!ctx) return;
    if (!cache.has(kind)) cache.set(kind, render(kind));
    if (voices.length >= 6) retire(voices.shift());
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = cache.get(kind);
    if (kind !== 'bell' && kind !== 'return') source.playbackRate.value = .964 + Math.random() * .072;
    gain.gain.setValueAtTime(.32 + Math.random() * .045, ctx.currentTime);
    source.connect(gain).connect(ctx.destination);
    const voice = { source, gain };
    voices.push(voice);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      const i = voices.indexOf(voice);
      if (i !== -1) voices.splice(i, 1);
    };
    source.start();
  }

  window.Klang = {
    unlock,
    key(kind = 'letter') { play(['space', 'backspace', 'return'].includes(kind) ? kind : 'letter'); },
    bell() { play('bell'); },
    stop() { muted = true; voices.splice(0).forEach(retire); }
  };
})();
