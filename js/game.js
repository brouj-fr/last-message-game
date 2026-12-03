/* «الرسالة الأخيرة» — المرحلة ١، واجهة ورسوم. */
(function () {
  const sim = window.LMSim;
  const audio = window.LMAudio.create();
  const FEET = 500;
  const SAVE_KEY = "last-message-v1";

  const $ = function (id) { return document.getElementById(id); };
  const NS = "http://www.w3.org/2000/svg";

  const view = {
    title: $("view-title"),
    tutorial: $("view-tutorial"),
    message: $("view-message"),
    play: $("view-play"),
    end: $("view-end"),
  };

  const ui = {
    start: $("btn-start"),
    fresh: $("btn-new"),
    badge: $("title-badge"),
    muteTitle: $("btn-mute-title"),
    slides: Array.from(document.querySelectorAll("#view-tutorial .slide")),
    dots: $("tutor-dots"),
    tutorNext: $("btn-tutor-next"),
    msgNote: $("msg-note"),
    msgGo: $("btn-msg-go"),
    photo: $("photo"),
    clock: $("clock"),
    susp: $("susp"),
    sunIco: $("sun-ico"),
    timeFill: $("timebar-fill"),
    msg: $("btn-msg"),
    pause: $("btn-pause"),
    mute: $("btn-mute"),
    scenes: $("scenes"),
    stage: $("stage"),
    screen: document.querySelector(".screen"),
    exitL: $("exit-left"),
    exitR: $("exit-right"),
    flash: $("seen-flash"),
    wipe: $("wipe"),
    toast: $("toast"),
    place: $("dock-place"),
    hint: $("dock-hint"),
    act: $("btn-act"),
    actLabel: $("act-label"),
    wrong: $("wrong-row"),
    wrongA: $("btn-wrong-a"),
    wrongB: $("btn-wrong-b"),
    hide: $("btn-hide"),
    wait: $("btn-wait"),
    look: $("btn-look"),
    pauseView: $("view-pause"),
    pauseTime: $("pause-time"),
    resume: $("btn-resume"),
    mutePause: $("btn-mute-pause"),
    restart: $("btn-restart"),
    menu: $("btn-menu"),
    endArt: $("end-art"),
    endTitle: $("end-title"),
    endText: $("end-text"),
    endSoon: $("end-soon"),
    retry: $("btn-retry"),
    endMenu: $("btn-end-menu"),
  };

  function svgEl(parent, name, attrs) {
    const node = document.createElementNS(NS, name);
    if (attrs) {
      const keys = Object.keys(attrs);
      for (let i = 0; i < keys.length; i++) {
        if (attrs[keys[i]] != null) node.setAttribute(keys[i], attrs[keys[i]]);
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function hex(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    const pa = hex(a);
    const pb = hex(b);
    const c = [0, 1, 2].map(function (i) {
      return Math.round(pa[i] + (pb[i] - pa[i]) * t);
    });
    return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")";
  }
  function skyAt(t) {
    if (t < 0.45) {
      const k = t / 0.45;
      return {
        top: mix("#8fb4c6", "#e9844a", k),
        mid: mix("#f6d3a8", "#f2a36a", k),
        hor: mix("#f0b56a", "#e85d3a", k),
      };
    }
    const k = (t - 0.45) / 0.55;
    return {
      top: mix("#e9844a", "#241833", k),
      mid: mix("#f2a36a", "#5c2c4a", k),
      hor: mix("#e85d3a", "#c45a3a", k),
    };
  }

  const paints = { top: [], mid: [], hor: [], suns: [], stars: [], windows: [], fogs: [], blobs: [], lanterns: [], dusk: [] };
  const svgs = {};
  const layers = {};
  const covers = {};
  const players = {};
  const npcs = {};
  const goals = {};
  let alleyBits = null;

  const SPRITES = {
    player: { src: "img/player.webp", w: 66, h: 190 },
    guard: { src: "img/guard.webp", w: 84, h: 190 },
    worker: { src: "img/worker.webp", w: 72, h: 178 },
    shopper: { src: "img/shopper.webp", w: 78, h: 178 },
    passer: { src: "img/passer.webp", w: 62, h: 178 },
  };
  paints.warm = [];

  function sceneImage(parent, href) {
    const img = svgEl(parent, "image", {
      x: "0", y: "0", width: "390", height: "540",
      preserveAspectRatio: "xMidYMid slice",
    });
    img.setAttribute("href", href);
    img.setAttributeNS("http://www.w3.org/1999/xlink", "href", href);
    const warm = svgEl(parent, "rect", {
      x: "0", y: "0", width: "390", height: "540", fill: "#e38a3a", opacity: "0",
    });
    const dusk = svgEl(parent, "rect", {
      x: "0", y: "0", width: "390", height: "540", fill: "#140810", opacity: "0",
    });
    paints.warm.push(warm);
    paints.dusk.push(dusk);
    return img;
  }

  function addSprite(parent, kind, opt) {
    const spec = SPRITES[kind];
    const g = svgEl(parent, "g", { class: "actor" });
    const cone = svgEl(g, "path", { fill: "rgba(255,214,140,0.18)" });
    const body = svgEl(g, "g");
    const blob = svgEl(body, "ellipse", {
      cx: "0", cy: "-3", rx: "16", ry: "5", fill: "#140e0c", opacity: "0.35",
    });
    paints.blobs.push(blob);
    const img = svgEl(body, "image", {
      x: String(-spec.w / 2),
      y: String(-spec.h),
      width: String(spec.w),
      height: String(spec.h),
      preserveAspectRatio: "xMidYMax meet",
    });
    img.setAttribute("href", spec.src);
    img.setAttributeNS("http://www.w3.org/1999/xlink", "href", spec.src);
    if (opt && opt.label) {
      const text = svgEl(g, "text", {
        y: String(-spec.h - 8),
        "text-anchor": "middle",
        "font-size": "13",
        fill: "#fff8ee",
        stroke: "#1a1612",
        "stroke-width": "2.5",
        "paint-order": "stroke",
        "font-family": "Noto Kufi Arabic, Noto Sans Arabic, sans-serif",
      });
      text.setAttribute("direction", "rtl");
      text.textContent = opt.label;
    }
    return { g: g, body: body, cone: cone, scale: (opt && opt.scale) || 1, player: !!(opt && opt.player) };
  }

  function makeScene(id) {
    const svg = svgEl(ui.scenes, "svg", {
      viewBox: "0 0 390 540",
      preserveAspectRatio: "xMidYMax meet",
      id: "scene-" + id,
    });
    svg.dataset.scene = id;
    svg.setAttribute("aria-label", sim.SCENES[id].name);
    svgs[id] = svg;
    covers[id] = {};
    return svg;
  }

  function actorLayer(svg, id) {
    const g = svgEl(svg, "g");
    layers[id] = g;
    goals[id] = svgEl(g, "ellipse", {
      cx: "0", cy: String(FEET - 2), rx: "12", ry: "4", fill: "#e7c98a", opacity: "0",
    });
    return g;
  }

  function buildHarbor() {
    const svg = makeScene("harbor");
    sceneImage(svg, "img/harbor.webp");
    const layer = actorLayer(svg, "harbor");
    npcs.worker = addSprite(layer, "worker", { scale: 0.96 });
    players.harbor = addSprite(layer, "player", { player: true, scale: 1 });
  }

  function buildAlley() {
    const svg = makeScene("alley");
    sceneImage(svg, "img/alley.webp");
    const defs = svgEl(svg, "defs");
    const shade = svgEl(defs, "linearGradient", { id: "lshade", x1: "0", y1: "1", x2: "1", y2: "0" });
    svgEl(shade, "stop", { offset: "0%", "stop-color": "#1a100c", "stop-opacity": "0.02" });
    svgEl(shade, "stop", { offset: "55%", "stop-color": "#1a100c", "stop-opacity": "0.22" });
    svgEl(shade, "stop", { offset: "100%", "stop-color": "#120c0a", "stop-opacity": "0.5" });
    const shadow = svgEl(svg, "path", { fill: "url(#lshade)" });
    const rim = svgEl(svg, "line", {
      y1: "248", y2: "292", stroke: "rgba(255,236,190,0.0)", "stroke-width": "0",
    });
    const glint = svgEl(svg, "g", { class: "glint" });
    svgEl(glint, "path", {
      d: "M340,256 L344,270 L358,272 L344,276 L340,290 L336,276 L322,272 L336,270 Z",
      fill: "#fff6d0",
    });
    glint.setAttribute("display", "none");
    const hole = svgEl(svg, "image", {
      x: "338", y: "252", width: "46", height: "40",
      preserveAspectRatio: "xMidYMid meet",
    });
    hole.setAttribute("href", "img/hole.webp");
    hole.setAttributeNS("http://www.w3.org/1999/xlink", "href", "img/hole.webp");
    hole.setAttribute("display", "none");
    const rock = svgEl(svg, "image", {
      x: "346", y: "258", width: "30", height: "26",
      preserveAspectRatio: "xMidYMid meet",
    });
    rock.setAttribute("href", "img/rock.webp");
    rock.setAttributeNS("http://www.w3.org/1999/xlink", "href", "img/rock.webp");
    rock.setAttribute("display", "none");
    const layer = actorLayer(svg, "alley");
    npcs.guard = addSprite(layer, "guard", { scale: 1.02, label: "حارس الميناء" });
    players.alley = addSprite(layer, "player", { player: true, scale: 1 });
    alleyBits = { shadow: shadow, rim: rim, glint: glint, hole: hole, rock: rock };
  }

  function buildSquare() {
    const svg = makeScene("square");
    sceneImage(svg, "img/square.webp");
    const layer = actorLayer(svg, "square");
    npcs.passer = addSprite(layer, "passer", { scale: 0.94 });
    players.square = addSprite(layer, "player", { player: true, scale: 1 });
  }

  function buildMarket() {
    const svg = makeScene("market");
    sceneImage(svg, "img/market.webp");
    const layer = actorLayer(svg, "market");
    npcs.shopper = addSprite(layer, "shopper", { scale: 0.96 });
    players.market = addSprite(layer, "player", { player: true, scale: 1 });
  }

  function icon(name) {
    const s = svgEl(null, "svg", {
      viewBox: "0 0 24 24", width: "20", height: "20", fill: "none",
      stroke: "currentColor", "stroke-width": "1.8", "stroke-linecap": "round", "stroke-linejoin": "round",
    });
    if (name === "pause") {
      svgEl(s, "rect", { x: "6", y: "5", width: "3.5", height: "14", rx: "1", fill: "currentColor", stroke: "none" });
      svgEl(s, "rect", { x: "14.5", y: "5", width: "3.5", height: "14", rx: "1", fill: "currentColor", stroke: "none" });
    } else if (name === "msg") {
      svgEl(s, "rect", { x: "3", y: "5", width: "18", height: "14", rx: "2" });
      svgEl(s, "path", { d: "M4 7 l8 6 l8-6" });
    } else if (name === "on") {
      svgEl(s, "path", { d: "M4 9 h3 l5-4 v14 l-5-4 H4 Z", fill: "currentColor", stroke: "none" });
      svgEl(s, "path", { d: "M16 9 a4 4 0 0 1 0 6" });
    } else {
      svgEl(s, "path", { d: "M4 9 h3 l5-4 v14 l-5-4 H4 Z", fill: "currentColor", stroke: "none" });
      svgEl(s, "path", { d: "M16 10 l5 5 M21 10 l-5 5" });
    }
    return s;
  }

  function defaultSave() {
    return { v: 1, mute: false, tutorialSeen: false, completed: false, run: null, hints: {} };
  }
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      const data = JSON.parse(raw);
      if (!data || data.v !== 1) return defaultSave();
      return data;
    } catch (err) {
      return defaultSave();
    }
  }
  function writeSave() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (err) { /* private mode */ }
  }

  let save = loadSave();
  let run = null;
  let hints = {};
  let mode = "title";
  let readingFromPlay = false;
  let tutorI = 0;
  let travelLock = false;
  let restartArm = 0;
  let toastTimer = 0;
  let wasSeen = false;
  let lastClock = "";
  let lastHint = "";
  let lastPlace = "";
  let shownScene = "";

  audio.boot(!!save.mute);

  function syncMuteIcons() {
    const m = !!save.mute;
    ui.muteTitle.replaceChildren(icon(m ? "off" : "on"));
    ui.mute.replaceChildren(icon(m ? "off" : "on"));
    ui.mutePause.textContent = m ? "تشغيل الصوت" : "كتم الصوت";
    ui.muteTitle.setAttribute("aria-label", m ? "تشغيل الصوت" : "كتم الصوت");
    ui.mute.setAttribute("aria-label", m ? "تشغيل الصوت" : "كتم الصوت");
  }
  function toggleMute() {
    save.mute = !save.mute;
    audio.setMuted(save.mute);
    syncMuteIcons();
    writeSave();
  }

  function toast(text) {
    ui.toast.textContent = text;
    ui.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { ui.toast.hidden = true; }, 2800);
  }

  function show(next) {
    mode = next;
    Object.keys(view).forEach(function (key) { view[key].hidden = key !== next; });
    ui.pauseView.hidden = true;
    if (next === "title") renderTitle();
  }

  function renderTitle() {
    const hasRun = !!(save.run && !save.run.done);
    if (hasRun) ui.start.textContent = "كمّل من وين وقفت";
    else if (save.completed) ui.start.textContent = "ألعب المرحلة مرة ثانية";
    else ui.start.textContent = "يالله نبدأ";
    ui.start.dataset.mode = hasRun ? "continue" : "new";
    ui.fresh.hidden = !hasRun;
    ui.badge.hidden = !save.completed;
  }

  function renderTutor() {
    ui.slides.forEach(function (slide, i) { slide.classList.toggle("on", i === tutorI); });
    ui.dots.querySelectorAll("b").forEach(function (dot, i) { dot.classList.toggle("on", i === tutorI); });
    ui.tutorNext.textContent = tutorI === ui.slides.length - 1 ? "فهمت، يالله" : "التالي";
  }

  function showMessage(fromPlay) {
    readingFromPlay = !!fromPlay;
    ui.msgNote.hidden = !fromPlay;
    ui.msgGo.textContent = fromPlay ? "رجوع للمدينة" : "أطلع أدور";
    show("message");
    if (!fromPlay) audio.play("message");
  }

  function startNew() {
    run = sim.createRun();
    hints = {};
    save.run = null;
    save.hints = {};
    writeSave();
    tutorI = 0;
    renderTutor();
    if (!save.tutorialSeen) show("tutorial");
    else showMessage(false);
  }

  function continueRun() {
    run = sim.importRun(save.run);
    hints = save.hints || {};
    if (run.done) {
      startNew();
      return;
    }
    show("play");
  }

  function persistRun() {
    if (!run || run.done) return;
    if (mode !== "play" && mode !== "pause" && !readingFromPlay) return;
    save.run = sim.exportRun(run);
    save.hints = hints;
    writeSave();
  }

  function failText(reason) {
    if (reason === "order") return "الترتيب غير. الرسالة تقول: اسحب، بعدين احفر، بعدين شيل.";
    if (reason === "wrong-brick") return "هالطابوقة ثابتة. دور على اللي ظل الفنار واقف عليها.";
    if (reason === "shadow") return "الظل مو عليها الحين. استنى لين تلمّع العلامة.";
    if (reason === "herring") {
      if (run.scene === "harbor") return "صخرة الميناء ملساء. ظل الفنار ما يمر من هنا.";
      if (run.scene === "market") return "البئر فيه صدى وماي، بس ما فيه رسالة.";
      return "الشجرة ظلها كبير، بس الصورة لجدار طابوق.";
    }
    return "ما طلع شي.";
  }

  function beginAction(action, brick) {
    if (!run || run.done) return;
    if (run.hidden) {
      toast("اطلع من المخبى أول");
      return;
    }
    if (action === "herring") {
      const res = sim.tryAction(run, "herring");
      if (!res.ok) toast("قرّب أكثر عشان تفحص");
      else audio.play("dig");
      return;
    }
    if (run.scene !== "alley") {
      toast("المكان مو هنا. من الميناء لف يمين عند الفنار.");
      return;
    }
    const target = action === "brick" && brick != null ? sim.BRICKS[brick] : sim.PUZZLE_X;
    const reach = action === "brick" && brick != null && brick !== sim.CORRECT_BRICK ? 30 : sim.PUZZLE_RANGE;
    if (Math.abs(run.x - target) > reach) {
      sim.setWalk(run, target, { type: "act", action: action, brick: brick });
      return;
    }
    const res = sim.tryAction(run, action, brick);
    if (!res.ok) {
      if (res.reason === "busy") toast("استنى شوي، في حركة للحين");
      return;
    }
    if (run.acting && run.acting.kind === "step" && run.acting.step === 0) audio.play("brick");
    if (run.acting && run.acting.kind === "step" && run.acting.step === 1) audio.play("dig");
  }

  function toggleHide() {
    if (!run) return;
    if (run.hidden) {
      sim.unhide(run);
      audio.play("hide");
      toast("طلعت من المخبى");
      return;
    }
    const res = sim.hide(run);
    if (!res.ok) {
      toast("ماكو غطا قريب. قرّب من الصناديق أو السيارة أو الحيط");
      return;
    }
    audio.play("hide");
    toast("اختبيت ورا " + res.cover.label);
  }

  function travel(side) {
    if (travelLock) return;
    travelLock = true;
    ui.wipe.classList.add("on");
    setTimeout(function () {
      sim.goToScene(run, side);
      ui.wipe.classList.remove("on");
      travelLock = false;
      onEnterScene();
      persistRun();
    }, 280);
  }

  function onExit(side) {
    if (mode !== "play" || !run || travelLock) return;
    audio.play("tap");
    if (run.hidden) {
      toast("اطلع من المخبى أول");
      return;
    }
    if (run.acting) {
      toast("خلّص الشغل أو اختبي");
      return;
    }
    const edge = side === "left" ? 48 : 342;
    if (Math.abs(run.x - edge) < 40) travel(side);
    else sim.setWalk(run, edge, { type: "exit", side: side });
  }

  function onEnterScene() {
    if (!hints.move) {
      hints.move = true;
      toast("اضغط الأرض عشان تمشي، والأسهم على الجنب تغيّر المكان.");
    } else if (run.scene === "alley" && !hints.alley) {
      hints.alley = true;
      toast(sim.shadowOnCorrect(run.minutes)
        ? "هالجدران تشبه الصورة."
        : "هالجدران تشبه الصورة. الظل للحين ما وصل.");
    }
  }

  function checkHints() {
    if (run.scene === "alley" && sim.shadowOnCorrect(run.minutes) && !hints.shadowOn) {
      hints.shadowOn = true;
      toast("الظل طاح على الطابوقة. إذا أنت قريب، تقدر تسحبها.");
    }
    if (run.minutes > sim.CLOCK.shadowEnd && !hints.shadowOff && run.step === 0) {
      hints.shadowOff = true;
      toast("الظل تعدّى الطابوقة.");
    }
    if (run.minutes >= 18 * 60 + 10 && !hints.late1) {
      hints.late1 = true;
      toast("الشمس قربت تغيب.");
    }
    if (run.minutes >= 18 * 60 + 22 && !hints.late2) {
      hints.late2 = true;
      toast("باقي شوي وتغيب الشمس.");
    }
  }

  function handleEvents(events) {
    let ended = null;
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      if (ev.type === "win") ended = "win";
      else if (ev.type === "spotted") ended = "spotted";
      else if (ev.type === "sunset") ended = "sunset";
      else if (ev.type === "step-done" && ev.step === 0) toast("زين. الطابوقة انسحبت، ووراها تراب ناعم.");
      else if (ev.type === "step-done" && ev.step === 1) toast("تمام. حفرت شوي وطلعت صخرة صغيرة.");
      else if (ev.type === "step-done" && ev.step === 2) audio.play("key");
      else if (ev.type === "act-fail") toast(failText(ev.reason));
      else if (ev.type === "arrived" && ev.intent && !travelLock) {
        if (ev.intent.type === "exit") travel(ev.intent.side);
        else if (ev.intent.type === "act") beginAction(ev.intent.action, ev.intent.brick);
      }
    }
    const seeing = events.some(function (e) { return e.type === "seen"; });
    if (seeing && !wasSeen) {
      audio.play("warn");
      const guard = events.some(function (e) { return e.type === "seen" && e.guard; });
      toast(guard ? "حارس الميناء شافك! اختبي!" : "أحد شافك! اختبي!");
      try { if (navigator.vibrate) navigator.vibrate(28); } catch (err) { /* ignore */ }
    }
    wasSeen = seeing;
    if (ended) finishLevel(ended);
  }

  const ENDINGS = {
    win: {
      title: "لقيت الرسالة",
      retry: "ألعبها مرة ثانية",
      soon: true,
      text: "المفتاح صغير، نحاسي، وبحجم عملة كبيرة. على راسه رقم ٧ محفور بهدوء.\n\nانفتحت معاه ورقة رطبة، والخط وايد قديم:\n«إذا شفت الرقم، يعني وصلت للباب الأول. أنا أرسل لأن اللي قبلي كان يترك رسالة آخر العصر، قبل لا ياكل الضباب الميناء. اسمي مو مهم الحين… الباب الأزرق يعرف الطريق.»",
    },
    sunset: {
      title: "غابت الشمس",
      retry: "جرّب مرة ثانية",
      soon: false,
      text: "غابت الشمس على ميناء الضباب، والضباب بلع الشوارع.\n\nجاك سطر قصير من المجهول:\n«ما لحقنا اليوم. بكرة عصر… أو إذا تبي، الحين نعيد.»",
    },
    spotted: {
      title: "انفضح السر",
      retry: "جرّب مرة ثانية",
      soon: false,
      text: "حارس الميناء وقف وشافك وأنت تشتغل عند الحيط. ما صار شي مخيف، بس سلّم عليك سلام طويل والناس التفتت. السر ما عاد سر.\n\n«إذا انشاف الشغل، نسكّر لليوم. تقدر تعيد، والمحاولة تبقى بيننا.»",
    },
  };

  function endArt(kind) {
    ui.endArt.replaceChildren();
    ui.endArt.classList.remove("is-win", "is-scene");
    const img = document.createElement("img");
    img.alt = "";
    if (kind === "win") {
      img.src = "img/key.webp";
      img.className = "end-key";
      const num = document.createElement("span");
      num.className = "end-num";
      num.textContent = "٧";
      ui.endArt.classList.add("is-win");
      ui.endArt.append(img, num);
      return;
    }
    img.src = kind === "sunset" ? "img/harbor.webp" : "img/guard.webp";
    img.className = "end-photo";
    ui.endArt.classList.add("is-scene");
    ui.endArt.append(img);
    return;
  }

  function finishLevel(kind) {
    if (mode === "end") return;
    const copy = ENDINGS[kind];
    if (kind === "win") {
      audio.play("win");
      save.completed = true;
    } else audio.play("fail");
    save.run = null;
    save.hints = {};
    hints = {};
    writeSave();
    ui.endTitle.textContent = copy.title;
    ui.endText.textContent = copy.text;
    ui.retry.textContent = copy.retry;
    ui.endSoon.hidden = !copy.soon;
    endArt(kind);
    show("end");
  }

  function openPause() {
    if (mode !== "play") return;
    mode = "pause";
    ui.pauseView.hidden = false;
    ui.pauseTime.textContent = sim.formatTime(run.minutes) + " · الشك " + Math.round(run.suspicion) + "٪";
    ui.restart.textContent = "من جديد";
    restartArm = 0;
    persistRun();
    audio.play("tap");
  }

  function svgPoint(svg, ev) {
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const p = svg.createSVGPoint();
    p.x = ev.clientX;
    p.y = ev.clientY;
    return p.matrixTransform(ctm.inverse());
  }

  function onStage(p) {
    if (mode !== "play" || !run || run.done || travelLock) return;
    if (run.scene === "alley" && p.y > 170 && p.y < 300) {
      const bi = sim.brickIndexAt(p.x);
      if (bi >= 0) {
        beginAction("brick", bi);
        return;
      }
    }
    const list = sim.SCENES[run.scene].covers;
    for (let i = 0; i < list.length; i++) {
      if (Math.abs(p.x - list[i].x) < 40 && p.y > 380) {
        toggleHide();
        return;
      }
    }
    if (run.hidden) {
      toast("أنت مختبي. اضغط «اطلع» عشان تمشي");
      return;
    }
    sim.setWalk(run, p.x, null);
  }

  const STEP_LABEL = ["اسحب الطابوقة", "احفر شوي", "شيل الصخرة"];
  const STEP_ID = ["brick", "dig", "rock"];

  function renderDock() {
    const place = sim.SCENES[run.scene].name;
    if (place !== lastPlace) {
      lastPlace = place;
      ui.place.textContent = place;
    }
    let hint;
    const watch = sim.watchers(run);
    if (run.hidden) hint = "أنت مختبي. اطلع لما يبعدون عنك.";
    else if (watch.length && run.acting) hint = watch.some(function (w) { return w.role === "guard"; })
      ? "حارس الميناء شافك! اختبي!"
      : "أحد شافك! اختبي بسرعة!";
    else if (watch.length) hint = watch.some(function (w) { return w.role === "guard"; })
      ? "حارس الميناء يطالع هالجهة. لا تشتغل الحين."
      : "في أحد يطالع هالجهة. إذا بتشتغل، اختبي أول.";
    else if (run.scene === "alley" && (sim.atPuzzle(run) || run.step > 0)) {
      if (run.step === 0 && run.minutes < sim.CLOCK.shadowStart) hint = "الجدار نفس الصورة، بس الظل للحين قصير.";
      else if (run.step === 0 && !sim.shadowOnCorrect(run.minutes)) hint = "الظل تعدّى واللمعة ضاعت.";
      else if (run.step === 0) hint = "الظل على الطابوقة الصح. اسحبها أول.";
      else if (run.step === 1) hint = "الطابوقة انزاحت. الحين احفر شوي.";
      else hint = "صخرة صغيرة باينة بالحفر. شيلها.";
    } else if (run.scene === "alley") hint = "قرّب من جدار الطابوق عند الفنار.";
    else if (run.scene === "harbor") hint = "الفنار يمين الطريق. الصورة مو على الرصيف.";
    else if (run.scene === "market") hint = "السوق يهدى قبل الغروب. الجدار مو هنا.";
    else hint = "تقدر تختبي ورا السيارة أو الحيط إذا احتجت.";
    if (run.wait) hint = "القاعدة تمشي… استنى الظل أو الغروب.";
    if (hint !== lastHint) {
      lastHint = hint;
      ui.hint.textContent = hint;
    }

    const at = run.scene === "alley" && !run.hidden && run.step < 3;
    ui.act.hidden = !at;
    if (at) {
      const progressing = run.acting && run.acting.kind === "step";
      const failing = run.acting && run.acting.kind === "fail";
      ui.act.disabled = !!run.acting || !!run.wait;
      if (progressing) ui.actLabel.textContent = STEP_LABEL[run.acting.step];
      else if (failing) ui.actLabel.textContent = "لحظة…";
      else ui.actLabel.textContent = STEP_LABEL[run.step];
      const p = run.acting ? Math.min(1, run.acting.t / run.acting.dur) : 0;
      ui.act.style.setProperty("--p", String(p));
    }

    const showWrong = at && sim.atPuzzle(run) && !run.acting && !run.wait;
    ui.wrong.hidden = !showWrong;
    if (showWrong) {
      const others = STEP_ID.map(function (id, i) { return { id: id, label: STEP_LABEL[i] }; })
        .filter(function (item) { return item.id !== STEP_ID[run.step]; });
      ui.wrongA.textContent = others[0].label;
      ui.wrongB.textContent = others[1].label;
      ui.wrongA.dataset.act = others[0].id;
      ui.wrongB.dataset.act = others[1].id;
    }

    ui.hide.textContent = run.hidden ? "اطلع" : "اختبي";
    ui.wait.disabled = !!(run.acting || run.wait);
    const herring = !run.hidden && !run.acting && sim.nearbyHerring(run);
    ui.look.hidden = !herring;

    if (run.scene !== shownScene) {
      shownScene = run.scene;
      ui.exitL.querySelector("span").textContent = sim.SCENES[run.scene].exitNames.left;
      ui.exitR.querySelector("span").textContent = sim.SCENES[run.scene].exitNames.right;
    }
  }

  function renderWorld(now) {
    if (!run) return;
    const t = sim.timeT(run.minutes);
    ui.stage.style.background = "#1c1612";
    ui.screen.style.setProperty("--dusk", t.toFixed(3));
    const warmOp = Math.sin(Math.min(1, t) * Math.PI) * 0.16;
    paints.warm.forEach(function (n) { n.setAttribute("opacity", warmOp.toFixed(3)); });
    paints.dusk.forEach(function (n) { n.setAttribute("opacity", (t * 0.62).toFixed(3)); });
    const blobRx = 14 + t * 16;
    paints.blobs.forEach(function (b) { b.setAttribute("rx", blobRx.toFixed(1)); });

    Object.keys(svgs).forEach(function (id) {
      svgs[id].style.display = id === run.scene ? "block" : "none";
    });

    if (alleyBits) {
      const tip = sim.shadowTipX(run.minutes).toFixed(1);
      const edge = (Number(tip) + 18).toFixed(1);
      alleyBits.shadow.setAttribute("d", "M214,292 L" + edge + ",246 L" + edge + ",304 L236,348 Z");
      alleyBits.rim.setAttribute("x1", edge);
      alleyBits.rim.setAttribute("x2", edge);
      alleyBits.rim.setAttribute("y1", "246");
      alleyBits.rim.setAttribute("y2", "304");
      const showGlint = sim.shadowOnCorrect(run.minutes) && run.step === 0;
      alleyBits.glint.setAttribute("display", showGlint ? "inline" : "none");
      alleyBits.hole.setAttribute("display", run.step >= 1 ? "inline" : "none");
      alleyBits.rock.setAttribute("display", run.step === 2 ? "inline" : "none");
    }

    const bob = run.moving ? Math.sin(now / 90) * 1.8 : 0;
    Object.keys(players).forEach(function (id) {
      const p = players[id];
      const hiddenHere = run.hidden && id === run.scene;
      const y = FEET + (id === run.scene ? bob : 0) + (hiddenHere ? 36 : 0);
      p.g.setAttribute("transform", "translate(" + run.x.toFixed(1) + "," + y.toFixed(1) + ")");
      const face = (run.dir < 0 ? -1 : 1) * p.scale * (hiddenHere ? 0.72 : 1);
      const syy = p.scale * (hiddenHere ? 0.72 : 1);
      p.body.setAttribute("transform", "scale(" + face.toFixed(3) + "," + syy.toFixed(3) + ")");
      p.cone.setAttribute("display", "none");
    });
    if (run.hidden && covers[run.scene] && covers[run.scene][run.coverId]) {
      const cover = covers[run.scene][run.coverId];
      const p = players[run.scene];
      if (p.g.nextSibling !== cover) cover.parentNode.insertBefore(p.g, cover);
    } else if (players[run.scene] && players[run.scene].g.parentNode !== layers[run.scene]) {
      layers[run.scene].appendChild(players[run.scene].g);
    }

    run.npcs.forEach(function (npc) {
      const art = npcs[npc.id];
      if (!art) return;
      const sway = Math.sin(now / 160 + npc.x) * 1.2;
      art.g.setAttribute("transform", "translate(" + npc.x.toFixed(1) + "," + (FEET + sway).toFixed(1) + ")");
      art.body.setAttribute("transform", "scale(" + (npc.dir * art.scale).toFixed(3) + "," + art.scale + ")");
      const len = npc.vision;
      const dir = npc.dir;
      art.cone.setAttribute("d", "M0,-46 Q" + (dir * len * 0.55) + ",-28 " + (dir * len) + ",-6 Q" + (dir * len * 0.55) + ",10 0,8 Z");
      const looking = npc.scene === run.scene && !run.hidden && sim.lookingAt(npc, run.x);
      art.cone.setAttribute("fill", looking && run.acting ? "rgba(225,90,74,0.3)" : "rgba(255,214,140,0.1)");
      art.cone.setAttribute("display", "inline");
    });

    Object.keys(goals).forEach(function (id) {
      const show = id === run.scene && run.walkTo != null && !run.hidden;
      goals[id].setAttribute("opacity", show ? "0.85" : "0");
      if (show) goals[id].setAttribute("cx", run.walkTo.toFixed(1));
    });

    const clock = sim.formatTime(run.minutes);
    if (clock !== lastClock) {
      lastClock = clock;
      ui.clock.textContent = clock;
    }
    ui.timeFill.style.width = (t * 100).toFixed(1) + "%";
    const segs = ui.susp.querySelectorAll("i");
    segs.forEach(function (seg, i) {
      const f = Math.max(0, Math.min(1, run.suspicion / 25 - i));
      seg.style.setProperty("--f", f.toFixed(3));
    });
    ui.susp.classList.toggle("hot", run.suspicion >= 60);
    ui.flash.classList.toggle("on", !!(run.acting && sim.watchers(run).length));
    const iconY = 22 + t * 6;
    const iconX = 8 + t * 12;
    sunDot.setAttribute("cx", iconX.toFixed(1));
    sunDot.setAttribute("cy", iconY.toFixed(1));
    sunDot.setAttribute("fill", mix("#ffe6b0", "#e37b45", t));
    renderDock();
  }

  let sunDot = null;
  function buildSunIcon() {
    svgEl(ui.sunIco, "path", {
      d: "M4,26 Q16,8 28,26",
      fill: "none", stroke: "#e7c98a", "stroke-width": "1.4",
    });
    sunDot = svgEl(ui.sunIco, "circle", { r: "4", cx: "8", cy: "22", fill: "#ffe6b0" });
  }

  function wire() {
    ui.slides.forEach(function () {
      const b = document.createElement("b");
      ui.dots.appendChild(b);
    });
    renderTutor();
    ui.msg.replaceChildren(icon("msg"));
    ui.pause.replaceChildren(icon("pause"));
    syncMuteIcons();
    buildSunIcon();
    buildHarbor();
    buildAlley();
    buildSquare();
    buildMarket();

    ui.muteTitle.addEventListener("click", function () { audio.play("tap"); toggleMute(); });
    ui.mute.addEventListener("click", function () { audio.play("tap"); toggleMute(); });
    ui.mutePause.addEventListener("click", function () { audio.play("tap"); toggleMute(); });

    ui.start.addEventListener("click", function () {
      audio.ensure();
      audio.play("tap");
      if (ui.start.dataset.mode === "continue") continueRun();
      else startNew();
    });
    ui.fresh.addEventListener("click", function () {
      audio.ensure();
      audio.play("tap");
      startNew();
    });
    ui.tutorNext.addEventListener("click", function () {
      audio.play("tap");
      if (tutorI < ui.slides.length - 1) {
        tutorI += 1;
        renderTutor();
        return;
      }
      save.tutorialSeen = true;
      writeSave();
      showMessage(false);
    });
    ui.msgGo.addEventListener("click", function () {
      audio.ensure();
      audio.play("tap");
      if (readingFromPlay) {
        show("play");
        return;
      }
      save.tutorialSeen = true;
      writeSave();
      show("play");
      onEnterScene();
      persistRun();
    });
    ui.msg.addEventListener("click", function () {
      audio.play("tap");
      if (mode === "play") showMessage(true);
    });
    ui.pause.addEventListener("click", openPause);
    ui.resume.addEventListener("click", function () {
      audio.play("tap");
      show("play");
    });
    ui.menu.addEventListener("click", function () {
      audio.play("tap");
      persistRun();
      show("title");
    });
    ui.restart.addEventListener("click", function () {
      audio.play("tap");
      if (restartArm !== 1) {
        restartArm = 1;
        ui.restart.textContent = "متأكد؟ بينمسح التقدم";
        setTimeout(function () {
          if (restartArm === 1) {
            restartArm = 0;
            ui.restart.textContent = "من جديد";
          }
        }, 2400);
        return;
      }
      restartArm = 0;
      ui.restart.textContent = "من جديد";
      startNew();
    });
    ui.exitL.addEventListener("click", function () { onExit("left"); });
    ui.exitR.addEventListener("click", function () { onExit("right"); });
    ui.stage.addEventListener("pointerdown", function (ev) {
      if (ev.target.closest && ev.target.closest(".exit")) return;
      const svg = svgs[run && run.scene];
      if (!svg) return;
      const p = svgPoint(svg, ev);
      if (!p) return;
      onStage(p);
    });
    ui.act.addEventListener("click", function () {
      audio.play("tap");
      if (!run || run.step > 2) return;
      beginAction(STEP_ID[run.step], run.step === 0 ? sim.CORRECT_BRICK : undefined);
    });
    function wrongClick(btn) {
      audio.play("tap");
      const id = btn.dataset.act;
      if (!id) return;
      beginAction(id, id === "brick" ? sim.CORRECT_BRICK : undefined);
    }
    ui.wrongA.addEventListener("click", function () { wrongClick(ui.wrongA); });
    ui.wrongB.addEventListener("click", function () { wrongClick(ui.wrongB); });
    ui.hide.addEventListener("click", function () { audio.play("tap"); toggleHide(); });
    ui.wait.addEventListener("click", function () {
      audio.play("tap");
      const res = sim.startWait(run);
      if (!res.ok) toast("ما تقدر تستنى وأنت تشتغل");
      else toast("عدّيت عشر دقايق وأنت ساكت.");
    });
    ui.look.addEventListener("click", function () { audio.play("tap"); beginAction("herring"); });
    ui.retry.addEventListener("click", function () {
      audio.ensure();
      audio.play("tap");
      startNew();
    });
    ui.endMenu.addEventListener("click", function () {
      audio.play("tap");
      show("title");
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        if (mode === "play") openPause();
        else if (mode === "pause") show("play");
        return;
      }
      if (mode !== "play" || !run) return;
      if (ev.key === "ArrowLeft") {
        ev.preventDefault();
        sim.setWalk(run, run.x - 100, null);
      } else if (ev.key === "ArrowRight") {
        ev.preventDefault();
        sim.setWalk(run, run.x + 100, null);
      } else if (ev.key === " " || ev.code === "Space") {
        ev.preventDefault();
        if (!ui.act.hidden) ui.act.click();
      } else if (ev.key === "h" || ev.key === "H") toggleHide();
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden && mode === "play") openPause();
    });
    window.addEventListener("pagehide", persistRun);

    if (new URLSearchParams(location.search).has("debug")) {
      window.__LM = {
        sim: sim,
        get run() { return run; },
        get mode() { return mode; },
        setMinutes: function (m) { run.minutes = m; },
        hush: function () {
          hints.move = true;
          hints.alley = true;
          hints.shadowOn = true;
          hints.shadowOff = true;
          hints.late1 = true;
          hints.late2 = true;
          ui.toast.hidden = true;
        },
        setSuspicion: function (s) { run.suspicion = s; },
        teleport: function (scene, x) {
          run.scene = scene;
          run.x = x == null ? sim.PUZZLE_X : x;
          run.hidden = false;
          run.acting = null;
          run.walkTo = null;
        },
        placeGuard: function (x, dir) {
          const g = run.npcs.find(function (n) { return n.id === "guard"; });
          g.x = x;
          g.dir = dir;
        },
        show: show,
      };
    }
  }

  let last = 0;
  let footAcc = 0;
  let digAcc = 0;
  let saveAcc = 0;
  function frame(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (mode === "play" && run && !travelLock) {
      const events = sim.tick(run, dt);
      handleEvents(events);
      if (run && run.moving) {
        footAcc += dt;
        if (footAcc > 0.42) {
          footAcc = 0;
          audio.play("foot");
        }
      } else footAcc = 0;
      if (run && run.acting && run.acting.kind === "step" && run.acting.step === 1) {
        digAcc += dt;
        if (digAcc > 0.5) {
          digAcc = 0;
          audio.play("dig");
        }
      } else digAcc = 0;
      saveAcc += dt;
      if (saveAcc > 2.5) {
        saveAcc = 0;
        persistRun();
      }
      if (run && !run.done) checkHints();
    }
    if ((mode === "play" || mode === "pause") && run) renderWorld(now);
    requestAnimationFrame(frame);
  }

  wire();
  renderTitle();
  requestAnimationFrame(frame);
})();
