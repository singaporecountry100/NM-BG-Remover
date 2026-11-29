export interface ProcessingOptions {
  tolerance: number;        // 10 - 90 (default 38)
  featherRadius: number;    // 0 - 8 px (default 2)
  decontaminate: number;    // 0 - 100 % (default 65)
  preserveInterior: boolean;// Flood-fill from border vs global chroma key
  addDropShadow: boolean;   // Studio ground/drop shadow
}

export interface BrushStroke {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  radius: number; // normalized to image width
  mode: 'erase' | 'restore';
}

export interface ProcessedResult {
  cutoutDataUrl: string;
  compositedDataUrl: string;
  maskDataUrl: string;
  width: number;
  height: number;
  foregroundCoveragePct: number;
  processingTimeMs: number;
}

export interface BackdropPreset {
  id: string;
  label: string;
  category: 'transparent' | 'brand' | 'solid';
  cssPreview: string;
  type: 'transparent' | 'solid' | 'gradient';
  colors: string[];
}

export const BACKDROP_PRESETS: BackdropPreset[] = [
  {
    id: 'transparent',
    label: 'Transparent Alpha',
    category: 'transparent',
    cssPreview: 'alpha-checkerboard',
    type: 'transparent',
    colors: [],
  },
  {
    id: 'nm-signature',
    label: 'NM Cobalt · Violet',
    category: 'brand',
    cssPreview: 'bg-gradient-to-br from-[#2563EB] via-[#4F46E5] to-[#7C3AED]',
    type: 'gradient',
    colors: ['#2563EB', '#4F46E5', '#7C3AED'],
  },
  {
    id: 'nm-midnight',
    label: 'NM Deep Obsidian',
    category: 'brand',
    cssPreview: 'bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#31104F]',
    type: 'gradient',
    colors: ['#0F172A', '#1E1B4B', '#31104F'],
  },
  {
    id: 'nm-aurora',
    label: 'NM Electric Royal',
    category: 'brand',
    cssPreview: 'bg-gradient-to-tr from-[#1D4ED8] via-[#6D28D9] to-[#9333EA]',
    type: 'gradient',
    colors: ['#1D4ED8', '#6D28D9', '#9333EA'],
  },
  {
    id: 'studio-white',
    label: 'Pure Marketplace White',
    category: 'solid',
    cssPreview: 'bg-white border border-slate-300',
    type: 'solid',
    colors: ['#FFFFFF'],
  },
  {
    id: 'studio-slate',
    label: 'Editorial Cool Gray',
    category: 'solid',
    cssPreview: 'bg-[#E2E8F0]',
    type: 'solid',
    colors: ['#E2E8F0'],
  },
  {
    id: 'studio-carbon',
    label: 'Studio Carbon',
    category: 'solid',
    cssPreview: 'bg-[#0B0F1D]',
    type: 'solid',
    colors: ['#0B0F1D'],
  },
];

interface RGBSample {
  r: number;
  g: number;
  b: number;
}

function colorDistance(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  // Perceptually weighted Euclidean RGB distance (Redmean approximation)
  const rmean = (r1 + r2) * 0.5;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(
    (2 + rmean / 256) * dr * dr +
    4 * dg * dg +
    (2 + (255 - rmean) / 256) * db * db
  ) / 3;
}

/**
 * Extracts multiple dominant border background color centroids around the image perimeter
 */
