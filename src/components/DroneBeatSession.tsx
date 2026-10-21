import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getAudioContext, resumeAudioContext } from '../utils/audio';

interface DroneBeatSessionProps {
  onBack: () => void;
}

const KEYS = [
  'C',
  'C♯',
  'D',
  'D♯',
  'E',
  'F',
  'F♯',
  'G',
  'G♯',
  'A',
  'A♯',
  'B'
] as const;

type KeyName = (typeof KEYS)[number];

/** Fundamental frequencies for C3–B3 (warm classroom drone range). */
const KEY_FREQUENCIES: Record<KeyName, number> = {
  C: 130.81,
  'C♯': 138.59,
  D: 146.83,
  'D♯': 155.56,
  E: 164.81,
  F: 174.61,
  'F♯': 185.0,
  G: 196.0,
  'G♯': 207.65,
  A: 220.0,
  'A♯': 233.08,
  B: 246.94
};

const MIN_BPM = 40;
const MAX_BPM = 200;
const DEFAULT_KEY_INDEX = 0; // C
const DEFAULT_BPM = 96;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function angleToUnit(angle: number): number {
  // Convert atan2 (-π…π) so 12 o'clock is 0 and values increase clockwise
  let a = angle + Math.PI / 2;
  if (a < 0) a += Math.PI * 2;
  return a / (Math.PI * 2);
}

function unitToAngleDeg(unit: number): number {
  return unit * 360;
}

type DialProps = {
  label: string;
  displayValue: string;
  unit: number;
  onUnitChange: (unit: number) => void;
  ticks?: number;
  ariaLabel: string;
};

const RotaryDial: React.FC<DialProps> = ({
  label,
  displayValue,
  unit,
  onUnitChange,
  ticks = 12,
  ariaLabel
}) => {
  const dialRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const updateFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = dialRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const angle = Math.atan2(clientY - cy, clientX - cx);
      onUnitChange(angleToUnit(angle));
    },
    [onUnitChange]
  );

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    e.preventDefault();
    updateFromPointer(e.clientX, e.clientY);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    dragging.current = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
  };

  const rotation = unitToAngleDeg(unit);

  return (
    <div className="drone-beat-dial-block">
      <div className="drone-beat-dial-label">{label}</div>
      <div
        ref={dialRef}
        className="drone-beat-dial"
        role="slider"
        aria-label={ariaLabel}
        aria-valuetext={displayValue}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={(e) => {
          const step = 1 / ticks;
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            onUnitChange((unit + step) % 1);
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            onUnitChange((unit - step + 1) % 1);
          }
        }}
      >
        <div className="drone-beat-dial-face">
          {Array.from({ length: ticks }, (_, i) => {
            const deg = (i / ticks) * 360;
            return (
              <span
                key={i}
                className="drone-beat-dial-tick"
                style={{ transform: `rotate(${deg}deg)` }}
              />
            );
          })}
          <div
            className="drone-beat-dial-pointer"
            style={{ transform: `rotate(${rotation}deg)` }}
          />
          <div className="drone-beat-dial-value">{displayValue}</div>
        </div>
      </div>
    </div>
  );
};

type DronePartial = {
  osc: OscillatorNode;
  /** Base harmonic ratio relative to the fundamental (before detune cents). */
  ratio: number;
  detuneCents: number;
};

type Engines = {
  masterGain: GainNode | null;
  filter: BiquadFilterNode | null;
  tremoloGain: GainNode | null;
  vibratoLfo: OscillatorNode | null;
  tremoloLfo: OscillatorNode | null;
  filterLfo: OscillatorNode | null;
  partials: DronePartial[];
  stopNodes: AudioNode[];
  beatTimer: number | null;
  noiseBuffer: AudioBuffer | null;
};

function emptyEngines(): Engines {
  return {
    masterGain: null,
    filter: null,
    tremoloGain: null,
    vibratoLfo: null,
    tremoloLfo: null,
    filterLfo: null,
    partials: [],
    stopNodes: [],
    beatTimer: null,
    noiseBuffer: null
  };
}

