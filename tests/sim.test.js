const test = require("node:test");
const assert = require("node:assert/strict");
const sim = require("../js/sim.js");

function finish(run, seconds) {
  const all = [];
  const steps = Math.ceil(seconds / 0.05);
  for (let i = 0; i < steps; i++) all.push(...sim.tick(run, 0.05));
  return all;
}

test("clock formatting uses eastern arabic digits", () => {
  assert.equal(sim.formatTime(16 * 60 + 40), "٤:٤٠ م");
  assert.equal(sim.formatTime(18 * 60 + 5), "٦:٠٥ م");
});

test("shadow window opens and closes", () => {
  assert.equal(sim.shadowOnCorrect(sim.CLOCK.shadowStart - 0.2), false);
  assert.equal(sim.shadowOnCorrect(sim.CLOCK.shadowStart), true);
  assert.equal(sim.shadowOnCorrect(17 * 60 + 40), true);
  assert.equal(sim.shadowOnCorrect(sim.CLOCK.shadowEnd), true);
  assert.equal(sim.shadowOnCorrect(sim.CLOCK.shadowEnd + 0.2), false);
  const tip = sim.shadowTipX(17 * 60 + 18);
  assert.ok(Math.abs(tip - sim.BRICKS[sim.CORRECT_BRICK]) < 8);
});

test("actions must be in order and wrong ones cost time", () => {
  const run = sim.createRun();
  run.scene = "alley";
  run.x = sim.PUZZLE_X;
  run.minutes = 17 * 60 + 40;
  const guard = run.npcs.find((n) => n.id === "guard");
  guard.x = 50;
  guard.dir = -1;
  guard.speed = 0;
  const before = run.minutes;
  assert.equal(sim.tryAction(run, "dig").ok, true);
  finish(run, 1.3);
  assert.equal(run.step, 0);
  assert.ok(run.minutes >= before + sim.PENALTY.order);

  const brick = sim.tryAction(run, "brick", sim.CORRECT_BRICK);
  assert.equal(brick.ok, true);
  finish(run, sim.STEPS[0].dur + 0.1);
  assert.equal(run.step, 1);

  finish(run, 0);
  assert.equal(sim.tryAction(run, "rock").ok, true);
  const mid = run.minutes;
  finish(run, 1.3);
  assert.equal(run.step, 1);
  assert.ok(run.minutes >= mid + sim.PENALTY.order);

  assert.equal(sim.tryAction(run, "dig").ok, true);
  finish(run, sim.STEPS[1].dur + 0.1);
  assert.equal(run.step, 2);
  assert.equal(sim.tryAction(run, "rock").ok, true);
  const ev = finish(run, sim.STEPS[2].dur + 0.1);
  assert.equal(run.step, 3);
  assert.equal(run.done, "win");
  assert.ok(ev.some((e) => e.type === "win"));
});

test("wrong brick and early shadow do not reveal the key", () => {
  const run = sim.createRun();
  run.scene = "alley";
  run.x = sim.PUZZLE_X;
  run.minutes = 16 * 60 + 50;
  sim.tryAction(run, "brick", 0);
  finish(run, 1.5);
  assert.equal(run.step, 0);

  run.minutes = 16 * 60 + 55;
  sim.tryAction(run, "brick", sim.CORRECT_BRICK);
  const ev = finish(run, 1.4);
  assert.equal(run.step, 0);
  assert.ok(ev.some((e) => e.type === "act-fail" && e.reason === "shadow"));
});

test("guard sees an exposed worker and hiding breaks line of sight", () => {
  const run = sim.createRun();
  run.scene = "alley";
  run.x = sim.PUZZLE_X;
  run.minutes = 17 * 60 + 30;
  const guard = run.npcs.find((n) => n.id === "guard");
  guard.x = run.x - 40;
  guard.dir = 1;
  assert.equal(sim.lookingAt(guard, run.x), true);
  sim.tryAction(run, "brick", sim.CORRECT_BRICK);
  finish(run, 1.2);
  assert.ok(run.suspicion > 15);

  const hidden = sim.hide(run);
  assert.equal(hidden.ok, true);
  assert.equal(run.acting, null);
  const snap = run.suspicion;
  finish(run, 1);
  assert.equal(run.suspicion, snap);
  assert.equal(sim.watchers(run).length, 0);
});

test("a full suspicion meter fails the level", () => {
  const run = sim.createRun();
  run.scene = "alley";
  run.x = sim.PUZZLE_X;
  run.minutes = 17 * 60 + 40;
  run.suspicion = 92;
  const guard = run.npcs.find((n) => n.id === "guard");
  guard.x = run.x - 30;
  guard.dir = 1;
  sim.tryAction(run, "dig");
  const ev = finish(run, 1.2);
  assert.equal(run.done, "spotted");
  assert.ok(ev.some((e) => e.type === "spotted"));
});

test("sunset ends the level and waiting can push the clock there", () => {
  const run = sim.createRun();
  run.minutes = sim.CLOCK.end - 0.05;
  const ev = sim.tick(run, 0.4);
  assert.equal(run.done, "sunset");
  assert.ok(ev.some((e) => e.type === "sunset"));

  const waiting = sim.createRun();
  waiting.minutes = sim.CLOCK.end - 6;
  assert.equal(sim.startWait(waiting).ok, true);
  const ev2 = finish(waiting, 1.3);
  assert.equal(waiting.done, "sunset");
  assert.ok(ev2.some((e) => e.type === "sunset"));
});

test("facing away or standing out of range is safe", () => {
  const run = sim.createRun();
  run.scene = "alley";
  run.x = sim.PUZZLE_X;
  run.minutes = 17 * 60 + 40;
  const guard = run.npcs.find((n) => n.id === "guard");
  guard.x = 200;
  guard.dir = -1;
  sim.tryAction(run, "brick", sim.CORRECT_BRICK);
  const ev = finish(run, sim.STEPS[0].dur + 0.05);
  assert.equal(run.step, 1);
  assert.equal(ev.some((e) => e.type === "seen"), false);
});

test("travel loop and save round-trip", () => {
  const run = sim.createRun();
  const hop = sim.goToScene(run, "right");
  assert.equal(hop.scene, "alley");
  assert.equal(run.x, sim.SCENES.alley.spawns.harbor);
  sim.goToScene(run, "right");
  assert.equal(run.scene, "square");
  sim.goToScene(run, "right");
  assert.equal(run.scene, "market");
  sim.goToScene(run, "right");
  assert.equal(run.scene, "harbor");

  run.step = 1;
  run.suspicion = 12;
  run.minutes = 17 * 60 + 2;
  const back = sim.importRun(sim.exportRun(run));
  assert.equal(back.scene, "harbor");
  assert.equal(back.step, 1);
  assert.equal(back.suspicion, 12);
  assert.equal(back.minutes, 17 * 60 + 2);
});

test("herring far from the player is refused", () => {
  const run = sim.createRun();
  run.x = 40;
  assert.equal(sim.tryAction(run, "herring").ok, false);
});
