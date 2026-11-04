export type EngagementAreaId =
  | 'exploration'
  | 'realisation'
  | 'anticipation'
  | 'persistence'
  | 'initiation';

export interface ActivityOffer {
  story: string;
  storySymbol: string;
  song: string;
  songSymbol: string;
  feeling: string;
  feelingSymbol: string;
  sound: string;
  soundSymbol: string;
  teacherNote: string;
}

export interface EngagementCard {
  id: EngagementAreaId;
  pupilPrompt: string;
  whatAdultsDo: string;
  whatToNotice: string;
  pause: string;
  taInstructions: string;
  resources: string;
  ready: boolean;
}

export interface ActivityWeek {
  offer: ActivityOffer;
  cards: EngagementCard[];
}

export interface CreativeActivityPlan {
  className: string;
  offer: ActivityOffer;
  cards: EngagementCard[];
  updatedAt: number;
}

export interface EngagementAreaMeta {
  id: EngagementAreaId;
  title: string;
  summary: string;
  colour: string;
}

export interface ActivityChoice {
  name: string;
  symbol: string;
  /** Single word on the student card. Falls back to the name. */
  word?: string;
  /** What staff actually do. Learner cards show the word. */
  play?: string;
}

export interface SongChoice extends ActivityChoice {
  play: string;
  /** The moment you withhold, so anticipation has something to wait for. */
  await: string;
}

export interface ActivityDraw {
  scene: ActivityChoice;
  song: SongChoice;
  feeling: ActivityChoice;
  instrument: ActivityChoice;
  way: ActivityChoice;
}

export const SCENES: ActivityChoice[] = [
  { name: 'Sea', symbol: '🌊' },
  { name: 'Moon', symbol: '🌙' },
  { name: 'Desert', symbol: '🏜️' },
  { name: 'Beach', symbol: '🏖️' },
  { name: 'Forest', symbol: '🌲' },
  { name: 'Rain', symbol: '🌧️' },
  { name: 'River', symbol: '🏞️' },
  { name: 'Mountain', symbol: '⛰️' },
  { name: 'Cave', symbol: '🪨' },
  { name: 'Garden', symbol: '🌷' },
  { name: 'Storm', symbol: '⛈️' },
  { name: 'Snow', symbol: '❄️' },
  { name: 'Island', symbol: '🏝️' },
  { name: 'Meadow', symbol: '🌾' },
  { name: 'Harbour', symbol: '⚓' },
  { name: 'Lake', symbol: '🛶' },
  { name: 'Jungle', symbol: '🌴' },
  { name: 'Waterfall', symbol: '💦' },
  { name: 'Campfire', symbol: '🔥' },
  { name: 'Boat', symbol: '⛵' },
  { name: 'Stars', symbol: '✨' },
  { name: 'Sunrise', symbol: '🌅' },
  { name: 'Wind', symbol: '💨' },
  { name: 'Shore', symbol: '🐚' },
  { name: 'Dunes', symbol: '🐪' },
  { name: 'Oasis', symbol: '💧' },
  { name: 'Coral', symbol: '🐠' },
  { name: 'Glacier', symbol: '🧊' },
  { name: 'Marsh', symbol: '🐸' },
  { name: 'Orchard', symbol: '🍎' },
  { name: 'Clouds', symbol: '☁️' },
  { name: 'Fog', symbol: '🌫️' },
  { name: 'Waves', symbol: '🌊' },
  { name: 'Lighthouse', symbol: '🚨' },
  { name: 'Cliff', symbol: '🪨' },
  { name: 'Valley', symbol: '🏞️' },
  { name: 'Woodland', symbol: '🌳' },
  { name: 'Rainbow', symbol: '🌈' },
  { name: 'Volcano', symbol: '🌋' },
  { name: 'Space', symbol: '🚀' },
  { name: 'Pond', symbol: '🪷' },
  { name: 'Stream', symbol: '💧' },
  { name: 'Market', symbol: '🧺' },
  { name: 'Farm', symbol: '🐄' },
  { name: 'Castle', symbol: '🏰' },
  { name: 'Train', symbol: '🚂' },
  { name: 'Bridge', symbol: '🌉' },
  { name: 'Night', symbol: '🌃' },
  { name: 'Thunder', symbol: '⚡' },
  { name: 'Candle', symbol: '🕯️' },
  { name: 'Ocean', symbol: '🌊' },
  { name: 'Pebbles', symbol: '🪨' },
  { name: 'Autumn', symbol: '🍂' },
  { name: 'Spring', symbol: '🌱' },
  { name: 'Kitchen', symbol: '🍳' },
  { name: 'Window', symbol: '🪟' },
  { name: 'Playground', symbol: '🛝' },
  { name: 'Library', symbol: '📚' }
];

