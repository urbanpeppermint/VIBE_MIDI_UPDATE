/**
 * MusicObject.ts
 * 
 * UPDATED: Removed 3D generation (_generateObjectForDisplayTitle removed)
 * 
 * Changes from original:
 * - ONLY _snap3DObject is @allowUndefined (prefab binding may be missing)
 * - All other inputs REMAIN REQUIRED (matching original working code)
 * - Removed _generateObjectForDisplayTitle() and its Snap3D/GoogleGenAI imports
 * - setDisplayTitle() shows "Loading: {title}" with spinner
 * - setB64Audio() shows final title and hides spinner
 * - Added setGenerationFailed() for error handling
 */

import { Snap3DObject } from "./Snap3DObject";
import { Frame } from "SpectaclesUIKit.lspkg/Scripts/Components/Frame/Frame";
import { MusicPlayer } from "./MusicPlayer";
import { AudioLayerManager } from "./AudioLayerManager";
import { DotPoolVisualizer } from "./DotPoolVisualizer";
import { Slider } from "SpectaclesUIKit.lspkg/Scripts/Components/Slider/Slider";
import animate from "SpectaclesInteractionKit.lspkg/Utils/animate";
import { RoundButton } from "SpectaclesUIKit.lspkg/Scripts/Components/Button/RoundButton";
import WorldCameraFinderProvider from "SpectaclesInteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider";

@component
export class MusicObject extends BaseScriptComponent {
    private _b64Audio: string;
    private _decodedAudio: Uint8Array;
    private _hasAudio: boolean = false;
    private _baseScale: vec3;
    private _cancelAnim: (() => void) | null = null;
    
    private _trackId: string = "";
    private _layerIndex: number = -1;
    private _isPlaying: boolean = false;
    private _trackIndex: number = -1;
    
    private _displayTitle: string = "";

    // =============================================
    // INPUTS — ONLY _snap3DObject is @allowUndefined
    // Everything else stays REQUIRED like original
    // =============================================

    @input
    @allowUndefined                          // <-- THIS is the only change from original
    private _snap3DObject: Snap3DObject;     // May be missing from prefab

    @input
    private _frame: Frame;                   // REQUIRED — same as original

    @input
    @allowUndefined
    private _musicPlayer: MusicPlayer;       // Optional — same as original

    @input
    private _closeButton: RoundButton;       // REQUIRED — same as original

    @input
    private _playButton: RoundButton;        // REQUIRED — same as original

    @input
    @allowUndefined
    private _volumeSlider: Slider;
    
    @input
    @allowUndefined
    private _volumeText: Text;
    
    onAwake() {
        this.createEvent("OnStartEvent").bind(() => {
            this._setPlayEnabled(false);

            // REQUIRED inputs — NO null guards needed (same as original)
            this._playButton.onInitialized.add(() => {
                this._playButton.onTriggerUp.add(() => this._onPlayClicked());
            });

            this._closeButton.onInitialized.add(() => {
                this._closeButton.onTriggerUp.add(() => this._onCloseClicked());
            });

            if (this._volumeSlider) {
                this._volumeSlider.onInitialized.add(() => {
                    this._volumeSlider.currentValue = 0.6;
                    this._updateVolumeText(0.6);
                    
                    this._volumeSlider.onValueChange.add((value: number) => {
                        this._onVolumeChanged(value);
                    });
                });
            }

            // Face toward user
            let userPos = WorldCameraFinderProvider.getInstance().getWorldPosition();
            const tr = this._frame.getTransform();
            const framePos = tr.getWorldPosition();
            let toUser = userPos.sub(framePos);
            toUser.y = 0;
            if (toUser.length > 0.0001) {
                toUser = toUser.normalize();
                const currentEuler = tr.getWorldRotation().toEulerAngles();
                const yaw = Math.atan2(toUser.x, toUser.z);
                const newEuler = new vec3(currentEuler.x, yaw, currentEuler.z);
                tr.setWorldRotation(quat.fromEulerAngles(newEuler.x, newEuler.y, newEuler.z));
            }

            // Scale-in animation
            const frameTr = this._frame.getTransform();
            const currentScale = frameTr.getLocalScale();
            this._baseScale = currentScale && (currentScale.x !== 0 || currentScale.y !== 0 || currentScale.z !== 0)
                ? currentScale
                : new vec3(1, 1, 1);
            frameTr.setLocalScale(this._baseScale.uniformScale(0));
            
            if (this._cancelAnim) {
                this._cancelAnim();
                this._cancelAnim = null;
            }
            
            this._cancelAnim = animate({
                duration: 0.25,
                easing: "ease-out-back-cubic",
                update: (t: number) => {
                    frameTr.setLocalScale(this._baseScale.uniformScale(t));
                },
                ended: () => {
                    this._cancelAnim = null;
                },
            });

            // Acquire audio layer
            const layerManager = AudioLayerManager.getInstance();
            if (layerManager && layerManager.isReady()) {
                this._layerIndex = layerManager.acquireLayer();
                this._trackIndex = this._layerIndex;
                
                if (this._layerIndex >= 0) {
                    layerManager.setLayerVolume(this._layerIndex, 0.6);
                }
            }
        });
    }

    public setTrackId(id: string) {
        this._trackId = id;
    }
    
