import type { HandLandmark } from './types';

export const HAND_LANDMARK_COUNT = 21;
const COORDINATE_COUNT = HAND_LANDMARK_COUNT * 2;
const MIDDLE_BASE = 9;
const FINGERS = [[1, 2, 4], [5, 6, 8], [9, 10, 12], [13, 14, 16], [17, 18, 20]] as const;

export const GESTURE_FEATURE_COUNT = COORDINATE_COUNT + 2 + FINGERS.length;

/** V3 training order: rotated XY, original wrist direction, five finger straightness scores. */
export function writeGestureFeatures(landmarks: HandLandmark[], features: Float64Array): void {
  const wrist = landmarks[0];
  let scale = 0;
  for (let i = 0; i < HAND_LANDMARK_COUNT; i++) {
    const x = landmarks[i].x - wrist.x;
    const y = landmarks[i].y - wrist.y;
    features[i * 2] = x;
    features[i * 2 + 1] = y;
    scale = Math.max(scale, Math.abs(x), Math.abs(y));
  }
  scale ||= 1;
  for (let i = 0; i < COORDINATE_COUNT; i++) features[i] /= scale;

  const angle = Math.atan2(features[MIDDLE_BASE * 2 + 1], features[MIDDLE_BASE * 2]);
  features[COORDINATE_COUNT] = Math.cos(angle);
  features[COORDINATE_COUNT + 1] = Math.sin(angle);

  // Straightness is measured before rotation and its second normalization.
  for (let i = 0; i < FINGERS.length; i++) {
    const [base, joint, tip] = FINGERS[i];
    const ax = features[joint * 2] - features[base * 2];
    const ay = features[joint * 2 + 1] - features[base * 2 + 1];
    const bx = features[tip * 2] - features[joint * 2];
    const by = features[tip * 2 + 1] - features[joint * 2 + 1];
    const lengths = Math.sqrt(ax * ax + ay * ay) * Math.sqrt(bx * bx + by * by);
    features[COORDINATE_COUNT + 2 + i] = (ax * bx + ay * by) / Math.max(lengths, 1e-6);
  }

  const turn = -Math.PI / 2 - angle;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  let rotatedScale = 0;
  for (let i = 0; i < COORDINATE_COUNT; i += 2) {
    const x = features[i] * cos - features[i + 1] * sin;
    const y = features[i] * sin + features[i + 1] * cos;
    features[i] = x;
    features[i + 1] = y;
    rotatedScale = Math.max(rotatedScale, Math.abs(x), Math.abs(y));
  }
  rotatedScale ||= 1;
  for (let i = 0; i < COORDINATE_COUNT; i++) features[i] /= rotatedScale;
}
