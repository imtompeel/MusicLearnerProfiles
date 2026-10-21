import React, { useEffect, useRef, useState } from 'react';

interface NatureBingoSessionProps {
  onBack: () => void;
}

const GRID_SIZE = 5;
const STORAGE_KEY = 'nature-bingo-card-v2';

type Season = 'spring' | 'summer' | 'autumn' | 'winter';

const SEASON_LABELS: Record<Season, string> = {
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter'
};

/**
 * Meteorological seasons used by the Met Office:
 * spring March–May, summer June–August, autumn September–November, winter December–February.
 */
function seasonForDate(date: Date): Season {
  const month = date.getMonth();
  if (month >= 2 && month <= 4) return 'spring';
  if (month >= 5 && month <= 7) return 'summer';
  if (month >= 8 && month <= 10) return 'autumn';
  return 'winter';
}

/** Original squares. Printed spellings kept. Seasons list when a square is findable. */
const NATURE_BINGO_ITEMS: Array<{ name: string; seasons?: Season[] }> = [
  { name: 'Robin' },
  { name: 'Magpie' },
  { name: 'Swings' },
  { name: 'Round-a-bout' },
  { name: 'Tomkinson Tower' },
  { name: 'Hornbeam' },
  { name: 'Japanese Pepper' },
  { name: 'Juniper' },
  { name: 'Coralberry', seasons: ['autumn', 'winter'] },
  { name: 'Grass' },
  { name: 'Stones' },
  { name: 'Maple Leaves', seasons: ['spring', 'summer', 'autumn'] },
  { name: 'Maple Seed', seasons: ['autumn'] },
  { name: 'Pear Tree' },
  { name: 'Virbernum' },
  { name: 'Rose', seasons: ['summer'] },
  { name: 'Blackbird' },
  { name: 'Blossom', seasons: ['spring'] },
  { name: 'Wild Berrys', seasons: ['summer', 'autumn'] },
  { name: 'Holly' },
  { name: 'Tulip', seasons: ['spring'] },
  { name: 'Bee', seasons: ['spring', 'summer'] },
  { name: 'Crows' },
  { name: 'Plum Tree' },
  { name: 'Compound Leaves', seasons: ['spring', 'summer', 'autumn'] }
];

/** Seasonal finds used to replace squares that are not out at this time of year. */
const SEASON_SWAPS: Record<Season, string[]> = {
  spring: ['Bluebell', 'Catkin', 'Daffodil', 'Dandelion'],
  summer: ['Butterfly', 'Daisy', 'Dragonfly', 'Ladybird'],
  autumn: ['Rose Hips', 'Conker', 'Acorn', 'Fungi'],
  winter: ['Frost', 'Pine Cone', 'Rose Hips', 'Ivy', 'Red Berry', 'Ice', 'Cobweb', 'Bare Branch']
};

function itemsForSeason(season: Season): string[] {
  let swapIndex = 0;
  return NATURE_BINGO_ITEMS.map((item) => {
    if (!item.seasons || item.seasons.includes(season)) return item.name;
    const replacement = SEASON_SWAPS[season][swapIndex];
    swapIndex += 1;
    if (!replacement) return item.name;
    return replacement;
  });
}

type SavedCard = {
  season: Season;
  order: string[];
  photos?: Record<string, string>;
};

type Banner = {
  title: string;
  subtitle: string;
  kind: 'line' | 'house';
};

type ConfettiPiece = {
  id: number;
  left: string;
  colour: string;
  duration: string;
  delay: string;
  rotate: string;
  round: boolean;
};

const CONFETTI_COLOURS = ['#2d5a2d', '#6b8e4e', '#c9a227', '#e8c547', '#1a1a1a', '#faf9f7'];

function shuffleItems(items: readonly string[]): string[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function isKnownOrder(order: string[], items: readonly string[]): boolean {
  if (order.length !== items.length) return false;
  const known = new Set(items);
  return order.every((item) => known.has(item)) && new Set(order).size === order.length;
}

function loadSavedPhotos(raw: Record<string, string> | undefined): Record<number, string> {
  const photos: Record<number, string> = {};
  if (!raw) return photos;
  for (const [key, value] of Object.entries(raw)) {
    const index = Number(key);
    if (!Number.isInteger(index) || index < 0 || index >= GRID_SIZE * GRID_SIZE) continue;
    if (typeof value === 'string' && value.startsWith('data:image/')) {
      photos[index] = value;
    }
  }
  return photos;
}

function loadSavedCard(
  season: Season,
  items: readonly string[]
): { order: string[]; photos: Record<number, string> } | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedCard;
    if (!parsed || parsed.season !== season || !Array.isArray(parsed.order) || !isKnownOrder(parsed.order, items)) {
      return null;
    }
    return { order: parsed.order, photos: loadSavedPhotos(parsed.photos) };
  } catch {
    return null;
  }
}