    public setTrackIndex(index: number) {
        this._trackIndex = index;
    }

    /**
     * Set display title — shows "Loading: {title}" with spinner
     * Replaces old version that called _generateObjectForDisplayTitle()
     */
    public setDisplayTitle(displayTitle: string) {
        this._displayTitle = displayTitle;
        
        // Null-guard: _snap3DObject may not be wired in prefab
        if (this._snap3DObject) {
            this._snap3DObject.setPrompt("Loading: " + displayTitle);
            this._snap3DObject.setSpinnerEnabled(true);
        }
        
        print("[MusicObject] Loading music: " + displayTitle);
    }

    public setPosition(position: vec3) {
        this._frame.getTransform().setWorldPosition(position);
    }

    /**
     * Called when audio is loaded — shows final title, hides spinner
     */
    public setB64Audio(b64Audio: string) {
        this._b64Audio = b64Audio;
        this._decodedAudio = Base64.decode(b64Audio);
        this._hasAudio = true;
        
        // Show final title, hide spinner (null-guarded)
        if (this._snap3DObject) {
            this._snap3DObject.setPrompt(this._displayTitle);
            this._snap3DObject.setSpinnerEnabled(false);
        }
        
        this._setPlayEnabled(true);
        
        // Load audio into layer (but don't play yet)
        const layerManager = AudioLayerManager.getInstance();
        if (layerManager && this._layerIndex >= 0) {
            layerManager.playOnLayer(this._layerIndex, this._decodedAudio);
            layerManager.stopLayer(this._layerIndex);
        }
        
        // Register with DotPoolVisualizer
        const dotPool = DotPoolVisualizer.getInstance();
        if (dotPool && this._trackIndex >= 0) {
            dotPool.registerTrack(this._trackIndex);
            print("[MusicObject] Registered track " + this._trackIndex + " with DotPoolVisualizer");
        }
        
        print("[MusicObject] ✓ Audio ready: " + this._displayTitle);
    }

    /**
     * Called when music generation fails — shows error, hides spinner
     */
    public setGenerationFailed(errorMessage: string) {
        // Null-guarded
        if (this._snap3DObject) {
            this._snap3DObject.setPrompt("Error: " + errorMessage);
            this._snap3DObject.setSpinnerEnabled(false);
        }
        
        this._setPlayEnabled(false);
        print("[MusicObject] ✗ Generation failed: " + errorMessage);
    }

    public closeObject() {
        this._onCloseClicked();
    }
    
    public getLayerIndex(): number {
        return this._layerIndex;
    }
    
    public getTrackIndex(): number {
        return this._trackIndex;
    }
    
    public isPlaying(): boolean {
        return this._isPlaying;
    }

    private _setPlayEnabled(enabled: boolean) {
        if (!this._playButton) return;
        this._playButton.getSceneObject().enabled = enabled;
    }
    
    private _onVolumeChanged(value: number) {
        const layerManager = AudioLayerManager.getInstance();
        
        if (layerManager && this._layerIndex >= 0) {
            layerManager.setLayerVolume(this._layerIndex, value);
        }
        
        const dotPool = DotPoolVisualizer.getInstance();
        if (dotPool && this._trackIndex >= 0) {
            dotPool.setTrackVolume(this._trackIndex, value);
        }
        
        this._updateVolumeText(value);
    }
    
    private _updateVolumeText(value: number) {
        if (this._volumeText) {
            this._volumeText.text = Math.round(value * 100) + "%";
        }
    }

    private _onPlayClicked() {
        if (!this._hasAudio || !this._decodedAudio) {
            return;
        }
        
        const layerManager = AudioLayerManager.getInstance();
        
        if (layerManager && this._layerIndex >= 0) {
            layerManager.playOnLayer(this._layerIndex, this._decodedAudio);
            this._isPlaying = true;
            print("[MusicObject] ▶ Playing via Play button - track " + this._trackIndex);
        } 
        else if (this._musicPlayer) {
            this._musicPlayer.playAudio(this._decodedAudio);
            this._isPlaying = true;
        }
    }

    private _onCloseClicked() {
        // Unregister from DotPoolVisualizer
        const dotPool = DotPoolVisualizer.getInstance();
        if (dotPool && this._trackIndex >= 0) {
            dotPool.unregisterTrack(this._trackIndex);
        }
        
        if (this._layerIndex >= 0) {
            const layerManager = AudioLayerManager.getInstance();
            if (layerManager) {
                layerManager.releaseLayer(this._layerIndex);
            }
            this._layerIndex = -1;
        }
        this._isPlaying = false;
        
        const tr = this._frame.getTransform();
        const base = this._baseScale || tr.getLocalScale() || new vec3(1, 1, 1);
        
        if (this._cancelAnim) {
            this._cancelAnim();
            this._cancelAnim = null;
        }
        
        this._cancelAnim = animate({
            duration: 0.25,
            easing: "ease-in-back-cubic",
            update: (t: number) => {
                const k = 1 - t;
                tr.setLocalScale(base.uniformScale(k));
            },
            ended: () => {
                this._cancelAnim = null;
                this.sceneObject.destroy();
            },
        });
    }

    // =============================================
    // REMOVED: _generateObjectForDisplayTitle()
    // Was calling GoogleGenAI + Snap3D for 3D objects
    // No longer needed — music generation only
    // =============================================
}