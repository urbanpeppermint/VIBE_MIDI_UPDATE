/**
 * DotPoolVisualizer.ts
 * 
 * FIXED VERSION - Syncs with AudioLayerManager for play state
 * 
 * Features:
 * - Dots are STATIC when track is stopped
 * - Dots FLOAT when track is playing (synced with AudioLayerManager)
 * - PINCH dot to toggle play/stop
 * - GRAB & STRETCH to increase volume (+10%)
 * - GRAB & SHRINK to decrease volume (-10%)
 * - PINCH 2 DOTS together to mix tracks
 * - DOUBLE-PINCH to dissolve mix and stop
 * 
 * Beautiful vibrant color palette included
 */

import { Interactable } from "SpectaclesInteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import { InteractableManipulation } from "SpectaclesInteractionKit.lspkg/Components/Interaction/InteractableManipulation/InteractableManipulation";
import { InteractorEvent } from "SpectaclesInteractionKit.lspkg/Core/Interactor/InteractorEvent";
import { AudioLayerManager } from "./AudioLayerManager";
import { TrackColorManager } from "./TrackColorManager";

// Dot state tracking
interface DotState {
    sceneObject: SceneObject;
    material: Material | null;
    basePosition: vec3;
    phase: number;
    speedVariation: number;
    trackIndex: number;
    dotIndex: number;
    
    // Scale tracking for volume control
    hasBeenExpanded: boolean;
    hasBeenShrunk: boolean;
    scaleAtGrabStart: number;
    
    // Manipulation tracking
    isBeingManipulated: boolean;
    
    // Color - stored once, never recalculated
    originalColor: vec4;
    currentColor: vec4;
    isMixed: boolean;
    mixedWithTrackIndex: number;
}

interface TrackData {
    dots: DotState[];
    trackColor: vec4;
    volume: number;
    lastPinchTime: number;
    isMixed: boolean;
    mixedWithTrackIndex: number;
}

@component
export class DotPoolVisualizer extends BaseScriptComponent {
    // Inputs
    @input dotContainer: SceneObject;
    @input dotPrefab: ObjectPrefab;
    @input dotsPerTrack: number = 10;
    @input poolWidth: number = 50;
    @input poolHeight: number = 30;
    @input poolDepth: number = 10;
    @input baseDotSize: number = 1.5;
    @input maxDotSize: number = 4.0;
    @input animationSpeed: number = 1.0;
    @input floatAmplitude: number = 3.0;
    
    // Volume settings
    @input volumeStepPercent: number = 10;
    @input initialVolumePercent: number = 60;
    
    // Interaction settings
    @input doublePinchWindow: number = 0.5;
    @input scaleThreshold: number = 0.15;
    @input mixCollisionDistance: number = 5.0;
    
    // Hint text (optional)
    @input
    @allowUndefined
    hintText: Text;
    
    // Track data
    private _trackData: Map<number, TrackData> = new Map();
    private _time: number = 0;
    private _initialized: boolean = false;
    
    // For collision detection
    private _allDots: Map<SceneObject, { trackIndex: number, dotIndex: number }> = new Map();
    
    // ============================================
    // BEAUTIFUL VIBRANT COLOR PALETTE
    // Aesthetic, glowy, optically pleasing
    // ============================================
    private readonly TRACK_COLORS: vec4[] = [
        new vec4(1.0, 0.2, 0.35, 1.0),   // 0: Coral Red - warm, vibrant
        new vec4(1.0, 0.55, 0.1, 1.0),   // 1: Sunset Orange - energetic
        new vec4(1.0, 0.85, 0.2, 1.0),   // 2: Golden Yellow - bright, warm
        new vec4(0.4, 0.95, 0.4, 1.0),   // 3: Lime Green - fresh, electric
        new vec4(0.2, 0.9, 0.7, 1.0),    // 4: Aqua Mint - cool, refreshing
        new vec4(0.3, 0.7, 1.0, 1.0),    // 5: Sky Blue - calm, serene
        new vec4(0.5, 0.4, 1.0, 1.0),    // 6: Periwinkle - soft, dreamy
        new vec4(0.85, 0.3, 0.9, 1.0),   // 7: Orchid Purple - rich, magical
        new vec4(1.0, 0.4, 0.7, 1.0),    // 8: Hot Pink - playful, bold
        new vec4(0.95, 0.9, 1.0, 1.0),   // 9: Soft White - pure, clean
    ];
    
