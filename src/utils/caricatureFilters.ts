/**
 * Advanced image caricature and artistic filters using HTML5 Canvas.
 * These filters manipulate image pixels to simulate hand-drawn caricatures,
 * comic books, or stylized pencil sketches on-the-fly.
 */

export type CaricatureStyle = "cartoon" | "sketch" | "popart" | "retro" | "neon" | "pencil";

export function applyCaricatureFilter(
  imageSrc: string,
  style: CaricatureStyle,
  exaggeration: number // 1 to 5
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return reject("Canvas 2D Context not supported");
      }

      // Max dimension to keep processing fast and light (e.g., tablet performance)
      const maxDim = 800;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }

      canvas.width = w;
      canvas.height = h;

      // Draw original image
      ctx.drawImage(img, 0, 0, w, h);

      // Perform warp or facial exaggeration simulation if exaggeration > 1
      if (exaggeration > 1) {
        exaggerateFeatures(ctx, w, h, exaggeration);
      }

      // Read image pixels
      const imgData = ctx.getImageData(0, 0, w, h);
      const data = imgData.data;

      // Apply specific artistic style
      switch (style) {
        case "sketch":
          applySketchFilter(data, w, h);
          break;
        case "popart":
          applyPopArtFilter(data, w, h);
          break;
        case "retro":
          applyRetroFilter(data, w, h);
          break;
        case "neon":
          applyNeonFilter(data, w, h);
          break;
        case "pencil":
          applyPencilFilter(data, w, h);
          break;
        case "cartoon":
        default:
          applyCartoonFilter(data, w, h);
          break;
      }

      // Put pixel data back
      ctx.putImageData(imgData, 0, 0);

      // Draw artistic line borders or accents for hand-crafted caricatures
      drawCaricatureAccents(ctx, w, h, style);

      resolve(canvas.toDataURL("image/png"));
    };

    img.onerror = (err) => {
      reject(err);
    };

    img.src = imageSrc;
  });
}

/**
 * Exaggerates facial features by applying an optical pinch/bloat distortion 
 * in the center of the image (simulating a classic big-head, narrow-chin caricature).
 */
function exaggerateFeatures(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  exaggeration: number
) {
  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = w;
  tempCanvas.height = h;
  const tempCtx = tempCanvas.getContext("2d");
  if (!tempCtx) return;

  tempCtx.drawImage(ctx.canvas, 0, 0);

  // Clear original canvas to redraw with warp
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);

  const strength = 0.05 * exaggeration; // Distortion coefficient
  const centerX = w / 2;
  const centerY = h * 0.45; // Center approximately near eyes/nose
  const maxRadius = Math.min(w, h) * 0.5;

  // Render scanlines with fish-eye/bloat mapping
  for (let y = 0; y < h; y += 2) {
    const dy = y - centerY;
    for (let x = 0; x < w; x += 2) {
      const dx = x - centerX;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < maxRadius) {
        // Warp calculation (exaggerate features outwards)
        const factor = 1 + strength * Math.sin((Math.PI * distance) / maxRadius);
        const sourceX = Math.min(w - 1, Math.max(0, centerX + dx / factor));
        const sourceY = Math.min(h - 1, Math.max(0, centerY + dy / factor));

        ctx.drawImage(
          tempCanvas,
          sourceX,
          sourceY,
          2,
          2,
          x,
          y,
          2,
          2
        );
      } else {
        ctx.drawImage(
          tempCanvas,
          x,
          y,
          2,
          2,
          x,
          y,
          2,
          2
        );
      }
    }
  }
}

/**
 * Cartoon / Posterization filter with dark outlines.
 */
