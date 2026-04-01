// HintTextManager.ts
// Unified hint system for VIBE MIDI AI
// Owns ALL hint display logic: selection flow + dot pool tutorial
// Spectacles 2024 / Lens Studio 5.15.x

import { setTimeout, clearTimeout } from "SpectaclesInteractionKit.lspkg/Utils/FunctionTimingUtils";

@component
export class HintTextManager extends BaseScriptComponent {

    @input
    @hint("The single Text component used for ALL hints in the experience")
    hintText: Text;

    @input
    @hint("Optional background panel shown with hints")
    @allowUndefined
    hintBackground: SceneObject;

    @input
    @hint("Seconds to wait after selection completes before starting dot pool tutorial")
    tutorialDelay: number = 2.0;

    @input
    @hint("Seconds each dot pool tutorial step is shown")
    tutorialInterval: number = 5.0;

    // ── Singleton ──────────────────────────────────────────────────────────────
    private static _instance: HintTextManager;
    public static getInstance(): HintTextManager | null {
        return HintTextManager._instance ?? null;
    }

    // ── Internal state ─────────────────────────────────────────────────────────

    // Selection state (set by SecondaryUIController)
    private _selectedVibe: string = "";
    private _lockedCategory: string = "";
    private _itemCount: number = 0;       // non-vibe items selected
    private _currentCategory: string = "";

    private readonly MIN_ITEMS = 2;
    private readonly MAX_ITEMS = 10;

    private _vibeBPM: { [key: string]: number } = {
        "Nature": 85,  "Medieval": 75,  "Upbeat": 120,  "Chill": 80,
        "Energetic": 128, "Melancholic": 70, "Dreamy": 75, "Epic": 90,
        "Mysterious": 85, "Romantic": 72,  "Nostalgic": 88, "Futuristic": 118,
        "Peaceful": 65,  "Intense": 140,  "Ethereal": 70,  "Urban": 95,
        "Tropical": 100, "Dramatic": 85,  "Playful": 110,  "Inspirational": 92,
        "Cinematic": 80, "Funky": 105,   "Retro": 115,   "Ambient": 60,
        "Dark": 78,    "Festive": 125,  "Soothing": 65,  "Whimsical": 108,
        "Elegant": 76,  "Suspenseful": 82
    };

    // Dot pool tutorial
    private _dotPoolMessages: string[] = [
        "👆 POKE a colored dot to PLAY a track",
        "✊ GRAB and STRETCH a dot to raise volume (+10%)",
        "✊ GRAB and SHRINK a dot to lower volume (-10%)",
        "🤏 PINCH two different dots together to MIX tracks",
        "👆👆 DOUBLE-POKE a dot to STOP or UNMIX",
        "🎨 Mixed colors show which tracks are combined!",
    ];
    private _tutorialIndex: number = 0;
    private _tutorialActive: boolean = false;
    private _tutorialStarted: boolean = false; // only fires once per session

    // Timeout handle
    private _timeout: any = null;

    // ── Lifecycle ──────────────────────────────────────────────────────────────

    onAwake() {
        HintTextManager._instance = this;

        this.createEvent("OnStartEvent").bind(() => {
            this._show(this._selectionHint());
        });
    }

    onDestroy() {
        if (HintTextManager._instance === this) {
            HintTextManager._instance = null;
        }
        this._clearTimeout();
    }

    // ── Public API called by SecondaryUIController ─────────────────────────────

    /** Call when the user selects a vibe */
    public onVibeSelected(vibe: string): void {
        this._selectedVibe = vibe;
        this._show(this._selectionHint());
    }

    /** Call when the vibe is cleared */
    public onVibeCleared(): void {
        this._selectedVibe = "";
        this._stopTutorial();
        this._show(this._selectionHint());
    }

    /** Call when a non-vibe category is locked */
    public onCategoryLocked(category: string): void {
        this._lockedCategory = category;
        this._refreshSelectionOrTutorial();
    }

    /** Call when the locked category is cleared */
    public onCategoryUnlocked(): void {
        this._lockedCategory = "";
        this._refreshSelectionOrTutorial();
    }

    /** Call whenever the non-vibe item count changes */
    public onItemCountChanged(count: number): void {
        this._itemCount = count;
        this._refreshSelectionOrTutorial();
    }

    /** Call when the active scroll category changes (Vibes / Genres / Instruments) */
    public onCategoryChanged(category: string): void {
        this._currentCategory = category;
        this._refreshSelectionOrTutorial();
    }

    /**
     * Show a transient warning/contextual message.
     * Immediately preempts whatever is showing, including the tutorial.
     * After `duration` seconds the system returns to the appropriate hint.
     */
    public showContextual(message: string, duration: number = 3.0): void {
        this._stopTutorial();
        this._clearTimeout();

        this._show(message);

        this._timeout = setTimeout(() => {
            this._timeout = null;
            this._refreshSelectionOrTutorial();
        }, duration * 1000);
    }

