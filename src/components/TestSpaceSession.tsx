import React, { useState } from 'react';

interface TestSpaceSessionProps {
  onBack: () => void;
}

export const TestSpaceSession: React.FC<TestSpaceSessionProps> = ({ onBack }) => {
  const pageUrl = `${window.location.origin}/play/test-space.html`;
  const [copied, setCopied] = useState(false);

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
          <h2>🥽 Test Space</h2>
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
          A WebXR room for checking a headset, controllers, and positional sound.
          Enter VR from the full page. In this preview, drag to look, use WASD to walk,
          and click a coloured orb to play a note.
        </p>
        <label className="test-space-url">
          Headset link
          <span className="test-space-url-row">
            <input
              readOnly
              value={pageUrl}
              onFocus={(event) => event.currentTarget.select()}
            />
            <button type="button" className="btn-teacher" onClick={copyLink}>
              {copied ? 'Copied' : 'Copy'}
            </button>
          </span>
        </label>
      </div>
      <div className="mini-games-frame-wrap">
        <iframe
          className="mini-games-frame"
          src="/play/test-space.html"
          title="Test Space"
          allow="autoplay; fullscreen; xr-spatial-tracking; gyroscope; accelerometer; magnetometer"
          allowFullScreen
        />
      </div>
    </div>
  );
};