    // Singleton
    private static _instance: DotPoolVisualizer;
    public static getInstance(): DotPoolVisualizer {
        return DotPoolVisualizer._instance;
    }
    
    onAwake() {
        DotPoolVisualizer._instance = this;
        
        this.createEvent("OnStartEvent").bind(() => {
            this._initialized = true;
            print("[DotPool] ✓ Initialized - Ready for tracks");
            this._showHint("Pinch a dot to play • Stretch for volume");
        });
        
        this.createEvent("UpdateEvent").bind(() => {
            if (this._initialized) {
                this._updateAllDots();
                this._checkDotCollisions();
            }
        });
    }
    
    /**
     * Get color for track index
     */
    private _getColorForTrack(trackIndex: number): vec4 {
        // Use our beautiful palette
        const color = this.TRACK_COLORS[trackIndex % this.TRACK_COLORS.length];
        print("[DotPool] Track " + trackIndex + " color: R=" + color.r.toFixed(2) + 
              " G=" + color.g.toFixed(2) + " B=" + color.b.toFixed(2));
        return color;
    }
    
    /**
     * Check if a track is actually playing (from AudioLayerManager)
     */
    private _isTrackActuallyPlaying(trackIndex: number): boolean {
        const layerManager = AudioLayerManager.getInstance();
        if (layerManager) {
            // Check if layer is playing AND has volume
            const isPlaying = layerManager.isLayerPlaying(trackIndex);
            const volume = layerManager.getLayerVolume(trackIndex);
            return isPlaying && volume > 0.01;
        }
        return false;
    }
    
    /**
     * Register a new track and create its dots
     */
    public registerTrack(trackIndex: number): void {
        if (this._trackData.has(trackIndex)) {
            print("[DotPool] Track " + trackIndex + " already registered");
            return;
        }
        
        if (!this.dotContainer || !this.dotPrefab) {
            print("[DotPool] ERROR: Missing dotContainer or dotPrefab!");
            return;
        }
        
        // Get color for this track
        const trackColor = this._getColorForTrack(trackIndex);
        
        const trackData: TrackData = {
            dots: [],
            trackColor: trackColor,
            volume: this.initialVolumePercent / 100,
            lastPinchTime: 0,
            isMixed: false,
            mixedWithTrackIndex: -1
        };
        
        // Create dots
        for (let i = 0; i < this.dotsPerTrack; i++) {
            const dot = this._createDot(trackIndex, i, trackColor);
            if (dot) {
                trackData.dots.push(dot);
                this._allDots.set(dot.sceneObject, { trackIndex, dotIndex: i });
            }
        }
        
        this._trackData.set(trackIndex, trackData);
        print("[DotPool] ✓ Registered track " + trackIndex + " with " + trackData.dots.length + " dots");
    }
    