export const SONGS: SongChoice[] = [
  {
    name: 'Footsteps coming closer',
    word: 'Footsteps',
    symbol: '👣',
    play: 'start the sound quiet and far away, and let each one come a little closer',
    await: 'the footsteps arrive'
  },
  {
    name: 'A call, then a wait',
    word: 'Call',
    symbol: '📣',
    play: 'make one short call, then leave a gap',
    await: 'someone answers the call'
  },
  {
    name: 'Faster until it bursts',
    word: 'Burst',
    symbol: '💥',
    play: 'start slow and quiet, then get faster until the sound bursts',
    await: 'the sound bursts'
  },
  {
    name: 'One sound that will not stop',
    word: 'Repeat',
    symbol: '🔁',
    play: 'choose one sound and keep it going, without adding a second idea',
    await: 'the sound almost stops, then carries on'
  },
  {
    name: 'Whisper, then shout',
    word: 'Whisper',
    symbol: '🤫',
    play: 'make it almost silent, then one sudden loud sound',
    await: 'the loud sound'
  },
  {
    name: 'Hide, then appear',
    word: 'Hide',
    symbol: '👀',
    play: 'let the sound vanish, hold the silence, then let it suddenly be there',
    await: 'the sound appears'
  },
  {
    name: 'Copy, then change one thing',
    word: 'Copy',
    symbol: '🪞',
    play: 'copy a sound exactly, then change only one thing about it',
    await: 'the one change'
  },
  {
    name: 'Spin back to the same note',
    word: 'Spin',
    symbol: '🌀',
    play: 'take a short pattern for a turn, then come home to the note you started on',
    await: 'the note you started on'
  },
  {
    name: 'Something tiny tapping',
    word: 'Tap',
    symbol: '✨',
    play: 'make very small taps, close to the ear or the floor',
    await: 'the next tap'
  },
  {
    name: 'The ground rumbling',
    word: 'Rumble',
    symbol: '🌋',
    play: 'make a low sound, as if the floor is shaking',
    await: 'the strongest shake'
  },
  {
    name: 'A question, then an answer',
    word: 'Question',
    symbol: '❓',
    play: 'let your sound ask something, then leave space for an answer',
    await: 'the answer'
  },
  {
    name: 'Stop, then start again',
    word: 'Stop',
    symbol: '⏸️',
    play: 'play, freeze, then begin the same thing again',
    await: 'it starts again'
  },
  {
    name: 'Creep, then jump',
    word: 'Jump',
    symbol: '🐸',
    play: 'move and sound slowly, then make one jump',
    await: 'the jump'
  },
  {
    name: 'Round and round, then freeze',
    word: 'Freeze',
    symbol: '🧊',
    play: 'keep a pattern going round, then stop completely still',
    await: 'the freeze'
  }
];

export const FEELINGS: ActivityChoice[] = [
  { name: 'Enormous', symbol: '🐘', play: 'make the body and the sound big' },
  { name: 'Tiny', symbol: '🐜', play: 'make the body and the sound small and close' },
  { name: 'Wobbly', symbol: '〰️', play: 'let the sound or the body nearly fall over' },
  { name: 'Sneaky', symbol: '🤫', play: 'keep it quiet and close, as if it should not be noticed' },
  { name: 'Heavy', symbol: '🪨', play: 'give it weight, so the sound sits down' },
  { name: 'Tickly', symbol: '🪶', play: 'keep it light and quick, on the surface' },
  { name: 'Stuck', symbol: '🪤', play: 'let it try to move, and not get there' },
  { name: 'Floating', symbol: '🫧', play: 'keep it soft, and do not let it land' },
  { name: 'Sudden', symbol: '⚡', play: 'hold still, then change all at once' },
  { name: 'Very, very slow', word: 'Slow', symbol: '🐢', play: 'go so slowly it almost stops' },
  { name: 'Backwards', symbol: '↩️', play: 'do the ending first' },
  { name: 'Sleepy, then awake', word: 'Sleepy', symbol: '😴', play: 'start heavy and soft, then wake a little' },
  { name: 'Bouncy', symbol: '⛹️', play: 'let each sound spring up' },
  { name: 'Spiky', symbol: '🌵', play: 'keep the sounds short and sharp' },
  { name: 'Smooth', symbol: '🫧', play: 'let each sound slide into the next' }
];

