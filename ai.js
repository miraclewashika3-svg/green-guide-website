// ai.js — AI side of Green Guide (loads the ONNX model and classifies a photo)
// Needs this line in index.html BEFORE ai.js and app.js:
// <script src="https://cdn.jsdelivr.net/npm/onnxruntime-web/dist/ort.min.js"></script>

// ---- Settings (confirm these with Mohammed) ----
const MODEL_PATH = "model/green_guide.onnx";
const IMAGE_SIZE = 224;                       // model input is 224 x 224
// Category order MUST match the order the model was trained with.
const LABELS = ["cardboard", "paper", "metal", "plastic", "glass", "trash"];
// Normalisation used in training (standard ImageNet values by default)
const MEAN = [0.485, 0.456, 0.406];
const STD  = [0.229, 0.224, 0.225];
const UNSURE_THRESHOLD = 0.70;                // below this = "unsure"

let session = null;

// 1. Load the model once
async function loadModel() {
  if (!session) {
    session = await ort.InferenceSession.create(MODEL_PATH);
  }
  return session;
}

// 2. Turn an <img> into the numbers the model expects: [1, 3, 224, 224]
function imageToTensor(img) {
  const canvas = document.createElement("canvas");
  canvas.width = IMAGE_SIZE;
  canvas.height = IMAGE_SIZE;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, IMAGE_SIZE, IMAGE_SIZE);
  const pixels = ctx.getImageData(0, 0, IMAGE_SIZE, IMAGE_SIZE).data; // RGBA

  const size = IMAGE_SIZE * IMAGE_SIZE;
  const data = new Float32Array(3 * size);
  for (let i = 0; i < size; i++) {
    for (let c = 0; c < 3; c++) {
      const value = pixels[i * 4 + c] / 255;
      data[c * size + i] = (value - MEAN[c]) / STD[c];
    }
  }
  return new ort.Tensor("float32", data, [1, 3, IMAGE_SIZE, IMAGE_SIZE]);
}

// 3. Convert raw scores (logits) into probabilities
function softmax(logits) {
  const max = Math.max(...logits);
  const exps = logits.map(v => Math.exp(v - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map(v => v / sum);
}

// 4. Main function Ola's code calls: give it an <img>, get the answer back
//    Returns { category: "plastic", confidence: 0.87, unsure: false }
async function classifyImage(img) {
  const model = await loadModel();
  const input = imageToTensor(img);
  const output = await model.run({ input: input });
  const probs = softmax(Array.from(output.logits.data));

  let best = 0;
  for (let i = 1; i < probs.length; i++) {
    if (probs[i] > probs[best]) best = i;
  }
  return {
    category: LABELS[best],
    confidence: probs[best],
    unsure: probs[best] < UNSURE_THRESHOLD
  };
}

// Make it available to app.js
window.classifyImage = classifyImage;
window.loadModel = loadModel;
