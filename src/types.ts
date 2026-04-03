export interface Point {
  x: number;
  y: number;
  t: number;
}

export type GestureType =
  | "tap"
  | "double-tap"
  | "long-press"
  | "swipe"
  | "flick"
  | "pinch"
  | "rotate"
  | "pan"
  | "unknown";

export type SwipeDirection = "up" | "down" | "left" | "right";

export interface GestureResult {
  type: GestureType;
  confidence: number;
  duration: number;
  distance: number;
  points: number;
}

export interface TapResult extends GestureResult {
  type: "tap";
  center: { x: number; y: number };
}

export interface DoubleTapResult extends GestureResult {
  type: "double-tap";
  center: { x: number; y: number };
  interval: number;
}

export interface LongPressResult extends GestureResult {
  type: "long-press";
  center: { x: number; y: number };
  drift: number;
}

export interface SwipeResult extends GestureResult {
  type: "swipe";
  direction: SwipeDirection;
  velocity: number;
  angle: number;
  curvature: number;
  startPoint: { x: number; y: number };
  endPoint: { x: number; y: number };
  predictedEnd: { x: number; y: number };
}

export interface FlickResult extends GestureResult {
  type: "flick";
  direction: SwipeDirection;
  velocity: number;
  angle: number;
}

export interface PanResult extends GestureResult {
  type: "pan";
  delta: { x: number; y: number };
  velocity: { x: number; y: number };
  center: { x: number; y: number };
}

export interface PinchResult extends GestureResult {
  type: "pinch";
  scale: number;
  center: { x: number; y: number };
}

export interface RotateResult extends GestureResult {
  type: "rotate";
  angle: number;
  center: { x: number; y: number };
}

export interface UnknownResult extends GestureResult {
  type: "unknown";
}

export type RecognizedGesture =
  | TapResult
  | DoubleTapResult
  | LongPressResult
  | SwipeResult
  | FlickResult
  | PanResult
  | PinchResult
  | RotateResult
  | UnknownResult;

export interface RecognizeOptions {
  tapMaxDistance?: number;
  tapMaxDuration?: number;
  doubleTapMaxInterval?: number;
  longPressMinDuration?: number;
  longPressMaxDrift?: number;
  swipeMinDistance?: number;
  swipeMinVelocity?: number;
  flickMinVelocity?: number;
}
