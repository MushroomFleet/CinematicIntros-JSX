import React, { useRef, useState, useEffect, useCallback, useMemo, useImperativeHandle, forwardRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3, Quaternion, Euler, MathUtils, CatmullRomCurve3 } from 'three';
import { Html } from '@react-three/drei';

// ============================================================================
// CONSTANTS & CONFIGURATION
// ============================================================================
const CINEMATIC_CONFIG = {
  // Timing defaults
  DEFAULT_DURATION: 3000,
  TRANSITION_SPEED: 0.03,
  SKIP_HOLD_DURATION: 500,
  
  // Camera defaults
  DEFAULT_FOV: 75,
  CINEMATIC_FOV: 60,
  WIDE_FOV: 90,
  CLOSE_FOV: 45,
  
  // Distance presets
  ORBIT_RADIUS: 8,
  CLOSE_DISTANCE: 4,
  FAR_DISTANCE: 15,
  
  // Animation
  EASE_IN_POWER: 2,
  EASE_OUT_POWER: 2,
  EASE_IN_OUT_POWER: 2,
};

// ============================================================================
// EASING FUNCTIONS
// ============================================================================
const Easing = {
  linear: (t) => t,
  
  easeInQuad: (t) => t * t,
  easeOutQuad: (t) => t * (2 - t),
  easeInOutQuad: (t) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
  
  easeInCubic: (t) => t * t * t,
  easeOutCubic: (t) => (--t) * t * t + 1,
  easeInOutCubic: (t) => t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
  
  easeInSine: (t) => 1 - Math.cos((t * Math.PI) / 2),
  easeOutSine: (t) => Math.sin((t * Math.PI) / 2),
  easeInOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  
  easeInExpo: (t) => t === 0 ? 0 : Math.pow(2, 10 * t - 10),
  easeOutExpo: (t) => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
  easeInOutExpo: (t) => {
    if (t === 0) return 0;
    if (t === 1) return 1;
    return t < 0.5
      ? Math.pow(2, 20 * t - 10) / 2
      : (2 - Math.pow(2, -20 * t + 10)) / 2;
  },
  
  // Dramatic cinematic easing
  cinematicIn: (t) => t * t * t * t,
  cinematicOut: (t) => 1 - Math.pow(1 - t, 4),
  cinematicInOut: (t) => t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2,
};

