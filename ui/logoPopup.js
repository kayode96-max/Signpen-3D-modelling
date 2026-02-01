/**
 * Logo Popup Modal
 * Manages the popup interface for uploading logos
 */

export class LogoPopup {
  constructor() {
    this.popup = null;
    this.onSaveCallback = null;
    this.onCancelCallback = null;
    this.logoImage = null;
    
    this.createPopup();
    this.setupEventListeners();
  }

  createPopup() {
    // Create popup container
    this.popup = document.createElement('div');
    this.popup.id = 'logoPopup';
    this.popup.className = 'logo-popup hidden';
    
    this.popup.innerHTML = `
      <div class="popup-content">
        <div class="popup-header">
          <h3>🎯 Add Logo</h3>
          <button class="close-btn" id="logoCloseBtn">&times;</button>
        </div>
        <div class="popup-body">
          <div class="form-group">
            <label for="logoUpload">Upload Logo:</label>
            <input type="file" id="logoUpload" accept="image/*" />
            <small>PNG, JPG, or GIF - Transparent backgrounds recommended</small>
          </div>
          
          <div class="form-row">
            <div class="form-group">
              <label for="logoScale">Size:</label>
              <input type="range" id="logoScale" min="20" max="200" value="100" />
              <span id="logoScaleValue">100</span>%
            </div>
          </div>

          <div class="logo-preview">
            <div id="logoPreviewArea" class="logo-preview-area">
              <p>Logo preview will appear here</p>
            </div>
          </div>
        </div>
        <div class="popup-footer">
          <button class="btn btn-secondary" id="cancelLogoBtn">Cancel</button>
          <button class="btn btn-primary" id="saveLogoBtn">Add to Chest</button>
        </div>
      </div>
      <div class="popup-overlay"></div>
    `;
    
    document.body.appendChild(this.popup);
    
    // Get references
    this.logoUpload = document.getElementById('logoUpload');
    this.logoScale = document.getElementById('logoScale');
    this.logoScaleValue = document.getElementById('logoScaleValue');
    this.previewArea = document.getElementById('logoPreviewArea');
    
    // Event listeners
    this.logoUpload.addEventListener('change', (e) => this.handleLogoUpload(e));
    this.logoScale.addEventListener('input', () => {
      this.logoScaleValue.textContent = this.logoScale.value;
      this.updatePreview();
    });
    
    // Button listeners
    document.getElementById('saveLogoBtn').addEventListener('click', () => this.save());
    document.getElementById('cancelLogoBtn').addEventListener('click', () => this.cancel());
    document.getElementById('logoCloseBtn').addEventListener('click', () => this.cancel());
    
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

  handleLogoUpload(e) {
    const file = e.target.files[0];
    
    if (!file) {
      return;
    }
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }
    
    // Read file as data URL
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        this.logoImage = img;
        this.updatePreview();
      };
      img.onerror = () => {
        alert('Failed to load image');
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  }

  updatePreview() {
    if (!this.logoImage) {
      this.previewArea.innerHTML = '<p>Logo preview will appear here</p>';
      return;
    }
    
    const scale = parseInt(this.logoScale.value) / 100;
    const maxSize = 200;
    const width = Math.min(this.logoImage.width * scale, maxSize);
    const height = Math.min(this.logoImage.height * scale, maxSize);
    
    this.previewArea.innerHTML = '';
    const imgElement = document.createElement('img');
    imgElement.src = this.logoImage.src;
    imgElement.style.width = width + 'px';
    imgElement.style.height = height + 'px';
    imgElement.style.objectFit = 'contain';
    
    this.previewArea.appendChild(imgElement);
  }

  show(callback = null) {
    this.onSaveCallback = callback;
    this.popup.classList.remove('hidden');
    this.logoUpload.focus();
  }

  hide() {
    this.popup.classList.add('hidden');
    this.logoUpload.value = '';
    this.logoImage = null;
    this.logoScale.value = '100';
    this.logoScaleValue.textContent = '100';
    this.previewArea.innerHTML = '<p>Logo preview will appear here</p>';
  }

  save() {
    if (!this.logoImage) {
      alert('Please upload a logo first');
      return;
    }
    
    const logoData = {
      scale: parseInt(this.logoScale.value) / 100,
      width: this.logoImage.width,
      height: this.logoImage.height
    };
    
    const logoCanvas = this.createLogoCanvas(this.logoImage, logoData);
    
    if (this.onSaveCallback) {
      this.onSaveCallback(logoCanvas, logoData);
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

  createLogoCanvas(img, logoData) {
    // Create a canvas for the logo
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    const scaledWidth = img.width * logoData.scale;
    const scaledHeight = img.height * logoData.scale;
    
    canvas.width = scaledWidth;
    canvas.height = scaledHeight;
    
    // Draw image on canvas
    ctx.drawImage(img, 0, 0, scaledWidth, scaledHeight);
    
    return canvas;
  }
}
