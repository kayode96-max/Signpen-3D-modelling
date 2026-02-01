/**
 * Signature Popup Modal
 * Manages the popup interface for drawing signatures
 */

export class SignaturePopup {
  constructor() {
    this.popup = null;
    this.canvas = null;
    this.ctx = null;
    this.isDrawing = false;
    this.lastX = 0;
    this.lastY = 0;
    this.onSaveCallback = null;
    this.onCancelCallback = null;
    
    this.createPopup();
    this.setupEventListeners();
  }

  createPopup() {
    // Create popup container
    this.popup = document.createElement('div');
    this.popup.id = 'signaturePopup';
    this.popup.className = 'signature-popup hidden';
    
    this.popup.innerHTML = `
      <div class="popup-content">
        <div class="popup-header">
          <h3>✍️ Sign Here</h3>
          <button class="close-btn" id="popupCloseBtn">&times;</button>
        </div>
        <div class="popup-body">
          <canvas id="signatureCanvas" width="600" height="300"></canvas>
          <div class="popup-tools">
            <label>
              Pen Size: 
              <input type="range" id="penSize" min="1" max="20" value="3" />
              <span id="penSizeValue">3</span>px
            </label>
            <label>
              Color: 
              <input type="color" id="penColor" value="#000000" />
            </label>
          </div>
        </div>
        <div class="popup-footer">
          <button class="btn btn-secondary" id="clearSignatureBtn">Clear</button>
          <button class="btn btn-secondary" id="cancelSignatureBtn">Cancel</button>
          <button class="btn btn-primary" id="saveSignatureBtn">Save Signature</button>
        </div>
      </div>
      <div class="popup-overlay"></div>
    `;
    
    document.body.appendChild(this.popup);
    
    // Get canvas reference
    this.canvas = document.getElementById('signatureCanvas');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: false });
    
    // Set canvas background to transparent
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  setupEventListeners() {
    // Drawing events
    this.canvas.addEventListener('mousedown', (e) => this.startDrawing(e));
    this.canvas.addEventListener('mousemove', (e) => this.draw(e));
    this.canvas.addEventListener('mouseup', () => this.stopDrawing());
    this.canvas.addEventListener('mouseout', () => this.stopDrawing());
    
    // Touch events for mobile
    this.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      const mouseEvent = new MouseEvent('mousedown', {
        clientX: touch.clientX,
        clientY: touch.clientY
      });
      this.canvas.dispatchEvent(mouseEvent);
    });
    
    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      const mouseEvent = new MouseEvent('mousemove', {
        clientX: touch.clientX,
        clientY: touch.clientY
      });
      this.canvas.dispatchEvent(mouseEvent);
    });
    
    this.canvas.addEventListener('touchend', (e) => {
      e.preventDefault();
      this.stopDrawing();
    });
    
    // Button events
    document.getElementById('saveSignatureBtn').addEventListener('click', () => {
      this.save();
    });
    
    document.getElementById('cancelSignatureBtn').addEventListener('click', () => {
      this.cancel();
    });
    
    document.getElementById('clearSignatureBtn').addEventListener('click', () => {
      this.clear();
    });
    
    document.getElementById('popupCloseBtn').addEventListener('click', () => {
      this.cancel();
    });
    
    // Overlay click to close
    this.popup.querySelector('.popup-overlay').addEventListener('click', () => {
      this.cancel();
    });
    
    // Pen size slider
    document.getElementById('penSize').addEventListener('input', (e) => {
      document.getElementById('penSizeValue').textContent = e.target.value;
    });
    
    // Prevent popup close on content click
    this.popup.querySelector('.popup-content').addEventListener('click', (e) => {
      e.stopPropagation();
    });
  }

  startDrawing(e) {
    this.isDrawing = true;
    const rect = this.canvas.getBoundingClientRect();
    this.lastX = e.clientX - rect.left;
    this.lastY = e.clientY - rect.top;
  }

  draw(e) {
    if (!this.isDrawing) return;
    
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const penSize = document.getElementById('penSize').value;
    const penColor = document.getElementById('penColor').value;
    
    this.ctx.beginPath();
    this.ctx.strokeStyle = penColor;
    this.ctx.lineWidth = penSize;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.ctx.moveTo(this.lastX, this.lastY);
    this.ctx.lineTo(x, y);
    this.ctx.stroke();
    
    this.lastX = x;
    this.lastY = y;
  }

  stopDrawing() {
    this.isDrawing = false;
  }

  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  show(uvPosition = null) {
    this.clear();
    this.popup.classList.remove('hidden');
    this.currentUV = uvPosition;
  }

  hide() {
    this.popup.classList.add('hidden');
    this.currentUV = null;
  }

  save() {
    if (this.onSaveCallback) {
      // Check if canvas is empty
      const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
      const data = imageData.data;
      let isEmpty = true;
      
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] !== 0) { // Check alpha channel
          isEmpty = false;
          break;
        }
      }
      
      if (isEmpty) {
        alert('Please draw your signature first!');
        return;
      }
      
      this.onSaveCallback(this.canvas, this.currentUV);
    }
    this.hide();
  }

  cancel() {
    if (this.onCancelCallback) {
      this.onCancelCallback();
    }
    this.hide();
  }

  onSave(callback) {
    this.onSaveCallback = callback;
  }

  onCancel(callback) {
    this.onCancelCallback = callback;
  }

  // Create a trimmed version of the signature (remove excess transparent space)
  getTrimmedCanvas() {
    const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
    const data = imageData.data;
    
    let minX = this.canvas.width;
    let minY = this.canvas.height;
    let maxX = 0;
    let maxY = 0;
    
    // Find bounding box
    for (let y = 0; y < this.canvas.height; y++) {
      for (let x = 0; x < this.canvas.width; x++) {
        const index = (y * this.canvas.width + x) * 4;
        if (data[index + 3] > 0) { // Non-transparent pixel
          minX = Math.min(minX, x);
          minY = Math.min(minY, y);
          maxX = Math.max(maxX, x);
          maxY = Math.max(maxY, y);
        }
      }
    }
    
    // Add padding
    const padding = 10;
    minX = Math.max(0, minX - padding);
    minY = Math.max(0, minY - padding);
    maxX = Math.min(this.canvas.width, maxX + padding);
    maxY = Math.min(this.canvas.height, maxY + padding);
    
    const width = maxX - minX;
    const height = maxY - minY;
    
    // Create trimmed canvas
    const trimmedCanvas = document.createElement('canvas');
    trimmedCanvas.width = width;
    trimmedCanvas.height = height;
    const trimmedCtx = trimmedCanvas.getContext('2d');
    
    trimmedCtx.drawImage(
      this.canvas,
      minX, minY, width, height,
      0, 0, width, height
    );
    
    return trimmedCanvas;
  }
}
