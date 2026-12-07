import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Calculator,
  CheckCircle2,
  Clock,
  Feather,
  Flame,
  Layers,
  Sparkles,
  Target,
  TrendingUp,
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
import { useAuth } from '../../context/AuthContext';
import { listAttempts, listQuestions, listTopics } from '../../services/dataService';
import type { Attempt, Question, SubjectId, Topic } from '../../types';
import {
  computeDailyProgress,
  computeDifficultyBreakdown,
  computeSubjectBreakdown,
  computeTopicAnalytics,
  getSubjectLabel,
} from '../../utils/analytics';

export const WeaknessPage: React.FC = () => {
  const { user } = useAuth();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const [t, q, a] = await Promise.all([
          listTopics(),
          listQuestions(),
          listAttempts(user.uid),
        ]);
        setTopics(t);
        setQuestions(q);
        setAttempts(a);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  const analytics = useMemo(() => {
    const all = computeTopicAnalytics(topics, questions, attempts);
    const filtered =
      subjectFilter === 'all' ? all : all.filter((x) => x.topic.subject === subjectFilter);
    return filtered.sort((a, b) => b.errorRate - a.errorRate || b.wrongCount - a.wrongCount);
  }, [topics, questions, attempts, subjectFilter]);

  const subjectStats = useMemo(() => computeSubjectBreakdown(attempts), [attempts]);
  const difficultyStats = useMemo(
    () => computeDifficultyBreakdown(questions, attempts),
    [questions, attempts]
  );
  const dailyTrend = useMemo(() => computeDailyProgress(attempts, 10), [attempts]);

  const totalQuestionsAnswered = useMemo(
    () => attempts.reduce((sum, a) => sum + a.totalCount, 0),
    [attempts]
  );
  const totalSeconds = useMemo(
    () => attempts.reduce((sum, a) => sum + a.durationSeconds, 0),
    [attempts]
  );
  const avgSecPerQuestion =
    totalQuestionsAnswered > 0 ? Math.round(totalSeconds / totalQuestionsAnswered) : 0;

  const mathStat = subjectStats.find((s) => s.subject === 'math');
  const litStat = subjectStats.find((s) => s.subject === 'literature');

  const chartData = useMemo(
    () =>
      analytics.map((item) => ({
        name: item.topic.code,
        'Tỷ lệ sai (%)': item.errorRate,
        'Tỷ lệ đúng (%)': item.accuracyRate,
      })),
    [analytics]
  );

  const difficultyChartData = useMemo(
    () =>
      difficultyStats.map((d) => ({
        name: d.label,
        'Độ chính xác (%)': d.accuracyRate,
        'Số lượt': d.totalAnswered,
      })),
    [difficultyStats]
  );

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
            Phân tích năng lực &amp; <span className="italic text-[#FF6E00]">Dạng bài cần cải thiện</span>
          </h1>
          <p className="mt-1 text-sm text-[#526581]">
            Đánh giá chi tiết theo môn học, mức độ tư duy, tiến độ theo ngày và tỷ lệ sai từng chuyên đề.
          </p>
        </div>

        <div className="inline-flex shrink-0 rounded-xl border border-[#DCE5F0] bg-white p-1">
          {(['all', 'math', 'literature'] as const).map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSubjectFilter(subj)}
              className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                subjectFilter === subj
                  ? 'bg-[#FF6E00] text-white'
                  : 'text-[#526581] hover:text-[#0E1E36]'
              }`}
            >
              {subj === 'all' ? 'Tất cả môn' : getSubjectLabel(subj)}
            </button>
          ))}
        </div>
      </div>

      {/* Summary KPI Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#526581]">Toán học</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF4EB] text-[#FF6E00]">
              <Calculator className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-extrabold text-[#0E1E36]">
            {mathStat?.accuracyRate || 0}%
          </p>
          <p className="mt-1 text-xs text-[#526581]">
            Đúng {mathStat?.correctCount || 0}/{mathStat?.totalAnswered || 0} câu Toán
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#526581]">Ngữ Văn</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF5FC] text-[#0057B8]">
              <Feather className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-extrabold text-[#0E1E36]">
            {litStat?.accuracyRate || 0}%
          </p>
          <p className="mt-1 text-xs text-[#526581]">
            Đúng {litStat?.correctCount || 0}/{litStat?.totalAnswered || 0} câu Ngữ Văn
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#526581]">Tốc độ làm bài</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-extrabold text-[#0E1E36]">
            {avgSecPerQuestion}s / câu
          </p>
          <p className="mt-1 text-xs text-[#526581]">
            Trung bình trên {totalQuestionsAnswered} câu đã làm
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#526581]">Dạng yếu cần lưu ý</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-extrabold text-[#0E1E36]">
            {analytics.filter((a) => a.totalAnswered > 0 && a.errorRate >= 35).length}
          </p>
          <p className="mt-1 text-xs text-[#526581]">Dạng có tỷ lệ làm sai từ 35% trở lên</p>
        </div>
      </section>

      {/* Two Charts Row: Trend & Difficulty */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#0057B8]" />
            <h2 className="font-display text-base font-bold text-[#0E1E36]">
              Xu hướng tỷ lệ làm đúng qua các ngày (%)
            </h2>
          </div>

          {dailyTrend.length === 0 ? (
            <p className="rounded-xl bg-[#F6F9FC] p-6 text-center text-xs text-[#526581]">
              Chưa đủ dữ liệu theo ngày. Hãy luyện tập để theo dõi biểu đồ tiến bộ.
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
              Hiệu suất theo Mức độ câu hỏi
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
                <Bar dataKey="Độ chính xác (%)" fill="#FF6E00" radius={[6, 6, 0, 0]} />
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
            Biểu đồ tỷ lệ làm sai &amp; làm đúng theo từng dạng bài (%)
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
              <Bar dataKey="Tỷ lệ sai (%)" fill="#FF6E00" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Tỷ lệ đúng (%)" fill="#0057B8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Detailed Topic Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {analytics.map((item) => {
          const isWeak = item.totalAnswered > 0 && item.errorRate >= 35;
          const isStrong = item.totalAnswered > 0 && item.errorRate < 35;

          return (
            <div
              key={item.topic.id}
              className={`rounded-2xl border bg-white p-5 shadow-2xs transition ${
                isWeak ? 'border-rose-200' : 'border-[#DCE5F0]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-[#F6F9FC] px-2 py-0.5 text-[11px] font-bold text-[#0E1E36] border border-[#DCE5F0]">
                      {item.topic.code}
                    </span>
                    <span className="text-xs font-semibold text-[#526581]">
                      {getSubjectLabel(item.topic.subject)}
                    </span>
                    {item.topic.priorityBoost && (
                      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-[#FFF4EB] px-2 py-0.5 text-[11px] font-bold text-[#D95B00] border border-[#FFD6B3]">
                        <Flame className="h-3 w-3" />
                        Ưu tiên ôn tập
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-[#0E1E36]">
                    {item.topic.name}
                  </h3>
                </div>

                {isWeak ? (
                  <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Cần cải thiện
                  </span>
                ) : isStrong ? (
                  <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Vững kiến thức
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-[#F6F9FC] px-2.5 py-1 text-xs font-semibold text-[#526581]">
                    <Target className="h-3.5 w-3.5" />
                    Chưa làm
                  </span>
                )}
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[#526581]">{item.topic.description}</p>

              <div className="mt-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#42546E]">
                    Đã làm: {item.totalAnswered} lượt ({item.correctCount} đúng, {item.wrongCount} sai)
                  </span>
                  <span className={isWeak ? 'text-rose-600' : 'text-[#0057B8]'}>
                    {item.totalAnswered > 0 ? `Chính xác ${item.accuracyRate}%` : '0%'}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF3F8]">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isWeak ? 'bg-rose-500' : 'bg-brand-blue-gradient'
                    }`}
                    style={{ width: `${item.totalAnswered > 0 ? item.accuracyRate : 0}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#EEF3F8] pt-3">
                <span className="text-[11px] font-medium text-[#7B8CA5]">
                  Ngân hàng: {item.questionCount} câu hỏi
                </span>
                <Link
                  to={`/student/practice?topic=${item.topic.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-orange-gradient px-3.5 py-2 text-xs font-bold text-white transition hover:brightness-105"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Ôn tập dạng này
                </Link>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
