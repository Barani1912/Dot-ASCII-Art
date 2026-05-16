/**
 * Convert RGB values to a grayscale brightness value (perceptual luminance).
 * @param {number} r - Red channel (0-255)
 * @param {number} g - Green channel (0-255)
 * @param {number} b - Blue channel (0-255)
 * @returns {number} Grayscale value (0-255)
 */
export function getGrayscaleValue(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// ─── EDGE DETECTION ──────────────────────────────────────────────

/**
 * Sobel edge detection on a grayscale buffer.
 * Returns a new buffer where pixel values represent edge magnitude (0-255).
 *
 * @param {Float32Array} gray - Input grayscale buffer (w * h)
 * @param {number} w - Width
 * @param {number} h - Height
 * @returns {Float32Array} Edge magnitude buffer (same size)
 */
function sobelEdgeDetect(gray, w, h) {
  const edges = new Float32Array(w * h);

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      // Sobel kernels (3×3)
      const tl = gray[(y - 1) * w + (x - 1)];
      const t  = gray[(y - 1) * w + x];
      const tr = gray[(y - 1) * w + (x + 1)];
      const l  = gray[y * w + (x - 1)];
      const r  = gray[y * w + (x + 1)];
      const bl = gray[(y + 1) * w + (x - 1)];
      const b  = gray[(y + 1) * w + x];
      const br = gray[(y + 1) * w + (x + 1)];

      // Gx = horizontal gradient
      const gx = (-tl + tr) + (-2 * l + 2 * r) + (-bl + br);
      // Gy = vertical gradient
      const gy = (-tl - 2 * t - tr) + (bl + 2 * b + br);

      edges[y * w + x] = Math.min(255, Math.sqrt(gx * gx + gy * gy));
    }
  }

  return edges;
}

/**
 * Blend grayscale image with its edge map for enhanced structural detail.
 * Higher edgeFactor = more edge emphasis = better facial contours at low res.
 *
 * @param {Float32Array} gray - Grayscale buffer (will be mutated)
 * @param {Float32Array} edges - Edge magnitude buffer
 * @param {number} len - Buffer length
 * @param {number} factor - Blend factor 0.0-1.0 (0 = pure luminance, 1 = pure edges)
 */
function blendEdges(gray, edges, len, factor) {
  for (let i = 0; i < len; i++) {
    // Subtract edges from gray to darken edge areas (makes them "pop")
    gray[i] = Math.max(0, Math.min(255, gray[i] - edges[i] * factor));
  }
}

// ─── SHARPENING ──────────────────────────────────────────────────

/**
 * Unsharp mask: boosts edges by subtracting a blurred version.
 * This preserves facial features (eyes, nose, jawline) that would
 * otherwise vanish during aggressive downscaling.
 *
 * @param {Float32Array} gray - Grayscale buffer (will be mutated)
 * @param {number} w - Width
 * @param {number} h - Height
 * @param {number} amount - Sharpening strength (0.0-2.0, default 1.0)
 */
function unsharpMask(gray, w, h, amount = 1.0) {
  if (amount <= 0) return;

  // Simple 3×3 box blur for the "unsharp" base
  const blurred = new Float32Array(w * h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ny = y + dy;
          const nx = x + dx;
          if (ny >= 0 && ny < h && nx >= 0 && nx < w) {
            sum += gray[ny * w + nx];
            count++;
          }
        }
      }
      blurred[y * w + x] = sum / count;
    }
  }

  // Unsharp mask: original + amount * (original - blurred)
  for (let i = 0; i < w * h; i++) {
    const detail = gray[i] - blurred[i];
    gray[i] = Math.max(0, Math.min(255, gray[i] + amount * detail));
  }
}

// ─── CONTRAST ────────────────────────────────────────────────────

/**
 * Apply contrast enhancement to a grayscale buffer.
 * Stretches the histogram so the darkest pixel maps to 0 and brightest to 255.
 * Then applies an S-curve for punchier midtones.
 *
 * @param {Float32Array} gray - Grayscale pixel buffer (w * h)
 * @param {number} w - Width
 * @param {number} h - Height
 * @param {number} strength - S-curve strength (1 = normal, 2 = aggressive)
 */
function autoContrast(gray, w, h, strength = 1) {
  // Use percentile-based clipping (2nd and 98th percentile) for robustness
  // against outlier pixels (e.g., specular highlights)
  const sorted = Float32Array.from(gray).sort();
  const len = w * h;
  const min = sorted[Math.floor(len * 0.02)];
  const max = sorted[Math.floor(len * 0.98)];

  const range = max - min || 1;
  for (let i = 0; i < len; i++) {
    // Normalize to 0-1 with clipping
    let v = Math.max(0, Math.min(1, (gray[i] - min) / range));

    // Apply S-curve: smoothstep for strength=1, double-smoothstep for strength=2
    v = v * v * (3 - 2 * v); // First smoothstep pass
    if (strength >= 2) {
      v = v * v * (3 - 2 * v); // Second pass for extreme separation
    }

    gray[i] = v * 255;
  }
}

