/**
 * Snap3DObject.ts
 * 
 * ⚠️ NO CHANGES — Keep this file EXACTLY as it is
 * 
 * The setModel() and setImage() methods still exist but are simply
 * never called anymore (since _generateObjectForDisplayTitle was removed
 * from MusicObject). This preserves all prefab bindings.
 * 
 * The spinner and promptDisplay continue to work via:
 * - setPrompt(text)       → updates label text
 * - setSpinnerEnabled(b)  → shows/hides loading spinner
 */

import { setTimeout } from "SpectaclesInteractionKit.lspkg/Utils/FunctionTimingUtils";

@component
export class Snap3DObject extends BaseScriptComponent {
  @input
  private modelParent: SceneObject;
  @input
  private img: Image;
  @input
  private promptDisplay: Text;
  @input
  private spinner: SceneObject;
  @input
  private mat: Material;
  @input
  private displayPlate: SceneObject;
  private tempModel: SceneObject = null;
  private finalModel: SceneObject = null;
  private size: number = 20;
  private sizeVec: vec3 = null;

  onAwake() {
    // Clone the image material to avoid modifying the original
    let imgMaterial = this.img.mainMaterial.clone();
    this.img.clearMaterials();
    this.img.mainMaterial = imgMaterial;
    imgMaterial.mainPass.baseTex = this.img.mainPass.baseTex;
    this.img.enabled = false;

    let offsetBelow = 0;
    this.sizeVec = vec3.one().uniformScale(this.size);
    this.displayPlate
      .getTransform()
      .setLocalPosition(new vec3(0, -this.size * 0.5 - offsetBelow, 0));
    this.img.getTransform().setLocalScale(this.sizeVec);
  }

  setPrompt(prompt: string) {
    this.promptDisplay.text = prompt;    // ← Used by MusicObject for loading/ready text
  }

  setImage(image: Texture) {
    this.img.enabled = true;               // ← No longer called (3D gen removed)
    this.img.mainPass.baseTex = image;
  }

  setModel(model: GltfAsset, isFinal: boolean) {
    this.img.enabled = false;              // ← No longer called (3D gen removed)
    if (isFinal) {
      if (!isNull(this.finalModel)) {
        this.finalModel.destroy();
      }
      this.finalModel = model.tryInstantiate(this.modelParent, this.mat);
      this.finalModel.getTransform().setLocalScale(this.sizeVec);
    } else {
      this.tempModel = model.tryInstantiate(this.modelParent, this.mat);
      this.tempModel.getTransform().setLocalScale(this.sizeVec);
    }
  }

  setSpinnerEnabled(enabled: boolean) {
    this.spinner.enabled = enabled;       // ← Used by MusicObject for loading state
  }

  onFailure(error: string) {
    this.img.enabled = false;
    this.spinner.enabled = false;
    if (this.tempModel) {
      this.tempModel.destroy();
    }
    if (this.finalModel) {
      this.finalModel.destroy();
    }
    this.promptDisplay.text = "Error: " + error;
    setTimeout(() => {
      this.destroy();
    }, 5000);
  }
}