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
    landmarks?: Array<Array<{ x: number; y: number; z: number }>>;
    handedness?: Array<Array<{ categoryName: string; score?: number }>>;
    handednesses?: Array<Array<{ categoryName: string; score?: number }>>;
  };
} | null = null;

async function init(): Promise<void> {
  if (landmarker) return;
  const mediapipe = await import(/* @vite-ignore */ MEDIAPIPE_URL);
  const vision = await mediapipe.FilesetResolver.forVisionTasks(WASM_URL);

  // numHands: 2 lets MediaPipe detect both hands so Right/Left hand filtering works even when the other hand is in view
  const commonOpts = {
    runningMode: 'VIDEO' as const,
    numHands: 2,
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
    let landmarks: Array<Array<{ x: number; y: number; z: number }>> = [];
    let handedness: Array<Array<{ categoryName: string; score?: number }>> = [];
    try {
      if (landmarker) {
        const result = landmarker.detectForVideo(bitmap, ts);
        const rawLandmarks = result.landmarks ?? [];
        const rawHandedness =
          result.handedness && result.handedness.length > 0
            ? result.handedness
            : (result.handednesses ?? []);
        landmarks = rawLandmarks.map((hand) =>
          hand.map((pt) => ({ x: pt.x, y: pt.y, z: pt.z }))
        );
        handedness = rawHandedness.map((cats) =>
          cats.map((c) => ({ categoryName: c.categoryName, score: c.score }))
        );
      }
    } catch {
      // Malformed/transient frame -> report no hand cleanly
    } finally {
      bitmap.close();
    }
    scope.postMessage({ type: 'result', landmarks, handedness, startedAt, session });
  }
};
