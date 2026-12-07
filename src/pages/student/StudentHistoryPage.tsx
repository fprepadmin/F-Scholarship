import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  History,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { RichContent } from '../../components/common/RichContent';
import { useAuth } from '../../context/AuthContext';
import { listAttempts, listExams, listQuestions, listTopics } from '../../services/dataService';
import type { Attempt, AttemptMode, Exam, ExamSubject, Question, Topic } from '../../types';
import {
  formatDateTime,
  formatDuration,
  getSubjectLabel,
} from '../../utils/analytics';
import {
  getQuestionMaxScore,
  getQuestionType,
  getQuestionTypeBadgeStyle,
  getQuestionTypeLabel,
  OPTION_LABELS,
} from '../../utils/questionGrading';

export const StudentHistoryPage: React.FC = () => {
  const { user } = useAuth();
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [modeFilter, setModeFilter] = useState<'all' | AttemptMode>('all');
  const [subjectFilter, setSubjectFilter] = useState<'all' | ExamSubject>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const [a, q, t, e] = await Promise.all([
          listAttempts(user.uid),
          listQuestions(),
          listTopics(),
          listExams(true).catch(() => [] as Exam[]),
        ]);
        setAttempts(a);
        setQuestions(q);
        setTopics(t);
        setExams(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  const questionMap = useMemo(() => {
    const map = new Map<string, Question>();
    for (const q of questions) map.set(q.id, q);
    for (const ex of exams) {
      for (const eq of ex.embeddedQuestions || []) {
        map.set(eq.id, eq);
      }
    }
    return map;
  }, [questions, exams]);
  const topicMap = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics]);

  const filtered = useMemo(() => {
    return attempts.filter((a) => {
      if (modeFilter !== 'all' && a.mode !== modeFilter) return false;
      if (subjectFilter !== 'all' && a.subject !== subjectFilter) return false;
      return true;
    });
  }, [attempts, modeFilter, subjectFilter]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#FF6E00] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0E1E36]">
            Nhật ký &amp; <span className="italic text-[#FF6E00]">Lịch sử làm bài</span>
          </h1>
          <p className="mt-1 text-sm text-[#526581]">
            Xem lại toàn bộ kết quả thi thực, luyện đề, chấm tự luận theo barem và lời giải chi tiết.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1 rounded-xl border border-[#DCE5F0] bg-white p-1">
            {(['all', 'real_exam', 'exam', 'practice'] as const).map((m) => (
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
                {m === 'all'
                  ? 'Tất cả'
                  : m === 'real_exam'
                  ? 'Thi thực'
                  : m === 'exam'
                  ? 'Luyện đề'
                  : 'Luyện tập'}
              </button>
            ))}
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value as 'all' | ExamSubject)}
            className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs font-bold text-[#0E1E36] outline-none focus:border-[#FF6E00]"
          >
            <option value="all">Tất cả môn</option>
            <option value="mixed">Cả 2 môn Toán &amp; Văn</option>
            <option value="math">Toán học</option>
            <option value="literature">Ngữ Văn</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-[#DCE5F0] bg-white p-10 text-center">
          <History className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-bold text-[#0E1E36]">Chưa có lịch sử làm bài phù hợp</p>
          <p className="mt-1 text-xs text-[#526581]">
            Hãy thực hiện một phiên luyện tập theo dạng bài, làm đề thử hoặc tham gia kì thi thực.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((att) => {
            const isOpen = expandedId === att.id;
            return (
              <div
                key={att.id}
                className="overflow-hidden rounded-2xl border border-[#DCE5F0] bg-white shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : att.id)}
                  className="flex w-full flex-col justify-between gap-3 p-5 text-left transition hover:bg-[#F8FAFD] sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-[11px] font-bold ${
                          att.mode === 'real_exam'
                            ? 'border-[#FFD6B3] bg-[#FFF4EB] text-[#D95B00]'
                            : att.mode === 'exam'
                            ? 'border-[#CFE4FA] bg-[#EEF5FC] text-[#0057B8]'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {att.mode === 'real_exam' ? (
                          <ShieldCheck className="h-3 w-3" />
                        ) : att.mode === 'exam' ? (
                          <ClipboardList className="h-3 w-3" />
                        ) : (
                          <Sparkles className="h-3 w-3" />
                        )}
                        {att.mode === 'real_exam'
                          ? 'Thi thực'
                          : att.mode === 'exam'
                          ? 'Luyện đề'
                          : 'Luyện tập'}
                      </span>
                      <span className="text-xs font-semibold text-[#526581]">
                        {getSubjectLabel(att.subject)}
                      </span>
                      <span className="text-[11px] text-[#7B8CA5]">
                        {formatDateTime(att.completedAt)}
                      </span>
                    </div>
                    <h2 className="font-display text-sm font-extrabold text-[#0E1E36]">
                      {att.mode === 'real_exam' || att.mode === 'exam'
                        ? att.examTitle || 'Đề thi'
                        : `Luyện tập ${getSubjectLabel(att.subject)}`}
                    </h2>
                    <p className="inline-flex items-center gap-1.5 text-xs text-[#526581]">
                      <Clock className="h-3.5 w-3.5 text-[#7B8CA5]" />
                      Thời gian: {formatDuration(att.durationSeconds)} • Đạt/Đúng {att.correctCount}/
                      {att.totalCount} câu
                    </p>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <span
                      className={`rounded-xl px-3.5 py-1.5 font-display text-sm font-extrabold ${
                        att.score >= 7
                          ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                          : att.score >= 5
                          ? 'border border-amber-200 bg-amber-50 text-amber-700'
                          : 'border border-rose-200 bg-rose-50 text-rose-700'
                      }`}
                    >
                      {att.score.toFixed(1)} điểm
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#DCE5F0] bg-white text-[#526581]">
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-[#EEF3F8] bg-[#F6F9FC] p-5 space-y-3">
                    {att.answers.map((ans, idx) => {
                      const q = questionMap.get(ans.questionId);
                      const topic = topicMap.get(ans.topicId);
                      const qType = ans.questionType || getQuestionType(q);
                      return (
                        <div
                          key={`${att.id}-${ans.questionId}-${idx}`}
                          className={`rounded-2xl border bg-white p-4 space-y-2.5 ${
                            qType === 'essay'
                              ? 'border-purple-200'
                              : ans.isCorrect
                              ? 'border-emerald-200'
                              : 'border-rose-200'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-[#0E1E36]">
                                Câu {idx + 1} • {topic?.name || getSubjectLabel(ans.subject)}
                              </span>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getQuestionTypeBadgeStyle(qType)}`}
                              >
                                {getQuestionTypeLabel(qType)}
                              </span>
                            </div>
                            {qType === 'essay' ? (
                              <span className="rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-xs font-extrabold text-purple-800">
                                {ans.earnedScore ?? 0}/{ans.maxScore ?? (q ? getQuestionMaxScore(q) : 5)} điểm
                              </span>
                            ) : ans.isCorrect ? (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Chính xác
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700">
                                <XCircle className="h-3.5 w-3.5" />
                                Chưa đúng
                              </span>
                            )}
                          </div>

                          {q && (
                            <div className="text-xs font-semibold text-[#0E1E36]">
                              <RichContent content={q.content} />
                            </div>
                          )}

                          {q && qType === 'multiple_choice' && (
                            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                              {q.options.map((opt, optIdx) => {
                                const picked = ans.selectedOptionIndex === optIdx;
                                const right = q.correctOptionIndex === optIdx;
                                let cls = 'border-[#EEF3F8] bg-[#F8FAFD] text-[#526581]';
                                if (right)
                                  cls =
                                    'border-emerald-300 bg-emerald-50 text-emerald-900 font-bold';
                                else if (picked && !right)
                                  cls = 'border-rose-300 bg-rose-50 text-rose-900 font-bold';
                                return (
                                  <div
                                    key={optIdx}
                                    className={`rounded-xl border px-3 py-1.5 text-xs ${cls}`}
                                  >
                                    <span className="font-bold mr-1">{OPTION_LABELS[optIdx]}.</span>
                                    <RichContent content={opt} inline />
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {(qType === 'fill_blank' || qType === 'short_answer') && (
                            <div className="rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-2 text-xs">
                              <span className="font-bold text-[#0E1E36]">Câu trả lời: </span>
                              <span className="font-semibold text-[#42546E]">
                                {ans.textAnswer?.trim() || '(Chưa nhập)'}
                              </span>
                              {q?.acceptedAnswers && q.acceptedAnswers.length > 0 && (
                                <span className="ml-3 text-emerald-700 font-bold">
                                  • Đáp án chuẩn: {q.acceptedAnswers.join(' | ')}
                                </span>
                              )}
                            </div>
                          )}

                          {qType === 'essay' && (
                            <div className="space-y-2 text-xs">
                              <div className="rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] p-3">
                                <strong className="block text-[11px] uppercase tracking-wider text-[#526581]">
                                  Bài làm tự luận:
                                </strong>
                                <p className="mt-1 whitespace-pre-line leading-relaxed text-[#0E1E36]">
                                  {ans.textAnswer?.trim() || '(Không có bài viết)'}
                                </p>
                              </div>
                              {ans.aiFeedback && (
                                <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-3 space-y-1.5">
                                  <strong className="block text-purple-900">
                                    Nhận xét chấm theo barem:
                                  </strong>
                                  <p className="text-[#2B3D5B]">{ans.aiFeedback}</p>
                                  {ans.criteriaBreakdown && ans.criteriaBreakdown.length > 0 && (
                                    <div className="space-y-1 pt-1">
                                      {ans.criteriaBreakdown.map((c, cIdx) => (
                                        <div
                                          key={cIdx}
                                          className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1 border border-purple-100 text-[11px]"
                                        >
                                          <span className="font-semibold text-[#0E1E36]">
                                            {c.criterion}
                                          </span>
                                          <span className="font-bold text-purple-700">
                                            {c.earned}/{c.max}đ
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {q && (
                            <div className="rounded-xl bg-[#F6F9FC] p-3 text-xs text-[#42546E]">
                              <strong className="text-[#0E1E36]">Lời giải / Định hướng: </strong>
                              <RichContent content={q.explanation} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
