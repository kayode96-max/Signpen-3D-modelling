/**
 * Texture Management System
 * Handles compositing of original shirt texture with multiple signature layers
 */

import * as THREE from 'three';

export class TextureManager {
  constructor() {
    this.originalTexture = null;
    this.compositeCanvas = null;
    this.compositeContext = null;
    this.compositeTexture = null;
    this.signatures = []; // Array of signature objects
    this.texts = []; // Array of text objects
    this.logos = []; // Array of logo objects
    this.signedAreas = []; // Track areas that have been signed
    this.textureWidth = 2048;
    this.textureHeight = 2048;
    this.signatureRadius = 150; // Minimum distance between signatures in pixels
    
    this.init();
  }

  init() {
    // Create composite canvas
    this.compositeCanvas = document.createElement('canvas');
    this.compositeCanvas.width = this.textureWidth;
    this.compositeCanvas.height = this.textureHeight;
    this.compositeContext = this.compositeCanvas.getContext('2d', { 
      willReadFrequently: false,
      alpha: true 
    });
    
    // Create composite texture
    this.compositeTexture = new THREE.CanvasTexture(this.compositeCanvas);
    this.compositeTexture.colorSpace = THREE.SRGBColorSpace;
    this.compositeTexture.anisotropy = 16;
  }

  // Load original texture from the model's material
  loadOriginalTexture(material) {
    return new Promise((resolve, reject) => {
      try {
        console.log('Loading original texture from material:', material);
        
        if (material && material.map) {
          this.originalTexture = material.map;
          console.log('Found texture map:', this.originalTexture);
          
          // Wait for texture to load
          if (this.originalTexture.image) {
            if (this.originalTexture.image.complete) {
              console.log('Texture already loaded, drawing it');
              this.drawOriginalTexture();
              resolve();
            } else if (this.originalTexture.image.addEventListener) {
              console.log('Waiting for texture to load...');
              this.originalTexture.image.addEventListener('load', () => {
                console.log('Texture loaded event fired');
                this.drawOriginalTexture();
                resolve();
              });
              // Add error handler
              this.originalTexture.image.addEventListener('error', (err) => {
                console.error('Failed to load texture image:', err);
                this.createWhiteBase();
                resolve(); // Still resolve so app can continue
              });
            } else {
              console.log('Texture image not ready, creating white base');
              this.createWhiteBase();
              resolve();
            }
          } else {
            console.log('No texture image found, creating white base');
            this.createWhiteBase();
            resolve();
          }
        } else {
          console.log('No material.map found, creating white base');
          this.createWhiteBase();
          resolve();
        }
      } catch (error) {
        console.error('Error loading texture:', error);
        this.createWhiteBase();
        resolve(); // Continue with white base
      }
    });
  }

  createWhiteBase() {
    this.compositeContext.fillStyle = '#ffffff';
    this.compositeContext.fillRect(0, 0, this.textureWidth, this.textureHeight);
    this.compositeTexture.needsUpdate = true;
  }

  drawOriginalTexture() {
    if (this.originalTexture && this.originalTexture.image) {
      this.compositeContext.drawImage(
        this.originalTexture.image,
        0, 0,
        this.textureWidth,
        this.textureHeight
      );
      this.compositeTexture.needsUpdate = true;
    }
  }

  // Check if an area has already been signed
  isAreaSigned(uv) {
    const pixelX = uv.x * this.textureWidth;
    const pixelY = (1 - uv.y) * this.textureHeight;
    
    // Check if this location is too close to any existing signature
    for (let existingSig of this.signatures) {
      const existingPixelX = existingSig.uv.x * this.textureWidth;
      const existingPixelY = (1 - existingSig.uv.y) * this.textureHeight;
      
      const distance = Math.sqrt(
        Math.pow(pixelX - existingPixelX, 2) + 
        Math.pow(pixelY - existingPixelY, 2)
      );
      
      // If too close to an existing signature, prevent new one
      if (distance < this.signatureRadius) {
        return true;
      }
    }
    
    return false;
  }

  // Add a signature at specific UV coordinates
  addSignature(signatureCanvas, uv, size = { width: 300, height: 150 }) {
    // Check if area is already signed
    if (this.isAreaSigned(uv)) {
      console.warn('Area already has a signature! Cannot place another one here.');
      return null; // Return null to indicate failure
    }
    
    const signature = {
      id: Date.now() + Math.random(),
      canvas: signatureCanvas,
      uv: uv.clone(),
      size: { ...size },
      rotation: 0,
      opacity: 1.0
    };
    
    this.signatures.push(signature);
    this.updateCompositeTexture();
    
    console.log('Signature added successfully at UV:', uv);
    return signature.id;
  }

  // Remove a signature by ID
  removeSignature(id) {
    this.signatures = this.signatures.filter(sig => sig.id !== id);
    this.updateCompositeTexture();
  }

  // Update signature properties
  updateSignature(id, properties) {
    const signature = this.signatures.find(sig => sig.id === id);
    if (signature) {
      Object.assign(signature, properties);
      this.updateCompositeTexture();
    }
  }

  // Redraw the entire composite texture
  updateCompositeTexture() {
    // Clear and redraw original texture
    this.compositeContext.clearRect(0, 0, this.textureWidth, this.textureHeight);
    this.drawOriginalTexture();
    
    // Draw all signatures
    this.signatures.forEach(signature => {
      this.drawSignature(signature);
    });
    
    // Draw all text
    this.texts.forEach(text => {
      this.drawText(text);
    });
    
    // Draw all logos
    this.logos.forEach(logo => {
      this.drawLogo(logo);
    });
    
    this.compositeTexture.needsUpdate = true;
  }

