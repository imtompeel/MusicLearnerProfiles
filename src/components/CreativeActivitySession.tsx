import React, { useEffect, useState } from 'react';
import type { CurrentClass } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useStatus } from '../hooks/useStatus';
import {
  createDefaultPlan,
  drawActivity,
  playCards,
  studentCards,
  type ActivityDraw,
  type CreativeActivityPlan,
  type StudentCardId
} from '../data/creativeActivity';
import { loadCloudPlan, loadLocalPlan, saveLocalPlan } from '../utils/creativeActivityStorage';

interface CreativeActivitySessionProps {
  onBack: () => void;
  currentClass?: CurrentClass | null;
}

type RoomView = 'class' | 'assistants';

export const CreativeActivitySession: React.FC<CreativeActivitySessionProps> = ({
  onBack,
  currentClass
}) => {
  const { user } = useAuth();
  const { showError } = useStatus();
  const className = currentClass?.name?.trim() || '';

  const [plan, setPlan] = useState<CreativeActivityPlan>(() => createDefaultPlan(className));
  const [loaded, setLoaded] = useState(false);
  const [roomView, setRoomView] = useState<RoomView>('class');
  const [draw, setDraw] = useState<ActivityDraw>(() => drawActivity());

  useEffect(() => {
    let cancelled = false;
    const local = loadLocalPlan(className) ?? createDefaultPlan(className);
    setPlan({ ...local, className });
    setLoaded(true);

    if (!user?.uid) {
      return () => {
        cancelled = true;
      };
    }

    void (async () => {
      try {
        const cloud = await loadCloudPlan(className);
        if (cancelled || !cloud) return;
        setPlan((current) =>
          (cloud.updatedAt ?? 0) >= (current.updatedAt ?? 0) ? { ...cloud, className } : current
        );
      } catch {
        if (!cancelled) {
          showError('Could not load the cloud copy. Showing the activity saved on this device.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [className, showError, user?.uid]);

  useEffect(() => {
    if (!loaded) return;
    saveLocalPlan(plan);
  }, [loaded, plan]);

  const redraw = () => setDraw((current) => drawActivity(current));

  return (
    <div className={`creative-activity view-${roomView}`}>
      <style>{SESSION_STYLES}</style>
      <header className="ca-top">
        <button type="button" className="btn-back" onClick={onBack}>
          ← Back to Sessions
        </button>
        <h1>Creative Activity</h1>
      </header>

      <div className="ca-toolbar">
        <div className="ca-view" role="tablist" aria-label="Who this screen is for">
          <button type="button" className={roomView === 'class' ? 'is-on' : ''} onClick={() => setRoomView('class')}>
            Class
          </button>
          <button
            type="button"
            className={roomView === 'assistants' ? 'is-on' : ''}
            onClick={() => setRoomView('assistants')}
          >
            Staff instructions
          </button>
        </div>
      </div>

      {roomView === 'class' && <LearnerDeck draw={draw} onShuffle={redraw} />}
      {roomView === 'assistants' && <AssistantBoard draw={draw} />}
    </div>
  );
};

const OFFER_PARTS = ['scene', 'song', 'feeling', 'instrument', 'way'] as const;

function shuffleIds(ids: StudentCardId[]): StudentCardId[] {
  const next = [...ids];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    const current = next[index];
    next[index] = next[swap];
    next[swap] = current;
  }
  return next;
}

function LearnerDeck({ draw, onShuffle }: { draw: ActivityDraw; onShuffle: () => void }) {
  const cards = studentCards(draw);
  const [order, setOrder] = useState<StudentCardId[]>(() => shuffleIds(cards.map((card) => card.id)));
  const [faceUp, setFaceUp] = useState<StudentCardId[]>([]);

  const turnOver = (id: StudentCardId) => {
    setFaceUp((current) => (current.includes(id) ? current : [...current, id]));
  };

  return (
    <section className="ca-class" aria-label="Activity cards">
      <p className="ca-class-hint">Turn a card over.</p>
      <div className="ca-deck-actions">
        <button type="button" onClick={() => setFaceUp([])}>
          Turn them back
        </button>
        <button
          type="button"
          onClick={() => {
            onShuffle();
            setOrder(shuffleIds(cards.map((card) => card.id)));
            setFaceUp([]);
          }}
        >
          Shuffle
        </button>
      </div>
      <div className="ca-deck">
        {order.map((id, index) => {
          const card = cards.find((item) => item.id === id);
          if (!card) return null;
          const up = faceUp.includes(id);
          return (
            <button
              key={id}
              type="button"
              className={`ca-flip ${up ? 'is-up' : ''}`}
              aria-pressed={up}
              aria-label={up ? card.word : `Card ${index + 1}. Turn over.`}
              onClick={() => turnOver(id)}
            >
              <span className="ca-flip-inner">
                <span className="ca-flip-face ca-flip-front" aria-hidden={up}>
                  <span className="ca-flip-mark" aria-hidden="true">🎵</span>
                  <span>Turn over</span>
                </span>
                <span className="ca-flip-face ca-flip-back" aria-hidden={!up}>
                  <span className="ca-flip-symbol" aria-hidden="true">{card.symbol}</span>
                  <span className="ca-flip-word">{card.word}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function AssistantBoard({ draw }: { draw: ActivityDraw }) {
  const cards = playCards(draw);
  return (
    <section className="ca-assistants" aria-label="Staff instructions">
      <p className="ca-staff-lead">
        Join the part that is already happening. It is not a list to work through, and initiation can return you to exploration.
      </p>
      <div className="ca-offer-strip">
        {OFFER_PARTS.map((part) => (
          <span key={part}>
            {draw[part].symbol} {draw[part].name}
          </span>
        ))}
      </div>
      <ol className="ca-cycle">
        {cards.map((card, index) => (
          <li key={card.id}>
            <span className="ca-cycle-step" style={{ borderTopColor: card.colour }}>
              {card.model}
            </span>
            {index < cards.length - 1 ? <span className="ca-cycle-arrow" aria-hidden="true">→</span> : null}
          </li>
        ))}
        <li className="ca-cycle-return" aria-hidden="true">
          <span>↩ back to exploration</span>
        </li>
      </ol>
      <ol className="ca-cycle-notes">
        {cards.map((card) => (
          <li key={card.id} style={{ borderLeftColor: card.colour }}>
            <strong>{card.model}</strong>
            <p>{card.adult}</p>
            <p className="ca-notice">Notice: {card.notice}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const SESSION_STYLES = `
  .creative-activity { min-height: 100%; background: #f6f3ee; color: #243028; padding: 20px 20px 48px; }
  .creative-activity .btn-back { margin: 0; }
  .ca-top { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-bottom: 16px; }
  .ca-top h1 { margin: 0; font-size: 1.7rem; flex: 1 1 220px; }
  .ca-toolbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 12px; }
  .ca-view { display: flex; flex-wrap: wrap; gap: 8px; }
  .ca-view button {
    border: 1px solid #d5ddd4; background: white; color: #243028; border-radius: 999px;
    padding: 8px 14px; cursor: pointer; font: inherit;
  }
  .ca-view button.is-on { background: #243028; color: white; border-color: #243028; }
  .ca-read-card {
    background: white; border-radius: 16px; box-shadow: 0 8px 24px rgba(36, 48, 40, 0.06);
  }
  .ca-read-card h2 { margin: 0 0 8px; }
  .ca-class { text-align: center; }
  .ca-class-hint { margin: 6px 0 12px; font-size: 1.25rem; color: #3d4a40; }
  .ca-deck-actions { display: flex; justify-content: center; gap: 8px; margin-bottom: 16px; }
  .ca-deck-actions button {
    border: 1px solid #d5ddd4; background: white; color: #243028; border-radius: 999px;
    padding: 8px 14px; cursor: pointer; font: inherit;
  }
  .ca-deck { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; }
  .ca-flip {
    border: 0; padding: 0; background: transparent; cursor: pointer; font: inherit; color: inherit;
    perspective: 1200px; min-height: 240px;
  }
  .ca-flip-inner {
    position: relative; display: block; min-height: 240px; transform-style: preserve-3d;
    transition: transform 0.45s ease;
  }
  .ca-flip.is-up .ca-flip-inner { transform: rotateY(180deg); }
  .ca-flip-face {
    position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 12px; padding: 18px; border-radius: 16px; backface-visibility: hidden;
    box-shadow: 0 8px 24px rgba(36, 48, 40, 0.08);
  }
  .ca-flip-front { background: #2f6f4e; color: white; }
  .ca-flip-mark { font-size: 3rem; line-height: 1; }
  .ca-flip-back { background: white; color: #243028; transform: rotateY(180deg); }
  .ca-flip-symbol { font-size: 4.2rem; line-height: 1; }
  .ca-flip-word { font-size: clamp(1.8rem, 3vw, 2.4rem); line-height: 1.15; font-weight: 700; }
  .ca-staff-lead, .ca-model { margin: 0 0 12px; color: #3d4a40; }
  @media (prefers-reduced-motion: reduce) {
    .ca-flip-inner { transition: none; }
  }
  .ca-offer-strip {
    display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; background: white;
    border-radius: 14px; padding: 12px 16px; margin-bottom: 14px;
  }
  .ca-cycle, .ca-cycle-notes { list-style: none; margin: 0; padding: 0; }
  .ca-cycle {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px;
    margin: 0 auto 18px; max-width: 920px;
  }
  .ca-cycle li { display: flex; align-items: center; gap: 8px; }
  .ca-cycle-step {
    background: white; border-top: 5px solid #2f6f4e; border-radius: 12px;
    padding: 8px 12px; font-weight: 700;
  }
  .ca-cycle-arrow, .ca-cycle-return { color: #5c675f; font-weight: 700; }
  .ca-cycle-notes { max-width: 720px; margin: 0 auto; text-align: left; display: grid; gap: 10px; }
  .ca-cycle-notes li {
    background: white; border-left: 6px solid #2f6f4e; border-radius: 12px; padding: 10px 14px;
  }
  .ca-cycle-notes strong { display: block; margin-bottom: 2px; }
  .ca-notice { margin: 6px 0 0; color: #5c675f; }
  .ca-cycle-notes p { margin: 0; }
`;
