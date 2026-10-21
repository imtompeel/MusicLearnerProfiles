import { doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import {
  classSlug,
  normalisePlan,
  type CreativeActivityPlan
} from '../data/creativeActivity';

const LOCAL_PREFIX = 'creative_activity_';
const COLLECTION = 'creative_activity';

function localKey(className: string): string {
  return `${LOCAL_PREFIX}${classSlug(className)}`;
}

export function loadLocalPlan(className: string): CreativeActivityPlan | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(localKey(className));
    if (!raw) return null;
    return normalisePlan(JSON.parse(raw), className);
  } catch {
    return null;
  }
}

export function saveLocalPlan(plan: CreativeActivityPlan): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(localKey(plan.className), JSON.stringify(plan));
}

export async function loadCloudPlan(className: string): Promise<CreativeActivityPlan | null> {
  const snap = await getDoc(doc(db, COLLECTION, classSlug(className)));
  if (!snap.exists()) return null;
  return normalisePlan(snap.data(), className);
}

