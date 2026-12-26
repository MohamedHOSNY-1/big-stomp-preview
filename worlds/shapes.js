// The characters: plain shapes with a face, short arms and legs. Every color has its own shape.

export const COLORS = { r: '#F0524A', b: '#3D8BF2', y: '#FFC83D', g: '#43B85C' };
const DARK = { r: '#C4332E', b: '#1F66C9', y: '#E79A12', g: '#25873F' };
const PALE = { r: '#F6C3C3', b: '#B9D3F8', y: '#F8E5B4', g: '#BBE0C8' };
const PALE_DARK = { r: '#E3A5A5', b: '#94B6E6', y: '#E3CB8D', g: '#97C7A8' };
const INK = '#2B2B3A', PALE_INK = '#8C90A6', SIZE = 0.86;
/** Where arms and legs begin: half the width, and the lower edge. */
const EDGE = { r: [0.38, 0.36], b: [0.33, 0.32], y: [0.25, 0.32], g: [0.33, 0.26] };

/** Adds the plain shape to the path, its middle at 0, 0 and about 0.7 wide. */
export function outline(c, color) {
  if (color === 'r') c.arc(0, 0, 0.32, 0, Math.PI * 2);
  if (color === 'b') c.rect(-0.27, -0.27, 0.54, 0.54);
  if (color === 'y') {
    c.moveTo(0, -0.34);
    c.lineTo(0.34, 0.26);
    c.lineTo(-0.34, 0.26);
  }
  if (color === 'g') {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.21 : 0.37;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
  }
  c.closePath();
}

function limbs(c, color, arms, step) {
  const [side, low] = EDGE[color];
  c.lineWidth = 0.085;
  c.beginPath();
  for (const s of [-1, 1]) {
    c.moveTo(s * side * 0.85, 0.08);
    c.lineTo(s * (side + 0.13), 0.23 - arms * 0.36);
    c.moveTo(s * 0.13, low);
    c.lineTo(s * (0.13 + step * 0.05), 0.5);
    c.lineTo(s * (0.21 + step * 0.05), 0.5);
  }
  c.stroke();
}

function dot(c, x, y, rx, ry, fill) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}

function look(c, color, face, pale, blink) {
  const y = color === 'y' ? 0.07 : -0.03, ink = pale ? PALE_INK : INK;
  c.strokeStyle = ink;
  c.lineWidth = 0.042;
  for (const s of [-1, 1]) {
    if (!pale) dot(c, s * 0.22, y + 0.1, 0.052, 0.035, color === 'r' ? '#FF8A80' : 'rgba(255, 110, 130, 0.7)');
    if (face === 'laugh' || (blink && face === 'calm')) {
      c.beginPath();
      if (face === 'laugh') c.arc(s * 0.14, y + 0.02, 0.055, Math.PI * 1.1, Math.PI * 1.9);
      else {
        c.moveTo(s * 0.14 - 0.05, y);
        c.lineTo(s * 0.14 + 0.05, y);
      }
      c.stroke();
    } else {
      const r = face === 'wide' ? 0.085 : 0.066, up = y - (face === 'wide' ? 0.03 : 0);
      dot(c, s * 0.14, up, r, r, ink);
      dot(c, s * 0.14 + r * 0.3, up - r * 0.35, r * 0.34, r * 0.34, '#FFFFFF');
    }
  }
  if (face === 'wide') return dot(c, 0, y + 0.13, 0.04, 0.045, ink);
  c.beginPath();
  if (face === 'laugh') {
    c.arc(0, y + 0.07, 0.1, 0, Math.PI);
    c.closePath();
    c.fillStyle = ink;
    c.fill();
  } else {
    c.arc(0, y + 0.07, 0.09, 0.3, Math.PI - 0.3);
    c.stroke();
  }
}

/**
 * Draws one character: 1 unit is 1 cell, the feet are at 0, 0 and up is negative.
 * face: calm, wide or laugh. arms: 0 hang, 1 up. step: how the legs swing, -1 to 1.
 */
export function draw(c, color, { face = 'calm', pale = false, arms = 0, step = 0, blink = false } = {}) {
  c.save();
  c.scale(SIZE, SIZE);
  c.translate(0, -0.54);
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = (pale ? PALE_DARK : DARK)[color];
  limbs(c, color, arms, step);
  c.fillStyle = c.strokeStyle = (pale ? PALE : COLORS)[color];
  c.lineWidth = 0.16;
  c.beginPath();
  outline(c, color);
  c.fill();
  c.stroke();
  look(c, color, face, pale, blink);
  c.restore();
}
