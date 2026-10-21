/**
 * Sessions that need a signed-in teacher before opening
 * (class lists or personal cloud documents).
 */
export const SESSIONS_REQUIRING_AUTH = [
  'Sound Matching Session',
  // Dev-only sessions that use Firestore class/owner data
  'Music Who Are You?',
  'My Creativity',
  'Class Planning Session',
  'Now & Next',
  'Instrument Library',
  'Documentary Planning',
  'Auto Scroll'
] as const;

export function sessionRequiresAuth(session: string): boolean {
  return (SESSIONS_REQUIRING_AUTH as readonly string[]).includes(session);
}
