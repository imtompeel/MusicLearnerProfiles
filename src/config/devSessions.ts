/**
 * Sessions available only while running `npm run dev`.
 * They are omitted from the production UI and production bundles.
 */
export const DEV_ONLY_SESSIONS = [
  'Music Who Are You?',
  'My Creativity',
  'Now & Next',
  'Class Planning Session',
  'Instrument Library',
  'Teaching Assistant Tasks',
  'Documentary Planning',
  'Auto Scroll'
] as const;

export type DevOnlySession = (typeof DEV_ONLY_SESSIONS)[number];

export function isDevOnlySession(session: string): boolean {
  return (DEV_ONLY_SESSIONS as readonly string[]).includes(session);
}
