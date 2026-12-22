// SVG units in the map's viewBox. Keep a little margin around edge regions.
export const center = { x: 495, y: 248 };
export const levels = [1, 1.35, 1.8, 2.5, 3.5, 5, 7, 10];
export const initialView = { level: 0, x: 0, y: 0 };

function clamp(value, max) {
  return Math.min(max, Math.max(-max, value));
}

export function pan(level, x, y) {
  if (level === 0) return initialView;
  const extra = levels[level] - 1;
  return { level, x: clamp(x, 465 * extra), y: clamp(y, 255 * extra) };
}

export function step(view, delta) {
  const level = Math.max(0, Math.min(levels.length - 1, view.level + delta));
  if (level === view.level) return view;
  const ratio = levels[level] / levels[view.level];
  return pan(level, view.x * ratio, view.y * ratio);
}