// ─── DITHERING ───────────────────────────────────────────────────

/**
 * Floyd-Steinberg dithering on a grayscale buffer.
 * Distributes quantization error to neighboring pixels, producing far
 * richer detail than a simple binary threshold — especially critical for
 * faces, gradients, and textured areas.
 *
 * After dithering, every pixel in `gray` is either 0 (dark/dot) or 255 (light/blank).
 *
 * @param {Float32Array} gray - Grayscale pixel buffer (w * h), will be mutated
 * @param {number} w - Width
 * @param {number} h - Height
 * @param {number} threshold - Cutoff value (0-255)
 */
function floydSteinbergDither(gray, w, h, threshold) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const oldVal = gray[idx];
      const newVal = oldVal < threshold ? 0 : 255;
      gray[idx] = newVal;

      const err = oldVal - newVal;

      // Distribute error to neighbors (Floyd-Steinberg weights):
      //            current   +7/16
      //   +3/16     +5/16    +1/16
      if (x + 1 < w)               gray[idx + 1]     += err * 7 / 16;
      if (y + 1 < h && x - 1 >= 0) gray[(y+1)*w + x-1] += err * 3 / 16;
      if (y + 1 < h)               gray[(y+1)*w + x]    += err * 5 / 16;
      if (y + 1 < h && x + 1 < w)  gray[(y+1)*w + x+1]  += err * 1 / 16;
    }
  }
}

// ─── BRAILLE UNICODE ENGINE ─────────────────────────────────────

/**
 * Each Braille character covers a 2×4 grid of dots (2 columns, 4 rows).
 * Unicode Braille block (U+2800–U+28FF): 256 characters, one for every
 * combination of the 8 dots in the 2×4 grid.
 *
 * Dot layout → bit positions:
 *
 *   Col:  0    1
 *   Row 0: dot1(bit0)  dot4(bit3)
 *   Row 1: dot2(bit1)  dot5(bit4)
 *   Row 2: dot3(bit2)  dot6(bit5)
 *   Row 3: dot7(bit6)  dot8(bit7)
 *
 * Braille Blank ⠀ (U+2800) has the SAME fixed width as all other Braille
 * characters in every proportional font (iOS, Android, WhatsApp, Instagram).
 */

// Constant: Braille dot positions → [dx, dy, bitIndex]
const DOT_MAP = [
  [0, 0, 0], [0, 1, 1], [0, 2, 2],
  [1, 0, 3], [1, 1, 4], [1, 2, 5],
  [0, 3, 6], [1, 3, 7],
];

/**
 * Read a single 2×4 block from the dithered buffer and return a Braille char.
 * After dithering, pixels are either 0 (= dot ON) or 255 (= blank).
 *
 * @param {Float32Array} gray - Dithered grayscale buffer
 * @param {number} w - Buffer width
 * @param {number} h - Buffer height
 * @param {number} bx - Block top-left X
 * @param {number} by - Block top-left Y
 * @param {boolean} invert - Swap on/off
 * @returns {string} One Braille Unicode character
 */
function getBrailleChar(gray, w, h, bx, by, invert) {
  let cp = 0x2800;

  for (const [dx, dy, bit] of DOT_MAP) {
    const px = bx + dx;
    const py = by + dy;
    if (px >= w || py >= h) continue;

    const val = gray[py * w + px];
    // After dithering: 0 = dark, 255 = light
    const isDot = invert ? val >= 128 : val < 128;
    if (isDot) cp |= (1 << bit);
  }

  return String.fromCodePoint(cp);
}

// ─── AUTO-INVERT DETECTION ──────────────────────────────────────

/**
 * Analyze border pixels to detect if the image has a light background.
 * Returns true if the image would benefit from inverting dots.
 *
 * Looks at the outer 10% ring of pixels (top, bottom, left, right edges)
 * and checks if the average brightness exceeds a threshold.
 *
 * @param {Uint8ClampedArray} rgba - Raw RGBA pixel data
 * @param {number} w - Image width
 * @param {number} h - Image height
 * @returns {boolean} True if the image has a light background (should invert)
 */
