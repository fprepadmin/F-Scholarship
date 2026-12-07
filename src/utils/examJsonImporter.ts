import type {
  DifficultyLevel,
  Exam,
  ExamMode,
  Question,
  QuestionType,
  SubjectId,
  Topic,
} from '../types';
import { generateId } from '../services/dataService';

export interface JsonImportTopicInput {
  code: string;
  name: string;
  subject: SubjectId;
  description?: string;
}

export interface JsonImportQuestionInput {
  topicCode: string;
  subject: SubjectId;
  questionType?: QuestionType;
  content: string;
  imageUrl?: string;
  options?: [string, string, string, string];
  correctOptionIndex?: number;
  acceptedAnswers?: string[];
  caseSensitive?: boolean;
  rubric?: string;
  maxScore?: number;
  difficulty?: DifficultyLevel;
  hint?: string;
  explanation?: string;
}

export interface JsonImportExamPayload {
  exam?: {
    title: string;
    description?: string;
    subject?: 'math' | 'literature' | 'mixed';
    examMode?: ExamMode;
    examType?: 'dgnl' | 'scholarship';
    durationMinutes?: number;
    maxAttempts?: number;
    passingScore?: number;
    isPublished?: boolean;
  };
  topics?: JsonImportTopicInput[];
  questions: JsonImportQuestionInput[];
}

