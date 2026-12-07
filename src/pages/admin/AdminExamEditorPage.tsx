import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  AlignLeft,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  CheckCircle2,
  ClipboardCheck,
  CopyPlus,
  Edit3,
  FileText,
  ImagePlus,
  ListChecks,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { RichContent } from '../../components/common/RichContent';
import { uploadImageToCloudinary } from '../../lib/cloudinary';
import {
  generateId,
  listExams,
  listQuestions,
  listTopics,
  saveExam,
} from '../../services/dataService';
import type {
  DifficultyLevel,
  Exam,
  ExamMode,
  ExamSubject,
  ExamType,
  Question,
  QuestionType,
  Topic,
} from '../../types';
import { getDifficultyLabel, getSubjectLabel } from '../../utils/analytics';
import {
  getExamMode,
  getQuestionMaxScore,
  getQuestionType,
  getQuestionTypeBadgeStyle,
  getQuestionTypeLabel,
  OPTION_LABELS,
} from '../../utils/questionGrading';

const FORMAT_TABS: { id: QuestionType; label: string; icon: React.ReactNode }[] = [
  { id: 'multiple_choice', label: 'Trắc nghiệm 4PA', icon: <ListChecks className="h-3.5 w-3.5" /> },
  { id: 'fill_blank', label: 'Điền khuyết', icon: <Type className="h-3.5 w-3.5" /> },
  { id: 'short_answer', label: 'Trả lời ngắn', icon: <AlignLeft className="h-3.5 w-3.5" /> },
  { id: 'essay', label: 'Tự luận (AI)', icon: <FileText className="h-3.5 w-3.5" /> },
];

const SAMPLE_ESSAY_RUBRIC = `- Xác định đúng vấn đề nghị luận: 0.5 điểm
- Giải thích ngắn gọn vấn đề trọng tâm: 1.0 điểm
- Phân tích lập luận & nêu dẫn chứng thuyết phục: 2.0 điểm
- Bài học nhận thức & liên hệ bản thân: 1.0 điểm
- Hình thức & diễn đạt mạch lạc: 0.5 điểm`;

