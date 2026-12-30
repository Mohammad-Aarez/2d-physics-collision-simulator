// Small 2D circle-physics engine used by Motion Lab.

export function createBall({ x, y, vx = 0, vy = 0, radius = 20, mass = 3, color = "#8ee5c0" }) {
  if (![x, y, vx, vy, radius, mass].every(Number.isFinite) || radius <= 0 || mass <= 0) {
    throw new RangeError("Ball values must be finite; radius and mass must be positive.");
  }
  return { x, y, vx, vy, radius, mass, color };
}

export function kineticEnergy(balls) {
  return balls.reduce((sum, ball) => sum + 0.5 * ball.mass * (ball.vx ** 2 + ball.vy ** 2), 0);
}

export function resolveBallCollision(first, second, restitution = 0.85) {
  const dx = second.x - first.x;
  const dy = second.y - first.y;
  const minimumDistance = first.radius + second.radius;
  const distanceSquared = dx * dx + dy * dy;
  if (distanceSquared >= minimumDistance ** 2) return false;

  const distance = Math.sqrt(distanceSquared);
  const nx = distance < 1e-8 ? 1 : dx / distance;
  const ny = distance < 1e-8 ? 0 : dy / distance;
  const inverseFirst = 1 / first.mass;
  const inverseSecond = 1 / second.mass;
  const inverseTotal = inverseFirst + inverseSecond;
  const overlap = minimumDistance - distance;
  const correction = Math.max(overlap - 0.01, 0) * 0.82 / inverseTotal;
  first.x -= correction * inverseFirst * nx;
  first.y -= correction * inverseFirst * ny;
  second.x += correction * inverseSecond * nx;
  second.y += correction * inverseSecond * ny;

  const relativeNormalSpeed = (second.vx - first.vx) * nx + (second.vy - first.vy) * ny;
  if (relativeNormalSpeed < 0) {
    const impulse = -(1 + Math.max(0, Math.min(1, restitution))) * relativeNormalSpeed / inverseTotal;
    first.vx -= impulse * inverseFirst * nx;
    first.vy -= impulse * inverseFirst * ny;
    second.vx += impulse * inverseSecond * nx;
    second.vy += impulse * inverseSecond * ny;
  }
  return true;
}

export function resolveWallCollision(ball, width, height, restitution = 0.85) {
  let collided = false;
  const bounce = Math.max(0, Math.min(1, restitution));
  if (ball.x < ball.radius) {
    ball.x = ball.radius;
    if (ball.vx < 0) ball.vx = -ball.vx * bounce;
    collided = true;
  } else if (ball.x > width - ball.radius) {
    ball.x = width - ball.radius;
    if (ball.vx > 0) ball.vx = -ball.vx * bounce;
    collided = true;
  }
  if (ball.y < ball.radius) {
    ball.y = ball.radius;
    if (ball.vy < 0) ball.vy = -ball.vy * bounce;
    collided = true;
  } else if (ball.y > height - ball.radius) {
    ball.y = height - ball.radius;
    if (ball.vy > 0) ball.vy = -ball.vy * bounce;
    collided = true;
  }
  return collided;
}

export function stepPhysics(balls, { dt, gravity = 0, restitution = 0.85, width, height, iterations = 2 }) {
  if (!(dt > 0) || !Number.isFinite(dt)) throw new RangeError("Time step must be positive and finite.");
  if (!(width > 0) || !(height > 0)) throw new RangeError("World width and height must be positive.");
  const bounce = Math.max(0, Math.min(1, restitution));
  for (const ball of balls) {
    ball.vy += gravity * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    resolveWallCollision(ball, width, height, bounce);
  }

  let collisions = 0;
  for (let pass = 0; pass < iterations; pass += 1) {
    for (let i = 0; i < balls.length; i += 1) {
      for (let j = i + 1; j < balls.length; j += 1) {
        if (resolveBallCollision(balls[i], balls[j], bounce) && pass === 0) collisions += 1;
      }
    }
  }
  for (const ball of balls) resolveWallCollision(ball, width, height, bounce);
  return collisions;
}

