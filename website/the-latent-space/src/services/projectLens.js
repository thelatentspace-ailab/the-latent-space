const OPENCV_URL = "https://docs.opencv.org/4.x/opencv.js";
const MODEL = "HuggingFaceTB/SmolVLM-256M-Instruct";

let cvPromise;
let agentModelPromise;
export function loadOpenCv() {
  if (window.cv?.Mat) return Promise.resolve(window.cv);
  if (cvPromise) return cvPromise;
  cvPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${OPENCV_URL}"]`);
    const script = existing || document.createElement("script");
    const timeout = window.setTimeout(() => reject(new Error("OpenCV.js took too long to load.")), 25000);
    const ready = () => {
      const cv = window.cv;
      if (cv?.Mat) {
        window.clearTimeout(timeout);
        resolve(cv);
      } else if (cv) {
        cv.onRuntimeInitialized = () => {
          window.clearTimeout(timeout);
          resolve(window.cv);
        };
      }
    };
    script.addEventListener("load", ready, { once: true });
    script.addEventListener("error", () => {
      window.clearTimeout(timeout);
      reject(new Error("Could not load OpenCV.js. Check your connection and try again."));
    }, { once: true });
    if (!existing) {
      script.src = OPENCV_URL;
      script.async = true;
      document.head.appendChild(script);
    }
    if (window.cv) ready();
  }).catch((error) => {
    cvPromise = null;
    throw error;
  });
  return cvPromise;
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => resolve({ image, url });
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not read ${file.name} as an image.`));
    };
    image.src = url;
  });
}

function imageCanvas(image, maxSide = 1100) {
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  canvas.getContext("2d", { willReadFrequently: true }).drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function cvCompare(cv, beforeCanvas, currentCanvas) {
  const before = cv.imread(beforeCanvas);
  const current = cv.imread(currentCanvas);
  const beforeGray = new cv.Mat();
  const currentGray = new cv.Mat();
  const aligned = new cv.Mat();
  const diff = new cv.Mat();
  const mask = new cv.Mat();
  const output = current.clone();
  const keypointsA = new cv.KeyPointVector();
  const keypointsB = new cv.KeyPointVector();
  const descriptorsA = new cv.Mat();
  const descriptorsB = new cv.Mat();
  let matcher;
  let orb;
  try {
    cv.cvtColor(before, beforeGray, cv.COLOR_RGBA2GRAY);
    cv.cvtColor(current, currentGray, cv.COLOR_RGBA2GRAY);
    const sameSize = before.cols === current.cols && before.rows === current.rows;
    if (sameSize && cv.ORB && cv.BFMatcher) {
      orb = new cv.ORB(900);
      orb.detectAndCompute(beforeGray, new cv.Mat(), keypointsA, descriptorsA);
      orb.detectAndCompute(currentGray, new cv.Mat(), keypointsB, descriptorsB);
      if (!descriptorsA.empty() && !descriptorsB.empty()) {
        matcher = new cv.BFMatcher(cv.NORM_HAMMING, true);
        const matches = new cv.DMatchVector();
        matcher.match(descriptorsA, descriptorsB, matches);
        const pointsA = [];
        const pointsB = [];
        for (let i = 0; i < matches.size(); i += 1) {
          const match = matches.get(i);
          if (match.distance < 58) {
            pointsA.push(keypointsA.get(match.queryIdx).pt);
            pointsB.push(keypointsB.get(match.trainIdx).pt);
          }
        }
        if (pointsA.length >= 8) {
          const src = cv.matFromArray(pointsA.length, 1, cv.CV_32FC2, pointsA.flatMap((p) => [p.x, p.y]));
          const dst = cv.matFromArray(pointsB.length, 1, cv.CV_32FC2, pointsB.flatMap((p) => [p.x, p.y]));
          const transform = cv.findHomography(src, dst, cv.RANSAC, 4);
          if (!transform.empty()) cv.warpPerspective(before, aligned, transform, new cv.Size(current.cols, current.rows));
          else before.copyTo(aligned);
          src.delete(); dst.delete(); transform.delete(); matches.delete();
        } else before.copyTo(aligned);
      } else before.copyTo(aligned);
    } else {
      cv.resize(before, aligned, new cv.Size(current.cols, current.rows));
    }
    cv.cvtColor(aligned, beforeGray, cv.COLOR_RGBA2GRAY);
    cv.cvtColor(current, currentGray, cv.COLOR_RGBA2GRAY);
    cv.absdiff(beforeGray, currentGray, diff);
    cv.threshold(diff, mask, 28, 255, cv.THRESH_BINARY);
    const kernel = cv.Mat.ones(5, 5, cv.CV_8U);
    cv.morphologyEx(mask, mask, cv.MORPH_OPEN, kernel);
    const changed = cv.countNonZero(mask);
    const total = mask.rows * mask.cols;
    const color = new cv.Mat(current.rows, current.cols, current.type(), new cv.Scalar(255, 75, 65, 255));
    color.copyTo(output, mask);
    cv.addWeighted(output, 0.52, current, 0.48, 0, output);
    const overlay = document.createElement("canvas");
    cv.imshow(overlay, output);
    const maskCanvas = document.createElement("canvas");
    cv.imshow(maskCanvas, mask);
    kernel.delete(); color.delete();
    return { overlayUrl: overlay.toDataURL("image/jpeg", 0.86), maskUrl: maskCanvas.toDataURL("image/png"), changedPercent: total ? (changed / total) * 100 : 0, method: "OpenCV.js · ORB alignment + pixel difference" };
  } finally {
    [before, current, beforeGray, currentGray, aligned, diff, mask, output, keypointsA, keypointsB, descriptorsA, descriptorsB, matcher, orb].forEach((item) => item?.delete?.());
  }
}

export async function compareProjectPhotos(beforeFile, currentFile) {
  const cv = await loadOpenCv();
  const [beforeLoaded, currentLoaded] = await Promise.all([readImage(beforeFile), readImage(currentFile)]);
  try {
    const beforeCanvas = imageCanvas(beforeLoaded.image);
    const currentCanvas = imageCanvas(currentLoaded.image);
    const beforeModelCanvas = imageCanvas(beforeLoaded.image, 512);
    const currentModelCanvas = imageCanvas(currentLoaded.image, 512);
    const before = beforeModelCanvas.toDataURL("image/jpeg", 0.78).split(",")[1];
    const current = currentModelCanvas.toDataURL("image/jpeg", 0.78).split(",")[1];
    return { ...cvCompare(cv, beforeCanvas, currentCanvas), beforeImage: before, currentImage: current };
  } finally {
    URL.revokeObjectURL(beforeLoaded.url);
    URL.revokeObjectURL(currentLoaded.url);
  }
}

async function loadBrowserAgent(onProgress) {
  if (agentModelPromise) return agentModelPromise;
  agentModelPromise = (async () => {
    const { AutoProcessor, AutoModelForImageTextToText } = await import("@huggingface/transformers");
    const options = { progress_callback: onProgress };
    const processor = await AutoProcessor.from_pretrained(MODEL, options);
    let model;
    if (navigator.gpu) {
      try {
        model = await AutoModelForImageTextToText.from_pretrained(MODEL, { ...options, dtype: "q4", device: "webgpu" });
      } catch {
        model = await AutoModelForImageTextToText.from_pretrained(MODEL, { ...options, dtype: "q4", device: "wasm" });
      }
    } else {
      model = await AutoModelForImageTextToText.from_pretrained(MODEL, { ...options, dtype: "q4", device: "wasm" });
    }
    return { processor, model };
  })().catch((error) => {
    agentModelPromise = null;
    throw new Error(`Could not load the browser vision model. Check your connection and available browser memory, then retry. ${error.message || ""}`);
  });
  return agentModelPromise;
}

function dataUrlToBlob(dataUrl) {
  const [metadata, data] = dataUrl.split(",");
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: metadata.match(/data:(.*?);/)?.[1] || "image/jpeg" });
}

async function blankRawImage(RawImage) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, 64, 64);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  return RawImage.fromBlob(blob);
}

async function askLocalAgent({ role, prompt, images = [], onProgress, responseFormat = "json", maxNewTokens = 180 }) {
  const { processor, model } = await loadBrowserAgent(onProgress);
  onProgress?.({ status: "running", role });
  const { RawImage } = await import("@huggingface/transformers");
  const rawImages = images.length
    ? await Promise.all(images.map((image) => RawImage.fromBlob(dataUrlToBlob(`data:image/jpeg;base64,${image}`))))
    : [await blankRawImage(RawImage)];
  for (const image of rawImages) {
    const scale = Math.min(1, 512 / Math.max(image.width, image.height));
    if (scale < 1) await image.resize(Math.round(image.width * scale), Math.round(image.height * scale));
  }
  const systemInstruction = role === "Project Checklist Planner"
    ? "You write precise, goal-specific project checklists. The user's goal defines the entire scope. Identify its action, objects, and destination or outcome. Every step must directly help complete that exact task and name its relevant object. Keep steps sequential, concrete, observable, and concise. Never broaden the task, invent a different project, or use generic planning filler such as defining success, gathering unspecified materials, doing a first visible part, reviewing progress, or capturing results. Include only necessary task-specific preparation and a relevant final check."
    : `You are the ${role} in ProjectLens, a cautious project-progress agent. Be concise and evidence-based; never claim certainty beyond the visual evidence.`;
  const messages = [
    { role: "system", content: systemInstruction },
    {
      role: "user",
      content: [...rawImages.map(() => ({ type: "image" })), {
        type: "text",
        text: `${prompt}\n${responseFormat === "lines" ? "Reply with one numbered checklist step per line. No JSON, introduction, or commentary." : "Return only valid JSON. Do not use markdown fences."}`,
      }],
    },
  ];
  const formatted = processor.apply_chat_template(messages, { add_generation_prompt: true });
  const inputs = await processor(formatted, rawImages);
  const output = await model.generate({ ...inputs, max_new_tokens: maxNewTokens, do_sample: false });
  const generatedTokens = output.slice(null, [inputs.input_ids.dims[1], output.dims[1]]);
  const text = processor.batch_decode(generatedTokens, { skip_special_tokens: true })[0]?.trim() || "";
  if (responseFormat === "lines") return text;
  const jsonStart = text.indexOf("{");
  const jsonEnd = text.lastIndexOf("}");
  if (jsonStart < 0 || jsonEnd <= jsonStart) throw new Error(`${role} did not return readable JSON. Try again or shorten the project goal.`);
  try { return JSON.parse(text.slice(jsonStart, jsonEnd + 1)); }
  catch { throw new Error(`${role} returned malformed JSON. Try the analysis again.`); }
}

export async function runProjectAgent({ comparison, goal, checklist, onProgress }) {
  const visual = await askLocalAgent({
    role: "ProjectLens Orchestrator",
    images: [comparison.beforeImage, comparison.currentImage],
    onProgress,
    maxNewTokens: 120,
    prompt: `Project goal: ${goal}\nChecklist:\n${checklist.map((item, i) => `${i + 1}. [${item.done ? "done" : "open"}] ${item.text}`).join("\n")}\nOpenCV aligned the photos and marked ${comparison.changedPercent.toFixed(1)}% of pixels as changed. Compare the start and current photos carefully. Return one compact JSON object with: observedChanges (array, maximum 3 short details); likelyChecklistIndexes (array of at most 3 valid 1-based numbers, only for steps clearly supported by visible evidence); uncertainty (one short sentence); evidenceSummary (one cautious sentence); safetyNote (short string or empty). Do not propose a next step or repeat the checklist. If uncertain, use an empty index array. The user must confirm every suggested completion.`,
  });
  const candidates = Array.isArray(visual.likelyChecklistIndexes) ? visual.likelyChecklistIndexes : [];
  const suggestedCompletions = [...new Set(candidates.map(Number))]
    .filter((index) => Number.isInteger(index) && index > 0 && index <= checklist.length && !checklist[index - 1].done);
  const verifier = {
    evidenceSummary: visual.evidenceSummary || (visual.observedChanges || []).join(" ") || "The visual evidence was inconclusive.",
    suggestedCompletions,
    confirmationQuestion: suggestedCompletions.length ? "Confirm these steps only if the photos show they are complete." : "",
  };
  const nextItem = checklist.find((item, index) => !item.done && !suggestedCompletions.includes(index + 1))
    || checklist.find((item) => !item.done);
  const planner = {
    nextStep: nextItem?.text || "All checklist steps are confirmed complete.",
    safetyNote: visual.safetyNote || "",
  };
  return { visual, verifier, planner };
}

export async function generateProjectChecklist(goal, onProgress) {
  const response = await askLocalAgent({
    role: "Project Checklist Planner",
    onProgress,
    responseFormat: "lines",
    maxNewTokens: 120,
    prompt: `GOAL: “${goal}”\n\nWrite 5 or 6 short, ordered actions that complete this exact goal. First identify its main action, the specific object(s), and the destination or intended result. Every line must move that named task forward, and the steps must be observable in photos. Include only preparation that is specifically useful for this task, then the actual work, then a task-specific final check. Do not change “put books in a bookshelf” into building a bookshelf.\n\nNever use generic filler such as “define what done looks like,” “gather materials,” “complete the first visible part,” “review progress,” “finish remaining work,” or “capture the result.” Do not repeat or paraphrase the goal as a step. Do not add unrelated tasks.\n\nExample for the goal “Put books in bookshelf”:\n1. Clear the shelves and remove items that do not belong there.\n2. Sort the books by size, subject, or reading order.\n3. Place the largest and heaviest books on lower shelves.\n4. Stand the remaining books upright with their spines facing out.\n5. Add bookends where short rows need support.\n6. Check each book fits and remains easy to reach.\n\nNow generate steps for the user's goal above, not the example. Keep each step under 14 words. Avoid hazardous or specialized instructions.`,
  });
  let parsedSteps = [];
  try {
    const parsed = JSON.parse(response.replace(/```(?:json)?|```/gi, "").trim());
    parsedSteps = Array.isArray(parsed) ? parsed : parsed.steps || [];
  } catch { /* The line parser below also accepts plain model output. */ }
  let cleaned = (parsedSteps.length ? parsedSteps.map(String) : response
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```(?:json)?/gi, ""))
    .split(/\n+/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").replace(/^\s*["']|["',]\s*$/g, "").trim())
    .filter((line) => line.length >= 6 && !/^(here (are|is)|checklist:?|steps?:?)\b/i.test(line))
    .slice(0, 8));
  const genericFiller = /define what done looks like|gather the materials|complete the first visible part|review your progress against the goal|finish the remaining work|capture the result/i;
  if (cleaned.length < 2 || cleaned.filter((step) => genericFiller.test(step)).length >= 2) {
    const normalizedGoal = goal.toLowerCase();
    if (/\bbooks?\b/.test(normalizedGoal) && /\b(book ?shelf|bookcase|shelves)\b/.test(normalizedGoal)) {
      cleaned = [
        "Clear the shelves and remove items that do not belong there.",
        "Sort the books by size, subject, or reading order.",
        "Place the largest and heaviest books on lower shelves.",
        "Stand the remaining books upright with their spines facing out.",
        "Add bookends where short rows need support.",
        "Check each book fits and remains easy to reach.",
      ];
    } else {
      throw new Error("The model returned generic steps instead of steps for this goal. Make the goal more specific and try again.");
    }
  }
  return cleaned.map((text) => ({ text, done: false }));
}

export const PROJECTLENS_MODEL = MODEL;
