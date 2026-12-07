import type {
  AISettings,
  AIUsageStatus,
  EssayCriterionScore,
  Question,
  Topic,
  TutorMessage,
} from '../types';
import {
  formatCorrectAnswerDisplay,
  getQuestionMaxScore,
  getQuestionType,
  getQuestionTypeLabel,
  OPTION_LABELS,
} from '../utils/questionGrading';

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY?.trim() || '';
const AI_PROXY_URL = import.meta.env.VITE_AI_API_URL?.trim() || '';
export const DEFAULT_GROQ_MODEL =
  import.meta.env.VITE_GROQ_MODEL?.trim() || 'openai/gpt-oss-120b';

export const isAITutorLive = Boolean(AI_PROXY_URL || GROQ_API_KEY);

async function callGroqChatCompletions(payload: {
  model: string;
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[];
  temperature: number;
  max_completion_tokens: number;
}): Promise<Response> {
  const endpoint = AI_PROXY_URL || 'https://api.groq.com/openai/v1/chat/completions';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (!AI_PROXY_URL && GROQ_API_KEY) {
    headers.Authorization = `Bearer ${GROQ_API_KEY}`;
  }
  return fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
}

export const DEFAULT_AI_SETTINGS: AISettings = {
  id: 'ai_config',
  enabled: true,
  provider: 'groq',
  model: DEFAULT_GROQ_MODEL,
  dailyUserRequestLimit: 20,
  dailyUserTokenLimit: 25000,
  globalDailyRequestLimit: 1000,
  globalDailyTokenLimit: 500000,
  cooldownSeconds: 8,
  maxOutputTokens: 1024,
  updatedAt: new Date(0).toISOString(),
};

export function getVietnamDateKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export interface AskTutorParams {
  question: Question;
  topic?: Topic;
  studentPrompt: string;
  selectedOptionIndex: number | null;
  studentTextAnswer?: string;
  hasSubmitted: boolean;
  history: TutorMessage[];
  modelOverride?: string;
  maxOutputTokens?: number;
}

export interface AskAITutorResult {
  text: string;
  provider: 'groq' | 'fallback';
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  latencyMs: number;
  status: Extract<AIUsageStatus, 'success' | 'fallback' | 'error'>;
  errorMessage?: string;
}

export interface GradeEssayParams {
  question: Question;
  studentAnswer: string;
  modelOverride?: string;
  maxOutputTokens?: number;
}

export interface GradeEssayResult {
  score: number;
  maxScore: number;
  isPassing: boolean;
  overallFeedback: string;
  criteriaBreakdown: EssayCriterionScore[];
  gradedBy: 'ai' | 'fallback';
  provider: 'groq' | 'fallback';
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  latencyMs: number;
  status: Extract<AIUsageStatus, 'success' | 'fallback' | 'error'>;
  errorMessage?: string;
}