function foundIndices(photos: Record<number, string>) {
  return new Set(
    Object.entries(photos)
      .filter(([, url]) => Boolean(url))
      .map(([key]) => Number(key))
  );
}

function captureSquarePhoto(video: HTMLVideoElement) {
  const side = Math.min(video.videoWidth, video.videoHeight);
  if (!side) return null;
  const size = 480;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.drawImage(
    video,
    (video.videoWidth - side) / 2,
    (video.videoHeight - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size
  );
  return canvas.toDataURL('image/jpeg', 0.72);
}

function lineKey(type: 'row' | 'col', index: number) {
  return `${type}-${index}`;
}

function lineIndices(type: 'row' | 'col', index: number) {
  if (type === 'row') {
    return Array.from({ length: GRID_SIZE }, (_, column) => index * GRID_SIZE + column);
  }
  return Array.from({ length: GRID_SIZE }, (_, row) => row * GRID_SIZE + index);
}

function completedLines(checked: Set<number>) {
  const lines: Array<{ type: 'row' | 'col'; index: number }> = [];
  for (let index = 0; index < GRID_SIZE; index += 1) {
    if (lineIndices('row', index).every((cell) => checked.has(cell))) {
      lines.push({ type: 'row', index });
    }
    if (lineIndices('col', index).every((cell) => checked.has(cell))) {
      lines.push({ type: 'col', index });
    }
  }
  return lines;
}

function makeConfetti(count: number, startId: number): ConfettiPiece[] {
  return Array.from({ length: count }, (_, offset) => ({
    id: startId + offset,
    left: `${Math.random() * 100}%`,
    colour: CONFETTI_COLOURS[Math.floor(Math.random() * CONFETTI_COLOURS.length)],
    duration: `${1.8 + Math.random() * 1.4}s`,
    delay: `${Math.random() * 0.4}s`,
    rotate: `${Math.random() * 360}deg`,
    round: Math.random() > 0.5
  }));
}

const BingoCamera: React.FC<{
  label: string;
  onCapture: (dataUrl: string) => void;
  onClose: () => void;
  onRemove?: () => void;
}> = ({ label, onCapture, onClose, onRemove }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [requestedCamera, setRequestedCamera] = useState<string>('environment');
  const [retryCount, setRetryCount] = useState(0);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    let cancelled = false;

    const start = async () => {
      setReady(false);
      setError(null);
      stopStream();

      const videoConstraints: MediaTrackConstraints =
        requestedCamera === 'environment'
          ? { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } }
          : { deviceId: { exact: requestedCamera }, width: { ideal: 1280 }, height: { ideal: 960 } };

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          try {
            await video.play();
          } catch {
            /* Playback can wait until the preview is on screen. */
          }
        }
        const listed = await navigator.mediaDevices.enumerateDevices();
        if (!cancelled) {
          setDevices(listed.filter((device) => device.kind === 'videoinput'));
          setReady(true);
        }
      } catch {
        if (!cancelled) {
          setError('The camera could not start. Allow camera access, then try again.');
        }
      }
    };

    void start();
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [requestedCamera, retryCount]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const takePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const dataUrl = captureSquarePhoto(video);
    if (!dataUrl) return;
    stopStream();
    onCapture(dataUrl);
  };

  const switchCamera = () => {
    if (devices.length < 2) return;
    const activeId = streamRef.current?.getVideoTracks()[0]?.getSettings().deviceId;
    const index = devices.findIndex((device) => device.deviceId === activeId);
    const next = devices[(index + 1) % devices.length];
    if (next) setRequestedCamera(next.deviceId);
  };

  return (
    <div className="nature-bingo-camera" role="dialog" aria-modal="true" aria-label={`Photograph ${label}`}>
      <div className="nature-bingo-camera-top">
        <p>{label}</p>
        <button type="button" onClick={onClose}>
          Cancel
        </button>
      </div>
      <div className="nature-bingo-camera-stage">
        <video ref={videoRef} autoPlay playsInline muted />
        {error && (
          <div className="nature-bingo-camera-error">
            <p>{error}</p>
            <button type="button" onClick={() => setRetryCount((count) => count + 1)}>
              Try again
            </button>
          </div>
        )}
      </div>
      <div className="nature-bingo-camera-controls">
        {devices.length > 1 ? (
          <button type="button" className="nature-bingo-camera-switch" onClick={switchCamera}>
            Switch camera
          </button>
        ) : (
          <span className="nature-bingo-camera-switch-spacer" />
        )}
        <button
          type="button"
          className="nature-bingo-shutter"
          onClick={takePhoto}
          disabled={!ready}
          aria-label={`Take photo of ${label}`}
        />
        {onRemove ? (
          <button type="button" className="nature-bingo-camera-switch" onClick={onRemove}>
            Remove photo
          </button>
        ) : (
          <span className="nature-bingo-camera-switch-spacer" />
        )}
      </div>
    </div>
  );
};