export const AI_EXAM_TO_JSON_PROMPT = `Bạn là chuyên gia số hóa đề thi chuẩn cho nền tảng F-Scholarship (Kì thi Đánh giá năng lực đầu vào & Học bổng Trường THPT FPT Cần Thơ, gồm 2 môn Toán và Ngữ Văn).

NHIỆM VỤ:
Hãy đọc toàn bộ nội dung đề thi (từ file PDF, Word, ảnh chụp hoặc văn bản đính kèm) và chuyển đổi chính xác thành MỘT khối JSON hợp lệ duy nhất theo đúng cấu trúc dưới đây. Không thêm chữ giải thích bên ngoài khối JSON.

QUY TẮC ĐỊNH DẠNG BẮT BUỘC:
1. Công thức toán học: Dùng chuẩn LaTeX KaTeX.
   - Công thức cùng dòng đặt trong cặp dấu đô la đơn: $x^2 + 2x - 3 = 0$, $\\frac{a}{b}$, $\\sqrt{x}$.
   - Công thức đứng riêng dòng đặt trong cặp dấu đô la kép: $$\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}$$
   - Trong chuỗi JSON nhớ thoát dấu gạch chéo ngược thành hai dấu (\\\\frac, \\\\sqrt, \\\\cdot).
2. Bảng số liệu hoặc đoạn trích Ngữ Văn: dùng Markdown Table chuẩn hoặc dấu > ở đầu dòng trích dẫn.
3. Nền tảng hỗ trợ 4 DẠNG THỨC CÂU HỎI ("questionType"):
   - "multiple_choice" (Trắc nghiệm 4 lựa chọn): Bắt buộc có "options" (4 phương án A, B, C, D) và "correctOptionIndex" (0..3).
   - "fill_blank" (Điền vào chỗ trống): Dùng dấu ___ trong "content" và khai báo mảng "acceptedAnswers" (các đáp án đúng được chấp nhận).
   - "short_answer" (Trả lời ngắn): Khai báo mảng "acceptedAnswers" (VD: ["12", "12 cm"]).
   - "essay" (Tự luận — thường dùng cho Ngữ Văn): Khai báo "maxScore" (VD: 5) và "rubric" (barem chấm điểm chi tiết từng ý để AI chấm bài tự động).
4. "subject" chỉ nhận "math" hoặc "literature"; "exam.subject" nhận "math", "literature" hoặc "mixed" (Cả 2 môn).
5. "exam.examMode" nhận "real_exam" (Kì thi thực — thi nghiêm túc, nộp toàn bài) hoặc "practice_exam" (Đề luyện thử — xem đáp án ngay).

CẤU TRÚC JSON ĐẦU RA:
{
  "exam": {
    "title": "Kì thi thử ĐGNL & Học bổng số 01 — Toán & Ngữ Văn",
    "description": "Đề tổng hợp gồm trắc nghiệm, điền khuyết, trả lời ngắn và tự luận Ngữ Văn",
    "subject": "mixed",
    "examMode": "real_exam",
    "examType": "scholarship",
    "durationMinutes": 60,
    "isPublished": true
  },
  "topics": [
    {
      "code": "TOAN-01",
      "name": "Tư duy Logic & Đại số",
      "subject": "math",
      "description": "Các bài toán biến đổi và suy luận"
    },
    {
      "code": "VAN-TL",
      "name": "Nghị luận & Tự luận Ngữ Văn",
      "subject": "literature",
      "description": "Viết đoạn văn/bài văn theo chủ đề"
    }
  ],
  "questions": [
    {
      "topicCode": "TOAN-01",
      "subject": "math",
      "questionType": "multiple_choice",
      "content": "Tổng hai nghiệm của phương trình $x^2 - 5x + 6 = 0$ bằng:",
      "options": ["$-5$", "$5$", "$6$", "$-6$"],
      "correctOptionIndex": 1,
      "difficulty": "easy",
      "hint": "Áp dụng hệ thức Vi-ét.",
      "explanation": "Tổng hai nghiệm là $x_1 + x_2 = 5$."
    },
    {
      "topicCode": "TOAN-01",
      "subject": "math",
      "questionType": "fill_blank",
      "content": "Giá trị của biểu thức $A = 2^3 + 7$ bằng ___.",
      "acceptedAnswers": ["15"],
      "difficulty": "easy",
      "hint": "Tính $2^3 = 8$ rồi cộng thêm $7$.",
      "explanation": "$2^3 + 7 = 8 + 7 = 15$."
    },
    {
      "topicCode": "VAN-TL",
      "subject": "literature",
      "questionType": "essay",
      "content": "Viết đoạn văn (khoảng 200 chữ) trình bày suy nghĩ của em về tinh thần tự học của học sinh hiện nay.",
      "maxScore": 5,
      "rubric": "- Mở đoạn nêu đúng vấn đề tự học: 0.5 điểm\\n- Giải thích khái niệm tự học: 1.0 điểm\\n- Phân tích vai trò và nêu dẫn chứng thực tế: 2.0 điểm\\n- Bài học nhận thức và hành động: 1.0 điểm\\n- Hình thức đoạn văn, diễn đạt mạch lạc: 0.5 điểm",
      "difficulty": "medium",
      "hint": "Đảm bảo bố cục 3 phần và có dẫn chứng cụ thể.",
      "explanation": "Bài viết cần nêu rõ bản chất tự học chủ động, dẫn chứng thực tế thuyết phục và liên hệ bản thân."
    }
  ]
}`;

