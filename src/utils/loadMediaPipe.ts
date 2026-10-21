type MediaPipePackage = 'camera_utils' | 'drawing_utils' | 'hands' | 'face_mesh';

const SCRIPT_URLS: Record<MediaPipePackage, string> = {
  camera_utils: 'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js',
  drawing_utils: 'https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js',
  hands: 'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js',
  face_mesh: 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/face_mesh.js'
};

const pending = new Map<MediaPipePackage, Promise<void>>();

function loadScript(pkg: MediaPipePackage): Promise<void> {
  const existing = pending.get(pkg);
  if (existing) return existing;

  const promise = new Promise<void>((resolve, reject) => {
    const src = SCRIPT_URLS[pkg];
    const already = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (already) {
      if (already.dataset.loaded === 'true') {
        resolve();
        return;
      }
      already.addEventListener('load', () => resolve(), { once: true });
      already.addEventListener('error', () => reject(new Error(`Failed to load ${pkg}`)), {
        once: true
      });
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.addEventListener(
      'load',
      () => {
        script.dataset.loaded = 'true';
        resolve();
      },
      { once: true }
    );
    script.addEventListener(
      'error',
      () => reject(new Error(`Failed to load MediaPipe package: ${pkg}`)),
      { once: true }
    );
    document.head.appendChild(script);
  });

  pending.set(pkg, promise);
  return promise;
}

/** Load MediaPipe Face Mesh (used by blink pause / gesture face tracking). */
export async function loadMediaPipeFaceMesh(): Promise<void> {
  await loadScript('face_mesh');
}

/** Load MediaPipe Hands + drawing helpers (Gesture Session). */
export async function loadMediaPipeHands(): Promise<void> {
  await Promise.all([loadScript('drawing_utils'), loadScript('hands')]);
}