// ============================================================================
// CAMERA PATH GENERATORS
// ============================================================================
const CameraPathGenerators = {
  /**
   * Full orbit around target
   */
  orbit: (target, options = {}) => {
    const {
      radius = CINEMATIC_CONFIG.ORBIT_RADIUS,
      height = 2,
      startAngle = 0,
      endAngle = Math.PI * 2,
      segments = 64,
    } = options;
    
    const points = [];
    for (let i = 0; i <= segments; i++) {
      const angle = MathUtils.lerp(startAngle, endAngle, i / segments);
      points.push(new Vector3(
        target.x + Math.cos(angle) * radius,
        target.y + height,
        target.z + Math.sin(angle) * radius
      ));
    }
    return new CatmullRomCurve3(points, false, 'catmullrom', 0.5);
  },
  
  /**
   * Half orbit (180 degrees)
   */
  halfOrbit: (target, options = {}) => {
    return CameraPathGenerators.orbit(target, {
      ...options,
      endAngle: Math.PI,
    });
  },
  
  /**
   * Quarter orbit (90 degrees)
   */
  quarterOrbit: (target, options = {}) => {
    return CameraPathGenerators.orbit(target, {
      ...options,
      endAngle: Math.PI / 2,
    });
  },
  
  /**
   * Dramatic zoom from far to close
   */
  zoomIn: (target, options = {}) => {
    const {
      startDistance = CINEMATIC_CONFIG.FAR_DISTANCE,
      endDistance = CINEMATIC_CONFIG.CLOSE_DISTANCE,
      height = 1,
      angle = 0,
    } = options;
    
    const points = [];
    const segments = 32;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const distance = MathUtils.lerp(startDistance, endDistance, t);
      points.push(new Vector3(
        target.x + Math.cos(angle) * distance,
        target.y + height * (1 - t * 0.5),
        target.z + Math.sin(angle) * distance
      ));
    }
    return new CatmullRomCurve3(points, false, 'catmullrom', 0.5);
  },
  
  /**
   * Zoom out from close to far
   */
  zoomOut: (target, options = {}) => {
    return CameraPathGenerators.zoomIn(target, {
      ...options,
      startDistance: options.endDistance || CINEMATIC_CONFIG.CLOSE_DISTANCE,
      endDistance: options.startDistance || CINEMATIC_CONFIG.FAR_DISTANCE,
    });
  },
  
  /**
   * Fly-by sweep
   */
  flyBy: (target, options = {}) => {
    const {
      distance = CINEMATIC_CONFIG.ORBIT_RADIUS,
      height = 3,
      length = 20,
    } = options;
    
    return new CatmullRomCurve3([
      new Vector3(target.x - length, target.y + height, target.z + distance),
      new Vector3(target.x - length * 0.3, target.y + height * 0.8, target.z + distance * 0.9),
      new Vector3(target.x + length * 0.3, target.y + height * 0.8, target.z + distance * 0.9),
      new Vector3(target.x + length, target.y + height, target.z + distance),
    ], false, 'catmullrom', 0.5);
  },
  
  /**
   * Low angle hero shot
   */
  heroShot: (target, options = {}) => {
    const {
      distance = 6,
      startHeight = -2,
      endHeight = 3,
    } = options;
    
    return new CatmullRomCurve3([
      new Vector3(target.x + distance * 0.7, target.y + startHeight, target.z + distance * 0.7),
      new Vector3(target.x + distance * 0.8, target.y + (startHeight + endHeight) / 2, target.z + distance * 0.6),
      new Vector3(target.x + distance * 0.5, target.y + endHeight, target.z + distance * 0.5),
    ], false, 'catmullrom', 0.5);
  },
  
  /**
   * Top-down reveal
   */
  topDownReveal: (target, options = {}) => {
    const {
      startHeight = 25,
      endHeight = 8,
      distance = 5,
    } = options;
    
    return new CatmullRomCurve3([
      new Vector3(target.x, target.y + startHeight, target.z),
      new Vector3(target.x + distance * 0.3, target.y + startHeight * 0.6, target.z + distance * 0.3),
      new Vector3(target.x + distance * 0.5, target.y + endHeight, target.z + distance),
    ], false, 'catmullrom', 0.5);
  },
  
  /**
   * Chase cam setup
   */
  chaseCamSetup: (target, options = {}) => {
    const {
      startOffset = new Vector3(-10, 2, 20),
      endOffset = new Vector3(0, 5, 15),
    } = options;
    
    return new CatmullRomCurve3([
      target.clone().add(startOffset),
      target.clone().add(new Vector3(
        (startOffset.x + endOffset.x) / 2,
        Math.max(startOffset.y, endOffset.y) + 2,
        (startOffset.z + endOffset.z) / 2
      )),
      target.clone().add(endOffset),
    ], false, 'catmullrom', 0.5);
  },
  
  /**
   * Static hold position
   */
  staticHold: (target, options = {}) => {
    const {
      offset = new Vector3(5, 3, 8),
    } = options;
    
    const position = target.clone().add(offset);
    return new CatmullRomCurve3([position, position.clone()], false, 'catmullrom', 0);
  },
  
  /**
   * Spiral descent
   */
  spiralDescent: (target, options = {}) => {
    const {
      startRadius = 15,
      endRadius = 5,
      startHeight = 20,
      endHeight = 3,
      rotations = 1.5,
      segments = 64,
    } = options;
    
    const points = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const angle = t * Math.PI * 2 * rotations;
      const radius = MathUtils.lerp(startRadius, endRadius, t);
      const height = MathUtils.lerp(startHeight, endHeight, t);
      points.push(new Vector3(
        target.x + Math.cos(angle) * radius,
        target.y + height,
        target.z + Math.sin(angle) * radius
      ));
    }
    return new CatmullRomCurve3(points, false, 'catmullrom', 0.5);
  },
};