    // ── Dot pool action shortcuts (called from dot/interaction scripts) ─────────

    public showPlayHint(colorName?: string): void {
        this.showContextual(colorName ? `▶ Playing ${colorName}` : "👆 POKE a dot to play", 2);
    }

    public showVolumeChange(delta: number): void {
        const sign = delta > 0 ? "+" : "";
        this.showContextual(`Volume ${sign}${Math.round(delta * 100)}%`, 1.5);
    }

    public showMixHint(colorA?: string, colorB?: string): void {
        const msg = (colorA && colorB) ? `${colorA} + ${colorB} mixed!` : "🤏 Bring two dots together to MIX";
        this.showContextual(msg, 2.5);
    }

    public showUnmixHint(): void {
        this.showContextual("👆👆 DOUBLE-POKE mixed dot to separate", 3);
    }

    public showTrackStopped(): void {
        this.showContextual("⏹ Track stopped", 1.5);
    }

    public showGenerating(): void {
        this.showContextual("🎵 Generating music...", 5);
    }

    public showReady(): void {
        this.showContextual("✨ Ready! Poke a dot to play", 4);
    }

    public showError(message: string): void {
        this.showContextual(`❌ ${message}`, 4);
    }

    // ── Private: selection hint text ───────────────────────────────────────────

    /** Builds the appropriate selection-phase hint string for current state */
    private _selectionHint(): string {
        if (this._selectedVibe === "") {
            return "◎ STEP 1: SELECT A VIBE [CH16]";
        }

        const bpm = this._vibeBPM[this._selectedVibe] ?? 90;
        const vibeLine = `◎ VIBE: ${this._selectedVibe.toUpperCase()} @ ${bpm} BPM`;

        if (this._itemCount === 0) {
            return `║ STEP 2: LOAD 2–10 CONTROLS\n` +
                   `▣ GENRES [CH1–5]  ● INSTRUMENTS [CH1–4]\n` +
                   vibeLine;
        }

        const ready = this._itemCount >= this.MIN_ITEMS
            ? "▶ READY"
            : `◁ NEED ${this.MIN_ITEMS - this._itemCount} MORE`;

        const sym = this._lockedCategory === "Genres" ? "▣" : "●";
        return `${sym} ${this._lockedCategory.toUpperCase()}: ${this._itemCount}/${this.MAX_ITEMS}  ${ready}\n` +
               vibeLine;
    }

    /** True when the user has a vibe + at least MIN_ITEMS selected */
    private _isSelectionComplete(): boolean {
        return this._selectedVibe !== "" && this._itemCount >= this.MIN_ITEMS;
    }

    // ── Private: tutorial ──────────────────────────────────────────────────────

    private _refreshSelectionOrTutorial(): void {
        // If a contextual timeout is pending, let it finish — it will call us back
        if (this._timeout !== null) return;

        if (this._isSelectionComplete()) {
            if (!this._tutorialStarted) {
                this._tutorialStarted = true;
                this._timeout = setTimeout(() => {
                    this._timeout = null;
                    this._startTutorial();
                }, this.tutorialDelay * 1000);
            } else if (!this._tutorialActive) {
                // Selection is complete but tutorial already ran — stay silent
                // (dot pool contextual hints will surface naturally from interactions)
            }
            // If tutorial is active it's already cycling — don't interrupt
        } else {
            this._stopTutorial();
            this._show(this._selectionHint());
        }
    }

    private _startTutorial(): void {
        this._tutorialActive = true;
        this._tutorialIndex = 0;
        this._showNextTutorialStep();
    }

    private _stopTutorial(): void {
        this._tutorialActive = false;
        this._clearTimeout();
    }

    private _showNextTutorialStep(): void {
        if (!this._tutorialActive) return;

        if (this._tutorialIndex >= this._dotPoolMessages.length) {
            // Cycle back silently — user can always re-trigger hints via interaction
            this._tutorialActive = false;
            return;
        }

        this._show(this._dotPoolMessages[this._tutorialIndex]);
        this._tutorialIndex++;

        this._timeout = setTimeout(() => {
            this._timeout = null;
            this._showNextTutorialStep();
        }, this.tutorialInterval * 1000);
    }

    // ── Private: display helpers ───────────────────────────────────────────────

    private _show(message: string): void {
        if (this.hintText) {
            this.hintText.text = message;
            this.hintText.enabled = true;
        }
        if (this.hintBackground) {
            this.hintBackground.enabled = true;
        }
    }

    private _clearTimeout(): void {
        if (this._timeout !== null) {
            clearTimeout(this._timeout);
            this._timeout = null;
        }
    }
}