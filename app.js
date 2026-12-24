// app.js: connects the page to ai.js (needs ai.js loaded first)
const BINS = {
  cardboard: { bin: "Paper bin",  tip: "Flatten it. Only if clean and dry." },
  paper:     { bin: "Paper bin",  tip: "Only if clean and dry." },
  metal:     { bin: "Cans bin",   tip: "Empty and rinse cans." },
  plastic:   { bin: "Plastic bin", tip: "Empty and rinse it first." },
  glass:     { bin: "Normal bin", tip: "No glass bin on campus. Wrap broken glass safely." },
  trash:     { bin: "Normal bin", tip: "Put it in general waste." }
};
const $ = id => document.getElementById(id);
let previewImg = null;

// used by both inputs: "Choose a photo" and "Take a photo"
function showPhoto(e) {
  const file = e.target.files[0];
  if (!file) return;
  // clear the other input so only the photo in use shows a file name
  const otherId = e.target.id === "photo-input" ? "camera-input" : "photo-input";
  $(otherId).value = "";
  const img = new Image();
  img.onload = () => {
    previewImg = img;
    img.style.maxWidth = "100%";
    $("preview-box").replaceChildren(img);
  };
  img.src = URL.createObjectURL(file);
}

$("photo-input").addEventListener("change", showPhoto);
$("camera-input").addEventListener("change", showPhoto);

$("scan-button").addEventListener("click", async () => {
  if (!previewImg) { alert("Please choose a photo first."); return; }
  $("result-category").textContent = "Scanning...";
  try {
    const r = await classifyImage(previewImg);
    $("result-confidence").textContent = Math.round(r.confidence * 100) + "%";
    if (r.unsure) {
      $("result-category").textContent = "Not sure, try another photo.";
      $("result-bin").textContent = "-";
      $("result-tip").textContent = "-";
    } else {
      $("result-category").textContent = r.category;
      $("result-bin").textContent = BINS[r.category].bin;
      $("result-tip").textContent = BINS[r.category].tip;
    }
  } catch (err) {
    console.error(err);
    $("result-category").textContent = "Error: could not run the model.";
  }
});
