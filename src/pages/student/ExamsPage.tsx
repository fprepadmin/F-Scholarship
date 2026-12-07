import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  FileText,
  Lightbulb,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
  XCircle,
} from 'lucide-react';
import { RichContent } from '../../components/common/RichContent';
import { useAuth } from '../../context/AuthContext';
import {
  DEFAULT_AI_SETTINGS,
  getVietnamDateKey,
  gradeEssayWithAI,
} from '../../lib/aiTutor';
import {
  generateId,
  getAISettings,
  getAIUserQuota,
  listAttempts,
  listExams,
  listQuestions,
  listTopics,
  recordAIUsageEvent,
  saveAttempt,
} from '../../services/dataService';
import type {
  AIUsageLog,
  AnswerRecord,
  Attempt,
  Exam,
  ExamMode,
  ExamSubject,
  Question,
  Topic,
} from '../../types';
import {
  formatDuration,
  getDifficultyLabel,
  getExamTypeLabel,
  getSubjectLabel,
} from '../../utils/analytics';
import {
  computeScaledScore10,
  formatCorrectAnswerDisplay,
  getExamMode,
  getExamModeLabel,
  getQuestionMaxScore,
  getQuestionType,
  getQuestionTypeBadgeStyle,
  getQuestionTypeLabel,
  gradeObjectiveQuestion,
  OPTION_LABELS,
} from '../../utils/questionGrading';

interface DraftAnswer {
  optionIdx?: number;
  text?: string;
}

