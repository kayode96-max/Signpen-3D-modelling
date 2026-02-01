/**
 * Text Popup Modal
 * Manages the popup interface for adding text to the shirt
 */

export class TextPopup {
  constructor() {
    this.popup = null;
    this.onSaveCallback = null;
    this.onCancelCallback = null;
    
    this.createPopup();
    this.setupEventListeners();
  }

  createPopup() {
    // Create popup container
    this.popup = document.createElement('div');
    this.popup.id = 'textPopup';
    this.popup.className = 'text-popup hidden';
    
    this.popup.innerHTML = `
      <div class="popup-content">
        <div class="popup-header">
          <h3>✏️ Add Text</h3>
          <button class="close-btn" id="textCloseBtn">&times;</button>
        </div>
        <div class="popup-body">
          <div class="form-group">
            <label for="textInput">Text:</label>
            <input type="text" id="textInput" placeholder="Enter text here" maxlength="50" />
          </div>
          
          <div class="form-row">
            <div class="form-group">
              <label for="textSize">Font Size:</label>
              <input type="range" id="textSize" min="20" max="200" value="60" />
              <span id="textSizeValue">60</span>px
            </div>
            
            <div class="form-group">
              <label for="textColor">Color:</label>
              <input type="color" id="textColor" value="#000000" />
            </div>
          </div>
          
          <div class="form-row">
            <div class="form-group">
              <label for="fontFamily">Font:</label>
              <select id="fontFamily">
                <option value="Arial">Arial</option>
                <option value="Helvetica">Helvetica</option>
                <option value="Times New Roman">Times New Roman</option>
                <option value="Courier New">Courier New</option>
                <option value="Georgia">Georgia</option>
                <option value="Verdana">Verdana</option>
              </select>
            </div>
            
            <div class="form-group">
              <label for="fontWeight">Weight:</label>
              <select id="fontWeight">
                <option value="normal">Normal</option>
                <option value="bold">Bold</option>
                <option value="900">Extra Bold</option>
              </select>
            </div>
          </div>

          <div class="text-preview">
            <canvas id="textPreviewCanvas" width="400" height="100"></canvas>
          </div>
        </div>
        <div class="popup-footer">
          <button class="btn btn-secondary" id="cancelTextBtn">Cancel</button>
          <button class="btn btn-primary" id="saveTextBtn">Add to Shirt</button>
        </div>
      </div>
      <div class="popup-overlay"></div>
    `;
    
    document.body.appendChild(this.popup);
    
    // Get references
    this.textInput = document.getElementById('textInput');
    this.textSize = document.getElementById('textSize');
    this.textSizeValue = document.getElementById('textSizeValue');
    this.textColor = document.getElementById('textColor');
    this.fontFamily = document.getElementById('fontFamily');
    this.fontWeight = document.getElementById('fontWeight');
    this.previewCanvas = document.getElementById('textPreviewCanvas');
    this.previewCtx = this.previewCanvas.getContext('2d');
    
    // Event listeners for live preview
    this.textInput.addEventListener('input', () => this.updatePreview());
    this.textSize.addEventListener('input', () => {
      this.textSizeValue.textContent = this.textSize.value;
      this.updatePreview();
    });
    this.textColor.addEventListener('change', () => this.updatePreview());
    this.fontFamily.addEventListener('change', () => this.updatePreview());
    this.fontWeight.addEventListener('change', () => this.updatePreview());
    
    // Button listeners
    document.getElementById('saveTextBtn').addEventListener('click', () => this.save());
    document.getElementById('cancelTextBtn').addEventListener('click', () => this.cancel());
    document.getElementById('textCloseBtn').addEventListener('click', () => this.cancel());
    
    // Close on overlay click
    this.popup.addEventListener('click', (e) => {
      if (e.target === this.popup.querySelector('.popup-overlay')) {
        this.cancel();
      }
    });
  }

  setupEventListeners() {
    // Already setup in createPopup
  }

  updatePreview() {
    const text = this.textInput.value || 'Preview';
    const size = this.textSize.value;
    const color = this.textColor.value;
    const family = this.fontFamily.value;
    const weight = this.fontWeight.value;
    
    // Clear preview
    this.previewCtx.fillStyle = '#f0f0f0';
    this.previewCtx.fillRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);
    
    // Draw preview text
    this.previewCtx.fillStyle = color;
    this.previewCtx.font = `${weight} ${size}px ${family}`;
    this.previewCtx.textAlign = 'center';
    this.previewCtx.textBaseline = 'middle';
    this.previewCtx.fillText(text, this.previewCanvas.width / 2, this.previewCanvas.height / 2);
  }

  show(callback = null) {
    this.onSaveCallback = callback;
    this.popup.classList.remove('hidden');
    this.textInput.focus();
    this.updatePreview();
  }

  hide() {
    this.popup.classList.add('hidden');
    this.textInput.value = '';
    this.textSize.value = '60';
    this.textSizeValue.textContent = '60';
    this.textColor.value = '#000000';
    this.fontFamily.value = 'Arial';
    this.fontWeight.value = 'normal';
  }

  save() {
    const text = this.textInput.value.trim();
    
    if (!text) {
      alert('Please enter some text');
      return;
    }
    
    const textData = {
      text: text,
      size: parseInt(this.textSize.value),
      color: this.textColor.value,
      family: this.fontFamily.value,
      weight: this.fontWeight.value
    };
    
    const textCanvas = this.createTextCanvas(textData);
    
    if (this.onSaveCallback) {
      this.onSaveCallback(textCanvas, textData);
    }
    
    this.hide();
  }

  cancel() {
    this.hide();
    if (this.onCancelCallback) {
      this.onCancelCallback();
    }
  }

  onSave(callback) {
    this.onSaveCallback = callback;
  }

  onCancel(callback) {
    this.onCancelCallback = callback;
  }

  createTextCanvas(textData) {
    // Create a canvas for the text
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    // Set canvas size based on text
    const fontSize = textData.size;
    const font = `${textData.weight} ${fontSize}px ${textData.family}`;
    ctx.font = font;
    
    const textMetrics = ctx.measureText(textData.text);
    const textWidth = textMetrics.width + 40; // Add padding
    const textHeight = fontSize + 40;
    
    canvas.width = textWidth;
    canvas.height = textHeight;
    
    // Draw on canvas
    ctx.font = font;
    ctx.fillStyle = textData.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(textData.text, canvas.width / 2, canvas.height / 2);
    
    return canvas;
  }
}