function buildFallbackResponse({
  question,
  topic,
  studentPrompt,
  selectedOptionIndex,
  studentTextAnswer,
  hasSubmitted,
}: AskTutorParams): string {
  const lower = studentPrompt.toLowerCase();
  const subjectName = question.subject === 'math' ? 'Toán tư duy' : 'Ngữ Văn';
  const topicName = topic ? topic.name : 'Chủ đề hiện tại';
  const qType = getQuestionType(question);
  const answerSummary = formatCorrectAnswerDisplay(question);

  if (lower.includes('đáp án') || lower.includes('giải chi tiết') || lower.includes('lời giải')) {
    if (!hasSubmitted) {
      return [
        `Để em tự rèn tư duy tốt nhất cho kì thi ĐGNL & Học bổng THPT FPT Cần Thơ, hãy thử hoàn thành câu trả lời trước khi xem đáp án cuối cùng nhé.`,
        `Gợi ý hướng tiếp cận cho dạng "${topicName}":`,
        `- ${question.hint}`,
        `Sau khi em nhấn kiểm tra, hệ thống sẽ hiển thị phân tích chi tiết.`,
      ].join('\n');
    }
    return [
      `Phân tích chi tiết (${subjectName} - ${topicName}):`,
      `Đáp án / Barem chuẩn: ${answerSummary}`,
      `Hướng dẫn & Lời giải: ${question.explanation}`,
      `Mẹo ghi nhớ: Em hãy lưu ý các từ khóa trọng tâm để nhận diện nhanh dạng "${topicName}" khi làm bài.`,
    ].join('\n');
  }

  if (lower.includes('sai') || lower.includes('vì sao') || lower.includes('tại sao')) {
    if (qType === 'multiple_choice' && selectedOptionIndex !== null && hasSubmitted) {
      const isRight = selectedOptionIndex === question.correctOptionIndex;
      if (isRight) {
        return [
          `Em đã chọn đúng phương án ${OPTION_LABELS[selectedOptionIndex]}.`,
          `Cơ sở giải thích: ${question.explanation}`,
        ].join('\n');
      }
      return [
        `Em đang chọn phương án ${OPTION_LABELS[selectedOptionIndex]} ("${question.options[selectedOptionIndex]}"), nhưng phương án chính xác là ${OPTION_LABELS[question.correctOptionIndex]}.`,
        `Hướng giải đúng: ${question.explanation}`,
      ].join('\n');
    }

    if (hasSubmitted && studentTextAnswer?.trim()) {
      return [
        `Câu trả lời của em: "${studentTextAnswer.trim()}".`,
        `Chuẩn đáp án / Barem: ${answerSummary}`,
        `Phân tích: ${question.explanation}`,
      ].join('\n');
    }

    return [
      `Để định hướng chính xác, em hãy đối chiếu lại dữ kiện đề bài theo gợi ý sau:`,
      `- ${question.hint}`,
    ].join('\n');
  }

  if (lower.includes('gợi ý') || lower.includes('bước') || lower.includes('hướng dẫn')) {
    return [
      `Gợi ý tư duy từng bước (${topicName}):`,
      `1. Xác định yêu cầu cốt lõi của đề bài và từ khóa quan trọng.`,
      `2. Áp dụng hướng giải: ${question.hint}`,
      qType === 'essay'
        ? `3. Triển khai đủ ý theo bố cục rõ ràng, có dẫn chứng cụ thể.`
        : `3. Kiểm tra lại đơn vị, dấu và độ chính xác của kết quả trước khi nộp.`,
    ].join('\n');
  }

  return [
    `Gợi ý hỗ trợ câu hỏi (${getQuestionTypeLabel(qType)} • ${subjectName}):`,
    `- Gợi ý cốt lõi: ${question.hint}`,
    hasSubmitted
      ? `- Giải thích đầy đủ: ${question.explanation}`
      : `- Em có thể hỏi thêm "Cho em gợi ý từng bước" hoặc "Phân tích từ khóa đề bài".`,
  ].join('\n');
}

