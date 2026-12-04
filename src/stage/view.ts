/* One camera, for the whole site. The landing deck is a ray-traced picture taken from here, and the live machine is drawn
   through exactly the same lens, so the two always agree. The same numbers are in art/deck.py. */
export interface Frame { file: 'wide' | 'tall'; /** Edges of the picture, one unit in front of the lens. */ x0: number; x1: number; y0: number; y1: number; /** Point that keeps its place when the picture is cropped. */ fx: number; fy: number }
export const CAM = [0, 2.6, 27] as const;
export const WIDE: Frame = { file: 'wide', x0: -1.043, x1: 0.469, y0: -0.1776, y1: 0.4704, fx: 0.69, fy: 0.62 };
export const TALL: Frame = { file: 'tall', x0: -0.361, x1: 0.361, y0: -0.463, y1: 0.5, fx: 0.5, fy: 0.3 };
export const TALL_BELOW = 0.86;
export const frameFor = (w: number, h: number) => (w / h < TALL_BELOW ? TALL : WIDE);
/** The part of the picture a window of this shape shows, as background-size: cover would crop it. */
export function crop(f: Frame, w: number, h: number) {
  const fw = f.x1 - f.x0, fh = f.y1 - f.y0, k = Math.min(fw / w, fh / h), vw = w * k, vh = h * k, x0 = f.x0 + (fw - vw) * f.fx, y1 = f.y1 - (fh - vh) * f.fy;
  return { x0, x1: x0 + vw, y0: y1 - vh, y1 };
}