  // Draw a single signature on the composite canvas
  drawSignature(signature) {
    const ctx = this.compositeContext;
    
    // Convert UV to pixel coordinates
    const x = signature.uv.x * this.textureWidth;
    const y = (1 - signature.uv.y) * this.textureHeight; // Flip Y
    
    ctx.save();
    
    // Set opacity
    ctx.globalAlpha = signature.opacity;
    
    // Translate to signature position
    ctx.translate(x, y);
    
    // Apply rotation if any
    if (signature.rotation) {
      ctx.rotate(signature.rotation);
    }
    
    // Draw signature centered at the UV position
    ctx.drawImage(
      signature.canvas,
      -signature.size.width / 2,
      -signature.size.height / 2,
      signature.size.width,
      signature.size.height
    );
    
    ctx.restore();
  }

  // Add text to the middle of the shirt
  addText(textCanvas, textData, uv = null) {
    // Default to middle of shirt if no UV provided
    if (!uv) {
      uv = new THREE.Vector2(0.5, 0.5);
    }

    const text = {
      id: Date.now() + Math.random(),
      canvas: textCanvas,
      data: textData,
      uv: uv.clone(),
      size: { 
        width: textCanvas.width * 1.2, 
        height: textCanvas.height * 1.2 
      },
      rotation: 0,
      opacity: 1.0
    };
    
    this.texts.push(text);
    this.updateCompositeTexture();
    
    console.log('Text added successfully:', textData.text);
    return text.id;
  }

  // Draw a single text on the composite canvas
  drawText(text) {
    const ctx = this.compositeContext;
    
    // Convert UV to pixel coordinates
    const x = text.uv.x * this.textureWidth;
    const y = (1 - text.uv.y) * this.textureHeight; // Flip Y
    
    ctx.save();
    
    // Set opacity
    ctx.globalAlpha = text.opacity;
    
    // Translate to text position
    ctx.translate(x, y);
    
    // Apply rotation if any
    if (text.rotation) {
      ctx.rotate(text.rotation);
    }
    
    // Draw text centered at the UV position
    ctx.drawImage(
      text.canvas,
      -text.size.width / 2,
      -text.size.height / 2,
      text.size.width,
      text.size.height
    );
    
    ctx.restore();
  }

  // Add logo to the chest area
  addLogo(logoCanvas, logoData) {
    // Default position for chest (upper middle area of shirt)
    const chestUV = new THREE.Vector2(0.5, 0.7); // Slightly higher on the shirt

    const logo = {
      id: Date.now() + Math.random(),
      canvas: logoCanvas,
      data: logoData,
      uv: chestUV.clone(),
      size: { 
        width: logoCanvas.width * 2.5, // Scale up logos more
        height: logoCanvas.height * 2.5 
      },
      rotation: 0,
      opacity: 1.0
    };
    
    this.logos.push(logo);
    this.updateCompositeTexture();
    
    console.log('Logo added successfully');
    return logo.id;
  }

  // Draw a single logo on the composite canvas
  drawLogo(logo) {
    const ctx = this.compositeContext;
    
    // Convert UV to pixel coordinates
    const x = logo.uv.x * this.textureWidth;
    const y = (1 - logo.uv.y) * this.textureHeight; // Flip Y
    
    ctx.save();
    
    // Set opacity
    ctx.globalAlpha = logo.opacity;
    
    // Translate to logo position
    ctx.translate(x, y);
    
    // Apply rotation if any
    if (logo.rotation) {
      ctx.rotate(logo.rotation);
    }
    
    // Draw logo centered at the UV position
    ctx.drawImage(
      logo.canvas,
      -logo.size.width / 2,
      -logo.size.height / 2,
      logo.size.width,
      logo.size.height
    );
    
    ctx.restore();
  }

  // Remove a text by ID
  removeText(id) {
    this.texts = this.texts.filter(t => t.id !== id);
    this.updateCompositeTexture();
  }

  // Remove a logo by ID
  removeLogo(id) {
    this.logos = this.logos.filter(l => l.id !== id);
    this.updateCompositeTexture();
  }

  // Get all texts
  getTexts() {
    return [...this.texts];
  }

  // Get all logos
  getLogos() {
    return [...this.logos];
  }

  // Get the composite texture to apply to the model
  getTexture() {
    return this.compositeTexture;
  }

  // Apply the composite texture to a material
  applyToMaterial(material) {
    material.map = this.compositeTexture;
    material.needsUpdate = true;
  }

  // Get all signatures
  getSignatures() {
    return [...this.signatures];
  }

  // Clear all signatures
  clearAllSignatures() {
    this.signatures = [];
    this.updateCompositeTexture();
  }

  // Clear all texts
  clearAllTexts() {
    this.texts = [];
    this.updateCompositeTexture();
  }

  // Clear all logos
  clearAllLogos() {
    this.logos = [];
    this.updateCompositeTexture();
  }

  // Clear everything
  clearAll() {
    this.signatures = [];
    this.texts = [];
    this.logos = [];
    this.updateCompositeTexture();
  }

  // Undo last signature
  undoLastSignature() {
    if (this.signatures.length > 0) {
      const removed = this.signatures.pop();
      this.updateCompositeTexture();
      return removed;
    }
    return null;
  }

  // Undo last text
  undoLastText() {
    if (this.texts.length > 0) {
      const removed = this.texts.pop();
      this.updateCompositeTexture();
      return removed;
    }
    return null;
  }

  // Undo last logo
  undoLastLogo() {
    if (this.logos.length > 0) {
      const removed = this.logos.pop();
      this.updateCompositeTexture();
      return removed;
    }
    return null;
  }

  // Export current composite as image
  exportAsImage(format = 'image/png') {
    return this.compositeCanvas.toDataURL(format);
  }
}