    /**
     * Create a single dot
     */
    private _createDot(trackIndex: number, dotIndex: number, color: vec4): DotState | null {
        const dotObj = this.dotPrefab.instantiate(this.dotContainer);
        if (!dotObj) return null;
        
        // Position in a circular arrangement per track
        const angle = (dotIndex / this.dotsPerTrack) * Math.PI * 2;
        const radius = this.poolWidth * 0.3 + Math.random() * this.poolWidth * 0.2;
        const x = Math.cos(angle) * radius;
        const y = (Math.random() - 0.5) * this.poolHeight;
        const z = Math.sin(angle) * radius + trackIndex * this.poolDepth;
        
        const basePosition = new vec3(x, y, z);
        dotObj.getTransform().setLocalPosition(basePosition);
        
        // Start at minimum size (static/stopped state)
        const minSize = this.baseDotSize * 0.6;
        dotObj.getTransform().setLocalScale(new vec3(minSize, minSize, minSize));
        
        // Apply color to material
        let material: Material | null = null;
        const meshVisual = dotObj.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
        if (meshVisual && meshVisual.mainMaterial) {
            material = meshVisual.mainMaterial.clone();
            // Apply glowy, vibrant color
            const glowColor = new vec4(
                Math.min(1.0, color.r * 1.1),
                Math.min(1.0, color.g * 1.1),
                Math.min(1.0, color.b * 1.1),
                1.0
            );
            material.mainPass.baseColor = glowColor;
            meshVisual.mainMaterial = material;
        }
        
        // Setup interactions
        this._setupInteraction(dotObj, trackIndex, dotIndex);
        
        return {
            sceneObject: dotObj,
            material: material,
            basePosition: basePosition,
            phase: Math.random() * Math.PI * 2,
            speedVariation: 0.8 + Math.random() * 0.4,
            trackIndex: trackIndex,
            dotIndex: dotIndex,
            hasBeenExpanded: false,
            hasBeenShrunk: false,
            scaleAtGrabStart: minSize,
            isBeingManipulated: false,
            originalColor: color,
            currentColor: color,
            isMixed: false,
            mixedWithTrackIndex: -1
        };
    }
    
    /**
     * Setup SIK interaction on a dot
     */
    private _setupInteraction(dotObj: SceneObject, trackIndex: number, dotIndex: number): void {
        const interactable = dotObj.getComponent(Interactable.getTypeName()) as Interactable;
        if (!interactable) {
            print("[DotPool] WARNING: Dot prefab missing Interactable!");
            return;
        }
        
        // Handle pinch/tap
        interactable.onTriggerEnd.add((event: InteractorEvent) => {
            this._onDotPinched(trackIndex, dotIndex);
        });
        
        // Handle manipulation (grab, scale)
        const manipulation = dotObj.getComponent(InteractableManipulation.getTypeName()) as InteractableManipulation;
        if (manipulation) {
            manipulation.onManipulationStart.add(() => {
                this._onManipulationStart(trackIndex, dotIndex);
            });
            
            manipulation.onManipulationEnd.add(() => {
                this._onManipulationEnd(trackIndex, dotIndex);
            });
        }
    }
    
    /**
     * Handle pinch on dot - toggle play/stop
     */
    private _onDotPinched(trackIndex: number, dotIndex: number): void {
        const trackData = this._trackData.get(trackIndex);
        if (!trackData) return;
        
        const currentTime = getTime();
        const timeSinceLastPinch = currentTime - trackData.lastPinchTime;
        
        // Check for double-pinch
        if (timeSinceLastPinch < this.doublePinchWindow && timeSinceLastPinch > 0.1) {
            // Double pinch - stop or dissolve mix
            if (trackData.isMixed) {
                this._dissolveMix(trackIndex);
                this._showHint("Mix dissolved!");
            } else {
                this._stopTrack(trackIndex);
                this._showHint("Track " + (trackIndex + 1) + " stopped");
            }
            trackData.lastPinchTime = 0;
        } else {
            // Single pinch - toggle play
            const isPlaying = this._isTrackActuallyPlaying(trackIndex);
            
            if (isPlaying) {
                this._stopTrack(trackIndex);
                this._showHint("Track " + (trackIndex + 1) + " stopped");
            } else {
                this._playTrack(trackIndex);
                this._showHint("▶ Track " + (trackIndex + 1) + " playing");
            }
            
            trackData.lastPinchTime = currentTime;
        }
    }
    
    /**
     * Play a track via AudioLayerManager
     */
    private _playTrack(trackIndex: number): void {
        const trackData = this._trackData.get(trackIndex);
        if (!trackData) return;
        
        const layerManager = AudioLayerManager.getInstance();
        if (layerManager) {
            // Set volume first
            layerManager.setLayerVolume(trackIndex, trackData.volume);
            // Then play
            layerManager.playLayer(trackIndex);
            print("[DotPool] ▶ Playing track " + trackIndex + " at " + Math.round(trackData.volume * 100) + "%");
        }
    }
    
    /**
     * Stop a track via AudioLayerManager
     */
    private _stopTrack(trackIndex: number): void {
        const layerManager = AudioLayerManager.getInstance();
        if (layerManager) {
            layerManager.stopLayer(trackIndex);
            print("[DotPool] ⏹ Stopped track " + trackIndex);
        }
    }
    