export const NatureBingoSession: React.FC<NatureBingoSessionProps> = ({ onBack }) => {
  const today = useRef(new Date());
  const season = useRef(seasonForDate(today.current));
  const cardItems = useRef(itemsForSeason(season.current));
  const saved = useRef(loadSavedCard(season.current, cardItems.current));
  const [order, setOrder] = useState<string[]>(() => saved.current?.order ?? shuffleItems(cardItems.current));
  const [photos, setPhotos] = useState<Record<number, string>>(() => saved.current?.photos ?? {});
  const [captureIndex, setCaptureIndex] = useState<number | null>(null);
  const [winning, setWinning] = useState<number[]>([]);
  const [fullHouse, setFullHouse] = useState(false);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);

  const celebratedLines = useRef(new Set<string>());
  const celebratedFullHouse = useRef(false);
  const hydrated = useRef(false);
  const markedOn = useRef(false);
  const confettiId = useRef(0);
  const bannerTimer = useRef<number | null>(null);
  const winTimer = useRef<number | null>(null);
  const houseTimer = useRef<number | null>(null);

  useEffect(() => {
    const id = 'nature-bingo-fonts';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&family=Great+Vibes&family=Montserrat:wght@400;600&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  const syncCelebrated = (nextChecked: Set<number>) => {
    celebratedFullHouse.current = nextChecked.size === GRID_SIZE * GRID_SIZE;
    celebratedLines.current = new Set(
      completedLines(nextChecked).map((line) => lineKey(line.type, line.index))
    );
  };

  const launchConfetti = (count: number) => {
    const pieces = makeConfetti(count, confettiId.current);
    confettiId.current += count;
    setConfetti((current) => [...current, ...pieces]);
    window.setTimeout(() => {
      const ids = new Set(pieces.map((piece) => piece.id));
      setConfetti((current) => current.filter((piece) => !ids.has(piece.id)));
    }, 3600);
  };

  const showBanner = (next: Banner) => {
    if (bannerTimer.current) window.clearTimeout(bannerTimer.current);
    setBanner(next);
    bannerTimer.current = window.setTimeout(() => setBanner(null), next.kind === 'line' ? 2200 : 3500);
  };

  const highlightLine = (type: 'row' | 'col', index: number) => {
    const indices = lineIndices(type, index);
    setWinning(indices);
    if (winTimer.current) window.clearTimeout(winTimer.current);
    winTimer.current = window.setTimeout(() => setWinning([]), 1800);
  };

  useEffect(() => {
    const checked = foundIndices(photos);
    const storedPhotos = Object.fromEntries(
      Object.entries(photos).map(([index, url]) => [index, url])
    );
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ season: season.current, order, photos: storedPhotos } satisfies SavedCard)
      );
    } catch {
      try {
        sessionStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ season: season.current, order } satisfies SavedCard)
        );
      } catch {
        /* The card still works if the photos are too large to store. */
      }
    }

    if (!hydrated.current) {
      hydrated.current = true;
      syncCelebrated(checked);
      return;
    }

    if (!markedOn.current) {
      syncCelebrated(checked);
      return;
    }
    markedOn.current = false;

    if (checked.size === GRID_SIZE * GRID_SIZE && !celebratedFullHouse.current) {
      celebratedFullHouse.current = true;
      for (let index = 0; index < GRID_SIZE; index += 1) {
        celebratedLines.current.add(lineKey('row', index));
        celebratedLines.current.add(lineKey('col', index));
      }
      setFullHouse(true);
      launchConfetti(120);
      window.setTimeout(() => launchConfetti(80), 400);
      showBanner({
        title: 'Full House!',
        subtitle: 'Every square found — brilliant!',
        kind: 'house'
      });
      if (houseTimer.current) window.clearTimeout(houseTimer.current);
      houseTimer.current = window.setTimeout(() => setFullHouse(false), 2400);
      return;
    }

    completedLines(checked).forEach((line) => {
      const key = lineKey(line.type, line.index);
      if (celebratedLines.current.has(key)) return;
      celebratedLines.current.add(key);
      highlightLine(line.type, line.index);
      launchConfetti(40);
      showBanner({
        title: line.type === 'col' ? 'Column!' : 'Row!',
        subtitle: 'You found a whole line',
        kind: 'line'
      });
    });
  }, [order, photos]);

  useEffect(() => {
    return () => {
      if (bannerTimer.current) window.clearTimeout(bannerTimer.current);
      if (winTimer.current) window.clearTimeout(winTimer.current);
      if (houseTimer.current) window.clearTimeout(houseTimer.current);
    };
  }, []);

  const savePhoto = (index: number, dataUrl: string) => {
    setPhotos((current) => {
      markedOn.current = !current[index];
      return { ...current, [index]: dataUrl };
    });
    setCaptureIndex(null);
  };

  const removePhoto = (index: number) => {
    markedOn.current = false;
    setPhotos((current) => {
      if (!current[index]) return current;
      const next = { ...current };
      delete next[index];
      return next;
    });
    setCaptureIndex(null);
    setWinning([]);
    setFullHouse(false);
    setBanner(null);
  };

  const clearPhotos = () => {
    markedOn.current = false;
    setPhotos({});
    setCaptureIndex(null);
    setWinning([]);
    setFullHouse(false);
    setBanner(null);
  };

  const dealNewCard = () => {
    markedOn.current = false;
    celebratedLines.current.clear();
    celebratedFullHouse.current = false;
    setWinning([]);
    setFullHouse(false);
    setBanner(null);
    setPhotos({});
    setCaptureIndex(null);
    setOrder(shuffleItems(cardItems.current));
  };

  const winningSet = new Set(winning);

  return (
    <div className="nature-bingo-session">
      <div className="nature-bingo-confetti" aria-hidden="true">
        {confetti.map((piece) => (
          <span
            key={piece.id}
            className={`nature-bingo-confetti-piece${piece.round ? ' is-round' : ''}`}
            style={{
              left: piece.left,
              background: piece.colour,
              animationDuration: piece.duration,
              animationDelay: piece.delay,
              transform: `rotate(${piece.rotate})`
            }}
          />
        ))}
      </div>

      {banner && (
        <div className="nature-bingo-celebration" role="status" aria-live="polite">
          <div className={`nature-bingo-banner${banner.kind === 'line' ? ' is-line' : ''}`}>
            <span className="nature-bingo-banner-title">{banner.title}</span>
            <span className="nature-bingo-banner-subtitle">{banner.subtitle}</span>
          </div>
        </div>
      )}

      <div className="session-header nature-bingo-header">
        <div className="nature-bingo-header-row">
          <button className="btn-back" onClick={onBack} type="button">
            ← Back to Sessions
          </button>
          <div className="nature-bingo-heading">
            <h2>🌿 Nature Bingo</h2>
            <p className="nature-bingo-season-note">
              {SEASON_LABELS[season.current]} card ·{' '}
              {today.current.toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
              })}
            </p>
          </div>
        </div>
      </div>

      <main className={`nature-bingo-card${fullHouse ? ' is-full-house' : ''}`}>
        <header className="nature-bingo-title">
          <span className="nature-bingo-title-make">Make</span>
          <span className="nature-bingo-title-own">Your own</span>
          <span className="nature-bingo-title-bingo">Bingo</span>
          <span className="nature-bingo-season">{SEASON_LABELS[season.current]}</span>
        </header>

        <div className="nature-bingo-grid" role="group" aria-label="Nature bingo grid">
          {order.map((item, index) => {
            const photo = photos[index];
            return (
              <div
                key={`${item}-${index}`}
                className={`nature-bingo-cell${photo ? ' has-photo' : ''}${
                  winningSet.has(index) ? ' is-win' : ''
                }`}
              >
                <button
                  type="button"
                  className="nature-bingo-cell-hit"
                  aria-pressed={Boolean(photo)}
                  aria-label={
                    photo ? `${item}, photo taken. Tap to retake.` : `${item}. Tap to take a photo.`
                  }
                  onClick={() => setCaptureIndex(index)}
                >
                  {photo && <img className="nature-bingo-photo" src={photo} alt="" />}
                  <span>{item}</span>
                </button>
                {photo && (
                  <button
                    type="button"
                    className="nature-bingo-remove"
                    aria-label={`Remove photo from ${item}`}
                    onClick={() => removePhoto(index)}
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="nature-bingo-actions">
          <p className="nature-bingo-progress">
            {foundIndices(photos).size} of {GRID_SIZE * GRID_SIZE} found
          </p>
          <div className="nature-bingo-buttons">
            <button type="button" className="nature-bingo-btn" onClick={clearPhotos}>
              Clear photos
            </button>
            <button type="button" className="nature-bingo-btn nature-bingo-btn-primary" onClick={dealNewCard}>
              New card
            </button>
          </div>
          <p className="nature-bingo-hint">
            Tap a square to open the camera. The photo fills that square. Tap × to remove one photo. New card shuffles the squares for the next turn.
          </p>
        </div>
      </main>

      {captureIndex !== null && (
        <BingoCamera
          label={order[captureIndex]}
          onCapture={(dataUrl) => savePhoto(captureIndex, dataUrl)}
          onClose={() => setCaptureIndex(null)}
          onRemove={photos[captureIndex] ? () => removePhoto(captureIndex) : undefined}
        />
      )}
    </div>
  );
};
