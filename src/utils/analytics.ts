import type {
  Attempt,
  DifficultyLevel,
  Question,
  SubjectId,
  Topic,
  TopicAnalytics,
  UserProfile,
} from '../types';

export function computeTopicAnalytics(
  topics: Topic[],
  questions: Question[],
  attempts: Attempt[]
): TopicAnalytics[] {
  const questionCounts = new Map<string, number>();
  for (const q of questions) {
    questionCounts.set(q.topicId, (questionCounts.get(q.topicId) || 0) + 1);
  }

  const statsMap = new Map<string, { total: number; wrong: number; correct: number }>();
  for (const attempt of attempts) {
    for (const ans of attempt.answers) {
      const current = statsMap.get(ans.topicId) || { total: 0, wrong: 0, correct: 0 };
      current.total += 1;
      if (ans.isCorrect) {
        current.correct += 1;
      } else {
        current.wrong += 1;
      }
      statsMap.set(ans.topicId, current);
    }
  }

  return topics.map((topic) => {
    const stat = statsMap.get(topic.id) || { total: 0, wrong: 0, correct: 0 };
    const errorRate = stat.total > 0 ? Math.round((stat.wrong / stat.total) * 100) : 0;
    const accuracyRate = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;

    return {
      topic,
      totalAnswered: stat.total,
      wrongCount: stat.wrong,
      correctCount: stat.correct,
      errorRate,
      accuracyRate,
      questionCount: questionCounts.get(topic.id) || 0,
    };
  });
}

export interface SubjectBreakdown {
  subject: SubjectId;
  label: string;
  totalAnswered: number;
  correctCount: number;
  wrongCount: number;
  accuracyRate: number;
  errorRate: number;
}

export function computeSubjectBreakdown(attempts: Attempt[]): SubjectBreakdown[] {
  const map: Record<SubjectId, { total: number; correct: number; wrong: number }> = {
    math: { total: 0, correct: 0, wrong: 0 },
    literature: { total: 0, correct: 0, wrong: 0 },
  };

  for (const att of attempts) {
    for (const ans of att.answers) {
      const bucket = map[ans.subject];
      if (!bucket) continue;
      bucket.total += 1;
      if (ans.isCorrect) bucket.correct += 1;
      else bucket.wrong += 1;
    }
  }

  return (['math', 'literature'] as SubjectId[]).map((subj) => {
    const s = map[subj];
    return {
      subject: subj,
      label: getSubjectLabel(subj),
      totalAnswered: s.total,
      correctCount: s.correct,
      wrongCount: s.wrong,
      accuracyRate: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
      errorRate: s.total > 0 ? Math.round((s.wrong / s.total) * 100) : 0,
    };
  });
}

export interface DifficultyBreakdown {
  difficulty: DifficultyLevel;
  label: string;
  totalAnswered: number;
  correctCount: number;
  wrongCount: number;
  accuracyRate: number;
  errorRate: number;
}

export function computeDifficultyBreakdown(
  questions: Question[],
  attempts: Attempt[]
): DifficultyBreakdown[] {
  const qMap = new Map(questions.map((q) => [q.id, q]));
  const map: Record<DifficultyLevel, { total: number; correct: number; wrong: number }> = {
    easy: { total: 0, correct: 0, wrong: 0 },
    medium: { total: 0, correct: 0, wrong: 0 },
    hard: { total: 0, correct: 0, wrong: 0 },
  };

  for (const att of attempts) {
    for (const ans of att.answers) {
      const q = qMap.get(ans.questionId);
      if (!q) continue;
      const bucket = map[q.difficulty];
      bucket.total += 1;
      if (ans.isCorrect) bucket.correct += 1;
      else bucket.wrong += 1;
    }
  }

  return (['easy', 'medium', 'hard'] as DifficultyLevel[]).map((diff) => {
    const s = map[diff];
    return {
      difficulty: diff,
      label: getDifficultyLabel(diff),
      totalAnswered: s.total,
      correctCount: s.correct,
      wrongCount: s.wrong,
      accuracyRate: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
      errorRate: s.total > 0 ? Math.round((s.wrong / s.total) * 100) : 0,
    };
  });
}

