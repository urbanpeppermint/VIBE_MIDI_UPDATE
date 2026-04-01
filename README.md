# 🎛️ VIBE MIDI (AI) v2.0

## Gesture-Controlled AI Music Mixing for Snap Spectacles

Transform your AR space into an immersive DJ experience. Generate up to **10 simultaneous AI music tracks** using **Google's Lyria model**, then mix them with **intuitive dot-based hand gestures** — pinch, stretch, shrink, and collide colorful floating orbs to control your sound.

[![Lens Studio](https://img.shields.io/badge/Lens%20Studio-5.x-yellow)](https://developers.snap.com/lens-studio)
[![Spectacles](https://img.shields.io/badge/Spectacles-2024-00D4FF)](https://developers.snap.com/spectacles)
[![Google Lyria](https://img.shields.io/badge/Google-Lyria-4285F4)](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/music/generate-music)
[![TypeScript](https://img.shields.io/badge/TypeScript-100%25-3178C6)](https://www.typescriptlang.org/)

---

## 🎬 Demo Video

[Watch Demo on YouTube](https://youtu.be/Yn6YRA2_uvo)

---

## ✨ What's New in v2.0

| Feature | v1.0 | v2.0 |
|---------|------|------|
| **Track Control** | Sliders only | **Dots + Sliders** |
| **Play/Stop** | Button press | **Pinch a dot** |
| **Volume Up** | Drag slider | **Stretch a dot** |
| **Volume Down** | Drag slider | **Shrink a dot** |
| **Mix Tracks** | Adjust sliders | **Collide two dots** |
| **Stop Mixed** | Close tracks | **Double-pinch dot** |
| **3D Objects** | AI-generated (slow) | **Removed** (faster!) |
| **Visual Focus** | 3D models | **Beautiful floating dots** |
| **Initial Volume** | 0% (muted) | **60% (ready to hear)** |

### Why We Removed 3D Generation

The Snap3D AI object generation was:
- ❌ **Slow** — 5-15 second delay per track
- ❌ **Inconsistent** — Quality varied wildly
- ❌ **Distracting** — Drew attention from the music
- ❌ **Failure-prone** — API errors broke the experience

The new dot system is:
- ✅ **Instant** — Dots appear immediately
- ✅ **Beautiful** — Carefully chosen aesthetic colors
- ✅ **Interactive** — Direct gesture control
- ✅ **Reliable** — No external API dependency

---

## 🎮 How To Mix — Gesture Guide

### The New Dot Interaction System

```
┌─────────────────────────────────────────────────────────────────┐
│                     DOT GESTURES                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  👆 PINCH DOT                                                   │
│  └─▶ Play track (if stopped) or Stop track (if playing)        │
│                                                                 │
│  👆👆 DOUBLE-PINCH (within 0.5s)                                │
│  └─▶ Stop track completely                                     │
│  └─▶ If mixed: Dissolve mix, stop both tracks                  │
│                                                                 │
│  🤏 GRAB + STRETCH                                              │
│  └─▶ Increase volume by 10%                                    │
│  └─▶ Each dot can only be stretched once (use another dot)     │
│                                                                 │
│  🤏 GRAB + SHRINK                                               │
│  └─▶ Decrease volume by 10%                                    │
│  └─▶ Each dot can only be shrunk once (use another dot)        │
│                                                                 │
│  🤏🤏 DRAG TWO DOTS TOGETHER                                    │
│  └─▶ Collide = Mix tracks!                                     │
│  └─▶ Both dots change to blended color                         │
│  └─▶ Both tracks play at their current volumes                 │
│                                                                 │
│  ✋ GRAB + MOVE                                                  │
│  └─▶ Reposition dot in 3D space                                │
│  └─▶ Dot stays where you release it                            │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Visual States

```
STOPPED (not playing):
├─▶ Dots are STATIC (no floating)
├─▶ Dots are SMALL (minimum size)
├─▶ Colors are DIMMED (60% brightness)
└─▶ Pinch any dot to start playing

PLAYING (active):
├─▶ Dots FLOAT gently in 3D space
├─▶ Dots PULSE with the music
├─▶ Colors are VIBRANT and glowing
└─▶ Size reflects current volume

MIXED (two tracks combined):
├─▶ Both track dots show BLENDED color
├─▶ Both tracks play simultaneously
├─▶ Double-pinch to dissolve and stop both
└─▶ Original colors restore on dissolve
```

### Volume Control With Dots

```
    Each track has 10 dots
    Each dot = one volume adjustment opportunity
    
    STARTING VOLUME: 60%
    
    To reach 100%:  Stretch 4 different dots (+40%)
    To reach 0%:    Shrink 6 different dots (-60%)
    
    ┌─────────────────────────────────────────┐
    │  Dot 1: [Stretched] → +10%              │
    │  Dot 2: [Stretched] → +10%              │
    │  Dot 3: [Normal]                        │
    │  Dot 4: [Shrunk]    → -10%              │
    │  Dot 5: [Normal]                        │
    │  ...                                    │
    │  Current Volume: 70%                    │
    └─────────────────────────────────────────┘
    
    Note: You can still use sliders for precise control!
```

---

## 🎨 Beautiful Color Palette

Each track gets a unique, aesthetically pleasing color:

| Track | Color | RGB |
|-------|-------|-----|
| 0 | 🔴 Vibrant Coral | `(1.0, 0.4, 0.4)` |
| 1 | 🟠 Warm Sunset | `(1.0, 0.6, 0.2)` |
| 2 | 🟡 Sunflower Gold | `(1.0, 0.85, 0.2)` |
| 3 | 🟢 Fresh Mint | `(0.3, 0.95, 0.5)` |
| 4 | 🔵 Electric Cyan | `(0.2, 0.9, 0.95)` |
| 5 | 💙 Ocean Blue | `(0.3, 0.5, 1.0)` |
| 6 | 💜 Soft Violet | `(0.6, 0.4, 1.0)` |
| 7 | 🟣 Orchid Purple | `(0.85, 0.3, 0.8)` |
| 8 | 💗 Rose Pink | `(1.0, 0.5, 0.6)` |
| 9 | ⚪ Pearl White | `(0.95, 0.95, 1.0)` |

### Color Mixing (Paint-Style)

When two tracks are mixed, colors blend like real paint:

```
Coral + Cyan    = Soft Purple
Orange + Blue   = Muted Brown
Yellow + Violet = Warm Gray
Mint + Pink     = Light Lavender
```

The mixing uses a subtractive color formula for natural-looking results.

---

## 🏆 Key Features

| Feature | Description |
|---------|-------------|
| **10 Simultaneous Tracks** | First documented multi-layer `DynamicAudioOutput` implementation |
| **Gesture-Based Control** | Pinch, stretch, shrink, collide — no buttons needed |
| **Real-time Volume** | Byte-level PCM processing at 48kHz |
| **Dot Persistence** | Dots stay where you place them in 3D space |
| **Visual Feedback** | Dots animate only when track is playing |
| **Color Mixing** | Paint-like blending when tracks combine |
| **Dual Control** | Use dots OR sliders — your choice |
| **60% Initial Volume** | Tracks are audible immediately |
| **No 3D Generation Delay** | Instant visual feedback |

---

## 📐 Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        USER INPUT                               │
│                 (Hand Gestures / Spectacles)                    │
└────────────────────────────┬────────────────────────────────────┘
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                  SecondaryUIController.ts                       │
│              MIDI-Style Menu & Selection Flow                   │
│         ◎ Vibes → ▣ Genres / ● Instruments → Generate          │
└────────────────────────────┬────────────────────────────────────┘
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                  SelectionController.ts                         │
│                Validation & State Management                    │
│          (1 Vibe required + 2-10 Genres OR Instruments)        │
└────────────────────────────┬────────────────────────────────────┘
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    MusicGenerator.ts                            │
│                  AI Content Pipeline                            │
│                                                                 │
│    ┌──────────┐      ┌──────────┐                              │
│    │  Gemini  │ ───▶ │  Lyria   │                              │
│    │ (Prompt) │      │ (Audio)  │                              │
│    └──────────┘      └──────────┘                              │
│                            │                                    │
│                            ▼                                    │
│                    Raw PCM Uint8Array                           │
│                      (48kHz Stereo)                             │
└───────────────┬────────────────────────┬────────────────────────┘
                │                        │
                ▼                        ▼
┌───────────────────────────┐  ┌─────────────────────────────────┐
│   AudioLayerManager.ts    │  │     DotPoolVisualizer.ts        │
│   🔊 10-Channel Mixer     │  │     🔮 Gesture Control          │
│                           │  │                                 │
│  • Byte-level volume      │◀─│  • Pinch to play/stop           │
│  • Layer state tracking   │  │  • Stretch/shrink for volume    │
│  • Play/stop per layer    │  │  • Collision for mixing         │
│  • 150ms debouncing       │  │  • Position persistence         │
│                           │  │  • Beautiful animations         │
└───────────────────────────┘  └─────────────────────────────────┘
                │                        │
                ▼                        ▼
┌─────────────────────────────────────────────────────────────────┐
│                      MusicObject.ts                             │
│                   Per-Track Controller                          │
│                                                                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐             │
│  │   Frame     │  │   Slider    │  │ Play Button │             │
│  │  + Title    │  │  (Volume)   │  │ Close Button│             │
│  │  + Color    │  │  (Colored)  │  │  (Colored)  │             │
│  └─────────────┘  └─────────────┘  └─────────────┘             │
│                                                                 │
│  • Syncs with DotPoolVisualizer                                │
│  • Syncs with AudioLayerManager                                │
│  • Color-coded UI elements                                     │
│  • NO 3D generation (removed)                                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🎹 Dual Control System

You have **two ways** to control each track:

### Option 1: Dot Gestures (Immersive)
```
┌─────────────────────────────────────────────┐
│                                             │
│      ●  ●      Floating dots                │
│   ●        ●   10 per track                 │
│      ●  ●      Each is interactive          │
│   ●        ●                                │
│      ●  ●                                   │
│                                             │
│   Pinch = Play    Stretch = Volume Up       │
│   Shrink = Volume Down    Collide = Mix     │
│                                             │
└─────────────────────────────────────────────┘
```

### Option 2: Sliders (Precise)
```
┌─────────────────────────────────────────────┐
│                                             │
│  Track: Jazz                                │
│  ║████████████░░░░░░│ 60%                   │
│  [▶ Play] [✕ Close]                         │
│                                             │
│   Drag slider for exact volume control      │
│   Press Play to apply changes               │
│                                             │
└─────────────────────────────────────────────┘
```

**Both systems stay in sync!** 
- Stretch a dot → Slider updates
- Move slider → Dot size updates

---

## 📁 Project Structure

```
Assets/
├── Scripts/
│   │
│   ├── # CORE AUDIO ENGINE
│   ├── AudioLayerManager.ts       # 🔑 10-channel mixer + state tracking
│   ├── MusicGenerator.ts          # Lyria API + track spawning
│   ├── MusicObject.ts             # Per-track UI controller (no 3D!)
│   ├── MusicPlayer.ts             # Fallback single-track player
│   │
│   ├── # DOT VISUALIZATION & INTERACTION
│   ├── DotPoolVisualizer.ts       # 🔮 Gesture control + animations
│   ├── TrackColorManager.ts       # Dynamic color assignment + mixing
│   ├── CanvasColorMixer.ts        # Background color blending
│   │
│   ├── # UI & SELECTION
│   ├── SecondaryUIController.ts   # MIDI menu system
│   ├── SelectionController.ts     # Selection state + validation
│   ├── Adder.ts                   # Menu button component
│   ├── PromptObject.ts            # Selection list item
│   ├── CategoryButtonStyler.ts    # MIDI symbol styling
│   │
│   └── # UTILITIES
│       └── ASRQueryController.ts  # Voice input (optional)
│
├── Data/
│   ├── VibesData.ts               # 30 vibes + emojis + BPM mapping
│   ├── GenresData.ts              # 34 genres + MIDI control types
│   └── InstrumentsData.ts         # 34 instruments + MIDI control types
│
└── Prefabs/
    ├── MusicObject.prefab         # Track UI frame (no 3D object)
    ├── Dot.prefab                 # Interactive sphere with SIK
    ├── PromptObj.prefab           # Selection list item
    └── Slider.prefab              # Volume fader
```

---

## 🔧 Key Scripts Explained

### AudioLayerManager.ts
```typescript
// New methods added in v2.0:
isLayerPlaying(index: number): boolean    // Check if playing
playLayer(index: number): void            // Replay stored audio
stopLayer(index: number): void            // Stop playback
loadAudioToLayer(index: number, data: Uint8Array): void  // Store without playing
hasAudioData(index: number): boolean      // Check if audio ready
```

### DotPoolVisualizer.ts
```typescript
// Core interaction methods:
registerTrack(index: number, name: string, color: vec4): void
unregisterTrack(index: number): void

// Dot state queries:
getTrackVolume(index: number): number
isTrackPlaying(index: number): boolean
setTrackVolume(index: number, volume: number): void

// External control:
playTrackExternal(index: number): void
stopTrackExternal(index: number): void
```

### MusicObject.ts (Simplified)
```typescript
// Removed in v2.0:
// - Snap3DObject reference
// - _generateObjectForDisplayTitle()
// - All Snap3D imports

// Added in v2.0:
setTrackIndex(index: number): void  // Connect to DotPoolVisualizer
```

---

## 🚀 Quick Start

1. **Clone the repo**
   ```bash
   git clone https://github.com/urbanpeppermint/VIBE_MIDI_AI.git
   ```

2. **Open in Lens Studio 5.x**

3. **Configure Remote Service Gateway credentials**
   - Google Lyria API
   - Google Gemini API

4. **Create Dot Prefab** (if not exists)
   - Sphere mesh with emissive material
   - Add `Interactable` component (SIK)
   - Add `InteractableManipulation` component (SIK)
   - Add `Collider` component

5. **Push to Spectacles**

6. **Start mixing with gestures!**

---

## 🎯 Recommended Workflow

```
┌─────────────────────────────────────────────────────────────────┐
│                    BEST EXPERIENCE FLOW                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1️⃣  SELECT VIBE                                                │
│  └─▶ This locks BPM for ALL tracks (e.g., "Chill" = 80 BPM)    │
│                                                                 │
│  2️⃣  CHOOSE 2-10 TRACKS                                         │
│  └─▶ Pick Genres OR Instruments                                │
│                                                                 │
│  3️⃣  GENERATE                                                   │
│  └─▶ Lyria creates 30-second seamless loops                    │
│  └─▶ Dots appear immediately (no 3D wait!)                     │
│                                                                 │
│  4️⃣  PINCH DOTS TO PLAY                                         │
│  └─▶ Each track starts at 60% volume                           │
│  └─▶ Dots begin floating and pulsing                           │
│                                                                 │
│  5️⃣  STRETCH/SHRINK FOR VOLUME                                  │
│  └─▶ Each dot = one +10% or -10% adjustment                    │
│  └─▶ Or use sliders for precise control                        │
│                                                                 │
│  6️⃣  COLLIDE DOTS TO MIX                                        │
│  └─▶ Drag two different-colored dots together                  │
│  └─▶ Colors blend, both tracks play                            │
│                                                                 │
│  7️⃣  DOUBLE-PINCH TO STOP/UNMIX                                 │
│  └─▶ Quick double-pinch stops the track                        │
│  └─▶ On mixed tracks: dissolves mix, stops both                │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📊 Performance Comparison

| Metric | v1.0 (with 3D) | v2.0 (dots only) |
|--------|----------------|------------------|
| Track ready time | 10-20s | **Instant** |
| API failures | ~15% | **0%** |
| Visual consistency | Variable | **Perfect** |
| Interaction options | Buttons only | **Gestures + Buttons** |
| User immersion | Medium | **High** |
| Code complexity | Higher | **Lower** |

---

## 🔮 Future Vision

- [ ] **Sound wave visualizer** — Line that reacts to audio beats
- [ ] **Effects processing** — EQ, reverb, filter controls on dots
- [ ] **Save/load mixes** — Persist user creations
- [ ] **Collaborative mixing** — Multi-user shared sessions
- [ ] **Voice commands** — "Mix tracks 1 and 3"
- [ ] **Beat detection** — True audio-reactive animations

---

## 📚 Resources

| Resource | Link |
|----------|------|
| Google Lyria | [Music Generation Docs](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/music/generate-music) |
| Google Gemini | [API Documentation](https://ai.google.dev/gemini-api/docs) |
| Snap Spectacles | [Developer Portal](https://developers.snap.com/spectacles) |
| Lens Studio | [Documentation](https://developers.snap.com/lens-studio) |
| Spectacles Interaction Kit | [Getting Started](https://developers.snap.com/spectacles/spectacles-frameworks/spectacles-interaction-kit/get-started) |
| Spectacles UI Kit | [Getting Started](https://developers.snap.com/spectacles/spectacles-frameworks/spectacles-ui-kit/get-started) |

---

## 🙏 Acknowledgments

- **Snap** — For Spectacles, Lens Studio, and the AI Music Gen template
- **Google** — For Lyria and Gemini APIs
- **Spectacles Community** — For feedback and inspiration
- **Forouzan Salsabili** — For sharing valuable resources

---

## 📄 License

MIT License — Use this code, build on it, make something amazing.

---

<div align="center">

*Built with 🎧 and ✨*

**v2.0 — Now with gesture-controlled dot mixing!**

**Pinch. Stretch. Collide. Create.** 🚀

</div>
