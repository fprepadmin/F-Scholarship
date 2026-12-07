import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Clock,
  Feather,
  Flame,
  Sparkles,
  Target,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { listAttempts, listExams, listQuestions, listTopics } from '../../services/dataService';
import type { Attempt, Exam, Question, Topic } from '../../types';
import { computeTopicAnalytics, formatShortDate, getSubjectLabel } from '../../utils/analytics';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const [t, q, e, a] = await Promise.all([
          listTopics(),
          listQuestions(),
          listExams(true),
          listAttempts(user.uid),
        ]);
        setTopics(t);
        setQuestions(q);
        setExams(e);
        setAttempts(a);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  const analytics = useMemo(
    () => computeTopicAnalytics(topics, questions, attempts),
    [topics, questions, attempts]
  );

  const totalAnswered = useMemo(
    () => attempts.reduce((sum, a) => sum + a.totalCount, 0),
    [attempts]
  );
  const totalCorrect = useMemo(
    () => attempts.reduce((sum, a) => sum + a.correctCount, 0),
    [attempts]
  );
  const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
  const examAttemptsCount = attempts.filter(
    (a) => a.mode === 'exam' || a.mode === 'real_exam'
  ).length;

  const weakOrBoostedTopics = useMemo(() => {
    return [...analytics]
      .filter((item) => item.errorRate >= 35 || item.topic.priorityBoost)
      .sort((a, b) => b.errorRate - a.errorRate || Number(b.topic.priorityBoost) - Number(a.topic.priorityBoost))
      .slice(0, 4);
  }, [analytics]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-orange-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="rounded-3xl border border-[#FFD6B3] bg-gradient-to-r from-[#FFF6EE] via-white to-[#EEF5FC] p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#D95B00] border border-[#FFD6B3]">
              <Award className="h-3.5 w-3.5 text-[#FF6E00]" />
              Mục tiêu: ĐGNL & Học bổng THPT FPT Cần Thơ
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-extrabold text-[#0E1E36]">
              Xin chào, <span className="italic text-[#FF6E00]">{user?.fullName || 'Học sinh'}</span>
            </h1>
            <p className="mt-1 text-sm text-[#526581]">
              {user?.className} • {user?.schoolName} — Sẵn sàng chinh phục Toán tư duy và Ngữ Văn hôm nay.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/student/practice"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-orange-gradient px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-orange-200 transition hover:brightness-105"
            >
              <Sparkles className="h-4 w-4" />
              Bắt đầu luyện tập
            </Link>
            <Link
              to="/student/exams"
              className="inline-flex items-center gap-2 rounded-xl border border-[#DCE5F0] bg-white px-4 py-2.5 text-sm font-bold text-[#0E1E36] transition hover:border-[#0057B8] hover:text-[#0057B8]"
            >
              <ClipboardList className="h-4 w-4 text-[#0057B8]" />
              Làm đề thi thử ({exams.length})
            </Link>
          </div>
        </div>
      </section>

      {/* Metric Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Câu hỏi đã luyện</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">{totalAnswered}</p>
          <p className="mt-1 text-xs text-slate-500">Trên tổng số {questions.length} câu ngân hàng</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Tỷ lệ làm đúng</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">{accuracy}%</p>
          <p className="mt-1 text-xs text-slate-500">
            {totalCorrect} câu chính xác / {totalAnswered} lượt trả lời
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Đề thi đã hoàn thành</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <ClipboardList className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">{examAttemptsCount}</p>
          <p className="mt-1 text-xs text-slate-500">{exams.length} đề ôn tập đang mở</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Dạng cần ưu tiên</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Target className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">
            {weakOrBoostedTopics.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Cần tập trung để bứt phá điểm số</p>
        </div>
      </section>

      {/* Two Subjects Quick Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link
          to="/student/practice?subject=math"
          className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-orange-300 hover:shadow-sm"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                <Calculator className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 group-hover:text-orange-600 transition">
                  Môn Toán tư duy & Logic
                </h2>
                <p className="text-xs text-slate-500">
                  {topics.filter((t) => t.subject === 'math').length} dạng bài •{' '}
                  {questions.filter((q) => q.subject === 'math').length} câu hỏi
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-orange-600" />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            Rèn tư duy dãy số, suy luận logic, đại số, tổ hợp xác suất và hình học phẳng theo chuẩn đề ĐGNL & Học bổng THPT FPT.
          </p>
        </Link>

        <Link
          to="/student/practice?subject=literature"
          className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-blue-300 hover:shadow-sm"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Feather className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition">
                  Môn Ngữ Văn & Nghị luận
                </h2>
                <p className="text-xs text-slate-500">
                  {topics.filter((t) => t.subject === 'literature').length} dạng bài •{' '}
                  {questions.filter((q) => q.subject === 'literature').length} câu hỏi
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            Luyện đọc hiểu ngữ liệu mới, nhận diện biện pháp tu từ và cấu trúc lập luận nghị luận xã hội sắc bén.
          </p>
        </Link>
      </section>

      {/* Recommended Weak / Boosted Topics & Recent History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-orange-600" />
              <h2 className="text-base font-bold text-slate-900">Dạng bài cần đẩy mạnh ôn tập</h2>
            </div>
            <Link
              to="/student/weaknesses"
              className="text-xs font-semibold text-orange-600 hover:underline"
            >
              Xem phân tích chi tiết
            </Link>
          </div>

          {weakOrBoostedTopics.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              Bạn chưa có dạng bài yếu nào được ghi nhận. Hãy bắt đầu luyện tập để hệ thống đánh giá năng lực.
            </p>
          ) : (
            <div className="space-y-3">
              {weakOrBoostedTopics.map((item) => (
                <div
                  key={item.topic.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-slate-700 border border-slate-200">
                        {item.topic.code}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {getSubjectLabel(item.topic.subject)}
                      </span>
                      {item.topic.priorityBoost && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700">
                          <Flame className="h-3 w-3" />
                          Trọng tâm đề xuất
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-900">{item.topic.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {item.totalAnswered > 0
                        ? `Tỷ lệ sai: ${item.errorRate}% (${item.wrongCount}/${item.totalAnswered} câu)`
                        : 'Chưa luyện tập — được đề xuất ưu tiên'}
                    </p>
                  </div>
                  <Link
                    to={`/student/practice?topic=${item.topic.id}`}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-white border border-orange-200 px-3 py-2 text-xs font-bold text-orange-700 transition hover:bg-orange-600 hover:text-white"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Ôn tập ngay
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-slate-500" />
              <h2 className="text-base font-bold text-slate-900">Hoạt động gần đây</h2>
            </div>
            <Link
              to="/student/history"
              className="text-xs font-semibold text-orange-600 hover:underline"
            >
              Xem toàn bộ
            </Link>
          </div>

          {attempts.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              Chưa có lịch sử làm bài. Hãy thử làm một đề thi thử hoặc luyện tập theo chủ đề.
            </p>
          ) : (
            <div className="space-y-3">
              {attempts.slice(0, 5).map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {att.mode === 'real_exam'
                        ? `[Thi thực] ${att.examTitle || 'Kì thi'}`
                        : att.mode === 'exam'
                        ? att.examTitle || 'Luyện đề thi thử'
                        : `Luyện tập ${getSubjectLabel(att.subject)}`}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {formatShortDate(att.completedAt)} • Đúng {att.correctCount}/{att.totalCount} câu
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                      att.score >= 7
                        ? 'bg-emerald-50 text-emerald-700'
                        : att.score >= 5
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {att.score.toFixed(1)}đ
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
