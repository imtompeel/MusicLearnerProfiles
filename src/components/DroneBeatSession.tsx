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

/** Colour Echo / Logic pitch colours for the natural notes. */
const NATURAL_COLOURS: Record<string, string> = {
  C: '#e53935',
  D: '#fb8c00',
  E: '#fdd835',
  F: '#43a047',
  G: '#29b6f6',
  A: '#1a237e',
  B: '#8e24aa'
};

function blendHex(a: string, b: string, t = 0.5): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const mix = (shift: number) => {
    const av = (pa >> shift) & 255;
    const bv = (pb >> shift) & 255;
    return Math.round(av + (bv - av) * t);
  };
  const r = mix(16);
  const g = mix(8);
  const bl = mix(0);
  return `#${((r << 16) | (g << 8) | bl).toString(16).padStart(6, '0')}`;
}

const KEY_COLOURS: Record<KeyName, string> = {
  C: NATURAL_COLOURS.C,
  'C♯': blendHex(NATURAL_COLOURS.C, NATURAL_COLOURS.D),
  D: NATURAL_COLOURS.D,
  'D♯': blendHex(NATURAL_COLOURS.D, NATURAL_COLOURS.E),
  E: NATURAL_COLOURS.E,
  F: NATURAL_COLOURS.F,
  'F♯': blendHex(NATURAL_COLOURS.F, NATURAL_COLOURS.G),
  G: NATURAL_COLOURS.G,
  'G♯': blendHex(NATURAL_COLOURS.G, NATURAL_COLOURS.A),
  A: NATURAL_COLOURS.A,
  'A♯': blendHex(NATURAL_COLOURS.A, NATURAL_COLOURS.B),
  B: NATURAL_COLOURS.B
};

function textOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#1a1a1a' : '#ffffff';
}

function angleToUnit(angle: number): number {
  let a = angle + Math.PI / 2;
  if (a < 0) a += Math.PI * 2;
  return a / (Math.PI * 2);
}

function annularSector(
  cx: number,
  cy: number,
  inner: number,
  outer: number,
  startDeg: number,
  endDeg: number
): string {
  const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const point = (radius: number, deg: number) => {
    const t = rad(deg);
    return [cx + radius * Math.cos(t), cy + radius * Math.sin(t)];
  };
  const large = endDeg - startDeg > 180 ? 1 : 0;
  const [x0, y0] = point(outer, startDeg);
  const [x1, y1] = point(outer, endDeg);
  const [x2, y2] = point(inner, endDeg);
  const [x3, y3] = point(inner, startDeg);
  return `M ${x0} ${y0} A ${outer} ${outer} 0 ${large} 1 ${x1} ${y1} L ${x2} ${y2} A ${inner} ${inner} 0 ${large} 0 ${x3} ${y3} Z`;
}

const WHITE_KEYS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
const BLACK_KEYS: { name: KeyName; afterWhite: number }[] = [
  { name: 'C♯', afterWhite: 0 },
  { name: 'D♯', afterWhite: 1 },
  { name: 'F♯', afterWhite: 3 },
  { name: 'G♯', afterWhite: 4 },
  { name: 'A♯', afterWhite: 5 }
];

type KeyPickerProps = {
  keyIndex: number;
  onKeyIndex: (index: number) => void;
};

const ColourWheel: React.FC<KeyPickerProps> = ({ keyIndex, onKeyIndex }) => {
  const wheelRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const colour = KEY_COLOURS[KEYS[keyIndex]];

  const updateFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = wheelRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      if (Math.hypot(dx, dy) < rect.width * 0.16) return;
      const unit = angleToUnit(Math.atan2(dy, dx));
      const idx = Math.floor(unit * KEYS.length + 0.5) % KEYS.length;
      onKeyIndex(idx);
    },
    [onKeyIndex]
  );

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    dragging.current = true;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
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
      (e.currentTarget as Element).releasePointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
  };

  return (
    <svg
      ref={wheelRef}
      className="drone-beat-wheel"
      viewBox="-6 -6 212 212"
      role="slider"
      aria-label="Musical key"
      aria-valuemin={0}
      aria-valuemax={KEYS.length - 1}
      aria-valuenow={keyIndex}
      aria-valuetext={KEYS[keyIndex]}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          onKeyIndex((keyIndex + 1) % KEYS.length);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          onKeyIndex((keyIndex - 1 + KEYS.length) % KEYS.length);
        }
      }}
    >
      {KEYS.map((name, i) => {
        const selected = i === keyIndex;
        const start = i * 30 - 15 + 0.7;
        const end = i * 30 + 15 - 0.7;
        return (
          <path
            key={name}
            d={annularSector(100, 100, 46, selected ? 98 : 90, start, end)}
            fill={KEY_COLOURS[name]}
            stroke={selected ? '#ffffff' : 'rgba(255,255,255,0.35)'}
            strokeWidth={selected ? 3 : 1}
          />
        );
      })}
      <circle cx="100" cy="100" r="40" fill={colour} />
      <text
        x="100"
        y="108"
        textAnchor="middle"
        fill={textOn(colour)}
        fontSize="28"
        fontWeight="800"
      >
        {KEYS[keyIndex]}
      </text>
    </svg>
  );
};

