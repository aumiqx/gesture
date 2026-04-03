import type {
  Point,
  RecognizedGesture,
  RecognizeOptions,
  TapResult,
  DoubleTapResult,
  LongPressResult,
  SwipeResult,
  FlickResult,
  PanResult,
  UnknownResult,
} from "./types";
import {
  distance,
  straightLineDistance,
  totalPathLength,
  duration,
  centroid,
  angle,
  velocity,
  velocityXY,
  curvature,
  maxDrift,
  swipeDirection,
  predictEnd,
} from "./math";

const DEFAULTS: Required<RecognizeOptions> = {
  tapMaxDistance: 10,
  tapMaxDuration: 300,
  doubleTapMaxInterval: 300,
  longPressMinDuration: 500,
  longPressMaxDrift: 15,
  swipeMinDistance: 30,
  swipeMinVelocity: 0.3,
  flickMinVelocity: 1.5,
};

function isTap(points: Point[], opts: Required<RecognizeOptions>): TapResult | null {
  const d = maxDrift(points);
  const t = duration(points);
  if (d <= opts.tapMaxDistance && t <= opts.tapMaxDuration) {
    const c = centroid(points);
    return {
      type: "tap",
      confidence: 1 - (d / opts.tapMaxDistance) * 0.3 - (t / opts.tapMaxDuration) * 0.3,
      duration: t,
      distance: d,
      points: points.length,
      center: c,
    };
  }
  return null;
}

function isLongPress(points: Point[], opts: Required<RecognizeOptions>): LongPressResult | null {
  const d = maxDrift(points);
  const t = duration(points);
  if (d <= opts.longPressMaxDrift && t >= opts.longPressMinDuration) {
    const c = centroid(points);
    return {
      type: "long-press",
      confidence: Math.min(1, 0.7 + (t / 2000) * 0.3) * (1 - d / opts.longPressMaxDrift * 0.2),
      duration: t,
      distance: d,
      points: points.length,
      center: c,
      drift: d,
    };
  }
  return null;
}

function isSwipe(points: Point[], opts: Required<RecognizeOptions>): SwipeResult | null {
  const dist = straightLineDistance(points);
  const vel = velocity(points);
  const t = duration(points);
  if (dist >= opts.swipeMinDistance && vel >= opts.swipeMinVelocity) {
    const first = points[0];
    const last = points[points.length - 1];
    const dir = swipeDirection(first, last);
    const curv = curvature(points);
    const a = angle(first, last);
    const straightness = Math.max(0, 1 - curv);
    return {
      type: "swipe",
      confidence: Math.min(1, straightness * 0.6 + Math.min(vel / 2, 1) * 0.4),
      duration: t,
      distance: dist,
      points: points.length,
      direction: dir,
      velocity: vel,
      angle: a,
      curvature: curv,
      startPoint: { x: first.x, y: first.y },
      endPoint: { x: last.x, y: last.y },
      predictedEnd: predictEnd(points),
    };
  }
  return null;
}

function isFlick(points: Point[], opts: Required<RecognizeOptions>): FlickResult | null {
  const vel = velocity(points);
  const dist = straightLineDistance(points);
  const t = duration(points);
  if (vel >= opts.flickMinVelocity && dist >= opts.swipeMinDistance * 0.5 && t < 200) {
    const first = points[0];
    const last = points[points.length - 1];
    const dir = swipeDirection(first, last);
    const a = angle(first, last);
    return {
      type: "flick",
      confidence: Math.min(1, vel / (opts.flickMinVelocity * 2) * 0.7 + 0.3),
      duration: t,
      distance: dist,
      points: points.length,
      direction: dir,
      velocity: vel,
      angle: a,
    };
  }
  return null;
}

function isPan(points: Point[]): PanResult | null {
  const dist = straightLineDistance(points);
  const t = duration(points);
  if (dist > 5 && t > 100) {
    const first = points[0];
    const last = points[points.length - 1];
    const vel = velocityXY(points);
    const c = centroid(points);
    return {
      type: "pan",
      confidence: 0.6,
      duration: t,
      distance: dist,
      points: points.length,
      delta: { x: last.x - first.x, y: last.y - first.y },
      velocity: vel,
      center: c,
    };
  }
  return null;
}