// ============================================================================
// CINEMATIC PRESETS
// ============================================================================
const CinematicPresets = {
  // Level Start - Quick orbit to showcase player ship
  levelStart: {
    name: 'Level Start',
    duration: 3500,
    pathGenerator: 'halfOrbit',
    pathOptions: { radius: 10, height: 3, startAngle: Math.PI },
    fovStart: CINEMATIC_CONFIG.WIDE_FOV,
    fovEnd: CINEMATIC_CONFIG.DEFAULT_FOV,
    easing: 'easeInOutCubic',
    skippable: true,
    showSkipPrompt: true,
    lookAtTarget: true,
  },
  
  // Boss Intro - Dramatic zoom and orbit
  bossIntro: {
    name: 'Boss Introduction',
    duration: 4000,
    pathGenerator: 'zoomIn',
    pathOptions: { startDistance: 30, endDistance: 12, height: 5 },
    fovStart: CINEMATIC_CONFIG.WIDE_FOV,
    fovEnd: CINEMATIC_CONFIG.CINEMATIC_FOV,
    easing: 'cinematicInOut',
    skippable: true,
    showSkipPrompt: true,
    lookAtTarget: true,
  },
  
  // Hero Shot - Low angle dramatic reveal
  heroReveal: {
    name: 'Hero Reveal',
    duration: 2500,
    pathGenerator: 'heroShot',
    pathOptions: { distance: 8 },
    fovStart: CINEMATIC_CONFIG.CLOSE_FOV,
    fovEnd: CINEMATIC_CONFIG.CINEMATIC_FOV,
    easing: 'easeOutCubic',
    skippable: true,
    showSkipPrompt: true,
    lookAtTarget: true,
  },
  
  // Fly By - Quick sweeping shot
  flyBy: {
    name: 'Fly By',
    duration: 2000,
    pathGenerator: 'flyBy',
    pathOptions: { distance: 6, height: 2, length: 15 },
    fovStart: CINEMATIC_CONFIG.DEFAULT_FOV,
    fovEnd: CINEMATIC_CONFIG.DEFAULT_FOV,
    easing: 'easeInOutSine',
    skippable: true,
    showSkipPrompt: false,
    lookAtTarget: true,
  },
  
  // Objective Focus - Top down to target
  objectiveFocus: {
    name: 'Objective Focus',
    duration: 3000,
    pathGenerator: 'topDownReveal',
    pathOptions: { startHeight: 30, endHeight: 10 },
    fovStart: CINEMATIC_CONFIG.WIDE_FOV,
    fovEnd: CINEMATIC_CONFIG.DEFAULT_FOV,
    easing: 'easeOutExpo',
    skippable: true,
    showSkipPrompt: true,
    lookAtTarget: true,
  },
  
  // Quick Orbit - Fast 360 around target
  quickOrbit: {
    name: 'Quick Orbit',
    duration: 2000,
    pathGenerator: 'orbit',
    pathOptions: { radius: 8, height: 2 },
    fovStart: CINEMATIC_CONFIG.DEFAULT_FOV,
    fovEnd: CINEMATIC_CONFIG.DEFAULT_FOV,
    easing: 'easeInOutQuad',
    skippable: true,
    showSkipPrompt: false,
    lookAtTarget: true,
  },
  
  // Spiral Entry - Dramatic spiral descent
  spiralEntry: {
    name: 'Spiral Entry',
    duration: 4500,
    pathGenerator: 'spiralDescent',
    pathOptions: { rotations: 2 },
    fovStart: CINEMATIC_CONFIG.WIDE_FOV,
    fovEnd: CINEMATIC_CONFIG.CINEMATIC_FOV,
    easing: 'cinematicOut',
    skippable: true,
    showSkipPrompt: true,
    lookAtTarget: true,
  },
  
  // Chase Cam Setup - Transition to gameplay camera
  chaseCamSetup: {
    name: 'Chase Cam Setup',
    duration: 1500,
    pathGenerator: 'chaseCamSetup',
    pathOptions: {},
    fovStart: CINEMATIC_CONFIG.CINEMATIC_FOV,
    fovEnd: CINEMATIC_CONFIG.DEFAULT_FOV,
    easing: 'easeOutQuad',
    skippable: false,
    showSkipPrompt: false,
    lookAtTarget: true,
  },
  
  // Static Dramatic - Hold on target with slow zoom
  staticDramatic: {
    name: 'Static Dramatic',
    duration: 2500,
    pathGenerator: 'staticHold',
    pathOptions: { offset: new Vector3(6, 2, 8) },
    fovStart: CINEMATIC_CONFIG.DEFAULT_FOV,
    fovEnd: CINEMATIC_CONFIG.CLOSE_FOV,
    easing: 'easeInOutSine',
    skippable: true,
    showSkipPrompt: true,
    lookAtTarget: true,
  },
  
  // Victory Lap - Celebratory orbit
  victoryLap: {
    name: 'Victory Lap',
    duration: 5000,
    pathGenerator: 'orbit',
    pathOptions: { radius: 12, height: 4, endAngle: Math.PI * 3 },
    fovStart: CINEMATIC_CONFIG.DEFAULT_FOV,
    fovEnd: CINEMATIC_CONFIG.WIDE_FOV,
    easing: 'linear',
    skippable: true,
    showSkipPrompt: true,
    lookAtTarget: true,
  },
};

