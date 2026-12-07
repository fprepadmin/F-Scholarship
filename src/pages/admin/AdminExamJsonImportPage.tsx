import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  FileJson,
  FileUp,
  Sparkles,
} from 'lucide-react';
import { RichContent } from '../../components/common/RichContent';
import { importExamBundle, listTopics } from '../../services/dataService';
import type { Topic } from '../../types';
import { getSubjectLabel } from '../../utils/analytics';
import {
  getExamMode,
  getExamModeLabel,
  getQuestionMaxScore,
  getQuestionType,
  getQuestionTypeBadgeStyle,
  getQuestionTypeLabel,
  OPTION_LABELS,
} from '../../utils/questionGrading';
import {
  AI_EXAM_TO_JSON_PROMPT,
  parseExamJsonImport,
  SAMPLE_IMPORT_JSON,
  type ParsedImportResult,
} from '../../utils/examJsonImporter';

export const AdminExamJsonImportPage: React.FC = () => {
  const navigate = useNavigate();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [activeTab, setActiveTab] = useState<'import' | 'prompt'>('import');
  const [rawJson, setRawJson] = useState('');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [promptCopied, setPromptCopied] = useState(false);

  useEffect(() => {
    listTopics().then(setTopics).catch(() => undefined);
  }, []);

  const jsonPreview = useMemo<{
    result: ParsedImportResult | null;
    error: string | null;
  }>(() => {
    if (!rawJson.trim()) return { result: null, error: null };
    try {
      const parsed = parseExamJsonImport(rawJson, topics);
      return { result: parsed, error: null };
    } catch (err) {
      return {
        result: null,
        error: err instanceof Error ? err.message : 'Định dạng JSON không hợp lệ.',
      };
    }
  }, [rawJson, topics]);

  const handleUploadJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawJson(text);
    setActiveTab('import');
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_EXAM_TO_JSON_PROMPT);
      setPromptCopied(true);
      setTimeout(() => setPromptCopied(false), 2200);
    } catch {
      setPromptCopied(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!jsonPreview.result) return;
    setImporting(true);
    setImportError(null);
    try {
      const { topicsToSave, questionsToSave, examToSave } = jsonPreview.result;
      await importExamBundle(topicsToSave, questionsToSave, examToSave);
      navigate('/admin/exams');
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Không thể nhập đề thi. Vui lòng thử lại.'
      );
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/admin/exams"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#526581] hover:text-[#FF6E00]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại danh sách đề ôn tập
          </Link>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-[#0E1E36]">
            Nhập đề ôn tập bằng <span className="italic text-[#0057B8]">JSON &amp; Prompt AI</span>
          </h1>
          <p className="mt-1 text-sm text-[#526581]">
            Hỗ trợ công thức Toán KaTeX ($...$, $$...$$), bảng Markdown và xem trước trực tiếp trước khi lưu.
          </p>
        </div>

        <div className="inline-flex shrink-0 rounded-xl border border-[#DCE5F0] bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              activeTab === 'import'
                ? 'bg-[#0E1E36] text-white'
                : 'text-[#526581] hover:text-[#0E1E36]'
            }`}
          >
            Dán / Tải tệp JSON &amp; Xem trước
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('prompt')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              activeTab === 'prompt'
                ? 'bg-[#0057B8] text-white'
                : 'text-[#526581] hover:text-[#0E1E36]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Prompt AI chuyển file đề
          </button>
        </div>
      </div>

      {importError && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{importError}</span>
        </div>
      )}

      {activeTab === 'prompt' ? (
        <div className="rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-2xs space-y-4">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#CFE4FA] bg-[#F3F8FE] p-4 sm:flex-row sm:items-center">
            <div className="text-xs text-[#0E1E36]">
              <p className="font-bold">Hướng dẫn sử dụng Prompt AI chuyển file đề sang JSON:</p>
              <p className="mt-0.5 text-[#42546E]">
                Sao chép toàn bộ Prompt bên dưới, gửi kèm tệp đề thi (PDF, Word hoặc ảnh chụp) cho
                công cụ AI để nhận lại chuỗi JSON chuẩn, sau đó dán sang tab{' '}
                <strong>Dán / Tải tệp JSON</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-blue-gradient px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:brightness-105"
            >
              {promptCopied ? (
                <>
                  <Check className="h-4 w-4" />
                  Đã sao chép Prompt
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Sao chép Prompt AI
                </>
              )}
            </button>
          </div>

          <pre className="max-h-[540px] overflow-auto rounded-2xl border border-[#DCE5F0] bg-[#0E1E36] p-5 text-xs leading-relaxed text-slate-100 whitespace-pre-wrap">
            {AI_EXAM_TO_JSON_PROMPT}
          </pre>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE5F0] bg-white px-5 py-3.5 shadow-2xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRawJson(SAMPLE_IMPORT_JSON)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#F6F9FC] px-3.5 py-2 text-xs font-bold text-[#0E1E36] hover:border-[#FF6E00] hover:text-[#FF6E00]"
              >
                <FileJson className="h-3.5 w-3.5 text-[#FF6E00]" />
                Chèn khung JSON chuẩn (KaTeX &amp; Bảng)
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#CFE4FA] bg-[#F3F8FE] px-3.5 py-2 text-xs font-bold text-[#0057B8] hover:border-[#0057B8]">
                <FileUp className="h-3.5 w-3.5" />
                Tải tệp .json
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleUploadJsonFile}
                  className="hidden"
                />
              </label>
            </div>

            <button
              type="button"
              disabled={!jsonPreview.result || importing}
              onClick={handleConfirmImport}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-orange-gradient px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:brightness-105 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {importing ? 'Đang nhập dữ liệu...' : 'Xác nhận nhập đề vào hệ thống'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6 rounded-3xl border border-[#DCE5F0] bg-white p-5 shadow-2xs flex flex-col space-y-2">
              <label className="text-xs font-bold text-[#0E1E36]">Nội dung JSON đề thi</label>
              <textarea
                rows={22}
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
                placeholder='Dán chuỗi JSON chứa "exam", "topics" (tùy chọn) và mảng "questions"...'
                className="w-full flex-1 rounded-2xl border border-[#DCE5F0] bg-[#F8FAFD] p-4 font-mono text-xs text-[#0E1E36] outline-none focus:border-[#0057B8] focus:bg-white"
              />
            </div>

            <div className="lg:col-span-6 rounded-3xl border border-[#DCE5F0] bg-white p-5 shadow-2xs flex flex-col space-y-3">
              <label className="text-xs font-bold text-[#0E1E36]">
                Xem trước hiển thị (KaTeX &amp; Bảng)
              </label>

              <div className="h-[510px] overflow-y-auto rounded-2xl border border-[#DCE5F0] bg-[#F6F9FC] p-4 space-y-3">
                {!rawJson.trim() && (
                  <p className="text-xs text-[#526581]">
                    Chưa có dữ liệu JSON. Dán nội dung JSON hoặc bấm{' '}
                    <strong>Chèn khung JSON chuẩn</strong> để xem trước công thức và bảng.
                  </p>
                )}

                {jsonPreview.error && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{jsonPreview.error}</span>
                  </div>
                )}

                {jsonPreview.result && (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs text-emerald-900">
                      <p className="font-bold">
                        Hợp lệ: {jsonPreview.result.questionsToSave.length} câu hỏi
                        {jsonPreview.result.topicsToSave.length > 0
                          ? ` • ${jsonPreview.result.topicsToSave.length} dạng bài mới`
                          : ''}
                      </p>
                      {jsonPreview.result.examToSave && (
                        <p className="mt-0.5 font-semibold">
                          {getExamModeLabel(getExamMode(jsonPreview.result.examToSave))}:{' '}
                          {jsonPreview.result.examToSave.title} (
                          {jsonPreview.result.examToSave.durationMinutes} phút •{' '}
                          {getSubjectLabel(jsonPreview.result.examToSave.subject)}) — Lưu đề độc lập
                          ngoài Ngân hàng câu hỏi
                        </p>
                      )}
                    </div>

                    {jsonPreview.result.questionsToSave.map((q, idx) => {
                      const qType = getQuestionType(q);
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-[#DCE5F0] bg-white p-4 text-xs space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#FF6E00]">Câu {idx + 1}</span>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getQuestionTypeBadgeStyle(qType)}`}
                              >
                                {getQuestionTypeLabel(qType)}
                              </span>
                            </div>
                            <span className="rounded bg-[#F6F9FC] px-2 py-0.5 text-[10px] font-semibold text-[#526581]">
                              {getSubjectLabel(q.subject)}
                            </span>
                          </div>
                          <div className="font-semibold text-[#0E1E36]">
                            <RichContent content={q.content} />
                          </div>

                          {qType === 'multiple_choice' && (
                            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                              {q.options.map((opt, optIdx) => (
                                <div
                                  key={optIdx}
                                  className={`rounded-lg border px-2.5 py-1.5 ${
                                    optIdx === q.correctOptionIndex
                                      ? 'border-emerald-300 bg-emerald-50 font-bold text-emerald-900'
                                      : 'border-[#EEF3F8] bg-[#F8FAFD] text-[#42546E]'
                                  }`}
                                >
                                  <span className="font-bold mr-1">{OPTION_LABELS[optIdx]}.</span>
                                  <RichContent content={opt} inline />
                                </div>
                              ))}
                            </div>
                          )}

                          {(qType === 'fill_blank' || qType === 'short_answer') && (
                            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-900">
                              <span className="font-bold">Đáp án chấp nhận: </span>
                              {(q.acceptedAnswers || []).join(' | ')}
                            </div>
                          )}

                          {qType === 'essay' && (
                            <div className="rounded-lg border border-purple-200 bg-purple-50/70 px-3 py-2 text-purple-950 space-y-1">
                              <p className="font-bold">
                                Thang điểm tối đa: {getQuestionMaxScore(q)} điểm
                              </p>
                              <p className="whitespace-pre-line text-[11px] leading-relaxed">
                                {q.rubric}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