const PianoKeyboard: React.FC<KeyPickerProps> = ({ keyIndex, onKeyIndex }) => {
  const selected = KEYS[keyIndex];

  return (
    <div className="drone-beat-piano" role="listbox" aria-label="Musical key">
      {WHITE_KEYS.map((name) => {
        const index = KEYS.indexOf(name);
        const isSelected = selected === name;
        return (
          <button
            key={name}
            type="button"
            role="option"
            aria-selected={isSelected}
            className={`drone-beat-white ${isSelected ? 'is-selected' : ''}`}
            style={
              isSelected
                ? { background: KEY_COLOURS[name], color: textOn(KEY_COLOURS[name]) }
                : undefined
            }
            onClick={() => onKeyIndex(index)}
          >
            {name}
          </button>
        );
      })}
      {BLACK_KEYS.map(({ name, afterWhite }) => {
        const index = KEYS.indexOf(name);
        const isSelected = selected === name;
        return (
          <button
            key={name}
            type="button"
            role="option"
            aria-selected={isSelected}
            className={`drone-beat-black ${isSelected ? 'is-selected' : ''}`}
            style={{
              left: `${((afterWhite + 1) / WHITE_KEYS.length) * 100}%`,
              ...(isSelected
                ? { background: KEY_COLOURS[name], color: textOn(KEY_COLOURS[name]) }
                : {})
            }}
            onClick={() => onKeyIndex(index)}
          >
            {name}
          </button>
        );
      })}
    </div>
  );
};

const SPEEDO_VB_W = 240;
const SPEEDO_VB_H = 176;
const SPEEDO_CX = 120;
const SPEEDO_CY = 102;
const SPEEDO_R = 74;
const SPEEDO_START = -120;
const SPEEDO_SWEEP = 240;
const TEMPO_TICKS = [40, 80, 120, 160, 200];

function gaugePoint(unit: number, radius: number) {
  const deg = SPEEDO_START + clamp(unit, 0, 1) * SPEEDO_SWEEP;
  const rad = (deg * Math.PI) / 180;
  return {
    x: SPEEDO_CX + radius * Math.sin(rad),
    y: SPEEDO_CY - radius * Math.cos(rad)
  };
}

function pointerToTempoUnit(clientX: number, clientY: number, el: SVGSVGElement): number {
  const rect = el.getBoundingClientRect();
  const cx = rect.left + (SPEEDO_CX / SPEEDO_VB_W) * rect.width;
  const cy = rect.top + (SPEEDO_CY / SPEEDO_VB_H) * rect.height;
  const dx = clientX - cx;
  const dy = clientY - cy;
  let deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
  if (deg > 120) deg = 120;
  if (deg < -120) deg = -120;
  return (deg + 120) / SPEEDO_SWEEP;
}