export const INSTRUMENTS: ActivityChoice[] = [
  { name: 'Voice', symbol: '🗣️', play: 'with your voice' },
  { name: 'Soft drum', word: 'Drum', symbol: '🥁', play: 'on a soft drum' },
  { name: 'Soundbops', symbol: '🎹', play: 'on the Soundbops' },
  { name: 'Soundbeam', symbol: '📡', play: 'with the Soundbeam' },
  { name: 'Odd Ball', word: 'Ball', symbol: '🔵', play: 'with the Odd Ball' },
  { name: 'Speaker bottles', word: 'Bottles', symbol: '🧴', play: 'with the speaker bottles' },
  { name: 'Plant wave', word: 'Plant', symbol: '🌱', play: 'with the plant wave' },
  { name: 'Loop pedal', word: 'Loop', symbol: '🔁', play: 'with the loop pedal' },
  { name: 'Bell', symbol: '🔔', play: 'on a bell' },
  { name: 'Shaker', symbol: '🪇', play: 'with a shaker' },
  { name: 'Chime bar', word: 'Chime', symbol: '🎼', play: 'on a chime bar' },
  { name: 'Ocean drum', word: 'Ocean', symbol: '🥁', play: 'on an ocean drum' },
  { name: 'Rainstick', symbol: '🌧️', play: 'with a rainstick' },
  { name: 'Ukulele', symbol: '🎸', play: 'on a ukulele' },
  { name: 'Keyboard', symbol: '🎹', play: 'on a keyboard' },
  { name: 'Tambourine', symbol: '🥁', play: 'with a tambourine' }
];

/** One-word ways of being with the offer. Students see the word. Staff hear the stance. */
export const WAYS: ActivityChoice[] = [
  { name: 'Still', symbol: '🤍', play: 'leave room to simply be with the sound' },
  { name: 'Together', symbol: '🤝', play: 'keep the sound between you, so the connection holds' },
  { name: 'Follow', symbol: '🐾', play: 'if something comes back that you did not plan, go with it' },
  { name: 'Near', symbol: '🤏', play: 'keep one clear offer, close enough to meet' },
  { name: 'Again', symbol: '🔂', play: 'when something lands, do that exact thing' }
];

export function choiceWord(choice: ActivityChoice): string {
  return choice.word ?? choice.name;
}

export function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function pickDifferent<T extends ActivityChoice>(items: T[], current: string): T {
  if (items.length < 2) return pickRandom(items);
  let next = pickRandom(items);
  for (let attempt = 0; next.name === current && attempt < 8; attempt += 1) {
    next = pickRandom(items);
  }
  return next;
}

export function drawActivity(previous?: ActivityDraw): ActivityDraw {
  return {
    scene: pickDifferent(SCENES, previous?.scene.name ?? ''),
    song: pickDifferent(SONGS, previous?.song.name ?? ''),
    feeling: pickDifferent(FEELINGS, previous?.feeling.name ?? ''),
    instrument: pickDifferent(INSTRUMENTS, previous?.instrument.name ?? ''),
    way: pickDifferent(WAYS, previous?.way.name ?? '')
  };
}

export const ENGAGEMENT_AREAS: EngagementAreaMeta[] = [
  {
    id: 'exploration',
    title: 'Exploration',
    summary: 'Offer the activity with no demand to join.',
    colour: '#3f51b5'
  },
  {
    id: 'realisation',
    title: 'Realisation',
    summary: 'When something lands, do that exact thing again.',
    colour: '#00796b'
  },
  {
    id: 'anticipation',
    title: 'Anticipation',
    summary: 'Keep the same cue, and leave a gap before it returns.',
    colour: '#f9a825'
  },
  {
    id: 'persistence',
    title: 'Persistence',
    summary: 'Stay with the same offer. Change it only when the pupil does.',
    colour: '#6a1b9a'
  },
  {
    id: 'initiation',
    title: 'Initiation',
    summary: 'Wait, and treat their sound or choice as the start.',
    colour: '#ef6c00'
  }
];

export interface PlayCard {
  id: EngagementAreaId;
  model: string;
  colour: string;
  adult: string;
  notice: string;
}

function capitalise(clause: string): string {
  return clause.charAt(0).toUpperCase() + clause.slice(1);
}

export type StudentCardId = 'scene' | 'song' | 'feeling' | 'instrument' | 'way';

export interface StudentCard {
  id: StudentCardId;
  symbol: string;
  word: string;
}

