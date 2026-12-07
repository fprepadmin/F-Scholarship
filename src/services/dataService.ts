import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_AI_SETTINGS, getVietnamDateKey } from '../lib/aiTutor';
import { db, isFirebaseConfigured } from '../lib/firebase';
import type {
  AIDailyCounter,
  AISettings,
  AIUsageLog,
  AIUserQuota,
  Attempt,
  Exam,
  Question,
  Topic,
  UserProfile,
} from '../types';

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      clean[key] = val;
    }
  }
  return clean;
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

// ==================== BATCH IMPORT ====================
export async function importExamBundle(
  topicsToSave: Topic[],
  questionsToSave: Question[],
  examToSave: Exam | null
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Hệ thống dữ liệu chưa sẵn sàng.');
  }

  const batch = writeBatch(db);
  for (const t of topicsToSave) {
    batch.set(doc(db, 'topics', t.id), stripUndefined(t as unknown as Record<string, unknown>), {
      merge: true,
    });
  }

  if (examToSave) {
    // Store exam questions independently inside the exam document rather than polluting the practice bank
    const cleanEmbedded = questionsToSave.map((q) =>
      stripUndefined(q as unknown as Record<string, unknown>)
    );
    const independentExam = stripUndefined({
      ...examToSave,
      questionIds: questionsToSave.map((q) => q.id),
      embeddedQuestions: cleanEmbedded,
    } as unknown as Record<string, unknown>);
    batch.set(doc(db, 'exams', examToSave.id), independentExam, { merge: true });
  } else {
    for (const q of questionsToSave) {
      batch.set(
        doc(db, 'questions', q.id),
        stripUndefined(q as unknown as Record<string, unknown>),
        { merge: true }
      );
    }
  }
  await batch.commit();
}

// ==================== USERS ====================
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (!isFirebaseConfigured || !db) return null;
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export async function listUsers(): Promise<UserProfile[]> {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(collection(db, 'users'));
  return snap.docs
    .map((d) => d.data() as UserProfile)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function upsertUserProfile(profile: UserProfile): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(
    doc(db, 'users', profile.uid),
    stripUndefined(profile as unknown as Record<string, unknown>),
    { merge: true }
  );
}

export async function updateUserFields(
  uid: string,
  patch: Partial<UserProfile>
): Promise<UserProfile | null> {
  if (!isFirebaseConfigured || !db) return null;
  await updateDoc(doc(db, 'users', uid), stripUndefined(patch as Record<string, unknown>));
  return getUserProfile(uid);
}

// ==================== TOPICS ====================
export async function listTopics(): Promise<Topic[]> {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(collection(db, 'topics'));
  const list = snap.docs.map((d) => d.data() as Topic);
  return list.sort((a, b) => a.order - b.order);
}

export async function saveTopic(topic: Topic): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(
    doc(db, 'topics', topic.id),
    stripUndefined(topic as unknown as Record<string, unknown>),
    { merge: true }
  );
}

export async function deleteTopic(topicId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await deleteDoc(doc(db, 'topics', topicId));
}

// ==================== QUESTIONS ====================
export async function listQuestions(): Promise<Question[]> {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(collection(db, 'questions'));
  return snap.docs
    .map((d) => d.data() as Question)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveQuestion(question: Question): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(
    doc(db, 'questions', question.id),
    stripUndefined(question as unknown as Record<string, unknown>),
    { merge: true }
  );
}

export async function deleteQuestion(questionId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await deleteDoc(doc(db, 'questions', questionId));
}

// ==================== EXAMS ====================
export async function listExams(onlyPublished = false): Promise<Exam[]> {
  if (!isFirebaseConfigured || !db) return [];
  const ref = collection(db, 'exams');
  const snap = onlyPublished
    ? await getDocs(query(ref, where('isPublished', '==', true)))
    : await getDocs(ref);
  return snap.docs
    .map((d) => d.data() as Exam)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveExam(exam: Exam): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const cleanEmbedded = exam.embeddedQuestions
    ? exam.embeddedQuestions.map((q) => stripUndefined(q as unknown as Record<string, unknown>))
    : undefined;
  await setDoc(
    doc(db, 'exams', exam.id),
    stripUndefined({
      ...exam,
      embeddedQuestions: cleanEmbedded,
    } as unknown as Record<string, unknown>),
    { merge: true }
  );
}

export async function deleteExam(examId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await deleteDoc(doc(db, 'exams', examId));
}

// ==================== ATTEMPTS ====================
export async function listAttempts(userId?: string): Promise<Attempt[]> {
  if (!isFirebaseConfigured || !db) return [];
  const ref = collection(db, 'attempts');
  const snap = userId
    ? await getDocs(query(ref, where('userId', '==', userId)))
    : await getDocs(ref);
  return snap.docs
    .map((d) => d.data() as Attempt)
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
}

export async function saveAttempt(attempt: Attempt): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(
    doc(db, 'attempts', attempt.id),
    stripUndefined(attempt as unknown as Record<string, unknown>)
  );
}

