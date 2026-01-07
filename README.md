# 🎬 CinematicIntro.jsx

**Orchestrated cinematic camera movements for Three.js / React Three Fiber games**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![React](https://img.shields.io/badge/React-18+-61DAFB?logo=react&logoColor=white)](https://reactjs.org/)
[![Three.js](https://img.shields.io/badge/Three.js-r150+-black?logo=three.js&logoColor=white)](https://threejs.org/)

A React component for creating professional cinematic camera sequences in Three.js games. Originally designed for STARFOX 64-style rail shooters, this component provides preset-based camera orchestration for level intros, boss reveals, victory sequences, and more.

---

## ✨ Features

- **🎥 10 Built-in Camera Presets** — Level start orbits, boss introductions, hero reveals, fly-bys, and more
- **📐 8 Path Generators** — Orbital, zoom, spiral, fly-by, and custom spline-based camera paths
- **⏱️ 13 Easing Functions** — Including cinematic-specific curves for dramatic effect
- **⏭️ Skippable Cutscenes** — Hold-to-skip with visual progress feedback
- **🎯 FOV Animation** — Dynamic field-of-view transitions for zoom effects
- **🎮 Control Integration** — Automatic player control disabling during cinematics
- **🔗 Sequence Chaining** — Chain multiple presets for complex intro sequences
- **⚙️ Runtime Customization** — Create custom presets and path generators on the fly

---

## 🚀 Quick Start

```jsx
import { useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { Vector3 } from 'three';
import CinematicIntro from './CinematicIntro';

function Game() {
  const cinematicRef = useRef();
  const playerPosition = new Vector3(0, 0, 0);

  const startLevelIntro = () => {
    cinematicRef.current?.play('levelStart', playerPosition);
  };

  return (
    <Canvas>
      <CinematicIntro
        ref={cinematicRef}
        target={playerPosition}
        onCinematicEnd={() => console.log('Ready to play!')}
      />
      {/* Your game components */}
    </Canvas>
  );
}
```

---

## 🎮 Live Demo

**Open `demo.html` in your browser for an interactive preview of all camera presets.**

The demo showcases:
- All 10 built-in camera presets with one-click activation
- Hold-to-skip functionality (hold SPACE)
- Letterbox cinematic overlay effects
- Progress bar visualization
- Complete API documentation

> 💡 No build step required — just open the HTML file directly in any modern browser.

---

## 📦 Installation

### Dependencies

```bash
npm install three @react-three/fiber @react-three/drei
```

### Add to Your Project

Copy `CinematicIntro.jsx` to your components directory:

```bash
cp CinematicIntro.jsx src/components/game/
```

---

## 🎬 Available Presets

| Preset | Duration | Camera Movement | Use Case |
|--------|----------|-----------------|----------|
| `levelStart` | 3.5s | Half orbit around player | Level introduction |
| `bossIntro` | 4.0s | Dramatic zoom-in | Boss arrival reveal |
| `heroReveal` | 2.5s | Low-angle hero shot | Player showcase |
| `flyBy` | 2.0s | Sweeping horizontal pass | Quick action shot |
| `objectiveFocus` | 3.0s | Top-down reveal | Mission briefing |
| `quickOrbit` | 2.0s | Fast 360° orbit | Quick target showcase |
| `spiralEntry` | 4.5s | Spiral descent | Dramatic entrance |
| `chaseCamSetup` | 1.5s | Transition to chase cam | Return to gameplay |
| `staticDramatic` | 2.5s | Static with FOV zoom | Tense moments |
| `victoryLap` | 5.0s | Extended celebration orbit | Victory sequence |

---

## 🔧 API Reference

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `target` | `Vector3` | — | Default focus target for camera |
| `enabled` | `boolean` | `true` | Enable/disable component |
| `showOverlay` | `boolean` | `true` | Show letterbox + progress UI |
| `showSkipPrompt` | `boolean` | `true` | Show "hold to skip" prompt |
| `skipKey` | `string` | `'Space'` | Key code for skip action |
| `onCinematicStart` | `function` | — | Called when cinematic begins |
| `onCinematicEnd` | `function` | — | Called on completion |
| `onCinematicSkip` | `function` | — | Called when skipped |
| `controlsDisabledCallback` | `function` | — | Notifies control state changes |

### Ref Methods

```jsx
const cinematicRef = useRef();

// Play a preset
cinematicRef.current.play('bossIntro', targetPosition, {
  onComplete: () => startBossFight(),
  onSkip: () => startBossFight(),
});

// Control methods
cinematicRef.current.stop();           // Stop immediately
cinematicRef.current.skip();           // Trigger skip
cinematicRef.current.isPlaying();      // Check if active
cinematicRef.current.getProgress();    // Get 0-1 progress

// Customization
cinematicRef.current.getPresetNames();                    // List all presets
cinematicRef.current.createCustomPreset('myShot', {...}); // Add custom preset
```

---

## 🔗 Sequence Chaining

Chain multiple cinematics for complex intro sequences:

```jsx
import { CinematicSequence } from './CinematicIntro';

const introSequence = [
  { preset: 'spiralEntry' },
  { preset: 'heroReveal', delay: 300 },
  { preset: 'chaseCamSetup' },
];

<CinematicSequence
  sequence={introSequence}
  target={playerPosition}
  autoStart={true}
  onSequenceComplete={() => setGameStarted(true)}
/>
```

---

## 📖 Integration Guide

For detailed integration instructions, see **[cinematic-integration.md](./cinematic-integration.md)**

The integration guide covers:
- Prerequisites assessment for your codebase
- Three integration approaches (standalone, wrapper, context-based)
- Connecting with player controllers
- Creating custom presets and path generators
- Common patterns (level start, boss intro, respawn systems)
- Troubleshooting common issues

---

## 🎯 Use Cases

### Level Start
```jsx
useEffect(() => {
  cinematicRef.current?.play('levelStart', playerSpawn, {
    onComplete: () => setGameStarted(true),
  });
}, []);
```

### Boss Introduction
```jsx
const handleBossSpawn = () => {
  cinematicRef.current?.play('bossIntro', bossPosition, {
    onComplete: () => activateBoss(),
  });
};
```

### Victory Celebration
```jsx
const handleBossDefeat = () => {
  cinematicRef.current?.play('victoryLap', bossPosition, {
    onComplete: () => showResultsScreen(),
  });
};
```

---

## 🛠️ Custom Presets

Create your own camera movements:

```jsx
cinematicRef.current?.createCustomPreset('epicReveal', {
  name: 'Epic Reveal',
  duration: 4000,
  pathGenerator: 'spiralDescent',
  pathOptions: {
    startRadius: 30,
    endRadius: 10,
    startHeight: 40,
    endHeight: 5,
    rotations: 2,
  },
  fovStart: 90,
  fovEnd: 50,
  easing: 'cinematicInOut',
  skippable: true,
  showSkipPrompt: true,
  lookAtTarget: true,
});
```

---

## 📁 Repository Structure

```
CinematicIntros-JSX/
├── CinematicIntro.jsx       # Main React component
├── demo.html                # Interactive demo (open in browser)
├── cinematic-integration.md # Detailed integration guide
└── README.md                # This file
```

---

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Add new camera path generators
- Create additional preset configurations
- Improve easing functions
- Enhance documentation

---

## 📄 License

MIT License — feel free to use in personal and commercial projects.

---

## 📚 Citation

### Academic Citation

If you use this codebase in your research or project, please cite:

```bibtex
@software{cinematic_intros_jsx,
  title = {CinematicIntros-JSX: Orchestrated Cinematic Camera Movements for Three.js/React Games},
  author = {Drift Johnson},
  year = {2025},
  url = {https://github.com/MushroomFleet/CinematicIntros-JSX},
  version = {1.0.0}
}
```

### Donate

[![Ko-Fi](https://cdn.ko-fi.com/cdn/kofi3.png?v=3)](https://ko-fi.com/driftjohnson)
