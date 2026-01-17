
import * as pdfjs from 'pdfjs-dist';
import { createWorker } from 'tesseract.js';

// Use the worker version matching the importmap in index.html
pdfjs.GlobalWorkerOptions.workerSrc = 'https://esm.sh/pdfjs-dist@5.4.530/build/pdf.worker.min.mjs';

// --- Interfaces ---

export interface ProcessedResult {
  imageUrl: string;
  width: number;
  height: number;
  fileName: string;
}

export interface FCNResultData {
  original: string;
  transformed: string;
  faceImage?: ProcessedResult;
  qrImage?: ProcessedResult;
  fanImage?: ProcessedResult;
  finNumber?: string;
  issueDate?: string;
  expiryDate?: string;
}

export interface ProcessingSettings {
  scale: number;
  margin: number;
  widenFactor: number;
  coordinates: {
    x: number;
    yFromBottom: number;
    width: number;
    height: number;
    zoomFactor: number;
  };
}

export const DEFAULT_SETTINGS: ProcessingSettings = {
  scale: 25.0,
  margin: 5.0,
  widenFactor: 1.05,
  coordinates: {
    x: 52.3,
    yFromBottom: 623,
    width: 88,
    height: 121,
    zoomFactor: 1.04,
  },
};

// --- Helper Functions ---

/**
 * Extracts text and finds FCN.
 */
async function extractTextData(pdf: pdfjs.PDFDocumentProxy): Promise<{ original: string; transformed: string }> {
  const page = await pdf.getPage(1);
  const textContent = await page.getTextContent();
  const items = (textContent.items as any[]).sort((a, b) => {
    const yDiff = Math.abs(a.transform[5] - b.transform[5]);
    if (yDiff < 2) return a.transform[4] - b.transform[4];
    return b.transform[5] - a.transform[5];
  });

  const fullText = items.map(item => item.str).join(' ');
  const fcnRegex = /(\d{4}\s\d{4}\s\d{4}\s\d{4})|(\d{16})/;
  const fcnMatch = fullText.match(fcnRegex);
  
  if (!fcnMatch) throw new Error("16-digit FCN not found.");
  
  const originalFCN = fcnMatch[0].trim();
  const rawDigits = originalFCN.replace(/\s/g, '');
  
  // Transformation: cut specific indices
  const indices = [1, 2, 4, 5, 8, 9, 13];
  const transformedFCN = indices.map(i => rawDigits[i]).join('');

  return { original: originalFCN, transformed: transformedFCN };
}

/**
 * Extracts QR Image using scale 2.5 and fixed coordinates.
 */
async function extractQRImage(
  pdf: pdfjs.PDFDocumentProxy, 
  file: File
): Promise<ProcessedResult> {
  const page = await pdf.getPage(1);
  
  // Fixed configuration provided in the request
  const QR = {
    x: 274,
    y: 1028,
    w: 414,
    h: 406
  };
  const SCALE = 2.5;

  const canvas = document.createElement('canvas');
  canvas.width = QR.w;
  canvas.height = QR.h;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error("Could not get QR canvas context");

  // Offset the viewport to place the QR region at (0,0) of the canvas
  const viewport = page.getViewport({
    scale: SCALE,
    offsetX: -QR.x,
    offsetY: -QR.y,
  });

  await page.render({
    canvasContext: context,
    viewport: viewport,
    canvas, // Required by newer pdfjs-dist types
  }).promise;

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error("Failed to generate QR blob");

  return {
    imageUrl: URL.createObjectURL(blob),
    width: QR.w,
    height: QR.h,
    fileName: `qr_${file.name.replace('.pdf', '')}.png`
  };
}

/**
 * Extracts Fan Image (Code) using scale 2.5 and fixed coordinates.
 */
async function extractFanImage(
  pdf: pdfjs.PDFDocumentProxy, 
  file: File
): Promise<ProcessedResult> {
  const page = await pdf.getPage(1);
  
  // Fixed configuration provided
  const CODE = {
    x: 1096,
    y: 725,
    w: 167,
    h: 54
  };
  const SCALE = 2.5;

  const canvas = document.createElement('canvas');
  canvas.width = CODE.w;
  canvas.height = CODE.h;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error("Could not get Fan/Code canvas context");

  // Offset the viewport to place the CODE region at (0,0) of the canvas
  const viewport = page.getViewport({
    scale: SCALE,
    offsetX: -CODE.x,
    offsetY: -CODE.y,
  });

  await page.render({
    canvasContext: context,
    viewport: viewport,
    canvas, // Required by newer pdfjs-dist types
  }).promise;

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error("Failed to generate Fan/Code blob");

  return {
    imageUrl: URL.createObjectURL(blob),
    width: CODE.w,
    height: CODE.h,
    fileName: `fan_${file.name.replace('.pdf', '')}.png`
  };
}