// ==================== AI TRAFFIC & QUOTA MANAGEMENT ====================
export function emptyAIDailyCounter(dateKey = getVietnamDateKey()): AIDailyCounter {
  return {
    dateKey,
    totalRequests: 0,
    successRequests: 0,
    fallbackRequests: 0,
    blockedRequests: 0,
    errorRequests: 0,
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    updatedAt: new Date().toISOString(),
  };
}

export async function getAISettings(): Promise<AISettings> {
  if (!isFirebaseConfigured || !db) return DEFAULT_AI_SETTINGS;
  try {
    const snap = await getDoc(doc(db, 'systemSettings', 'ai_config'));
    if (!snap.exists()) return DEFAULT_AI_SETTINGS;
    return {
      ...DEFAULT_AI_SETTINGS,
      ...(snap.data() as Partial<AISettings>),
      id: 'ai_config',
      provider: 'groq',
    };
  } catch {
    return DEFAULT_AI_SETTINGS;
  }
}

export async function saveAISettings(settings: AISettings): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(
    doc(db, 'systemSettings', 'ai_config'),
    stripUndefined({
      ...settings,
      id: 'ai_config',
      provider: 'groq',
    } as unknown as Record<string, unknown>),
    { merge: true }
  );
}

export async function getAIDailyCounter(dateKey = getVietnamDateKey()): Promise<AIDailyCounter> {
  if (!isFirebaseConfigured || !db) return emptyAIDailyCounter(dateKey);
  try {
    const snap = await getDoc(doc(db, 'aiDailyCounters', dateKey));
    if (!snap.exists()) return emptyAIDailyCounter(dateKey);
    return {
      ...emptyAIDailyCounter(dateKey),
      ...(snap.data() as Partial<AIDailyCounter>),
      dateKey,
    };
  } catch {
    return emptyAIDailyCounter(dateKey);
  }
}

export async function listAIDailyCounters(limitCount = 30): Promise<AIDailyCounter[]> {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(
    query(collection(db, 'aiDailyCounters'), orderBy('dateKey', 'desc'), limit(limitCount))
  );
  return snap.docs
    .map((d) => d.data() as AIDailyCounter)
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey));
}

export async function getAIUserQuota(uid: string): Promise<AIUserQuota | null> {
  if (!isFirebaseConfigured || !db) return null;
  try {
    const snap = await getDoc(doc(db, 'aiUserQuotas', uid));
    return snap.exists() ? (snap.data() as AIUserQuota) : null;
  } catch {
    return null;
  }
}

export async function listAIUserQuotas(): Promise<AIUserQuota[]> {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(collection(db, 'aiUserQuotas'));
  return snap.docs.map((d) => d.data() as AIUserQuota);
}

export async function saveAIUserQuota(quota: AIUserQuota): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(
    doc(db, 'aiUserQuotas', quota.uid),
    stripUndefined(quota as unknown as Record<string, unknown>),
    { merge: true }
  );
}

export async function listUserAIUsageLogs(
  userId: string,
  dateKey?: string
): Promise<AIUsageLog[]> {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(
    query(collection(db, 'aiUsageLogs'), where('userId', '==', userId))
  );
  const rows = snap.docs.map((d) => d.data() as AIUsageLog);
  const filtered = dateKey ? rows.filter((item) => item.dateKey === dateKey) : rows;
  return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listAllAIUsageLogs(limitCount = 500): Promise<AIUsageLog[]> {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(
    query(collection(db, 'aiUsageLogs'), orderBy('createdAt', 'desc'), limit(limitCount))
  );
  return snap.docs.map((d) => d.data() as AIUsageLog);
}

export async function recordAIUsageEvent(log: AIUsageLog): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const firestoreDb = db;
  const counterRef = doc(firestoreDb, 'aiDailyCounters', log.dateKey);
  const logRef = doc(firestoreDb, 'aiUsageLogs', log.id);

  await runTransaction(firestoreDb, async (tx) => {
    const counterSnap = await tx.get(counterRef);
    const prev = counterSnap.exists()
      ? { ...emptyAIDailyCounter(log.dateKey), ...(counterSnap.data() as Partial<AIDailyCounter>) }
      : emptyAIDailyCounter(log.dateKey);

    const nextCounter: AIDailyCounter = {
      dateKey: log.dateKey,
      totalRequests: prev.totalRequests + 1,
      successRequests: prev.successRequests + (log.status === 'success' ? 1 : 0),
      fallbackRequests: prev.fallbackRequests + (log.status === 'fallback' ? 1 : 0),
      blockedRequests: prev.blockedRequests + (log.status === 'blocked_limit' ? 1 : 0),
      errorRequests: prev.errorRequests + (log.status === 'error' ? 1 : 0),
      promptTokens: prev.promptTokens + Math.max(0, Math.round(log.promptTokens)),
      completionTokens: prev.completionTokens + Math.max(0, Math.round(log.completionTokens)),
      totalTokens: prev.totalTokens + Math.max(0, Math.round(log.totalTokens)),
      updatedAt: log.createdAt,
    };

    tx.set(logRef, stripUndefined(log as unknown as Record<string, unknown>));
    tx.set(counterRef, stripUndefined(nextCounter as unknown as Record<string, unknown>));
  });
}

export async function deleteAIUsageLog(logId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await deleteDoc(doc(db, 'aiUsageLogs', logId));
}