    /**
     * Handle manipulation start (grab)
     */
    private _onManipulationStart(trackIndex: number, dotIndex: number): void {
        const trackData = this._trackData.get(trackIndex);
        if (!trackData || dotIndex >= trackData.dots.length) return;
        
        const dot = trackData.dots[dotIndex];
        dot.isBeingManipulated = true;
        dot.scaleAtGrabStart = dot.sceneObject.getTransform().getLocalScale().x;
    }
    
    /**
     * Handle manipulation end - check for scale change
     */
    private _onManipulationEnd(trackIndex: number, dotIndex: number): void {
        const trackData = this._trackData.get(trackIndex);
        if (!trackData || dotIndex >= trackData.dots.length) return;
        
        const dot = trackData.dots[dotIndex];
        dot.isBeingManipulated = false;
        
        // Update base position to where dot was dropped
        const newPos = dot.sceneObject.getTransform().getLocalPosition();
        dot.basePosition = newPos;
        
        // Check scale change for volume adjustment
        const currentScale = dot.sceneObject.getTransform().getLocalScale().x;
        const scaleDiff = currentScale - dot.scaleAtGrabStart;
        
        if (scaleDiff > this.scaleThreshold && !dot.hasBeenExpanded) {
            // Stretched - volume up
            dot.hasBeenExpanded = true;
            dot.hasBeenShrunk = false;
            this._adjustVolume(trackIndex, this.volumeStepPercent / 100);
        } else if (scaleDiff < -this.scaleThreshold && !dot.hasBeenShrunk) {
            // Shrunk - volume down
            dot.hasBeenShrunk = true;
            dot.hasBeenExpanded = false;
            this._adjustVolume(trackIndex, -this.volumeStepPercent / 100);
        }
    }
    
    /**
     * Adjust track volume
     */
    private _adjustVolume(trackIndex: number, delta: number): void {
        const trackData = this._trackData.get(trackIndex);
        if (!trackData) return;
        
        const oldVolume = trackData.volume;
        trackData.volume = Math.max(0, Math.min(1, trackData.volume + delta));
        
        const layerManager = AudioLayerManager.getInstance();
        if (layerManager) {
            layerManager.setLayerVolume(trackIndex, trackData.volume);
        }
        
        const volumePercent = Math.round(trackData.volume * 100);
        print("[DotPool] Volume: " + volumePercent + "%");
        this._showHint("Volume: " + volumePercent + "%");
    }
    
    /**
     * Check for collisions between dots of different tracks (for mixing)
     */
    private _checkDotCollisions(): void {
        const trackIndices = Array.from(this._trackData.keys());
        
        for (let i = 0; i < trackIndices.length; i++) {
            for (let j = i + 1; j < trackIndices.length; j++) {
                const trackA = trackIndices[i];
                const trackB = trackIndices[j];
                
                const dataA = this._trackData.get(trackA);
                const dataB = this._trackData.get(trackB);
                
                if (!dataA || !dataB) continue;
                if (dataA.isMixed && dataA.mixedWithTrackIndex === trackB) continue;
                
                // Check dot proximity
                for (const dotA of dataA.dots) {
                    if (!dotA.isBeingManipulated) continue; // Only check dragged dots
                    
                    for (const dotB of dataB.dots) {
                        const posA = dotA.sceneObject.getTransform().getWorldPosition();
                        const posB = dotB.sceneObject.getTransform().getWorldPosition();
                        const distance = posA.sub(posB).length;
                        
                        if (distance < this.mixCollisionDistance) {
                            this._mixTracks(trackA, trackB);
                            return;
                        }
                    }
                }
            }
        }
    }
    