export async function askAITutor(params: AskTutorParams): Promise<AskAITutorResult> {
  const startedAt = performance.now();
  const activeModel = params.modelOverride?.trim() || DEFAULT_GROQ_MODEL;
  const maxCompletionTokens = Math.max(256, Math.min(4096, params.maxOutputTokens || 1024));

  if (!isAITutorLive) {
    await new Promise((r) => setTimeout(r, 350));
    return {
      text: buildFallbackResponse(params),
      provider: 'fallback',
      model: activeModel,
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      latencyMs: Math.round(performance.now() - startedAt),
      status: 'fallback',
    };
  }

  const {
    question,
    topic,
    studentPrompt,
    selectedOptionIndex,
    studentTextAnswer,
    hasSubmitted,
    history,
  } = params;
  const qType = getQuestionType(question);
  const subjectName =
    question.subject === 'math' ? 'Toán học / Tư duy logic' : 'Ngữ Văn / Đọc hiểu & Tự luận';

  const systemInstruction = `Bạn là Trợ lý học tập chính thức của nền tảng F-Scholarship (Trường THPT FPT Cần Thơ), chuyên hỗ trợ học sinh THCS ôn thi Đánh giá năng lực (ĐGNL) đầu vào và Học bổng.
Quy tắc bắt buộc:
- Trả lời bằng tiếng Việt rõ ràng, sư phạm, thân thiện, ngắn gọn theo từng bước.
- TUYỆT ĐỐI KHÔNG sử dụng emoji hay biểu tượng cảm xúc trong câu trả lời.
- Nếu học sinh chưa nộp bài (hasSubmitted = false), ưu tiên gợi ý tư duy từng bước (Socratic method), không tiết lộ thẳng đáp án trừ khi học sinh đã kiểm tra bài.
- Bám sát đề bài, môn ${subjectName}, dạng thức ${getQuestionTypeLabel(qType)}, chuyên đề "${topic?.name || 'Tổng hợp'}".`;

  const formatDetails =
    qType === 'multiple_choice'
      ? [
          `- Phương án A: ${question.options[0]}`,
          `- Phương án B: ${question.options[1]}`,
          `- Phương án C: ${question.options[2]}`,
          `- Phương án D: ${question.options[3]}`,
          `- Đáp án đúng: ${OPTION_LABELS[question.correctOptionIndex]}`,
        ].join('\n')
      : qType === 'essay'
      ? [
          `- Thang điểm câu tự luận: ${getQuestionMaxScore(question)} điểm`,
          `- Barem chấm điểm: ${question.rubric || 'Đánh giá lập luận, dẫn chứng và diễn đạt'}`,
        ].join('\n')
      : `- Đáp án chuẩn chấp nhận: ${(question.acceptedAnswers || []).join(' | ')}`;

  const studentStateText =
    qType === 'multiple_choice'
      ? selectedOptionIndex !== null
        ? `, đang chọn ${OPTION_LABELS[selectedOptionIndex]}`
        : ''
      : studentTextAnswer?.trim()
      ? `, bài làm hiện tại: "${studentTextAnswer.trim().slice(0, 500)}"`
      : '';

  const contextBlock = `Thông tin câu hỏi hiện tại (${getQuestionTypeLabel(qType)}):
- Đề bài: ${question.content}
${formatDetails}
- Gợi ý sư phạm: ${question.hint}
- Lời giải / Đáp án tham khảo: ${question.explanation}
- Trạng thái học sinh: ${hasSubmitted ? 'Đã nộp kiểm tra' : 'Chưa nộp'}${studentStateText}`;

  const recentHistory = history
    .slice(-6)
    .filter((msg) => msg.content.trim().length > 0)
    .map((msg) => ({
      role: msg.role === 'assistant' ? ('assistant' as const) : ('user' as const),
      content: msg.content,
    }));

  try {
    const response = await callGroqChatCompletions({
      model: activeModel,
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: contextBlock },
        ...recentHistory,
        { role: 'user', content: studentPrompt },
      ],
      temperature: 0.4,
      max_completion_tokens: maxCompletionTokens,
    });

    const latencyMs = Math.round(performance.now() - startedAt);

    if (!response.ok) {
      let errMsg = `HTTP ${response.status}`;
      try {
        const errPayload = await response.json();
        if (errPayload?.error?.message) {
          errMsg = `${errMsg}: ${String(errPayload.error.message).slice(0, 200)}`;
        }
      } catch {
        // Ignore parse failures on non-JSON error payloads
      }
      return {
        text: buildFallbackResponse(params),
        provider: 'fallback',
        model: activeModel,
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs,
        status: 'error',
        errorMessage: errMsg,
      };
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    const promptTokens = Number(data?.usage?.prompt_tokens ?? 0);
    const completionTokens = Number(data?.usage?.completion_tokens ?? 0);
    const totalTokens = Number(data?.usage?.total_tokens ?? promptTokens + completionTokens);

    if (!text) {
      return {
        text: buildFallbackResponse(params),
        provider: 'fallback',
        model: data?.model || activeModel,
        promptTokens,
        completionTokens,
        totalTokens,
        latencyMs,
        status: 'error',
        errorMessage: 'Phản hồi rỗng từ mô hình Groq.',
      };
    }

    return {
      text,
      provider: 'groq',
      model: data?.model || activeModel,
      promptTokens,
      completionTokens,
      totalTokens,
      latencyMs,
      status: 'success',
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - startedAt);
    return {
      text: buildFallbackResponse(params),
      provider: 'fallback',
      model: activeModel,
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      latencyMs,
      status: 'error',
      errorMessage: err instanceof Error ? err.message.slice(0, 200) : 'Lỗi kết nối mạng',
    };
  }
}

function roundQuarter(val: number, maxScore: number): number {
  const clamped = Math.max(0, Math.min(maxScore, val));
  return Math.round(clamped * 4) / 4;
}

function buildFallbackEssayGrade(
  question: Question,
  studentAnswer: string,
  maxScore: number,
  reasonNote?: string
): Omit<
  GradeEssayResult,
  'provider' | 'model' | 'promptTokens' | 'completionTokens' | 'totalTokens' | 'latencyMs' | 'status' | 'errorMessage'