/**
 * Extracts Fin Number using OCR (Tesseract.js).
 */
async function extractFinNumber(
  pdf: pdfjs.PDFDocumentProxy
): Promise<string> {
  const page = await pdf.getPage(1);
  
  const CROP = {
    x: 1240,
    y: 1233,
    w: 110,
    h: 19
  };
  const SCALE = 2.5;

  const canvas = document.createElement('canvas');
  canvas.width = CROP.w;
  canvas.height = CROP.h;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error("Could not get FIN canvas context");
  
  // Fill white background for better OCR
  context.fillStyle = "#fff";
  context.fillRect(0, 0, CROP.w, CROP.h);

  const viewport = page.getViewport({
    scale: SCALE,
    offsetX: -CROP.x,
    offsetY: -CROP.y,
  });

  await page.render({
    canvasContext: context,
    viewport: viewport,
    canvas,
  }).promise;

  // Run Tesseract
  const worker = await createWorker('eng');
  await worker.setParameters({
    tessedit_char_whitelist: '0123456789',
    classify_bln_numeric_mode: '1'
  });
  
  const { data: { text } } = await worker.recognize(canvas);
  await worker.terminate();

  const raw = text.trim();
  const digits = raw.replace(/[^0-9]/g, "");
  
  // Format: XXXX-XXXX-XXXX
  return digits.replace(/(\d{4})(?=\d)/g, "$1-");
}

/**
 * Extracts Issue Date and Expiry Date using OCR.
 */
async function extractDates(
  pdf: pdfjs.PDFDocumentProxy
): Promise<{ issueDate?: string, expiryDate?: string }> {
  const page = await pdf.getPage(1);
  
  const CROP = {
    x: 1040,
    y: 693,
    w: 169,
    h: 17
  };
  const SCALE = 2.5;

  const canvas = document.createElement('canvas');
  canvas.width = CROP.w;
  canvas.height = CROP.h;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error("Could not get Date canvas context");
  
  // Fill white background for better OCR
  context.fillStyle = "#fff";
  context.fillRect(0, 0, CROP.w, CROP.h);

  const viewport = page.getViewport({
    scale: SCALE,
    offsetX: -CROP.x,
    offsetY: -CROP.y,
  });

  await page.render({
    canvasContext: context,
    viewport: viewport,
    canvas,
  }).promise;

  const worker = await createWorker('eng');
  await worker.setParameters({
    tessedit_char_whitelist: "0123456789/|ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz ",
    preserve_interword_spaces: '1'
  });
  
  const { data: { text } } = await worker.recognize(canvas);
  await worker.terminate();

  let raw = text.trim();

  // Capitalize Month: 2023/jan/01 -> 2023/JAN/01
  raw = raw.replace(
    /(\d{4}\/)([A-Za-z]{3})(\/\d{2})/g,
    (_, a, m, b) => a + m.toUpperCase() + b
  );

  const parts = raw.split("|");
  
  return {
    issueDate: parts[0]?.trim(),
    expiryDate: parts[1]?.trim()
  };
}

/**
 * Extracts face image using canvas processing logic.
 */