export const SAMPLE_IMPORT_JSON = JSON.stringify(
  {
    exam: {
      title: 'Kì thi ĐGNL mẫu đa dạng thức — Toán & Ngữ Văn',
      description:
        'Đề mẫu tích hợp đủ 4 dạng thức: Trắc nghiệm 4PA, Điền vào chỗ trống, Trả lời ngắn và Tự luận Ngữ Văn chấm theo barem.',
      subject: 'mixed',
      examMode: 'real_exam',
      examType: 'scholarship',
      durationMinutes: 45,
      maxAttempts: 0,
      isPublished: true,
    },
    topics: [
      {
        code: 'TOAN-02',
        name: 'Đại số, Phương trình & Tư duy số',
        subject: 'math',
        description: 'Giải toán bằng lập phương trình, biến đổi biểu thức.',
      },
      {
        code: 'VAN-01',
        name: 'Đọc hiểu & Tự luận Ngữ Văn',
        subject: 'literature',
        description: 'Đọc hiểu văn bản và viết đoạn văn nghị luận xã hội.',
      },
    ],
    questions: [
      {
        topicCode: 'TOAN-02',
        subject: 'math',
        questionType: 'multiple_choice',
        content:
          'Cho biểu thức $P = \\frac{x + 2}{\\sqrt{x} - 1}$ với $x \\ge 0, x \\ne 1$. Khi $x = 9$, giá trị của $P$ bằng:',
        options: ['$\\frac{11}{2}$', '$\\frac{11}{4}$', '$\\frac{7}{2}$', '$5$'],
        correctOptionIndex: 0,
        difficulty: 'easy',
        hint: 'Thay trực tiếp $x = 9$ (suy ra $\\sqrt{x} = 3$) vào biểu thức $P$.',
        explanation:
          'Với $x = 9$, ta có $\\sqrt{9} = 3$. Do đó $$P = \\frac{9 + 2}{3 - 1} = \\frac{11}{2}.$$',
      },
      {
        topicCode: 'TOAN-02',
        subject: 'math',
        questionType: 'fill_blank',
        content:
          'Một hình chữ nhật có chiều dài $12\\text{ cm}$ và chiều rộng $8\\text{ cm}$. Chu vi của hình chữ nhật đó là ___ cm.',
        acceptedAnswers: ['40', '40 cm'],
        difficulty: 'easy',
        hint: 'Áp dụng công thức chu vi $C = 2(a + b)$.',
        explanation: 'Chu vi hình chữ nhật là $2 \\times (12 + 8) = 40\\text{ cm}$.',
      },
      {
        topicCode: 'TOAN-02',
        subject: 'math',
        questionType: 'short_answer',
        content:
          'Tìm giá trị nguyên dương nhỏ nhất của $x$ thỏa mãn bất phương trình $3x - 7 > 8$.',
        acceptedAnswers: ['6'],
        difficulty: 'medium',
        hint: 'Giải bất phương trình tìm điều kiện của $x$, sau đó chọn số nguyên dương nhỏ nhất.',
        explanation: '$3x > 15 \\Leftrightarrow x > 5$. Vì $x$ nguyên dương nhỏ nhất nên $x = 6$.',
      },
      {
        topicCode: 'VAN-01',
        subject: 'literature',
        questionType: 'essay',
        content:
          'Đọc câu nói: "Kiên trì biến những bước đi nhỏ bé hôm nay thành thành tựu vững bền ngày mai."\n\nHãy viết một đoạn văn ngắn (khoảng 150-200 chữ) trình bày suy nghĩ của em về giá trị của sự kiên trì trong học tập.',
        maxScore: 4,
        rubric:
          '- Nêu đúng vấn đề nghị luận về giá trị sự kiên trì: 0.5 điểm\n- Giải thích ngắn gọn thế nào là kiên trì: 0.75 điểm\n- Phân tích ý nghĩa của sự kiên trì và nêu tối thiểu 1 dẫn chứng: 1.5 điểm\n- Rút ra bài học hành động cho bản thân: 0.75 điểm\n- Bố cục đoạn văn rõ ràng, diễn đạt mạch lạc: 0.5 điểm',
        difficulty: 'medium',
        hint: 'Viết đúng hình thức 1 đoạn văn, nêu ví dụ cụ thể từ học tập hoặc danh nhân.',
        explanation:
          'Bài viết đạt điểm tối đa khi giải thích trúng trọng tâm, phân tích vai trò của kiên trì vượt khó và liên hệ bản thân chân thực.',
      },
    ],
  },
  null,
  2
);

export interface ParsedImportResult {
  topicsToSave: Topic[];
  questionsToSave: Question[];
  examToSave: Exam | null;
}

