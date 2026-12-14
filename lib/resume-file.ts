const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_TEXT = 12000;
export function validateResumeFile(name: string, size: number) {
  if (!size || size > MAX_FILE_BYTES) throw new Error("Choose a non-empty resume file up to 5 MB.");
  const extension = name.split(".").pop()?.toLowerCase();
  if (extension !== "pdf" && extension !== "docx") throw new Error("Choose a PDF or DOCX file.");
  return extension;
}

export function cleanResumeText(value: string) {
  const text = value.replace(/\r\n?/g, "\n").replace(/\u0000/g, "").trim();
  if (!text || !/[\p{L}\p{N}]/u.test(text)) throw new Error("No readable text found. Scanned or image-only PDFs need OCR; paste the text instead.");
  if (text.length > MAX_TEXT) throw new Error("The extracted resume exceeds 12,000 characters. Paste a shorter version.");
  return text;
}

export async function extractResume(file: File) {
  const kind = validateResumeFile(file.name, file.size);
  const bytes = await file.arrayBuffer();
  const signature = new Uint8Array(bytes);
  if (kind === "pdf") {
    if (!new TextDecoder().decode(signature.subarray(0, 1024)).includes("%PDF-")) throw new Error("This file is not a valid PDF.");
    const { getDocumentProxy, extractText } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(bytes), { isEvalSupported: false, maxImageSize: 16777216 });
    try {
      if (pdf.numPages > 30) throw new Error("Choose a resume PDF with no more than 30 pages.");
      const result = await extractText(pdf, { mergePages: true });
      return cleanResumeText(Array.isArray(result.text) ? result.text.join("\n") : result.text);
    } finally {
      await pdf.loadingTask.destroy();
    }
  }
  if (signature[0] !== 0x50 || signature[1] !== 0x4b) throw new Error("This file is not a valid DOCX.");
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ arrayBuffer: bytes });
  return cleanResumeText(result.value);
}
