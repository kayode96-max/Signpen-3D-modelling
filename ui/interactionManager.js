/**
 * Interaction Manager
 * Handles user interactions, hover effects, and visual feedback
 */

import * as THREE from 'three';

export class InteractionManager {
  constructor(sceneManager, raycastManager, modelManager) {
    this.sceneManager = sceneManager;
    this.raycastManager = raycastManager;
    this.modelManager = modelManager;
    
    this.isHovering = false;
    this.clickMarker = null;
    
    this.setupEventListeners();
    this.createClickMarker();
  }

  setupEventListeners() {
    const canvas = this.sceneManager.canvas;
    
    // Mouse move for hover effects
    canvas.addEventListener('mousemove', (e) => {
      const mousePos = this.sceneManager.getMousePosition(e);
      const isHovering = this.raycastManager.checkHover(mousePos);
      
      // Update cursor
      canvas.style.cursor = isHovering ? 'pointer' : 'default';
      
      // Update hover state
      if (isHovering !== this.isHovering) {
        this.isHovering = isHovering;
        this.modelManager.setHighlight(isHovering);
      }
    });
    
    // Click handling
    canvas.addEventListener('click', (e) => {
      const mousePos = this.sceneManager.getMousePosition(e);
      this.raycastManager.handleClick(mousePos);
    });
    
    // Prevent context menu on right-click
    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
  }

  createClickMarker() {
    // Create a small sphere to mark click positions (for debugging/feedback)
    const geometry = new THREE.SphereGeometry(0.02, 16, 16);
    const material = new THREE.MeshBasicMaterial({ 
      color: 0xff0000,
      transparent: true,
      opacity: 0.7
    });
    this.clickMarker = new THREE.Mesh(geometry, material);
    this.clickMarker.visible = false;
    this.sceneManager.scene.add(this.clickMarker);
  }

  showClickMarker(position, duration = 2000) {
    this.clickMarker.position.copy(position);
    this.clickMarker.visible = true;
    
    // Fade out and hide
    setTimeout(() => {
      this.clickMarker.visible = false;
    }, duration);
  }

  focusOnPoint(worldPosition) {
    this.sceneManager.animateCameraToPoint(worldPosition);
  }

  // Add a visual indicator at UV position
  addUVIndicator(uv) {
    // This could be enhanced to show a visual marker on the texture itself
    console.log('UV Position:', uv);
  }
}
