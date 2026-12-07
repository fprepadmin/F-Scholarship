import type { AnswerRecord, Exam, ExamMode, Question, QuestionType } from '../types';

export const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export function getQuestionType(q?: Pick<Question, 'questionType'> | null): QuestionType {
  if (
    q?.questionType === 'fill_blank' ||
    q?.questionType === 'short_answer' ||
    q?.questionType === 'essay'
  ) {
    return q.questionType;
  }
  return 'multiple_choice';
}

export function getQuestionTypeLabel(type: QuestionType): string {
  switch (type) {
    case 'fill_blank':
      return 'Điền vào chỗ trống';
    case 'short_answer':
      return 'Trả lời ngắn';
    case 'essay':
      return 'Tự luận';
    default:
      return 'Trắc nghiệm 4PA';
  }
}

export function getQuestionTypeBadgeStyle(type: QuestionType): string {
  switch (type) {
    case 'fill_blank':
      return 'border-[#CFE4FA] bg-[#EEF5FC] text-[#0057B8]';
    case 'short_answer':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'essay':
      return 'border-purple-200 bg-purple-50 text-purple-700';
    default:
      return 'border-[#FFD6B3] bg-[#FFF4EB] text-[#D95B00]';
  }
}

export function getExamMode(exam?: Pick<Exam, 'examMode'> | null): ExamMode {
  return exam?.examMode === 'real_exam' ? 'real_exam' : 'practice_exam';
}

export function getExamModeLabel(mode: ExamMode): string {
  return mode === 'real_exam' ? 'Kì thi thực' : 'Đề luyện thử';
}

export function normalizeTextAnswer(raw: string, caseSensitive = false): string {
  const cleaned = raw
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ');
  const normalizedDecimal = /^-?\d+(,\d+)?$/.test(cleaned)
    ? cleaned.replace(',', '.')
    : cleaned;
  return caseSensitive ? normalizedDecimal : normalizedDecimal.toLowerCase();
}

export function getQuestionMaxScore(q: Question): number {
  const type = getQuestionType(q);
  if (type === 'essay') {
    return q.maxScore && q.maxScore > 0 ? Number(q.maxScore) : 5;
  }
  return q.maxScore && q.maxScore > 0 ? Number(q.maxScore) : 1;
}

export function gradeObjectiveQuestion(
  q: Question,
  input: { selectedOptionIndex?: number; textAnswer?: string }
): { isCorrect: boolean; earnedScore: number; maxScore: number } {
  const type = getQuestionType(q);
  const maxScore = getQuestionMaxScore(q);

  if (type === 'multiple_choice') {
    const picked = input.selectedOptionIndex ?? -1;
    const isCorrect = picked === q.correctOptionIndex;
    return {
      isCorrect,
      earnedScore: isCorrect ? maxScore : 0,
      maxScore,
    };
  }

  if (type === 'fill_blank' || type === 'short_answer') {
    const rawStudent = (input.textAnswer || '').trim();
    if (!rawStudent) {
      return { isCorrect: false, earnedScore: 0, maxScore };
    }
    const normStudent = normalizeTextAnswer(rawStudent, Boolean(q.caseSensitive));
    const accepted = (q.acceptedAnswers || []).filter((a) => a.trim().length > 0);
    const isCorrect = accepted.some(
      (ans) => normalizeTextAnswer(ans, Boolean(q.caseSensitive)) === normStudent
    );
    return {
      isCorrect,
      earnedScore: isCorrect ? maxScore : 0,
      maxScore,
    };
  }

  // Essays must be graded via gradeEssayWithAI
  return { isCorrect: false, earnedScore: 0, maxScore };
}

export function computeScaledScore10(records: AnswerRecord[]): {
  score10: number;
  earnedTotal: number;
  maxTotal: number;
  correctCount: number;
} {
  let earnedTotal = 0;
  let maxTotal = 0;
  let correctCount = 0;

  for (const r of records) {
    const m = r.maxScore && r.maxScore > 0 ? r.maxScore : 1;
    const e = r.earnedScore !== undefined ? r.earnedScore : r.isCorrect ? m : 0;
    earnedTotal += e;
    maxTotal += m;
    if (r.isCorrect) correctCount += 1;
  }

  const score10 = maxTotal > 0 ? Number(((earnedTotal / maxTotal) * 10).toFixed(1)) : 0;
  return {
    score10,
    earnedTotal: Number(earnedTotal.toFixed(2)),
    maxTotal: Number(maxTotal.toFixed(2)),
    correctCount,
  };
}

export function formatCorrectAnswerDisplay(q: Question): string {
  const type = getQuestionType(q);
  if (type === 'multiple_choice') {
    return `${OPTION_LABELS[q.correctOptionIndex]}. ${q.options[q.correctOptionIndex] || ''}`;
  }
  if (type === 'fill_blank' || type === 'short_answer') {
    const list = (q.acceptedAnswers || []).filter(Boolean);
    return list.length > 0 ? list.join(' / ') : 'Chưa cấu hình đáp án';
  }
  return q.rubric?.trim() || 'Chấm theo barem tự luận';
}