export function detectLightBackground(rgba, w, h) {
  let sum = 0;
  let count = 0;
  const borderSize = Math.max(2, Math.floor(Math.min(w, h) * 0.10));

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Only sample border pixels
      const isBorder =
        y < borderSize || y >= h - borderSize ||
        x < borderSize || x >= w - borderSize;

      if (isBorder) {
        const idx = (y * w + x) * 4;
        sum += getGrayscaleValue(rgba[idx], rgba[idx + 1], rgba[idx + 2]);
        count++;
      }
    }
  }

  const avgBorderBrightness = sum / count;
  // If border is bright (> 180 out of 255), it's a light background
  return avgBorderBrightness > 180;
}

// ─── MAIN CONVERSION ────────────────────────────────────────────

/**
 * Convert an Image element to Braille-based dot art.
 *
 * Enhanced Pipeline:
 *   1. Scale image to canvas (preserving intrinsic aspect ratio)
 *   2. Extract grayscale luminance
 *   3. Sobel edge detection → edge map
 *   4. Blend edges into grayscale (darkens edge areas for structure)
 *   5. Unsharp mask sharpening (preserves features post-downscale)
 *   6. Auto-contrast stretch + aggressive S-curve for low-res
 *   7. Floyd-Steinberg dithering (distributes tonal detail)
 *   8. Map 2×4 pixel blocks → Braille Unicode characters
 *
 * @param {HTMLImageElement} img - The loaded image element
 * @param {Object} options
 * @param {number} [options.maxWidth=35] - Output width in Braille columns
 * @param {number} [options.threshold=128] - Dithering threshold
 * @param {boolean} [options.invert=false] - Invert dots
 * @param {number} [options.edgeEnhance=0.3] - Edge detection blend (0.0-1.0)
 * @returns {string} Braille dot art string
 */
export function convertImageToDotArt(img, options = {}) {
  const {
    maxWidth = 35,
    threshold = 128,
    invert = false,
    edgeEnhance = 0.3,
  } = options;

  // Each Braille character = 2 pixel columns × 4 pixel rows
  const pixelWidth = maxWidth * 2;
  const intrinsicRatio = img.width / img.height;

  // Braille cell aspect correction:
  // At low resolutions (≤ 32 cols), use 1.0 to preserve vertical detail
  // (face features are more important than perfect aspect ratio matching).
  // At higher resolutions, use 0.85 to compensate for WhatsApp line spacing.
  const BRAILLE_CELL_ASPECT = maxWidth <= 32 ? 1.0 : 0.90;
  const pixelHeight = Math.max(4, Math.round((pixelWidth / intrinsicRatio) * BRAILLE_CELL_ASPECT));

  // --- Step 1: Render image to canvas ---
  const canvas = document.createElement('canvas');
  canvas.width = pixelWidth;
  canvas.height = pixelHeight;
  const ctx = canvas.getContext('2d');

  // Use high-quality image scaling
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, pixelWidth, pixelHeight);

  // --- Step 2: Extract grayscale ---
  const imageData = ctx.getImageData(0, 0, pixelWidth, pixelHeight);
  const rgba = imageData.data;
  const totalPixels = pixelWidth * pixelHeight;
  const gray = new Float32Array(totalPixels);

  for (let i = 0; i < totalPixels; i++) {
    const ri = i * 4;
    gray[i] = getGrayscaleValue(rgba[ri], rgba[ri + 1], rgba[ri + 2]);
  }

  // --- Step 3: Sobel edge detection ---
  const edgeFactor = Math.max(0, Math.min(1, edgeEnhance));
  if (edgeFactor > 0) {
    const edges = sobelEdgeDetect(gray, pixelWidth, pixelHeight);
    // --- Step 4: Blend edges into grayscale ---
    blendEdges(gray, edges, totalPixels, edgeFactor);
  }

  // --- Step 5: Unsharp mask sharpening ---
  // Stronger sharpening at lower resolutions where detail loss is worst
  const sharpAmount = maxWidth <= 32 ? 1.5 : maxWidth <= 40 ? 1.0 : 0.5;
  unsharpMask(gray, pixelWidth, pixelHeight, sharpAmount);

  // --- Step 6: Auto-contrast (stronger at low-res) ---
  const contrastStrength = maxWidth <= 32 ? 2 : 1;
  autoContrast(gray, pixelWidth, pixelHeight, contrastStrength);

  // --- Step 7: Floyd-Steinberg dithering ---
  floydSteinbergDither(gray, pixelWidth, pixelHeight, threshold);

  // --- Step 8: Build Braille output ---
  let result = '';
  const rows = Math.ceil(pixelHeight / 4);
  const cols = Math.ceil(pixelWidth / 2);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      result += getBrailleChar(gray, pixelWidth, pixelHeight, col * 2, row * 4, invert);
    }
    result += '\n';
  }

  return result;
}