export function studentCards(draw: ActivityDraw): StudentCard[] {
  return [
    { id: 'scene', symbol: draw.scene.symbol, word: choiceWord(draw.scene) },
    { id: 'song', symbol: draw.song.symbol, word: choiceWord(draw.song) },
    { id: 'feeling', symbol: draw.feeling.symbol, word: choiceWord(draw.feeling) },
    { id: 'instrument', symbol: draw.instrument.symbol, word: choiceWord(draw.instrument) },
    { id: 'way', symbol: draw.way.symbol, word: choiceWord(draw.way) }
  ];
}

export function playCards(draw: ActivityDraw): PlayCard[] {
  const scene = draw.scene.name.toLowerCase();
  const feeling = draw.feeling.play ?? draw.feeling.name.toLowerCase();
  const how = draw.instrument.play ?? draw.instrument.name.toLowerCase();
  const song = draw.song.play;
  const held = draw.song.await;
  const stance = draw.way.play ?? draw.way.name.toLowerCase();
  const area = Object.fromEntries(ENGAGEMENT_AREAS.map((item) => [item.id, item])) as Record<
    EngagementAreaId,
    EngagementAreaMeta
  >;

  return [
    {
      id: 'exploration',
      model: area.exploration.title,
      colour: area.exploration.colour,
      adult: `Have the ${scene} where it can be reached. Once, without calling anyone over, ${song}. ${capitalise(feeling)}. Do this ${how}. ${capitalise(stance)}. Then stop.`,
      notice: 'A look, a stilling, a reach, a turn away, a sound.'
    },
    {
      id: 'realisation',
      model: area.realisation.title,
      colour: area.realisation.colour,
      adult: `Copy only the bit they took. If they held the ${scene}, stay with that. If they made a sound, make that sound again and stop. Do not add a second idea.`,
      notice: 'A smile, a stilling, a reach, a sound offered back, a sign for again.'
    },
    {
      id: 'anticipation',
      model: area.anticipation.title,
      colour: area.anticipation.colour,
      adult: `Start the sound, then wait before ${held}. Holding up the ${scene} can be the sign that it is about to happen. Stay with them through the gap.`,
      notice: 'A lean, a look, a sound in the pause, a body getting ready.'
    },
    {
      id: 'persistence',
      model: area.persistence.title,
      colour: area.persistence.colour,
      adult: `Do the same thing again. ${capitalise(song)}. ${capitalise(feeling)}. Do this ${how}. Keep the ${scene} in view. Change it only when a learner changes it.`,
      notice: 'Coming back, repeating, staying with one sound or one idea.'
    },
    {
      id: 'initiation',
      model: area.initiation.title,
      colour: area.initiation.colour,
      adult: `Do not start it for them. If they begin, join that beginning. If they start a different idea, follow that instead. You are back at exploration.`,
      notice: 'They begin, choose, take a turn, or show more or stop.'
    }
  ];
}

const CARD_DEFAULTS: Record<EngagementAreaId, Omit<EngagementCard, 'id'>> = {
  exploration: {
    pupilPrompt: 'The story, the song, and the sound are here.',
    whatAdultsDo: 'Offer the story, song, feeling, and sound. Leave them nearby. There is no demand to join.',
    whatToNotice: 'Looking, stilling, reaching, turning away, handling, vocalising.',
    pause: 'Wait. Let them encounter it in their own time.',
    taInstructions:
      'Sit alongside. Offer a symbol, an object, or the instrument by hand. A turn away is part of the process. Keep a quieter option available.',
    resources: 'Story picture or object. Feeling symbol. The chosen sound within reach.',
    ready: false
  },
  realisation: {
    pupilPrompt: 'We can do that again.',
    whatAdultsDo: 'When something lands, repeat that exact thing. Stay with it.',
    whatToNotice: 'A smile, a stilling, a reach, a sound offered back, a sign for again.',
    pause: 'After the response, pause before offering the same thing again.',
    taInstructions:
      'Copy their sound or movement. Do not add a new idea. Stay one-to-one if the response is small.',
    resources: 'The same sound and the same story picture. Nothing new.',
    ready: false
  },
  anticipation: {
    pupilPrompt: 'The song is coming.',
    whatAdultsDo: 'Keep the same cue. Leave a gap before the song or the sound returns.',
    whatToNotice: 'A lean, a look to the instrument, a vocal in the pause, getting ready.',
    pause: 'Hold the gap. End it when they show they are ready, or after a slow agreed count.',
    taInstructions:
      'Use the same phrase, picture, and sound every time. Do not fill the gap. A symbol for wait or ready can sit in view.',
    resources: 'The song hook, the story picture, and the instrument or switch ready to play.',
    ready: false
  },
  persistence: {
    pupilPrompt: 'We stay with this.',
    whatAdultsDo: 'Stay with the same offer. Change it only when the pupil does.',
    whatToNotice: 'Coming back, repeating, staying with one sound, one switch, or one phrase.',
    pause: 'Leave space inside the repetition. There is no need to move on.',
    taInstructions:
      'Protect the repetition. If a pupil stays with their own choice, stay with them. Another adult can hold the wider group.',
    resources: 'The same kit as the offer, and a way to step back from a loud sound.',
    ready: false
  },
  initiation: {
    pupilPrompt: 'You can begin.',
    whatAdultsDo: 'Wait. Treat their sound or choice as the start of the music. Imitate and join.',
    whatToNotice: 'They begin the phrase, choose the sound, take a turn, or indicate more or stop.',
    pause: 'Wait longer than feels comfortable before you start the sound yourself.',
    taInstructions:
      'Follow their start. Offer a choice of two by hand, symbol, or object. A VOCA, communication book, or sign can be the beginning of the music.',
    resources: 'Two sound choices. Symbols for more and stop. The pupil’s own communication tool, if they use one.',
    ready: false
  }
};

