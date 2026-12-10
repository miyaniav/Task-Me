import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import type {
  ChatMessage,
  ChatSender,
  PosterProfile,
  TaskItem,
  TaskOffer,
  TaskerProfileCloud,
} from '../types/marketplace';

function clampStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function formatTimeLabel(raw: unknown): string {
  if (raw && typeof raw === 'object' && 'toDate' in raw && typeof (raw as { toDate: () => Date }).toDate === 'function') {
    const d = (raw as { toDate: () => Date }).toDate();
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  return 'Just now';
}

function toEpochMs(raw: unknown): number {
  if (raw && typeof raw === 'object' && 'toMillis' in raw && typeof (raw as { toMillis: () => number }).toMillis === 'function') {
    return (raw as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export async function fetchPosterProfile(uid: string): Promise<PosterProfile | null> {
  const path = `posterProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'posterProfiles', uid));
    if (!snap.exists()) return null;
    return snap.data() as PosterProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePosterProfile(
  uid: string,
  input: {
    displayName: string;
    neighborhood: string;
    bio: string;
    photoUrl: string;
  },
  isNew: boolean
): Promise<PosterProfile> {
  const path = `posterProfiles/${uid}`;
  const cleanPayload = {
    uid,
    displayName: clampStr(input.displayName || 'Task Me Poster', 80),
    neighborhood: clampStr(input.neighborhood || 'Austin, TX', 100),
    bio: clampStr(input.bio || '', 500),
    photoUrl: clampStr(input.photoUrl || '', 500),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'posterProfiles', uid), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'posterProfiles', uid), {
        displayName: cleanPayload.displayName,
        neighborhood: cleanPayload.neighborhood,
        bio: cleanPayload.bio,
        photoUrl: cleanPayload.photoUrl,
        updatedAt: serverTimestamp(),
      });
    }
    return cleanPayload;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function fetchTaskerProfile(uid: string): Promise<TaskerProfileCloud | null> {
  const path = `taskerProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'taskerProfiles', uid));
    if (!snap.exists()) return null;
    return snap.data() as TaskerProfileCloud;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveTaskerProfile(
  uid: string,
  input: {
    displayName: string;
    headline: string;
    neighborhood: string;
    bio: string;
    skills: string[];
    hourlyRate: number;
    idVerified: boolean;
    insured: boolean;
    photoUrl: string;
  },
  isNew: boolean
): Promise<TaskerProfileCloud> {
  const path = `taskerProfiles/${uid}`;
  const cleanSkills = input.skills
    .map((s) => clampStr(s, 50))
    .filter(Boolean)
    .slice(0, 10);

  const cleanPayload = {
    uid,
    displayName: clampStr(input.displayName || 'Task Me Pro', 80),
    headline: clampStr(input.headline || 'Local Task Specialist', 120),
    neighborhood: clampStr(input.neighborhood || 'Austin, TX', 100),
    bio: clampStr(input.bio || '', 600),
    skills: cleanSkills,
    hourlyRate: Math.min(5000, Math.max(15, Number(input.hourlyRate) || 45)),
    idVerified: Boolean(input.idVerified),
    insured: Boolean(input.insured),
    photoUrl: clampStr(input.photoUrl || '', 500),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'taskerProfiles', uid), {
        ...cleanPayload,
        rating: 5,
        completedTasks: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { ...cleanPayload, rating: 5, completedTasks: 0 };
    } else {
      await updateDoc(doc(db, 'taskerProfiles', uid), {
        displayName: cleanPayload.displayName,
        headline: cleanPayload.headline,
        neighborhood: cleanPayload.neighborhood,
        bio: cleanPayload.bio,
        skills: cleanPayload.skills,
        hourlyRate: cleanPayload.hourlyRate,
        idVerified: cleanPayload.idVerified,
        insured: cleanPayload.insured,
        photoUrl: cleanPayload.photoUrl,
        updatedAt: serverTimestamp(),
      });
      const existing = await fetchTaskerProfile(uid);
      return (
        existing ?? {
          ...cleanPayload,
          rating: 5,
          completedTasks: 0,
        }
      );
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function listPublicTaskers(): Promise<TaskerProfileCloud[]> {
  const path = 'taskerProfiles';
  try {
    const q = query(collection(db, path), where('hourlyRate', '>=', 15), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TaskerProfileCloud);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeToCloudTasks(
  onData: (tasks: TaskItem[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'tasks';
  const q = query(
    collection(db, path),
    where('escrowStatus', 'in', ['pending', 'held', 'released']),
    limit(40)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const sortedDocs = [...snapshot.docs].sort(
        (a, b) => toEpochMs(b.data().createdAt) - toEpochMs(a.data().createdAt)
      );
      const parsed: TaskItem[] = sortedDocs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          posterUid: String(d.posterUid || ''),
          posterName: String(d.posterName || 'Poster'),
          isCloud: true,
          title: String(d.title || ''),
          category: String(d.category || 'Something else'),
          location: String(d.location || ''),
          budget: Number(d.budget || 0),
          offersCount: Number(d.offersCount || 0),
          messagesCount: Number(d.messagesCount || 0),
          when: String(d.when || 'Flexible'),
          desc: String(d.desc || ''),
          lat: Number(d.lat || 30.2672),
          lng: Number(d.lng || -97.7431),
          offsetLat: Number(d.offsetLat || 0),
          offsetLng: Number(d.offsetLng || 0),
          escrowStatus: (d.escrowStatus as TaskItem['escrowStatus']) || 'pending',
          escrowAmount: Number(d.escrowAmount || d.budget || 0),
          assignedTaskerUid: String(d.assignedTaskerUid || ''),
          assignedTasker: d.assignedTaskerName ? String(d.assignedTaskerName) : undefined,
          completedAt: d.completedAtLabel ? String(d.completedAtLabel) : undefined,
          offers: [],
          messages: [],
        };
      });
      onData(parsed);
    },
    (err) => {
      if (onError) onError(err);
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function createCloudTask(input: {
  posterUid: string;
  posterName: string;
  title: string;
  category: string;
  location: string;
  desc: string;
  when: string;
  budget: number;
  lat: number;
  lng: number;
  offsetLat: number;
  offsetLng: number;
}): Promise<string> {
  const taskId = `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `tasks/${taskId}`;

  const cleanBudget = Math.min(50000, Math.max(10, Number(input.budget) || 100));

  try {
    await setDoc(doc(db, 'tasks', taskId), {
      id: taskId,
      posterUid: input.posterUid,
      posterName: clampStr(input.posterName || 'Poster', 80),
      title: clampStr(input.title, 140),
      category: clampStr(input.category, 60),
      location: clampStr(input.location, 120),
      desc: clampStr(input.desc, 1200),
      when: clampStr(input.when || 'Flexible', 80),
      budget: cleanBudget,
      lat: input.lat,
      lng: input.lng,
      offsetLat: Math.min(5, Math.max(-5, input.offsetLat)),
      offsetLng: Math.min(5, Math.max(-5, input.offsetLng)),
      escrowStatus: 'pending',
      escrowAmount: cleanBudget,
      assignedTaskerUid: '',
      assignedTaskerName: '',
      offersCount: 0,
      messagesCount: 0,
      completedAtLabel: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return taskId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeToTaskOffers(
  taskId: string,
  onData: (offers: TaskOffer[]) => void
): Unsubscribe {
  const path = `tasks/${taskId}/offers`;
  const q = query(
    collection(db, 'tasks', taskId, 'offers'),
    where('taskId', '==', taskId),
    limit(30)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const sortedDocs = [...snapshot.docs].sort(
        (a, b) => toEpochMs(b.data().createdAt) - toEpochMs(a.data().createdAt)
      );
      const offers: TaskOffer[] = sortedDocs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          taskerUid: String(d.taskerUid || ''),
          taskerName: String(d.taskerName || 'Tasker'),
          taskerRating: Number(d.taskerRating ?? 5),
          completedTasks: Number(d.completedTasks ?? 0),
          amount: Number(d.amount || 0),
          message: String(d.message || ''),
          createdAt: formatTimeLabel(d.createdAt),
        };
      });
      onData(offers);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeToTaskMessages(
  taskId: string,
  onData: (messages: ChatMessage[]) => void
): Unsubscribe {
  const path = `tasks/${taskId}/messages`;
  const q = query(
    collection(db, 'tasks', taskId, 'messages'),
    where('taskId', '==', taskId),
    limit(60)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const sortedDocs = [...snapshot.docs].sort(
        (a, b) => toEpochMs(a.data().createdAt) - toEpochMs(b.data().createdAt)
      );
      const messages: ChatMessage[] = sortedDocs.map((docSnap) => {
        const d = docSnap.data();
        const amt = Number(d.proposedAmount || 0);
        return {
          id: String(d.id || docSnap.id),
          sender: (d.senderRole as ChatSender) || 'customer',
          senderName: String(d.senderName || 'User'),
          authorUid: String(d.authorUid || ''),
          text: String(d.text || ''),
          timestamp: formatTimeLabel(d.createdAt),
          proposedAmount: amt > 0 ? amt : undefined,
        };
      });
      onData(messages);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function submitCloudOffer(
  taskId: string,
  input: {
    taskerUid: string;
    taskerName: string;
    taskerRating: number;
    completedTasks: number;
    amount: number;
    message: string;
  }
): Promise<void> {
  const offerId = `off-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `tasks/${taskId}/offers/${offerId}`;
  const cleanAmount = Math.min(50000, Math.max(10, Number(input.amount) || 50));
  const cleanMessage = clampStr(input.message, 600);
  const cleanName = clampStr(input.taskerName || 'Tasker', 80);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'tasks', taskId, 'offers', offerId), {
      id: offerId,
      taskId,
      taskerUid: input.taskerUid,
      taskerName: cleanName,
      taskerRating: Math.min(5, Math.max(0, Number(input.taskerRating ?? 5))),
      completedTasks: Math.max(0, Number(input.completedTasks ?? 0)),
      amount: cleanAmount,
      message: cleanMessage,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'tasks', taskId, 'messages', msgId), {
      id: msgId,
      taskId,
      authorUid: input.taskerUid,
      senderRole: 'tasker',
      senderName: cleanName,
      text: cleanMessage,
      proposedAmount: cleanAmount,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'tasks', taskId), {
      offersCount: increment(1),
      messagesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function sendCloudMessage(
  taskId: string,
  input: {
    authorUid: string;
    senderRole: ChatSender;
    senderName: string;
    text: string;
    proposedAmount?: number;
  }
): Promise<void> {
  const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `tasks/${taskId}/messages/${msgId}`;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'tasks', taskId, 'messages', msgId), {
      id: msgId,
      taskId,
      authorUid: input.authorUid,
      senderRole: input.senderRole,
      senderName: clampStr(input.senderName, 80),
      text: clampStr(input.text, 800),
      proposedAmount: input.proposedAmount ? Math.min(50000, Math.max(0, input.proposedAmount)) : 0,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'tasks', taskId), {
      messagesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function acceptCloudOfferIntoEscrow(
  taskId: string,
  posterUid: string,
  posterName: string,
  offer: TaskOffer
): Promise<void> {
  const path = `tasks/${taskId}`;
  const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const taskerUid = offer.taskerUid || 'tasker-assigned';

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'tasks', taskId), {
      escrowStatus: 'held',
      escrowAmount: offer.amount,
      assignedTaskerUid: taskerUid,
      assignedTaskerName: clampStr(offer.taskerName, 80),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'tasks', taskId, 'messages', msgId), {
      id: msgId,
      taskId,
      authorUid: posterUid,
      senderRole: 'customer',
      senderName: clampStr(posterName, 80),
      text: `Offer accepted! $${offer.amount} is now securely held in Task Me Escrow for ${offer.taskerName}.`,
      proposedAmount: offer.amount,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markCloudTaskComplete(
  taskId: string,
  posterUid: string,
  posterName: string,
  escrowAmount: number
): Promise<void> {
  const path = `tasks/${taskId}`;
  const nowLabel = `Released today at ${new Date().toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })}`;
  const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'tasks', taskId), {
      escrowStatus: 'released',
      completedAtLabel: nowLabel,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'tasks', taskId, 'messages', msgId), {
      id: msgId,
      taskId,
      authorUid: posterUid,
      senderRole: 'customer',
      senderName: clampStr(posterName, 80),
      text: `Marked task as complete! Escrow funds ($${escrowAmount}) have been released.`,
      proposedAmount: 0,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
