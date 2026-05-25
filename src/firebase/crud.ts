import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

export interface LeaderboardEntry {
  id: string;
  player: string;
  score: number;
  createdAt?: unknown;
}

const COLLECTION = "leaderboard";

export async function addEntry(
  player: string,
  score: number,
): Promise<string | null> {
  if (score <= 100) return null;
  const ref = await addDoc(collection(db, COLLECTION), {
    player,
    score,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getTopEntries(): Promise<LeaderboardEntry[]> {
  const q = query(
    collection(db, COLLECTION),
    orderBy("score", "desc"),
    limit(5),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as LeaderboardEntry);
}

export async function updatePlayerName(
  id: string,
  newName: string,
): Promise<void> {
  await updateDoc(doc(db, COLLECTION, id), { player: newName });
}

export async function deleteEntry(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
