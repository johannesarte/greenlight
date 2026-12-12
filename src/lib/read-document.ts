// Reads the text out of a vendor document in the browser, so the file itself never leaves it.
// Both libraries need browser globals, so they are imported only when a file is picked.

export const MAX_VENDOR_TEXT = 20000;
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_PAGES = 60;

export type ReadDocument =
  | { ok: true; text: string; truncated: boolean }
  | { ok: false; error: string };

async function pdfText(data: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const pdf = await pdfjs.getDocument({ data }).promise;
  let text = "";
  for (let n = 1; n <= Math.min(pdf.numPages, MAX_PAGES) && text.length <= MAX_VENDOR_TEXT; n++) {
    const content = await (await pdf.getPage(n)).getTextContent();
    text += content.items.map((item) => ("str" in item ? item.str : "")).join(" ") + "\n";
  }
  return text;
}

async function wordText(data: ArrayBuffer): Promise<string> {
  const { strFromU8, unzipSync } = await import("fflate");
  const files = unzipSync(new Uint8Array(data), { filter: (file) => file.name === "word/document.xml" });
  const xml = files["word/document.xml"];
  if (!xml) return "";
  return strFromU8(xml)
    .replace(/<\/w:p>/g, "\n")
    .replace(/<w:(tab|br)\b[^>]*>/g, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

export async function readDocument(file: File): Promise<ReadDocument> {
  const name = file.name.toLowerCase();
  const kind = name.endsWith(".pdf") ? "pdf" : name.endsWith(".docx") ? "word" : null;
  if (!kind) return { ok: false, error: "Choose a PDF or a Word (.docx) file." };
  if (file.size > MAX_FILE_BYTES) return { ok: false, error: "That file is too large. The limit is 15 MB." };
  try {
    const data = await file.arrayBuffer();
    const text = (kind === "pdf" ? await pdfText(data) : await wordText(data))
      .replace(/[ \t]+/g, " ")
      .replace(/\n\s*\n+/g, "\n")
      .trim();
    if (text.length < 20)
      return { ok: false, error: "We found no text in that file. Scanned documents can't be read yet." };
    return { ok: true, text: text.slice(0, MAX_VENDOR_TEXT), truncated: text.length > MAX_VENDOR_TEXT };
  } catch (error) {
    console.error(error);
    return { ok: false, error: "We couldn't open that file. Check that it is a PDF or Word document." };
  }
}