// ============================================================================
// SKIP PROMPT UI COMPONENT
// ============================================================================
function SkipPromptUI({ visible, skipProgress, skipKey = 'SPACE' }) {
  if (!visible) return null;
  
  return (
    <Html fullscreen>
      <div style={{
        position: 'fixed',
        bottom: '30px',
        right: '30px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        fontFamily: "'Courier New', monospace",
        color: '#00ff88',
        textShadow: '0 0 10px #00ff88',
        pointerEvents: 'none',
        opacity: 0.8,
        transition: 'opacity 0.3s',
      }}>
        <div style={{
          fontSize: '14px',
          marginBottom: '8px',
          letterSpacing: '2px',
        }}>
          HOLD [{skipKey}] TO SKIP
        </div>
        <div style={{
          width: '120px',
          height: '6px',
          border: '1px solid #00ff88',
          borderRadius: '3px',
          overflow: 'hidden',
        }}>
          <div style={{
            width: `${skipProgress * 100}%`,
            height: '100%',
            background: '#00ff88',
            boxShadow: '0 0 10px #00ff88',
            transition: 'width 0.05s linear',
          }} />
        </div>
      </div>
    </Html>
  );
}

// ============================================================================
// CINEMATIC OVERLAY UI
// ============================================================================
function CinematicOverlayUI({ visible, cinematicName, progress }) {
  if (!visible) return null;
  
  return (
    <Html fullscreen>
      {/* Letterbox bars */}
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: '60px',
        background: 'linear-gradient(to bottom, #000 0%, transparent 100%)',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: '60px',
        background: 'linear-gradient(to top, #000 0%, transparent 100%)',
        pointerEvents: 'none',
      }} />
      
      {/* Progress indicator */}
      <div style={{
        position: 'fixed',
        bottom: '80px',
        left: '50%',
        transform: 'translateX(-50%)',
        pointerEvents: 'none',
      }}>
        <div style={{
          width: '200px',
          height: '2px',
          background: 'rgba(255,255,255,0.2)',
          borderRadius: '1px',
        }}>
          <div style={{
            width: `${progress * 100}%`,
            height: '100%',
            background: 'rgba(255,255,255,0.6)',
            borderRadius: '1px',
            transition: 'width 0.1s linear',
          }} />
        </div>
      </div>
    </Html>
  );
}

