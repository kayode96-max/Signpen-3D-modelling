/**
 * Raycasting System
 * Handles mouse/touch interaction with 3D objects and UV coordinate extraction
 */

import * as THREE from 'three';

export class RaycastManager {
  constructor(camera, scene) {
    this.camera = camera;
    this.scene = scene;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.targetMesh = null;
    
    // Callbacks
    this.onClickCallback = null;
    this.onHoverCallback = null;
  }

  setTargetMesh(mesh) {
    this.targetMesh = mesh;
  }

  updateMousePosition(mousePosition) {
    this.mouse.copy(mousePosition);
  }

  // Perform raycast and return intersection data
  raycast() {
    if (!this.targetMesh) return null;
    
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObject(this.targetMesh, false);
    
    if (intersects.length > 0) {
      const intersection = intersects[0];
      return {
        point: intersection.point,
        uv: intersection.uv,
        face: intersection.face,
        distance: intersection.distance,
        object: intersection.object,
        normal: intersection.face.normal
      };
    }
    
    return null;
  }

  // Check if mouse is hovering over the target mesh
  checkHover(mousePosition) {
    this.updateMousePosition(mousePosition);
    const intersection = this.raycast();
    
    if (this.onHoverCallback) {
      this.onHoverCallback(intersection);
    }
    
    return intersection !== null;
  }

  // Handle click on the mesh
  handleClick(mousePosition) {
    this.updateMousePosition(mousePosition);
    const intersection = this.raycast();
    
    if (intersection && this.onClickCallback) {
      this.onClickCallback(intersection);
      return true;
    }
    
    return false;
  }

  onHover(callback) {
    this.onHoverCallback = callback;
  }

  onClick(callback) {
    this.onClickCallback = callback;
  }

  // Convert UV coordinates to pixel position on a texture
  uvToPixelPosition(uv, textureWidth, textureHeight) {
    return {
      x: Math.floor(uv.x * textureWidth),
      y: Math.floor((1 - uv.y) * textureHeight) // Flip Y coordinate
    };
  }

  // Convert pixel position back to UV
  pixelToUV(x, y, textureWidth, textureHeight) {
    return new THREE.Vector2(
      x / textureWidth,
      1 - (y / textureHeight)
    );
  }

  // Get world position from UV coordinates (for debugging/visualization)
  uvToWorldPosition(uv, mesh) {
    if (!mesh || !mesh.geometry) return null;
    
    const geometry = mesh.geometry;
    const position = geometry.attributes.position;
    const uvAttribute = geometry.attributes.uv;
    const index = geometry.index;
    
    // This is a simplified approach - for production, you'd want more robust UV-to-world mapping
    // For now, we'll use the raycasting result directly
    return null;
  }
}