const Speedometer: React.FC<{
  bpm: number;
  onBpm: (bpm: number) => void;
}> = ({ bpm, onBpm }) => {
  const gaugeRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const unit = (bpm - MIN_BPM) / (MAX_BPM - MIN_BPM);
  const start = gaugePoint(0, SPEEDO_R);
  const end = gaugePoint(1, SPEEDO_R);
  const tip = gaugePoint(unit, SPEEDO_R - 22);
  const deg = SPEEDO_START + unit * SPEEDO_SWEEP;
  const rad = (deg * Math.PI) / 180;
  const fx = Math.sin(rad);
  const fy = -Math.cos(rad);
  const sx = Math.cos(rad);
  const sy = Math.sin(rad);
  const tailX = SPEEDO_CX - fx * 16;
  const tailY = SPEEDO_CY - fy * 16;
  const needle = `${tip.x},${tip.y} ${tailX + sx * 5},${tailY + sy * 5} ${tailX - sx * 5},${tailY - sy * 5}`;

  const updateFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = gaugeRef.current;
      if (!el) return;
      const nextUnit = pointerToTempoUnit(clientX, clientY, el);
      onBpm(clamp(Math.round(MIN_BPM + nextUnit * (MAX_BPM - MIN_BPM)), MIN_BPM, MAX_BPM));
    },
    [onBpm]
  );

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    dragging.current = true;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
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
      (e.currentTarget as Element).releasePointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
  };

  return (
    <svg
      ref={gaugeRef}
      className="drone-beat-speedo"
      viewBox={`0 0 ${SPEEDO_VB_W} ${SPEEDO_VB_H}`}
      role="slider"
      aria-label="Tempo in beats per minute"
      aria-valuemin={MIN_BPM}
      aria-valuemax={MAX_BPM}
      aria-valuenow={bpm}
      aria-valuetext={`${bpm} BPM`}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          onBpm(clamp(bpm + 4, MIN_BPM, MAX_BPM));
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          onBpm(clamp(bpm - 4, MIN_BPM, MAX_BPM));
        }
      }}
    >
      <defs>
        <linearGradient id="drone-beat-speed" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#29b6f6" />
          <stop offset="45%" stopColor="#fdd835" />
          <stop offset="100%" stopColor="#e53935" />
        </linearGradient>
      </defs>
      <path
        d={`M ${start.x} ${start.y} A ${SPEEDO_R} ${SPEEDO_R} 0 1 1 ${end.x} ${end.y}`}
        fill="none"
        stroke="#e6e9ee"
        strokeWidth="16"
        strokeLinecap="round"
      />
      <path
        d={`M ${start.x} ${start.y} A ${SPEEDO_R} ${SPEEDO_R} 0 1 1 ${end.x} ${end.y}`}
        fill="none"
        stroke="url(#drone-beat-speed)"
        strokeWidth="12"
        strokeLinecap="round"
      />
      {TEMPO_TICKS.map((tick) => {
        const tickUnit = (tick - MIN_BPM) / (MAX_BPM - MIN_BPM);
        const outer = gaugePoint(tickUnit, SPEEDO_R + 2);
        const inner = gaugePoint(tickUnit, SPEEDO_R - 14);
        const label = gaugePoint(tickUnit, SPEEDO_R + 14);
        return (
          <g key={tick}>
            <line
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke="#2c3e50"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <text
              x={label.x}
              y={label.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#5d6d7e"
              fontSize="11"
              fontWeight="700"
            >
              {tick}
            </text>
          </g>
        );
      })}
      <polygon points={needle} fill="#1a252f" />
      <circle cx={SPEEDO_CX} cy={SPEEDO_CY} r="7" fill="#1a252f" />
      <text
        x={SPEEDO_CX}
        y={SPEEDO_CY + 36}
        textAnchor="middle"
        fill="#1a252f"
        fontSize="32"
        fontWeight="800"
      >
        {bpm}
      </text>
      <text
        x={SPEEDO_CX}
        y={SPEEDO_CY + 54}
        textAnchor="middle"
        fill="#5d6d7e"
        fontSize="12"
        fontWeight="700"
      >
        BPM
      </text>
    </svg>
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
  const [keyStyle, setKeyStyle] = useState<'wheel' | 'keyboard'>('wheel');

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

  const randomiseKey = useCallback(() => {
    setKeyIndex(Math.floor(Math.random() * KEYS.length));
  }, []);

  const randomiseTempo = useCallback(() => {
    setBpm(MIN_BPM + Math.floor(Math.random() * (MAX_BPM - MIN_BPM + 1)));
  }, []);

  const randomiseBoth = useCallback(() => {
    randomiseKey();
    randomiseTempo();
  }, [randomiseKey, randomiseTempo]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      event.preventDefault();
      if (event.type === 'keydown' && !event.repeat) {
        randomiseBoth();
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
    };
  }, [randomiseBoth]);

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
        <p>Pick a key and a tempo. Press space to randomise both.</p>
      </div>

      <div className="drone-beat-dials">
        <div className={`drone-beat-dial-block ${keyStyle === 'keyboard' ? 'is-keyboard' : ''}`}>
          <div className="drone-beat-dial-label">Key</div>
          {keyStyle === 'wheel' ? (
            <ColourWheel keyIndex={keyIndex} onKeyIndex={setKeyIndex} />
          ) : (
            <PianoKeyboard keyIndex={keyIndex} onKeyIndex={setKeyIndex} />
          )}
          <div className="drone-beat-control-actions">
            <button type="button" className="drone-beat-random" onClick={randomiseKey}>
              Randomise
            </button>
            <button
              type="button"
              className="drone-beat-toggle"
              onClick={() => setKeyStyle((style) => (style === 'wheel' ? 'keyboard' : 'wheel'))}
            >
              {keyStyle === 'wheel' ? 'Keyboard' : 'Colour wheel'}
            </button>
          </div>
        </div>
        <div className="drone-beat-dial-block">
          <div className="drone-beat-dial-label">Tempo</div>
          <Speedometer bpm={bpm} onBpm={setBpm} />
          <div className="drone-beat-control-actions">
            <button type="button" className="drone-beat-random" onClick={randomiseTempo}>
              Randomise
            </button>
          </div>
        </div>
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