// ============================================================================
// CINEMATIC CONTROLLER HOOK
// ============================================================================
function useCinematicController() {
  const [isActive, setIsActive] = useState(false);
  const [currentPreset, setCurrentPreset] = useState(null);
  const [progress, setProgress] = useState(0);
  const [skipProgress, setSkipProgress] = useState(0);
  
  const cinematicRef = useRef({
    active: false,
    startTime: 0,
    duration: 0,
    preset: null,
    path: null,
    targetPosition: new Vector3(),
    originalCameraPosition: new Vector3(),
    originalCameraFov: CINEMATIC_CONFIG.DEFAULT_FOV,
    onComplete: null,
    onSkip: null,
  });
  
  const skipRef = useRef({
    isHolding: false,
    holdStartTime: 0,
  });
  
  const startCinematic = useCallback((presetNameOrConfig, target, callbacks = {}) => {
    const preset = typeof presetNameOrConfig === 'string' 
      ? CinematicPresets[presetNameOrConfig] 
      : presetNameOrConfig;
    
    if (!preset) {
      console.warn(`Cinematic preset not found: ${presetNameOrConfig}`);
      return false;
    }
    
    const targetVec = target instanceof Vector3 ? target : new Vector3(target.x, target.y, target.z);
    const pathGenerator = CameraPathGenerators[preset.pathGenerator];
    
    if (!pathGenerator) {
      console.warn(`Path generator not found: ${preset.pathGenerator}`);
      return false;
    }
    
    const path = pathGenerator(targetVec, preset.pathOptions);
    
    cinematicRef.current = {
      active: true,
      startTime: Date.now(),
      duration: preset.duration,
      preset: preset,
      path: path,
      targetPosition: targetVec.clone(),
      originalCameraPosition: new Vector3(),
      originalCameraFov: CINEMATIC_CONFIG.DEFAULT_FOV,
      onComplete: callbacks.onComplete,
      onSkip: callbacks.onSkip,
    };
    
    setIsActive(true);
    setCurrentPreset(preset);
    setProgress(0);
    setSkipProgress(0);
    
    return true;
  }, []);
  
  const stopCinematic = useCallback((wasSkipped = false) => {
    const ref = cinematicRef.current;
    
    if (ref.active) {
      ref.active = false;
      
      if (wasSkipped && ref.onSkip) {
        ref.onSkip();
      } else if (ref.onComplete) {
        ref.onComplete();
      }
    }
    
    setIsActive(false);
    setCurrentPreset(null);
    setProgress(0);
    setSkipProgress(0);
  }, []);
  
  const updateSkip = useCallback((isKeyDown) => {
    const ref = cinematicRef.current;
    if (!ref.active || !ref.preset?.skippable) return;
    
    if (isKeyDown && !skipRef.current.isHolding) {
      skipRef.current.isHolding = true;
      skipRef.current.holdStartTime = Date.now();
    } else if (!isKeyDown) {
      skipRef.current.isHolding = false;
      skipRef.current.holdStartTime = 0;
      setSkipProgress(0);
    }
    
    if (skipRef.current.isHolding) {
      const holdDuration = Date.now() - skipRef.current.holdStartTime;
      const progress = Math.min(holdDuration / CINEMATIC_CONFIG.SKIP_HOLD_DURATION, 1);
      setSkipProgress(progress);
      
      if (progress >= 1) {
        stopCinematic(true);
      }
    }
  }, [stopCinematic]);
  
  return {
    isActive,
    currentPreset,
    progress,
    skipProgress,
    cinematicRef,
    startCinematic,
    stopCinematic,
    updateSkip,
    setProgress,
  };
}