async function extractFaceImage(
  pdf: pdfjs.PDFDocumentProxy, 
  file: File, 
  settings: ProcessingSettings
): Promise<ProcessedResult> {
  const page = await pdf.getPage(1);
  
  // Use unscaled viewport for coordinate calculations
  const unscaledViewport = page.getViewport({ scale: 1.0 });
  const pageHeight = unscaledViewport.height;

  const { x, yFromBottom, width, height, zoomFactor } = settings.coordinates;
  const { margin, widenFactor, scale } = settings;

  // Calculate coordinates (replicating Python logic)
  const yTop = pageHeight - yFromBottom - height;
  const centerX = x + width / 2;
  const centerY = yTop + height / 2;

  const newWidth = width / zoomFactor;
  const newHeight = height / zoomFactor;

  // Safety Rectangle
  const rectLeft = centerX - newWidth / 2 - margin;
  const rectTop = centerY - newHeight / 2 - margin;
  const rectRight = centerX + newWidth / 2 + margin;
  const rectBottom = centerY + newHeight / 2 + margin;
  
  const rectWidth = rectRight - rectLeft;
  const rectHeight = rectBottom - rectTop;

  // Render "Clipped" Area
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error("Could not get canvas context");

  const outputWidth = Math.ceil(rectWidth * scale);
  const outputHeight = Math.ceil(rectHeight * scale);

  canvas.width = outputWidth;
  canvas.height = outputHeight;

  // Translate to crop area
  const viewport = page.getViewport({
    scale: scale,
    offsetX: -rectLeft * scale,
    offsetY: -rectTop * scale,
  });

  await page.render({
    canvasContext: context,
    viewport: viewport,
    canvas, // Required by newer pdfjs-dist types
  }).promise;

  // Crop 1: Remove safety margin
  const marginPx = Math.floor(margin * scale);
  const coreWidthPx = Math.floor(newWidth * scale);
  const coreHeightPx = Math.floor(newHeight * scale);

  const crop1Canvas = document.createElement('canvas');
  crop1Canvas.width = coreWidthPx;
  crop1Canvas.height = coreHeightPx;
  const ctx1 = crop1Canvas.getContext('2d');
  if (!ctx1) throw new Error("Could not get context for crop 1");
  
  ctx1.drawImage(canvas, marginPx, marginPx, coreWidthPx, coreHeightPx, 0, 0, coreWidthPx, coreHeightPx);

  // Crop 2: Force 3:4 Aspect Ratio
  const currentW = crop1Canvas.width;
  const currentH = crop1Canvas.height;
  const targetRatio = 3 / 4;
  const currentRatio = currentW / currentH;

  let finalCropW = currentW;
  let finalCropH = currentH;

  if (currentRatio > targetRatio) {
    // Too wide, crop width
    finalCropW = Math.floor(currentH * targetRatio);
  } else {
    // Too tall, crop height
    finalCropH = Math.floor(currentW / targetRatio);
  }

  const crop2Canvas = document.createElement('canvas');
  crop2Canvas.width = finalCropW;
  crop2Canvas.height = finalCropH;
  const ctx2 = crop2Canvas.getContext('2d');
  if (!ctx2) throw new Error("Could not get context for crop 2");

  const cropX = Math.floor((currentW - finalCropW) / 2);
  const cropY = Math.floor((currentH - finalCropH) / 2);

  ctx2.drawImage(crop1Canvas, cropX, cropY, finalCropW, finalCropH, 0, 0, finalCropW, finalCropH);

  // Widen Image
  let finalCanvas = crop2Canvas;
  if (widenFactor !== 1.0) {
    const widenedWidth = Math.floor(finalCropW * widenFactor);
    const widenedHeight = finalCropH;
    
    finalCanvas = document.createElement('canvas');
    finalCanvas.width = widenedWidth;
    finalCanvas.height = widenedHeight;
    const ctxFinal = finalCanvas.getContext('2d');
    if (!ctxFinal) throw new Error("Could not get context for final resize");

    ctxFinal.imageSmoothingEnabled = true;
    ctxFinal.imageSmoothingQuality = 'high';

    ctxFinal.drawImage(crop2Canvas, 0, 0, finalCropW, finalCropH, 0, 0, widenedWidth, widenedHeight);
  }

  const blob = await new Promise<Blob | null>(resolve => finalCanvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error("Failed to generate image blob");

  return {
    imageUrl: URL.createObjectURL(blob),
    width: finalCanvas.width,
    height: finalCanvas.height,
    fileName: `face_${file.name.replace('.pdf', '')}.png`
  };
}

/**
 * Main function to extract FCN, Face Image, QR Code, Fan Code, and Fin Number.
 */
export const extractFCN = async (file: File): Promise<FCNResultData> => {
  try {
    const arrayBuffer = await file.arrayBuffer();
    // Load document once
    const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;

    // Run all extractions in parallel
    const [textData, faceImage, qrImage, fanImage, finNumber, dateData] = await Promise.all([
        extractTextData(pdf),
        extractFaceImage(pdf, file, DEFAULT_SETTINGS),
        extractQRImage(pdf, file),
        extractFanImage(pdf, file),
        extractFinNumber(pdf),
        extractDates(pdf)
    ]);

    return {
      ...textData,
      faceImage,
      qrImage,
      fanImage,
      finNumber,
      ...dateData
    };
  } catch (error: any) {
    console.error("PDF Processing Error:", error);
    throw new Error(error.message || "Failed to process the document.");
  }
};
