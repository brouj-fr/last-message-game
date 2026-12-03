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

  const paints = { top: [], mid: [], hor: [], suns: [], stars: [], windows: [], fogs: [], blobs: [], lanterns: [] };
  const svgs = {};
  const layers = {};
  const covers = {};
  const players = {};
  const npcs = {};
  const goals = {};
  let alleyBits = null;

  function addSky(svg, prefix) {
    const defs = svgEl(svg, "defs");
    const grad = svgEl(defs, "linearGradient", { id: prefix + "-sky", x1: "0", y1: "0", x2: "0", y2: "1" });
    paints.top.push(svgEl(grad, "stop", { offset: "0%", "stop-color": "#8fb4c6" }));
    paints.mid.push(svgEl(grad, "stop", { offset: "46%", "stop-color": "#f6d3a8" }));
    paints.hor.push(svgEl(grad, "stop", { offset: "78%", "stop-color": "#f0b56a" }));
    svgEl(svg, "rect", { width: "390", height: "540", fill: "url(#" + prefix + "-sky)" });
    [[36, 28], [90, 64], [160, 22], [230, 48], [300, 18], [348, 70]].forEach(function (p, i) {
      paints.stars.push(svgEl(svg, "circle", {
        cx: p[0], cy: p[1], r: i % 2 ? 1.2 : 1.7, fill: "#fff8e8", opacity: "0",
      }));
    });
    const glow = svgEl(svg, "circle", { r: "48", fill: "#ffd7a1", opacity: "0.4" });
    const core = svgEl(svg, "circle", { r: "18", fill: "#ffe6b0" });
    paints.suns.push({ glow: glow, core: core });
  }

  function windowRow(parent, x, y, n, gap) {
    for (let i = 0; i < n; i++) {
      const w = svgEl(parent, "rect", {
        x: x + i * gap, y: y, width: "12", height: "16", rx: "2", fill: "#f6d48a", opacity: "0.2",
      });
      w.setAttribute("class", "win-light");
      paints.windows.push(w);
    }
  }

  function fogBand(parent, y, rx) {
    const g = svgEl(parent, "g", { class: "fog-drift", opacity: "0.4" });
    svgEl(g, "ellipse", { cx: "80", cy: y, rx: rx, ry: "18", fill: "#f4f7f8" });
    svgEl(g, "ellipse", { cx: "230", cy: y + 8, rx: rx + 20, ry: "16", fill: "#e7eef1" });
    svgEl(g, "ellipse", { cx: "340", cy: y - 4, rx: "70", ry: "14", fill: "#f7fbfc" });
    paints.fogs.push(g);
    return g;
  }

  function cobbles(parent, y) {
    const g = svgEl(parent, "g", { opacity: "0.45" });
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 12; col++) {
        svgEl(g, "ellipse", {
          cx: col * 36 + (row % 2 ? 14 : 0) - 10,
          cy: y + row * 12,
          rx: "15", ry: "4.5", fill: row % 2 ? "#6a6158" : "#7d7368",
        });
      }
    }
  }

  function addPerson(parent, opt) {
    const g = svgEl(parent, "g", { class: "actor" });
    const cone = svgEl(g, "path", { fill: "rgba(255,214,140,0.16)" });
    const body = svgEl(g, "g");
    const blob = svgEl(body, "ellipse", { cx: "0", cy: "-2", rx: "14", ry: "4", fill: "#1a140f", opacity: "0.22" });
    paints.blobs.push(blob);
    const pants = opt.pants || "#2c241c";
    svgEl(body, "rect", { x: "-8", y: "-32", width: "6", height: "28", rx: "3", fill: pants });
    svgEl(body, "rect", { x: "2", y: "-32", width: "6", height: "28", rx: "3", fill: pants });
    svgEl(body, "rect", { x: "-9", y: "-8", width: "8", height: "5", rx: "2", fill: "#1a1614" });
    svgEl(body, "rect", { x: "2", y: "-8", width: "8", height: "5", rx: "2", fill: "#1a1614" });
    svgEl(body, "path", {
      d: "M-14,-68 C-17,-46 -16,-34 -13,-28 L14,-28 C16,-36 17,-48 13,-68 C6,-74 -4,-73 -14,-68 Z",
      fill: opt.coat,
    });
    svgEl(body, "path", {
      d: "M11,-58 C20,-50 18,-38 11,-34",
      stroke: opt.coat, "stroke-width": "5", fill: "none", "stroke-linecap": "round",
    });
    svgEl(body, "path", {
      d: "M-9,-64 C2,-54 12,-60 13,-52 C4,-48 -8,-50 -12,-60 Z",
      fill: opt.scarf,
    });
    svgEl(body, "circle", { cx: "1", cy: "-80", r: "11.5", fill: opt.skin || "#e4b892" });
    svgEl(body, "path", {
      d: opt.hair || "M-12,-78 C-16,-108 18,-106 13,-76 C8,-88 -6,-92 -12,-78 Z",
      fill: opt.hairColor || "#241c18",
    });
    svgEl(body, "circle", { cx: "6.5", cy: "-79", r: "1.5", fill: "#2a2118" });
    svgEl(body, "path", { d: "M3,-85 Q7,-88 11,-84", stroke: "#5a3d32", "stroke-width": "1.2", fill: "none" });
    if (opt.hat) {
      svgEl(body, "rect", { x: "-13", y: "-92", width: "26", height: "6", rx: "2", fill: opt.hat });
      svgEl(body, "path", { d: "M-8,-92 H8 V-104 Q0,-110 -8,-104 Z", fill: opt.hat });
      if (opt.badge) svgEl(body, "circle", { cx: "0", cy: "-98", r: "2.2", fill: "#e7c98a" });
    }
    if (opt.lamp) {
      svgEl(body, "line", { x1: "16", y1: "-48", x2: "22", y2: "-30", stroke: "#3a2e1c", "stroke-width": "2.4" });
      const lamp = svgEl(body, "circle", { cx: "23", cy: "-26", r: "5", fill: "#ffe1a3" });
      lamp.setAttribute("class", "lamp");
      paints.lanterns.push(lamp);
    }
    if (opt.basket) {
      svgEl(body, "path", { d: "M-16,-44 C-24,-34 -18,-28 -10,-30", stroke: "#6b3e24", "stroke-width": "3", fill: "none" });
      svgEl(body, "ellipse", { cx: "-18", cy: "-28", rx: "9", ry: "6", fill: "#c46b4a" });
      svgEl(body, "ellipse", { cx: "-18", cy: "-31", rx: "7", ry: "3", fill: "#e0b07a" });
    }
    if (opt.label) {
      const text = svgEl(g, "text", {
        y: "-136",
        "text-anchor": "middle",
        "font-size": "13",
        fill: "#fff8ee",
        stroke: "#1a1612",
        "stroke-width": "2",
        "paint-order": "stroke",
        "font-family": "Noto Kufi Arabic, Noto Sans Arabic, sans-serif",
      });
      text.setAttribute("direction", "rtl");
      text.textContent = opt.label;
    }
    return { g: g, body: body, cone: cone, scale: opt.scale || 1, player: !!opt.player };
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
    goals[id] = svgEl(g, "ellipse", { cx: "0", cy: String(FEET - 2), rx: "10", ry: "3.5", fill: "#e7c98a", opacity: "0" });
    return g;
  }

  function buildHarbor() {
    const svg = makeScene("harbor");
    addSky(svg, "h");
    svgEl(svg, "path", { d: "M0,360 C80,330 140,350 200,336 C270,320 320,348 390,330 L390,430 L0,430 Z", fill: "#1e6074" });
    svgEl(svg, "path", { d: "M0,390 C60,370 120,400 190,384 C260,368 320,396 390,378 L390,450 L0,450 Z", fill: "#27778c", opacity: "0.85" });
    const waves = svgEl(svg, "g", { class: "wave" });
    svgEl(waves, "path", { d: "M-40,410 Q-10,400 20,410 T80,410 T140,410 T200,410 T260,410 T320,410 T380,410 T440,410", fill: "none", stroke: "#d5eef5", "stroke-width": "2", opacity: "0.45" });
    svgEl(svg, "path", { d: "M18,250 L34,360 L8,360 Z", fill: "#24343f" });
    svgEl(svg, "rect", { x: "30", y: "168", width: "8", height: "82", fill: "#f4eadc" });
    svgEl(svg, "polygon", { points: "26,168 42,168 34,150", fill: "#c46b4a" });
    const ship = svgEl(svg, "g");
    svgEl(ship, "path", { d: "M210,348 L250,372 L330,372 L352,348 Z", fill: "#24343f" });
    svgEl(ship, "rect", { x: "262", y: "328", width: "36", height: "22", rx: "2", fill: "#c46b4a" });
    svgEl(ship, "rect", { x: "300", y: "300", width: "3", height: "48", fill: "#1a1614" });
    svgEl(ship, "path", { d: "M303,304 L324,316 L303,328 Z", fill: "#f4eadc", opacity: "0.9" });
    const office = svgEl(svg, "g");
    svgEl(office, "rect", { x: "248", y: "210", width: "142", height: "230", fill: "#d9c6ae" });
    svgEl(office, "polygon", { points: "240,210 398,210 372,176 266,176", fill: "#8d5a3c" });
    windowRow(office, 266, 230, 4, 28);
    windowRow(office, 266, 266, 4, 28);
    windowRow(office, 266, 302, 4, 28);
    svgEl(office, "rect", { x: "300", y: "360", width: "28", height: "48", rx: "2", fill: "#6a4632" });
    svgEl(svg, "rect", { x: "0", y: "430", width: "390", height: "110", fill: "#8d6544" });
    for (let i = 0; i < 14; i++) {
      svgEl(svg, "rect", { x: String(i * 30), y: "436", width: "26", height: "104", fill: i % 2 ? "#9a704c" : "#7d5838" });
    }
    svgEl(svg, "rect", { x: "0", y: "424", width: "390", height: "14", fill: "#6b4630" });
    for (let i = 0; i < 6; i++) {
      svgEl(svg, "rect", { x: String(24 + i * 64), y: "448", width: "8", height: "40", fill: "#4e3424" });
    }
    const crates = svgEl(svg, "g");
    covers.harbor.crates = crates;
    svgEl(crates, "rect", { x: "58", y: "430", width: "54", height: "70", rx: "3", fill: "#a8744a" });
    svgEl(crates, "rect", { x: "64", y: "400", width: "40", height: "34", rx: "3", fill: "#c4925c" });
    svgEl(crates, "path", { d: "M64,417 H104 M84,400 V434", stroke: "#6b4630", "stroke-width": "2" });
    svgEl(crates, "path", { d: "M64,464 H106 M84,430 V500", stroke: "#6b4630", "stroke-width": "2" });
    svgEl(svg, "ellipse", { cx: "230", cy: "478", rx: "22", ry: "12", fill: "#8e979c" });
    svgEl(svg, "ellipse", { cx: "222", cy: "474", rx: "8", ry: "4", fill: "#c5ced2", opacity: "0.7" });
    svgEl(svg, "rect", { x: "168", y: "392", width: "6", height: "78", fill: "#3a2e24" });
    const lantern = svgEl(svg, "rect", { x: "160", y: "378", width: "22", height: "16", rx: "3", fill: "#f6d48a" });
    paints.lanterns.push(lantern);
    paints.windows.push(lantern);
    const birds = svgEl(svg, "g", { class: "seagull", fill: "none", stroke: "#fff", "stroke-width": "2", "stroke-linecap": "round" });
    svgEl(birds, "path", { d: "M40,120 q8,-10 16,0" });
    svgEl(birds, "path", { d: "M56,120 q8,-10 16,0" });
    const birds2 = svgEl(svg, "g", { class: "seagull b", fill: "none", stroke: "#fff", "stroke-width": "2", "stroke-linecap": "round" });
    svgEl(birds2, "path", { d: "M250,90 q7,-8 14,0" });
    svgEl(birds2, "path", { d: "M264,90 q7,-8 14,0" });
    fogBand(svg, 400, 90);
    const layer = actorLayer(svg, "harbor");
    npcs.worker = addPerson(layer, { coat: "#7a4e32", scarf: "#e6c27a", hat: "#5c4636", scale: 0.98 });
    players.harbor = addPerson(layer, { coat: "#243044", scarf: "#3cb7b0", player: true, scale: 1 });
  }

  function buildAlley() {
    const svg = makeScene("alley");
    addSky(svg, "a");
    svgEl(svg, "rect", { x: "0", y: "300", width: "390", height: "240", fill: "#6e655c" });
    const tower = svgEl(svg, "g");
    svgEl(tower, "rect", { x: "26", y: "78", width: "78", height: "422", rx: "6", fill: "#f4eadc" });
    for (let i = 0; i < 6; i++) {
      svgEl(tower, "rect", { x: "26", y: String(150 + i * 52), width: "78", height: "18", fill: "#c46b4a" });
    }
    svgEl(tower, "rect", { x: "16", y: "132", width: "98", height: "10", rx: "2", fill: "#8d6a45" });
    svgEl(tower, "rect", { x: "34", y: "40", width: "62", height: "96", rx: "4", fill: "#16324a" });
    const glass = svgEl(tower, "rect", { x: "44", y: "52", width: "42", height: "58", rx: "3", fill: "#b7e4ea" });
    paints.lanterns.push(glass);
    svgEl(tower, "path", { d: "M30,40 H86 Q65,8 30,40 Z", fill: "#c46b4a" });
    svgEl(tower, "circle", { cx: "58", cy: "16", r: "4", fill: "#e7c98a" });
    svgEl(tower, "rect", { x: "52", y: "430", width: "22", height: "46", rx: "2", fill: "#6a4632" });

    svgEl(svg, "rect", { x: "150", y: "132", width: "240", height: "376", fill: "#e4d2b8" });
    for (let y = 150; y < 500; y += 22) {
      svgEl(svg, "rect", { x: "150", y: String(y), width: "240", height: "2", fill: "#d3bfa4", opacity: "0.8" });
    }
    svgEl(svg, "rect", { x: "150", y: "132", width: "8", height: "376", fill: "#cbb79a" });

    const lanternG = svgEl(svg, "g");
    svgEl(lanternG, "rect", { x: "176", y: "268", width: "6", height: "28", fill: "#3a2e24" });
    svgEl(lanternG, "path", { d: "M168,268 H196", stroke: "#3a2e24", "stroke-width": "3" });
    svgEl(lanternG, "rect", { x: "166", y: "292", width: "32", height: "28", rx: "4", fill: "#1d4f56" });
    const lglass = svgEl(lanternG, "rect", { x: "172", y: "298", width: "20", height: "16", rx: "2", fill: "#8fd4de" });
    paints.lanterns.push(lglass);
    svgEl(lanternG, "circle", { cx: "182", cy: "306", r: "16", fill: "#8fd4de", opacity: "0.25", class: "lantern-glow" });

    const med = svgEl(svg, "g");
    svgEl(med, "circle", { cx: "346", cy: "250", r: "18", fill: "#f7f1e6", stroke: "#2c6b66", "stroke-width": "3" });
    svgEl(med, "path", { d: "M332,252 Q346,238 360,252 Q346,260 332,252 Z", fill: "#2c6b66" });

    const hole = svgEl(svg, "ellipse", { cx: "292", cy: "356", rx: "12", ry: "8", fill: "#3a2a22" });
    const dirt = svgEl(svg, "ellipse", { cx: "310", cy: "370", rx: "14", ry: "5", fill: "#6b4a32" });
    const pebble = svgEl(svg, "ellipse", { cx: "292", cy: "356", rx: "8", ry: "5", fill: "#9aa3a8" });
    hole.setAttribute("display", "none");
    dirt.setAttribute("display", "none");
    pebble.setAttribute("display", "none");

    const shadow = svgEl(svg, "path", { fill: "rgba(36,18,28,0.38)" });
    const rim = svgEl(svg, "line", { y1: "392", y2: "508", stroke: "rgba(255,214,150,0.7)", "stroke-width": "3" });
    const brickGroups = [];
    sim.BRICKS.forEach(function (bx, i) {
      const g = svgEl(svg, "g");
      svgEl(g, "rect", {
        x: String(bx - 17), y: "346", width: "34", height: "18", rx: "2",
        fill: i === 2 ? "#d08468" : (i % 2 ? "#c46b4a" : "#b85a42"),
      });
      svgEl(g, "path", { d: "M" + (bx - 14) + ",355 H" + (bx + 14), stroke: "#6b3a2a", "stroke-width": "1" });
      brickGroups.push(g);
    });
    const glint = svgEl(svg, "g", { class: "glint" });
    svgEl(glint, "path", { d: "M292,328 L296,340 L308,342 L296,346 L292,358 L288,346 L276,342 L288,340 Z", fill: "#fff6d0" });
    glint.setAttribute("display", "none");

    svgEl(svg, "rect", { x: "0", y: "486", width: "390", height: "54", fill: "#4e4742" });
    cobbles(svg, 500);
    const wall = svgEl(svg, "g");
    covers.alley.wall = wall;
    svgEl(wall, "rect", { x: "104", y: "390", width: "52", height: "110", fill: "#cbb89a" });
    svgEl(wall, "rect", { x: "104", y: "390", width: "52", height: "10", fill: "#b85a42" });
    svgEl(wall, "rect", { x: "112", y: "412", width: "16", height: "22", fill: "#a89880" });

    const crates = svgEl(svg, "g");
    covers.alley.crates = crates;
    svgEl(crates, "rect", { x: "226", y: "448", width: "48", height: "52", rx: "3", fill: "#a8744a" });
    svgEl(crates, "rect", { x: "234", y: "424", width: "34", height: "28", rx: "2", fill: "#c4925c" });
    svgEl(crates, "path", { d: "M232,474 H268 M250,448 V500", stroke: "#6b4630", "stroke-width": "2" });

    fogBand(svg, 470, 100);
    const layer = actorLayer(svg, "alley");
    npcs.guard = addPerson(layer, {
      coat: "#16344a", scarf: "#c45a3a", hat: "#14283a", badge: true, lamp: true,
      scale: 1.08, label: "حارس الميناء", pants: "#1c2430",
    });
    players.alley = addPerson(layer, { coat: "#243044", scarf: "#3cb7b0", player: true, scale: 1 });
    alleyBits = { shadow: shadow, rim: rim, glint: glint, bricks: brickGroups, hole: hole, dirt: dirt, pebble: pebble };
  }

  function buildSquare() {
    const svg = makeScene("square");
    addSky(svg, "s");
    svgEl(svg, "rect", { x: "0", y: "250", width: "120", height: "250", fill: "#d7c3aa" });
    svgEl(svg, "rect", { x: "120", y: "210", width: "150", height: "290", fill: "#cbb49a" });
    svgEl(svg, "rect", { x: "270", y: "230", width: "120", height: "270", fill: "#e0cbb2" });
    svgEl(svg, "polygon", { points: "0,250 120,250 100,214 20,214", fill: "#8d5a3c" });
    svgEl(svg, "polygon", { points: "120,210 270,210 250,176 140,176", fill: "#6e4634" });
    svgEl(svg, "polygon", { points: "270,230 390,230 370,196 290,196", fill: "#8d5a3c" });
    windowRow(svg, 24, 280, 3, 30);
    windowRow(svg, 150, 240, 3, 34);
    windowRow(svg, 292, 270, 3, 30);
    svgEl(svg, "rect", { x: "0", y: "430", width: "390", height: "110", fill: "#6a6158" });
    cobbles(svg, 468);

    const tree = svgEl(svg, "g");
    svgEl(tree, "rect", { x: "190", y: "360", width: "14", height: "140", fill: "#5c4030" });
    svgEl(tree, "circle", { cx: "176", cy: "340", r: "28", fill: "#3e6b52" });
    svgEl(tree, "circle", { cx: "210", cy: "328", r: "32", fill: "#4e7d5c" });
    svgEl(tree, "circle", { cx: "198", cy: "352", r: "24", fill: "#2f5a44" });
    svgEl(tree, "circle", { cx: "168", cy: "360", r: "10", fill: "#c4a15a", opacity: "0.0", class: "leaf-gold" });

    svgEl(svg, "rect", { x: "150", y: "456", width: "54", height: "8", rx: "2", fill: "#8d5a3c" });
    svgEl(svg, "rect", { x: "156", y: "464", width: "5", height: "22", fill: "#5c4030" });
    svgEl(svg, "rect", { x: "194", y: "464", width: "5", height: "22", fill: "#5c4030" });

    const car = svgEl(svg, "g");
    covers.square.car = car;
    svgEl(car, "rect", { x: "62", y: "448", width: "92", height: "36", rx: "12", fill: "#3e6a78" });
    svgEl(car, "path", { d: "M78,448 Q90,418 112,418 H136 Q150,418 154,448 Z", fill: "#4e8290" });
    svgEl(car, "path", { d: "M92,446 Q100,426 116,426 H132 Q140,428 144,446 Z", fill: "#d7eef2", opacity: "0.85" });
    svgEl(car, "circle", { cx: "84", cy: "486", r: "10", fill: "#1c1814" });
    svgEl(car, "circle", { cx: "132", cy: "486", r: "10", fill: "#1c1814" });
    svgEl(car, "circle", { cx: "84", cy: "486", r: "4", fill: "#8d8378" });
    svgEl(car, "circle", { cx: "132", cy: "486", r: "4", fill: "#8d8378" });
    svgEl(car, "circle", { cx: "148", cy: "460", r: "3.5", fill: "#f6d48a", class: "win-light" });

    const wall = svgEl(svg, "g");
    covers.square.wall = wall;
    svgEl(wall, "rect", { x: "276", y: "360", width: "62", height: "140", fill: "#d9cbb8" });
    svgEl(wall, "rect", { x: "276", y: "360", width: "62", height: "12", fill: "#b85a42" });
    svgEl(wall, "path", { d: "M284,400 H330 M292,430 H340", stroke: "#c4b4a0", "stroke-width": "3" });

    svgEl(svg, "rect", { x: "214", y: "392", width: "5", height: "70", fill: "#3a2e24" });
    const lamp = svgEl(svg, "rect", { x: "206", y: "378", width: "20", height: "16", rx: "3", fill: "#f6d48a" });
    paints.windows.push(lamp);
    paints.lanterns.push(lamp);
    fogBand(svg, 450, 110);
    const layer = actorLayer(svg, "square");
    npcs.passer = addPerson(layer, { coat: "#3f5c4c", scarf: "#e6d3b4", scale: 0.96, hairColor: "#3a2a24" });
    players.square = addPerson(layer, { coat: "#243044", scarf: "#3cb7b0", player: true, scale: 1 });
  }

  function buildMarket() {
    const svg = makeScene("market");
    addSky(svg, "m");
    svgEl(svg, "rect", { x: "0", y: "180", width: "390", height: "280", fill: "#c9ad92" });
    svgEl(svg, "path", { d: "M20,300 V180 H90 V300", fill: "#b89478" });
    svgEl(svg, "path", { d: "M20,180 Q55,150 90,180", fill: "none", stroke: "#8d5a3c", "stroke-width": "8" });
    svgEl(svg, "path", { d: "M150,310 V170 H230 V310", fill: "#d8c0a4" });
    svgEl(svg, "path", { d: "M150,170 Q190,132 230,170", fill: "none", stroke: "#6e4634", "stroke-width": "8" });
    svgEl(svg, "path", { d: "M280,300 V190 H360 V300", fill: "#cbb49a" });
    svgEl(svg, "path", { d: "M280,190 Q320,156 360,190", fill: "none", stroke: "#8d5a3c", "stroke-width": "8" });
    windowRow(svg, 168, 196, 2, 28);
    const awning = svgEl(svg, "g");
    for (let i = 0; i < 8; i++) {
      svgEl(awning, "rect", { x: String(16 + i * 46), y: "300", width: "46", height: "28", fill: i % 2 ? "#2c6b66" : "#f3eadc" });
    }
    svgEl(awning, "path", { d: "M16,328 Q39,346 62,328 Q85,346 108,328 Q131,346 154,328 Q177,346 200,328 Q223,346 246,328 Q269,346 292,328 Q315,346 338,328 Q361,346 384,328", fill: "#e7d7c3" });
    [[70, 250], [200, 236], [320, 246]].forEach(function (p) {
      svgEl(svg, "line", { x1: p[0], y1: "210", x2: p[0], y2: String(p[1]), stroke: "#3a2e24", "stroke-width": "2" });
      const lamp = svgEl(svg, "rect", { x: String(p[0] - 8), y: String(p[1]), width: "16", height: "18", rx: "3", fill: "#f6d48a" });
      paints.windows.push(lamp);
      paints.lanterns.push(lamp);
    });
    svgEl(svg, "rect", { x: "0", y: "430", width: "390", height: "110", fill: "#6a6158" });
    cobbles(svg, 468);
    svgEl(svg, "rect", { x: "36", y: "400", width: "70", height: "46", rx: "3", fill: "#8a3e4b" });
    svgEl(svg, "path", { d: "M44,412 l12,16 l12,-16 l12,16 l12,-16", fill: "none", stroke: "#e6c27a", "stroke-width": "2" });
    svgEl(svg, "rect", { x: "250", y: "412", width: "46", height: "34", rx: "2", fill: "#1d4e5f" });
    svgEl(svg, "circle", { cx: "273", cy: "428", r: "6", fill: "#e6c27a", opacity: "0.7" });

    const well = svgEl(svg, "g");
    svgEl(well, "ellipse", { cx: "162", cy: "470", rx: "28", ry: "10", fill: "#8d8378" });
    svgEl(well, "rect", { x: "140", y: "430", width: "8", height: "40", fill: "#5c4030" });
    svgEl(well, "rect", { x: "176", y: "430", width: "8", height: "40", fill: "#5c4030" });
    svgEl(well, "path", { d: "M136,430 H190", stroke: "#5c4030", "stroke-width": "4" });
    svgEl(well, "ellipse", { cx: "162", cy: "458", rx: "16", ry: "6", fill: "#1e4d5c" });

    const baskets = svgEl(svg, "g");
    covers.market.baskets = baskets;
    svgEl(baskets, "ellipse", { cx: "304", cy: "470", rx: "26", ry: "16", fill: "#c4925c" });
    svgEl(baskets, "ellipse", { cx: "304", cy: "462", rx: "22", ry: "10", fill: "#e0b07a" });
    svgEl(baskets, "ellipse", { cx: "304", cy: "444", rx: "20", ry: "14", fill: "#b85a42" });
    svgEl(baskets, "ellipse", { cx: "304", cy: "436", rx: "16", ry: "8", fill: "#e6c7a0" });
    const cat = svgEl(svg, "g");
    svgEl(cat, "ellipse", { cx: "78", cy: "392", rx: "16", ry: "7", fill: "#d08a3a" });
    svgEl(cat, "circle", { cx: "92", cy: "386", r: "6", fill: "#d08a3a" });
    svgEl(cat, "path", { d: "M88,380 L90,386 L94,381 Z", fill: "#d08a3a" });
    svgEl(cat, "path", { d: "M62,392 Q50,384 58,378", stroke: "#d08a3a", "stroke-width": "2", fill: "none" });

    fogBand(svg, 455, 100);
    const layer = actorLayer(svg, "market");
    npcs.shopper = addPerson(layer, {
      coat: "#8a3e4b", scarf: "#e6c27a", basket: true, scale: 0.98, hairColor: "#3a2418",
      hair: "M-12,-78 C-14,-100 16,-98 12,-78 C8,-90 -8,-92 -12,-78 Z",
    });
    players.market = addPerson(layer, { coat: "#243044", scarf: "#3cb7b0", player: true, scale: 1 });
  }

  function drawPhoto() {
    const svg = svgEl(ui.photo, "svg", { viewBox: "0 0 320 180", role: "img" });
    svg.setAttribute("aria-label", "صورة جدار الفنار وعليها دائرة حمرا");
    svgEl(svg, "rect", { width: "320", height: "180", fill: "#e4d2b8" });
    for (let y = 0; y < 180; y += 18) {
      svgEl(svg, "rect", { y: String(y), width: "320", height: "2", fill: "#d3bfa4" });
    }
    svgEl(svg, "path", { d: "M0,0 L168,40 L168,180 L0,180 Z", fill: "rgba(40,24,28,0.33)" });
    svgEl(svg, "line", { x1: "168", y1: "40", x2: "168", y2: "180", stroke: "rgba(255,220,170,0.7)", "stroke-width": "2" });
    [[48, 108], [96, 108], [146, 108], [196, 108]].forEach(function (b, i) {
      svgEl(svg, "rect", {
        x: b[0], y: b[1], width: "36", height: "18", rx: "2",
        fill: i === 2 ? "#d08468" : "#b85a42",
      });
    });
    svgEl(svg, "ellipse", { cx: "164", cy: "116", rx: "24", ry: "16", fill: "none", stroke: "#d23b3b", "stroke-width": "3" });
    svgEl(svg, "path", { d: "M158,100 l2,3 l4,-1 l-1,4 l3,2 l-4,1 l-1,4 l-2,-3 l-4,1 l1,-4 l-3,-2 l4,-1 z", fill: "#fff4cc" });
    svgEl(svg, "rect", { x: "18", y: "48", width: "4", height: "24", fill: "#3a2e24" });
    svgEl(svg, "rect", { x: "10", y: "70", width: "22", height: "20", rx: "3", fill: "#1d4f56" });
    svgEl(svg, "rect", { x: "14", y: "74", width: "14", height: "12", rx: "2", fill: "#8fd4de" });
    svgEl(svg, "circle", { cx: "250", cy: "52", r: "16", fill: "#f7f1e6", stroke: "#2c6b66", "stroke-width": "3" });
    svgEl(svg, "path", { d: "M238,54 Q250,40 262,54 Q250,62 238,54 Z", fill: "#2c6b66" });
    svgEl(svg, "rect", { width: "320", height: "180", fill: "none", stroke: "#efe4d0", "stroke-width": "0" });
  }

  function drawTitleKey() {
    const svg = svgEl($("title-key"), "svg", { viewBox: "0 0 180 72" });
    const defs = svgEl(svg, "defs");
    const g = svgEl(defs, "linearGradient", { id: "orn-key", x1: "0", y1: "0", x2: "0", y2: "1" });
    svgEl(g, "stop", { offset: "0%", "stop-color": "#f6e2a8" });
    svgEl(g, "stop", { offset: "100%", "stop-color": "#a87532" });
    svgEl(svg, "circle", { cx: "36", cy: "36", r: "18", fill: "none", stroke: "url(#orn-key)", "stroke-width": "6" });
    svgEl(svg, "circle", { cx: "36", cy: "36", r: "6", fill: "#141a1f" });
    const num = svgEl(svg, "text", {
      x: "36", y: "41", "text-anchor": "middle", fill: "#f6e2a8", "font-size": "14",
      "font-family": "Noto Kufi Arabic, Noto Naskh Arabic, sans-serif",
    });
    num.textContent = "٧";
    svgEl(svg, "rect", { x: "52", y: "32", width: "92", height: "8", rx: "3", fill: "url(#orn-key)" });
    svgEl(svg, "rect", { x: "118", y: "32", width: "16", height: "14", fill: "url(#orn-key)" });
    svgEl(svg, "rect", { x: "140", y: "32", width: "12", height: "12", fill: "url(#orn-key)" });
  }

  function drawTitle() {
    const svg = svgEl($("title-art"), "svg", { viewBox: "0 0 390 240", preserveAspectRatio: "xMidYMax slice" });
    const defs = svgEl(svg, "defs");
    const grad = svgEl(defs, "linearGradient", { id: "title-sky", x1: "0", y1: "0", x2: "0", y2: "1" });
    svgEl(grad, "stop", { offset: "0%", "stop-color": "#e9844a" });
    svgEl(grad, "stop", { offset: "55%", "stop-color": "#f2b07a" });
    svgEl(grad, "stop", { offset: "100%", "stop-color": "#8fb4c6" });
    svgEl(svg, "rect", { width: "390", height: "240", fill: "url(#title-sky)" });
    svgEl(svg, "circle", { cx: "300", cy: "150", r: "28", fill: "#ffe1a8" });
    svgEl(svg, "circle", { cx: "300", cy: "150", r: "48", fill: "#ffb15a", opacity: "0.35" });
    svgEl(svg, "path", { d: "M0,150 C60,130 100,160 160,142 C230,122 280,156 390,136 L390,240 L0,240 Z", fill: "#1e4d5c" });
    svgEl(svg, "rect", { x: "46", y: "46", width: "36", height: "120", fill: "#f4eadc" });
    svgEl(svg, "rect", { x: "46", y: "70", width: "36", height: "10", fill: "#c46b4a" });
    svgEl(svg, "rect", { x: "46", y: "98", width: "36", height: "10", fill: "#c46b4a" });
    svgEl(svg, "rect", { x: "52", y: "22", width: "24", height: "28", fill: "#16324a" });
    svgEl(svg, "rect", { x: "56", y: "26", width: "16", height: "16", fill: "#b7e4ea" });
    svgEl(svg, "path", { d: "M46,22 H82 L64,8 Z", fill: "#c46b4a" });
    svgEl(svg, "path", { d: "M70,78 L150,150 L70,168 Z", fill: "rgba(30,16,24,0.25)" });
    const fog = svgEl(svg, "g", { class: "fog-drift" });
    svgEl(fog, "ellipse", { cx: "180", cy: "180", rx: "140", ry: "22", fill: "#f4f7f8", opacity: "0.45" });
    svgEl(fog, "ellipse", { cx: "300", cy: "196", rx: "100", ry: "16", fill: "#fff", opacity: "0.35" });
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
    const svg = svgEl(ui.endArt, "svg", { viewBox: "0 0 360 160" });
    if (kind === "win") {
      const defs = svgEl(svg, "defs");
      const g = svgEl(defs, "linearGradient", { id: "keymetal", x1: "0", y1: "0", x2: "0", y2: "1" });
      svgEl(g, "stop", { offset: "0%", "stop-color": "#f3dd9a" });
      svgEl(g, "stop", { offset: "100%", "stop-color": "#a87532" });
      svgEl(svg, "rect", { width: "360", height: "160", fill: "#1c2430" });
      svgEl(svg, "circle", { cx: "118", cy: "78", r: "36", fill: "none", stroke: "url(#keymetal)", "stroke-width": "11" });
      svgEl(svg, "circle", { cx: "118", cy: "78", r: "16", fill: "#1c2430" });
      const num = svgEl(svg, "text", {
        x: "118", y: "86", "text-anchor": "middle", fill: "#f6e2a8", "font-size": "26",
        "font-family": "Noto Kufi Arabic, Noto Naskh Arabic, sans-serif",
      });
      num.textContent = "٧";
      svgEl(svg, "rect", { x: "150", y: "71", width: "130", height: "14", rx: "4", fill: "url(#keymetal)" });
      svgEl(svg, "rect", { x: "236", y: "71", width: "26", height: "22", fill: "url(#keymetal)" });
      svgEl(svg, "rect", { x: "270", y: "71", width: "18", height: "18", fill: "url(#keymetal)" });
    } else if (kind === "sunset") {
      svgEl(svg, "rect", { width: "360", height: "160", fill: "#2a1c3e" });
      svgEl(svg, "circle", { cx: "180", cy: "150", r: "48", fill: "#e37b45" });
      svgEl(svg, "path", { d: "M0,120 L40,90 L70,120 L120,70 L160,120 L210,84 L250,120 L300,96 L360,120 L360,160 L0,160 Z", fill: "#1a1424" });
      svgEl(svg, "ellipse", { cx: "180", cy: "130", rx: "120", ry: "16", fill: "#d5e0e6", opacity: "0.25" });
    } else {
      svgEl(svg, "rect", { width: "360", height: "160", fill: "#1c2834" });
      svgEl(svg, "circle", { cx: "168", cy: "78", r: "26", fill: "#e4b892" });
      svgEl(svg, "path", { d: "M120,150 Q140,96 168,96 Q196,96 214,150 Z", fill: "#16344a" });
      svgEl(svg, "rect", { x: "148", y: "48", width: "40", height: "8", rx: "2", fill: "#14283a" });
      svgEl(svg, "circle", { cx: "230", cy: "92", r: "10", fill: "#ffe1a3" });
      svgEl(svg, "ellipse", { cx: "80", cy: "130", rx: "50", ry: "12", fill: "#d5e0e6", opacity: "0.2" });
    }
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
    if (run.scene === "alley" && p.y > 360 && p.y < 470) {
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
    const colors = skyAt(t);
    paints.top.forEach(function (n) { n.setAttribute("stop-color", colors.top); });
    paints.mid.forEach(function (n) { n.setAttribute("stop-color", colors.mid); });
    paints.hor.forEach(function (n) { n.setAttribute("stop-color", colors.hor); });
    ui.stage.style.background = colors.top;
    ui.screen.style.setProperty("--dusk", t.toFixed(3));
    const sx = 300 - t * 220;
    const sy = 64 + t * 380;
    const sunFade = t > 0.86 ? Math.max(0, 1 - (t - 0.86) / 0.14) : 1;
    paints.suns.forEach(function (sun) {
      sun.core.setAttribute("cx", sx);
      sun.core.setAttribute("cy", sy);
      sun.glow.setAttribute("cx", sx);
      sun.glow.setAttribute("cy", sy);
      sun.core.setAttribute("fill", mix("#ffe6b0", "#e37b45", t));
      sun.core.setAttribute("opacity", String(sunFade));
      sun.glow.setAttribute("opacity", String(0.35 * sunFade));
    });
    const starOp = Math.max(0, (t - 0.72) / 0.28) * 0.85;
    paints.stars.forEach(function (star) { star.setAttribute("opacity", starOp.toFixed(2)); });
    const winOp = (0.15 + Math.max(0, (t - 0.3) / 0.7) * 0.85).toFixed(2);
    paints.windows.forEach(function (w) { w.setAttribute("opacity", winOp); });
    paints.lanterns.forEach(function (w) { w.setAttribute("opacity", Math.min(1, 0.35 + t).toFixed(2)); });
    const fogOp = (0.28 + t * 0.4).toFixed(2);
    paints.fogs.forEach(function (f) { f.setAttribute("opacity", fogOp); });
    const blobRx = 12 + t * 20;
    paints.blobs.forEach(function (b) { b.setAttribute("rx", blobRx.toFixed(1)); });

    Object.keys(svgs).forEach(function (id) {
      svgs[id].style.display = id === run.scene ? "block" : "none";
    });

    if (alleyBits) {
      const tip = sim.shadowTipX(run.minutes);
      alleyBits.shadow.setAttribute("d", "M88,150 L" + tip.toFixed(1) + ",300 L" + tip.toFixed(1) + ",508 L112,508 Z");
      alleyBits.rim.setAttribute("x1", tip.toFixed(1));
      alleyBits.rim.setAttribute("x2", tip.toFixed(1));
      alleyBits.rim.setAttribute("y1", "300");
      const showGlint = sim.shadowOnCorrect(run.minutes) && run.step === 0;
      alleyBits.glint.setAttribute("display", showGlint ? "inline" : "none");
      const loose = alleyBits.bricks[sim.CORRECT_BRICK];
      loose.setAttribute("transform", run.step >= 1 ? "translate(12,-16) rotate(-14 292 355)" : "");
      const dug = run.step >= 1;
      alleyBits.hole.setAttribute("display", dug ? "inline" : "none");
      alleyBits.dirt.setAttribute("display", run.step >= 2 ? "inline" : "none");
      alleyBits.pebble.setAttribute("display", run.step === 2 ? "inline" : "none");
    }

    const bob = run.moving ? Math.sin(now / 90) * 1.8 : 0;
    Object.keys(players).forEach(function (id) {
      const p = players[id];
      const hiddenHere = run.hidden && id === run.scene;
      const y = FEET + (id === run.scene ? bob : 0) + (hiddenHere ? 16 : 0);
      p.g.setAttribute("transform", "translate(" + run.x.toFixed(1) + "," + y.toFixed(1) + ")");
      const face = (run.dir < 0 ? -1 : 1) * p.scale * (hiddenHere ? 0.8 : 1);
      const syy = p.scale * (hiddenHere ? 0.8 : 1);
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
      art.cone.setAttribute("d", "M0,-52 L" + (npc.dir * len) + ",-12 L" + (npc.dir * len) + ",14 Z");
      const looking = npc.scene === run.scene && !run.hidden && sim.lookingAt(npc, run.x);
      art.cone.setAttribute("fill", looking && run.acting ? "rgba(225,90,74,0.42)" : "rgba(255,214,140,0.28)");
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
    drawTitleKey();
    drawTitle();
    drawPhoto();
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