    /**
     * Mix two tracks
     */
    private _mixTracks(trackA: number, trackB: number): void {
        const dataA = this._trackData.get(trackA);
        const dataB = this._trackData.get(trackB);
        if (!dataA || !dataB) return;
        
        // Mark as mixed
        dataA.isMixed = true;
        dataA.mixedWithTrackIndex = trackB;
        dataB.isMixed = true;
        dataB.mixedWithTrackIndex = trackA;
        
        // Calculate mixed color (paint-like subtractive mixing)
        const colorA = dataA.trackColor;
        const colorB = dataB.trackColor;
        const mixedColor = new vec4(
            Math.sqrt(colorA.r * colorB.r),
            Math.sqrt(colorA.g * colorB.g),
            Math.sqrt(colorA.b * colorB.b),
            1.0
        );
        
        // Apply mixed color to all dots
        for (const dot of dataA.dots) {
            dot.currentColor = mixedColor;
            dot.isMixed = true;
            dot.mixedWithTrackIndex = trackB;
            if (dot.material) {
                dot.material.mainPass.baseColor = mixedColor;
            }
        }
        for (const dot of dataB.dots) {
            dot.currentColor = mixedColor;
            dot.isMixed = true;
            dot.mixedWithTrackIndex = trackA;
            if (dot.material) {
                dot.material.mainPass.baseColor = mixedColor;
            }
        }
        
        // Play both tracks
        this._playTrack(trackA);
        this._playTrack(trackB);
        
        print("[DotPool] 🎨 Mixed tracks " + trackA + " + " + trackB);
        this._showHint("Tracks mixed! Double-pinch to dissolve");
    }
    
    /**
     * Dissolve a mix
     */
    private _dissolveMix(trackIndex: number): void {
        const trackData = this._trackData.get(trackIndex);
        if (!trackData || !trackData.isMixed) return;
        
        const otherIndex = trackData.mixedWithTrackIndex;
        const otherData = this._trackData.get(otherIndex);
        
        // Stop both
        this._stopTrack(trackIndex);
        if (otherData) this._stopTrack(otherIndex);
        
        // Restore colors
        this._restoreTrackColor(trackIndex);
        if (otherData) this._restoreTrackColor(otherIndex);
        
        // Clear mix state
        trackData.isMixed = false;
        trackData.mixedWithTrackIndex = -1;
        if (otherData) {
            otherData.isMixed = false;
            otherData.mixedWithTrackIndex = -1;
        }
        
        print("[DotPool] Dissolved mix: tracks " + trackIndex + " & " + otherIndex);
    }
    
    /**
     * Restore original color to a track's dots
     */
    private _restoreTrackColor(trackIndex: number): void {
        const trackData = this._trackData.get(trackIndex);
        if (!trackData) return;
        
        for (const dot of trackData.dots) {
            dot.currentColor = dot.originalColor;
            dot.isMixed = false;
            dot.mixedWithTrackIndex = -1;
            if (dot.material) {
                dot.material.mainPass.baseColor = dot.originalColor;
            }
        }
    }
    
