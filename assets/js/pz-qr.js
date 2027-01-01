/**
 * Self-contained pure-JS ISO/IEC 18004 QR Code SVG Generator (Versions 1..20, ECC Level L, Byte mode).
 * Zero external dependencies or network calls.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

// [ecPerBlock, g1Count, g1Data, g2Count, g2Data] for ECC Level L, Versions 1..20
const ECC_L_TABLE = [
  null,
  [7, 1, 19, 0, 0],    // V1:  19 data bytes
  [10, 1, 34, 0, 0],   // V2:  34
  [15, 1, 55, 0, 0],   // V3:  55
  [20, 1, 80, 0, 0],   // V4:  80
  [26, 1, 108, 0, 0],  // V5:  108
  [18, 2, 68, 0, 0],   // V6:  136
  [20, 2, 78, 0, 0],   // V7:  156
  [24, 2, 97, 0, 0],   // V8:  194
  [30, 2, 116, 0, 0],  // V9:  232
  [18, 2, 68, 2, 69],  // V10: 274
  [20, 4, 81, 0, 0],   // V11: 324
  [24, 2, 92, 2, 93],  // V12: 370
  [26, 4, 107, 0, 0],  // V13: 428
  [30, 3, 115, 1, 116],// V14: 461
  [22, 5, 87, 1, 88],  // V15: 523
  [24, 5, 98, 1, 99],  // V16: 589
  [28, 1, 107, 5, 108],// V17: 647
  [30, 5, 120, 1, 121],// V18: 721
  [28, 3, 113, 4, 114],// V19: 795
  [28, 3, 107, 5, 108] // V20: 861
];

const ALIGNMENT_CENTERS = [
  null,
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
  [6, 34, 62],
  [6, 26, 46, 66],
  [6, 26, 48, 70],
  [6, 26, 50, 74],
  [6, 30, 54, 78],
  [6, 30, 56, 82],
  [6, 30, 58, 86],
  [6, 34, 62, 90]
];

// GF(256) with primitive polynomial 0x11D
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(function initGaloisField() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEc(dataBytes, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const res = new Uint8Array(ecLen);
  for (let i = 0; i < dataBytes.length; i++) {
    const factor = dataBytes[i] ^ res[0];
    res.copyWithin(0, 1);
    res[ecLen - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecLen; j++) {
        res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return res;
}

function chooseVersion(byteLen) {
  for (let v = 1; v <= 20; v++) {
    const [, g1c, g1d, g2c, g2d] = ECC_L_TABLE[v];
    const dataCap = g1c * g1d + g2c * g2d;
    const headerBits = 4 + (v <= 9 ? 8 : 16);
    const totalNeededBytes = Math.ceil((headerBits + byteLen * 8) / 8);
    if (totalNeededBytes <= dataCap) {
      return v;
    }
  }
  throw new Error('QR payload exceeds Version 20 capacity (' + byteLen + ' bytes)');
}

function encodeDataCodewords(bytes, version) {
  const [, g1c, g1d, g2c, g2d] = ECC_L_TABLE[version];
  const dataCap = g1c * g1d + g2c * g2d;
  const bits = [];
  const pushBits = (val, count) => {
    for (let i = count - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) {
    pushBits(bytes[i], 8);
  }

  const maxBits = dataCap * 8;
  const terminatorLen = Math.min(4, maxBits - bits.length);
  pushBits(0, terminatorLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = new Uint8Array(dataCap);
  let idx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    codewords[idx++] = b;
  }

  let padToggle = true;
  while (idx < dataCap) {
    codewords[idx++] = padToggle ? 0xec : 0x11;
    padToggle = !padToggle;
  }
  return codewords;
}

function buildFinalStream(dataCodewords, version) {
  const [ecLen, g1c, g1d, g2c, g2d] = ECC_L_TABLE[version];
  const blocks = [];
  const ecs = [];
  let offset = 0;

  for (let i = 0; i < g1c; i++) {
    const blk = dataCodewords.subarray(offset, offset + g1d);
    blocks.push(blk);
    ecs.push(rsComputeEc(blk, ecLen));
    offset += g1d;
  }
  for (let i = 0; i < g2c; i++) {
    const blk = dataCodewords.subarray(offset, offset + g2d);
    blocks.push(blk);
    ecs.push(rsComputeEc(blk, ecLen));
    offset += g2d;
  }

  const maxDataLen = Math.max(g1d, g2d);
  const out = [];
  for (let i = 0; i < maxDataLen; i++) {
    for (let b = 0; b < blocks.length; b++) {
      if (i < blocks[b].length) out.push(blocks[b][i]);
    }
  }
  for (let i = 0; i < ecLen; i++) {
    for (let b = 0; b < ecs.length; b++) {
      out.push(ecs[b][i]);
    }
  }
  return out;
}

function calcBchFormat(maskId) {
  // ECC L = 01
  const data = (0b01 << 3) | maskId;
  let rem = data << 10;
  const poly = 0b10100110111;
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) rem ^= poly << (i - 10);
  }
  return ((data << 10) | rem) ^ 0b101010000010010;
}

function calcBchVersion(version) {
  let rem = version << 12;
  const poly = 0b1111100100101;
  for (let i = 17; i >= 12; i--) {
    if ((rem >>> i) & 1) rem ^= poly << (i - 12);
  }
  return (version << 12) | rem;
}

function createMatrix(version) {
  const size = version * 4 + 17;
  const modules = Array.from({ length: size }, () => new Uint8Array(size));
  const isFunction = Array.from({ length: size }, () => new Uint8Array(size));

  const setFn = (r, c, val) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      modules[r][c] = val ? 1 : 0;
      isFunction[r][c] = 1;
    }
  };

  const drawFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const isCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFn(r, c, inOuter && (isBorder || isCore));
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const bit = i % 2 === 0 ? 1 : 0;
    setFn(6, i, bit);
    setFn(i, 6, bit);
  }

  // Alignment patterns
  const centers = ALIGNMENT_CENTERS[version];
  for (let i = 0; i < centers.length; i++) {
    for (let j = 0; j < centers.length; j++) {
      const cr = centers[i];
      const cc = centers[j];
      const overlapsFinder =
        (cr <= 8 && cc <= 8) ||
        (cr <= 8 && cc >= size - 9) ||
        (cr >= size - 9 && cc <= 8);
      if (overlapsFinder) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFn(cr + dr, cc + dc, dist === 2 || dist === 0);
        }
      }
    }
  }

  // Dark module
  setFn(size - 8, 8, 1);

  // Reserve format info modules
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      setFn(8, i, 0);
      setFn(i, 8, 0);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFn(8, size - 1 - i, 0);
    if (i < 7) setFn(size - 1 - i, 8, 0);
  }

  // Version info for V7+
  if (version >= 7) {
    const vBits = calcBchVersion(version);
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >>> i) & 1;
      const a = Math.floor(i / 3);
      const b = i % 3;
      setFn(a, size - 11 + b, bit);
      setFn(size - 11 + b, a, bit);
    }
  }

  return { size, modules, isFunction, setFn };
}

function drawFormatInfo(matrix, maskId) {
  const { size, setFn } = matrix;
  const fmt = calcBchFormat(maskId);
  for (let i = 0; i < 15; i++) {
    const bit = (fmt >>> i) & 1;
    // Copy 1 (around top-left finder: MSB=14 at (8,0) .. LSB=0 at (0,8))
    if (i < 6) setFn(i, 8, bit);
    else if (i === 6) setFn(7, 8, bit);
    else if (i === 7) setFn(8, 8, bit);
    else if (i === 8) setFn(8, 7, bit);
    else setFn(8, 14 - i, bit);

    // Copy 2 (top-right horizontal LSB=0..7 & bottom-left vertical MSB=14..8)
    if (i < 8) setFn(8, size - 1 - i, bit);
    else setFn(size - 15 + i, 8, bit);
  }
}

function placeDataBits(matrix, stream) {
  const { size, modules, isFunction } = matrix;
  let bitIdx = 0;
  const totalBits = stream.length * 8;
  let upward = true;

  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (!isFunction[r][c]) {
          let bit = 0;
          if (bitIdx < totalBits) {
            const byteVal = stream[bitIdx >>> 3];
            bit = (byteVal >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          modules[r][c] = bit;
        }
      }
    }
    upward = !upward;
  }
}

function applyMask(modules, isFunction, size, maskId) {
  const out = modules.map((row) => row.slice());
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isFunction[r][c]) continue;
      let inv = false;
      switch (maskId) {
        case 0: inv = (r + c) % 2 === 0; break;
        case 1: inv = r % 2 === 0; break;
        case 2: inv = c % 3 === 0; break;
        case 3: inv = (r + c) % 3 === 0; break;
        case 4: inv = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; break;
        case 5: inv = ((r * c) % 2) + ((r * c) % 3) === 0; break;
        case 6: inv = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0; break;
        case 7: inv = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0; break;
      }
      if (inv) out[r][c] ^= 1;
    }
  }
  return out;
}

function evaluatePenalty(grid, size) {
  let penalty = 0;
  // Rule 1: Runs of >= 5 same-color modules
  for (let r = 0; r < size; r++) {
    let runColor = grid[r][0];
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c++) {
    let runColor = grid[0][c];
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
        penalty += 3;
      }
    }
  }
  // Rule 3: Finder-like 1:1:3:1:1 patterns
  const matchPattern = (arr) => {
    for (let i = 0; i <= arr.length - 11; i++) {
      const a = arr[i], b = arr[i + 1], c = arr[i + 2], d = arr[i + 3], e = arr[i + 4], f = arr[i + 5], g = arr[i + 6], h = arr[i + 7], k = arr[i + 8], l = arr[i + 9], m = arr[i + 10];
      if (a === 0 && b === 0 && c === 0 && d === 0 && e === 1 && f === 0 && g === 1 && h === 1 && k === 1 && l === 0 && m === 1) penalty += 40;
      if (a === 1 && b === 0 && c === 1 && d === 1 && e === 1 && f === 0 && g === 1 && h === 0 && k === 0 && l === 0 && m === 0) penalty += 40;
    }
  };
  for (let r = 0; r < size; r++) matchPattern(grid[r]);
  const colArr = new Uint8Array(size);
  for (let c = 0; c < size; c++) {
    for (let r = 0; r < size; r++) colArr[r] = grid[r][c];
    matchPattern(colArr);
  }
  // Rule 4: Dark ratio balance
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) dark += grid[r][c];
  }
  const pct = (dark * 100) / (size * size);
  const prev5 = Math.floor(pct / 5) * 5;
  const next5 = prev5 + 5;
  penalty += Math.min(Math.abs(prev5 - 50) / 5, Math.abs(next5 - 50) / 5) * 10;
  return penalty;
}

export function encodeQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text));
  const version = chooseVersion(bytes.length);
  const dataCodewords = encodeDataCodewords(bytes, version);
  const stream = buildFinalStream(dataCodewords, version);
  const matrix = createMatrix(version);
  placeDataBits(matrix, stream);

  let bestGrid = null;
  let bestPenalty = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    drawFormatInfo(matrix, mask);
    const candidate = applyMask(matrix.modules, matrix.isFunction, matrix.size, mask);
    const score = evaluatePenalty(candidate, matrix.size);
    if (score < bestPenalty) {
      bestPenalty = score;
      bestGrid = candidate;
    }
  }
  return { version, size: matrix.size, grid: bestGrid };
}

export function renderQrSvg(text, options = {}) {
  const quiet = Number.isFinite(options.quietZone) ? options.quietZone : 4;
  const fg = options.fg || '#0f172a';
  const bg = options.bg || '#ffffff';
  const { size, grid } = encodeQrMatrix(text);
  const total = size + quiet * 2;

  let pathD = '';
  for (let r = 0; r < size; r++) {
    let runStart = -1;
    for (let c = 0; c <= size; c++) {
      const dark = c < size && grid[r][c] === 1;
      if (dark && runStart === -1) {
        runStart = c;
      } else if (!dark && runStart !== -1) {
        const w = c - runStart;
        pathD += `M${runStart + quiet},${r + quiet}h${w}v1h-${w}z`;
        runStart = -1;
      }
    }
  }

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('xmlns', SVG_NS);
  svg.setAttribute('viewBox', `0 0 ${total} ${total}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', options.label || 'QR Code');

  const rect = document.createElementNS(SVG_NS, 'rect');
  rect.setAttribute('width', String(total));
  rect.setAttribute('height', String(total));
  rect.setAttribute('fill', bg);
  svg.appendChild(rect);

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', pathD);
  path.setAttribute('fill', fg);
  svg.appendChild(path);

  return svg;
}
