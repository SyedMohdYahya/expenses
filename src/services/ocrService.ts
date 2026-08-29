import { createWorker } from 'tesseract.js';

let tesseractWorkerPromise: Promise<any> | null = null;

async function getWorker(onProgress?: (progress: number, status: string) => void) {
  if (!tesseractWorkerPromise) {
    tesseractWorkerPromise = (async () => {
      if (onProgress) onProgress(0.15, 'Loading fast OCR engine...');
      const worker = await createWorker('eng', 1, {
        logger: (m: any) => {
          if (onProgress && m.status === 'recognizing text' && typeof m.progress === 'number') {
            onProgress(0.25 + m.progress * 0.65, `Reading text (${Math.round(m.progress * 100)}%)...`);
          }
        },
      });
      // Optimize OCR engine parameters for receipts/invoices
      await worker.setParameters({
        tessedit_pageseg_mode: '6' as any, // Assume a single uniform block of text
      });
      return worker;
    })();
  }
  return tesseractWorkerPromise;
}

// Preload worker immediately in background on app start
if (typeof window !== 'undefined') {
  setTimeout(() => {
    getWorker().catch(() => {});
  }, 1000);
}

export async function extractTextFromImage(
  imageSource: string | File | Blob,
  onProgress?: (progress: number, status: string) => void
): Promise<string> {
  try {
    const worker = await getWorker(onProgress);

    if (onProgress) onProgress(0.3, 'Extracting receipt text...');
    const result = await worker.recognize(imageSource);
    const text = result?.data?.text?.trim() || '';

    if (onProgress) onProgress(0.95, 'Parsing structured data with AI...');
    return text;
  } catch (err: any) {
    console.error('Tesseract OCR error:', err);
    tesseractWorkerPromise = null;
    throw new Error(err?.message || 'Failed to extract text from receipt image.');
  }
}

