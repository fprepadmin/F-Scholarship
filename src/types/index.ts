export type UserRole = 'admin' | 'student';

export type SubjectId = 'math' | 'literature';
export type ExamSubject = SubjectId | 'mixed';
export type ExamType = 'dgnl' | 'scholarship';
export type TargetExam = ExamType | 'both';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type QuestionType = 'multiple_choice' | 'fill_blank' | 'short_answer' | 'essay';
export type ExamMode = 'practice_exam' | 'real_exam';
export type AttemptMode = 'practice' | 'exam' | 'real_exam';

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  className: string;
  schoolName: string;
  role: UserRole;
  avatarUrl?: string;
  onboardingCompleted: boolean;
  acceptedTermsAt?: string;
  isActive: boolean;
  createdAt: string;
  lastActiveAt: string;
}

export interface Topic {
  id: string;
  subject: SubjectId;
  code: string;
  name: string;
  description: string;
  targetExam: TargetExam;
  priorityBoost: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface Question {
  id: string;
  topicId: string;
  subject: SubjectId;
  questionType?: QuestionType;
  content: string;
  imageUrl?: string;
  options: [string, string, string, string];
  correctOptionIndex: number;
  acceptedAnswers?: string[];
  caseSensitive?: boolean;
  rubric?: string;
  maxScore?: number;
  difficulty: DifficultyLevel;
  explanation: string;
  hint: string;
  createdAt: string;
  updatedAt: string;
}

export interface Exam {
  id: string;
  title: string;
  description: string;
  subject: ExamSubject;
  examType: ExamType;
  examMode?: ExamMode;
  durationMinutes: number;
  maxAttempts?: number;
  passingScore?: number;
  questionIds: string[];
  embeddedQuestions?: Question[];
  coverImageUrl?: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EssayCriterionScore {
  criterion: string;
  earned: number;
  max: number;
  comment: string;
}

export interface AnswerRecord {
  questionId: string;
  topicId: string;
  subject: SubjectId;
  questionType?: QuestionType;
  selectedOptionIndex: number;
  textAnswer?: string;
  isCorrect: boolean;
  earnedScore?: number;
  maxScore?: number;
  aiFeedback?: string;
  criteriaBreakdown?: EssayCriterionScore[];
  gradedBy?: 'auto' | 'ai' | 'fallback';
}

export interface Attempt {
  id: string;
  userId: string;
  mode: AttemptMode;
  examMode?: ExamMode;
  examId?: string;
  examTitle?: string;
  subject: ExamSubject;
  answers: AnswerRecord[];
  score: number;
  totalMaxScore?: number;
  correctCount: number;
  totalCount: number;
  durationSeconds: number;
  completedAt: string;
}

export interface TopicAnalytics {
  topic: Topic;
  totalAnswered: number;
  wrongCount: number;
  correctCount: number;
  errorRate: number;
  accuracyRate: number;
  questionCount: number;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export type AIProvider = 'groq' | 'fallback';
export type AIUsageStatus = 'success' | 'fallback' | 'blocked_limit' | 'error';

export interface AISettings {
  id: 'ai_config';
  enabled: boolean;
  provider: 'groq';
  model: string;
  dailyUserRequestLimit: number;
  dailyUserTokenLimit: number;
  globalDailyRequestLimit: number;
  globalDailyTokenLimit: number;
  cooldownSeconds: number;
  maxOutputTokens: number;
  updatedAt: string;
  updatedBy?: string;
}

export interface AIDailyCounter {
  dateKey: string;
  totalRequests: number;
  successRequests: number;
  fallbackRequests: number;
  blockedRequests: number;
  errorRequests: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  updatedAt: string;
}

export interface AIUserQuota {
  uid: string;
  isBlocked: boolean;
  dailyRequestLimit: number | null;
  note?: string;
  updatedAt: string;
}

export interface AIUsageLog {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  dateKey: string;
  provider: AIProvider;
  model: string;
  questionId: string;
  topicId: string;
  subject: SubjectId;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  latencyMs: number;
  status: AIUsageStatus;
  errorMessage?: string;
  createdAt: string;
}
