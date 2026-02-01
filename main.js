/**
 * SignPen 3D - Main Application
 * Interactive 3D T-shirt signature application
 */

import { SceneManager } from './core/scene.js';
import { ModelManager } from './core/model.js';
import { RaycastManager } from './core/raycast.js';
import { TextureManager } from './core/textureManager.js';
import { SignaturePopup } from './ui/popup.js';
import { TextPopup } from './ui/textPopup.js';
import { LogoPopup } from './ui/logoPopup.js';
import { InteractionManager } from './ui/interactionManager.js';

class SignPenApp {
  constructor() {
    this.canvas = document.getElementById('shirtCanvas');
    
    // Initialize managers
    this.sceneManager = new SceneManager(this.canvas);
    this.modelManager = new ModelManager(this.sceneManager.scene);
    this.raycastManager = new RaycastManager(
      this.sceneManager.camera,
      this.sceneManager.scene
    );
    this.textureManager = new TextureManager();
    this.signaturePopup = new SignaturePopup();
    this.textPopup = new TextPopup();
    this.logoPopup = new LogoPopup();
    this.interactionManager = null;
    
    this.currentClickedUV = null;
    
    this.init();
  }

  async init() {
    try {
      // Show loading message
      this.showLoading(true);
      
      // Load the 3D model
      console.log('Starting to load model...');
      const { shirtMesh, model } = await this.modelManager.load('model/tshirt.gltf');
      console.log('Model loaded, got shirt mesh:', shirtMesh);
      
      // Set the target mesh for raycasting
      this.raycastManager.setTargetMesh(shirtMesh);
      
      // Load original texture and set up composite texture
      await this.textureManager.loadOriginalTexture(shirtMesh.material);
      this.textureManager.applyToMaterial(shirtMesh.material);
      
      // Initialize interaction manager
      this.interactionManager = new InteractionManager(
        this.sceneManager,
        this.raycastManager,
        this.modelManager
      );
      
      // Setup event handlers
      this.setupEventHandlers();
      
      // Hide loading
      this.showLoading(false);
      
      // Start animation loop
      this.animate();
      
      // Start the grow animation
      this.modelManager.animateGrowth(1500);
      
      console.log('SignPen 3D initialized successfully!');
    } catch (error) {
      console.error('Failed to initialize SignPen:', error);
      console.error('Stack:', error.stack);
      this.showError(`Failed to load 3D model: ${error.message}`);
    }
  }

  setupEventHandlers() {
    // Handle clicks on the shirt
    this.raycastManager.onClick((intersection) => {
      console.log('Clicked on shirt!', intersection);
      
      if (intersection.uv) {
        this.currentClickedUV = intersection.uv.clone();
        
        // Show click marker
        this.interactionManager.showClickMarker(intersection.point);
        
        // Focus camera on clicked point (optional)
        // this.interactionManager.focusOnPoint(intersection.point);
        
        // Show signature popup
        this.signaturePopup.show(this.currentClickedUV);
      }
    });
    
    // Handle signature save
    this.signaturePopup.onSave((signatureCanvas, uv) => {
      console.log('Saving signature at UV:', uv);
      
      // Get trimmed signature canvas
      const trimmedCanvas = this.signaturePopup.getTrimmedCanvas();
      
      // Add signature to texture manager
      const signatureId = this.textureManager.addSignature(
        trimmedCanvas,
        uv,
        { 
          width: trimmedCanvas.width * 0.5, // Scale down for better fit
          height: trimmedCanvas.height * 0.5 
        }
      );
      
      if (signatureId) {
        console.log('Signature added with ID:', signatureId);
        // Show success message
        this.showToast('✓ Signature added successfully!');
      } else {
        console.warn('Could not add signature - area already signed');
        // Show error message
        this.showToast('⚠ This area already has a signature! Choose another spot.');
      }
    });

    // Handle text save
    this.textPopup.onSave((textCanvas, textData) => {
      console.log('Adding text:', textData.text);
      
      const textId = this.textureManager.addText(textCanvas, textData);
      
      if (textId) {
        this.showToast('✓ Text added to shirt!');
      }
    });

    // Handle logo save
    this.logoPopup.onSave((logoCanvas, logoData) => {
      console.log('Adding logo');
      
      const logoId = this.textureManager.addLogo(logoCanvas, logoData);
      
      if (logoId) {
        this.showToast('✓ Logo added to chest!');
      }
    });
    
    // Setup control buttons
    this.setupControls();
  }

  setupControls() {
    // Undo button
    const undoBtn = document.getElementById('undoBtn');
    if (undoBtn) {
      undoBtn.addEventListener('click', () => {
        // Try to undo in this order: last item added
        let removed = this.textureManager.undoLastLogo() || 
                     this.textureManager.undoLastText() || 
                     this.textureManager.undoLastSignature();
        if (removed) {
          this.showToast('✓ Last item removed');
        } else {
          this.showToast('Nothing to undo');
        }
      });
    }
    
    // Clear all button
    const clearAllBtn = document.getElementById('clearAllBtn');
    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', () => {
        if (confirm('Clear all signatures, text, and logos?')) {
          this.textureManager.clearAll();
          this.showToast('All items cleared');
        }
      });
    }

    // Add text button
    const addTextBtn = document.getElementById('addTextBtn');
    if (addTextBtn) {
      addTextBtn.addEventListener('click', () => {
        this.textPopup.show();
      });
    }

    // Add logo button
    const addLogoBtn = document.getElementById('addLogoBtn');
    if (addLogoBtn) {
      addLogoBtn.addEventListener('click', () => {
        this.logoPopup.show();
      });
    }
    
    // Download button
    const downloadBtn = document.getElementById('downloadBtn');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        this.downloadTexture();
      });
    }
    
    // Screenshot button
    const screenshotBtn = document.getElementById('screenshotBtn');
    if (screenshotBtn) {
      screenshotBtn.addEventListener('click', () => {
        this.takeScreenshot();
      });
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    
    this.sceneManager.update();
    this.sceneManager.render();
  }

  downloadTexture() {
    const dataURL = this.textureManager.exportAsImage();
    const link = document.createElement('a');
    link.download = 'signpen-texture.png';
    link.href = dataURL;
    link.click();
    this.showToast('Texture downloaded!');
  }

  takeScreenshot() {
    this.sceneManager.renderer.render(this.sceneManager.scene, this.sceneManager.camera);
    const dataURL = this.canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = 'signpen-screenshot.png';
    link.href = dataURL;
    link.click();
    this.showToast('Screenshot saved!');
  }

  showLoading(show) {
    const loader = document.getElementById('loader');
    if (loader) {
      loader.style.display = show ? 'flex' : 'none';
    }
  }

  showError(message) {
    const errorDiv = document.getElementById('error');
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.style.display = 'block';
    }
  }

  showToast(message) {
    // Create toast notification
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    
    // Show toast
    setTimeout(() => toast.classList.add('show'), 10);
    
    // Hide and remove toast
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 2000);
  }
}

// Initialize the application when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new SignPenApp();
  });
} else {
  new SignPenApp();
}
// Disable buttons if no drawing