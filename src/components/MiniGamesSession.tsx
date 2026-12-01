import React, { useState } from 'react';

interface MiniGamesSessionProps {
  onBack: () => void;
}

type MiniGame = {
  id: string;
  name: string;
  description: string;
  icon: string;
  file: string;
};

const MINI_GAMES: MiniGame[] = [
  {
    id: 'colour-echo',
    name: 'Colour Echo',
    description: 'Watch the colour sequence, then play it back.',
    icon: '🎨',
    file: 'colour-echo.html'
  },
  {
    id: 'spot-kicks',
    name: 'Spot Kicks',
    description: 'Choose a corner and take the penalty.',
    icon: '⚽',
    file: 'spot-kicks.html'
  },
  {
    id: 'home-time',
    name: 'Home Time',
    description: 'Race the buses and get everyone home.',
    icon: '🚌',
    file: 'home-time.html'
  },
  {
    id: 'food-fight',
    name: 'Food Fight',
    description: 'Canteen chaos — splat the right colours.',
    icon: '🍕',
    file: 'food-fight.html'
  },
  {
    id: 'pump-puff',
    name: 'Pump Puff',
    description: 'Pump the air. Dodge the wind and the birds.',
    icon: '🎈',
    file: 'pump-puff.html'
  },
  {
    id: 'bhangra-dj',
    name: 'Bhangra DJ',
    description: 'A turbaned DJ drops different ragas over a dhol beat.',
    icon: '🥁',
    file: 'bhangra-dj.html'
  }
];

export const MiniGamesSession: React.FC<MiniGamesSessionProps> = ({ onBack }) => {
  const [activeGame, setActiveGame] = useState<MiniGame | null>(null);

  if (activeGame) {
    return (
      <div className="mini-games-session mini-games-session--playing">
        <div className="session-header mini-games-header">
          <div className="mini-games-header-row">
            <button
              className="btn-back"
              onClick={() => setActiveGame(null)}
              type="button"
            >
              ← Back to Games
            </button>
            <h2>
              {activeGame.icon} {activeGame.name}
            </h2>
          </div>
        </div>
        <div className="mini-games-frame-wrap">
          <iframe
            className="mini-games-frame"
            src={`/play/${activeGame.file}`}
            title={activeGame.name}
            allow="autoplay; fullscreen"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mini-games-session">
      <div className="session-header mini-games-header">
        <div className="mini-games-header-row">
          <button className="btn-back" onClick={onBack} type="button">
            ← Back to Sessions
          </button>
          <h2>🎮 Mini Games</h2>
        </div>
        <p>Pick a classroom game to play full-screen in the session.</p>
      </div>

      <div className="activity-cards mini-games-cards">
        {MINI_GAMES.map((game) => (
          <button
            key={game.id}
            className="activity-card"
            type="button"
            onClick={() => setActiveGame(game)}
          >
            <div className="activity-icon">{game.icon}</div>
            <div className="activity-name">{game.name}</div>
            <div className="activity-badge">{game.description}</div>
          </button>
        ))}
      </div>
    </div>
  );
};