function applyCartoonFilter(data: Uint8ClampedArray, w: number, h: number) {
  // Grayscale copy for edge detection
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0; i < data.length; i += 4) {
    gray[i / 4] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }

  // Sobel Edge Detection
  const edges = new Uint8ClampedArray(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;

      const gx =
        -gray[idx - w - 1] +
        gray[idx - w + 1] -
        2 * gray[idx - 1] +
        2 * gray[idx + 1] -
        gray[idx + w - 1] +
        gray[idx + w + 1];

      const gy =
        -gray[idx - w - 1] -
        2 * gray[idx - w] -
        gray[idx - w + 1] +
        gray[idx + w - 1] +
        2 * gray[idx + w] +
        gray[idx + w + 1];

      const edgeVal = Math.sqrt(gx * gx + gy * gy);
      edges[idx] = edgeVal > 45 ? 0 : 255; // Threshold for clean cartoon line ink
    }
  }

  // Quantize colors and overlay edges
  for (let i = 0; i < data.length; i += 4) {
    const idx = Math.floor(i / 4);
    const edge = edges[idx];

    if (edge === 0) {
      // Ink outline
      data[i] = 15;
      data[i + 1] = 15;
      data[i + 2] = 20;
    } else {
      // Quantize colors to 4 bands (posterization)
      data[i] = Math.floor(data[i] / 64) * 64 + 32;
      data[i + 1] = Math.floor(data[i + 1] / 64) * 64 + 32;
      data[i + 2] = Math.floor(data[i + 2] / 64) * 64 + 32;

      // Increase saturation slightly
      const r = data[i], g = data[i+1], b = data[i+2];
      const avg = (r + g + b) / 3;
      data[i] = Math.min(255, Math.max(0, Math.floor(avg + 1.3 * (r - avg))));
      data[i+1] = Math.min(255, Math.max(0, Math.floor(avg + 1.3 * (g - avg))));
      data[i+2] = Math.min(255, Math.max(0, Math.floor(avg + 1.3 * (b - avg))));
    }
  }
}

/**
 * Hand-drawn pencil sketch filter.
 */
function applySketchFilter(data: Uint8ClampedArray, w: number, h: number) {
  // Grayscale first
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0; i < data.length; i += 4) {
    gray[i / 4] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }

  // Invert and blur simulation
  for (let i = 0; i < data.length; i += 4) {
    const idx = Math.floor(i / 4);
    const gVal = gray[idx];
    
    // Simple edge highlight / pencil lead shade mapping
    let sketchVal = 255;
    if (idx > w + 1) {
      const diff = Math.abs(gVal - gray[idx - 1]) + Math.abs(gVal - gray[idx - w]);
      sketchVal = Math.max(0, 255 - diff * 3.5);
    }

    // Convert to elegant sepia sketch tone
    data[i] = Math.floor(sketchVal * 0.95); // Warm pencil tone
    data[i + 1] = Math.floor(sketchVal * 0.9);
    data[i + 2] = Math.floor(sketchVal * 0.8);
  }
}

/**
 * 1960s Screen-printed halftone Pop-Art.
 */
function applyPopArtFilter(data: Uint8ClampedArray, w: number, h: number) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const brightness = (r + g + b) / 3;

      // Simulate CMYK halftone print dot matrix (circles/halftone dots)
      const dotSize = 7;
      const cellX = x % dotSize;
      const cellY = y % dotSize;
      const dx = cellX - dotSize / 2;
      const dy = cellY - dotSize / 2;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Dot radius is proportional to darkness
      const targetRadius = ((255 - brightness) / 255) * (dotSize / 1.4);

      if (dist < targetRadius) {
        // High-contrast vibrant ink dot
        if (r > g && r > b) {
          data[i] = 230; data[i + 1] = 20; data[i + 2] = 110; // Pop Pink
        } else if (g > r && g > b) {
          data[i] = 0; data[i + 1] = 200; data[i + 2] = 230; // Cyan Blue
        } else {
          data[i] = 240; data[i + 1] = 220; data[i + 2] = 0; // Sunshine Yellow
        }
      } else {
        // Flat backing color
        data[i] = 248;
        data[i + 1] = 248;
        data[i + 2] = 242;
      }
    }
  }
}

/**
 * Classic chalk pencil sketch on chalkboard.
 */
