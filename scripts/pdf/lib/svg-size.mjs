// How an SVG image is sized, from its root element: the one rule the PDFs
// and the site follow. The site's copy is docs-build-docusaurus's
// lib/svg-size.mjs (a Markdown image there gets the same treatment through
// lib/remark-svg-fill.mjs); keep the two in step.
//
//   intrinsic      the root has an absolute width and height, or one of them
//                  and a viewBox (the other follows from its ratio): shown at
//                  that size, scaled down only to fit the page. Writers size
//                  figures this way to keep them small or put two side by side,
//                  and stretching them to the page was a past complaint.
//   dimensionless  a viewBox and no absolute size (a percentage isn't one):
//                  the figure has a shape but no size, and fills the width.
//   unknown        neither: nothing to go on, left alone.
//
// Lint's svg-size rule (docs-build-docusaurus) warns about an image of either
// of the last two on the page that shows it, since nobody reads this build's
// log until something breaks.
//
// `missingViewBox` marks an intrinsic image with no viewBox, which can't
// scale without one (cleanup_combined_markdown.mjs adds it).

const ROOT_RE = /<svg\b(?:[^>"']|"[^"]*"|'[^']*')*>/i;
const attr = (root, name) => new RegExp(`\\s${name}\\s*=\\s*(["'])(.*?)\\1`, 'is').exec(root)?.[2].trim();

// CSS absolute lengths in px, as image-size (which Docusaurus uses) reads them.
const UNITS = {px: 1, pt: 96 / 72, pc: 16, in: 96, cm: 96 / 2.54, mm: 96 / 25.4, em: 16, ex: 8};
export function absoluteLength(value) {
  const m = /^(\d+(?:\.\d+)?|\.\d+)(px|pt|pc|in|cm|mm|em|ex)?$/.exec(value ?? '');
  return m ? Number(m[1]) * UNITS[m[2] ?? 'px'] : null;
}

function viewBoxSize(value) {
  const parts = (value ?? '').split(/[\s,]+/).filter(Boolean).map(Number);
  return parts.length === 4 && parts[2] > 0 && parts[3] > 0 ? {width: parts[2], height: parts[3]} : null;
}

/**
 * @param {string} svgText the SVG file's contents
 * @returns {{kind: 'intrinsic'|'dimensionless'|'unknown', width?: number, height?: number, viewBox?: {width: number, height: number}|null, missingViewBox?: boolean}}
 */
export function svgSizing(svgText) {
  const root = ROOT_RE.exec(svgText)?.[0];
  if (!root) return {kind: 'unknown'};
  const width = absoluteLength(attr(root, 'width'));
  const height = absoluteLength(attr(root, 'height'));
  const viewBox = viewBoxSize(attr(root, 'viewBox'));
  if (width && height) return {kind: 'intrinsic', width, height, viewBox, missingViewBox: !viewBox};
  if (viewBox && width) return {kind: 'intrinsic', width, height: (width * viewBox.height) / viewBox.width, viewBox, missingViewBox: false};
  if (viewBox && height) return {kind: 'intrinsic', width: (height * viewBox.width) / viewBox.height, height, viewBox, missingViewBox: false};
  if (viewBox) return {kind: 'dimensionless', viewBox};
  return {kind: 'unknown'};
}
