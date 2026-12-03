/* Small WebAudio bed: fog, chimes, and work sounds. No samples. */
(function (root) {
  function createAudio() {
    let ctx = null;
    let master = null;
    let muted = false;
    let hornTimer = null;

    function ensure() {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : 0.9;
        master.connect(ctx.destination);
        startAmbient();
      }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }

    function setMuted(v) {
      muted = !!v;
      if (muted) {
        if (master && ctx) master.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
        return;
      }
      ensure();
      if (master && ctx) master.gain.setTargetAtTime(0.9, ctx.currentTime, 0.04);
    }

    function envGain(duration, peak) {
      const g = ctx.createGain();
      g.connect(master);
      const now = ctx.currentTime;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      return g;
    }

    function tone(freq, dur, type, peak) {
      if (!ctx) return;
      const o = ctx.createOscillator();
      o.type = type || "sine";
      o.frequency.value = freq;
      const g = envGain(dur, peak);
      o.connect(g);
      o.start();
      o.stop(ctx.currentTime + dur + 0.03);
    }

    function noise(dur, peak, bp) {
      if (!ctx) return;
      const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = bp || 700;
      filter.Q.value = 0.8;
      const g = envGain(dur, peak);
      src.connect(filter);
      filter.connect(g);
      src.start();
    }

    function horn() {
      if (!ctx || muted) return;
      const o = ctx.createOscillator();
      o.type = "sine";
      const g = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 420;
      o.connect(filter);
      filter.connect(g);
      g.connect(master);
      const now = ctx.currentTime;
      o.frequency.setValueAtTime(196, now);
      o.frequency.exponentialRampToValueAtTime(92, now + 1.5);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.045, now + 0.18);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.7);
      o.start(now);
      o.stop(now + 1.75);
    }

    function startAmbient() {
      const bed = ctx.createGain();
      bed.gain.value = 0.02;
      bed.connect(master);
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = "sine";
      o2.type = "triangle";
      o1.frequency.value = 110;
      o2.frequency.value = 164.81;
      o1.connect(bed);
      o2.connect(bed);
      o1.start();
      o2.start();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.05;
      lfoGain.gain.value = 0.008;
      lfo.connect(lfoGain);
      lfoGain.connect(bed.gain);
      lfo.start();
      const scheduleHorn = function () {
        hornTimer = setTimeout(function () {
          horn();
          scheduleHorn();
        }, 26000 + Math.random() * 8000);
      };
      hornTimer = setTimeout(scheduleHorn, 7000);
    }

    const sfx = {
      tap: function () { tone(740, 0.07, "sine", 0.05); },
      message: function () {
        tone(523.25, 0.18, "sine", 0.07);
        setTimeout(function () { tone(783.99, 0.32, "sine", 0.06); }, 130);
      },
      hide: function () { tone(196, 0.14, "sine", 0.05); },
      dig: function () { noise(0.16, 0.07, 380); },
      brick: function () {
        noise(0.22, 0.08, 240);
        tone(130, 0.16, "triangle", 0.045);
      },
      foot: function () { noise(0.045, 0.028, 520); },
      warn: function () {
        tone(196, 0.12, "triangle", 0.055);
        setTimeout(function () { tone(146, 0.18, "triangle", 0.045); }, 100);
      },
      fail: function () {
        tone(392, 0.2, "sine", 0.06);
        setTimeout(function () { tone(311, 0.24, "sine", 0.055); }, 170);
        setTimeout(function () { tone(233, 0.42, "sine", 0.05); }, 340);
      },
      win: function () {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        for (let i = 0; i < notes.length; i++) {
          (function (freq, delay) {
            setTimeout(function () { tone(freq, 0.38, "sine", 0.065); }, delay);
          })(notes[i], i * 140);
        }
      },
      key: function () {
        tone(880, 0.1, "sine", 0.05);
        setTimeout(function () { tone(1174, 0.22, "sine", 0.045); }, 90);
      },
    };

    return {
      boot: function (m) { muted = !!m; },
      ensure: ensure,
      setMuted: setMuted,
      isMuted: function () { return muted; },
      play: function (name) {
        if (muted || !sfx[name]) return;
        if (!ensure()) return;
        sfx[name]();
      },
    };
  }

  root.LMAudio = { create: createAudio };
})(typeof globalThis !== "undefined" ? globalThis : window);
