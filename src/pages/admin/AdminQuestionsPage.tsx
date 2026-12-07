import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { RichContent } from '../../components/common/RichContent';
import { deleteQuestion, listQuestions, listTopics } from '../../services/dataService';
import type { DifficultyLevel, Question, QuestionType, SubjectId, Topic } from '../../types';
import { getDifficultyLabel, getSubjectLabel } from '../../utils/analytics';
import {
  getQuestionMaxScore,
  getQuestionType,
  getQuestionTypeBadgeStyle,
  getQuestionTypeLabel,
  OPTION_LABELS,
} from '../../utils/questionGrading';

export const AdminQuestionsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | QuestionType>('all');
  const [topicFilter, setTopicFilter] = useState<string>(searchParams.get('topic') || 'all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | DifficultyLevel>('all');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [t, q] = await Promise.all([listTopics(), listQuestions()]);
        setTopics(t);
        setQuestions(q);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const topicMap = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics]);

  const filteredTopics = useMemo(
    () => (subjectFilter === 'all' ? topics : topics.filter((t) => t.subject === subjectFilter)),
    [topics, subjectFilter]
  );

  const filteredQuestions = useMemo(() => {
    const qText = search.trim().toLowerCase();
    return questions.filter((q) => {
      if (subjectFilter !== 'all' && q.subject !== subjectFilter) return false;
      if (typeFilter !== 'all' && getQuestionType(q) !== typeFilter) return false;
      if (topicFilter !== 'all' && q.topicId !== topicFilter) return false;
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
      if (!qText) return true;
      return (
        q.content.toLowerCase().includes(qText) ||
        q.options.some((o) => o.toLowerCase().includes(qText)) ||
        (q.acceptedAnswers || []).some((a) => a.toLowerCase().includes(qText)) ||
        (q.rubric || '').toLowerCase().includes(qText)
      );
    });
  }, [questions, subjectFilter, typeFilter, topicFilter, difficultyFilter, search]);

  const handleDelete = async (id: string) => {
    await deleteQuestion(id);
    setQuestions((prev) => prev.filter((q) => q.id !== id));
    setConfirmDeleteId(null);
  };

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
            Ngân hàng <span className="italic text-[#FF6E00]">Câu hỏi</span> ({filteredQuestions.length})
          </h1>
          <p className="mt-1 text-sm text-[#526581]">
            Quản lý câu hỏi trắc nghiệm Toán học và Ngữ Văn, hỗ trợ công thức KaTeX và bảng số liệu.
          </p>
        </div>

        <Link
          to={topicFilter !== 'all' ? `/admin/questions/new?topic=${topicFilter}` : '/admin/questions/new'}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-orange-gradient px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
        >
          <Plus className="h-4 w-4" />
          Thêm câu hỏi mới
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8CA5]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo nội dung câu hỏi hoặc phương án..."
            className="w-full rounded-xl border border-[#DCE5F0] bg-white py-2.5 pl-10 pr-4 text-xs text-[#0E1E36] outline-none focus:border-[#FF6E00]"
          />
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl border border-[#DCE5F0] bg-white p-1">
          {(['all', 'math', 'literature'] as const).map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => {
                setSubjectFilter(subj);
                setTopicFilter('all');
              }}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                subjectFilter === subj
                  ? 'bg-[#FF6E00] text-white'
                  : 'text-[#526581] hover:text-[#0E1E36]'
              }`}
            >
              {subj === 'all' ? 'Tất cả' : getSubjectLabel(subj)}
            </button>
          ))}
        </div>

        <select
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs font-semibold text-[#0E1E36] outline-none focus:border-[#FF6E00]"
        >
          <option value="all">Tất cả dạng bài</option>
          {filteredTopics.map((t) => (
            <option key={t.id} value={t.id}>
              [{t.code}] {t.name}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | QuestionType)}
          className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs font-semibold text-[#0E1E36] outline-none focus:border-[#FF6E00]"
        >
          <option value="all">Mọi dạng thức</option>
          <option value="multiple_choice">Trắc nghiệm 4PA</option>
          <option value="fill_blank">Điền vào chỗ trống</option>
          <option value="short_answer">Trả lời ngắn</option>
          <option value="essay">Tự luận (AI chấm)</option>
        </select>

        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value as 'all' | DifficultyLevel)}
          className="rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs font-semibold text-[#0E1E36] outline-none focus:border-[#FF6E00]"
        >
          <option value="all">Mọi mức độ</option>
          <option value="easy">Nhận biết</option>
          <option value="medium">Thông hiểu</option>
          <option value="hard">Vận dụng cao</option>
        </select>
      </div>

      {filteredQuestions.length === 0 ? (
        <div className="rounded-3xl border border-[#DCE5F0] bg-white p-10 text-center">
          <p className="text-sm font-bold text-[#0E1E36]">Không tìm thấy câu hỏi nào phù hợp</p>
          <p className="mt-1 text-xs text-[#526581]">
            Thử đổi bộ lọc hoặc tạo câu hỏi mới cho chuyên đề.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredQuestions.map((q) => {
            const topic = topicMap.get(q.topicId);
            const qType = getQuestionType(q);
            return (
              <div
                key={q.id}
                className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-[#FFF4EB] px-2 py-0.5 text-[11px] font-bold text-[#D95B00]">
                      {topic?.code || 'N/A'}
                    </span>
                    <span className="text-xs font-semibold text-[#42546E]">
                      {topic?.name || getSubjectLabel(q.subject)}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getQuestionTypeBadgeStyle(qType)}`}
                    >
                      {getQuestionTypeLabel(qType)}
                    </span>
                    <span className="rounded-md bg-[#EEF5FC] px-2 py-0.5 text-[11px] font-semibold text-[#0057B8]">
                      {getDifficultyLabel(q.difficulty)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <Link
                      to={`/admin/questions/${q.id}/edit`}
                      className="rounded-lg p-1.5 text-[#526581] hover:bg-[#F6F9FC] hover:text-[#FF6E00]"
                    >
                      <Edit3 className="h-4 w-4" />
                    </Link>
                    {confirmDeleteId === q.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(q.id)}
                          className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-bold text-white"
                        >
                          Xóa
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-[#DCE5F0] px-2 py-1 text-[11px] font-semibold text-[#526581]"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(q.id)}
                        className="rounded-lg p-1.5 text-[#526581] hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-2.5 text-sm font-semibold text-[#0E1E36]">
                  <RichContent content={q.content} />
                </div>

                {q.imageUrl && (
                  <img
                    src={q.imageUrl}
                    alt="Minh họa"
                    className="mt-3 max-h-40 rounded-lg border border-[#DCE5F0] object-contain"
                  />
                )}

                {qType === 'multiple_choice' && (
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, idx) => (
                      <div
                        key={idx}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                          idx === q.correctOptionIndex
                            ? 'border-emerald-300 bg-emerald-50 font-bold text-emerald-900'
                            : 'border-[#EEF3F8] bg-[#F8FAFD] text-[#42546E]'
                        }`}
                      >
                        <span className="font-bold">{OPTION_LABELS[idx]}.</span>
                        <span className="flex-1">
                          <RichContent content={opt} inline />
                        </span>
                        {idx === q.correctOptionIndex && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {(qType === 'fill_blank' || qType === 'short_answer') && (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-900">
                    <span className="font-bold">Đáp án chấp nhận: </span>
                    {(q.acceptedAnswers || []).join(' | ')}
                  </div>
                )}

                {qType === 'essay' && (
                  <div className="mt-3 rounded-xl border border-purple-200 bg-purple-50/60 px-3.5 py-2.5 text-xs text-purple-950 space-y-1">
                    <p className="font-bold">
                      Thang điểm tự luận: {getQuestionMaxScore(q)} điểm
                    </p>
                    <p className="whitespace-pre-line text-[11px] leading-relaxed">{q.rubric}</p>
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
