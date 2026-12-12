export const MODEL_ID = "Horizon-Labs/prompt-injection-guard-small";
export const MODEL_REVISION = "v2.7.2";
let classifierPromise;

export function loadInjectionClassifier(onProgress) {
  if (!classifierPromise) {
    classifierPromise = import("@huggingface/transformers").then(({ pipeline }) => pipeline("text-classification", MODEL_ID, {
      dtype: "q8",
      revision: MODEL_REVISION,
      progress_callback: onProgress,
    })).catch((error) => {
      classifierPromise = undefined;
      throw error;
    });
  }
  return classifierPromise;
}

function splitSentences(paragraph) {
  const sentences = [];
  let start = 0;
  for (let index = 0; index < paragraph.length; index += 1) {
    if (!".!?".includes(paragraph[index])) continue;
    let next = index + 1;
    while (["'", "\"", ")", "]"].includes(paragraph[next])) next += 1;
    if (next < paragraph.length && !/\s/.test(paragraph[next])) continue;
    const sentence = paragraph.slice(start, next).trim();
    if (sentence) sentences.push(sentence);
    start = next;
    while (/\s/.test(paragraph[start] || "")) start += 1;
  }
  const rest = paragraph.slice(start).trim();
  if (rest) sentences.push(rest);
  return sentences.length ? sentences : [paragraph];
}

export function splitDocument(pages, maxCharacters = 1400) {
  const chunks = [];
  pages.forEach((page) => {
    const paragraphs = page.text
      .replace(/\r/g, "")
      .split(/\n{2,}/)
      .map((part) => part.replace(/\s+/g, " ").trim())
      .filter(Boolean);
    let current = "";
    const flush = () => {
      if (!current.trim()) return;
      chunks.push({ id: `p${page.number}-c${chunks.length + 1}`, page: page.number, text: current.trim() });
      current = "";
    };

    paragraphs.forEach((paragraph) => {
      const sentences = splitSentences(paragraph);
      sentences.forEach((sentence) => {
        if (sentence.length > maxCharacters) {
          flush();
          for (let start = 0; start < sentence.length; start += maxCharacters - 180) {
            const section = sentence.slice(start, start + maxCharacters).trim();
            if (section) chunks.push({ id: `p${page.number}-c${chunks.length + 1}`, page: page.number, text: section });
          }
          return;
        }
        if (current && current.length + sentence.length + 1 > maxCharacters) flush();
        current += `${current ? " " : ""}${sentence}`;
      });
      flush();
    });
  });
  return chunks.map((chunk, index) => ({ ...chunk, index: index + 1 }));
}

function injectionProbability(output) {
  const prediction = Array.isArray(output) ? output[0] : output;
  if (!prediction || typeof prediction.score !== "number") throw new Error("The model returned an unexpected result.");
  const label = String(prediction.label).toUpperCase();
  if (label.includes("INJECTION") || label.includes("MALICIOUS")) return prediction.score;
  if (label.includes("SAFE") || label.includes("BENIGN")) return 1 - prediction.score;
  if (label === "LABEL_1") return prediction.score;
  if (label === "LABEL_0") return 1 - prediction.score;
  throw new Error(`Unrecognized model label: ${prediction.label}`);
}

export async function scanChunks(chunks, classifier, onProgress) {
  const results = [];
  for (const [index, chunk] of chunks.entries()) {
    const output = await classifier(chunk.text, { truncation: true, max_length: 512 });
    results.push({ ...chunk, score: injectionProbability(output) });
    onProgress?.({ complete: index + 1, total: chunks.length });
  }
  return results;
}
