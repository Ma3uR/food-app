// Lucide-style outline icon paths, ported from design components/tokens.jsx.
// Each entry is one SVGElementSpec describing the inner contents of a
// 24x24 viewBox SVG. Stroke and color are applied at render time by
// IconComponent — paths default to inheriting from currentColor with
// fill="none". Filled overrides (e.g. the Google logo) are explicit.

export interface SVGElementSpec {
  tag: 'path' | 'circle' | 'rect';
  attrs: Record<string, string | number>;
  /** When true, this element ignores stroke and uses its own `fill`/`stroke` attrs verbatim. */
  raw?: boolean;
}

export type IconName =
  | 'plus'
  | 'x'
  | 'scan'
  | 'chevR'
  | 'chevL'
  | 'chevD'
  | 'refresh'
  | 'trash'
  | 'edit'
  | 'check'
  | 'search'
  | 'alert'
  | 'clock'
  | 'settings'
  | 'logout'
  | 'fridge'
  | 'sparkle'
  | 'user'
  | 'eye'
  | 'google'
  | 'lock'
  | 'arrowR'
  | 'camera'
  | 'book'
  | 'flame'
  | 'info'
  | 'check2'
  | 'wifi'
  | 'cart'
  | 'gallery'
  | 'barcode';

const p = (d: string): SVGElementSpec => ({ tag: 'path', attrs: { d } });
const c = (cx: number, cy: number, r: number): SVGElementSpec => ({
  tag: 'circle',
  attrs: { cx, cy, r },
});
const r = (
  x: number,
  y: number,
  width: number,
  height: number,
  rx?: number,
): SVGElementSpec => ({
  tag: 'rect',
  attrs: rx ? { x, y, width, height, rx } : { x, y, width, height },
});

export const ICON_PATHS: Record<IconName, SVGElementSpec[]> = {
  plus: [p('M12 5v14'), p('M5 12h14')],
  x: [p('M18 6L6 18'), p('M6 6l12 12')],
  scan: [
    p('M3 7V5a2 2 0 0 1 2-2h2'),
    p('M17 3h2a2 2 0 0 1 2 2v2'),
    p('M21 17v2a2 2 0 0 1-2 2h-2'),
    p('M7 21H5a2 2 0 0 1-2-2v-2'),
    p('M7 12h10'),
  ],
  chevR: [p('M9 6l6 6-6 6')],
  chevL: [p('M15 6l-6 6 6 6')],
  chevD: [p('M6 9l6 6 6-6')],
  refresh: [
    p('M3 12a9 9 0 0 1 15-6.7L21 8'),
    p('M21 3v5h-5'),
    p('M21 12a9 9 0 0 1-15 6.7L3 16'),
    p('M3 21v-5h5'),
  ],
  trash: [
    p('M3 6h18'),
    p('M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6'),
    p('M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'),
    p('M10 11v6M14 11v6'),
  ],
  edit: [
    p('M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7'),
    p('M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z'),
  ],
  check: [p('M5 12l5 5L20 7')],
  search: [c(11, 11, 7), p('m20 20-4-4')],
  alert: [
    p('M12 9v4M12 17h.01'),
    p('M10.3 3.86a2 2 0 0 1 3.4 0l8.4 14.14a2 2 0 0 1-1.7 3H3.6a2 2 0 0 1-1.7-3L10.3 3.86z'),
  ],
  clock: [c(12, 12, 9), p('M12 7v5l3 2')],
  settings: [
    c(12, 12, 3),
    p(
      'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
    ),
  ],
  logout: [
    p('M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4'),
    p('M16 17l5-5-5-5'),
    p('M21 12H9'),
  ],
  fridge: [r(5, 3, 14, 18, 2), p('M5 11h14'), p('M9 7v1M9 15v2')],
  sparkle: [
    p(
      'M12 3v3M12 18v3M5 12H2M22 12h-3M6.34 6.34l-2.12-2.12M19.78 19.78l-2.12-2.12M6.34 17.66l-2.12 2.12M19.78 4.22l-2.12 2.12',
    ),
    c(12, 12, 3),
  ],
  user: [c(12, 8, 4), p('M4 21a8 8 0 0 1 16 0')],
  eye: [p('M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z'), c(12, 12, 3)],
  google: [
    {
      tag: 'path',
      raw: true,
      attrs: {
        d: 'M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2a9.6 9.6 0 0 0 3-7.3z',
        fill: '#4285F4',
        stroke: 'none',
      },
    },
    {
      tag: 'path',
      raw: true,
      attrs: {
        d: 'M12 22a9.4 9.4 0 0 0 6.6-2.4l-3.2-2.5a5.9 5.9 0 0 1-8.8-3.1H3.3v2.6A10 10 0 0 0 12 22z',
        fill: '#34A853',
        stroke: 'none',
      },
    },
    {
      tag: 'path',
      raw: true,
      attrs: {
        d: 'M6.6 14a6 6 0 0 1 0-3.8V7.6H3.3a10 10 0 0 0 0 8.8L6.6 14z',
        fill: '#FBBC04',
        stroke: 'none',
      },
    },
    {
      tag: 'path',
      raw: true,
      attrs: {
        d: 'M12 6.4a5.4 5.4 0 0 1 3.8 1.5l2.9-2.9A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.7 5.6L6.6 10.2A6 6 0 0 1 12 6.4z',
        fill: '#EA4335',
        stroke: 'none',
      },
    },
  ],
  lock: [r(4, 11, 16, 10, 2), p('M8 11V7a4 4 0 0 1 8 0v4')],
  arrowR: [p('M5 12h14'), p('M13 5l7 7-7 7')],
  camera: [
    p('M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z'),
    c(12, 13, 4),
  ],
  book: [
    p('M4 19.5A2.5 2.5 0 0 1 6.5 17H20'),
    p('M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z'),
  ],
  flame: [
    p(
      'M8.5 14.5A2.5 2.5 0 0 0 11 17h2a4 4 0 0 0 4-4 6.5 6.5 0 0 0-2-4.5C13.5 7 13 5 13 3c0 0-3 2-3 6 0 0-1.5-1-1.5-2.5C7 8 6 10 6 12a5 5 0 0 0 2.5 2.5z',
    ),
  ],
  info: [c(12, 12, 9), p('M12 16v-4M12 8h.01')],
  check2: [c(12, 12, 9), p('M8 12l3 3 5-6')],
  wifi: [
    p('M5 12.5a10 10 0 0 1 14 0'),
    p('M8.5 16a5 5 0 0 1 7 0'),
    {
      tag: 'circle',
      raw: true,
      attrs: {
        cx: 12,
        cy: 19,
        r: 1,
        fill: 'currentColor',
        stroke: 'none',
      },
    },
    p('M2 8.8a16 16 0 0 1 20 0'),
  ],
  cart: [
    c(9, 20, 1.5),
    c(18, 20, 1.5),
    p('M3 3h2l2.7 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6'),
  ],
  gallery: [r(3, 3, 18, 18, 2), c(9, 9, 2), p('M21 15l-5-5L5 21')],
  barcode: [p('M3 5v14M6 5v14M9 5v14M12 5v14M16 5v14M19 5v14')],
};