export const ExamsPage: React.FC = () => {
  const { user } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [myAttempts, setMyAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);

  const [modeFilter, setModeFilter] = useState<'all' | ExamMode>('all');
  const [subjectFilter, setSubjectFilter] = useState<'all' | ExamSubject>('all');

  // Active Exam Taking State
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);

  // Answers stored in draftMap (for both modes); in practice_exam, gradedMap tracks submitted/checked answers
  const [draftMap, setDraftMap] = useState<Record<string, DraftAnswer>>({});
  const [practiceGradedMap, setPracticeGradedMap] = useState<Record<string, AnswerRecord>>({});
  const [gradingQuestionId, setGradingQuestionId] = useState<string | null>(null);
  const [confirmSubmitBanner, setConfirmSubmitBanner] = useState(false);

  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [submittedAttempt, setSubmittedAttempt] = useState<Attempt | null>(null);
  const [savingAttempt, setSavingAttempt] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [e, q, t, att] = await Promise.all([
          listExams(true),
          listQuestions(),
          listTopics(),
          user ? listAttempts(user.uid) : Promise.resolve([] as Attempt[]),
        ]);
        setExams(e);
        setQuestions(q);
        setTopics(t);
        setMyAttempts(att);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeExam?.id, Boolean(submittedAttempt)]);

  // Countdown timer
  useEffect(() => {
    if (!activeExam || submittedAttempt) return;
    if (secondsLeft <= 0) {
      handleFinishExam();
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeExam, submittedAttempt, secondsLeft]);

  const topicMap = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics]);
  const questionMap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  const attemptCountsByExam = useMemo(() => {
    const map = new Map<string, number>();
    for (const att of myAttempts) {
      if (att.examId) {
        map.set(att.examId, (map.get(att.examId) || 0) + 1);
      }
    }
    return map;
  }, [myAttempts]);

  const filteredExams = useMemo(() => {
    return exams.filter((e) => {
      if (modeFilter !== 'all' && getExamMode(e) !== modeFilter) return false;
      if (subjectFilter !== 'all' && e.subject !== subjectFilter) return false;
      return true;
    });
  }, [exams, modeFilter, subjectFilter]);

  const activeExamMode: ExamMode = getExamMode(activeExam);
  const isRealExam = activeExamMode === 'real_exam';

  const startExam = (exam: Exam) => {
    const resolved =
      exam.embeddedQuestions && exam.embeddedQuestions.length > 0
        ? [...exam.embeddedQuestions]
        : exam.questionIds
            .map((id) => questionMap.get(id))
            .filter((item): item is Question => Boolean(item));

    setActiveExam(exam);
    setExamQuestions(resolved);
    setCurrentIdx(0);
    setDraftMap({});
    setPracticeGradedMap({});
    setConfirmSubmitBanner(false);
    setSecondsLeft(exam.durationMinutes * 60);
    setStartedAt(Date.now());
    setSubmittedAttempt(null);
  };

  const gradeOneEssayWithQuotaCheck = async (
    q: Question,
    studentText: string
  ): Promise<AnswerRecord> => {
    const maxScore = getQuestionMaxScore(q);
    if (!user) {
      return {
        questionId: q.id,
        topicId: q.topicId,
        subject: q.subject,
        questionType: 'essay',
        selectedOptionIndex: -1,
        textAnswer: studentText,
        isCorrect: false,
        earnedScore: 0,
        maxScore,
        aiFeedback: 'Cần đăng nhập để chấm điểm tự luận.',
        gradedBy: 'fallback',
      };
    }

    const todayKey = getVietnamDateKey();
    const [settings, quota] = await Promise.all([
      getAISettings().catch(() => DEFAULT_AI_SETTINGS),
      getAIUserQuota(user.uid).catch(() => null),
    ]);

    const blockedByAdmin = !settings.enabled || Boolean(quota?.isBlocked);

    const result = await gradeEssayWithAI({
      question: q,
      studentAnswer: studentText,
    });

    const usageLog: AIUsageLog = {
      id: generateId('ailog'),
      userId: user.uid,
      userName: user.fullName || user.email,
      userEmail: user.email,
      dateKey: todayKey,
      provider: blockedByAdmin ? 'fallback' : result.provider,
      model: result.model,
      questionId: q.id,
      topicId: q.topicId,
      subject: q.subject,
      promptTokens: blockedByAdmin ? 0 : result.promptTokens,
      completionTokens: blockedByAdmin ? 0 : result.completionTokens,
      totalTokens: blockedByAdmin ? 0 : result.totalTokens,
      latencyMs: result.latencyMs,
      status: blockedByAdmin ? 'blocked_limit' : result.status,
      errorMessage: blockedByAdmin
        ? 'AI đang tạm khóa bởi quản trị viên — dùng điểm tham khảo'
        : result.errorMessage,
      createdAt: new Date().toISOString(),
    };
    recordAIUsageEvent(usageLog).catch(() => {});

    return {
      questionId: q.id,
      topicId: q.topicId,
      subject: q.subject,
      questionType: 'essay',
      selectedOptionIndex: -1,
      textAnswer: studentText,
      isCorrect: result.isPassing,
      earnedScore: result.score,
      maxScore: result.maxScore,
      aiFeedback: result.overallFeedback,
      criteriaBreakdown: result.criteriaBreakdown,
      gradedBy: result.gradedBy,
    };
  };

  const handleSelectMCOption = (q: Question, optionIdx: number) => {
    if (isRealExam) {
      setDraftMap((prev) => ({
        ...prev,
        [q.id]: { ...prev[q.id], optionIdx },
      }));
      return;
    }

    // Practice exam: lock immediately & show instant feedback
    if (practiceGradedMap[q.id]) return;
    setDraftMap((prev) => ({ ...prev, [q.id]: { optionIdx } }));
    const res = gradeObjectiveQuestion(q, { selectedOptionIndex: optionIdx });
    setPracticeGradedMap((prev) => ({
      ...prev,
      [q.id]: {
        questionId: q.id,
        topicId: q.topicId,
        subject: q.subject,
        questionType: 'multiple_choice',
        selectedOptionIndex: optionIdx,
        isCorrect: res.isCorrect,
        earnedScore: res.earnedScore,
        maxScore: res.maxScore,
        gradedBy: 'auto',
      },
    }));
  };

  const handleTextChange = (qId: string, text: string) => {
    setDraftMap((prev) => ({
      ...prev,
      [qId]: { ...prev[qId], text },
    }));
  };

  const handleCheckPracticeQuestion = async (q: Question) => {
    if (isRealExam || practiceGradedMap[q.id]) return;
    const qType = getQuestionType(q);
    const textVal = (draftMap[q.id]?.text || '').trim();
    if (!textVal) return;

    if (qType === 'essay') {
      setGradingQuestionId(q.id);
      try {
        const record = await gradeOneEssayWithQuotaCheck(q, textVal);
        setPracticeGradedMap((prev) => ({ ...prev, [q.id]: record }));
      } finally {
        setGradingQuestionId(null);
      }
      return;
    }

    const res = gradeObjectiveQuestion(q, { textAnswer: textVal });
    setPracticeGradedMap((prev) => ({
      ...prev,
      [q.id]: {
        questionId: q.id,
        topicId: q.topicId,
        subject: q.subject,
        questionType: qType,
        selectedOptionIndex: -1,
        textAnswer: textVal,
        isCorrect: res.isCorrect,
        earnedScore: res.earnedScore,
        maxScore: res.maxScore,
        gradedBy: 'auto',
      },
    }));
  };

  const isQuestionAnsweredInDraft = (q: Question): boolean => {
    const qType = getQuestionType(q);
    if (!isRealExam && practiceGradedMap[q.id]) return true;
    const d = draftMap[q.id];
    if (!d) return false;
    if (qType === 'multiple_choice') return d.optionIdx !== undefined;
    return Boolean(d.text && d.text.trim().length > 0);
  };

  const handleFinishExam = async () => {
    if (!activeExam || !user || submittedAttempt || savingAttempt) return;
    setSavingAttempt(true);
    setConfirmSubmitBanner(false);

    try {
      const answers: AnswerRecord[] = [];

      for (const q of examQuestions) {
        const qType = getQuestionType(q);
        const alreadyGraded = !isRealExam ? practiceGradedMap[q.id] : undefined;

        if (alreadyGraded) {
          answers.push(alreadyGraded);
          continue;
        }

        const draft = draftMap[q.id];
        if (qType === 'essay') {
          const essayText = (draft?.text || '').trim();
          const record = await gradeOneEssayWithQuotaCheck(q, essayText);
          answers.push(record);
        } else if (qType === 'multiple_choice') {
          const picked = draft?.optionIdx ?? -1;
          const res = gradeObjectiveQuestion(q, { selectedOptionIndex: picked });
          answers.push({
            questionId: q.id,
            topicId: q.topicId,
            subject: q.subject,
            questionType: 'multiple_choice',
            selectedOptionIndex: picked,
            isCorrect: res.isCorrect,
            earnedScore: res.earnedScore,
            maxScore: res.maxScore,
            gradedBy: 'auto',
          });
        } else {
          const textVal = (draft?.text || '').trim();
          const res = gradeObjectiveQuestion(q, { textAnswer: textVal });
          answers.push({
            questionId: q.id,
            topicId: q.topicId,
            subject: q.subject,
            questionType: qType,
            selectedOptionIndex: -1,
            textAnswer: textVal,
            isCorrect: res.isCorrect,
            earnedScore: res.earnedScore,
            maxScore: res.maxScore,
            gradedBy: 'auto',
          });
        }
      }

      const scaled = computeScaledScore10(answers);
      const durationSeconds = Math.max(5, Math.round((Date.now() - startedAt) / 1000));

      const attempt: Attempt = {
        id: generateId('att'),
        userId: user.uid,
        mode: isRealExam ? 'real_exam' : 'exam',
        examMode: activeExamMode,
        examId: activeExam.id,
        examTitle: activeExam.title,
        subject: activeExam.subject,
        answers,
        score: scaled.score10,
        totalMaxScore: scaled.maxTotal,
        correctCount: scaled.correctCount,
        totalCount: answers.length,
        durationSeconds,
        completedAt: new Date().toISOString(),
      };

      await saveAttempt(attempt);
      setMyAttempts((prev) => [attempt, ...prev]);
      setSubmittedAttempt(attempt);
    } finally {
      setSavingAttempt(false);
    }
  };

  const exitExam = () => {
    setActiveExam(null);
    setExamQuestions([]);
    setSubmittedAttempt(null);
    setConfirmSubmitBanner(false);
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(Math.max(0, secs) / 60);
    const s = Math.max(0, secs) % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#FF6E00] border-t-transparent" />
      </div>
    );
  }

  // ==================== SUMMARY & REVIEW VIEW ====================
  if (activeExam && submittedAttempt) {
    const scaled = computeScaledScore10(submittedAttempt.answers);
    const passedTarget =
      activeExam.passingScore !== undefined
        ? submittedAttempt.score >= activeExam.passingScore
        : submittedAttempt.score >= 5;

    return (
      <div className="space-y-6">
        <div className="rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-xs">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  <FileCheck2 className="h-3.5 w-3.5" />
                  Đã hoàn thành {getExamModeLabel(activeExamMode)}
                </span>
                {activeExam.passingScore !== undefined && (
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold ${
                      passedTarget
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    {passedTarget
                      ? `Đạt ngưỡng (${activeExam.passingScore}đ)`
                      : `Chưa đạt ngưỡng (${activeExam.passingScore}đ)`}
                  </span>
                )}
              </div>
              <h1 className="mt-2 font-display text-xl font-extrabold text-[#0E1E36]">
                {activeExam.title}
              </h1>
              <p className="mt-1 text-xs text-[#526581]">
                Thời gian làm bài: {formatDuration(submittedAttempt.durationSeconds)} • Tổng điểm
                gốc: {scaled.earnedTotal}/{scaled.maxTotal}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-2xl border border-[#FFD6B3] bg-[#FFF6EE] px-5 py-3 text-center">
                <p className="text-[11px] font-bold text-[#D95B00]">Điểm quy đổi (10)</p>
                <p className="font-display text-3xl font-extrabold text-[#FF6E00]">
                  {submittedAttempt.score.toFixed(1)}
                </p>
              </div>
              <div className="rounded-2xl border border-[#DCE5F0] bg-[#F6F9FC] px-5 py-3 text-center">
                <p className="text-[11px] font-bold text-[#526581]">Đạt / Đúng</p>
                <p className="font-display text-3xl font-extrabold text-[#0E1E36]">
                  {submittedAttempt.correctCount}/{submittedAttempt.totalCount}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[#EEF3F8] pt-4">
            <button
              type="button"
              onClick={exitExam}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-white px-4 py-2 text-xs font-bold text-[#0E1E36] hover:border-[#0057B8] hover:text-[#0057B8]"
            >
              <ArrowLeft className="h-4 w-4" />
              Quay lại danh sách
            </button>
            {(!activeExam.maxAttempts ||
              activeExam.maxAttempts === 0 ||
              (attemptCountsByExam.get(activeExam.id) || 0) < activeExam.maxAttempts) && (
              <button
                type="button"
                onClick={() => startExam(activeExam)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-orange-gradient px-4 py-2 text-xs font-bold text-white hover:brightness-105"
              >
                <RotateCcw className="h-4 w-4" />
                Làm lại đề này
              </button>
            )}
          </div>
        </div>

        <section className="space-y-4">
          <h2 className="font-display text-base font-bold text-[#0E1E36]">
            Chi tiết bài làm, chấm điểm &amp; Lời giải
          </h2>
          {examQuestions.map((q, idx) => {
            const ans = submittedAttempt.answers[idx];
            const qType = getQuestionType(q);
            const isCorrect = ans?.isCorrect;
            const topic = topicMap.get(q.topicId);
            return (
              <div
                key={q.id}
                className={`rounded-2xl border bg-white p-5 space-y-3 ${
                  qType === 'essay'
                    ? 'border-purple-200'
                    : isCorrect
                    ? 'border-emerald-200'
                    : 'border-rose-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg border border-[#DCE5F0] bg-[#F6F9FC] px-2.5 py-1 text-xs font-bold text-[#0E1E36]">
                      Câu {idx + 1}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getQuestionTypeBadgeStyle(qType)}`}
                    >
                      {getQuestionTypeLabel(qType)}
                    </span>
                    <span className="text-xs font-semibold text-[#526581]">
                      {topic?.name || getSubjectLabel(q.subject)}
                    </span>
                  </div>
                  {qType === 'essay' ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-extrabold text-purple-800">
                      <Sparkles className="h-3.5 w-3.5" />
                      {ans?.earnedScore ?? 0} / {ans?.maxScore ?? getQuestionMaxScore(q)} điểm
                    </span>
                  ) : isCorrect ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Chính xác
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700">
                      <XCircle className="h-4 w-4" />
                      Chưa đúng
                    </span>
                  )}
                </div>

                <div className="text-sm font-semibold text-[#0E1E36]">
                  <RichContent content={q.content} />
                </div>

                {qType === 'multiple_choice' && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      const picked = ans?.selectedOptionIndex === optIdx;
                      const right = q.correctOptionIndex === optIdx;
                      let cls = 'border-[#DCE5F0] bg-[#F8FAFD] text-[#42546E]';
                      if (right)
                        cls = 'border-emerald-400 bg-emerald-50 text-emerald-900 font-semibold';
                      else if (picked && !right)
                        cls = 'border-rose-400 bg-rose-50 text-rose-900 font-semibold';
                      return (
                        <div key={optIdx} className={`rounded-xl border px-3 py-2 text-xs ${cls}`}>
                          <span className="font-bold mr-1.5">{OPTION_LABELS[optIdx]}.</span>
                          <RichContent content={opt} inline />
                        </div>
                      );
                    })}
                  </div>
                )}

                {(qType === 'fill_blank' || qType === 'short_answer') && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                    <div
                      className={`rounded-xl border p-3 ${
                        isCorrect
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                          : 'border-rose-300 bg-rose-50 text-rose-900'
                      }`}
                    >
                      <strong className="block text-[11px] uppercase tracking-wider">
                        Câu trả lời của em:
                      </strong>
                      <p className="mt-1 font-bold">
                        {ans?.textAnswer?.trim() || '(Chưa trả lời)'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-emerald-950">
                      <strong className="block text-[11px] uppercase tracking-wider">
                        Đáp án chuẩn chấp nhận:
                      </strong>
                      <p className="mt-1 font-bold">{(q.acceptedAnswers || []).join(' | ')}</p>
                    </div>
                  </div>
                )}

                {qType === 'essay' && (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] p-3.5 text-xs">
                      <strong className="block text-[11px] font-bold uppercase tracking-wider text-[#526581]">
                        Bài làm tự luận của em:
                      </strong>
                      <p className="mt-1.5 whitespace-pre-line leading-relaxed text-[#0E1E36]">
                        {ans?.textAnswer?.trim() || '(Không có nội dung bài viết)'}
                      </p>
                    </div>

                    {ans?.aiFeedback && (
                      <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-3.5 text-xs space-y-2.5">
                        <div className="flex items-center justify-between">
                          <strong className="text-purple-900">
                            Đánh giá từ AI theo barem điểm
                          </strong>
                          <span className="text-[11px] font-bold text-purple-700">
                            {ans.gradedBy === 'ai' ? 'AI chấm chi tiết' : 'Ước lượng theo barem'}
                          </span>
                        </div>
                        <p className="leading-relaxed text-[#2B3D5B]">{ans.aiFeedback}</p>

                        {ans.criteriaBreakdown && ans.criteriaBreakdown.length > 0 && (
                          <div className="space-y-1.5 border-t border-purple-200/70 pt-2">
                            {ans.criteriaBreakdown.map((c, cIdx) => (
                              <div
                                key={cIdx}
                                className="flex flex-col gap-0.5 rounded-lg bg-white px-3 py-2 border border-purple-100"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-[#0E1E36]">{c.criterion}</span>
                                  <span className="shrink-0 font-extrabold text-purple-700">
                                    {c.earned}/{c.max}đ
                                  </span>
                                </div>
                                {c.comment && (
                                  <p className="text-[11px] text-[#526581]">{c.comment}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="rounded-xl bg-[#F6F9FC] p-3 text-xs leading-relaxed text-[#2B3D5B]">
                  <strong className="text-[#0E1E36] block mb-1">
                    {qType === 'essay' ? 'Định hướng & Barem chuẩn:' : 'Lời giải chi tiết:'}
                  </strong>
                  <RichContent content={q.explanation} />
                </div>
              </div>
            );
          })}
        </section>
      </div>
    );
  }

  // ==================== ACTIVE EXAM / REAL EXAM TAKING VIEW ====================
  if (activeExam) {
    const q = examQuestions[currentIdx];
    const qType = getQuestionType(q);
    const draft = q ? draftMap[q.id] : undefined;
    const graded = q && !isRealExam ? practiceGradedMap[q.id] : undefined;
    const isPracticeRevealed = Boolean(graded);

    const answeredCount = examQuestions.filter((item) => isQuestionAnsweredInDraft(item)).length;
    const unansweredCount = examQuestions.length - answeredCount;
    const liveCorrectCount = !isRealExam
      ? Object.values(practiceGradedMap).filter((g) => g.isCorrect).length
      : 0;
    const progressPct =
      examQuestions.length > 0 ? Math.round((answeredCount / examQuestions.length) * 100) : 0;
    const currentTopic = q ? topicMap.get(q.topicId) : undefined;

    return (
      <div className="space-y-5">
        {/* Top Progress & Controls Bar */}
        <div className="sticky top-16 lg:top-0 z-20 rounded-2xl border border-[#DCE5F0] bg-white/95 p-3 sm:p-4 shadow-xs backdrop-blur space-y-2.5 sm:space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                    isRealExam
                      ? 'bg-[#FFF4EB] text-[#D95B00] border border-[#FFD6B3]'
                      : 'bg-[#EEF5FC] text-[#0057B8] border border-[#CFE4FA]'
                  }`}
                >
                  {getExamModeLabel(activeExamMode)}
                </span>
                <h1 className="truncate font-display text-base font-extrabold text-[#0E1E36]">
                  {activeExam.title}
                </h1>
              </div>
              <p className="mt-0.5 text-xs text-[#526581]">
                Đã làm {answeredCount}/{examQuestions.length} câu •{' '}
                {isRealExam
                  ? 'Chế độ thi thực: ẩn đáp án đến khi nộp bài'
                  : 'Chế độ luyện thử: kiểm tra kết quả ngay từng câu'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!isRealExam && (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Đạt {liveCorrectCount}/{Object.keys(practiceGradedMap).length}
                </div>
              )}

              <div
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                  secondsLeft < 120
                    ? 'border border-rose-200 bg-rose-50 text-rose-700'
                    : 'border border-[#DCE5F0] bg-[#F6F9FC] text-[#0E1E36]'
                }`}
              >
                <Timer className="h-3.5 w-3.5" />
                {formatTimer(secondsLeft)}
              </div>

              <button
                type="button"
                disabled={savingAttempt}
                onClick={() => {
                  if (unansweredCount > 0 && !confirmSubmitBanner) {
                    setConfirmSubmitBanner(true);
                  } else {
                    handleFinishExam();
                  }
                }}
                className="rounded-xl bg-brand-navy-gradient px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:brightness-110 disabled:opacity-60"
              >
                {savingAttempt
                  ? 'Đang chấm bài & AI chấm tự luận...'
                  : isRealExam
                  ? 'Nộp bài thi'
                  : 'Kết thúc & Lưu bài'}
              </button>
            </div>
          </div>

          {confirmSubmitBanner && !savingAttempt && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-950">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                <span>
                  Em vẫn còn <strong>{unansweredCount} câu chưa làm</strong>. Xác nhận nộp bài ngay?
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmSubmitBanner(false)}
                  className="rounded-lg border border-amber-300 bg-white px-3 py-1 font-bold text-amber-900 hover:bg-amber-100"
                >
                  Làm tiếp
                </button>
                <button
                  type="button"
                  onClick={handleFinishExam}
                  className="rounded-lg bg-[#FF6E00] px-3 py-1 font-bold text-white hover:brightness-105"
                >
                  Xác nhận nộp bài
                </button>
              </div>
            </div>
          )}

          {/* Progress Bar */}
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF3F8]">
            <div
              className="h-full rounded-full bg-brand-orange-gradient transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Mobile Quick Question Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:hidden">
            {examQuestions.map((item, idx) => {
              const answered = isQuestionAnsweredInDraft(item);
              const g = !isRealExam ? practiceGradedMap[item.id] : undefined;
              const active = idx === currentIdx;
              let chipCls = 'bg-[#F1F5FA] text-[#526581]';
              if (isRealExam && answered) {
                chipCls = 'bg-[#EEF5FC] text-[#0057B8] border border-[#0057B8]/40';
              } else if (g) {
                chipCls = g.isCorrect
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                  : 'bg-rose-50 text-rose-700 border border-rose-300';
              }
              if (active) {
                chipCls += ' ring-2 ring-[#FF6E00]';
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-8 min-w-[34px] shrink-0 rounded-lg px-2 text-xs font-bold ${chipCls}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {q && (
            <section className="lg:col-span-8 rounded-3xl border border-[#DCE5F0] bg-white p-4 sm:p-6 shadow-2xs flex flex-col">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF3F8] pb-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg border border-[#FFD6B3] bg-[#FFF4EB] px-2.5 py-1 text-xs font-bold text-[#D95B00]">
                    Câu {currentIdx + 1} / {examQuestions.length}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getQuestionTypeBadgeStyle(qType)}`}
                  >
                    {getQuestionTypeLabel(qType)}
                  </span>
                  <span className="rounded-lg bg-[#F6F9FC] px-2.5 py-1 text-xs font-semibold text-[#42546E]">
                    {currentTopic?.name || getSubjectLabel(q.subject)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {qType === 'essay' && (
                    <span className="rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1 text-xs font-bold text-purple-700">
                      Tối đa {getQuestionMaxScore(q)} điểm
                    </span>
                  )}
                  <span className="rounded-lg bg-[#EEF5FC] px-2.5 py-1 text-xs font-bold text-[#0057B8]">
                    {getDifficultyLabel(q.difficulty)}
                  </span>
                </div>
              </div>

              <div className="text-base font-semibold leading-relaxed text-[#0E1E36]">
                <RichContent content={q.content} />
              </div>

              {q.imageUrl && (
                <div className="my-4 overflow-hidden rounded-2xl border border-[#DCE5F0] bg-[#F6F9FC] p-2">
                  <img
                    src={q.imageUrl}
                    alt="Minh họa"
                    className="mx-auto max-h-60 rounded-xl object-contain"
                  />
                </div>
              )}

              {/* Question Answer Input Area by Format */}
              {qType === 'multiple_choice' && (
                <div className="mt-5 space-y-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = (graded ? graded.selectedOptionIndex : draft?.optionIdx) === optIdx;
                    const isRightOpt = optIdx === q.correctOptionIndex;

                    let btnCls =
                      'border-[#DCE5F0] bg-white text-[#0E1E36] hover:border-[#FF6E00] hover:bg-[#FFF9F4]';
                    let badgeCls = 'bg-[#F1F5FA] text-[#42546E]';

                    if (isPracticeRevealed) {
                      if (isRightOpt) {
                        btnCls =
                          'border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-100';
                        badgeCls = 'bg-emerald-600 text-white';
                      } else if (isPicked && !isRightOpt) {
                        btnCls = 'border-rose-400 bg-rose-50 text-rose-950 ring-2 ring-rose-100';
                        badgeCls = 'bg-rose-600 text-white';
                      } else {
                        btnCls = 'border-[#EEF3F8] bg-[#F8FAFD] text-[#7B8CA5]';
                        badgeCls = 'bg-[#EEF3F8] text-[#7B8CA5]';
                      }
                    } else if (isPicked) {
                      btnCls = 'border-[#0057B8] bg-[#EEF5FC] text-[#0E1E36] ring-2 ring-[#CFE4FA]';
                      badgeCls = 'bg-[#0057B8] text-white';
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={isPracticeRevealed}
                        onClick={() => handleSelectMCOption(q, optIdx)}
                        className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-medium transition ${btnCls}`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${badgeCls}`}
                        >
                          {OPTION_LABELS[optIdx]}
                        </span>
                        <span className="flex-1">
                          <RichContent content={opt} inline />
                        </span>
                        {isPracticeRevealed && isRightOpt && (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                        )}
                        {isPracticeRevealed && isPicked && !isRightOpt && (
                          <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {(qType === 'fill_blank' || qType === 'short_answer') && (
                <div className="mt-5 space-y-3">
                  <label className="block text-xs font-bold text-[#0E1E36]">
                    {qType === 'fill_blank'
                      ? 'Nhập nội dung cần điền vào chỗ trống:'
                      : 'Nhập câu trả lời ngắn của em:'}
                  </label>
                  <input
                    type="text"
                    disabled={isPracticeRevealed}
                    value={draft?.text || ''}
                    onChange={(e) => handleTextChange(q.id, e.target.value)}
                    placeholder="Nhập đáp án chính xác..."
                    className="w-full rounded-2xl border border-[#DCE5F0] bg-[#F8FAFD] px-4 py-3 text-sm font-semibold text-[#0E1E36] outline-none focus:border-[#0057B8] focus:bg-white disabled:opacity-75"
                  />
                  {!isRealExam && !isPracticeRevealed && (
                    <button
                      type="button"
                      disabled={!(draft?.text || '').trim()}
                      onClick={() => handleCheckPracticeQuestion(q)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blue-gradient px-4 py-2 text-xs font-bold text-white shadow-xs hover:brightness-105 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Kiểm tra đáp án
                    </button>
                  )}
                </div>
              )}

              {qType === 'essay' && (
                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E1E36]">
                      <FileText className="h-4 w-4 text-purple-600" />
                      Bài làm tự luận ({(draft?.text || '').trim().split(/\s+/).filter(Boolean).length} từ)
                    </label>
                    <span className="text-[11px] font-semibold text-[#526581]">
                      AI sẽ chấm chi tiết theo barem {getQuestionMaxScore(q)} điểm
                    </span>
                  </div>
                  <textarea
                    rows={8}
                    disabled={isPracticeRevealed || gradingQuestionId === q.id}
                    value={draft?.text || ''}
                    onChange={(e) => handleTextChange(q.id, e.target.value)}
                    placeholder="Viết đoạn văn / bài văn trả lời chi tiết tại đây..."
                    className="w-full rounded-2xl border border-[#DCE5F0] bg-[#F8FAFD] p-4 text-sm leading-relaxed text-[#0E1E36] outline-none focus:border-purple-500 focus:bg-white disabled:opacity-75"
                  />
                  {!isRealExam && !isPracticeRevealed && (
                    <button
                      type="button"
                      disabled={!(draft?.text || '').trim() || gradingQuestionId === q.id}
                      onClick={() => handleCheckPracticeQuestion(q)}
                      className="inline-flex items-center gap-2 rounded-xl bg-brand-blue-gradient px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:brightness-105 disabled:opacity-50"
                    >
                      <Sparkles className="h-4 w-4" />
                      {gradingQuestionId === q.id
                        ? 'AI đang chấm theo barem...'
                        : 'Nộp & AI chấm điểm theo barem'}
                    </button>
                  )}
                </div>
              )}

              {/* Instant Feedback in Practice Exam Mode */}
              {isPracticeRevealed && graded && (
                <div className="mt-5 space-y-3">
                  {qType === 'essay' ? (
                    <div className="rounded-2xl border border-purple-200 bg-purple-50/50 p-4 text-xs space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-purple-900">
                          Kết quả chấm tự luận theo barem
                        </span>
                        <span className="rounded-full bg-purple-700 px-3 py-1 text-xs font-extrabold text-white">
                          {graded.earnedScore}/{graded.maxScore} điểm
                        </span>
                      </div>
                      {graded.aiFeedback && (
                        <p className="leading-relaxed text-[#2B3D5B]">{graded.aiFeedback}</p>
                      )}
                      {graded.criteriaBreakdown && graded.criteriaBreakdown.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          {graded.criteriaBreakdown.map((c, idx) => (
                            <div
                              key={idx}
                              className="rounded-lg border border-purple-100 bg-white px-3 py-2"
                            >
                              <div className="flex items-center justify-between font-bold text-[#0E1E36]">
                                <span>{c.criterion}</span>
                                <span className="text-purple-700">
                                  {c.earned}/{c.max}đ
                                </span>
                              </div>
                              {c.comment && (
                                <p className="mt-0.5 text-[11px] text-[#526581]">{c.comment}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-xs font-bold ${
                        graded.isCorrect
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-rose-200 bg-rose-50 text-rose-800'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {graded.isCorrect ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-600" />
                        )}
                        <span>
                          {graded.isCorrect
                            ? 'Chính xác! Em đã làm đúng câu này.'
                            : `Chưa chính xác — Đáp án chuẩn: ${formatCorrectAnswerDisplay(q)}`}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="rounded-2xl border border-[#DCE5F0] bg-[#F6F9FC] p-4 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#0E1E36]">
                      <Lightbulb className="h-4 w-4 text-[#FF6E00]" />
                      {qType === 'essay' ? 'Định hướng & Barem' : 'Lời giải chi tiết'}
                    </div>
                    <div className="text-xs leading-relaxed text-[#2B3D5B]">
                      <RichContent content={q.explanation} />
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation Footer */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF3F8] pt-4">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#DCE5F0] px-3.5 py-2 text-xs font-bold text-[#42546E] hover:bg-[#F6F9FC] disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Câu trước
                </button>

                {currentIdx < examQuestions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => i + 1)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-orange-gradient px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
                  >
                    Câu tiếp theo
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={savingAttempt}
                    onClick={() => {
                      if (unansweredCount > 0 && !confirmSubmitBanner) {
                        setConfirmSubmitBanner(true);
                      } else {
                        handleFinishExam();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-navy-gradient px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:brightness-110 disabled:opacity-60"
                  >
                    {savingAttempt
                      ? 'Đang chấm...'
                      : isRealExam
                      ? 'Nộp bài thi'
                      : 'Xem tổng kết bài làm'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Question Navigator */}
          <aside className="lg:col-span-4 rounded-3xl border border-[#DCE5F0] bg-white p-5 shadow-2xs h-fit space-y-4">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0E1E36]">Danh sách câu hỏi</h2>
              <p className="mt-0.5 text-[11px] text-[#526581]">
                Nhấn số câu để di chuyển nhanh giữa các phần.
              </p>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {examQuestions.map((item, idx) => {
                const answered = isQuestionAnsweredInDraft(item);
                const g = !isRealExam ? practiceGradedMap[item.id] : undefined;
                const active = idx === currentIdx;

                let cellCls = 'bg-[#F1F5FA] text-[#526581] hover:bg-[#E2E8F0]';
                if (isRealExam) {
                  if (answered) {
                    cellCls = 'bg-[#EEF5FC] text-[#0057B8] border border-[#0057B8]/40';
                  }
                } else if (g) {
                  cellCls = g.isCorrect
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                    : 'bg-rose-50 text-rose-700 border border-rose-300';
                }

                if (active) {
                  cellCls += ' ring-2 ring-[#FF6E00] ring-offset-1';
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-xl text-xs font-bold transition ${cellCls}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-3 border-t border-[#EEF3F8] pt-3 text-[11px] font-medium text-[#526581]">
              {isRealExam ? (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#0057B8]" />
                    Đã trả lời
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    Chưa làm
                  </span>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    Đạt
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                    Chưa đạt
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    Chưa làm
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={exitExam}
              className="w-full rounded-xl border border-[#DCE5F0] py-2 text-xs font-semibold text-[#526581] hover:bg-rose-50 hover:text-rose-600"
            >
              Thoát phiên làm bài
            </button>
          </aside>
        </div>
      </div>
    );
  }

  // ==================== EXAM & REAL EXAM CATALOG VIEW ====================
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0E1E36]">
            <span className="italic text-[#FF6E00]">Kì thi thực</span> &amp; Thư viện Luyện đề
          </h1>
          <p className="mt-1 text-sm text-[#526581]">
            Tham gia Kì thi thực theo môn hoặc tổng hợp cả 2 môn (tự luận Ngữ Văn có AI chấm theo
            barem), hoặc luyện đề xem đáp án tức thì.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1 rounded-xl border border-[#DCE5F0] bg-white p-1">
            {(['all', 'real_exam', 'practice_exam'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(m)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  modeFilter === m
                    ? 'bg-[#0E1E36] text-white'
                    : 'text-[#526581] hover:text-[#0E1E36]'
                }`}
              >
                {m === 'all' ? 'Tất cả hình thức' : getExamModeLabel(m)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl border border-[#DCE5F0] bg-white p-1">
            {(['all', 'mixed', 'math', 'literature'] as const).map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSubjectFilter(subj)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  subjectFilter === subj
                    ? 'bg-[#FF6E00] text-white'
                    : 'text-[#526581] hover:text-[#0E1E36]'
                }`}
              >
                {subj === 'all' ? 'Tất cả môn' : subj === 'mixed' ? 'Cả 2 môn' : getSubjectLabel(subj)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredExams.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-10 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-bold text-[#0E1E36]">
            Hiện chưa có kì thi hay đề ôn tập nào phù hợp bộ lọc
          </p>
          <p className="mt-1 text-xs text-[#526581]">
            Thử đổi bộ lọc hình thức/môn thi hoặc luyện tập theo chủ đề trong lúc chờ cập nhật đề mới.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredExams.map((exam) => {
            const eMode = getExamMode(exam);
            const isReal = eMode === 'real_exam';
            const usedAttempts = attemptCountsByExam.get(exam.id) || 0;
            const maxAtt = exam.maxAttempts || 0;
            const limitReached = maxAtt > 0 && usedAttempts >= maxAtt;
            const qCount =
              exam.embeddedQuestions && exam.embeddedQuestions.length > 0
                ? exam.embeddedQuestions.length
                : exam.questionIds.length;

            return (
              <div
                key={exam.id}
                className="flex flex-col rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs transition hover:border-[#FF6E00]/60 hover:shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                      isReal
                        ? 'border-[#FFD6B3] bg-[#FFF4EB] text-[#D95B00]'
                        : 'border-[#CFE4FA] bg-[#EEF5FC] text-[#0057B8]'
                    }`}
                  >
                    {isReal ? (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {getExamModeLabel(eMode)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#526581]">
                    <Award className="h-3.5 w-3.5 text-[#FF6E00]" />
                    {getSubjectLabel(exam.subject)}
                  </span>
                </div>

                <h2 className="mt-3 font-display text-base font-bold text-[#0E1E36] leading-snug">
                  {exam.title}
                </h2>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-[#526581]">
                  {exam.description}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#EEF3F8] pt-3 text-xs font-semibold text-[#42546E]">
                  <span className="inline-flex items-center gap-1">
                    <ClipboardList className="h-3.5 w-3.5 text-[#7B8CA5]" />
                    {qCount} câu
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#7B8CA5]" />
                    {exam.durationMinutes} phút
                  </span>
                  <span className="text-[11px] text-[#7B8CA5]">
                    • {getExamTypeLabel(exam.examType)}
                  </span>
                  {maxAtt > 0 && (
                    <span className="text-[11px] font-bold text-[#D95B00]">
                      Lượt thi: {usedAttempts}/{maxAtt}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => startExam(exam)}
                  disabled={qCount === 0 || limitReached}
                  className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white transition disabled:opacity-50 ${
                    isReal
                      ? 'bg-brand-navy-gradient hover:brightness-110'
                      : 'bg-brand-orange-gradient hover:brightness-105'
                  }`}
                >
                  <Play className="h-3.5 w-3.5" />
                  {limitReached
                    ? `Đã hết lượt thi (${usedAttempts}/${maxAtt})`
                    : isReal
                    ? 'Vào phòng thi thực'
                    : 'Bắt đầu làm đề'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