export const AdminExamEditorPage: React.FC = () => {
  const { examId } = useParams<{ examId: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(examId);

  const [bankQuestions, setBankQuestions] = useState<Question[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [examMode, setExamMode] = useState<ExamMode>('real_exam');
  const [examType, setExamType] = useState<ExamType>('scholarship');
  const [subject, setSubject] = useState<ExamSubject>('mixed');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [maxAttempts, setMaxAttempts] = useState(0);
  const [passingScore, setPassingScore] = useState(5);
  const [isPublished, setIsPublished] = useState(true);

  // Independent questions owned strictly by this Exam (never written to shared question bank)
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);

  // Inline composer for adding/editing a question inside this exam
  const [composerOpen, setComposerOpen] = useState(true);
  const [editingInnerId, setEditingInnerId] = useState<string | null>(null);
  const [qType, setQType] = useState<QuestionType>('multiple_choice');
  const [qTopicId, setQTopicId] = useState('');
  const [qDifficulty, setQDifficulty] = useState<DifficultyLevel>('medium');
  const [qContent, setQContent] = useState('');
  const [qImageUrl, setQImageUrl] = useState('');
  const [qOptions, setQOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qCorrectIdx, setQCorrectIdx] = useState(0);
  const [qAcceptedAnswers, setQAcceptedAnswers] = useState<string[]>(['']);
  const [qCaseSensitive, setQCaseSensitive] = useState(false);
  const [qMaxScore, setQMaxScore] = useState(5);
  const [qRubric, setQRubric] = useState('');
  const [qHint, setQHint] = useState('');
  const [qExplanation, setQExplanation] = useState('');
  const [qUploadingImg, setQUploadingImg] = useState(false);
  const [qComposerError, setQComposerError] = useState<string | null>(null);

  // Optional panel to clone samples from Question Bank
  const [clonePanelOpen, setClonePanelOpen] = useState(false);
  const [bankSearch, setBankSearch] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [eList, qList, tList] = await Promise.all([
          listExams(false),
          listQuestions(),
          listTopics(),
        ]);
        setBankQuestions(qList);
        setTopics(tList);
        if (tList.length > 0) {
          setQTopicId(tList[0].id);
        }

        if (examId) {
          const found = eList.find((item) => item.id === examId);
          if (found) {
            setEditingExam(found);
            setTitle(found.title);
            setDescription(found.description);
            setExamMode(getExamMode(found));
            setExamType(found.examType || 'dgnl');
            setSubject(found.subject);
            setDurationMinutes(found.durationMinutes);
            setMaxAttempts(found.maxAttempts ?? 0);
            setPassingScore(found.passingScore ?? 5);
            setIsPublished(found.isPublished);

            if (found.embeddedQuestions && found.embeddedQuestions.length > 0) {
              setExamQuestions([...found.embeddedQuestions]);
            } else {
              const qMap = new Map(qList.map((q) => [q.id, q]));
              const legacyResolved = found.questionIds
                .map((id) => qMap.get(id))
                .filter((q): q is Question => Boolean(q))
                .map((q) => ({ ...q, id: generateId('eq') }));
              setExamQuestions(legacyResolved);
            }
          }
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [examId]);

  const topicMap = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics]);

  const visibleTopicsForExam = useMemo(() => {
    if (subject === 'mixed') return topics;
    return topics.filter((t) => t.subject === subject);
  }, [topics, subject]);

  useEffect(() => {
    if (visibleTopicsForExam.length > 0) {
      const stillValid = visibleTopicsForExam.some((t) => t.id === qTopicId);
      if (!stillValid) {
        setQTopicId(visibleTopicsForExam[0].id);
      }
    }
  }, [visibleTopicsForExam, qTopicId]);

  const filteredBankForClone = useMemo(() => {
    const search = bankSearch.trim().toLowerCase();
    return bankQuestions.filter((item) => {
      if (subject !== 'mixed' && item.subject !== subject) return false;
      if (!search) return true;
      return item.content.toLowerCase().includes(search);
    });
  }, [bankQuestions, subject, bankSearch]);

  const examSummary = useMemo(() => {
    const counts: Record<QuestionType, number> = {
      multiple_choice: 0,
      fill_blank: 0,
      short_answer: 0,
      essay: 0,
    };
    let mathCount = 0;
    let litCount = 0;
    let rawMaxPoints = 0;

    for (const q of examQuestions) {
      counts[getQuestionType(q)] += 1;
      if (q.subject === 'math') mathCount += 1;
      else litCount += 1;
      rawMaxPoints += getQuestionMaxScore(q);
    }

    return {
      total: examQuestions.length,
      counts,
      mathCount,
      litCount,
      rawMaxPoints: Number(rawMaxPoints.toFixed(1)),
    };
  }, [examQuestions]);

  const resetComposer = () => {
    setEditingInnerId(null);
    setQType('multiple_choice');
    setQDifficulty('medium');
    setQContent('');
    setQImageUrl('');
    setQOptions(['', '', '', '']);
    setQCorrectIdx(0);
    setQAcceptedAnswers(['']);
    setQCaseSensitive(false);
    setQMaxScore(5);
    setQRubric('');
    setQHint('');
    setQExplanation('');
    setQComposerError(null);
  };

  const handleLoadIntoComposer = (q: Question) => {
    setComposerOpen(true);
    setEditingInnerId(q.id);
    setQType(getQuestionType(q));
    setQTopicId(q.topicId);
    setQDifficulty(q.difficulty);
    setQContent(q.content);
    setQImageUrl(q.imageUrl || '');
    setQOptions([...q.options] as [string, string, string, string]);
    setQCorrectIdx(q.correctOptionIndex);
    setQAcceptedAnswers(
      q.acceptedAnswers && q.acceptedAnswers.length > 0 ? [...q.acceptedAnswers] : ['']
    );
    setQCaseSensitive(Boolean(q.caseSensitive));
    setQMaxScore(q.maxScore && q.maxScore > 0 ? q.maxScore : 5);
    setQRubric(q.rubric || '');
    setQHint(q.hint || '');
    setQExplanation(q.explanation || '');
    setQComposerError(null);
  };

  const handleUploadComposerImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQUploadingImg(true);
    setQComposerError(null);
    try {
      const res = await uploadImageToCloudinary(file, 'f-scholarship/exam-questions');
      setQImageUrl(res.url);
    } catch (err) {
      setQComposerError(err instanceof Error ? err.message : 'Không thể tải ảnh minh họa.');
    } finally {
      setQUploadingImg(false);
    }
  };

  const handleSaveComposerQuestion = () => {
    setQComposerError(null);
    if (!qContent.trim()) {
      setQComposerError('Vui lòng nhập nội dung câu hỏi.');
      return;
    }

    const chosenTopic = topicMap.get(qTopicId) || visibleTopicsForExam[0] || topics[0];
    if (!chosenTopic) {
      setQComposerError('Hệ thống chưa có Dạng/Chủ đề. Hãy tạo ít nhất 1 chủ đề trước.');
      return;
    }

    const cleanAccepted = qAcceptedAnswers.map((a) => a.trim()).filter(Boolean);
    if ((qType === 'fill_blank' || qType === 'short_answer') && cleanAccepted.length === 0) {
      setQComposerError('Vui lòng nhập ít nhất 1 đáp án chấp nhận.');
      return;
    }
    if (qType === 'multiple_choice' && qOptions.some((o) => !o.trim())) {
      setQComposerError('Câu trắc nghiệm 4PA cần điền đủ cả 4 phương án.');
      return;
    }
    if (qType === 'essay' && !qRubric.trim()) {
      setQComposerError('Câu Tự luận cần có Barem chấm điểm để AI chấm.');
      return;
    }

    const now = new Date().toISOString();
    const existing = editingInnerId
      ? examQuestions.find((item) => item.id === editingInnerId)
      : undefined;

    const item: Question = {
      id: existing ? existing.id : generateId('eq'),
      topicId: chosenTopic.id,
      subject: chosenTopic.subject,
      questionType: qType,
      content: qContent.trim(),
      imageUrl: qImageUrl || undefined,
      options:
        qType === 'multiple_choice'
          ? (qOptions.map((o) => o.trim()) as [string, string, string, string])
          : (['', '', '', ''] as [string, string, string, string]),
      correctOptionIndex: qType === 'multiple_choice' ? qCorrectIdx : 0,
      acceptedAnswers:
        qType === 'fill_blank' || qType === 'short_answer' ? cleanAccepted : undefined,
      caseSensitive:
        qType === 'fill_blank' || qType === 'short_answer' ? qCaseSensitive : undefined,
      rubric: qType === 'essay' ? qRubric.trim() : undefined,
      maxScore:
        qType === 'essay' ? Math.max(0.5, Math.min(100, Number(qMaxScore) || 5)) : undefined,
      difficulty: qDifficulty,
      hint: qHint.trim() || 'Đọc kỹ đề bài và phân tích từng dữ kiện.',
      explanation: qExplanation.trim() || 'Xem lại đáp án / barem chấm điểm chuẩn.',
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    if (existing) {
      setExamQuestions((prev) => prev.map((q) => (q.id === item.id ? item : q)));
    } else {
      setExamQuestions((prev) => [...prev, item]);
    }
    resetComposer();
  };

  const handleCloneFromBank = (bankQ: Question) => {
    const now = new Date().toISOString();
    const cloned: Question = {
      ...bankQ,
      id: generateId('eq'),
      createdAt: now,
      updatedAt: now,
    };
    setExamQuestions((prev) => [...prev, cloned]);
  };

  const moveQuestion = (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= examQuestions.length) return;
    setExamQuestions((prev) => {
      const copy = [...prev];
      [copy[idx], copy[targetIdx]] = [copy[targetIdx], copy[idx]];
      return copy;
    });
  };

  const removeQuestion = (id: string) => {
    setExamQuestions((prev) => prev.filter((q) => q.id !== id));
    if (editingInnerId === id) {
      resetComposer();
    }
  };

  const handleSubmitExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (examQuestions.length === 0) {
      setError('Vui lòng thêm ít nhất 1 câu hỏi riêng vào đề / kì thi.');
      return;
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const baseFields = {
        title: title.trim(),
        description: description.trim(),
        subject,
        examType,
        examMode,
        durationMinutes: Math.max(5, Math.min(240, Number(durationMinutes) || 30)),
        maxAttempts: Math.max(0, Math.min(100, Math.round(Number(maxAttempts) || 0))),
        passingScore: Math.max(0, Math.min(10, Number(passingScore) || 5)),
        questionIds: examQuestions.map((q) => q.id),
        embeddedQuestions: examQuestions,
        isPublished,
        updatedAt: now,
      };

      const item: Exam = editingExam
        ? {
            ...editingExam,
            ...baseFields,
          }
        : {
            id: generateId('exam'),
            ...baseFields,
            createdAt: now,
          };

      await saveExam(item);
      navigate('/admin/exams');
    } finally {
      setSaving(false);
    }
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
      <div>
        <Link
          to="/admin/exams"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#526581] hover:text-[#FF6E00]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại quản lý đề &amp; kì thi
        </Link>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-[#0E1E36]">
          {isEdit ? 'Chỉnh sửa Đề & Kì thi độc lập' : 'Tạo Kì thi / Đề thi riêng biệt mới'}
        </h1>
        <p className="mt-1 text-xs text-[#526581]">
          Bộ câu hỏi được lưu riêng bên trong đề thi này, hoàn toàn tách biệt khỏi Ngân hàng câu
          hỏi luyện tập chung.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmitExam} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Exam Metadata & Publish Controls */}
        <section className="lg:col-span-5 rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-2xs space-y-4 h-fit">
          <h2 className="font-display text-base font-bold text-[#0E1E36]">
            Thông tin Kì thi / Đề thi
          </h2>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setExamMode('real_exam')}
              className={`flex items-start gap-2.5 rounded-2xl border p-3 text-left transition ${
                examMode === 'real_exam'
                  ? 'border-[#FF6E00] bg-[#FFF8F2] ring-2 ring-[#FFE2C7]'
                  : 'border-[#DCE5F0] bg-[#F8FAFD] hover:border-[#0057B8]/40'
              }`}
            >
              <ShieldCheck
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  examMode === 'real_exam' ? 'text-[#FF6E00]' : 'text-[#526581]'
                }`}
              />
              <div>
                <p className="text-xs font-extrabold text-[#0E1E36]">Kì thi thực</p>
                <p className="mt-0.5 text-[11px] text-[#526581]">
                  Ẩn đáp án khi làm, nộp 1 lần, AI chấm tự luận.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setExamMode('practice_exam')}
              className={`flex items-start gap-2.5 rounded-2xl border p-3 text-left transition ${
                examMode === 'practice_exam'
                  ? 'border-[#0057B8] bg-[#F3F8FE] ring-2 ring-[#CFE4FA]'
                  : 'border-[#DCE5F0] bg-[#F8FAFD] hover:border-[#0057B8]/40'
              }`}
            >
              <Sparkles
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  examMode === 'practice_exam' ? 'text-[#0057B8]' : 'text-[#526581]'
                }`}
              />
              <div>
                <p className="text-xs font-extrabold text-[#0E1E36]">Đề luyện thử</p>
                <p className="mt-0.5 text-[11px] text-[#526581]">
                  Kiểm tra đáp án &amp; lời giải ngay từng câu.
                </p>
              </div>
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">
              Tên Kì thi / Đề thi
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Kì thi Học bổng FPT Cần Thơ 2026 — Toán & Ngữ Văn"
              className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3.5 py-2.5 text-xs outline-none focus:border-[#FF6E00] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">Mô tả</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả cấu trúc đề, hướng dẫn thí sinh..."
              className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3.5 py-2.5 text-xs outline-none focus:border-[#FF6E00] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">Phạm vi môn</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value as ExamSubject)}
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-2.5 text-xs outline-none focus:border-[#FF6E00] focus:bg-white"
              >
                <option value="mixed">Cả 2 môn (Toán &amp; Văn)</option>
                <option value="math">Chỉ môn Toán học</option>
                <option value="literature">Chỉ môn Ngữ Văn</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">Mục tiêu</label>
              <select
                value={examType}
                onChange={(e) => setExamType(e.target.value as ExamType)}
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-2.5 text-xs outline-none focus:border-[#FF6E00] focus:bg-white"
              >
                <option value="dgnl">ĐGNL đầu vào</option>
                <option value="scholarship">Học bổng THPT FPT</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">
                Thời gian (phút)
              </label>
              <input
                type="number"
                min={5}
                max={240}
                required
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-2.5 text-xs outline-none focus:border-[#FF6E00] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">
                Giới hạn lượt (0 = vô hạn)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={maxAttempts}
                onChange={(e) => setMaxAttempts(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-2.5 text-xs outline-none focus:border-[#FF6E00] focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">
                Điểm đạt (thang 10)
              </label>
              <input
                type="number"
                min={0}
                max={10}
                step={0.5}
                value={passingScore}
                onChange={(e) => setPassingScore(Number(e.target.value) || 5)}
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-2.5 text-xs outline-none focus:border-[#FF6E00] focus:bg-white"
              />
            </div>

            <label className="mt-5 flex items-center gap-2.5 rounded-xl border border-[#DCE5F0] bg-[#F6F9FC] px-3 py-2.5 text-xs font-semibold text-[#0E1E36] cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-[#C5D1E0] text-[#FF6E00]"
              />
              Xuất bản cho học sinh
            </label>
          </div>

          <div className="rounded-2xl border border-[#EEF3F8] bg-[#F8FAFD] p-3.5 text-xs space-y-1.5">
            <div className="flex items-center justify-between font-bold text-[#0E1E36]">
              <span className="inline-flex items-center gap-1.5">
                <ClipboardCheck className="h-4 w-4 text-[#FF6E00]" />
                Bộ câu hỏi riêng ({examSummary.total} câu)
              </span>
              <span className="inline-flex items-center gap-1 text-[#0057B8]">
                <Award className="h-3.5 w-3.5" />
                {examSummary.rawMaxPoints}đ gốc
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold text-[#526581]">
              <span>Toán: {examSummary.mathCount}</span>•
              <span>Ngữ Văn: {examSummary.litCount}</span>•
              <span>4PA: {examSummary.counts.multiple_choice}</span>•
              <span>Điền khuyết: {examSummary.counts.fill_blank}</span>•
              <span>Trả lời ngắn: {examSummary.counts.short_answer}</span>•
              <span>Tự luận: {examSummary.counts.essay}</span>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-[#EEF3F8] pt-4">
            <Link
              to="/admin/exams"
              className="rounded-xl border border-[#DCE5F0] px-4 py-2.5 text-xs font-bold text-[#42546E] hover:bg-slate-50"
            >
              Hủy
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-orange-gradient px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:brightness-105 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Đang lưu...' : isEdit ? 'Lưu đề / kì thi' : 'Tạo đề / kì thi'}
            </button>
          </div>
        </section>

        {/* Right: Independent Question Composer + Exam Question List */}
        <section className="lg:col-span-7 space-y-5">
          {/* Action Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DCE5F0] bg-white p-4 shadow-2xs">
            <div>
              <h2 className="font-display text-sm font-extrabold text-[#0E1E36]">
                Soạn câu hỏi riêng cho đề ({examQuestions.length} câu)
              </h2>
              <p className="text-[11px] text-[#526581]">
                Câu hỏi soạn tại đây chỉ thuộc đề này, không xuất hiện trong mục Luyện tập chung.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setClonePanelOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#CFE4FA] bg-[#EEF5FC] px-3 py-2 text-xs font-bold text-[#0057B8] hover:bg-[#E1EFFD]"
              >
                <CopyPlus className="h-3.5 w-3.5" />
                {clonePanelOpen ? 'Đóng kho mẫu' : 'Chép mẫu từ Ngân hàng'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (composerOpen && editingInnerId) {
                    resetComposer();
                  } else {
                    setComposerOpen((v) => !v);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E1E36] px-3 py-2 text-xs font-bold text-white hover:brightness-110"
              >
                <Plus className="h-3.5 w-3.5" />
                {composerOpen ? 'Thu gọn khung soạn' : 'Thêm câu hỏi mới'}
              </button>
            </div>
          </div>

          {/* Optional Clone-from-Bank Picker */}
          {clonePanelOpen && (
            <div className="rounded-3xl border border-[#CFE4FA] bg-[#F6FAFF] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[#0E1E36]">
                  Chép bản sao độc lập từ Ngân hàng câu hỏi
                </p>
                <div className="relative w-60">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7B8CA5]" />
                  <input
                    type="text"
                    value={bankSearch}
                    onChange={(e) => setBankSearch(e.target.value)}
                    placeholder="Tìm câu mẫu..."
                    className="w-full rounded-xl border border-[#DCE5F0] bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[#0057B8]"
                  />
                </div>
              </div>
              <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                {filteredBankForClone.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#526581]">
                    Không có câu hỏi mẫu phù hợp.
                  </p>
                ) : (
                  filteredBankForClone.map((bq) => (
                    <div
                      key={bq.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-[#DCE5F0] bg-white p-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-bold text-[#0057B8]">
                          [{getQuestionTypeLabel(getQuestionType(bq))}]
                        </span>{' '}
                        <span className="line-clamp-2 text-[#0E1E36]">
                          <RichContent content={bq.content} inline />
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCloneFromBank(bq)}
                        className="shrink-0 rounded-lg border border-[#CFE4FA] bg-[#EEF5FC] px-2.5 py-1 text-[11px] font-bold text-[#0057B8] hover:bg-[#0057B8] hover:text-white"
                      >
                        + Chép vào đề
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Inline Question Composer */}
          {composerOpen && (
            <div className="rounded-3xl border border-[#DCE5F0] bg-white p-5 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF3F8] pb-3">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0057B8]">
                  {editingInnerId ? 'Đang sửa câu hỏi trong đề' : 'Soạn câu hỏi mới cho đề'}
                </span>
                {editingInnerId && (
                  <button
                    type="button"
                    onClick={resetComposer}
                    className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline"
                  >
                    <X className="h-3.5 w-3.5" />
                    Hủy sửa
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {FORMAT_TABS.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setQType(fmt.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-bold transition ${
                      qType === fmt.id
                        ? 'border-[#FF6E00] bg-[#FFF4EB] text-[#D95B00]'
                        : 'border-[#DCE5F0] bg-[#F8FAFD] text-[#526581] hover:text-[#0E1E36]'
                    }`}
                  >
                    {fmt.icon}
                    <span>{fmt.label}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0E1E36]">
                    Chuyên đề / Môn học
                  </label>
                  <select
                    value={qTopicId}
                    onChange={(e) => setQTopicId(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-2 text-xs outline-none focus:border-[#FF6E00]"
                  >
                    {visibleTopicsForExam.map((t) => (
                      <option key={t.id} value={t.id}>
                        [{t.code}] {t.name} ({getSubjectLabel(t.subject)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0E1E36]">Mức độ</label>
                  <select
                    value={qDifficulty}
                    onChange={(e) => setQDifficulty(e.target.value as DifficultyLevel)}
                    className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-2 text-xs outline-none focus:border-[#FF6E00]"
                  >
                    <option value="easy">Nhận biết</option>
                    <option value="medium">Thông hiểu</option>
                    <option value="hard">Vận dụng cao</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#0E1E36]">
                  Nội dung câu hỏi (KaTeX &amp; Markdown)
                </label>
                <textarea
                  rows={3}
                  value={qContent}
                  onChange={(e) => setQContent(e.target.value)}
                  placeholder="Nhập đề bài câu hỏi riêng..."
                  className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3.5 py-2 text-xs outline-none focus:border-[#FF6E00] focus:bg-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[#C5D1E0] bg-[#F6F9FC] px-3.5 py-2.5">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE5F0] bg-white px-2.5 py-1 text-xs font-bold text-[#0E1E36] hover:border-[#FF6E00]">
                  <ImagePlus className="h-3.5 w-3.5 text-[#FF6E00]" />
                  {qUploadingImg ? 'Đang tải...' : 'Ảnh minh họa'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={qUploadingImg}
                    onChange={handleUploadComposerImage}
                    className="hidden"
                  />
                </label>
                {qImageUrl && (
                  <button
                    type="button"
                    onClick={() => setQImageUrl('')}
                    className="text-xs font-bold text-rose-600 hover:underline"
                  >
                    Gỡ ảnh đã tải
                  </button>
                )}
              </div>

              {qType === 'multiple_choice' && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#0E1E36]">
                    4 Phương án (chọn đáp án đúng)
                  </label>
                  {qOptions.map((val, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="innerCorrect"
                        checked={qCorrectIdx === idx}
                        onChange={() => setQCorrectIdx(idx)}
                        className="h-4 w-4 text-[#FF6E00]"
                      />
                      <span className="w-4 text-xs font-bold">{OPTION_LABELS[idx]}.</span>
                      <input
                        value={val}
                        onChange={(e) => {
                          const next = [...qOptions] as [string, string, string, string];
                          next[idx] = e.target.value;
                          setQOptions(next);
                        }}
                        placeholder={`Phương án ${OPTION_LABELS[idx]}`}
                        className="flex-1 rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-1.5 text-xs outline-none focus:border-[#FF6E00]"
                      />
                    </div>
                  ))}
                </div>
              )}

              {(qType === 'fill_blank' || qType === 'short_answer') && (
                <div className="space-y-2 rounded-2xl border border-[#CFE4FA] bg-[#F6FAFF] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0E1E36]">
                      Đáp án đúng chấp nhận
                    </span>
                    <button
                      type="button"
                      onClick={() => setQAcceptedAnswers((prev) => [...prev, ''])}
                      className="rounded-lg border border-[#CFE4FA] bg-white px-2 py-1 text-[11px] font-bold text-[#0057B8]"
                    >
                      + Thêm đáp án
                    </button>
                  </div>
                  {qAcceptedAnswers.map((ans, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        value={ans}
                        onChange={(e) => {
                          const next = [...qAcceptedAnswers];
                          next[idx] = e.target.value;
                          setQAcceptedAnswers(next);
                        }}
                        placeholder={`Đáp án #${idx + 1}`}
                        className="flex-1 rounded-xl border border-[#DCE5F0] bg-white px-3 py-1.5 text-xs outline-none"
                      />
                      {qAcceptedAnswers.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setQAcceptedAnswers((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#42546E]">
                    <input
                      type="checkbox"
                      checked={qCaseSensitive}
                      onChange={(e) => setQCaseSensitive(e.target.checked)}
                    />
                    Phân biệt HOA / thường
                  </label>
                </div>
              )}

              {qType === 'essay' && (
                <div className="space-y-2.5 rounded-2xl border border-purple-200 bg-purple-50/40 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-purple-900">
                      Barem AI chấm tự luận
                    </span>
                    <button
                      type="button"
                      onClick={() => setQRubric(SAMPLE_ESSAY_RUBRIC)}
                      className="rounded-lg border border-purple-200 bg-white px-2 py-1 text-[11px] font-bold text-purple-700"
                    >
                      Chèn mẫu barem Ngữ Văn
                    </button>
                  </div>
                  <div className="w-40">
                    <label className="mb-1 block text-[11px] font-bold text-[#0E1E36]">
                      Thang điểm tối đa
                    </label>
                    <input
                      type="number"
                      min={0.5}
                      max={20}
                      step={0.5}
                      value={qMaxScore}
                      onChange={(e) => setQMaxScore(Number(e.target.value) || 5)}
                      className="w-full rounded-lg border border-[#DCE5F0] bg-white px-2.5 py-1.5 text-xs font-bold"
                    />
                  </div>
                  <textarea
                    rows={4}
                    value={qRubric}
                    onChange={(e) => setQRubric(e.target.value)}
                    placeholder="Nhập từng ý và điểm thành phần trong barem..."
                    className="w-full rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  value={qHint}
                  onChange={(e) => setQHint(e.target.value)}
                  placeholder="Gợi ý (nếu dùng ở chế độ luyện thử)..."
                  className="rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-2 text-xs outline-none focus:border-[#FF6E00]"
                />
                <input
                  value={qExplanation}
                  onChange={(e) => setQExplanation(e.target.value)}
                  placeholder="Lời giải / Định hướng chấm chi tiết..."
                  className="rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-2 text-xs outline-none focus:border-[#FF6E00]"
                />
              </div>

              {qComposerError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                  {qComposerError}
                </p>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveComposerQuestion}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blue-gradient px-4 py-2 text-xs font-bold text-white shadow-xs hover:brightness-105"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {editingInnerId ? 'Cập nhật câu trong đề' : 'Thêm câu hỏi vào đề'}
                </button>
              </div>
            </div>
          )}

          {/* List of Independent Questions Inside This Exam */}
          <div className="rounded-3xl border border-[#DCE5F0] bg-white p-5 shadow-2xs space-y-3">
            <h3 className="font-display text-sm font-extrabold text-[#0E1E36]">
              Danh sách câu hỏi trong đề ({examQuestions.length})
            </h3>
            {examQuestions.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#DCE5F0] bg-[#F8FAFD] p-6 text-center text-xs text-[#526581]">
                Chưa có câu hỏi nào trong đề. Hãy dùng khung soạn phía trên hoặc chép mẫu để thêm
                câu hỏi riêng cho đề thi này.
              </p>
            ) : (
              <div className="space-y-2.5">
                {examQuestions.map((q, idx) => {
                  const type = getQuestionType(q);
                  const topic = topicMap.get(q.topicId);
                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-[#DCE5F0] bg-[#F8FAFD] p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-lg bg-white border border-[#DCE5F0] px-2 py-0.5 text-[11px] font-extrabold text-[#0E1E36]">
                            Câu {idx + 1}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getQuestionTypeBadgeStyle(type)}`}
                          >
                            {getQuestionTypeLabel(type)}
                          </span>
                          <span className="text-[11px] font-semibold text-[#526581]">
                            {topic?.code || getSubjectLabel(q.subject)} •{' '}
                            {getDifficultyLabel(q.difficulty)}
                          </span>
                          {type === 'essay' && (
                            <span className="text-[11px] font-bold text-purple-700">
                              ({getQuestionMaxScore(q)}đ)
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveQuestion(idx, -1)}
                            className="rounded-lg p-1 text-[#526581] hover:bg-white disabled:opacity-30"
                            title="Lên"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === examQuestions.length - 1}
                            onClick={() => moveQuestion(idx, 1)}
                            className="rounded-lg p-1 text-[#526581] hover:bg-white disabled:opacity-30"
                            title="Xuống"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleLoadIntoComposer(q)}
                            className="rounded-lg p-1 text-[#0057B8] hover:bg-white"
                            title="Sửa câu trong đề"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeQuestion(q.id)}
                            className="rounded-lg p-1 text-rose-600 hover:bg-rose-50"
                            title="Xóa khỏi đề"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="text-xs font-semibold text-[#0E1E36]">
                        <RichContent content={q.content} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </form>
    </div>
  );
};
