import type { Point, SwipeDirection } from "./types";

export function distance(a: Point, b: Point): number {
  return Math.sqrt((b.x - a.x) ** 2 + (b.y - a.y) ** 2);
}

export function totalPathLength(points: Point[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    len += distance(points[i - 1], points[i]);
  }
  return len;
}

export function straightLineDistance(points: Point[]): number {
  if (points.length < 2) return 0;
  return distance(points[0], points[points.length - 1]);
}

export function duration(points: Point[]): number {
  if (points.length < 2) return 0;
  return points[points.length - 1].t - points[0].t;
}

export function centroid(points: Point[]): { x: number; y: number } {
  const n = points.length;
  if (n === 0) return { x: 0, y: 0 };
  const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / n, y: sum.y / n };
}

export function angle(a: Point, b: Point): number {
  return Math.atan2(b.y - a.y, b.x - a.x);
}

export function angleDeg(radians: number): number {
  return (radians * 180) / Math.PI;
}

export function velocity(points: Point[]): number {
  const d = straightLineDistance(points);
  const t = duration(points);
  return t > 0 ? d / t : 0;
}

export function velocityXY(points: Point[]): { x: number; y: number } {
  if (points.length < 2) return { x: 0, y: 0 };
  const last = points[points.length - 1];
  const prev = points[Math.max(0, points.length - 4)];
  const dt = last.t - prev.t;
  if (dt === 0) return { x: 0, y: 0 };
  return {
    x: (last.x - prev.x) / dt,
    y: (last.y - prev.y) / dt,
  };
}

export function curvature(points: Point[]): number {
  const pathLen = totalPathLength(points);
  const straightLen = straightLineDistance(points);
  if (straightLen === 0) return Infinity;
  return pathLen / straightLen - 1;
}

export function maxDrift(points: Point[]): number {
  if (points.length === 0) return 0;
  const c = centroid(points);
  let max = 0;
  for (const p of points) {
    const d = Math.sqrt((p.x - c.x) ** 2 + (p.y - c.y) ** 2);
    if (d > max) max = d;
  }
  return max;
}

export function swipeDirection(a: Point, b: Point): SwipeDirection {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx > 0 ? "right" : "left";
  }
  return dy > 0 ? "down" : "up";
}

export function predictEnd(points: Point[], frames: number = 10): { x: number; y: number } {
  if (points.length < 2) return points[0] ?? { x: 0, y: 0 };
  const vel = velocityXY(points);
  const last = points[points.length - 1];
  const frameTime = 16;
  const friction = 0.92;
  let px = last.x;
  let py = last.y;
  let vx = vel.x * frameTime;
  let vy = vel.y * frameTime;
  for (let i = 0; i < frames; i++) {
    px += vx;
    py += vy;
    vx *= friction;
    vy *= friction;
  }
  return { x: Math.round(px), y: Math.round(py) };
}
