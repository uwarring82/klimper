/* Short mechanical impulses. One sample clock per stroke keeps the two contacts in sync. */
(() => {
  'use strict';
  const rate = 32000, cache = new Map(), voices = [];
  const labels = '^1234567890ß´qwertzuiopü+asdfghjklöä#yxcvbnm,.-';
  const shifted = '°!"§$%&/()=?\u0060QWERTZUIOPÜ*ASDFGHJKLÖÄ\u0027YXCVBNM;:_';
  let ctx, muted = false, stroke = 0;

  function unlock() {
    muted = false;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
        // Start a silent frame during the touchscreen gesture for mobile WebKit.
        const s = ctx.createBufferSource();
        s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
        s.connect(ctx.destination);
        s.start();
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch { /* The editor also works without audio. */ }
  }

  function barIndex(char) {
    if (!char) return 22;
    const c = String(char)[0];
    const pos = Math.max(labels.indexOf(c), shifted.indexOf(c));
    return pos < 0 ? 22 : pos;
  }

  function render(kind, hardness, bar, alternative) {
    const length = { letter: .19, space: .21, backspace: .18, return: .72, bell: .7 }[kind];
    const buffer = ctx.createBuffer(1, Math.ceil(length * rate), rate);
    const y = buffer.getChannelData(0);

    // Impulse response of a damped mode. Frequencies of the frame and platen
    // are fixed. Only the stem of the typebar has key-dependent resonances.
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

    function chassis(t, v) {
      mode(t, 171, .013, .21 * v);
      mode(t, 436, .009, .13 * v);
      mode(t, 927, .007, .071 * v);
      mode(t, 2483, .011, .031 * v);
    }

    function click(t, v, brightness) {
      noise(t, .0031, .68 * v, brightness);
      noise(t + .0007, .008, .29 * v, .25);
      chassis(t, v);
    }

    if (kind === 'bell') {
      noise(0, .002, .14, .6);
      mode(0, 1306, .117, .135);
      mode(0, 1314, .094, .05);
      mode(0, 2847, .049, .045);
      mode(0, 4461, .023, .021);
    } else if (kind === 'return') {
      click(.019, .56, .54);
      mode(.021, 294, .019, .09);
      noise(.033, .096, .172, .29);
      for (let i = 0; i < 17; i++) {
        const t = .042 + .008 * i + .00026 * i * i;
        noise(t, .0028, .19, .45);
        mode(t, 842 - 13 * i, .004, .038);
      }
      click(.26, .77, .44);
      mode(.26, 119, .023, .19);
      click(.286, .26, .5);
    } else {
      const edge = .34 + .4 * hardness;
      const release = alternative ? .006 : 0;
      // Keycap contact and the free play of the linkages.
      click(0, .39, edge);
      mode(.0006, 679, .007, .045);
      noise(.006, .0035, .15, .55);
      noise(.013, .012, .075, .38);
      if (kind === 'space') {
        click(.025, .81, .38);
        mode(.025, 285, .023, .18);
        mode(.025, 716, .011, .06);
        click(.084 + release, .32, .42);
      } else if (kind === 'backspace') {
        click(.017, .58, .54);
        click(.035, .46, .71);
        mode(.036, 1689, .017, .055);
        click(.068 + release, .23, .46);
      } else {
        const t = .056 - .014 * hardness;
        const pitch = 1 + .029 * Math.sin(bar * 1.821) + .012 * Math.cos(bar * .33);
        const metal = .68 + .52 * hardness;
        // The type meets the ribbon and paper after a 42–56 ms flight. A hard
        // stroke excites more high-frequency components of the same assembly.
        click(t, .88, edge);
        noise(t, .00165, .49 * metal, .78);
        noise(t + .0003, .006, .32, .167);
        mode(t, 269, .008, .14);
        mode(t, 614, .005, .083);
        mode(t, 1231 * pitch, .009, .082 * metal);
        mode(t, 2973 * pitch, .012, .043 * metal);
        mode(t, 4820 * pitch, .006, .027 * metal);
        // Escapement pawl and felt stop after rebound.
        noise(t + .008, .0018, .23, .65);
        mode(t + .008, 2167, .006, .038);
        click(.093 + release, .19, .31);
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

  function play(kind, power = .5, char = '') {
    if (muted) return;
    if (ctx?.state !== 'running') unlock();
    if (!ctx) return;
    const key = kind !== 'bell' && kind !== 'return';
    const p = Number.isFinite(power) ? Math.min(1, Math.max(0, power)) : .5;
    const bar = kind === 'letter' ? barIndex(char) : 0;
    const band = key ? Math.round(p * 4) : 0;
    const alt = key ? (++stroke % 2) : 0;
    const id = [kind, band, bar, alt].join('/');
    if (!cache.has(id)) {
      // Bound the cache even when a pressure-sensitive pen visits all levels.
      if (cache.size >= 96) cache.delete(cache.keys().next().value);
      cache.set(id, render(kind, band / 4, bar, alt));
    }
    if (voices.length >= 8) retire(voices.shift());
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = cache.get(id);
    gain.gain.setValueAtTime(key ? (.17 + .28 * p) * (.98 + .04 * Math.random()) : .34, ctx.currentTime);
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
    key(kind = 'letter', power = .5, char = '') {
      play(['space', 'backspace', 'return'].includes(kind) ? kind : 'letter', power, char);
    },
    bell() { play('bell'); },
    stop() { muted = true; voices.splice(0).forEach(retire); }
  };
})();