function disconnectNode(node: AudioNode | null | undefined) {
  if (!node) return;
  try {
    node.disconnect();
  } catch {
    /* already disconnected */
  }
}

function stopOscillator(osc: OscillatorNode | null | undefined, when: number) {
  if (!osc) return;
  try {
    osc.stop(when);
  } catch {
    /* already stopped */
  }
  disconnectNode(osc);
}

function getNoiseBuffer(ctx: AudioContext, existing: AudioBuffer | null): AudioBuffer {
  if (existing) return existing;
  const length = Math.floor(ctx.sampleRate * 0.08);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    // Soft decaying noise — denser at the start for a woodblock attack
    const env = 1 - i / length;
    data[i] = (Math.random() * 2 - 1) * env * env;
  }
  return buffer;
}

function applyPartialPitch(
  partials: DronePartial[],
  fundamental: number,
  now: number,
  smooth: boolean
) {
  for (const partial of partials) {
    const freq = fundamental * partial.ratio * Math.pow(2, partial.detuneCents / 1200);
    if (smooth) {
      partial.osc.frequency.setTargetAtTime(freq, now, 0.04);
    } else {
      partial.osc.frequency.setValueAtTime(freq, now);
    }
  }
}

export const DroneBeatSession: React.FC<DroneBeatSessionProps> = ({ onBack }) => {
  const [keyIndex, setKeyIndex] = useState(DEFAULT_KEY_INDEX);
  const [bpm, setBpm] = useState(DEFAULT_BPM);
  const [isPlaying, setIsPlaying] = useState(false);

  const engines = useRef<Engines>(emptyEngines());
  const bpmRef = useRef(bpm);
  const keyIndexRef = useRef(keyIndex);
  const isPlayingRef = useRef(false);

  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);

  useEffect(() => {
    keyIndexRef.current = keyIndex;
  }, [keyIndex]);

  const stopEngines = useCallback(() => {
    const e = engines.current;
    if (e.beatTimer !== null) {
      window.clearTimeout(e.beatTimer);
      e.beatTimer = null;
    }

    const ctx = getAudioContext();
    const now = ctx?.currentTime ?? 0;

    if (e.masterGain && ctx) {
      try {
        e.masterGain.gain.cancelScheduledValues(now);
        e.masterGain.gain.setValueAtTime(Math.max(e.masterGain.gain.value, 0.0001), now);
        e.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      } catch {
        /* ignore */
      }
    }

    const stopAt = now + 0.15;
    for (const partial of e.partials) {
      stopOscillator(partial.osc, stopAt);
    }
    stopOscillator(e.vibratoLfo, stopAt);
    stopOscillator(e.tremoloLfo, stopAt);
    stopOscillator(e.filterLfo, stopAt);

    window.setTimeout(() => {
      disconnectNode(e.filter);
      disconnectNode(e.tremoloGain);
      disconnectNode(e.masterGain);
      for (const node of e.stopNodes) {
        disconnectNode(node);
      }
    }, 180);

    const noiseBuffer = e.noiseBuffer;
    engines.current = emptyEngines();
    engines.current.noiseBuffer = noiseBuffer;
  }, []);

  const playBeat = useCallback(() => {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const e = engines.current;
    e.noiseBuffer = getNoiseBuffer(ctx, e.noiseBuffer);

    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    const bodyFilter = ctx.createBiquadFilter();
    body.type = 'triangle';
    body.frequency.setValueAtTime(480, now);
    body.frequency.exponentialRampToValueAtTime(220, now + 0.06);
    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.value = 1600;
    bodyFilter.Q.value = 1.2;
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.28, now + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    body.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    body.start(now);
    body.stop(now + 0.12);

    const noise = ctx.createBufferSource();
    noise.buffer = e.noiseBuffer;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 3200;
    noiseFilter.Q.value = 2.4;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.22, now + 0.002);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.08);

    const rim = ctx.createOscillator();
    const rimGain = ctx.createGain();
    rim.type = 'sine';
    rim.frequency.setValueAtTime(2100, now);
    rimGain.gain.setValueAtTime(0.0001, now);
    rimGain.gain.exponentialRampToValueAtTime(0.1, now + 0.001);
    rimGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    rim.connect(rimGain);
    rimGain.connect(ctx.destination);
    rim.start(now);
    rim.stop(now + 0.04);
  }, []);

  const scheduleBeats = useCallback(() => {
    const e = engines.current;
    if (e.beatTimer !== null) {
      window.clearTimeout(e.beatTimer);
      e.beatTimer = null;
    }

    const tick = () => {
      if (!isPlayingRef.current) return;
      playBeat();
      const intervalMs = 60000 / bpmRef.current;
      e.beatTimer = window.setTimeout(tick, intervalMs);
    };

    tick();
  }, [playBeat]);

  const setVibratoFromTempo = useCallback((bpmValue: number, smooth = false) => {
    const ctx = getAudioContext();
    const lfo = engines.current.vibratoLfo;
    if (!ctx || !lfo) return;
    // One vibrato cycle per beat — locks the drone sway to the metronome
    const rateHz = bpmValue / 60;
    if (smooth) {
      lfo.frequency.setTargetAtTime(rateHz, ctx.currentTime, 0.05);
    } else {
      lfo.frequency.setValueAtTime(rateHz, ctx.currentTime);
    }
  }, []);

  const startEngines = useCallback(() => {
    resumeAudioContext();
    const ctx = getAudioContext();
    if (!ctx) return;

    stopEngines();

    const fundamental = KEY_FREQUENCIES[KEYS[keyIndexRef.current]];
    const now = ctx.currentTime;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(0.28, now + 0.35);
    masterGain.connect(ctx.destination);

    // Slow amplitude swell (breathing tremolo)
    const tremoloGain = ctx.createGain();
    tremoloGain.gain.value = 1;
    const tremoloLfo = ctx.createOscillator();
    const tremoloDepth = ctx.createGain();
    tremoloLfo.type = 'sine';
    tremoloLfo.frequency.value = 0.18;
    tremoloDepth.gain.value = 0.22;
    tremoloLfo.connect(tremoloDepth);
    tremoloDepth.connect(tremoloGain.gain);
    tremoloLfo.start(now);

    // Warm low-pass with a gentle filter sweep
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.7;
    const filterLfo = ctx.createOscillator();
    const filterDepth = ctx.createGain();
    filterLfo.type = 'sine';
    filterLfo.frequency.value = 0.07;
    filterDepth.gain.value = 420;
    filterLfo.connect(filterDepth);
    filterDepth.connect(filter.frequency);
    filterLfo.start(now);

    tremoloGain.connect(filter);
    filter.connect(masterGain);

    // Vibrato LFO — rate follows tempo (one cycle per beat)
    const vibratoLfo = ctx.createOscillator();
    vibratoLfo.type = 'sine';
    vibratoLfo.frequency.setValueAtTime(bpmRef.current / 60, now);
    vibratoLfo.start(now);

    type PartialSpec = {
      ratio: number;
      detuneCents: number;
      type: OscillatorType;
      level: number;
      vibratoCents: number;
    };

    const specs: PartialSpec[] = [
      { ratio: 0.5, detuneCents: -3, type: 'sine', level: 0.35, vibratoCents: 2 },
      { ratio: 1, detuneCents: 0, type: 'sine', level: 0.7, vibratoCents: 4 },
      { ratio: 1, detuneCents: 7, type: 'triangle', level: 0.22, vibratoCents: 6 },
      { ratio: 1.5, detuneCents: -5, type: 'sine', level: 0.32, vibratoCents: 3 },
      { ratio: 2, detuneCents: 4, type: 'sine', level: 0.2, vibratoCents: 5 },
      { ratio: 3, detuneCents: -8, type: 'sine', level: 0.08, vibratoCents: 2 }
    ];

    const partials: DronePartial[] = [];
    const stopNodes: AudioNode[] = [tremoloDepth, filterDepth];

    for (const spec of specs) {
      const osc = ctx.createOscillator();
      osc.type = spec.type;
      const freq = fundamental * spec.ratio * Math.pow(2, spec.detuneCents / 1200);
      osc.frequency.setValueAtTime(freq, now);

      const partialGain = ctx.createGain();
      partialGain.gain.value = spec.level;

      if (spec.vibratoCents > 0) {
        const vibDepth = ctx.createGain();
        // Convert cents of vibrato into Hz depth ≈ freq * cents/1200
        vibDepth.gain.value = freq * (spec.vibratoCents / 1200);
        vibratoLfo.connect(vibDepth);
        vibDepth.connect(osc.frequency);
        stopNodes.push(vibDepth);
      }

      osc.connect(partialGain);
      partialGain.connect(tremoloGain);
      osc.start(now);
      partials.push({ osc, ratio: spec.ratio, detuneCents: spec.detuneCents });
      stopNodes.push(partialGain);
    }

    engines.current = {
      masterGain,
      filter,
      tremoloGain,
      vibratoLfo,
      tremoloLfo,
      filterLfo,
      partials,
      stopNodes,
      beatTimer: null,
      noiseBuffer: engines.current.noiseBuffer
    };

    isPlayingRef.current = true;
    scheduleBeats();
  }, [scheduleBeats, stopEngines]);

  // Update drone pitch live while playing
  useEffect(() => {
    if (!isPlaying) return;
    const ctx = getAudioContext();
    const e = engines.current;
    if (!ctx || e.partials.length === 0) return;
    applyPartialPitch(e.partials, KEY_FREQUENCIES[KEYS[keyIndex]], ctx.currentTime, true);
  }, [keyIndex, isPlaying]);

  // Lock vibrato rate to the current tempo
  useEffect(() => {
    if (!isPlaying) return;
    setVibratoFromTempo(bpm, true);
  }, [bpm, isPlaying, setVibratoFromTempo]);

  useEffect(() => {
    return () => {
      isPlayingRef.current = false;
      stopEngines();
    };
  }, [stopEngines]);

  const handleKeyUnit = (unit: number) => {
    const idx = Math.round(unit * KEYS.length) % KEYS.length;
    setKeyIndex(idx);
  };

  const handleTempoUnit = (unit: number) => {
    const next = Math.round(MIN_BPM + unit * (MAX_BPM - MIN_BPM));
    setBpm(clamp(next, MIN_BPM, MAX_BPM));
  };

  const keyUnit = keyIndex / KEYS.length;
  const tempoUnit = (bpm - MIN_BPM) / (MAX_BPM - MIN_BPM);

  const togglePlay = () => {
    if (isPlaying) {
      isPlayingRef.current = false;
      stopEngines();
      setIsPlaying(false);
    } else {
      startEngines();
      setIsPlaying(true);
    }
  };

  return (
    <div className="drone-beat-session">
      <div className="session-header drone-beat-header">
        <button
          className="btn-back"
          onClick={() => {
            isPlayingRef.current = false;
            stopEngines();
            setIsPlaying(false);
            onBack();
          }}
          type="button"
        >
          ← Back to Sessions
        </button>
        <h2>🎵 Drone & Beat</h2>
        <p>Turn the dials to set key and tempo — built for touch screens.</p>
      </div>

      <div className="drone-beat-dials">
        <RotaryDial
          label="Key"
          displayValue={KEYS[keyIndex]}
          unit={keyUnit}
          onUnitChange={handleKeyUnit}
          ticks={KEYS.length}
          ariaLabel="Musical key"
        />
        <RotaryDial
          label="Tempo"
          displayValue={`${bpm}`}
          unit={tempoUnit}
          onUnitChange={handleTempoUnit}
          ticks={16}
          ariaLabel="Tempo in beats per minute"
        />
      </div>

      <div className="drone-beat-meta">
        <span className="drone-beat-meta-item">
          Key <strong>{KEYS[keyIndex]}</strong>
        </span>
        <span className="drone-beat-meta-item">
          Tempo <strong>{bpm} BPM</strong>
        </span>
      </div>

      <div className="drone-beat-actions">
        <button
          type="button"
          className={`drone-beat-play ${isPlaying ? 'is-playing' : ''}`}
          onClick={togglePlay}
        >
          {isPlaying ? 'Stop' : 'Play'}
        </button>
      </div>
    </div>
  );
};
