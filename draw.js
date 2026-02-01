const drawCanvas = document.getElementById("drawCanvas");
const ctx = drawCanvas.getContext("2d");

let drawing = false;

drawCanvas.addEventListener("mousedown", () => drawing = true);
drawCanvas.addEventListener("mouseup", () => drawing = false);
drawCanvas.addEventListener("mouseleave", () => drawing = false);

drawCanvas.addEventListener("mousemove", draw);

function draw(e) {
  if (!drawing) return;

  const rect = drawCanvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.strokeStyle = "black";

  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y);
}

// Clear button
document.getElementById("clearBtn").onclick = () => {
  ctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
};

// Download signature
document.getElementById("downloadBtn").onclick = () => {
  const link = document.createElement("a");
  link.download = "signed-shirt.png";
  link.href = drawCanvas.toDataURL();
  link.click();
};
