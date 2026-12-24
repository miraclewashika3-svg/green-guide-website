// ai.js — AI side of Green Guide (loads the ONNX model and classifies a photo)
// Needs this line in index.html BEFORE ai.js and app.js:
// <script src="https://cdn.jsdelivr.net/npm/onnxruntime-web/dist/ort.min.js"></script>

const MODEL_PATH = "green_guide.onnx";
const IMAGE_SIZE = 224;
const LABELS = ["cardboard", "glass", "metal", "paper", "plastic", "trash"];
const MEAN = [0.485, 0.456, 0.406];
const STD  = [0.229, 0.224, 0.225];
const UNSURE_THRESHOLD = 0.5;

let session = null;

async function loadModel() {
  if (!session) {
    session = await ort.InferenceSession.create(MODEL_PATH);
  }
  return session;
}

function imageToTensor(img) {
  const canvas = document.createElement("canvas");
  canvas.width = IMAGE_SIZE;
  canvas.height = IMAGE_SIZE;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, IMAGE_SIZE, IMAGE_SIZE);
  const pixels = ctx.getImageData(0, 0, IMAGE_SIZE, IMAGE_SIZE).data;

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

function softmax(logits) {
  const max = Math.max(...logits);
  const exps = logits.map(v => Math.exp(v - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map(v => v / sum);
}

// Returns { category: "plastic", confidence: 0.87, unsure: false }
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

window.classifyImage = classifyImage;
window.loadModel = loadModel;
