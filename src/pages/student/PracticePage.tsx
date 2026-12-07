import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Lightbulb,
  Play,
  RotateCcw,
  Send,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { RichContent } from '../../components/common/RichContent';
import { useAuth } from '../../context/AuthContext';
import {
  askAITutor,
  DEFAULT_AI_SETTINGS,
  getVietnamDateKey,
  gradeEssayWithAI,
} from '../../lib/aiTutor';
import {
  computeScaledScore10,
  formatCorrectAnswerDisplay,
  getQuestionMaxScore,
  getQuestionType,
  getQuestionTypeBadgeStyle,
  getQuestionTypeLabel,
  gradeObjectiveQuestion,
  OPTION_LABELS,
} from '../../utils/questionGrading';
import {
  generateId,
  getAISettings,
  getAIUserQuota,
  listAttempts,
  listQuestions,
  listTopics,
  recordAIUsageEvent,
  saveAttempt,
} from '../../services/dataService';
import type {
  AISettings,
  AIUsageLog,
  AIUserQuota,
  AnswerRecord,
  DifficultyLevel,
  Question,
  SubjectId,
  Topic,
  TutorMessage,
} from '../../types';
import { getDifficultyLabel, getSubjectLabel } from '../../utils/analytics';

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const PracticePage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attemptedIds, setAttemptedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  // Configuration state
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>(
    (searchParams.get('subject') as SubjectId) || 'all'
  );
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([]);
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | DifficultyLevel>('all');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [avoidSeen, setAvoidSeen] = useState(true);
  const [questionCount, setQuestionCount] = useState<number>(10);

  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('fscholarship_bookmarks_v1');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Session state ('setup' | 'active' | 'summary')
  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');
  const [sessionQuestions, setSessionQuestions] = useState<Question[]>([]);
  const [sessionUnseenCount, setSessionUnseenCount] = useState(0);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [textAnswer, setTextAnswer] = useState('');
  const [gradingEssay, setGradingEssay] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [sessionResults, setSessionResults] = useState<Record<string, AnswerRecord>>({});
  const [questionStartTime, setQuestionStartTime] = useState<number>(() => Date.now());
  const [savedNotice, setSavedNotice] = useState(false);

  // Optional AI helper & status state
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorInput, setTutorInput] = useState('');
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorMessages, setTutorMessages] = useState<TutorMessage[]>([]);
  const [aiSettings, setAiSettings] = useState<AISettings>(DEFAULT_AI_SETTINGS);
  const [userQuota, setUserQuota] = useState<AIUserQuota | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const buildSession = (
    poolTopics: string[],
    allQuestions: Question[],
    seenSet: Set<string>,
    subj: 'all' | SubjectId,
    diff: 'all' | DifficultyLevel,
    bookmarkedOnly: boolean,
    preferUnseen: boolean,
    desiredCount: number
  ) => {
    const candidates = allQuestions.filter((q) => {
      if (subj !== 'all' && q.subject !== subj) return false;
      if (poolTopics.length > 0 && !poolTopics.includes(q.topicId)) return false;
      if (diff !== 'all' && q.difficulty !== diff) return false;
      if (bookmarkedOnly && !bookmarks.includes(q.id)) return false;
      return true;
    });

    const limit = Math.max(1, Math.min(desiredCount, candidates.length));
    let picked: Question[] = [];
    let unseenUsed = 0;

    if (preferUnseen) {
      const unseen = shuffleArray(candidates.filter((q) => !seenSet.has(q.id)));
      const seen = shuffleArray(candidates.filter((q) => seenSet.has(q.id)));
      const fromUnseen = unseen.slice(0, limit);
      const remaining = limit - fromUnseen.length;
      const fromSeen = remaining > 0 ? seen.slice(0, remaining) : [];
      // Shuffle combined or keep unseen first; keeping unseen first ensures immediate fresh questions
      picked = shuffleArray([...fromUnseen, ...fromSeen]);
      unseenUsed = fromUnseen.length;
    } else {
      picked = shuffleArray(candidates).slice(0, limit);
      unseenUsed = picked.filter((q) => !seenSet.has(q.id)).length;
    }

    setSessionQuestions(picked);
    setSessionUnseenCount(unseenUsed);
    setCurrentIdx(0);
    setSelectedOption(null);
    setTextAnswer('');
    setHasSubmitted(false);
    setSessionResults({});
    setQuestionStartTime(Date.now());
    setPhase(picked.length > 0 ? 'active' : 'setup');
  };

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const [t, q, att, settings, quota] = await Promise.all([
          listTopics(),
          listQuestions(),
          listAttempts(user.uid),
          getAISettings().catch(() => DEFAULT_AI_SETTINGS),
          getAIUserQuota(user.uid).catch(() => null),
        ]);
        setTopics(t);
        setQuestions(q);
        setAiSettings(settings);
        setUserQuota(quota);

        const seen = new Set<string>();
        for (const a of att) {
          for (const ans of a.answers) {
            seen.add(ans.questionId);
          }
        }
        setAttemptedIds(seen);

        const paramTopic = searchParams.get('topic');
        const paramSubject = searchParams.get('subject') as SubjectId | null;

        if (paramTopic) {
          const found = t.find((item) => item.id === paramTopic);
          if (found) {
            setSubjectFilter(found.subject);
            setSelectedTopicIds([found.id]);
            buildSession([found.id], q, seen, found.subject, 'all', false, true, 10);
            return;
          }
        }

        if (paramSubject && (paramSubject === 'math' || paramSubject === 'literature')) {
          setSubjectFilter(paramSubject);
          const subjTopicIds = t.filter((x) => x.subject === paramSubject).map((x) => x.id);
          setSelectedTopicIds(subjTopicIds);
        } else {
          setSelectedTopicIds(t.map((x) => x.id));
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  const visibleTopics = useMemo(
    () => (subjectFilter === 'all' ? topics : topics.filter((t) => t.subject === subjectFilter)),
    [topics, subjectFilter]
  );

  // Matching pool count for live preview in Setup phase
  const matchingPool = useMemo(() => {
    return questions.filter((q) => {
      if (subjectFilter !== 'all' && q.subject !== subjectFilter) return false;
      if (selectedTopicIds.length > 0 && !selectedTopicIds.includes(q.topicId)) return false;
      if (selectedTopicIds.length === 0) return false;
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
      if (onlyBookmarked && !bookmarks.includes(q.id)) return false;
      return true;
    });
  }, [questions, subjectFilter, selectedTopicIds, difficultyFilter, onlyBookmarked, bookmarks]);

  const unseenInPoolCount = useMemo(
    () => matchingPool.filter((q) => !attemptedIds.has(q.id)).length,
    [matchingPool, attemptedIds]
  );

  const currentQuestion = sessionQuestions[currentIdx] || null;
  const currentTopic = useMemo(
    () => topics.find((t) => t.id === currentQuestion?.topicId),
    [topics, currentQuestion]
  );

  // Restore/reset per-question state when switching index
  useEffect(() => {
    if (!currentQuestion) return;
    const prevRecord = sessionResults[currentQuestion.id];
    if (prevRecord) {
      setSelectedOption(prevRecord.selectedOptionIndex >= 0 ? prevRecord.selectedOptionIndex : null);
      setTextAnswer(prevRecord.textAnswer || '');
      setHasSubmitted(true);
    } else {
      setSelectedOption(null);
      setTextAnswer('');
      setHasSubmitted(false);
      setQuestionStartTime(Date.now());
    }
    setTutorMessages([
      {
        id: `welcome-${currentQuestion.id}`,
        role: 'assistant',
        content: `Xin chào! Em có thể nhấn các nút gợi ý nhanh bên dưới hoặc đặt câu hỏi về bài tập này bất cứ lúc nào.`,
        timestamp: new Date().toISOString(),
      },
    ]);
  }, [currentQuestion?.id]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [phase]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [tutorMessages, tutorLoading]);

  const handleSubjectTab = (next: 'all' | SubjectId) => {
    setSubjectFilter(next);
    const nextTopics = (next === 'all' ? topics : topics.filter((t) => t.subject === next)).map(
      (t) => t.id
    );
    setSelectedTopicIds(nextTopics);
    setSearchParams(next === 'all' ? {} : { subject: next });
  };

  const toggleTopicSelection = (tId: string) => {
    setSelectedTopicIds((prev) =>
      prev.includes(tId) ? prev.filter((id) => id !== tId) : [...prev, tId]
    );
  };

  const toggleBookmark = (qId: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId];
      localStorage.setItem('fscholarship_bookmarks_v1', JSON.stringify(next));
      return next;
    });
  };

  const handleStartSession = () => {
    if (matchingPool.length === 0) return;
    buildSession(
      selectedTopicIds,
      questions,
      attemptedIds,
      subjectFilter,
      difficultyFilter,
      onlyBookmarked,
      avoidSeen,
      questionCount
    );
  };

  const currentQuestionType = getQuestionType(currentQuestion);

  const canSubmitCurrentAnswer =
    currentQuestionType === 'multiple_choice'
      ? selectedOption !== null
      : textAnswer.trim().length > 0;

  const handleCheckAnswer = async () => {
    if (!currentQuestion || !canSubmitCurrentAnswer || hasSubmitted || gradingEssay || !user) {
      return;
    }

    const qType = getQuestionType(currentQuestion);
    let record: AnswerRecord;

    if (qType === 'essay') {
      setGradingEssay(true);
      try {
        const todayKey = getVietnamDateKey();
        const [latestSettings, latestQuota] = await Promise.all([
          getAISettings().catch(() => aiSettings),
          getAIUserQuota(user.uid).catch(() => userQuota),
        ]);
        const blockedByAdmin = !latestSettings.enabled || Boolean(latestQuota?.isBlocked);

        const aiResult = await gradeEssayWithAI({
          question: currentQuestion,
          studentAnswer: textAnswer.trim(),
        });

        const usageLog: AIUsageLog = {
          id: generateId('ailog'),
          userId: user.uid,
          userName: user.fullName || user.email,
          userEmail: user.email,
          dateKey: todayKey,
          provider: blockedByAdmin ? 'fallback' : aiResult.provider,
          model: aiResult.model,
          questionId: currentQuestion.id,
          topicId: currentQuestion.topicId,
          subject: currentQuestion.subject,
          promptTokens: blockedByAdmin ? 0 : aiResult.promptTokens,
          completionTokens: blockedByAdmin ? 0 : aiResult.completionTokens,
          totalTokens: blockedByAdmin ? 0 : aiResult.totalTokens,
          latencyMs: aiResult.latencyMs,
          status: blockedByAdmin ? 'blocked_limit' : aiResult.status,
          errorMessage: blockedByAdmin
            ? 'AI đang tạm khóa bởi quản trị viên — dùng điểm tham khảo'
            : aiResult.errorMessage,
          createdAt: new Date().toISOString(),
        };
        recordAIUsageEvent(usageLog).catch(() => {});

        record = {
          questionId: currentQuestion.id,
          topicId: currentQuestion.topicId,
          subject: currentQuestion.subject,
          questionType: 'essay',
          selectedOptionIndex: -1,
          textAnswer: textAnswer.trim(),
          isCorrect: aiResult.isPassing,
          earnedScore: aiResult.score,
          maxScore: aiResult.maxScore,
          aiFeedback: aiResult.overallFeedback,
          criteriaBreakdown: aiResult.criteriaBreakdown,
          gradedBy: aiResult.gradedBy,
        };
      } finally {
        setGradingEssay(false);
      }
    } else if (qType === 'multiple_choice') {
      const picked = selectedOption ?? -1;
      const res = gradeObjectiveQuestion(currentQuestion, { selectedOptionIndex: picked });
      record = {
        questionId: currentQuestion.id,
        topicId: currentQuestion.topicId,
        subject: currentQuestion.subject,
        questionType: 'multiple_choice',
        selectedOptionIndex: picked,
        isCorrect: res.isCorrect,
        earnedScore: res.earnedScore,
        maxScore: res.maxScore,
        gradedBy: 'auto',
      };
    } else {
      const cleanText = textAnswer.trim();
      const res = gradeObjectiveQuestion(currentQuestion, { textAnswer: cleanText });
      record = {
        questionId: currentQuestion.id,
        topicId: currentQuestion.topicId,
        subject: currentQuestion.subject,
        questionType: qType,
        selectedOptionIndex: -1,
        textAnswer: cleanText,
        isCorrect: res.isCorrect,
        earnedScore: res.earnedScore,
        maxScore: res.maxScore,
        gradedBy: 'auto',
      };
    }

    setHasSubmitted(true);
    setSessionResults((prev) => ({ ...prev, [currentQuestion.id]: record }));
    setAttemptedIds((prev) => {
      const next = new Set(prev);
      next.add(currentQuestion.id);
      return next;
    });

    const scaled = computeScaledScore10([record]);
    const durationSeconds = Math.max(5, Math.round((Date.now() - questionStartTime) / 1000));
    await saveAttempt({
      id: generateId('att'),
      userId: user.uid,
      mode: 'practice',
      subject: currentQuestion.subject,
      answers: [record],
      score: scaled.score10,
      totalMaxScore: scaled.maxTotal,
      correctCount: record.isCorrect ? 1 : 0,
      totalCount: 1,
      durationSeconds,
      completedAt: new Date().toISOString(),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleSendTutor = async (promptText: string) => {
    if (!currentQuestion || !user || !promptText.trim() || tutorLoading) return;
    const cleanPrompt = promptText.trim();
    const nowIso = new Date().toISOString();
    const todayKey = getVietnamDateKey();

    const userMsg: TutorMessage = {
      id: generateId('msg'),
      role: 'user',
      content: cleanPrompt,
      timestamp: nowIso,
    };

    const appendAssistantNotice = (message: string) => {
      setTutorMessages((prev) => [
        ...prev,
        userMsg,
        {
          id: generateId('msg'),
          role: 'assistant',
          content: message,
          timestamp: new Date().toISOString(),
        },
      ]);
      setTutorInput('');
    };

    // Check only global toggle or per-user block (unlimited traffic enabled)
    const [latestSettings, latestQuota] = await Promise.all([
      getAISettings().catch(() => aiSettings),
      getAIUserQuota(user.uid).catch(() => userQuota),
    ]);
    setAiSettings(latestSettings);
    setUserQuota(latestQuota);

    let blockReason = '';
    if (!latestSettings.enabled) {
      blockReason = 'Trợ lý AI hiện đang tạm dừng để bảo trì hệ thống.';
    } else if (latestQuota?.isBlocked) {
      blockReason = 'Tài khoản của em hiện đang tạm giới hạn quyền sử dụng trợ lý AI.';
    }

    if (blockReason) {
      const blockedLog: AIUsageLog = {
        id: generateId('ailog'),
        userId: user.uid,
        userName: user.fullName || user.email,
        userEmail: user.email,
        dateKey: todayKey,
        provider: 'fallback',
        model: latestSettings.model,
        questionId: currentQuestion.id,
        topicId: currentQuestion.topicId,
        subject: currentQuestion.subject,
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs: 0,
        status: 'blocked_limit',
        errorMessage: blockReason.slice(0, 200),
        createdAt: new Date().toISOString(),
      };
      recordAIUsageEvent(blockedLog).catch(() => {});
      appendAssistantNotice(blockReason);
      return;
    }

    setTutorMessages((prev) => [...prev, userMsg]);
    setTutorInput('');
    setTutorLoading(true);

    try {
      const result = await askAITutor({
        question: currentQuestion,
        topic: currentTopic,
        studentPrompt: cleanPrompt,
        selectedOptionIndex: selectedOption,
        studentTextAnswer: textAnswer,
        hasSubmitted,
        history: [...tutorMessages, userMsg],
      });

      const usageLog: AIUsageLog = {
        id: generateId('ailog'),
        userId: user.uid,
        userName: user.fullName || user.email,
        userEmail: user.email,
        dateKey: todayKey,
        provider: result.provider,
        model: result.model,
        questionId: currentQuestion.id,
        topicId: currentQuestion.topicId,
        subject: currentQuestion.subject,
        promptTokens: result.promptTokens,
        completionTokens: result.completionTokens,
        totalTokens: result.totalTokens,
        latencyMs: result.latencyMs,
        status: result.status,
        errorMessage: result.errorMessage,
        createdAt: new Date().toISOString(),
      };

      recordAIUsageEvent(usageLog).catch(() => {});

      setTutorMessages((prev) => [
        ...prev,
        {
          id: generateId('msg'),
          role: 'assistant',
          content: result.text,
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setTutorLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#FF6E00] border-t-transparent" />
      </div>
    );
  }

  // ==================== SETUP PHASE ====================
  if (phase === 'setup') {
    const effectiveCount = Math.min(questionCount, matchingPool.length);

    return (
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#FF6E00]" />
              <h1 className="font-display text-2xl font-extrabold text-[#0E1E36]">
                Luyện tập theo <span className="italic text-[#FF6E00]">Chủ đề tùy chọn</span>
              </h1>
            </div>
            <p className="mt-1 text-sm text-[#526581]">
              Chọn một hoặc nhiều chủ đề cùng số lượng câu mong muốn — hệ thống tự động phối trộn và
              ưu tiên tránh các câu bạn đã làm.
            </p>
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl border border-[#DCE5F0] bg-white p-1">
            {(['all', 'math', 'literature'] as const).map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => handleSubjectTab(subj)}
                className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  subjectFilter === subj
                    ? 'bg-[#FF6E00] text-white'
                    : 'text-[#526581] hover:text-[#0E1E36]'
                }`}
              >
                {subj === 'all' ? 'Tất cả môn' : getSubjectLabel(subj)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Topic Multi-Select */}
          <section className="lg:col-span-7 rounded-3xl border border-[#DCE5F0] bg-white p-4 sm:p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#0E1E36]">
                1. Chọn các dạng / chủ đề muốn phối ({selectedTopicIds.length}/{visibleTopics.length})
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTopicIds(visibleTopics.map((t) => t.id))}
                  className="text-xs font-bold text-[#0057B8] hover:underline"
                >
                  Chọn tất cả
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => setSelectedTopicIds([])}
                  className="text-xs font-semibold text-[#526581] hover:text-rose-600"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>

            {visibleTopics.length === 0 ? (
              <p className="rounded-2xl bg-[#F6F9FC] p-6 text-center text-xs text-[#526581]">
                Chưa có chủ đề nào trong ngân hàng câu hỏi.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {visibleTopics.map((t) => {
                  const selected = selectedTopicIds.includes(t.id);
                  const topicQs = questions.filter((q) => q.topicId === t.id);
                  const unseenCnt = topicQs.filter((q) => !attemptedIds.has(q.id)).length;

                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTopicSelection(t.id)}
                      className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                        selected
                          ? 'border-[#FF6E00] bg-[#FFF8F2] ring-1 ring-[#FF6E00]/20'
                          : 'border-[#DCE5F0] bg-white hover:border-[#0057B8]/50'
                      }`}
                    >
                      <CheckCircle2
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          selected ? 'text-[#FF6E00]' : 'text-slate-300'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-extrabold text-[#D95B00]">
                            {t.code}
                          </span>
                          <span className="text-[10px] font-semibold text-[#526581]">
                            • {getSubjectLabel(t.subject)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs font-bold text-[#0E1E36] leading-snug">
                          {t.name}
                        </p>
                        <p className="mt-1 text-[11px] text-[#526581]">
                          {topicQs.length} câu ({unseenCnt} câu mới chưa làm)
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Count & Mixing Controls */}
          <section className="lg:col-span-5 rounded-3xl border border-[#DCE5F0] bg-white p-4 sm:p-6 shadow-2xs space-y-5 h-fit">
            <h2 className="font-display text-base font-bold text-[#0E1E36]">
              2. Số lượng câu &amp; Tùy chọn phối đề
            </h2>

            <div>
              <label className="mb-2 block text-xs font-bold text-[#0E1E36]">
                Số lượng câu muốn luyện
              </label>
              <div className="flex flex-wrap gap-2 mb-2.5">
                {[5, 10, 15, 20].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setQuestionCount(num)}
                    className={`rounded-xl border px-3.5 py-1.5 text-xs font-bold transition ${
                      questionCount === num
                        ? 'border-[#FF6E00] bg-[#FFF4EB] text-[#D95B00]'
                        : 'border-[#DCE5F0] bg-[#F8FAFD] text-[#42546E] hover:border-[#FF6E00]'
                    }`}
                  >
                    {num} câu
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setQuestionCount(Math.max(1, matchingPool.length))}
                  className={`rounded-xl border px-3.5 py-1.5 text-xs font-bold transition ${
                    matchingPool.length > 0 && questionCount >= matchingPool.length
                      ? 'border-[#0057B8] bg-[#EEF5FC] text-[#0057B8]'
                      : 'border-[#DCE5F0] bg-[#F8FAFD] text-[#42546E] hover:border-[#0057B8]'
                  }`}
                >
                  Tất cả ({matchingPool.length})
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-[#526581]">Hoặc nhập số câu:</span>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, matchingPool.length)}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-24 rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-1.5 text-xs font-bold text-[#0E1E36] outline-none focus:border-[#FF6E00]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">Mức độ</label>
                <select
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value as 'all' | DifficultyLevel)}
                  className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-2 text-xs font-semibold text-[#0E1E36] outline-none focus:border-[#FF6E00]"
                >
                  <option value="all">Mọi mức độ</option>
                  <option value="easy">Nhận biết</option>
                  <option value="medium">Thông hiểu</option>
                  <option value="hard">Vận dụng cao</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => setOnlyBookmarked((v) => !v)}
                  className={`flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    onlyBookmarked
                      ? 'border-[#FFD6B3] bg-[#FFF4EB] text-[#D95B00]'
                      : 'border-[#DCE5F0] bg-[#F8FAFD] text-[#42546E] hover:border-[#FF6E00]'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  Chỉ câu đã lưu ({bookmarks.length})
                </button>
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-2xl border border-[#CFE4FA] bg-[#F3F8FE] p-3.5 text-xs text-[#0E1E36] cursor-pointer">
              <input
                type="checkbox"
                checked={avoidSeen}
                onChange={(e) => setAvoidSeen(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#C5D1E0] text-[#0057B8]"
              />
              <div>
                <p className="font-bold">Phối đề &amp; ưu tiên tránh câu đã làm</p>
                <p className="mt-0.5 text-[11px] text-[#42546E]">
                  Ưu tiên lấy các câu bạn chưa từng làm trước; chỉ lấy thêm câu cũ nếu nguồn câu mới
                  ít hơn số lượng yêu cầu.
                </p>
              </div>
            </label>

            <div className="rounded-2xl border border-[#DCE5F0] bg-[#F6F9FC] p-4 text-xs space-y-1">
              <p className="font-bold text-[#0E1E36]">
                Sẵn sàng phối: {effectiveCount} câu hỏi
              </p>
              <p className="text-[#526581]">
                Kho phù hợp: {matchingPool.length} câu • Trong đó có{' '}
                <strong className="text-[#0057B8]">{unseenInPoolCount} câu mới chưa làm</strong>.
              </p>
            </div>

            <button
              type="button"
              disabled={matchingPool.length === 0}
              onClick={handleStartSession}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-orange-gradient px-5 py-3 text-sm font-bold text-white shadow-sm shadow-orange-200 transition hover:brightness-105 disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              Bắt đầu làm {effectiveCount > 0 ? `${effectiveCount} câu` : 'bài'}
            </button>
          </section>
        </div>
      </div>
    );
  }

  // ==================== SUMMARY PHASE ====================
  if (phase === 'summary') {
    const answeredList = Object.values(sessionResults);
    const correctCnt = answeredList.filter((r) => r.isCorrect).length;
    const accuracy =
      answeredList.length > 0 ? Math.round((correctCnt / answeredList.length) * 100) : 0;

    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-3xl border border-[#DCE5F0] bg-white p-8 shadow-sm text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF4EB] text-[#FF6E00]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#0E1E36]">
              Hoàn thành phiên luyện tập
            </h1>
            <p className="mt-1 text-sm text-[#526581]">
              Đã trả lời {answeredList.length}/{sessionQuestions.length} câu hỏi đã phối.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[#FFD6B3] bg-[#FFF8F2] p-4">
              <p className="text-xs font-bold text-[#D95B00]">Số câu đúng</p>
              <p className="mt-1 font-display text-3xl font-extrabold text-[#FF6E00]">
                {correctCnt}/{answeredList.length}
              </p>
            </div>
            <div className="rounded-2xl border border-[#CFE4FA] bg-[#F3F8FE] p-4">
              <p className="text-xs font-bold text-[#0057B8]">Độ chính xác</p>
              <p className="mt-1 font-display text-3xl font-extrabold text-[#0057B8]">
                {accuracy}%
              </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-white px-4 py-2.5 text-xs font-bold text-[#0E1E36] hover:border-[#0057B8] hover:text-[#0057B8]"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Chọn chủ đề &amp; số câu khác
            </button>
            <button
              type="button"
              onClick={handleStartSession}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-orange-gradient px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:brightness-105"
            >
              <Shuffle className="h-4 w-4" />
              Phối bộ câu hỏi mới (tránh câu vừa làm)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== ACTIVE PRACTICE PHASE ====================
  const answeredCount = Object.keys(sessionResults).length;

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#DCE5F0] bg-white p-4 shadow-2xs sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#F6F9FC] px-3 py-1.5 text-xs font-bold text-[#0E1E36] hover:border-[#FF6E00] hover:text-[#FF6E00]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Đổi chủ đề / số câu
          </button>
          <div className="text-xs text-[#526581]">
            <strong className="text-[#0E1E36]">
              Bộ {sessionQuestions.length} câu đã phối
            </strong>{' '}
            • {sessionUnseenCount} câu mới chưa làm • Đã kiểm tra {answeredCount}/
            {sessionQuestions.length}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleStartSession}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-white px-3 py-1.5 text-xs font-bold text-[#42546E] hover:border-[#FF6E00] hover:text-[#FF6E00]"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Phối lại đề mới
          </button>

          <button
            type="button"
            onClick={() => setTutorOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              tutorOpen
                ? 'border-[#CFE4FA] bg-[#EEF5FC] text-[#0057B8]'
                : 'border-[#DCE5F0] bg-white text-[#0E1E36] hover:border-[#0057B8] hover:text-[#0057B8]'
            }`}
          >
            <Bot className="h-4 w-4" />
            {tutorOpen ? 'Ẩn trợ lý AI' : 'Trợ lý gợi ý (AI)'}
          </button>

          <button
            type="button"
            onClick={() => setPhase('summary')}
            className="rounded-xl bg-brand-navy-gradient px-3.5 py-1.5 text-xs font-bold text-white"
          >
            Tổng kết phiên
          </button>
        </div>
      </div>

      {!currentQuestion ? (
        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-10 text-center">
          <HelpCircle className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-bold text-[#0E1E36]">
            Không có câu hỏi nào phù hợp với cấu hình vừa chọn
          </p>
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="mt-4 rounded-xl bg-brand-orange-gradient px-4 py-2 text-xs font-bold text-white"
          >
            Quay lại chọn chủ đề
          </button>
        </div>
      ) : (
        <div className={`grid grid-cols-1 gap-5 ${tutorOpen ? 'lg:grid-cols-12' : ''}`}>
          {/* Question Card */}
          <section
            className={`${
              tutorOpen ? 'lg:col-span-7' : 'max-w-3xl mx-auto w-full'
            } rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-2xs flex flex-col`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF3F8] pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-[#FFF4EB] px-2.5 py-1 text-xs font-bold text-[#D95B00] border border-[#FFD6B3]">
                  Câu {currentIdx + 1} / {sessionQuestions.length}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getQuestionTypeBadgeStyle(currentQuestionType)}`}
                >
                  {getQuestionTypeLabel(currentQuestionType)}
                </span>
                <span className="rounded-lg bg-[#F6F9FC] px-2.5 py-1 text-xs font-semibold text-[#42546E]">
                  {currentTopic?.name || getSubjectLabel(currentQuestion.subject)}
                </span>
                <span className="rounded-lg bg-[#EEF5FC] px-2.5 py-1 text-xs font-bold text-[#0057B8]">
                  {getDifficultyLabel(currentQuestion.difficulty)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {savedNotice && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Đã lưu thống kê
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => toggleBookmark(currentQuestion.id)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                    bookmarks.includes(currentQuestion.id)
                      ? 'border-[#FFD6B3] bg-[#FFF4EB] text-[#D95B00]'
                      : 'border-[#DCE5F0] bg-white text-[#526581] hover:border-[#FF6E00]'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {bookmarks.includes(currentQuestion.id) ? 'Đã lưu' : 'Lưu câu'}
                </button>
              </div>
            </div>

            <div className="my-5 space-y-4">
              <div className="text-base font-semibold leading-relaxed text-[#0E1E36]">
                <RichContent content={currentQuestion.content} />
              </div>

              {currentQuestion.imageUrl && (
                <div className="overflow-hidden rounded-xl border border-[#DCE5F0] bg-[#F6F9FC] p-2">
                  <img
                    src={currentQuestion.imageUrl}
                    alt="Hình minh họa câu hỏi"
                    className="mx-auto max-h-64 rounded-lg object-contain"
                  />
                </div>
              )}

              {currentQuestionType === 'multiple_choice' && (
                <div className="space-y-2.5 pt-1">
                  {currentQuestion.options.map((opt, idx) => {
                    const isSelected = selectedOption === idx;
                    const isCorrect = idx === currentQuestion.correctOptionIndex;

                    let style =
                      'border-[#DCE5F0] bg-white hover:border-[#FF6E00] hover:bg-[#FFF9F4] text-[#0E1E36]';
                    if (hasSubmitted) {
                      if (isCorrect) {
                        style = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                      } else if (isSelected && !isCorrect) {
                        style = 'border-rose-400 bg-rose-50 text-rose-950';
                      } else {
                        style = 'border-[#EEF3F8] bg-[#F8FAFD] text-[#7B8CA5]';
                      }
                    } else if (isSelected) {
                      style = 'border-[#FF6E00] bg-[#FFF4EB] text-[#0E1E36] ring-2 ring-[#FF6E00]/15';
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={hasSubmitted}
                        onClick={() => setSelectedOption(idx)}
                        className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition ${style}`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                            hasSubmitted && isCorrect
                              ? 'bg-emerald-600 text-white'
                              : hasSubmitted && isSelected && !isCorrect
                              ? 'bg-rose-600 text-white'
                              : isSelected
                              ? 'bg-[#FF6E00] text-white'
                              : 'bg-[#F1F5FA] text-[#42546E]'
                          }`}
                        >
                          {OPTION_LABELS[idx]}
                        </span>
                        <span className="flex-1">
                          <RichContent content={opt} inline />
                        </span>
                        {hasSubmitted && isCorrect && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        )}
                        {hasSubmitted && isSelected && !isCorrect && (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {(currentQuestionType === 'fill_blank' || currentQuestionType === 'short_answer') && (
                <div className="space-y-2 pt-1">
                  <label className="block text-xs font-bold text-[#0E1E36]">
                    {currentQuestionType === 'fill_blank'
                      ? 'Điền từ / số còn thiếu vào chỗ trống:'
                      : 'Nhập câu trả lời ngắn của em:'}
                  </label>
                  <input
                    type="text"
                    disabled={hasSubmitted}
                    value={textAnswer}
                    onChange={(e) => setTextAnswer(e.target.value)}
                    placeholder="Nhập đáp án chính xác..."
                    className="w-full rounded-2xl border border-[#DCE5F0] bg-[#F8FAFD] px-4 py-3 text-sm font-semibold text-[#0E1E36] outline-none focus:border-[#FF6E00] focus:bg-white disabled:opacity-75"
                  />
                </div>
              )}

              {currentQuestionType === 'essay' && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#0E1E36]">
                      Bài làm tự luận ({textAnswer.trim().split(/\s+/).filter(Boolean).length} từ)
                    </span>
                    <span className="font-semibold text-purple-700">
                      Thang điểm: {getQuestionMaxScore(currentQuestion)} điểm (AI chấm theo barem)
                    </span>
                  </div>
                  <textarea
                    rows={7}
                    disabled={hasSubmitted || gradingEssay}
                    value={textAnswer}
                    onChange={(e) => setTextAnswer(e.target.value)}
                    placeholder="Viết đoạn văn / bài văn tự luận tại đây..."
                    className="w-full rounded-2xl border border-[#DCE5F0] bg-[#F8FAFD] p-4 text-sm leading-relaxed text-[#0E1E36] outline-none focus:border-purple-500 focus:bg-white disabled:opacity-75"
                  />
                </div>
              )}
            </div>

            {hasSubmitted && sessionResults[currentQuestion.id] && (
              <div className="mb-5 space-y-3">
                {currentQuestionType === 'essay' ? (
                  <div className="rounded-2xl border border-purple-200 bg-purple-50/50 p-4 text-xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-purple-900">
                        Kết quả AI chấm tự luận theo barem
                      </span>
                      <span className="rounded-full bg-purple-700 px-3 py-1 text-xs font-extrabold text-white">
                        {sessionResults[currentQuestion.id].earnedScore ?? 0}/
                        {sessionResults[currentQuestion.id].maxScore ?? getQuestionMaxScore(currentQuestion)}{' '}
                        điểm
                      </span>
                    </div>
                    {sessionResults[currentQuestion.id].aiFeedback && (
                      <p className="leading-relaxed text-[#2B3D5B]">
                        {sessionResults[currentQuestion.id].aiFeedback}
                      </p>
                    )}
                    {sessionResults[currentQuestion.id].criteriaBreakdown &&
                      sessionResults[currentQuestion.id].criteriaBreakdown!.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          {sessionResults[currentQuestion.id].criteriaBreakdown!.map((c, idx) => (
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
                    className={`rounded-2xl border px-4 py-3 text-xs font-bold ${
                      sessionResults[currentQuestion.id].isCorrect
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-rose-200 bg-rose-50 text-rose-800'
                    }`}
                  >
                    {sessionResults[currentQuestion.id].isCorrect
                      ? 'Chính xác! Em đã trả lời đúng.'
                      : `Chưa chính xác — Đáp án chuẩn: ${formatCorrectAnswerDisplay(currentQuestion)}`}
                  </div>
                )}

                <div className="rounded-2xl border border-[#DCE5F0] bg-[#F6F9FC] p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0E1E36]">
                    <Lightbulb className="h-4 w-4 text-[#FF6E00]" />
                    {currentQuestionType === 'essay'
                      ? 'Định hướng & Barem chuẩn'
                      : `Lời giải chi tiết (${formatCorrectAnswerDisplay(currentQuestion)})`}
                  </div>
                  <div className="text-xs leading-relaxed text-[#2B3D5B]">
                    <RichContent content={currentQuestion.explanation} />
                  </div>
                </div>
              </div>
            )}

            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF3F8] pt-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs font-semibold text-[#42546E] transition hover:bg-[#F6F9FC] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Câu trước
                </button>
                <button
                  type="button"
                  disabled={currentIdx >= sessionQuestions.length - 1}
                  onClick={() =>
                    setCurrentIdx((i) => Math.min(sessionQuestions.length - 1, i + 1))
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs font-semibold text-[#42546E] transition hover:bg-[#F6F9FC] disabled:opacity-40"
                >
                  Câu tiếp
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                {hasSubmitted ? (
                  currentIdx < sessionQuestions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIdx((i) => i + 1)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-orange-gradient px-4 py-2 text-xs font-bold text-white shadow-xs hover:brightness-105"
                    >
                      Câu tiếp theo
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPhase('summary')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-orange-gradient px-4 py-2 text-xs font-bold text-white shadow-xs hover:brightness-105"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Hoàn thành &amp; Xem kết quả
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    disabled={!canSubmitCurrentAnswer || gradingEssay}
                    onClick={handleCheckAnswer}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-orange-gradient px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:brightness-105 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {gradingEssay
                      ? 'AI đang chấm theo barem...'
                      : currentQuestionType === 'essay'
                      ? 'Nộp & AI chấm điểm'
                      : 'Kiểm tra đáp án'}
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Optional AI Assistant Panel */}
          {tutorOpen && (
            <aside className="lg:col-span-5 flex flex-col rounded-3xl border border-[#CFE4FA] bg-white shadow-2xs overflow-hidden h-[440px] sm:h-[580px]">
              <div className="flex items-center justify-between gap-2 border-b border-[#EEF3F8] bg-gradient-to-r from-[#F3F8FE] to-[#EEF5FC] px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-blue-gradient text-white">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#0E1E36]">
                      Trợ lý gợi ý bài làm
                    </h2>
                    <p className="text-[11px] font-semibold text-[#0057B8]">
                      Hỗ trợ giải thích khi đang luyện tập
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                    !aiSettings.enabled || userQuota?.isBlocked
                      ? 'border-red-200 bg-red-50 text-red-700'
                      : 'border-[#CFE4FA] bg-white text-[#0057B8]'
                  }`}
                >
                  {!aiSettings.enabled
                    ? 'Đang tạm dừng'
                    : userQuota?.isBlocked
                    ? 'Đang giới hạn'
                    : 'Sẵn sàng hỗ trợ'}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 border-b border-[#EEF3F8] bg-[#F8FAFD] px-4 py-2.5">
                {[
                  'Cho em gợi ý từng bước',
                  'Phân tích từ khóa đề bài',
                  'Giải thích vì sao đáp án này đúng',
                ].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={
                      tutorLoading ||
                      !aiSettings.enabled ||
                      Boolean(userQuota?.isBlocked)
                    }
                    onClick={() => handleSendTutor(chip)}
                    className="rounded-lg border border-[#DCE5F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0E1E36] transition hover:border-[#0057B8] hover:text-[#0057B8] disabled:opacity-50"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <div
                ref={chatScrollRef}
                className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F6F9FC]/60"
              >
                {tutorMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-[#FF6E00] text-white rounded-br-sm'
                          : 'border border-[#DCE5F0] bg-white text-[#0E1E36] rounded-bl-sm shadow-2xs'
                      }`}
                    >
                      <RichContent content={msg.content} />
                    </div>
                  </div>
                ))}
                {tutorLoading && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl border border-[#DCE5F0] bg-white px-3.5 py-2.5 text-xs text-[#526581]">
                      Đang phân tích câu hỏi...
                    </div>
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendTutor(tutorInput);
                }}
                className="flex items-center gap-2 border-t border-[#EEF3F8] bg-white p-3"
              >
                <input
                  type="text"
                  value={tutorInput}
                  onChange={(e) => setTutorInput(e.target.value)}
                  disabled={!aiSettings.enabled || Boolean(userQuota?.isBlocked)}
                  placeholder="Hỏi gợi ý cách giải câu này..."
                  className="flex-1 rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3.5 py-2 text-xs text-[#0E1E36] outline-none focus:border-[#0057B8] focus:bg-white disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={
                    tutorLoading ||
                    !tutorInput.trim() ||
                    !aiSettings.enabled ||
                    Boolean(userQuota?.isBlocked)
                  }
                  aria-label="Gửi câu hỏi"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-blue-gradient text-white transition hover:brightness-105 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </aside>
          )}
        </div>
      )}
    </div>
  );
};
