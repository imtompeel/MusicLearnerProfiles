import React, { useMemo, useState } from 'react';

interface TestSpaceSessionProps {
  onBack: () => void;
}

type EngineKey = 'aframe' | 'three' | 'babylon';

const ENGINES: { key: EngineKey; label: string; path: string; blurb: string }[] = [
  {
    key: 'aframe',
    label: 'A-Frame',
    path: '/play/test-space.html',
    blurb: 'HTML entities + components. Includes room camera and controller lasers.',
  },
  {
    key: 'three',
    label: 'Three.js',
    path: '/play/test-space-three.html',
    blurb: 'Low-level scene graph and WebXR via renderer.xr.',
  },
  {
    key: 'babylon',
    label: 'Babylon.js',
    path: '/play/test-space-babylon.html',
    blurb: 'Engine helpers, ActionManager picks, default WebXR experience.',
  },
];

export const TestSpaceSession: React.FC<TestSpaceSessionProps> = ({ onBack }) => {
  const [engine, setEngine] = useState<EngineKey>('aframe');
  const [copied, setCopied] = useState(false);

  const active = useMemo(() => ENGINES.find((e) => e.key === engine) ?? ENGINES[0], [engine]);
  const pageUrl = `${window.location.origin}${active.path}`;
  const compareUrl = `${window.location.origin}/play/test-space-xr-compare.html`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mini-games-session mini-games-session--playing test-space-session">
      <div className="session-header mini-games-header">
        <div className="mini-games-header-row">
          <button className="btn-back" onClick={onBack} type="button">
            ← Back to Sessions
          </button>
          <h2>🥽 Test Space (XR engines)</h2>
          <a
            className="btn-teacher test-space-open"
            href={pageUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open full page
          </a>
        </div>
        <p>
          The same Wilson Stuart room built three ways so you can compare A-Frame, Three.js, and Babylon.js for WebXR.
          Drag to look, use WASD to walk, and click the coloured orbs for positional notes. For VR/AR on a headset, use{' '}
          <strong>Open full page</strong> — the preview iframe often blocks immersive mode or keeps panels on screen.
        </p>
        <div className="test-space-engine-tabs" role="tablist" aria-label="XR engine">
          {ENGINES.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={engine === item.key}
              className={engine === item.key ? 'btn-teacher' : 'btn-back'}
              onClick={() => {
                setEngine(item.key);
                setCopied(false);
              }}
            >
              {item.label}
            </button>
          ))}
          <a className="btn-teacher" href={compareUrl} target="_blank" rel="noopener noreferrer">
            Comparison guide
          </a>
        </div>
        <p className="test-space-engine-blurb">{active.blurb}</p>
        <label className="test-space-url">
          Headset link ({active.label})
          <span className="test-space-url-row">
            <input readOnly value={pageUrl} onFocus={(event) => event.currentTarget.select()} />
            <button type="button" className="btn-teacher" onClick={copyLink}>
              {copied ? 'Copied' : 'Copy'}
            </button>
          </span>
        </label>
      </div>
      <div className="mini-games-frame-wrap">
        <iframe
          className="mini-games-frame"
          key={active.path}
          src={active.path}
          title={`Test Space — ${active.label}`}
          allow="autoplay; camera; fullscreen; xr-spatial-tracking; gyroscope; accelerometer; magnetometer"
          allowFullScreen
        />
      </div>
    </div>
  );
};