> {
  const trimmed = studentAnswer.trim();
  if (!trimmed) {
    return {
      score: 0,
      maxScore,
      isPassing: false,
      overallFeedback: 'Học sinh chưa nhập nội dung bài làm tự luận.',
      criteriaBreakdown: [
        {
          criterion: 'Mức độ hoàn thành bài viết',
          earned: 0,
          max: maxScore,
          comment: 'Chưa có nội dung trả lời để chấm theo barem.',
        },
      ],
      gradedBy: 'fallback',
    };
  }

  const words = trimmed.split(/\s+/).filter(Boolean);
  const rubricLines = (question.rubric || '')
    .split(/\r?\n|;/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3)
    .slice(0, 4);

  const lengthFactor = Math.min(1, words.length / 80);
  const criteriaList =
    rubricLines.length > 0
      ? rubricLines
      : [
          'Xác định đúng vấn đề và yêu cầu đề bài',
          'Triển khai lập luận, dẫn chứng thuyết phục',
          'Diễn đạt mạch lạc, chuẩn chính tả & ngữ pháp',
        ];

  const perCritMax = Number((maxScore / criteriaList.length).toFixed(2));
  const stopWords = new Set(['và', 'của', 'cho', 'với', 'trong', 'được', 'điểm', 'nêu', 'các', 'một']);
  const lowerAns = trimmed.toLowerCase();

  const criteriaBreakdown: EssayCriterionScore[] = criteriaList.map((crit) => {
    const keywords = crit
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !stopWords.has(w));
    const hits = keywords.filter((kw) => lowerAns.includes(kw)).length;
    const kwRatio = keywords.length > 0 ? Math.min(1, hits / Math.min(3, keywords.length)) : 0.6;
    const scoreRatio = Math.min(1, 0.35 * lengthFactor + 0.65 * Math.max(0.35, kwRatio));
    const earned = roundQuarter(perCritMax * scoreRatio, perCritMax);
    return {
      criterion: crit,
      earned,
      max: perCritMax,
      comment:
        earned >= perCritMax * 0.7
          ? 'Bài làm có đề cập ý trọng tâm của tiêu chí.'
          : 'Cần triển khai rõ ý và bổ sung lập luận cụ thể hơn.',
    };
  });

  const totalEarned = roundQuarter(
    criteriaBreakdown.reduce((acc, c) => acc + c.earned, 0),
    maxScore
  );

  return {
    score: totalEarned,
    maxScore,
    isPassing: totalEarned >= maxScore * 0.5,
    overallFeedback: `${
      reasonNote ? `${reasonNote} ` : ''
    }Bài viết dài ${words.length} từ, đạt ước lượng ${totalEarned}/${maxScore} điểm theo cấu trúc barem.`,
    criteriaBreakdown,
    gradedBy: 'fallback',
  };
}