function applyPencilFilter(data: Uint8ClampedArray, w: number, h: number) {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const avg = 0.3 * r + 0.59 * g + 0.11 * b;

    // Apply high contrast monochrome pencil scribble
    const val = avg > 110 ? 245 : 40;
    data[i] = val;
    data[i + 1] = val;
    data[i + 2] = val;
  }
}

/**
 * Retro comic book halftone and warm coloring.
 */
function applyRetroFilter(data: Uint8ClampedArray, w: number, h: number) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      
      // Halftone mesh effect
      const dot = (x + y) % 4 === 0;

      // Color bands for vintage printer look
      let nr = Math.floor(r / 80) * 80;
      let ng = Math.floor(g / 80) * 80;
      let nb = Math.floor(b / 80) * 80;

      if (dot) {
        nr = Math.max(0, nr - 30);
        ng = Math.max(0, ng - 30);
        nb = Math.max(0, nb - 30);
      }

      // Sepia overlay
      data[i] = Math.min(255, Math.floor(nr * 0.9 + 20));
      data[i + 1] = Math.min(255, Math.floor(ng * 0.8 + 15));
      data[i + 2] = Math.min(255, Math.floor(nb * 0.7 + 10));
    }
  }
}

/**
 * Vivid electric neon glow outline.
 */
function applyNeonFilter(data: Uint8ClampedArray, w: number, h: number) {
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0; i < data.length; i += 4) {
    gray[i / 4] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const i = idx * 4;

      const gx =
        -gray[idx - w - 1] +
        gray[idx - w + 1] -
        2 * gray[idx - 1] +
        2 * gray[idx + 1] -
        gray[idx + w - 1] +
        gray[idx + w + 1];

      const gy =
        -gray[idx - w - 1] -
        2 * gray[idx - w] -
        gray[idx - w + 1] +
        gray[idx + w - 1] +
        2 * gray[idx + w] +
        gray[idx + w + 1];

      const edgeVal = Math.sqrt(gx * gx + gy * gy);

      if (edgeVal > 35) {
        // Bright glowing neon cyan/magenta depending on coordinates
        if ((x + y) % 3 === 0) {
          data[i] = 255; data[i + 1] = 0; data[i + 2] = 128; // Hot Pink Glow
        } else {
          data[i] = 0; data[i + 1] = 255; data[i + 2] = 255; // Cyan Glow
        }
      } else {
        // Deep cosmic dark space
        data[i] = 12;
        data[i + 1] = 12;
        data[i + 2] = 18;
      }
    }
  }
}

/**
 * Draws cute, funny hand-crafted caricature decorations like star sparkles,
 * doodle headers, or signature caricature badges on the output frame.
 */
function drawCaricatureAccents(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  style: CaricatureStyle
) {
  // Hand-drawn vignette border
  ctx.strokeStyle = "rgba(0,0,0,0.8)";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  // Inner chalk outline or artistic framing
  ctx.strokeStyle = style === "neon" ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.15)";
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  // Draw caricature title banner overlay on bottom
  ctx.fillStyle = "rgba(0,0,0,0.75)";
  const bannerH = 45;
  ctx.fillRect(20, h - 20 - bannerH, w - 40, bannerH);

  ctx.font = "italic bold 18px 'Inter', sans-serif";
  ctx.fillStyle = "#FFD700"; // Beautiful Gold color
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `★ Deccan Doodle — ${style.toUpperCase()} CARICATURE ★`,
    w / 2,
    h - 20 - bannerH / 2
  );

  // Small smiley-face artist signature badge on top-right
  ctx.fillStyle = "#FF4500"; // Orange-Red
  ctx.beginPath();
  ctx.arc(w - 50, 50, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w - 50, 50, 8, 0.1, Math.PI - 0.1); // Smile
  ctx.stroke();

  // Left & Right eye dots
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(w - 55, 45, 3, 3);
  ctx.fillRect(w - 48, 45, 3, 3);
}