export function createCards(): EngagementCard[] {
  return ENGAGEMENT_AREAS.map((area) => ({
    id: area.id,
    ...CARD_DEFAULTS[area.id]
  }));
}

export function createStarterOffer(): ActivityOffer {
  return {
    story: 'A quiet walk home',
    storySymbol: '🏠',
    song: 'A slow, quiet hook — three notes, then a pause',
    songSymbol: '🎵',
    feeling: 'calm',
    feelingSymbol: '😌',
    sound: 'Voice, and a soft drum',
    soundSymbol: '🥁',
    teacherNote:
      'Keep this offer the same all the way through, so anticipation can build. Stay with whichever area of engagement is happening.'
  };
}

export function createActivity(): ActivityWeek {
  return {
    offer: createStarterOffer(),
    cards: createCards()
  };
}

export function createDefaultPlan(className: string): CreativeActivityPlan {
  const activity = createActivity();
  return {
    className,
    offer: activity.offer,
    cards: activity.cards,
    updatedAt: 0
  };
}

function asText(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function normaliseOffer(value: unknown, fallback: ActivityOffer): ActivityOffer {
  const raw = value && typeof value === 'object' ? (value as Partial<ActivityOffer>) : {};
  return {
    story: asText(raw.story, fallback.story),
    storySymbol: asText(raw.storySymbol, fallback.storySymbol),
    song: asText(raw.song, fallback.song),
    songSymbol: asText(raw.songSymbol, fallback.songSymbol),
    feeling: asText(raw.feeling, fallback.feeling),
    feelingSymbol: asText(raw.feelingSymbol, fallback.feelingSymbol),
    sound: asText(raw.sound, fallback.sound),
    soundSymbol: asText(raw.soundSymbol, fallback.soundSymbol),
    teacherNote: asText(raw.teacherNote, fallback.teacherNote)
  };
}

function normaliseWeek(value: unknown): ActivityWeek {
  const fallback = createActivity();
  const raw = value && typeof value === 'object' ? (value as Partial<ActivityWeek>) : {};
  const incoming = Array.isArray(raw.cards) ? raw.cards : [];
  return {
    offer: normaliseOffer(raw.offer, fallback.offer),
    cards: fallback.cards.map((card) => {
      const found = incoming.find((item) => item && item.id === card.id);
      if (!found) return card;
      return {
        id: card.id,
        pupilPrompt: asText(found.pupilPrompt, card.pupilPrompt),
        whatAdultsDo: asText(found.whatAdultsDo, card.whatAdultsDo),
        whatToNotice: asText(found.whatToNotice, card.whatToNotice),
        pause: asText(found.pause, card.pause),
        taInstructions: asText(found.taInstructions, card.taInstructions),
        resources: asText(found.resources, card.resources),
        ready: Boolean(found.ready)
      };
    })
  };
}

export function normalisePlan(value: unknown, className: string): CreativeActivityPlan {
  const raw = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const legacyLesson = raw.thisLesson;
  const source =
    raw.offer || raw.cards ? raw : legacyLesson && typeof legacyLesson === 'object' ? legacyLesson : {};
  const activity = normaliseWeek(source);
  const updatedAt = typeof raw.updatedAt === 'number' ? raw.updatedAt : 0;
  return {
    className: asText(raw.className, className) || className,
    offer: activity.offer,
    cards: activity.cards,
    updatedAt
  };
}

export function classSlug(className: string): string {
  const slug = className
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || 'class';
}
