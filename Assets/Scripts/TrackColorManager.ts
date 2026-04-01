/**
 * TrackColorManager.ts
 * Manages distinct colors for each audio track with subtractive (paint-like) color mixing
 * Updated to support weighted multi-track color mixing
 */

@component
export class TrackColorManager extends BaseScriptComponent {
    private static _instance: TrackColorManager;
    
    // 10 distinct, vibrant colors for tracks (paint palette)
    private readonly _trackColors: vec4[] = [
        new vec4(1.0, 0.2, 0.2, 1.0),   // 0: Crimson Red
        new vec4(1.0, 0.6, 0.0, 1.0),   // 1: Orange
        new vec4(1.0, 0.9, 0.0, 1.0),   // 2: Yellow
        new vec4(0.2, 0.8, 0.2, 1.0),   // 3: Green
        new vec4(0.0, 0.8, 0.8, 1.0),   // 4: Cyan
        new vec4(0.2, 0.4, 1.0, 1.0),   // 5: Blue
        new vec4(0.6, 0.2, 1.0, 1.0),   // 6: Purple
        new vec4(1.0, 0.4, 0.8, 1.0),   // 7: Pink
        new vec4(0.6, 0.4, 0.2, 1.0),   // 8: Brown
        new vec4(0.9, 0.9, 0.9, 1.0),   // 9: White
    ];
    
    // RYB to RGB conversion for paint-like mixing
    private readonly _rybToRgbMatrix = {
        red: new vec3(1, 0, 0),
        yellow: new vec3(1, 1, 0),
        blue: new vec3(0, 0, 1),
        orange: new vec3(1, 0.5, 0),
        green: new vec3(0, 1, 0),
        purple: new vec3(0.5, 0, 0.5),
    };

    onAwake() {
        TrackColorManager._instance = this;
        print("[TrackColorManager] Initialized with " + this._trackColors.length + " track colors");
    }

    public static getInstance(): TrackColorManager | null {
        return TrackColorManager._instance;
    }

    /**
     * Get the color assigned to a specific track index
     */
    public getColorForTrack(trackIndex: number): vec4 {
        if (trackIndex < 0 || trackIndex >= this._trackColors.length) {
            return new vec4(1, 1, 1, 1); // Default white
        }
        return this._trackColors[trackIndex];
    }

    /**
     * Mix two track colors using subtractive (paint-like) mixing
     * @param index1 First track index
     * @param index2 Second track index
     * @returns Mixed color
     */
    public mixColors(index1: number, index2: number): vec4 {
        const c1 = this.getColorForTrack(index1);
        const c2 = this.getColorForTrack(index2);
        
        return this.mixTwoColors(c1, c2);
    }

    /**
     * Mix two vec4 colors using subtractive (paint-like) mixing
     */
    public mixTwoColors(c1: vec4, c2: vec4): vec4 {
        // Subtractive color mixing (like paint)
        // Convert to CMY-like space, mix, convert back
        const cmy1 = new vec3(1 - c1.r, 1 - c1.g, 1 - c1.b);
        const cmy2 = new vec3(1 - c2.r, 1 - c2.g, 1 - c2.b);
        
        // Add CMY values (subtractive mixing)
        const mixedCmy = new vec3(
            Math.min(1, (cmy1.x + cmy2.x) / 1.5),
            Math.min(1, (cmy1.y + cmy2.y) / 1.5),
            Math.min(1, (cmy1.z + cmy2.z) / 1.5)
        );
        
        // Convert back to RGB
        return new vec4(
            Math.max(0, 1 - mixedCmy.x),
            Math.max(0, 1 - mixedCmy.y),
            Math.max(0, 1 - mixedCmy.z),
            1.0
        );
    }

    /**
     * Mix multiple track colors with volume-based weights (paint-like mixing)
     * @param trackIndices Array of track indices to mix
     * @param weights Array of weights (typically volumes) for each track
     * @returns Weighted mixed color
     */
    public mixColorsWeighted(trackIndices: number[], weights: number[]): vec4 {
        if (trackIndices.length === 0) {
            return new vec4(0.15, 0.15, 0.2, 1.0); // Dark base
        }
        
        if (trackIndices.length === 1) {
            const color = this.getColorForTrack(trackIndices[0]);
            const w = Math.min(1, weights[0]);
            return new vec4(color.r * w, color.g * w, color.b * w, 1.0);
        }
        
        // Normalize weights
        let totalWeight = 0;
        for (let i = 0; i < weights.length; i++) {
            totalWeight += weights[i];
        }
        
        if (totalWeight < 0.001) {
            return new vec4(0.15, 0.15, 0.2, 1.0);
        }
        
        // Subtractive mixing in CMY space
        let cmyR = 0, cmyG = 0, cmyB = 0;
        
        for (let i = 0; i < trackIndices.length; i++) {
            const color = this.getColorForTrack(trackIndices[i]);
            const normalizedWeight = weights[i] / totalWeight;
            
            // Convert to CMY and accumulate
            cmyR += (1 - color.r) * normalizedWeight;
            cmyG += (1 - color.g) * normalizedWeight;
            cmyB += (1 - color.b) * normalizedWeight;
        }
        
        // Apply saturation boost for paint-like richness
        const saturationBoost = 1.2;
        cmyR = Math.min(1, cmyR * saturationBoost);
        cmyG = Math.min(1, cmyG * saturationBoost);
        cmyB = Math.min(1, cmyB * saturationBoost);
        
        // Convert back to RGB
        return new vec4(
            Math.max(0, 1 - cmyR),
            Math.max(0, 1 - cmyG),
            Math.max(0, 1 - cmyB),
            1.0
        );
    }

    /**
     * Get a lighter version of a track color (for hover states)
     */
    public getLighterColor(trackIndex: number): vec4 {
        const base = this.getColorForTrack(trackIndex);
        return new vec4(
            Math.min(1, base.r + 0.3),
            Math.min(1, base.g + 0.3),
            Math.min(1, base.b + 0.3),
            1.0
        );
    }

    /**
     * Get a darker version of a track color (for pressed states)
     */
    public getDarkerColor(trackIndex: number): vec4 {
        const base = this.getColorForTrack(trackIndex);
        return new vec4(
            base.r * 0.6,
            base.g * 0.6,
            base.b * 0.6,
            1.0
        );
    }

    /**
     * Interpolate between two colors
     */
    public lerpColor(from: vec4, to: vec4, t: number): vec4 {
        return new vec4(
            from.r + (to.r - from.r) * t,
            from.g + (to.g - from.g) * t,
            from.b + (to.b - from.b) * t,
            1.0
        );
    }

    /**
     * Get total number of available track colors
     */
    public getColorCount(): number {
        return this._trackColors.length;
    }
}