export interface DailyProgressPoint {
  dateLabel: string;
  isoDate: string;
  attemptsCount: number;
  questionsAnswered: number;
  accuracyRate: number;
  avgScore: number;
}

export function computeDailyProgress(attempts: Attempt[], maxDays = 10): DailyProgressPoint[] {
  const dayMap = new Map<
    string,
    { attempts: number; totalQ: number; correctQ: number; scoreSum: number }
  >();

  for (const att of attempts) {
    const dayKey = att.completedAt.slice(0, 10);
    const cur = dayMap.get(dayKey) || { attempts: 0, totalQ: 0, correctQ: 0, scoreSum: 0 };
    cur.attempts += 1;
    cur.totalQ += att.totalCount;
    cur.correctQ += att.correctCount;
    cur.scoreSum += att.score;
    dayMap.set(dayKey, cur);
  }

  return Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-maxDays)
    .map(([isoDate, s]) => ({
      isoDate,
      dateLabel: isoDate.slice(8, 10) + '/' + isoDate.slice(5, 7),
      attemptsCount: s.attempts,
      questionsAnswered: s.totalQ,
      accuracyRate: s.totalQ > 0 ? Math.round((s.correctQ / s.totalQ) * 100) : 0,
      avgScore: s.attempts > 0 ? Number((s.scoreSum / s.attempts).toFixed(1)) : 0,
    }));
}

export interface SchoolSummary {
  schoolName: string;
  studentCount: number;
  attemptsCount: number;
  totalAnswered: number;
  accuracyRate: number;
}

export function computeSchoolSummaries(
  users: UserProfile[],
  attempts: Attempt[]
): SchoolSummary[] {
  const userMap = new Map(users.map((u) => [u.uid, u]));
  const schoolMap = new Map<
    string,
    { students: Set<string>; attempts: number; totalQ: number; correctQ: number }
  >();

  for (const u of users) {
    if (u.role !== 'student') continue;
    const name = u.schoolName.trim() || 'Chưa cập nhật trường';
    const cur = schoolMap.get(name) || {
      students: new Set<string>(),
      attempts: 0,
      totalQ: 0,
      correctQ: 0,
    };
    cur.students.add(u.uid);
    schoolMap.set(name, cur);
  }

  for (const att of attempts) {
    const u = userMap.get(att.userId);
    const name = u?.schoolName.trim() || 'Chưa cập nhật trường';
    const cur = schoolMap.get(name) || {
      students: new Set<string>(),
      attempts: 0,
      totalQ: 0,
      correctQ: 0,
    };
    cur.students.add(att.userId);
    cur.attempts += 1;
    cur.totalQ += att.totalCount;
    cur.correctQ += att.correctCount;
    schoolMap.set(name, cur);
  }

  return Array.from(schoolMap.entries())
    .map(([schoolName, s]) => ({
      schoolName,
      studentCount: s.students.size,
      attemptsCount: s.attempts,
      totalAnswered: s.totalQ,
      accuracyRate: s.totalQ > 0 ? Math.round((s.correctQ / s.totalQ) * 100) : 0,
    }))
    .sort((a, b) => b.studentCount - a.studentCount || b.attemptsCount - a.attemptsCount);
}

export function getSubjectLabel(subject: 'math' | 'literature' | 'mixed'): string {
  if (subject === 'math') return 'Toán học';
  if (subject === 'literature') return 'Ngữ Văn';
  return 'Tổng hợp Toán & Ngữ Văn';
}

export function getExamTypeLabel(_examType?: 'dgnl' | 'scholarship' | 'both'): string {
  return 'ĐGNL & Học bổng';
}

export function getDifficultyLabel(difficulty: 'easy' | 'medium' | 'hard'): string {
  if (difficulty === 'easy') return 'Nhận biết';
  if (difficulty === 'medium') return 'Thông hiểu';
  return 'Vận dụng cao';
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins} phút ${secs < 10 ? '0' : ''}${secs} giây`;
}

export function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}