export async function gradeEssayWithAI(params: GradeEssayParams): Promise<GradeEssayResult> {
  const startedAt = performance.now();
  const activeModel = params.modelOverride?.trim() || DEFAULT_GROQ_MODEL;
  const maxScore = getQuestionMaxScore(params.question);
  const maxCompletionTokens = Math.max(512, Math.min(4096, params.maxOutputTokens || 1200));

  if (!params.studentAnswer.trim()) {
    const emptyRes = buildFallbackEssayGrade(params.question, '', maxScore);
    return {
      ...emptyRes,
      provider: 'fallback',
      model: activeModel,
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      latencyMs: Math.round(performance.now() - startedAt),
      status: 'fallback',
    };
  }

  if (!isAITutorLive) {
    await new Promise((r) => setTimeout(r, 400));
    const fb = buildFallbackEssayGrade(
      params.question,
      params.studentAnswer,
      maxScore,
      'Hệ thống đang chạy bộ chấm ước lượng theo barem (chưa kết nối khóa Groq trực tiếp).'
    );
    return {
      ...fb,
      provider: 'fallback',
      model: activeModel,
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      latencyMs: Math.round(performance.now() - startedAt),
      status: 'fallback',
    };
  }

  const systemPrompt = `Bạn là Giám khảo chấm thi Tự luận Ngữ Văn chính thức của nền tảng F-Scholarship (Trường THPT FPT Cần Thơ).
Hãy chấm bài làm của học sinh MỘT CÁCH CÔNG TÂM, CHÍNH XÁC tuyệt đối theo Đề bài, Thang điểm tối đa (${maxScore} điểm) và Barem chấm điểm được cung cấp.
Quy tắc bắt buộc:
- Chỉ trả về MỘT khối JSON hợp lệ duy nhất, KHÔNG thêm markdown fence hay chữ ngoài JSON.
- KHÔNG sử dụng emoji trong bất kỳ trường văn bản nào.
- Điểm từng tiêu chí ("earned") và tổng điểm ("score") phải làm tròn đến 0.25 và không vượt quá giới hạn tối đa.
Cấu trúc JSON:
{
  "score": number,
  "overallFeedback": "Nhận xét tổng quan ưu điểm và điểm cần cải thiện bằng tiếng Việt sư phạm",
  "criteriaBreakdown": [
    { "criterion": "Tên ý/tiêu chí trong barem", "earned": number, "max": number, "comment": "Nhận xét cụ thể dựa trên bài làm" }
  ]
}`;

  const userPrompt = `Đề bài:
${params.question.content}

Thang điểm tối đa: ${maxScore} điểm

Barem chấm điểm chi tiết:
${params.question.rubric?.trim() || '1. Nội dung & lập luận: 60% điểm; 2. Dẫn chứng & cảm thụ: 25% điểm; 3. Diễn đạt & chính tả: 15% điểm.'}

Đáp án / Gợi ý tham khảo:
${params.question.explanation || 'Theo barem chuẩn'}

Bài làm của học sinh:
"""
${params.studentAnswer.trim()}
"""`;

  try {
    const response = await callGroqChatCompletions({
      model: activeModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.2,
      max_completion_tokens: maxCompletionTokens,
    });

    const latencyMs = Math.round(performance.now() - startedAt);

    if (!response.ok) {
      const fb = buildFallbackEssayGrade(
        params.question,
        params.studentAnswer,
        maxScore,
        `Chấm dự phòng do API trả về mã HTTP ${response.status}.`
      );
      return {
        ...fb,
        provider: 'fallback',
        model: activeModel,
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        latencyMs,
        status: 'error',
        errorMessage: `HTTP ${response.status}`,
      };
    }

    const data = await response.json();
    const rawContent: string = data?.choices?.[0]?.message?.content?.trim() || '';
    const promptTokens = Number(data?.usage?.prompt_tokens ?? 0);
    const completionTokens = Number(data?.usage?.completion_tokens ?? 0);
    const totalTokens = Number(data?.usage?.total_tokens ?? promptTokens + completionTokens);

    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      const fb = buildFallbackEssayGrade(
        params.question,
        params.studentAnswer,
        maxScore,
        'Không đọc được JSON chấm điểm từ AI, dùng ước lượng barem.'
      );
      return {
        ...fb,
        provider: 'fallback',
        model: data?.model || activeModel,
        promptTokens,
        completionTokens,
        totalTokens,
        latencyMs,
        status: 'error',
        errorMessage: 'AI không trả về JSON đúng cấu trúc.',
      };
    }

    const parsed = JSON.parse(jsonMatch[0]) as {
      score?: number;
      overallFeedback?: string;
      criteriaBreakdown?: Array<{
        criterion?: string;
        earned?: number;
        max?: number;
        comment?: string;
      }>;
    };

    const criteriaBreakdown: EssayCriterionScore[] = Array.isArray(parsed.criteriaBreakdown)
      ? parsed.criteriaBreakdown.slice(0, 12).map((c) => {
          const cMax = Math.max(0.25, Number(c.max ?? maxScore));
          return {
            criterion: String(c.criterion || 'Tiêu chí đánh giá').slice(0, 300),
            earned: roundQuarter(Number(c.earned ?? 0), cMax),
            max: cMax,
            comment: String(c.comment || '').slice(0, 500),
          };
        })
      : [];

    const rawScore = Number(parsed.score ?? 0);
    const score = roundQuarter(
      Number.isFinite(rawScore) ? rawScore : 0,
      maxScore
    );

    return {
      score,
      maxScore,
      isPassing: score >= maxScore * 0.5,
      overallFeedback: String(
        parsed.overallFeedback || 'Đã hoàn thành chấm điểm tự luận theo barem.'
      ).slice(0, 2500),
      criteriaBreakdown,
      gradedBy: 'ai',
      provider: 'groq',
      model: data?.model || activeModel,
      promptTokens,
      completionTokens,
      totalTokens,
      latencyMs,
      status: 'success',
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - startedAt);
    const fb = buildFallbackEssayGrade(
      params.question,
      params.studentAnswer,
      maxScore,
      'Chấm dự phòng do lỗi kết nối.'
    );
    return {
      ...fb,
      provider: 'fallback',
      model: activeModel,
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      latencyMs,
      status: 'error',
      errorMessage: err instanceof Error ? err.message.slice(0, 200) : 'Lỗi chấm tự luận AI',
    };
  }
}
