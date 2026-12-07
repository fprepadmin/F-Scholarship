import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Building2,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Feather,
  Flame,
  Layers,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RichContent } from '../../components/common/RichContent';
import {
  listAttempts,
  listExams,
  listQuestions,
  listTopics,
  listUsers,
  saveTopic,
} from '../../services/dataService';
import type { Attempt, Exam, Question, Topic, UserProfile } from '../../types';
import {
  computeDailyProgress,
  computeDifficultyBreakdown,
  computeSchoolSummaries,
  computeSubjectBreakdown,
  computeTopicAnalytics,
  getSubjectLabel,
} from '../../utils/analytics';

export const AdminAnalyticsPage: React.FC = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const loadAll = async () => {
      setLoadError(null);
      try {
        const [u, t, q, e, a] = await Promise.all([
          listUsers(),
          listTopics(),
          listQuestions(),
          listExams(false),
          listAttempts(),
        ]);
        setUsers(u);
        setTopics(t);
        setQuestions(q);
        setExams(e);
        setAttempts(a);
      } catch (err) {
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Không thể tải dữ liệu hệ thống. Vui lòng kiểm tra lại kết nối và quyền truy cập.'
        );
      } finally {
        setLoading(false);
      }
    };
    loadAll();
  }, []);

  const allTrackedQuestions = useMemo(() => {
    const map = new Map<string, Question>();
    for (const q of questions) map.set(q.id, q);
    for (const ex of exams) {
      for (const eq of ex.embeddedQuestions || []) {
        map.set(eq.id, eq);
      }
    }
    return Array.from(map.values());
  }, [questions, exams]);

  const topicAnalytics = useMemo(() => {
    return computeTopicAnalytics(topics, allTrackedQuestions, attempts).sort(
      (a, b) => b.errorRate - a.errorRate || b.wrongCount - a.wrongCount
    );
  }, [topics, allTrackedQuestions, attempts]);

  const subjectBreakdown = useMemo(() => computeSubjectBreakdown(attempts), [attempts]);
  const difficultyBreakdown = useMemo(
    () => computeDifficultyBreakdown(allTrackedQuestions, attempts),
    [allTrackedQuestions, attempts]
  );
  const dailyTrend = useMemo(() => computeDailyProgress(attempts, 12), [attempts]);
  const schoolSummaries = useMemo(
    () => computeSchoolSummaries(users, attempts),
    [users, attempts]
  );

  const topMissedQuestions = useMemo(() => {
    const qStats = new Map<string, { total: number; wrong: number }>();
    for (const att of attempts) {
      for (const ans of att.answers) {
        const prev = qStats.get(ans.questionId) || { total: 0, wrong: 0 };
        prev.total += 1;
        if (!ans.isCorrect) prev.wrong += 1;
        qStats.set(ans.questionId, prev);
      }
    }
    return allTrackedQuestions
      .map((q) => {
        const s = qStats.get(q.id) || { total: 0, wrong: 0 };
        const errorRate = s.total > 0 ? Math.round((s.wrong / s.total) * 100) : 0;
        return { question: q, total: s.total, wrong: s.wrong, errorRate };
      })
      .filter((x) => x.wrong > 0)
      .sort((a, b) => b.errorRate - a.errorRate || b.wrong - a.wrong)
      .slice(0, 6);
  }, [questions, attempts]);

  const chartData = useMemo(
    () =>
      topicAnalytics.map((item) => ({
        name: item.topic.code,
        'Tỷ lệ làm sai (%)': item.errorRate,
        'Tỷ lệ đúng (%)': item.accuracyRate,
      })),
    [topicAnalytics]
  );

  const difficultyChartData = useMemo(
    () =>
      difficultyBreakdown.map((d) => ({
        name: d.label,
        'Tỷ lệ đúng (%)': d.accuracyRate,
        'Tỷ lệ sai (%)': d.errorRate,
      })),
    [difficultyBreakdown]
  );

  const handleTogglePriority = async (topic: Topic) => {
    setTogglingId(topic.id);
    try {
      const updated: Topic = {
        ...topic,
        priorityBoost: !topic.priorityBoost,
        updatedAt: new Date().toISOString(),
      };
      await saveTopic(updated);
      setTopics((prev) => prev.map((t) => (t.id === topic.id ? updated : t)));
    } finally {
      setTogglingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#FF6E00] border-t-transparent" />
      </div>
    );
  }

  const studentCount = users.filter((u) => u.role === 'student').length;
  const totalAnswers = attempts.reduce((s, a) => s + a.totalCount, 0);
  const totalCorrect = attempts.reduce((s, a) => s + a.correctCount, 0);
  const overallAccuracy = totalAnswers > 0 ? Math.round((totalCorrect / totalAnswers) * 100) : 0;
  const worstTopic = topicAnalytics.find((x) => x.totalAnswered > 0) || topicAnalytics[0];
  const mathStat = subjectBreakdown.find((s) => s.subject === 'math');
  const litStat = subjectBreakdown.find((s) => s.subject === 'literature');

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0E1E36]">
            Phân tích &amp; Đánh giá <span className="italic text-[#FF6E00]">năng lực toàn hệ thống</span>
          </h1>
          <p className="mt-1 text-sm text-[#526581]">
            Theo dõi chi tiết hiệu suất theo môn, mức độ câu hỏi, trường THCS và các dạng thường làm sai.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/questions/new"
            className="rounded-xl border border-[#DCE5F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0E1E36] hover:border-[#0057B8] hover:text-[#0057B8]"
          >
            + Thêm câu hỏi
          </Link>
          <Link
            to="/admin/exams/import-json"
            className="rounded-xl bg-brand-orange-gradient px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:brightness-105"
          >
            Nhập đề JSON
          </Link>
        </div>
      </div>

      {loadError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
          {loadError}
        </div>
      )}

      {/* KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#526581]">Học sinh tham gia</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF5FC] text-[#0057B8]">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-display text-2xl font-extrabold text-[#0E1E36]">{studentCount}</p>
          <p className="mt-1 text-xs text-[#526581]">
            Tổng {users.length} tài khoản • {schoolSummaries.length} trường THCS
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#526581]">Ngân hàng học liệu</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF4EB] text-[#FF6E00]">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-display text-2xl font-extrabold text-[#0E1E36]">
            {questions.length} câu
          </p>
          <p className="mt-1 text-xs text-[#526581]">
            {topics.length} dạng bài • {exams.length} đề ôn tập
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#526581]">Độ chính xác trung bình</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-display text-2xl font-extrabold text-[#0E1E36]">
            {overallAccuracy}%
          </p>
          <p className="mt-1 text-xs text-[#526581]">
            {attempts.length} lượt nộp • {totalAnswers} câu đã trả lời
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-700">Dạng sai nhiều nhất</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
              <TrendingDown className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 truncate font-display text-lg font-extrabold text-[#0E1E36]">
            {worstTopic ? worstTopic.topic.code : 'Chưa có'}
          </p>
          <p className="mt-1 truncate text-xs text-rose-700">
            {worstTopic
              ? `Tỷ lệ sai ${worstTopic.errorRate}% — ${worstTopic.topic.name}`
              : 'Chưa có dữ liệu làm bài'}
          </p>
        </div>
      </section>

      {/* Subject Comparison Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#FFE1C7] bg-gradient-to-br from-[#FFF9F4] to-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-orange-gradient text-white">
                <Calculator className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-base font-extrabold text-[#0E1E36]">Môn Toán học</h2>
                <p className="text-xs text-[#526581]">
                  {questions.filter((q) => q.subject === 'math').length} câu ngân hàng •{' '}
                  {mathStat?.totalAnswered || 0} lượt trả lời
                </p>
              </div>
            </div>
            <span className="font-display text-2xl font-extrabold text-[#FF6E00]">
              {mathStat?.accuracyRate || 0}%
            </span>
          </div>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#FFEAD8]">
            <div
              className="h-full rounded-full bg-brand-orange-gradient"
              style={{ width: `${mathStat?.accuracyRate || 0}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-[#526581]">
            Đúng {mathStat?.correctCount || 0} lượt • Sai {mathStat?.wrongCount || 0} lượt (tỷ lệ
            sai {mathStat?.errorRate || 0}%)
          </p>
        </div>

        <div className="rounded-2xl border border-[#CFE4FA] bg-gradient-to-br from-[#F4F9FF] to-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-blue-gradient text-white">
                <Feather className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-base font-extrabold text-[#0E1E36]">Môn Ngữ Văn</h2>
                <p className="text-xs text-[#526581]">
                  {questions.filter((q) => q.subject === 'literature').length} câu ngân hàng •{' '}
                  {litStat?.totalAnswered || 0} lượt trả lời
                </p>
              </div>
            </div>
            <span className="font-display text-2xl font-extrabold text-[#0057B8]">
              {litStat?.accuracyRate || 0}%
            </span>
          </div>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#DCEAFB]">
            <div
              className="h-full rounded-full bg-brand-blue-gradient"
              style={{ width: `${litStat?.accuracyRate || 0}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-[#526581]">
            Đúng {litStat?.correctCount || 0} lượt • Sai {litStat?.wrongCount || 0} lượt (tỷ lệ sai{' '}
            {litStat?.errorRate || 0}%)
          </p>
        </div>
      </section>

      {/* Trend & Difficulty Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#0057B8]" />
            <h2 className="font-display text-base font-bold text-[#0E1E36]">
              Hoạt động ôn tập &amp; Độ chính xác theo ngày
            </h2>
          </div>
          {dailyTrend.length === 0 ? (
            <p className="rounded-xl bg-[#F6F9FC] p-6 text-center text-xs text-[#526581]">
              Chưa có dữ liệu làm bài theo ngày.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyTrend} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#DCE5F0',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="accuracyRate"
                    name="Tỷ lệ đúng (%)"
                    stroke="#0057B8"
                    fill="#0057B8"
                    fillOpacity={0.14}
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#FF6E00]" />
            <h2 className="font-display text-base font-bold text-[#0E1E36]">
              Phân tích theo Mức độ câu hỏi (%)
            </h2>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={difficultyChartData}
                margin={{ top: 10, right: 12, left: -16, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#DCE5F0',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="Tỷ lệ sai (%)" fill="#FF6E00" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Tỷ lệ đúng (%)" fill="#0057B8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Topic Error Rate Chart */}
      <section className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
        <div className="mb-4 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-[#FF6E00]" />
          <h2 className="font-display text-base font-bold text-[#0E1E36]">
            Tỷ lệ học sinh làm sai theo từng Dạng / Chủ đề (%)
          </h2>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#DCE5F0',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="Tỷ lệ làm sai (%)" fill="#FF6E00" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Tỷ lệ đúng (%)" fill="#0057B8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Priority Boost Table */}
      <section className="rounded-2xl border border-[#DCE5F0] bg-white shadow-2xs overflow-hidden">
        <div className="border-b border-[#EEF3F8] p-5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#FF6E00]" />
            <h2 className="font-display text-base font-bold text-[#0E1E36]">
              Bảng xếp hạng dạng bài cần đẩy mạnh ôn tập
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#526581]">
            Bật chế độ "Đẩy mạnh ôn tập" để hiển thị ưu tiên dạng bài này lên đầu trang của tất cả học sinh.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F6F9FC] text-[#526581] border-b border-[#DCE5F0]">
              <tr>
                <th className="px-5 py-3 font-bold">Mã / Dạng bài</th>
                <th className="px-4 py-3 font-bold">Môn</th>
                <th className="px-4 py-3 font-bold">Lượt làm</th>
                <th className="px-4 py-3 font-bold">Số lượt sai</th>
                <th className="px-4 py-3 font-bold">Tỷ lệ sai</th>
                <th className="px-4 py-3 font-bold">Câu hỏi</th>
                <th className="px-5 py-3 font-bold text-right">Đẩy mạnh ôn tập</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F8]">
              {topicAnalytics.map((item) => (
                <tr key={item.topic.id} className="hover:bg-[#F8FAFD]">
                  <td className="px-5 py-3.5">
                    <span className="font-bold text-[#0E1E36]">{item.topic.code}</span>
                    <p className="text-[#42546E]">{item.topic.name}</p>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-[#42546E]">
                    {getSubjectLabel(item.topic.subject)}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-[#0E1E36]">{item.totalAnswered}</td>
                  <td className="px-4 py-3.5 font-semibold text-rose-600">{item.wrongCount}</td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex rounded-lg px-2 py-0.5 font-bold ${
                        item.errorRate >= 50
                          ? 'bg-rose-50 text-rose-700'
                          : item.errorRate >= 30
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {item.errorRate}%
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <Link
                      to={`/admin/questions?topic=${item.topic.id}`}
                      className="font-bold text-[#0057B8] hover:underline"
                    >
                      {item.questionCount} câu
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      disabled={togglingId === item.topic.id}
                      onClick={() => handleTogglePriority(item.topic)}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        item.topic.priorityBoost
                          ? 'bg-brand-orange-gradient text-white hover:brightness-105'
                          : 'border border-[#DCE5F0] bg-white text-[#42546E] hover:border-[#FF6E00] hover:text-[#FF6E00]'
                      }`}
                    >
                      <Flame className="h-3.5 w-3.5" />
                      {item.topic.priorityBoost ? 'Đang đẩy mạnh' : 'Bật ưu tiên'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* School Breakdown & Most Missed Questions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-5 rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#0057B8]" />
            <h2 className="font-display text-base font-bold text-[#0E1E36]">
              Thống kê theo Trường THCS
            </h2>
          </div>

          {schoolSummaries.length === 0 ? (
            <p className="rounded-xl bg-[#F6F9FC] p-4 text-xs text-[#526581]">
              Chưa có học sinh tham gia từ các trường.
            </p>
          ) : (
            <div className="space-y-2.5">
              {schoolSummaries.map((s) => (
                <div
                  key={s.schoolName}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#EEF3F8] bg-[#F8FAFD] p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#0E1E36]">{s.schoolName}</p>
                    <p className="mt-0.5 text-[11px] text-[#526581]">
                      {s.studentCount} học sinh • {s.attemptsCount} lượt làm bài
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-[#EEF5FC] px-2.5 py-1 text-xs font-bold text-[#0057B8]">
                    {s.accuracyRate}% đúng
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-7 rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-rose-600" />
            <h2 className="font-display text-base font-bold text-[#0E1E36]">
              Câu hỏi học sinh hay làm sai nhất
            </h2>
          </div>

          {topMissedQuestions.length === 0 ? (
            <p className="rounded-xl bg-[#F6F9FC] p-4 text-xs text-[#526581]">
              Chưa có câu hỏi nào bị làm sai.
            </p>
          ) : (
            <div className="space-y-3">
              {topMissedQuestions.map(({ question, total, wrong, errorRate }) => (
                <div
                  key={question.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-bold text-[#FF6E00]">
                      {getSubjectLabel(question.subject)}
                    </span>
                    <div className="mt-0.5 text-xs font-semibold text-[#0E1E36] line-clamp-2">
                      <RichContent content={question.content} inline />
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 border border-rose-200">
                      Sai {wrong}/{total} ({errorRate}%)
                    </span>
                    <Link
                      to={`/admin/questions/${question.id}/edit`}
                      title="Chỉnh sửa câu hỏi"
                      className="rounded-lg border border-[#DCE5F0] bg-white p-1.5 text-[#526581] hover:border-[#FF6E00] hover:text-[#FF6E00]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
