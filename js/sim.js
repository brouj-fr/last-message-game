/* Pure rules for «الرسالة الأخيرة» — no DOM. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.LMSim = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const CLOCK = {
    start: 16 * 60 + 40,
    end: 18 * 60 + 30,
    secPerGameMin: 2.55,
    shadowStart: 17 * 60 + 18,
    shadowEnd: 18 * 60 + 8,
  };

  const PUZZLE_X = 292;
  const PUZZLE_RANGE = 78;
  const CORRECT_BRICK = 2;
  const BRICKS = [210, 252, 292, 334];
  const COVER_RANGE = 74;
  const GRACE = 0.32;
  const MOVE_SPEED = 112;
  const SHADOW_X0 = 168;
  const SHADOW_X1 = 368;

  const STEPS = [
    { id: "brick", dur: 3.25 },
    { id: "dig", dur: 3.45 },
    { id: "rock", dur: 3.05 },
  ];

  const PENALTY = { order: 6, "wrong-brick": 7, shadow: 3, herring: 8 };

  const SCENES = {
    harbor: {
      id: "harbor",
      name: "الميناء",
      exits: { left: "market", right: "alley" },
      exitNames: { left: "السوق القديم", right: "زقاق الفنار" },
      spawns: { market: 72, alley: 318 },
      covers: [{ id: "crates", x: 86, label: "الصناديق" }],
      herring: { x: 230, range: 52 },
      startX: 176,
    },
    alley: {
      id: "alley",
      name: "زقاق الفنار",
      exits: { left: "harbor", right: "square" },
      exitNames: { left: "الميناء", right: "ساحة الضباب" },
      spawns: { harbor: 78, square: 328 },
      covers: [
        { id: "wall", x: 128, label: "الحيط" },
        { id: "crates", x: 248, label: "الصناديق" },
      ],
      herring: null,
    },
    square: {
      id: "square",
      name: "ساحة الضباب",
      exits: { left: "alley", right: "market" },
      exitNames: { left: "زقاق الفنار", right: "السوق القديم" },
      spawns: { alley: 74, market: 322 },
      covers: [
        { id: "car", x: 104, label: "السيارة" },
        { id: "wall", x: 304, label: "الحيط" },
      ],
      herring: { x: 196, range: 46 },
    },
    market: {
      id: "market",
      name: "السوق القديم",
      exits: { left: "square", right: "harbor" },
      exitNames: { left: "ساحة الضباب", right: "الميناء" },
      spawns: { square: 70, harbor: 320 },
      covers: [{ id: "baskets", x: 304, label: "السلال" }],
      herring: { x: 162, range: 50 },
    },
  };

  const NPC_TEMPLATES = [
    { id: "worker", scene: "harbor", x: 58, dir: 1, min: 46, max: 344, speed: 24, vision: 108, role: "civilian", name: "عامل الرصيف" },
    { id: "guard", scene: "alley", x: 58, dir: 1, min: 44, max: 350, speed: 33, vision: 128, role: "guard", name: "حارس الميناء" },
    { id: "passer", scene: "square", x: 260, dir: -1, min: 50, max: 340, speed: 20, vision: 96, role: "civilian", name: "مارّ بالساحة" },
    { id: "shopper", scene: "market", x: 310, dir: -1, min: 48, max: 348, speed: 26, vision: 100, role: "civilian", name: "أحد السوق" },
  ];

  function clone(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function createRun() {
    return {
      scene: "harbor",
      x: SCENES.harbor.startX,
      dir: 1,
      hidden: false,
      coverId: null,
      minutes: CLOCK.start,
      suspicion: 0,
      step: 0,
      acting: null,
      wait: null,
      walkTo: null,
      intent: null,
      moving: false,
      npcs: clone(NPC_TEMPLATES),
      done: null,
    };
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function timeT(minutes) {
    return clamp((minutes - CLOCK.start) / (CLOCK.end - CLOCK.start), 0, 1);
  }

  function shadowEdge(minutes) {
    const s = CLOCK.shadowStart;
    const e = CLOCK.shadowEnd;
    if (minutes < s) {
      const u = clamp((minutes - CLOCK.start) / (s - CLOCK.start), 0, 1);
      return 0.06 + u * 0.56;
    }
    if (minutes <= e) {
      const u = (minutes - s) / (e - s);
      return 0.62 + u * 0.08;
    }
    const u = clamp((minutes - e) / (CLOCK.end - e), 0, 1);
    return 0.7 + u * 0.28;
  }

  function shadowOnCorrect(minutes) {
    return minutes >= CLOCK.shadowStart && minutes <= CLOCK.shadowEnd;
  }

  function shadowTipX(minutes) {
    const edge = shadowEdge(minutes);
    return SHADOW_X0 + edge * (SHADOW_X1 - SHADOW_X0);
  }

  function lookingAt(npc, playerX) {
    const dx = playerX - npc.x;
    if (Math.abs(dx) > npc.vision) return false;
    if (Math.abs(dx) < 18) return true;
    return Math.sign(dx) === Math.sign(npc.dir || 1);
  }

  function sceneOf(run) {
    return SCENES[run.scene];
  }

  function nearestCover(run) {
    let best = null;
    let bestD = COVER_RANGE;
    const covers = sceneOf(run).covers;
    for (let i = 0; i < covers.length; i++) {
      const d = Math.abs(run.x - covers[i].x);
      if (d <= bestD) {
        best = covers[i];
        bestD = d;
      }
    }
    return best;
  }

  function nearbyHerring(run) {
    const h = sceneOf(run).herring;
    if (!h) return null;
    if (Math.abs(run.x - h.x) <= h.range) return h;
    return null;
  }

  function atPuzzle(run) {
    return run.scene === "alley" && Math.abs(run.x - PUZZLE_X) <= PUZZLE_RANGE;
  }

  function brickIndexAt(x) {
    let best = -1;
    let bestD = 26;
    for (let i = 0; i < BRICKS.length; i++) {
      const d = Math.abs(x - BRICKS[i]);
      if (d < bestD) {
        best = i;
        bestD = d;
      }
    }
    return best;
  }

  function eastern(n) {
    const map = "٠١٢٣٤٥٦٧٨٩";
    return String(n).replace(/\d/g, function (d) {
      return map[d];
    });
  }

  function formatTime(minutes) {
    const total = Math.floor(minutes);
    const h = Math.floor(total / 60);
    const m = total % 60;
    const pm = h >= 12;
    let h12 = h % 12;
    if (h12 === 0) h12 = 12;
    const mm = String(m).padStart(2, "0");
    return eastern(h12) + ":" + eastern(mm) + " " + (pm ? "م" : "ص");
  }

  function addMinutes(run, mins) {
    run.minutes += mins;
    if (run.minutes >= CLOCK.end) {
      run.minutes = CLOCK.end;
      return true;
    }
    return false;
  }

  function hide(run) {
    if (run.done) return { ok: false, reason: "done" };
    const c = nearestCover(run);
    if (!c) return { ok: false, reason: "far" };
    run.hidden = true;
    run.coverId = c.id;
    run.x = c.x;
    run.walkTo = null;
    run.intent = null;
    run.moving = false;
    run.acting = null;
    return { ok: true, cover: c };
  }

  function unhide(run) {
    if (!run.hidden) return { ok: false };
    run.hidden = false;
    run.coverId = null;
    return { ok: true };
  }

  function setWalk(run, x, intent) {
    if (run.done) return { ok: false, reason: "done" };
    if (run.hidden) return { ok: false, reason: "hidden" };
    if (run.acting || run.wait) return { ok: false, reason: "busy" };
    run.walkTo = clamp(x, 36, 354);
    run.intent = intent || null;
    return { ok: true };
  }

  function startActing(run, spec) {
    run.acting = spec;
    run.walkTo = null;
    run.intent = null;
    run.moving = false;
    run.hidden = false;
    run.coverId = null;
    return { ok: true };
  }

  function tryAction(run, action, brickIndex) {
    if (run.done) return { ok: false, reason: "done" };
    if (run.acting || run.wait) return { ok: false, reason: "busy" };
    if (run.hidden) return { ok: false, reason: "hidden" };

    if (action === "herring") {
      if (!nearbyHerring(run)) return { ok: false, reason: "far" };
      return startActing(run, {
        kind: "fail",
        reason: "herring",
        t: 0,
        dur: 1.55,
        penalty: PENALTY.herring,
      });
    }

    if (!atPuzzle(run)) return { ok: false, reason: "far" };

    if (action === "brick") {
      const idx = brickIndex == null ? CORRECT_BRICK : brickIndex;
      if (idx !== CORRECT_BRICK) {
        return startActing(run, {
          kind: "fail",
          reason: "wrong-brick",
          t: 0,
          dur: 1.25,
          penalty: PENALTY["wrong-brick"],
        });
      }
      if (run.step !== 0) {
        return startActing(run, {
          kind: "fail",
          reason: "order",
          t: 0,
          dur: 1.05,
          penalty: PENALTY.order,
        });
      }
      if (!shadowOnCorrect(run.minutes)) {
        return startActing(run, {
          kind: "fail",
          reason: "shadow",
          t: 0,
          dur: 1.15,
          penalty: PENALTY.shadow,
        });
      }
      return startActing(run, { kind: "step", step: 0, t: 0, dur: STEPS[0].dur });
    }

    if (action === "dig" || action === "rock") {
      const want = action === "dig" ? 1 : 2;
      if (run.step !== want) {
        return startActing(run, {
          kind: "fail",
          reason: "order",
          t: 0,
          dur: 1.05,
          penalty: PENALTY.order,
        });
      }
      return startActing(run, { kind: "step", step: want, t: 0, dur: STEPS[want].dur });
    }

    return { ok: false, reason: "unknown" };
  }

  function startWait(run) {
    if (run.done) return { ok: false, reason: "done" };
    if (run.acting || run.wait) return { ok: false, reason: "busy" };
    run.wait = { t: 0, dur: 1.15, minutes: 10 };
    run.walkTo = null;
    run.intent = null;
    run.moving = false;
    return { ok: true };
  }

  function tick(run, dt) {
    const events = [];
    if (!(dt > 0) || run.done) return events;

    if (addMinutes(run, dt / CLOCK.secPerGameMin)) {
      run.done = "sunset";
      run.acting = null;
      run.wait = null;
      run.moving = false;
      events.push({ type: "sunset" });
      return events;
    }

    if (run.wait) {
      run.wait.t += dt;
      const extra = (run.wait.minutes / run.wait.dur) * dt;
      if (addMinutes(run, extra)) {
        run.done = "sunset";
        run.wait = null;
        run.acting = null;
        events.push({ type: "sunset" });
        return events;
      }
      if (run.wait.t >= run.wait.dur) {
        run.wait = null;
        events.push({ type: "waited" });
      }
    }

    for (let i = 0; i < run.npcs.length; i++) {
      const n = run.npcs[i];
      n.x += n.dir * n.speed * dt;
      if (n.x >= n.max) {
        n.x = n.max;
        n.dir = -1;
      } else if (n.x <= n.min) {
        n.x = n.min;
        n.dir = 1;
      }
    }

    if (!run.hidden && !run.acting && !run.wait && run.walkTo != null) {
      const dx = run.walkTo - run.x;
      const step = MOVE_SPEED * dt;
      if (Math.abs(dx) <= step) {
        run.x = run.walkTo;
        run.walkTo = null;
        run.moving = false;
        const intent = run.intent;
        run.intent = null;
        events.push({ type: "arrived", intent: intent });
      } else {
        run.dir = Math.sign(dx) || run.dir;
        run.x += run.dir * step;
        run.moving = true;
      }
    } else if (!run.acting) {
      run.moving = false;
    }

    if (run.acting) {
      run.acting.t += dt;
      const a = run.acting;
      if (a.t >= a.dur) {
        if (a.kind === "step") {
          run.step = a.step + 1;
          events.push({ type: "step-done", step: a.step });
          if (run.step >= 3) {
            run.done = "win";
            events.push({ type: "win" });
          }
        } else {
          events.push({ type: "act-fail", reason: a.reason });
          if (addMinutes(run, a.penalty || 0)) {
            run.done = "sunset";
            events.push({ type: "sunset" });
          }
        }
        run.acting = null;
        if (run.done) return events;
      } else if (a.t >= GRACE && !run.hidden) {
        const seers = [];
        for (let i = 0; i < run.npcs.length; i++) {
          const n = run.npcs[i];
          if (n.scene === run.scene && lookingAt(n, run.x)) seers.push(n);
        }
        if (seers.length) {
          let guard = false;
          for (let i = 0; i < seers.length; i++) if (seers[i].role === "guard") guard = true;
          run.suspicion = Math.min(100, run.suspicion + (guard ? 30 : 18) * dt);
          events.push({ type: "seen", guard: guard });
          if (run.suspicion >= 100) {
            run.done = "spotted";
            run.acting = null;
            events.push({ type: "spotted" });
            return events;
          }
        }
      }
    }

    return events;
  }

  function goToScene(run, side) {
    const sc = sceneOf(run);
    const dest = sc.exits[side];
    if (!dest) return { ok: false };
    const spawn = SCENES[dest].spawns[run.scene];
    run.scene = dest;
    run.x = spawn;
    run.hidden = false;
    run.coverId = null;
    run.acting = null;
    run.wait = null;
    run.walkTo = null;
    run.intent = null;
    run.moving = false;
    run.dir = side === "left" ? -1 : 1;
    return { ok: true, scene: dest };
  }

  function watchers(run) {
    if (run.hidden) return [];
    const list = [];
    for (let i = 0; i < run.npcs.length; i++) {
      const n = run.npcs[i];
      if (n.scene === run.scene && lookingAt(n, run.x)) list.push(n);
    }
    return list;
  }

  function exportRun(run) {
    return clone(run);
  }

  function importRun(data) {
    const run = createRun();
    if (!data || typeof data !== "object") return run;
    const fields = [
      "scene", "x", "dir", "hidden", "coverId", "minutes", "suspicion", "step",
      "acting", "wait", "walkTo", "intent", "moving", "npcs", "done",
    ];
    for (let i = 0; i < fields.length; i++) {
      const f = fields[i];
      if (data[f] !== undefined) run[f] = data[f];
    }
    if (!SCENES[run.scene]) run.scene = "harbor";
    if (!Array.isArray(run.npcs) || run.npcs.length !== NPC_TEMPLATES.length) {
      run.npcs = clone(NPC_TEMPLATES);
    }
    return run;
  }

  return {
    CLOCK: CLOCK,
    STEPS: STEPS,
    SCENES: SCENES,
    PUZZLE_X: PUZZLE_X,
    PUZZLE_RANGE: PUZZLE_RANGE,
    CORRECT_BRICK: CORRECT_BRICK,
    BRICKS: BRICKS,
    COVER_RANGE: COVER_RANGE,
    PENALTY: PENALTY,
    SHADOW_X0: SHADOW_X0,
    SHADOW_X1: SHADOW_X1,
    createRun: createRun,
    timeT: timeT,
    shadowEdge: shadowEdge,
    shadowOnCorrect: shadowOnCorrect,
    shadowTipX: shadowTipX,
    lookingAt: lookingAt,
    nearestCover: nearestCover,
    nearbyHerring: nearbyHerring,
    atPuzzle: atPuzzle,
    brickIndexAt: brickIndexAt,
    formatTime: formatTime,
    eastern: eastern,
    hide: hide,
    unhide: unhide,
    setWalk: setWalk,
    tryAction: tryAction,
    startWait: startWait,
    tick: tick,
    goToScene: goToScene,
    watchers: watchers,
    exportRun: exportRun,
    importRun: importRun,
  };
});
