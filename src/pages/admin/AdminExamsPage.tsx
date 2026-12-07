import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  ClipboardList,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  FileJson,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { deleteExam, listExams, saveExam } from '../../services/dataService';
import type { Exam, ExamMode, ExamSubject } from '../../types';
import { getExamTypeLabel, getSubjectLabel } from '../../utils/analytics';
import { getExamMode, getExamModeLabel } from '../../utils/questionGrading';

export const AdminExamsPage: React.FC = () => {
  const [exams, setExams] = useState<Exam[]>([]);
  const [modeFilter, setModeFilter] = useState<'all' | ExamMode>('all');
  const [subjectFilter, setSubjectFilter] = useState<'all' | ExamSubject>('all');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const e = await listExams(false);
        setExams(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filteredExams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exams.filter((e) => {
      if (modeFilter !== 'all' && getExamMode(e) !== modeFilter) return false;
      if (subjectFilter !== 'all' && e.subject !== subjectFilter) return false;
      if (!q) return true;
      return e.title.toLowerCase().includes(q) || e.description.toLowerCase().includes(q);
    });
  }, [exams, modeFilter, subjectFilter, search]);

  const handleTogglePublish = async (exam: Exam) => {
    const updated: Exam = {
      ...exam,
      isPublished: !exam.isPublished,
      updatedAt: new Date().toISOString(),
    };
    await saveExam(updated);
    setExams((prev) => prev.map((x) => (x.id === exam.id ? updated : x)));
  };

  const handleDelete = async (id: string) => {
    await deleteExam(id);
    setExams((prev) => prev.filter((x) => x.id !== id));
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
            Quản lý <span className="italic text-[#FF6E00]">Kì thi &amp; Đề ôn tập</span>
          </h1>
          <p className="mt-1 text-sm text-[#526581]">
            Tổ chức Kì thi thực hoặc Đề luyện thử theo từng môn / cả 2 môn, hỗ trợ đủ 4 dạng thức &amp; JSON.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/exams/import-json"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CFE4FA] bg-[#F3F8FE] px-4 py-2.5 text-xs font-bold text-[#0057B8] transition hover:border-[#0057B8] hover:bg-[#E6F0FC]"
          >
            <FileJson className="h-4 w-4" />
            Nhập đề bằng JSON &amp; Prompt AI
          </Link>
          <Link
            to="/admin/exams/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-orange-gradient px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
          >
            <Plus className="h-4 w-4" />
            Tạo kì thi / đề mới
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[220px] max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8CA5]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên kì thi / đề ôn tập..."
            className="w-full rounded-xl border border-[#DCE5F0] bg-white py-2.5 pl-10 pr-4 text-xs text-[#0E1E36] outline-none focus:border-[#FF6E00]"
          />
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
                {m === 'all' ? 'Mọi hình thức' : getExamModeLabel(m)}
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
        <div className="rounded-3xl border border-[#DCE5F0] bg-white p-10 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-bold text-[#0E1E36]">Chưa có đề ôn tập nào</p>
          <p className="mt-1 text-xs text-[#526581]">
            Tạo đề ôn tập mới từ ngân hàng câu hỏi hoặc nhập nhanh bằng JSON.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredExams.map((exam) => {
            const eMode = getExamMode(exam);
            const isReal = eMode === 'real_exam';
            return (
            <div
              key={exam.id}
              className="flex flex-col justify-between rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold border ${
                        isReal
                          ? 'border-[#FFD6B3] bg-[#FFF4EB] text-[#D95B00]'
                          : 'border-[#CFE4FA] bg-[#EEF5FC] text-[#0057B8]'
                      }`}
                    >
                      {isReal ? (
                        <ShieldCheck className="h-3 w-3" />
                      ) : (
                        <Sparkles className="h-3 w-3" />
                      )}
                      {getExamModeLabel(eMode)}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#F6F9FC] px-2 py-0.5 text-[11px] font-bold text-[#42546E]">
                      <Award className="h-3 w-3 text-[#FF6E00]" />
                      {getExamTypeLabel(exam.examType)}
                    </span>
                    <span className="rounded-lg bg-[#F6F9FC] px-2 py-0.5 text-[11px] font-semibold text-[#42546E]">
                      {getSubjectLabel(exam.subject)}
                    </span>
                    <span
                      className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                        exam.isPublished
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {exam.isPublished ? 'Đang mở' : 'Bản nháp'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(exam)}
                      title={exam.isPublished ? 'Ẩn đề' : 'Xuất bản đề'}
                      className="rounded-lg p-1.5 text-[#526581] hover:bg-[#F6F9FC] hover:text-[#FF6E00]"
                    >
                      {exam.isPublished ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <Link
                      to={`/admin/exams/${exam.id}/edit`}
                      className="rounded-lg p-1.5 text-[#526581] hover:bg-[#F6F9FC] hover:text-[#FF6E00]"
                    >
                      <Edit3 className="h-4 w-4" />
                    </Link>
                    {confirmDeleteId === exam.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(exam.id)}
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
                        onClick={() => setConfirmDeleteId(exam.id)}
                        className="rounded-lg p-1.5 text-[#526581] hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <h2 className="mt-2.5 font-display text-base font-bold text-[#0E1E36]">
                  {exam.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#526581]">{exam.description}</p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[#EEF3F8] pt-3 text-xs font-semibold text-[#42546E]">
                <span className="inline-flex items-center gap-1">
                  <ClipboardList className="h-3.5 w-3.5 text-[#7B8CA5]" />
                  {exam.embeddedQuestions && exam.embeddedQuestions.length > 0
                    ? exam.embeddedQuestions.length
                    : exam.questionIds.length}{' '}
                  câu hỏi
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#7B8CA5]" />
                  {exam.durationMinutes} phút
                </span>
                {exam.embeddedQuestions && exam.embeddedQuestions.length > 0 && (
                  <span className="text-[11px] font-semibold text-[#0057B8]">
                    Đề riêng độc lập
                  </span>
                )}
                {exam.maxAttempts && exam.maxAttempts > 0 ? (
                  <span className="text-[11px] font-bold text-[#D95B00]">
                    Tối đa {exam.maxAttempts} lượt thi
                  </span>
                ) : null}
              </div>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