    /**
     * Main update loop - animate dots based on ACTUAL play state
     */
    private _updateAllDots(): void {
        this._time += getDeltaTime() * this.animationSpeed;
        
        this._trackData.forEach((trackData, trackIndex) => {
            // CHECK ACTUAL PLAY STATE from AudioLayerManager
            const isActuallyPlaying = this._isTrackActuallyPlaying(trackIndex);
            const volume = trackData.volume;
            
            for (const dot of trackData.dots) {
                if (!dot.sceneObject) continue;
                
                // Skip if being manipulated
                if (dot.isBeingManipulated) continue;
                
                const transform = dot.sceneObject.getTransform();
                
                if (isActuallyPlaying) {
                    // =========================================
                    // PLAYING: Float and pulse
                    // =========================================
                    const phase = dot.phase;
                    const speed = dot.speedVariation;
                    const base = dot.basePosition;
                    
                    // Floating motion
                    const floatX = Math.sin(this._time * 0.5 * speed + phase) * this.floatAmplitude;
                    const floatY = Math.cos(this._time * 0.7 * speed + phase * 1.3) * this.floatAmplitude * 0.8;
                    const floatZ = Math.sin(this._time * 0.3 * speed + phase * 0.7) * this.floatAmplitude * 0.5;
                    
                    transform.setLocalPosition(new vec3(
                        base.x + floatX,
                        base.y + floatY,
                        base.z + floatZ
                    ));
                    
                    // Size pulse based on volume
                    const pulse = 1 + Math.sin(this._time * 2.5 * speed + phase) * 0.2;
                    const sizeRange = this.maxDotSize - this.baseDotSize;
                    const size = (this.baseDotSize + volume * sizeRange) * pulse;
                    transform.setLocalScale(new vec3(size, size, size));
                    
                    // Vibrant pulsing color (only if not mixed)
                    if (!dot.isMixed && dot.material) {
                        const glow = 0.85 + Math.sin(this._time * 3 * speed + phase) * 0.15;
                        const baseColor = dot.originalColor;
                        const glowColor = new vec4(
                            Math.min(1.0, baseColor.r * glow * 1.15),
                            Math.min(1.0, baseColor.g * glow * 1.15),
                            Math.min(1.0, baseColor.b * glow * 1.15),
                            1.0
                        );
                        dot.material.mainPass.baseColor = glowColor;
                    }
                    
                } else {
                    // =========================================
                    // STOPPED: Static, small, dimmed
                    // =========================================
                    
                    // Shrink to minimum size
                    const minSize = this.baseDotSize * 0.6;
                    const currentScale = transform.getLocalScale().x;
                    if (currentScale > minSize + 0.05) {
                        const newScale = currentScale - getDeltaTime() * 3;
                        transform.setLocalScale(new vec3(
                            Math.max(minSize, newScale),
                            Math.max(minSize, newScale),
                            Math.max(minSize, newScale)
                        ));
                    }
                    
                    // Return to base position (no floating)
                    const currentPos = transform.getLocalPosition();
                    const basePos = dot.basePosition;
                    const dist = currentPos.sub(basePos).length;
                    
                    if (dist > 0.1) {
                        const lerp = getDeltaTime() * 4;
                        transform.setLocalPosition(new vec3(
                            currentPos.x + (basePos.x - currentPos.x) * lerp,
                            currentPos.y + (basePos.y - currentPos.y) * lerp,
                            currentPos.z + (basePos.z - currentPos.z) * lerp
                        ));
                    }
                    
                    // Dimmed color
                    if (!dot.isMixed && dot.material) {
                        const baseColor = dot.originalColor;
                        const dimColor = new vec4(
                            baseColor.r * 0.5,
                            baseColor.g * 0.5,
                            baseColor.b * 0.5,
                            1.0
                        );
                        dot.material.mainPass.baseColor = dimColor;
                    }
                }
            }
        });
    }
    
    /**
     * Show hint text
     */
    private _showHint(message: string): void {
        if (this.hintText) {
            this.hintText.text = message;
        }
        print("[Hint] " + message);
    }
    
    /**
     * Clear all tracks
     */
    public clearAllTracks(): void {
        this._trackData.forEach((trackData) => {
            for (const dot of trackData.dots) {
                if (dot.sceneObject) dot.sceneObject.destroy();
            }
        });
        this._trackData.clear();
        this._allDots.clear();
        print("[DotPool] Cleared all tracks");
    }
    
    /**
     * Unregister a track
     */
    public unregisterTrack(trackIndex: number): void {
        const trackData = this._trackData.get(trackIndex);
        if (trackData) {
            for (const dot of trackData.dots) {
                if (dot.sceneObject) {
                    this._allDots.delete(dot.sceneObject);
                    dot.sceneObject.destroy();
                }
            }
            this._trackData.delete(trackIndex);
            print("[DotPool] Unregistered track " + trackIndex);
        }
    }
    
    /**
     * Set volume for a track (called from slider)
     */
    public setTrackVolume(trackIndex: number, volume: number): void {
        const trackData = this._trackData.get(trackIndex);
        if (trackData) {
            trackData.volume = Math.max(0, Math.min(1, volume));
        }
    }
    
    /**
     * Get track volume
     */
    public getTrackVolume(trackIndex: number): number {
        const trackData = this._trackData.get(trackIndex);
        return trackData ? trackData.volume : 0;
    }
    
    /**
     * Get registered track count
     */
    public getRegisteredTrackCount(): number {
        return this._trackData.size;
    }
}