export function parseExamJsonImport(
  rawJson: string,
  existingTopics: Topic[]
): ParsedImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    throw new Error(
      `JSON không hợp lệ: ${err instanceof Error ? err.message : 'Vui lòng kiểm tra dấu ngoặc hoặc dấu phẩy.'}`
    );
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Dữ liệu JSON phải là một đối tượng (object) chứa mảng "questions".');
  }

  const payload = parsed as Partial<JsonImportExamPayload>;
  if (!Array.isArray(payload.questions) || payload.questions.length === 0) {
    throw new Error('JSON bắt buộc phải có mảng "questions" chứa ít nhất 1 câu hỏi.');
  }

  const now = new Date().toISOString();
  const topicByCode = new Map<string, Topic>();
  for (const t of existingTopics) {
    topicByCode.set(t.code.trim().toUpperCase(), t);
  }

  const topicsToSave: Topic[] = [];
  let nextOrder = existingTopics.length + 1;

  if (Array.isArray(payload.topics)) {
    for (const rawTopic of payload.topics) {
      if (!rawTopic?.code || !rawTopic?.name) continue;
      const code = String(rawTopic.code).trim().toUpperCase();
      if (!topicByCode.has(code)) {
        const subject: SubjectId = rawTopic.subject === 'literature' ? 'literature' : 'math';
        const newTopic: Topic = {
          id: generateId('topic'),
          code,
          name: String(rawTopic.name).trim(),
          description: String(rawTopic.description || '').trim(),
          subject,
          targetExam: 'both',
          priorityBoost: false,
          order: nextOrder++,
          createdAt: now,
          updatedAt: now,
        };
        topicByCode.set(code, newTopic);
        topicsToSave.push(newTopic);
      }
    }
  }

  const questionsToSave: Question[] = [];
  payload.questions.forEach((rawQ, idx) => {
    const label = `Câu #${idx + 1}`;
    if (!rawQ || typeof rawQ !== 'object') {
      throw new Error(`${label}: Định dạng câu hỏi không hợp lệ.`);
    }
    if (!rawQ.content || !String(rawQ.content).trim()) {
      throw new Error(`${label}: Thiếu nội dung "content".`);
    }

    const qType: QuestionType =
      rawQ.questionType === 'fill_blank' ||
      rawQ.questionType === 'short_answer' ||
      rawQ.questionType === 'essay'
        ? rawQ.questionType
        : 'multiple_choice';

    let cleanOptions: [string, string, string, string] = ['', '', '', ''];
    let correctIdx = 0;
    let acceptedAnswers: string[] | undefined;
    let rubric: string | undefined;
    let maxScore: number | undefined =
      rawQ.maxScore !== undefined && Number(rawQ.maxScore) > 0 ? Number(rawQ.maxScore) : undefined;

    if (qType === 'multiple_choice') {
      if (!Array.isArray(rawQ.options) || rawQ.options.length !== 4) {
        throw new Error(`${label}: Câu trắc nghiệm 4PA bắt buộc có mảng "options" gồm 4 phương án.`);
      }
      const mapped = rawQ.options.map((o) => String(o ?? '').trim());
      if (mapped.some((o) => !o)) {
        throw new Error(`${label}: Cả 4 phương án trong "options" đều không được để trống.`);
      }
      correctIdx = Number(rawQ.correctOptionIndex);
      if (!Number.isInteger(correctIdx) || correctIdx < 0 || correctIdx > 3) {
        throw new Error(`${label}: "correctOptionIndex" phải là số nguyên từ 0 đến 3.`);
      }
      cleanOptions = mapped as [string, string, string, string];
    } else if (qType === 'fill_blank' || qType === 'short_answer') {
      const list = Array.isArray(rawQ.acceptedAnswers)
        ? rawQ.acceptedAnswers.map((a) => String(a ?? '').trim()).filter(Boolean)
        : [];
      if (list.length === 0) {
        throw new Error(
          `${label}: Dạng ${qType === 'fill_blank' ? 'Điền vào chỗ trống' : 'Trả lời ngắn'} cần mảng "acceptedAnswers" có ít nhất 1 đáp án.`
        );
      }
      acceptedAnswers = list.slice(0, 20);
    } else if (qType === 'essay') {
      rubric = String(rawQ.rubric || '').trim();
      maxScore = maxScore || 5;
      if (!rubric) {
        throw new Error(`${label}: Câu Tự luận cần nhập "rubric" (barem chấm điểm).`);
      }
    }

    const subject: SubjectId = rawQ.subject === 'literature' ? 'literature' : 'math';
    const topicCode = String(rawQ.topicCode || (subject === 'math' ? 'TOAN-01' : 'VAN-01'))
      .trim()
      .toUpperCase();

    let resolvedTopic = topicByCode.get(topicCode);
    if (!resolvedTopic) {
      resolvedTopic = {
        id: generateId('topic'),
        code: topicCode,
        name: `Chuyên đề ${topicCode}`,
        description: `Chuyên đề ${subject === 'math' ? 'Toán học' : 'Ngữ Văn'} (${topicCode}).`,
        subject,
        targetExam: 'both',
        priorityBoost: false,
        order: nextOrder++,
        createdAt: now,
        updatedAt: now,
      };
      topicByCode.set(topicCode, resolvedTopic);
      topicsToSave.push(resolvedTopic);
    }

    const difficulty: DifficultyLevel =
      rawQ.difficulty === 'easy' || rawQ.difficulty === 'hard' ? rawQ.difficulty : 'medium';

    const question: Question = {
      id: generateId('q'),
      topicId: resolvedTopic.id,
      subject,
      questionType: qType,
      content: String(rawQ.content).trim(),
      imageUrl: rawQ.imageUrl ? String(rawQ.imageUrl).trim() : undefined,
      options: cleanOptions,
      correctOptionIndex: correctIdx,
      acceptedAnswers,
      caseSensitive: qType === 'fill_blank' || qType === 'short_answer' ? Boolean(rawQ.caseSensitive) : undefined,
      rubric,
      maxScore,
      difficulty,
      hint: String(rawQ.hint || 'Đọc kỹ dữ kiện đề bài và triển khai từng bước.').trim(),
      explanation: String(rawQ.explanation || 'Xem lại đáp án / barem chấm điểm chuẩn.').trim(),
      createdAt: now,
      updatedAt: now,
    };

    questionsToSave.push(question);
  });

  let examToSave: Exam | null = null;
  if (payload.exam && payload.exam.title && String(payload.exam.title).trim()) {
    const hasMath = questionsToSave.some((q) => q.subject === 'math');
    const hasLit = questionsToSave.some((q) => q.subject === 'literature');
    const inferredSubject = hasMath && hasLit ? 'mixed' : hasLit ? 'literature' : 'math';
    const examSubject =
      payload.exam.subject === 'math' ||
      payload.exam.subject === 'literature' ||
      payload.exam.subject === 'mixed'
        ? payload.exam.subject
        : inferredSubject;

    const examMode: ExamMode =
      payload.exam.examMode === 'real_exam' ? 'real_exam' : 'practice_exam';
    const examType =
      payload.exam.examType === 'scholarship' ? 'scholarship' : 'dgnl';

    examToSave = {
      id: generateId('exam'),
      title: String(payload.exam.title).trim(),
      description: String(
        payload.exam.description ||
          'Đề thi chuẩn cấu trúc kì thi ĐGNL đầu vào & Học bổng Trường THPT FPT Cần Thơ.'
      ).trim(),
      subject: examSubject,
      examType,
      examMode,
      durationMinutes: Math.max(5, Math.min(240, Number(payload.exam.durationMinutes) || 30)),
      maxAttempts:
        payload.exam.maxAttempts !== undefined
          ? Math.max(0, Math.min(100, Number(payload.exam.maxAttempts) || 0))
          : 0,
      passingScore:
        payload.exam.passingScore !== undefined
          ? Math.max(0, Math.min(10, Number(payload.exam.passingScore) || 5))
          : undefined,
      questionIds: questionsToSave.map((q) => q.id),
      embeddedQuestions: questionsToSave,
      isPublished: payload.exam.isPublished !== false,
      createdAt: now,
      updatedAt: now,
    };
  }

  return { topicsToSave, questionsToSave, examToSave };
}