/**
 * Recognize a gesture from a sequence of pointer coordinates.
 *
 * Pure function. No DOM, no events, no side effects.
 * Input: array of {x, y, t} points.
 * Output: classified gesture with confidence score.
 */
export function recognize(
  points: Point[],
  options?: RecognizeOptions
): RecognizedGesture {
  if (points.length === 0) {
    return { type: "unknown", confidence: 0, duration: 0, distance: 0, points: 0 };
  }

  const opts = { ...DEFAULTS, ...options };

  // Single point = tap
  if (points.length === 1) {
    return {
      type: "tap",
      confidence: 1,
      duration: 0,
      distance: 0,
      points: 1,
      center: { x: points[0].x, y: points[0].y },
    } satisfies TapResult;
  }

  // Check in priority order: flick > tap > long-press > swipe > pan
  const flick = isFlick(points, opts);
  if (flick && flick.confidence > 0.6) return flick;

  const tap = isTap(points, opts);
  if (tap && tap.confidence > 0.5) return tap;

  const longPress = isLongPress(points, opts);
  if (longPress && longPress.confidence > 0.5) return longPress;

  const swipe = isSwipe(points, opts);
  if (swipe && swipe.confidence > 0.4) return swipe;

  const pan = isPan(points);
  if (pan) return pan;

  return {
    type: "unknown",
    confidence: 0,
    duration: duration(points),
    distance: straightLineDistance(points),
    points: points.length,
  } satisfies UnknownResult;
}

/**
 * Recognize a double-tap from two separate gesture sequences.
 */
export function recognizeDoubleTap(
  first: Point[],
  second: Point[],
  options?: RecognizeOptions
): DoubleTapResult | null {
  const opts = { ...DEFAULTS, ...options };
  const tap1 = isTap(first, opts);
  const tap2 = isTap(second, opts);
  if (!tap1 || !tap2) return null;

  const lastOfFirst = first[first.length - 1];
  const firstOfSecond = second[0];
  const interval = firstOfSecond.t - lastOfFirst.t;
  const dist = Math.sqrt(
    (tap1.center.x - tap2.center.x) ** 2 + (tap1.center.y - tap2.center.y) ** 2
  );

  if (interval <= opts.doubleTapMaxInterval && dist <= opts.tapMaxDistance * 3) {
    return {
      type: "double-tap",
      confidence: Math.min(tap1.confidence, tap2.confidence) * (1 - interval / opts.doubleTapMaxInterval * 0.2),
      duration: firstOfSecond.t - first[0].t + duration(second),
      distance: dist,
      points: first.length + second.length,
      center: {
        x: (tap1.center.x + tap2.center.x) / 2,
        y: (tap1.center.y + tap2.center.y) / 2,
      },
      interval,
    };
  }
  return null;
}

/**
 * Predict what gesture is forming from a PARTIAL sequence.
 * Call this mid-gesture to get early classification.
 */
export function predict(
  points: Point[],
  options?: RecognizeOptions
): { likely: RecognizedGesture; alternatives: RecognizedGesture[] } {
  if (points.length < 2) {
    const tap: TapResult = {
      type: "tap",
      confidence: 0.5,
      duration: 0,
      distance: 0,
      points: points.length,
      center: points[0] ? { x: points[0].x, y: points[0].y } : { x: 0, y: 0 },
    };
    return { likely: tap, alternatives: [] };
  }

  const opts = { ...DEFAULTS, ...options };
  const candidates: RecognizedGesture[] = [];

  const flick = isFlick(points, opts);
  if (flick) candidates.push(flick);

  const swipe = isSwipe(points, opts);
  if (swipe) candidates.push(swipe);

  const tap = isTap(points, opts);
  if (tap) candidates.push(tap);

  const longPress = isLongPress(points, opts);
  if (longPress) candidates.push(longPress);

  const pan = isPan(points);
  if (pan) candidates.push(pan);

  if (candidates.length === 0) {
    return {
      likely: { type: "unknown", confidence: 0, duration: duration(points), distance: straightLineDistance(points), points: points.length },
      alternatives: [],
    };
  }

  candidates.sort((a, b) => b.confidence - a.confidence);
  return {
    likely: candidates[0],
    alternatives: candidates.slice(1),
  };
}