// ============================================================================
// MAIN CINEMATIC INTRO COMPONENT
// ============================================================================
const CinematicIntro = forwardRef(function CinematicIntro({
  target,
  enabled = true,
  onCinematicStart,
  onCinematicEnd,
  onCinematicSkip,
  showOverlay = true,
  showSkipPrompt = true,
  skipKey = 'Space',
  controlsDisabledCallback,
}, ref) {
  const { camera } = useThree();
  const controller = useCinematicController();
  const {
    isActive,
    currentPreset,
    progress,
    skipProgress,
    cinematicRef,
    startCinematic,
    stopCinematic,
    updateSkip,
    setProgress,
  } = controller;
  
  // Track skip key state
  useEffect(() => {
    if (!enabled) return;
    
    const handleKeyDown = (e) => {
      if (e.code === skipKey) {
        updateSkip(true);
      }
    };
    
    const handleKeyUp = (e) => {
      if (e.code === skipKey) {
        updateSkip(false);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [enabled, skipKey, updateSkip]);
  
  // Notify parent of control state
  useEffect(() => {
    if (controlsDisabledCallback) {
      controlsDisabledCallback(isActive);
    }
  }, [isActive, controlsDisabledCallback]);
  
  // Expose methods via ref
  useImperativeHandle(ref, () => ({
    play: (presetName, targetOverride, callbacks) => {
      const targetPos = targetOverride || target;
      if (!targetPos) {
        console.warn('CinematicIntro: No target provided');
        return false;
      }
      
      // Store original camera state
      cinematicRef.current.originalCameraPosition.copy(camera.position);
      cinematicRef.current.originalCameraFov = camera.fov;
      
      const mergedCallbacks = {
        onComplete: () => {
          onCinematicEnd?.();
          callbacks?.onComplete?.();
        },
        onSkip: () => {
          onCinematicSkip?.();
          callbacks?.onSkip?.();
        },
      };
      
      const success = startCinematic(presetName, targetPos, mergedCallbacks);
      if (success) {
        onCinematicStart?.(currentPreset?.name || presetName);
      }
      return success;
    },
    
    stop: () => stopCinematic(false),
    skip: () => stopCinematic(true),
    
    isPlaying: () => isActive,
    getProgress: () => progress,
    getCurrentPreset: () => currentPreset,
    
    // Utility: Get all available preset names
    getPresetNames: () => Object.keys(CinematicPresets),
    
    // Utility: Create custom preset
    createCustomPreset: (name, config) => {
      CinematicPresets[name] = config;
    },
  }), [
    target, camera, isActive, progress, currentPreset,
    startCinematic, stopCinematic, onCinematicStart, onCinematicEnd, onCinematicSkip
  ]);
  
  // Main animation frame
  useFrame((state, delta) => {
    const ref = cinematicRef.current;
    if (!ref.active || !ref.path || !ref.preset) return;
    
    const elapsed = Date.now() - ref.startTime;
    const rawProgress = Math.min(elapsed / ref.duration, 1);
    
    // Apply easing
    const easingFn = Easing[ref.preset.easing] || Easing.linear;
    const easedProgress = easingFn(rawProgress);
    
    setProgress(rawProgress);
    
    // Update camera position along path
    const pathPoint = ref.path.getPointAt(Math.min(easedProgress, 0.999));
    camera.position.lerp(pathPoint, CINEMATIC_CONFIG.TRANSITION_SPEED * 2);
    
    // Look at target
    if (ref.preset.lookAtTarget) {
      camera.lookAt(ref.targetPosition);
    }
    
    // Interpolate FOV
    if (ref.preset.fovStart !== ref.preset.fovEnd) {
      const targetFov = MathUtils.lerp(ref.preset.fovStart, ref.preset.fovEnd, easedProgress);
      camera.fov = MathUtils.lerp(camera.fov, targetFov, 0.1);
      camera.updateProjectionMatrix();
    }
    
    // Check completion
    if (rawProgress >= 1) {
      stopCinematic(false);
    }
  });
  
  if (!enabled) return null;
  
  return (
    <>
      {showOverlay && isActive && (
        <CinematicOverlayUI
          visible={isActive}
          cinematicName={currentPreset?.name}
          progress={progress}
        />
      )}
      {showSkipPrompt && isActive && currentPreset?.showSkipPrompt && (
        <SkipPromptUI
          visible={isActive && currentPreset?.skippable}
          skipProgress={skipProgress}
          skipKey={skipKey.replace('Key', '')}
        />
      )}
    </>
  );
});

// ============================================================================
// CINEMATIC SEQUENCE MANAGER
// ============================================================================
function CinematicSequence({ 
  sequence = [], 
  target,
  autoStart = false,
  onSequenceComplete,
  onSequenceStart,
  children,
}) {
  const cinematicRef = useRef();
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const playNext = useCallback(() => {
    const nextIndex = currentIndex + 1;
    
    if (nextIndex >= sequence.length) {
      setIsPlaying(false);
      setCurrentIndex(-1);
      onSequenceComplete?.();
      return;
    }
    
    setCurrentIndex(nextIndex);
    const item = sequence[nextIndex];
    
    cinematicRef.current?.play(item.preset, item.target || target, {
      onComplete: () => {
        if (item.delay) {
          setTimeout(playNext, item.delay);
        } else {
          playNext();
        }
      },
      onSkip: playNext,
    });
  }, [currentIndex, sequence, target, onSequenceComplete]);
  
  const startSequence = useCallback(() => {
    if (sequence.length === 0) return;
    setIsPlaying(true);
    setCurrentIndex(-1);
    onSequenceStart?.();
    // Delay to ensure state is set
    setTimeout(() => {
      setCurrentIndex(0);
      const item = sequence[0];
      cinematicRef.current?.play(item.preset, item.target || target, {
        onComplete: playNext,
        onSkip: playNext,
      });
    }, 0);
  }, [sequence, target, playNext, onSequenceStart]);
  
  useEffect(() => {
    if (autoStart && sequence.length > 0) {
      startSequence();
    }
  }, [autoStart]);
  
  return (
    <>
      <CinematicIntro ref={cinematicRef} target={target} />
      {typeof children === 'function' 
        ? children({ startSequence, isPlaying, currentIndex }) 
        : children
      }
    </>
  );
}

// ============================================================================
// EXPORTS
// ============================================================================
export default CinematicIntro;

export {
  CinematicIntro,
  CinematicSequence,
  CinematicPresets,
  CameraPathGenerators,
  Easing,
  CINEMATIC_CONFIG,
  useCinematicController,
  SkipPromptUI,
  CinematicOverlayUI,
};
