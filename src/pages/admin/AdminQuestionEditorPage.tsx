import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlignLeft,
  ArrowLeft,
  CheckCircle2,
  FileText,
  ImagePlus,
  ListChecks,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Type,
} from 'lucide-react';
import { RichContent } from '../../components/common/RichContent';
import { uploadImageToCloudinary } from '../../lib/cloudinary';
import { generateId, listQuestions, listTopics, saveQuestion } from '../../services/dataService';
import type { DifficultyLevel, Question, QuestionType, Topic } from '../../types';
import { getDifficultyLabel, getSubjectLabel } from '../../utils/analytics';
import {
  getQuestionType,
  getQuestionTypeBadgeStyle,
  getQuestionTypeLabel,
  OPTION_LABELS,
} from '../../utils/questionGrading';

const FORMAT_OPTIONS: {
  id: QuestionType;
  label: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'multiple_choice',
    label: 'Trắc nghiệm 4PA',
    desc: '4 lựa chọn A, B, C, D',
    icon: <ListChecks className="h-4 w-4" />,
  },
  {
    id: 'fill_blank',
    label: 'Điền vào chỗ trống',
    desc: 'Điền từ / số vào chỗ trống ___',
    icon: <Type className="h-4 w-4" />,
  },
  {
    id: 'short_answer',
    label: 'Trả lời ngắn',
    desc: 'Nhập đáp số / câu trả lời ngắn',
    icon: <AlignLeft className="h-4 w-4" />,
  },
  {
    id: 'essay',
    label: 'Tự luận (AI chấm)',
    desc: 'Ngữ Văn / tự luận theo barem điểm',
    icon: <FileText className="h-4 w-4" />,
  },
];

const SAMPLE_ESSAY_RUBRIC = `- Xác định đúng vấn đề cần nghị luận: 0.5 điểm
- Giải thích rõ khái niệm / ý nghĩa trọng tâm: 1.0 điểm
- Phân tích lập luận sâu sắc và nêu dẫn chứng thuyết phục: 2.0 điểm
- Rút ra bài học nhận thức & liên hệ bản thân: 1.0 điểm
- Hình thức đoạn văn/bài văn chuẩn, diễn đạt mạch lạc, ít lỗi chính tả: 0.5 điểm`;

