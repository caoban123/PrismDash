/**
 * Dedicated Web Worker running MediaPipe HandLandmarker off the main thread
 * using OffscreenCanvas + GPU delegate (with automatic CPU fallback),
 * keeping the 60fps Canvas 2D game loop completely free of AI stalls.
 *
 * Main -> Worker:
 *   { type: 'init' }
 *   { type: 'detect', bitmap: ImageBitmap, ts: number, startedAt: number, session: number }
 *
 * Worker -> Main:
 *   { type: 'ready', delegate: 'GPU' | 'CPU' }
 *   { type: 'error', message: string }
 *   { type: 'result', landmarks, handedness, startedAt, session }
 */

export {};

const MEDIAPIPE_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';
const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task';

interface WorkerScope {
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
  onmessage: ((event: MessageEvent) => void) | null;
}

const scope = self as unknown as WorkerScope;

let delegateUsed: 'GPU' | 'CPU' = 'CPU';

let landmarker: {
  detectForVideo: (image: ImageBitmap, timestampMs: number) => {
    landmarks?: unknown[];
    handedness?: unknown[];
    handednesses?: unknown[];
  };
} | null = null;

async function init(): Promise<void> {
  if (landmarker) return;
  const mediapipe = await import(/* @vite-ignore */ MEDIAPIPE_URL);
  const vision = await mediapipe.FilesetResolver.forVisionTasks(WASM_URL);

  // numHands: 1 lets MediaPipe skip the full-frame palm detector once tracking locks (~2-5ms GPU)
  const commonOpts = {
    runningMode: 'VIDEO' as const,
    numHands: 1,
    minHandDetectionConfidence: 0.4,
    minHandPresenceConfidence: 0.38,
    minTrackingConfidence: 0.35,
  };

  try {
    // Provide an OffscreenCanvas explicitly so MediaPipe GPU delegate initializes cleanly inside a Worker
    landmarker = await mediapipe.HandLandmarker.createFromOptions(vision, {
      ...commonOpts,
      canvas: new OffscreenCanvas(1, 1),
      baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'GPU' },
    });
    delegateUsed = 'GPU';
  } catch {
    landmarker = await mediapipe.HandLandmarker.createFromOptions(vision, {
      ...commonOpts,
      baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'CPU' },
    });
    delegateUsed = 'CPU';
  }
}

scope.onmessage = async (event: MessageEvent) => {
  const message = event.data as
    | { type: 'init' }
    | { type: 'detect'; bitmap: ImageBitmap; ts: number; startedAt: number; session: number };

  if (message.type === 'init') {
    try {
      await init();
      scope.postMessage({ type: 'ready', delegate: delegateUsed });
    } catch (err) {
      scope.postMessage({ type: 'error', message: String(err) });
    }
    return;
  }

  if (message.type === 'detect') {
    const { bitmap, ts, startedAt, session } = message;
    let landmarks: unknown[] = [];
    let handedness: unknown[] = [];
    try {
      if (landmarker) {
        const result = landmarker.detectForVideo(bitmap, ts);
        landmarks = result.landmarks ?? [];
        handedness = result.handedness ?? result.handednesses ?? [];
      }
    } catch {
      // Malformed/transient frame -> report no hand cleanly
    } finally {
      bitmap.close();
    }
    scope.postMessage({ type: 'result', landmarks, handedness, startedAt, session });
  }
};
