import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  GraduationCap,
  Mail,
  User,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getUserProfile, listAttempts, listQuestions, listTopics } from '../../services/dataService';
import type { Attempt, Question, Topic, UserProfile } from '../../types';
import {
  computeSubjectBreakdown,
  computeTopicAnalytics,
  formatDateTime,
  formatDuration,
  formatShortDate,
  getSubjectLabel,
} from '../../utils/analytics';

export const AdminUserDetailPage: React.FC = () => {
  const { uid } = useParams<{ uid: string }>();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) return;
    const load = async () => {
      try {
        const [u, t, q, a] = await Promise.all([
          getUserProfile(uid),
          listTopics(),
          listQuestions(),
          listAttempts(uid),
        ]);
        setProfile(u);
        setTopics(t);
        setQuestions(q);
        setAttempts(a);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [uid]);

  const topicAnalytics = useMemo(
    () =>
      computeTopicAnalytics(topics, questions, attempts).sort(
        (a, b) => b.errorRate - a.errorRate || b.wrongCount - a.wrongCount
      ),
    [topics, questions, attempts]
  );

  const subjectBreakdown = useMemo(() => computeSubjectBreakdown(attempts), [attempts]);

  const chartData = useMemo(
    () =>
      topicAnalytics.map((item) => ({
        name: item.topic.code,
        'Tỷ lệ sai (%)': item.errorRate,
        'Tỷ lệ đúng (%)': item.accuracyRate,
      })),
    [topicAnalytics]
  );

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#FF6E00] border-t-transparent" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-3xl border border-[#DCE5F0] bg-white p-10 text-center space-y-3">
        <p className="text-sm font-bold text-[#0E1E36]">Không tìm thấy tài khoản người dùng</p>
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF6E00] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại danh sách người dùng
        </Link>
      </div>
    );
  }

  const totalAnswered = attempts.reduce((s, a) => s + a.totalCount, 0);
  const totalCorrect = attempts.reduce((s, a) => s + a.correctCount, 0);
  const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#526581] hover:text-[#FF6E00]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại danh sách người dùng
        </Link>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-[#0E1E36]">
          Hồ sơ &amp; Phân tích: <span className="italic text-[#FF6E00]">{profile.fullName || profile.email}</span>
        </h1>
      </div>

      {/* Profile Header Card */}
      <section className="rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-2xs">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#DCE5F0] bg-[#F6F9FC]">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-7 w-7 text-[#7B8CA5]" />
              )}
            </div>
            <div className="space-y-1">
              <p className="font-display text-lg font-extrabold text-[#0E1E36]">
                {profile.fullName || 'Chưa cập nhật họ tên'}
              </p>
              <p className="flex flex-wrap items-center gap-3 text-xs text-[#526581]">
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" />
                  {profile.email}
                </span>
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Lớp {profile.className || '—'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5" />
                  {profile.schoolName || '—'}
                </span>
              </p>
              <p className="text-[11px] text-[#7B8CA5]">
                Tham gia: {formatShortDate(profile.createdAt)} • Hoạt động cuối:{' '}
                {formatDateTime(profile.lastActiveAt)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-2xl border border-[#DCE5F0] bg-[#F6F9FC] px-4 py-2.5 text-center">
              <p className="text-[11px] font-semibold text-[#526581]">Số lượt làm</p>
              <p className="font-display text-xl font-extrabold text-[#0E1E36]">
                {attempts.length}
              </p>
            </div>
            <div className="rounded-2xl border border-[#CFE4FA] bg-[#F3F8FE] px-4 py-2.5 text-center">
              <p className="text-[11px] font-semibold text-[#0057B8]">Độ chính xác</p>
              <p className="font-display text-xl font-extrabold text-[#0057B8]">{accuracy}%</p>
            </div>
            {subjectBreakdown.map((sb) => (
              <div
                key={sb.subject}
                className="rounded-2xl border border-[#DCE5F0] bg-white px-4 py-2.5 text-center"
              >
                <p className="text-[11px] font-semibold text-[#526581]">{sb.label}</p>
                <p className="font-display text-xl font-extrabold text-[#0E1E36]">
                  {sb.accuracyRate}%
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Topic Chart */}
      <section className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
        <div className="mb-4 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-[#FF6E00]" />
          <h2 className="font-display text-base font-bold text-[#0E1E36]">
            Tỷ lệ đúng / sai của học sinh theo từng dạng bài (%)
          </h2>
        </div>
        <div className="h-64 w-full">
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

      {/* Attempt History */}
      <section className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs space-y-3">
        <h2 className="font-display text-base font-bold text-[#0E1E36]">
          Lịch sử làm bài gần đây ({attempts.length})
        </h2>
        {attempts.length === 0 ? (
          <p className="rounded-xl bg-[#F6F9FC] p-4 text-xs text-[#526581]">
            Học sinh này chưa thực hiện lượt làm bài nào.
          </p>
        ) : (
          <div className="space-y-2.5">
            {attempts.map((att) => (
              <div
                key={att.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-[#EEF3F8] bg-[#F8FAFD] p-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-xs font-bold text-[#0E1E36]">
                    {att.mode === 'real_exam'
                      ? `[Thi thực] ${att.examTitle || 'Kì thi'}`
                      : att.mode === 'exam'
                      ? att.examTitle || 'Đề ôn tập'
                      : `Luyện tập ${getSubjectLabel(att.subject)}`}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-2 text-[11px] text-[#526581]">
                    <span>{formatDateTime(att.completedAt)}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDuration(att.durationSeconds)}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                      {att.correctCount}/{att.totalCount} câu đúng
                    </span>
                  </p>
                </div>
                <span className="self-start sm:self-center rounded-lg bg-white border border-[#DCE5F0] px-3 py-1 font-display text-xs font-extrabold text-[#0E1E36]">
                  {att.score.toFixed(1)} điểm
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
