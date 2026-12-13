export function getPlayfieldFrame(width: number, height: number, playerX: number, title = false) {
  const compact = width < 768;
  const scale = compact ? Math.max(0.68, Math.min(0.92, width / 560)) : Math.max(0.85, Math.min(1.12, height / 760));
  const groundScreenY = Math.round(height * (title ? 0.8 : 0.76));
  const cameraX = playerX - Math.round(width * (compact ? 0.24 : 0.26)) / scale;
  return { compact, scale, cameraX, groundScreenY };
}