export const AdminQuestionEditorPage: React.FC = () => {
  const { questionId } = useParams<{ questionId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isEdit = Boolean(questionId);

  const [topics, setTopics] = useState<Topic[]>([]);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [topicId, setTopicId] = useState('');
  const [questionType, setQuestionType] = useState<QuestionType>('multiple_choice');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [options, setOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [correctIdx, setCorrectIdx] = useState(0);
  const [acceptedAnswers, setAcceptedAnswers] = useState<string[]>(['']);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [maxScore, setMaxScore] = useState<number>(5);
  const [rubric, setRubric] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [hint, setHint] = useState('');
  const [explanation, setExplanation] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [imgError, setImgError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [t, qList] = await Promise.all([listTopics(), listQuestions()]);
        setTopics(t);
        if (questionId) {
          const found = qList.find((item) => item.id === questionId);
          if (found) {
            setEditingQuestion(found);
            setTopicId(found.topicId);
            const qType = getQuestionType(found);
            setQuestionType(qType);
            setContent(found.content);
            setImageUrl(found.imageUrl || '');
            setOptions([...found.options] as [string, string, string, string]);
            setCorrectIdx(found.correctOptionIndex);
            setAcceptedAnswers(
              found.acceptedAnswers && found.acceptedAnswers.length > 0
                ? [...found.acceptedAnswers]
                : ['']
            );
            setCaseSensitive(Boolean(found.caseSensitive));
            setMaxScore(found.maxScore && found.maxScore > 0 ? found.maxScore : 5);
            setRubric(found.rubric || '');
            setDifficulty(found.difficulty);
            setHint(found.hint);
            setExplanation(found.explanation);
          }
        } else {
          const presetTopic = searchParams.get('topic');
          setTopicId(presetTopic || t[0]?.id || '');
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [questionId, searchParams]);

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImgError(null);
    setUploadingImg(true);
    try {
      const res = await uploadImageToCloudinary(file, 'f-scholarship/questions');
      setImageUrl(res.url);
    } catch (err) {
      setImgError(err instanceof Error ? err.message : 'Tải ảnh thất bại.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const chosenTopic = topics.find((t) => t.id === topicId);
    if (!chosenTopic) {
      setFormError('Vui lòng chọn Dạng / Chủ đề cho câu hỏi.');
      return;
    }

    const cleanAccepted = acceptedAnswers.map((a) => a.trim()).filter(Boolean);
    if ((questionType === 'fill_blank' || questionType === 'short_answer') && cleanAccepted.length === 0) {
      setFormError('Vui lòng nhập ít nhất 1 đáp án đúng được chấp nhận.');
      return;
    }

    if (questionType === 'essay' && !rubric.trim()) {
      setFormError('Vui lòng nhập Barem chấm điểm để AI chấm tự luận chính xác.');
      return;
    }

    if (questionType === 'multiple_choice' && options.some((o) => !o.trim())) {
      setFormError('Câu trắc nghiệm 4PA cần điền đủ cả 4 phương án A, B, C, D.');
      return;
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const baseFields = {
        topicId: chosenTopic.id,
        subject: chosenTopic.subject,
        questionType,
        content: content.trim(),
        imageUrl: imageUrl || undefined,
        options:
          questionType === 'multiple_choice'
            ? (options.map((o) => o.trim()) as [string, string, string, string])
            : (['', '', '', ''] as [string, string, string, string]),
        correctOptionIndex: questionType === 'multiple_choice' ? correctIdx : 0,
        acceptedAnswers:
          questionType === 'fill_blank' || questionType === 'short_answer'
            ? cleanAccepted
            : undefined,
        caseSensitive:
          questionType === 'fill_blank' || questionType === 'short_answer'
            ? caseSensitive
            : undefined,
        rubric: questionType === 'essay' ? rubric.trim() : undefined,
        maxScore: questionType === 'essay' ? Math.max(0.5, Math.min(100, Number(maxScore) || 5)) : undefined,
        difficulty,
        hint: hint.trim(),
        explanation: explanation.trim(),
        updatedAt: now,
      };

      const item: Question = editingQuestion
        ? {
            ...editingQuestion,
            ...baseFields,
          }
        : {
            id: generateId('q'),
            ...baseFields,
            createdAt: now,
          };

      await saveQuestion(item);
      navigate('/admin/questions');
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

  const chosenTopic = topics.find((t) => t.id === topicId);

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/admin/questions"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#526581] hover:text-[#FF6E00]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại ngân hàng câu hỏi
        </Link>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-[#0E1E36]">
          {isEdit ? 'Chỉnh sửa câu hỏi' : 'Soạn câu hỏi mới'}
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-2xs space-y-5"
        >
          {/* Format Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#0E1E36]">
              Dạng thức câu hỏi
            </label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {FORMAT_OPTIONS.map((fmt) => {
                const active = questionType === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setQuestionType(fmt.id)}
                    className={`flex items-start gap-3 rounded-2xl border p-3 text-left transition ${
                      active
                        ? 'border-[#FF6E00] bg-[#FFF8F2] ring-2 ring-[#FFE2C7]'
                        : 'border-[#DCE5F0] bg-[#F8FAFD] hover:border-[#0057B8]/50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                        active ? 'bg-[#FF6E00] text-white' : 'bg-white text-[#0057B8] border border-[#DCE5F0]'
                      }`}
                    >
                      {fmt.icon}
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-[#0E1E36]">{fmt.label}</p>
                      <p className="mt-0.5 text-[11px] text-[#526581]">{fmt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">
                Thuộc Dạng / Chủ đề
              </label>
              <select
                required
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-2.5 text-xs outline-none focus:border-[#FF6E00] focus:bg-white"
              >
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    [{t.code}] {t.name} ({getSubjectLabel(t.subject)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">Mức độ</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-2.5 text-xs outline-none focus:border-[#FF6E00] focus:bg-white"
              >
                <option value="easy">Nhận biết</option>
                <option value="medium">Thông hiểu</option>
                <option value="hard">Vận dụng cao</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">
              Nội dung câu hỏi (hỗ trợ KaTeX `$...$` và bảng Markdown)
            </label>
            {questionType === 'fill_blank' && (
              <p className="mb-1.5 text-[11px] text-[#0057B8]">
                Gợi ý: Dùng ký hiệu <code className="rounded bg-[#EEF5FC] px-1 py-0.5 font-bold">___</code> tại vị trí học sinh cần điền.
              </p>
            )}
            <textarea
              required
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                questionType === 'essay'
                  ? 'VD: Viết đoạn văn (khoảng 200 chữ) trình bày suy nghĩ của em về...'
                  : questionType === 'fill_blank'
                  ? 'VD: Giá trị của biểu thức $2x + 5$ khi $x = 3$ là ___.'
                  : 'VD: Cho phương trình $x^2 - 5x + 6 = 0$...'
              }
              className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3.5 py-2.5 text-xs outline-none focus:border-[#FF6E00] focus:bg-white"
            />
          </div>

          <div className="rounded-xl border border-dashed border-[#C5D1E0] bg-[#F6F9FC] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE5F0] bg-white px-3 py-1.5 text-xs font-bold text-[#0E1E36] hover:border-[#FF6E00] hover:text-[#FF6E00]">
                <ImagePlus className="h-4 w-4 text-[#FF6E00]" />
                {uploadingImg ? 'Đang tải ảnh lên...' : 'Tải ảnh minh họa'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingImg}
                  onChange={handleUploadImage}
                  className="hidden"
                />
              </label>
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="text-xs font-semibold text-rose-600 hover:underline"
                >
                  Gỡ ảnh
                </button>
              )}
            </div>
            {imgError && <p className="mt-1.5 text-xs text-rose-600">{imgError}</p>}
          </div>

          {/* Format-Specific Answer / Rubric Editor */}
          {questionType === 'multiple_choice' && (
            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#0E1E36]">
                4 Phương án trả lời (chọn đáp án đúng)
              </label>
              {options.map((val, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correctOpt"
                    checked={correctIdx === idx}
                    onChange={() => setCorrectIdx(idx)}
                    className="h-4 w-4 text-[#FF6E00] focus:ring-[#FF6E00]"
                  />
                  <span className="w-5 text-xs font-bold text-[#0E1E36]">{OPTION_LABELS[idx]}.</span>
                  <input
                    required
                    value={val}
                    onChange={(e) => {
                      const next = [...options] as [string, string, string, string];
                      next[idx] = e.target.value;
                      setOptions(next);
                    }}
                    placeholder={`Nội dung phương án ${OPTION_LABELS[idx]}`}
                    className="flex-1 rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-2 text-xs outline-none focus:border-[#FF6E00] focus:bg-white"
                  />
                </div>
              ))}
            </div>
          )}

          {(questionType === 'fill_blank' || questionType === 'short_answer') && (
            <div className="space-y-3 rounded-2xl border border-[#CFE4FA] bg-[#F6FAFF] p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#0E1E36]">
                    Các đáp án đúng được chấp nhận
                  </p>
                  <p className="text-[11px] text-[#526581]">
                    Có thể thêm nhiều cách viết tương đương (VD: 12, 12.0, 12 cm).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAcceptedAnswers((prev) => [...prev, ''])}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#CFE4FA] bg-white px-2.5 py-1 text-[11px] font-bold text-[#0057B8] hover:bg-[#EEF5FC]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Thêm đáp án
                </button>
              </div>

              <div className="space-y-2">
                {acceptedAnswers.map((ans, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      value={ans}
                      onChange={(e) => {
                        const next = [...acceptedAnswers];
                        next[idx] = e.target.value;
                        setAcceptedAnswers(next);
                      }}
                      placeholder={`Đáp án chấp nhận #${idx + 1}`}
                      className="flex-1 rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs outline-none focus:border-[#0057B8]"
                    />
                    {acceptedAnswers.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setAcceptedAnswers((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="rounded-lg p-1.5 text-[#7B8CA5] hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#42546E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={caseSensitive}
                  onChange={(e) => setCaseSensitive(e.target.checked)}
                  className="h-4 w-4 rounded border-[#C5D1E0] text-[#0057B8]"
                />
                Phân biệt chữ HOA / chữ thường khi chấm
              </label>
            </div>
          )}

          {questionType === 'essay' && (
            <div className="space-y-3 rounded-2xl border border-purple-200 bg-purple-50/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-purple-600" />
                  <p className="text-xs font-bold text-[#0E1E36]">
                    Thang điểm &amp; Barem chấm tự luận (AI chấm theo barem)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRubric(SAMPLE_ESSAY_RUBRIC)}
                  className="rounded-lg border border-purple-200 bg-white px-2.5 py-1 text-[11px] font-bold text-purple-700 hover:bg-purple-50"
                >
                  Chèn mẫu barem Ngữ Văn
                </button>
              </div>

              <div className="w-48">
                <label className="mb-1 block text-xs font-bold text-[#0E1E36]">
                  Thang điểm tối đa của câu
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={20}
                  step={0.5}
                  value={maxScore}
                  onChange={(e) => setMaxScore(Number(e.target.value) || 5)}
                  className="w-full rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-xs font-bold outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#0E1E36]">
                  Barem chấm điểm chi tiết (từng ý &amp; điểm thành phần)
                </label>
                <textarea
                  rows={5}
                  value={rubric}
                  onChange={(e) => setRubric(e.target.value)}
                  placeholder="Nhập chi tiết từng ý và điểm thành phần để AI chấm chính xác..."
                  className="w-full rounded-xl border border-[#DCE5F0] bg-white px-3.5 py-2.5 text-xs outline-none focus:border-purple-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">
              Gợi ý hướng dẫn giải
            </label>
            <input
              required
              value={hint}
              onChange={(e) => setHint(e.target.value)}
              placeholder="Gợi ý hướng tiếp cận mà không lộ ngay đáp án..."
              className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3.5 py-2.5 text-xs outline-none focus:border-[#FF6E00] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">
              {questionType === 'essay'
                ? 'Đáp án mẫu / Định hướng tham khảo'
                : 'Lời giải chi tiết (hỗ trợ KaTeX & bảng)'}
            </label>
            <textarea
              required
              rows={3}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3.5 py-2.5 text-xs outline-none focus:border-[#FF6E00] focus:bg-white"
            />
          </div>

          {formError && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2.5 border-t border-[#EEF3F8] pt-4">
            <Link
              to="/admin/questions"
              className="rounded-xl border border-[#DCE5F0] px-4 py-2.5 text-xs font-bold text-[#42546E] hover:bg-slate-50"
            >
              Hủy
            </Link>
            <button
              type="submit"
              disabled={saving || uploadingImg}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-orange-gradient px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:brightness-105 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Đang lưu...' : 'Lưu câu hỏi'}
            </button>
          </div>
        </form>

        {/* Live Student View Preview */}
        <aside className="lg:col-span-5 rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-2xs h-fit space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF3F8] pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#526581]">
              Xem trước hiển thị học sinh
            </span>
            <div className="flex items-center gap-1.5">
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getQuestionTypeBadgeStyle(questionType)}`}
              >
                {getQuestionTypeLabel(questionType)}
              </span>
              <span className="rounded-lg bg-[#EEF5FC] px-2.5 py-1 text-[11px] font-bold text-[#0057B8]">
                {getDifficultyLabel(difficulty)}
              </span>
            </div>
          </div>

          {chosenTopic && (
            <p className="text-xs font-bold text-[#FF6E00]">
              [{chosenTopic.code}] {chosenTopic.name}
            </p>
          )}

          <div className="text-sm font-semibold text-[#0E1E36]">
            {content.trim() ? (
              <RichContent content={content} />
            ) : (
              <p className="text-xs italic text-[#7B8CA5]">Nội dung đề bài sẽ hiển thị tại đây...</p>
            )}
          </div>

          {imageUrl && (
            <img
              src={imageUrl}
              alt="Xem trước"
              className="max-h-48 w-full rounded-xl border border-[#DCE5F0] bg-[#F6F9FC] object-contain p-1"
            />
          )}

          {questionType === 'multiple_choice' && (
            <div className="space-y-2">
              {options.map((opt, idx) => (
                <div
                  key={idx}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                    idx === correctIdx
                      ? 'border-emerald-300 bg-emerald-50 font-bold text-emerald-900'
                      : 'border-[#DCE5F0] bg-[#F8FAFD] text-[#42546E]'
                  }`}
                >
                  <span className="font-bold">{OPTION_LABELS[idx]}.</span>
                  <span className="flex-1">
                    {opt.trim() ? <RichContent content={opt} inline /> : `Phương án ${OPTION_LABELS[idx]}`}
                  </span>
                  {idx === correctIdx && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                </div>
              ))}
            </div>
          )}

          {(questionType === 'fill_blank' || questionType === 'short_answer') && (
            <div className="space-y-2">
              <div className="rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3.5 py-2.5 text-xs text-[#7B8CA5]">
                Ô nhập bài làm của học sinh...
              </div>
              {acceptedAnswers.some((a) => a.trim()) && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                  <strong>Đáp án chuẩn: </strong>
                  {acceptedAnswers.filter((a) => a.trim()).join(' | ')}
                </div>
              )}
            </div>
          )}

          {questionType === 'essay' && (
            <div className="space-y-2">
              <div className="h-24 rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] p-3 text-xs text-[#7B8CA5]">
                Khung soạn bài tự luận của học sinh (tối đa {maxScore} điểm)...
              </div>
              {rubric.trim() && (
                <div className="rounded-xl border border-purple-200 bg-purple-50/60 p-3 text-xs text-purple-950">
                  <strong className="block mb-1">Barem AI chấm ({maxScore} điểm):</strong>
                  <p className="whitespace-pre-line text-[11px] leading-relaxed">{rubric}</p>
                </div>
              )}
            </div>
          )}

          {explanation.trim() && (
            <div className="rounded-xl bg-[#F6F9FC] p-3 text-xs text-[#2B3D5B]">
              <strong className="text-[#0E1E36] block mb-1">
                {questionType === 'essay' ? 'Định hướng tham khảo:' : 'Lời giải chi tiết:'}
              </strong>
              <RichContent content={explanation} />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
