import test from "node:test";
import assert from "node:assert/strict";
import { createBall, kineticEnergy, resolveBallCollision, resolveWallCollision, stepPhysics } from "../src/physics.js";

test("creates a ball with default velocity and color", () => {
  assert.deepEqual(createBall({ x: 10, y: 20, radius: 8, mass: 2 }), { x: 10, y: 20, vx: 0, vy: 0, radius: 8, mass: 2, color: "#8ee5c0" });
});
test("rejects invalid mass", () => assert.throws(() => createBall({ x: 0, y: 0, mass: 0 }), RangeError));
test("gravity accelerates a ball", () => {
  const ball = createBall({ x: 50, y: 50, radius: 5, mass: 1 });
  stepPhysics([ball], { dt: 0.1, gravity: 20, restitution: 1, width: 200, height: 200 });
  assert.ok(Math.abs(ball.vy - 2) < 1e-9);
  assert.ok(Math.abs(ball.y - 50.2) < 1e-9);
});
test("equal masses exchange velocity elastically", () => {
  const a = createBall({ x: 45, y: 50, vx: 10, radius: 10, mass: 2 });
  const b = createBall({ x: 64, y: 50, vx: -10, radius: 10, mass: 2 });
  assert.equal(resolveBallCollision(a, b, 1), true);
  assert.ok(Math.abs(a.vx + 10) < 1e-9);
  assert.ok(Math.abs(b.vx - 10) < 1e-9);
});
test("inelastic impacts reduce relative speed", () => {
  const a = createBall({ x: 45, y: 50, vx: 10, radius: 10, mass: 1 });
  const b = createBall({ x: 64, y: 50, vx: -10, radius: 10, mass: 1 });
  resolveBallCollision(a, b, 0.5);
  assert.ok(Math.abs((b.vx - a.vx) - 10) < 1e-9);
});
test("separating overlaps are corrected without an impact impulse", () => {
  const a = createBall({ x: 45, y: 50, vx: -2, radius: 10, mass: 1 });
  const b = createBall({ x: 64, y: 50, vx: 2, radius: 10, mass: 1 });
  resolveBallCollision(a, b, 1);
  assert.equal(a.vx, -2);
  assert.equal(b.vx, 2);
});
test("wall response clamps and bounces a ball", () => {
  const ball = createBall({ x: 2, y: 20, vx: -10, radius: 5, mass: 1 });
  assert.equal(resolveWallCollision(ball, 100, 100, 0.5), true);
  assert.equal(ball.x, 5);
  assert.equal(ball.vx, 5);
});
test("step counts an overlapping pair once", () => {
  const balls = [createBall({ x: 45, y: 50, vx: 40, radius: 10, mass: 1 }), createBall({ x: 64, y: 50, vx: -40, radius: 10, mass: 1 })];
  assert.equal(stepPhysics(balls, { dt: 0.01, gravity: 0, restitution: 1, width: 200, height: 100 }), 1);
});
test("kinetic energy sums translational energy", () => {
  const balls = [createBall({ x: 0, y: 0, vx: 3, vy: 4, radius: 2, mass: 2 }), createBall({ x: 0, y: 0, vx: 2, radius: 2, mass: 1 })];
  assert.equal(kineticEnergy(balls), 27);
});
test("step rejects an invalid duration", () => assert.throws(() => stepPhysics([], { dt: 0, width: 100, height: 100 }), RangeError));

