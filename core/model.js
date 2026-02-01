/**
 * Model Management
 * Handles loading and managing the 3D T-shirt model
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class ModelManager {
  constructor(scene) {
    this.scene = scene;
    this.model = null;
    this.shirtMesh = null;
    this.loader = new GLTFLoader();
    this.onLoadCallbacks = [];
    this.isAnimating = false;
    console.log('ModelManager created with GLTFLoader');
  }

  load(path) {
    return new Promise((resolve, reject) => {
      this.loader.load(
        path,
        (gltf) => {
          try {
            this.model = gltf.scene;
            
            console.log('GLTF loaded, scene:', this.model);
            
            // Find the shirt mesh (the one with the texture we want to modify)
            let meshCount = 0;
            this.model.traverse((child) => {
              if (child.isMesh) {
                meshCount++;
                console.log(`Found mesh ${meshCount}:`, child.name, 'Material:', child.material?.name);
                
                // Enable shadows
                child.castShadow = true;
                child.receiveShadow = true;
                
                // Store reference to the main shirt mesh (exterior)
                // Use the first mesh as the shirt mesh if no specific name matches
                if (!this.shirtMesh) {
                  this.shirtMesh = child;
                  console.log('Set shirt mesh to:', child.name);
                }
                
                // Also check for specific names
                if (child.name === 'Object_4' || child.material?.name === 'material') {
                  this.shirtMesh = child;
                  console.log('Found specific shirt mesh:', child.name);
                }
                
                // Store original material properties
                if (child.material) {
                  child.material.needsUpdate = true;
                  // Enable proper texture filtering
                  if (child.material.map) {
                    child.material.map.anisotropy = 16;
                  }
                }
              }
            });
            
            if (!this.shirtMesh) {
              throw new Error('No mesh found in GLTF model');
            }
            
            // Position and scale adjustments
            this.model.position.set(0, 0, 0);
            // Increase shirt size significantly
            this.model.scale.set(1.8, 1.8, 1.8);
            
            this.scene.add(this.model);
            
            console.log('Model loaded successfully with', meshCount, 'mesh(es)');
            console.log('Shirt mesh:', this.shirtMesh);
            
            // Call all registered callbacks
            this.onLoadCallbacks.forEach(cb => cb(this.model, this.shirtMesh));
            
            resolve({ model: this.model, shirtMesh: this.shirtMesh });
          } catch (error) {
            console.error('Error processing loaded model:', error);
            reject(error);
          }
        },
        (xhr) => {
          const percentComplete = (xhr.loaded / xhr.total) * 100;
          console.log(`Model ${percentComplete.toFixed(2)}% loaded`);
        },
        (error) => {
          console.error('Error loading model file:', error);
          console.error('Attempted to load:', path);
          
          // Provide more detailed error information
          let errorMsg = `Failed to load model from ${path}`;
          if (error.status) {
            errorMsg += ` (HTTP ${error.status})`;
          }
          if (error.message) {
            errorMsg += `: ${error.message}`;
          }
          
          reject(new Error(errorMsg));
        }
      );
    });
  }

  onLoad(callback) {
    this.onLoadCallbacks.push(callback);
  }

  getShirtMesh() {
    return this.shirtMesh;
  }

  // Highlight effect on hover
  setHighlight(enabled) {
    if (!this.shirtMesh || !this.shirtMesh.material) return;
    
    if (enabled) {
      this.shirtMesh.material.emissive = new THREE.Color(0x222222);
      this.shirtMesh.material.emissiveIntensity = 0.1;
    } else {
      this.shirtMesh.material.emissive = new THREE.Color(0x000000);
      this.shirtMesh.material.emissiveIntensity = 0;
    }
  }

  // Animate the shirt growing from small to full size
  animateGrowth(duration = 1500) {
    if (!this.model || this.isAnimating) return;
    
    this.isAnimating = true;
    const startTime = Date.now();
    const startScale = 0; // Start from nothing
    const endScale = 1.8; // End at full size (1.8x)
    
    // Start position at top, animate down to center
    const startY = 2.5;
    const endY = 0;
    
    const startRotation = {
      x: this.model.rotation.x,
      y: this.model.rotation.y,
      z: this.model.rotation.z
    };
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function (easeOutCubic for smooth deceleration)
      const eased = 1 - Math.pow(1 - progress, 3);
      
      // Scale the model from 0 to full size
      const scale = startScale + (endScale - startScale) * eased;
      this.model.scale.set(scale, scale, scale);
      
      // Move from top to center
      this.model.position.y = startY - (startY - endY) * eased;
      
      // Add subtle rotation during growth
      this.model.rotation.y = startRotation.y + progress * 0.2;
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        this.model.scale.set(1.8, 1.8, 1.8);
        this.model.position.y = 0;
        this.model.rotation.y = startRotation.y;
        this.isAnimating = false;
        console.log('Growth animation complete');
      }
    };
    
    animate();
  }
}