function sampleBorderPalette(data: Uint8ClampedArray, width: number, height: number): RGBSample[] {
  const rawSamples: RGBSample[] = [];
  const stepX = Math.max(1, Math.floor(width / 36));
  const stepY = Math.max(1, Math.floor(height / 36));
  const inset = Math.min(4, Math.floor(Math.min(width, height) * 0.015));

  // Top & Bottom edges (excluding bottom-center if portrait torso touches bottom)
  for (let x = inset; x < width - inset; x += stepX) {
    const topIdx = (inset * width + x) * 4;
    rawSamples.push({ r: data[topIdx], g: data[topIdx + 1], b: data[topIdx + 2] });

    // Only sample bottom corners (outer 20% left and right)
    if (x < width * 0.2 || x > width * 0.8) {
      const botIdx = ((height - 1 - inset) * width + x) * 4;
      rawSamples.push({ r: data[botIdx], g: data[botIdx + 1], b: data[botIdx + 2] });
    }
  }

  // Left & Right edges
  for (let y = inset; y < height - inset; y += stepY) {
    const leftIdx = (y * width + inset) * 4;
    rawSamples.push({ r: data[leftIdx], g: data[leftIdx + 1], b: data[leftIdx + 2] });

    const rightIdx = (y * width + (width - 1 - inset)) * 4;
    rawSamples.push({ r: data[rightIdx], g: data[rightIdx + 1], b: data[rightIdx + 2] });
  }

  // Cluster samples so gradient or shadowed studio backdrops are accurately captured
  const clusters: { r: number; g: number; b: number; count: number }[] = [];
  const clusterRadius = 18;

  for (const s of rawSamples) {
    let matched = false;
    for (const c of clusters) {
      if (colorDistance(s.r, s.g, s.b, c.r, c.g, c.b) < clusterRadius) {
        c.r = (c.r * c.count + s.r) / (c.count + 1);
        c.g = (c.g * c.count + s.g) / (c.count + 1);
        c.b = (c.b * c.count + s.b) / (c.count + 1);
        c.count++;
        matched = true;
        break;
      }
    }
    if (!matched) {
      clusters.push({ r: s.r, g: s.g, b: s.b, count: 1 });
    }
  }

  // Keep clusters that appear at least twice or top 6 clusters
  clusters.sort((a, b) => b.count - a.count);
  return clusters.slice(0, 6).map((c) => ({ r: c.r, g: c.g, b: c.b }));
}

function minPaletteDistance(r: number, g: number, b: number, palette: RGBSample[]): { dist: number; nearest: RGBSample } {
  let minDist = Infinity;
  let nearest = palette[0] || { r: 240, g: 240, b: 240 };
  for (let i = 0; i < palette.length; i++) {
    const p = palette[i];
    const d = colorDistance(r, g, b, p.r, p.g, p.b);
    if (d < minDist) {
      minDist = d;
      nearest = p;
    }
  }
  return { dist: minDist, nearest };
}

