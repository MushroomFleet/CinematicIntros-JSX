# Cinematic Intro Integration Guide

## CinematicIntro Component - Integration Documentation

This document provides comprehensive guidance for integrating the `CinematicIntro` component into an existing React Three.js application, particularly projects using the Starfox-style player controller architecture.

---

## Table of Contents

1. [Prerequisites Assessment](#prerequisites-assessment)
2. [Dependency Requirements](#dependency-requirements)
3. [Integration Approaches](#integration-approaches)
4. [Step-by-Step Integration](#step-by-step-integration)
5. [Connecting to Player Controller](#connecting-to-player-controller)
6. [Preset Configuration](#preset-configuration)
7. [Creating Custom Presets](#creating-custom-presets)
8. [Sequence Chaining](#sequence-chaining)
9. [Event Handling](#event-handling)
10. [Common Integration Patterns](#common-integration-patterns)
11. [Troubleshooting](#troubleshooting)

---

## Prerequisites Assessment

Before integrating the cinematic system, assess your target codebase for compatibility:

### Required Codebase Analysis

```bash
# Check for existing dependencies
cat package.json | grep -E "(react|three|@react-three)"

# Identify existing Canvas setup
grep -r "Canvas" src/ --include="*.jsx" --include="*.tsx"

# Check for existing camera controls
grep -r "useThree\|camera" src/ --include="*.jsx" --include="*.tsx"

# Identify state management approach
grep -r "useRef\|useState\|zustand\|useContext" src/ --include="*.jsx" --include="*.tsx"

# Check for existing player controller
grep -r "controlsEnabled\|playerControls\|inputEnabled" src/ --include="*.jsx" --include="*.tsx"
```

### Compatibility Checklist

| Requirement | Minimum Version | Notes |
|------------|-----------------|-------|
| React | 18.0+ | Hooks-based component with forwardRef |
| Three.js | 0.150+ | Uses CatmullRomCurve3, MathUtils |
| @react-three/fiber | 8.0+ | useFrame, useThree hooks required |
| @react-three/drei | 9.0+ | Html component for UI overlays |
| Node.js | 16+ | For development tooling |

### Architecture Requirements

```
Target Codebase Assessment Checklist:
├── Camera Management
│   ├── Is camera managed by useThree?
│   ├── Existing camera control components?
│   └── Camera position reset mechanism?
├── Player Controller
│   ├── Control enable/disable mechanism?
│   ├── How is player position tracked?
│   └── State update callbacks?
├── Game State
│   ├── Level lifecycle events?
│   ├── Boss trigger system?
│   └── Victory/defeat states?
└── Input System
    ├── Skip key availability?
    └── Gamepad support needed?
```

---

## Dependency Requirements

### Installation

```bash
# npm
npm install three @react-three/fiber @react-three/drei

# yarn
yarn add three @react-three/fiber @react-three/drei

# pnpm
pnpm add three @react-three/fiber @react-three/drei
```

### TypeScript Support (Optional)

```bash
npm install -D @types/three
```

### Type Definitions

If using TypeScript, add these type definitions:

```typescript
// types/cinematic.d.ts
import { Vector3 } from 'three';

export interface CinematicPreset {
  name: string;
  duration: number;
  pathGenerator: string;
  pathOptions: Record<string, any>;
  fovStart: number;
  fovEnd: number;
  easing: string;
  skippable: boolean;
  showSkipPrompt: boolean;
  lookAtTarget: boolean;
}

export interface CinematicRef {
  play: (preset: string, target?: Vector3, callbacks?: CinematicCallbacks) => boolean;
  stop: () => void;
  skip: () => void;
  isPlaying: () => boolean;
  getProgress: () => number;
  getCurrentPreset: () => CinematicPreset | null;
  getPresetNames: () => string[];
  createCustomPreset: (name: string, config: CinematicPreset) => void;
}

export interface CinematicCallbacks {
  onComplete?: () => void;
  onSkip?: () => void;
}
```

---

## Integration Approaches

### Approach A: Standalone Integration (Recommended for Existing Games)

Add cinematics alongside existing components:

```jsx
import { useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import CinematicIntro from './CinematicIntro';
import { GameController } from './StarfoxPlayerController';

function Game() {
  const cinematicRef = useRef();
  const [controlsEnabled, setControlsEnabled] = useState(true);
  const [playerPosition, setPlayerPosition] = useState(null);

  return (
    <Canvas>
      <CinematicIntro
        ref={cinematicRef}
        target={playerPosition}
        controlsDisabledCallback={(disabled) => setControlsEnabled(!disabled)}
      />
      
      <GameController 
        controlsEnabled={controlsEnabled}
        onStateUpdate={(state) => setPlayerPosition(state.position)}
      />
    </Canvas>
  );
}
```

### Approach B: Wrapper Component Pattern

Create a wrapper that manages cinematic state:

```jsx
import CinematicIntro from './CinematicIntro';

function CinematicGameWrapper({ children, onControlsChange }) {
  const cinematicRef = useRef();
  
  const triggerCinematic = useCallback((preset, target) => {
    return cinematicRef.current?.play(preset, target);
  }, []);

  return (
    <>
      <CinematicIntro
        ref={cinematicRef}
        controlsDisabledCallback={onControlsChange}
      />
      {typeof children === 'function' 
        ? children({ triggerCinematic })
        : children
      }
    </>
  );
}
```

### Approach C: Context-Based Integration

For complex applications with multiple cinematic triggers:

```jsx
import { createContext, useContext, useRef, useCallback } from 'react';
import CinematicIntro from './CinematicIntro';

const CinematicContext = createContext(null);

export function CinematicProvider({ children }) {
  const cinematicRef = useRef();
  
  const value = {
    play: (preset, target, callbacks) => cinematicRef.current?.play(preset, target, callbacks),
    stop: () => cinematicRef.current?.stop(),
    skip: () => cinematicRef.current?.skip(),
    isPlaying: () => cinematicRef.current?.isPlaying() || false,
  };

  return (
    <CinematicContext.Provider value={value}>
      <CinematicIntro ref={cinematicRef} />
      {children}
    </CinematicContext.Provider>
  );
}

export const useCinematic = () => useContext(CinematicContext);
```

---

## Step-by-Step Integration

### Step 1: Copy Component Files

```bash
# Copy to your components directory
cp CinematicIntro.jsx src/components/game/

# Verify imports
head -20 src/components/game/CinematicIntro.jsx
```

### Step 2: Add to Your Canvas

```jsx
// src/scenes/GameScene.jsx
import { useRef, useState, useEffect } from 'react';
import { Vector3 } from 'three';
import CinematicIntro from '../components/game/CinematicIntro';

function GameScene() {
  const cinematicRef = useRef();
  const [gameStarted, setGameStarted] = useState(false);
  const playerStartPosition = new Vector3(0, 0, 0);

  // Trigger level start cinematic
  useEffect(() => {
    if (!gameStarted) {
      cinematicRef.current?.play('levelStart', playerStartPosition, {
        onComplete: () => setGameStarted(true),
        onSkip: () => setGameStarted(true),
      });
    }
  }, []);

  return (
    <>
      <CinematicIntro
        ref={cinematicRef}
        target={playerStartPosition}
        onCinematicStart={(name) => console.log(`Starting: ${name}`)}
        onCinematicEnd={() => console.log('Cinematic complete')}
      />
      
      {/* Your game components */}
    </>
  );
}
```

### Step 3: Connect Player Controls

```jsx
function GameScene() {
  const cinematicRef = useRef();
  const [controlsEnabled, setControlsEnabled] = useState(false);
  const [playerState, setPlayerState] = useState(null);

  return (
    <>
      <CinematicIntro
        ref={cinematicRef}
        target={playerState?.position}
        controlsDisabledCallback={(disabled) => {
          setControlsEnabled(!disabled);
        }}
      />
      
      <GameController 
        enabled={controlsEnabled}
        onStateUpdate={setPlayerState}
      />
    </>
  );
}
```

### Step 4: Integrate with Game Events

```jsx
function GameScene() {
  const cinematicRef = useRef();
  const [bossSpawned, setBossSpawned] = useState(false);
  const bossPosition = useRef(new Vector3(0, 0, -100));

  // Boss spawn trigger
  const handleBossSpawn = useCallback(() => {
    setBossSpawned(true);
    cinematicRef.current?.play('bossIntro', bossPosition.current, {
      onComplete: () => {
        // Boss becomes active after cinematic
        startBossFight();
      },
    });
  }, []);

  return (
    <>
      <CinematicIntro ref={cinematicRef} />
      
      <BossSpawnTrigger onTrigger={handleBossSpawn} />
      {bossSpawned && <Boss position={bossPosition.current} />}
    </>
  );
}
```

---

## Connecting to Player Controller

### Modifying GameController for Cinematic Support

If you're using the StarfoxPlayerController, modify it to accept a controls enabled prop:

```jsx
// In StarfoxPlayerController.jsx
function GameController({ 
  onStateUpdate, 
  controlsEnabled = true,  // Add this prop
  ...props 
}) {
  const input = useInputManager();
  
  // Filter input when controls disabled
  const activeInput = useMemo(() => {
    if (!controlsEnabled) {
      return {
        moveX: 0, moveY: 0,
        aimX: 0, aimY: 0,
        boost: false, dodge: false, fire: false,
      };
    }
    return input;
  }, [input, controlsEnabled]);
  
  // Use activeInput instead of input in useFrame
  useFrame((state, delta) => {
    // ... use activeInput
  });
}
```

### State Synchronization Pattern

```jsx
function IntegratedGame() {
  const cinematicRef = useRef();
  const [playerState, setPlayerState] = useState({
    position: new Vector3(0, 0, 0),
    isInvulnerable: false,
  });
  const [cinematicActive, setCinematicActive] = useState(false);

  // Sync cinematic target with player position
  const handleStateUpdate = useCallback((state) => {
    setPlayerState(state);
  }, []);

  return (
    <Canvas>
      <CinematicIntro
        ref={cinematicRef}
        target={playerState.position}
        controlsDisabledCallback={setCinematicActive}
      />
      
      <GameController
        enabled={!cinematicActive}
        onStateUpdate={handleStateUpdate}
      />
      
      {/* UI shows cinematic state */}
      <Html fullscreen>
        {cinematicActive && <div className="cinematic-indicator" />}
      </Html>
    </Canvas>
  );
}
```

---

## Preset Configuration

### Available Built-in Presets

| Preset | Duration | Path | Best Used For |
|--------|----------|------|---------------|
| `levelStart` | 3500ms | Half Orbit | Level introduction |
| `bossIntro` | 4000ms | Zoom In | Boss reveals |
| `heroReveal` | 2500ms | Hero Shot | Player focus |
| `flyBy` | 2000ms | Fly By | Quick transitions |
| `objectiveFocus` | 3000ms | Top Down | Mission briefings |
| `quickOrbit` | 2000ms | Full Orbit | Quick showcases |
| `spiralEntry` | 4500ms | Spiral Descent | Dramatic entrances |
| `chaseCamSetup` | 1500ms | Chase Cam | Return to gameplay |
| `staticDramatic` | 2500ms | Static Hold | Tense moments |
| `victoryLap` | 5000ms | Extended Orbit | Celebrations |

### Preset Configuration Options

```jsx
const presetConfig = {
  name: 'My Preset',           // Display name
  duration: 3000,              // Duration in milliseconds
  pathGenerator: 'orbit',      // Path generator function name
  pathOptions: {               // Options passed to path generator
    radius: 10,
    height: 5,
    startAngle: 0,
    endAngle: Math.PI,
  },
  fovStart: 75,               // Starting field of view
  fovEnd: 60,                 // Ending field of view
  easing: 'easeInOutCubic',   // Easing function name
  skippable: true,            // Can player skip?
  showSkipPrompt: true,       // Show "hold to skip" UI?
  lookAtTarget: true,         // Camera looks at target?
};
```

---

## Creating Custom Presets

### At Runtime

```jsx
function GameScene() {
  const cinematicRef = useRef();

  useEffect(() => {
    // Create custom preset for your game
    cinematicRef.current?.createCustomPreset('myBossIntro', {
      name: 'Epic Boss Entrance',
      duration: 5000,
      pathGenerator: 'spiralDescent',
      pathOptions: {
        startRadius: 30,
        endRadius: 15,
        startHeight: 40,
        endHeight: 10,
        rotations: 2,
      },
      fovStart: 90,
      fovEnd: 50,
      easing: 'cinematicInOut',
      skippable: true,
      showSkipPrompt: true,
      lookAtTarget: true,
    });
  }, []);

  const triggerBoss = () => {
    cinematicRef.current?.play('myBossIntro', bossPosition);
  };
}
```

### In Source File

```jsx
// Add to CinematicPresets object in CinematicIntro.jsx

const CinematicPresets = {
  // ... existing presets
  
  myCustomPreset: {
    name: 'Custom Shot',
    duration: 3000,
    pathGenerator: 'orbit',
    pathOptions: { radius: 12, height: 4 },
    fovStart: 75,
    fovEnd: 75,
    easing: 'easeInOutSine',
    skippable: true,
    showSkipPrompt: true,
    lookAtTarget: true,
  },
};
```

### Custom Path Generators

```jsx
// Add to CameraPathGenerators object

const CameraPathGenerators = {
  // ... existing generators
  
  // Custom figure-8 path
  figure8: (target, options = {}) => {
    const { size = 10, height = 3, segments = 64 } = options;
    const points = [];
    
    for (let i = 0; i <= segments; i++) {
      const t = (i / segments) * Math.PI * 2;
      points.push(new Vector3(
        target.x + Math.sin(t) * size,
        target.y + height,
        target.z + Math.sin(t * 2) * (size / 2)
      ));
    }
    
    return new CatmullRomCurve3(points, false, 'catmullrom', 0.5);
  },
  
  // Dramatic crane shot
  craneShot: (target, options = {}) => {
    const { startHeight = 0, peakHeight = 15, endHeight = 5, distance = 8 } = options;
    
    return new CatmullRomCurve3([
      new Vector3(target.x, target.y + startHeight, target.z + distance),
      new Vector3(target.x + distance * 0.3, target.y + peakHeight, target.z + distance * 0.8),
      new Vector3(target.x + distance * 0.5, target.y + endHeight, target.z + distance * 0.5),
    ], false, 'catmullrom', 0.5);
  },
};
```

---

## Sequence Chaining

### Using CinematicSequence Component

```jsx
import { CinematicSequence } from './CinematicIntro';

function LevelIntro({ playerPosition, onComplete }) {
  const introSequence = [
    { preset: 'spiralEntry' },
    { preset: 'heroReveal', delay: 300 },
    { preset: 'flyBy', delay: 200 },
    { preset: 'chaseCamSetup' },
  ];

  return (
    <CinematicSequence
      sequence={introSequence}
      target={playerPosition}
      autoStart={true}
      onSequenceStart={() => console.log('Intro starting')}
      onSequenceComplete={onComplete}
    />
  );
}
```

### Manual Sequence Control

```jsx
function ManualSequence() {
  const cinematicRef = useRef();
  const [sequenceIndex, setSequenceIndex] = useState(0);
  
  const sequence = ['levelStart', 'heroReveal', 'chaseCamSetup'];
  
  const playNext = useCallback(() => {
    if (sequenceIndex >= sequence.length) {
      console.log('Sequence complete');
      return;
    }
    
    cinematicRef.current?.play(sequence[sequenceIndex], target, {
      onComplete: () => {
        setSequenceIndex(i => i + 1);
      },
      onSkip: () => {
        // Skip entire sequence or just current?
        setSequenceIndex(sequence.length); // Skip all
      },
    });
  }, [sequenceIndex]);
  
  useEffect(() => {
    playNext();
  }, [sequenceIndex]);

  return <CinematicIntro ref={cinematicRef} target={target} />;
}
```

### Sequences with Different Targets

```jsx
const multiTargetSequence = [
  { preset: 'levelStart', target: playerPosition },
  { preset: 'objectiveFocus', target: missionObjective, delay: 500 },
  { preset: 'bossIntro', target: bossSpawnPoint, delay: 300 },
  { preset: 'chaseCamSetup', target: playerPosition },
];
```

---

## Event Handling

### Available Callbacks

```jsx
<CinematicIntro
  ref={cinematicRef}
  target={target}
  
  // Called when any cinematic starts
  onCinematicStart={(presetName) => {
    console.log(`Starting cinematic: ${presetName}`);
    pauseGameSystems();
    playMusic('cinematic');
  }}
  
  // Called when cinematic completes naturally
  onCinematicEnd={() => {
    console.log('Cinematic complete');
    resumeGameSystems();
    playMusic('gameplay');
  }}
  
  // Called when player skips
  onCinematicSkip={() => {
    console.log('Player skipped cinematic');
    resumeGameSystems();
    playMusic('gameplay');
  }}
  
  // Called with controls state changes
  controlsDisabledCallback={(disabled) => {
    setPlayerControlsEnabled(!disabled);
    setUIVisible(!disabled);
  }}
/>
```

### Per-Play Callbacks

```jsx
cinematicRef.current?.play('bossIntro', bossPosition, {
  onComplete: () => {
    // Boss-specific completion logic
    activateBoss();
    showBossHealthBar();
  },
  onSkip: () => {
    // Handle skip differently if needed
    activateBoss();
    showBossHealthBar();
    // Maybe give player brief invulnerability
    grantInvulnerability(1000);
  },
});
```

---

## Common Integration Patterns

### Pattern 1: Level Start Cinematic

```jsx
function Level({ levelId }) {
  const cinematicRef = useRef();
  const [levelStarted, setLevelStarted] = useState(false);
  const playerSpawn = useMemo(() => getLevelSpawn(levelId), [levelId]);

  useEffect(() => {
    // Reset on level change
    setLevelStarted(false);
    
    // Play level intro
    const timer = setTimeout(() => {
      cinematicRef.current?.play('levelStart', playerSpawn, {
        onComplete: () => setLevelStarted(true),
        onSkip: () => setLevelStarted(true),
      });
    }, 500); // Brief delay for scene to load

    return () => clearTimeout(timer);
  }, [levelId]);

  return (
    <>
      <CinematicIntro ref={cinematicRef} target={playerSpawn} />
      <LevelGeometry levelId={levelId} />
      {levelStarted && <EnemySpawner levelId={levelId} />}
    </>
  );
}
```

### Pattern 2: Boss Introduction

```jsx
function BossArena({ onBossDefeated }) {
  const cinematicRef = useRef();
  const [bossState, setBossState] = useState('waiting');
  const bossSpawnPoint = new Vector3(0, 5, -50);

  const triggerBoss = useCallback(() => {
    setBossState('intro');
    
    cinematicRef.current?.play('bossIntro', bossSpawnPoint, {
      onComplete: () => setBossState('active'),
      onSkip: () => setBossState('active'),
    });
  }, []);

  const handleBossDefeat = useCallback(() => {
    setBossState('defeated');
    
    cinematicRef.current?.play('victoryLap', bossSpawnPoint, {
      onComplete: onBossDefeated,
      onSkip: onBossDefeated,
    });
  }, [onBossDefeated]);

  return (
    <>
      <CinematicIntro ref={cinematicRef} />
      <BossTriggerZone onEnter={triggerBoss} enabled={bossState === 'waiting'} />
      {bossState !== 'waiting' && (
        <Boss 
          active={bossState === 'active'} 
          onDefeated={handleBossDefeat}
        />
      )}
    </>
  );
}
```

### Pattern 3: Mission Objective Reveal

```jsx
function MissionBriefing({ objectives, onBriefingComplete }) {
  const cinematicRef = useRef();
  const [currentObjective, setCurrentObjective] = useState(0);

  useEffect(() => {
    if (currentObjective >= objectives.length) {
      onBriefingComplete();
      return;
    }

    const objective = objectives[currentObjective];
    
    cinematicRef.current?.play('objectiveFocus', objective.position, {
      onComplete: () => {
        showObjectiveText(objective.description);
        setTimeout(() => {
          setCurrentObjective(i => i + 1);
        }, 2000);
      },
      onSkip: () => {
        // Skip entire briefing
        setCurrentObjective(objectives.length);
      },
    });
  }, [currentObjective, objectives]);

  return <CinematicIntro ref={cinematicRef} />;
}
```

### Pattern 4: Death/Respawn Cinematic

```jsx
function RespawnSystem({ playerRef }) {
  const cinematicRef = useRef();
  const [isRespawning, setIsRespawning] = useState(false);
  
  const handleDeath = useCallback(() => {
    setIsRespawning(true);
    
    // Dramatic death camera
    cinematicRef.current?.play('staticDramatic', playerRef.current.position, {
      onComplete: () => {
        respawnPlayer();
        
        // Respawn reveal
        cinematicRef.current?.play('heroReveal', getSpawnPoint(), {
          onComplete: () => setIsRespawning(false),
        });
      },
    });
  }, []);

  return (
    <>
      <CinematicIntro 
        ref={cinematicRef}
        controlsDisabledCallback={(disabled) => {
          if (!disabled && isRespawning) {
            // Brief invulnerability after respawn
            grantInvulnerability(2000);
          }
        }}
      />
    </>
  );
}
```

---

## Troubleshooting

### Common Issues

| Issue | Cause | Solution |
|-------|-------|----------|
| Cinematic doesn't start | Ref not attached | Ensure `ref={cinematicRef}` is set |
| Camera jitters | Multiple camera controls | Disable OrbitControls during cinematic |
| Skip not working | Wrong key code | Check `skipKey` prop (use `'Space'` not `' '`) |
| FOV not changing | Camera not reactive | Ensure using R3F's camera via `useThree` |
| Target not updating | Stale reference | Use state or ref for dynamic targets |
| Controls still active | Callback not connected | Wire `controlsDisabledCallback` |

### Debug Mode

Add debug logging:

```jsx
<CinematicIntro
  ref={cinematicRef}
  target={target}
  onCinematicStart={(name) => {
    console.log('[Cinematic] Started:', name);
    console.log('[Cinematic] Target:', target);
  }}
  onCinematicEnd={() => console.log('[Cinematic] Ended')}
  onCinematicSkip={() => console.log('[Cinematic] Skipped')}
  controlsDisabledCallback={(disabled) => {
    console.log('[Cinematic] Controls disabled:', disabled);
  }}
/>
```

### Performance Optimization

```jsx
// Memoize target position to prevent unnecessary re-renders
const memoizedTarget = useMemo(() => {
  return playerPosition?.clone() || new Vector3(0, 0, 0);
}, [playerPosition?.x, playerPosition?.y, playerPosition?.z]);

// Use refs for frequently changing values
const targetRef = useRef(new Vector3());
useFrame(() => {
  targetRef.current.copy(playerPosition);
});
```

### Camera Control Conflicts

```jsx
// Disable other camera controls during cinematic
function Scene() {
  const [cinematicActive, setCinematicActive] = useState(false);

  return (
    <>
      <CinematicIntro controlsDisabledCallback={setCinematicActive} />
      
      {/* Only enable orbit controls when no cinematic */}
      {!cinematicActive && <OrbitControls />}
    </>
  );
}
```

---

## Quick Reference

### Exported Items

| Export | Type | Description |
|--------|------|-------------|
| `default` | Component | Main CinematicIntro component |
| `CinematicIntro` | Component | Named export of main component |
| `CinematicSequence` | Component | Sequence chaining wrapper |
| `CinematicPresets` | Object | Built-in preset configurations |
| `CameraPathGenerators` | Object | Path generation functions |
| `Easing` | Object | Easing functions |
| `CINEMATIC_CONFIG` | Object | Default configuration values |
| `useCinematicController` | Hook | Internal controller hook |
| `SkipPromptUI` | Component | Skip prompt overlay |
| `CinematicOverlayUI` | Component | Letterbox + progress overlay |

### Ref Methods

| Method | Parameters | Returns | Description |
|--------|------------|---------|-------------|
| `play` | preset, target?, callbacks? | boolean | Start a cinematic |
| `stop` | - | void | Stop immediately |
| `skip` | - | void | Trigger skip |
| `isPlaying` | - | boolean | Check if active |
| `getProgress` | - | number | Get 0-1 progress |
| `getCurrentPreset` | - | object/null | Get active preset |
| `getPresetNames` | - | string[] | List all presets |
| `createCustomPreset` | name, config | void | Add new preset |

### Easing Functions

- `linear`, `easeInQuad`, `easeOutQuad`, `easeInOutQuad`
- `easeInCubic`, `easeOutCubic`, `easeInOutCubic`
- `easeInSine`, `easeOutSine`, `easeInOutSine`
- `easeInExpo`, `easeOutExpo`, `easeInOutExpo`
- `cinematicIn`, `cinematicOut`, `cinematicInOut`

---

## Support & Resources

- **Three.js Documentation**: https://threejs.org/docs/
- **React Three Fiber**: https://docs.pmnd.rs/react-three-fiber/
- **Drei Components**: https://github.com/pmndrs/drei

---

*This integration guide covers the most common scenarios. For specific use cases or advanced customization, examine the source component directly and modify as needed.*
