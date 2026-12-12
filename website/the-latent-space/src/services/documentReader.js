const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_PDF_PAGES = 50;

export async function readDocument(file) {
  if (!file) throw new Error("Choose a file to scan.");
  if (file.size > MAX_FILE_BYTES) throw new Error("Files must be 20 MB or smaller.");
  const extension = file.name.split(".").pop()?.toLowerCase();

  if (extension === "txt" || extension === "md" || file.type === "text/plain" || file.type === "text/markdown") {
    const text = await file.text();
    if (!text.trim()) throw new Error("This file does not contain readable text.");
    return { name: file.name, pages: [{ number: 1, text }] };
  }

  if (extension !== "pdf" && file.type !== "application/pdf") {
    throw new Error("Choose a PDF, TXT, or Markdown file.");
  }

  const [pdfjsModule, { default: pdfWorkerUrl }] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);
  const pdfjs = pdfjsModule.default || pdfjsModule;
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  const loadingTask = pdfjs.getDocument({ data: await file.arrayBuffer() });
  try {
    const pdfDocument = await loadingTask.promise;
    if (pdfDocument.numPages > MAX_PDF_PAGES) {
      throw new Error(`This PDF has ${pdfDocument.numPages} pages. The current limit is ${MAX_PDF_PAGES} pages.`);
    }
    const pages = [];
    for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
      const page = await pdfDocument.getPage(pageNumber);
      const content = await page.getTextContent();
      const text = content.items.map((item) => `${item.str}${item.hasEOL ? "\n" : " "}`).join("");
      pages.push({ number: pageNumber, text });
    }
    if (!pages.some((page) => page.text.trim())) throw new Error("No selectable text was found. Scanned image-only PDFs are not supported yet.");
    return { name: file.name, pages };
  } finally {
    await loadingTask.destroy();
  }
}