export async function processImageBackground(
  imageSrc: string,
  options: ProcessingOptions,
  backdrop: BackdropPreset,
  customColor: string,
  brushStrokes: BrushStroke[] = []
): Promise<ProcessedResult> {
  const t0 = performance.now();

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = (err) => reject(err);
    el.src = imageSrc;
  });

  // Cap working resolution to 1100px max dimension for smooth real-time interaction while staying crisp
  const maxDim = 1080;
  let width = img.naturalWidth || 800;
  let height = img.naturalHeight || 800;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.drawImage(img, 0, 0, width, height);
  const imgData = ctx.getImageData(0, 0, width, height);
  const src = imgData.data;
  const totalPixels = width * height;

  const palette = sampleBorderPalette(src, width, height);
  const lowThresh = options.tolerance * 0.72;
  const highThresh = options.tolerance * 1.18 + 6;

  // Compute raw alpha confidence [0..255] for each pixel based on distance from background palette
  const alphaMap = new Uint8Array(totalPixels);
  const nearestBgR = new Uint8Array(totalPixels);
  const nearestBgG = new Uint8Array(totalPixels);
  const nearestBgB = new Uint8Array(totalPixels);

  for (let i = 0; i < totalPixels; i++) {
    const idx = i * 4;
    const r = src[idx];
    const g = src[idx + 1];
    const b = src[idx + 2];

    const { dist, nearest } = minPaletteDistance(r, g, b, palette);
    nearestBgR[i] = nearest.r;
    nearestBgG[i] = nearest.g;
    nearestBgB[i] = nearest.b;

    if (dist <= lowThresh) {
      alphaMap[i] = 0;
    } else if (dist >= highThresh) {
      alphaMap[i] = 255;
    } else {
      // Smooth S-curve ramp between lowThresh and highThresh
      const t = (dist - lowThresh) / Math.max(1, highThresh - lowThresh);
      const smooth = t * t * (3 - 2 * t);
      alphaMap[i] = Math.round(smooth * 255);
    }
  }

  // If preserveInterior is enabled, flood-fill background from edges so interior highlights
  // (like white shirts, shoe midsoles, or specular highlights inside the subject) stay solid opaque
  if (options.preserveInterior) {
    const exteriorVisited = new Uint8Array(totalPixels);
    const queue = new Int32Array(totalPixels);
    let head = 0;
    let tail = 0;

    const tryEnqueue = (idx: number) => {
      if (exteriorVisited[idx] === 0 && alphaMap[idx] < 195) {
        exteriorVisited[idx] = 1;
        queue[tail++] = idx;
      }
    };

    // Seed top, left, right edges, and outer bottom edges
    for (let x = 0; x < width; x++) {
      tryEnqueue(x); // top row
      if (x < width * 0.25 || x > width * 0.75) {
        tryEnqueue((height - 1) * width + x);
      }
    }
    for (let y = 0; y < height; y++) {
      tryEnqueue(y * width);
      tryEnqueue(y * width + (width - 1));
    }

    while (head < tail) {
      const curr = queue[head++];
      const cx = curr % width;
      const cy = (curr - cx) / width;

      if (cx > 0) tryEnqueue(curr - 1);
      if (cx < width - 1) tryEnqueue(curr + 1);
      if (cy > 0) tryEnqueue(curr - width);
      if (cy < height - 1) tryEnqueue(curr + width);
    }

    // Any pixel not reached from the exterior border is part of the interior subject -> restore opacity
    for (let i = 0; i < totalPixels; i++) {
      if (exteriorVisited[i] === 0) {
        alphaMap[i] = 255;
      }
    }
  }

  // Optional morphological box feathering on the alpha mask for clean anti-aliased contours
  let finalAlpha = alphaMap;
  const radius = Math.round(options.featherRadius);
  if (radius > 0) {
    const tempAlpha = new Uint8Array(totalPixels);
    const smoothedAlpha = new Uint8Array(totalPixels);

    // Horizontal pass
    for (let y = 0; y < height; y++) {
      const rowOffset = y * width;
      for (let x = 0; x < width; x++) {
        let sum = 0;
        let count = 0;
        for (let k = -radius; k <= radius; k++) {
          const nx = x + k;
          if (nx >= 0 && nx < width) {
            sum += alphaMap[rowOffset + nx];
            count++;
          }
        }
        tempAlpha[rowOffset + x] = Math.round(sum / count);
      }
    }

    // Vertical pass (only blend edge transition pixels so solid interior remains 255)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        let sum = 0;
        let count = 0;
        for (let k = -radius; k <= radius; k++) {
          const ny = y + k;
          if (ny >= 0 && ny < height) {
            sum += tempAlpha[ny * width + x];
            count++;
          }
        }
        const avg = Math.round(sum / count);
        // Slightly tighten contrast on feathered edge
        if (avg > 235) {
          smoothedAlpha[idx] = 255;
        } else if (avg < 18) {
          smoothedAlpha[idx] = 0;
        } else {
          smoothedAlpha[idx] = avg;
        }
      }
    }
    finalAlpha = smoothedAlpha;
  }

  // Apply interactive user brush strokes (Erase / Restore)
  if (brushStrokes.length > 0) {
    for (const stroke of brushStrokes) {
      const cx = Math.round(stroke.x * width);
      const cy = Math.round(stroke.y * height);
      const rPx = Math.max(4, Math.round(stroke.radius * width));
      const rSq = rPx * rPx;

      const minX = Math.max(0, cx - rPx);
      const maxX = Math.min(width - 1, cx + rPx);
      const minY = Math.max(0, cy - rPx);
      const maxY = Math.min(height - 1, cy + rPx);

      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const dx = x - cx;
          const dy = y - cy;
          const dSq = dx * dx + dy * dy;
          if (dSq <= rSq) {
            const falloff = 1 - Math.sqrt(dSq) / rPx;
            const pIdx = y * width + x;
            if (stroke.mode === 'erase') {
              const target = Math.round(finalAlpha[pIdx] * (1 - Math.min(1, falloff * 1.6)));
              finalAlpha[pIdx] = Math.min(finalAlpha[pIdx], target);
            } else {
              const target = Math.round(finalAlpha[pIdx] + (255 - finalAlpha[pIdx]) * Math.min(1, falloff * 1.6));
              finalAlpha[pIdx] = Math.max(finalAlpha[pIdx], target);
            }
          }
        }
      }
    }
  }

  // Build Cutout ImageData with Edge Color Decontamination & Mask Preview ImageData
  const cutoutCanvas = document.createElement('canvas');
  cutoutCanvas.width = width;
  cutoutCanvas.height = height;
  const cutoutCtx = cutoutCanvas.getContext('2d')!;
  const cutoutData = cutoutCtx.createImageData(width, height);
  const out = cutoutData.data;

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const maskCtx = maskCanvas.getContext('2d')!;
  const maskImgData = maskCtx.createImageData(width, height);
  const maskOut = maskImgData.data;

  const deconStrength = options.decontaminate / 100;
  let fgPixels = 0;

  for (let i = 0; i < totalPixels; i++) {
    const idx = i * 4;
    const a = finalAlpha[i];
    if (a > 128) fgPixels++;

    let r = src[idx];
    let g = src[idx + 1];
    let b = src[idx + 2];

    // Edge color spill decontamination on semi-transparent boundary pixels
    if (a > 0 && a < 245 && deconStrength > 0) {
      const alphaNorm = Math.max(0.15, a / 255);
      const bgWeight = (1 - alphaNorm) * deconStrength;
      r = Math.min(255, Math.max(0, Math.round((r - nearestBgR[i] * bgWeight) / (1 - bgWeight))));
      g = Math.min(255, Math.max(0, Math.round((g - nearestBgG[i] * bgWeight) / (1 - bgWeight))));
      b = Math.min(255, Math.max(0, Math.round((b - nearestBgB[i] * bgWeight) / (1 - bgWeight))));
    }

    out[idx] = r;
    out[idx + 1] = g;
    out[idx + 2] = b;
    out[idx + 3] = a;

    // Mask view: crisp electric indigo/white alpha matte diagnostics
    maskOut[idx] = a;
    maskOut[idx + 1] = a;
    maskOut[idx + 2] = Math.min(255, Math.round(a * 1.08));
    maskOut[idx + 3] = 255;
  }

  cutoutCtx.putImageData(cutoutData, 0, 0);
  maskCtx.putImageData(maskImgData, 0, 0);

  // Build Composited Canvas with selected backdrop & optional studio drop shadow
  const compCanvas = document.createElement('canvas');
  compCanvas.width = width;
  compCanvas.height = height;
  const compCtx = compCanvas.getContext('2d')!;

  if (customColor) {
    compCtx.fillStyle = customColor;
    compCtx.fillRect(0, 0, width, height);
  } else if (backdrop.type === 'solid' && backdrop.colors[0]) {
    compCtx.fillStyle = backdrop.colors[0];
    compCtx.fillRect(0, 0, width, height);
  } else if (backdrop.type === 'gradient' && backdrop.colors.length >= 2) {
    const grad = compCtx.createLinearGradient(0, 0, width, height);
    backdrop.colors.forEach((col, i) => {
      grad.addColorStop(i / Math.max(1, backdrop.colors.length - 1), col);
    });
    compCtx.fillStyle = grad;
    compCtx.fillRect(0, 0, width, height);
  }

  if (options.addDropShadow) {
    compCtx.save();
    compCtx.shadowColor = 'rgba(9, 11, 20, 0.42)';
    compCtx.shadowBlur = Math.round(width * 0.032);
    compCtx.shadowOffsetX = 0;
    compCtx.shadowOffsetY = Math.round(height * 0.015);
    compCtx.drawImage(cutoutCanvas, 0, 0);
    compCtx.restore();
  } else {
    compCtx.drawImage(cutoutCanvas, 0, 0);
  }

  const processingTimeMs = Math.max(12, Math.round(performance.now() - t0));
  const foregroundCoveragePct = Math.round((fgPixels / totalPixels) * 1000) / 10;

  return {
    cutoutDataUrl: cutoutCanvas.toDataURL('image/png'),
    compositedDataUrl: compCanvas.toDataURL('image/png'),
    maskDataUrl: maskCanvas.toDataURL('image/png'),
    width,
    height,
    foregroundCoveragePct,
    processingTimeMs,
  };
}
