import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Cpu,
  Gauge,
  Infinity as InfinityIcon,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Unlock,
  Users,
  Zap,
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
import {
  DEFAULT_AI_SETTINGS,
  DEFAULT_GROQ_MODEL,
  getVietnamDateKey,
  isAITutorLive,
} from '../../lib/aiTutor';
import {
  emptyAIDailyCounter,
  getAIDailyCounter,
  getAISettings,
  listAIDailyCounters,
  listAIUserQuotas,
  listAllAIUsageLogs,
  listUsers,
  saveAISettings,
  saveAIUserQuota,
} from '../../services/dataService';
import type {
  AIDailyCounter,
  AISettings,
  AIUsageLog,
  AIUsageStatus,
  AIUserQuota,
  UserProfile,
} from '../../types';
import { getSubjectLabel } from '../../utils/analytics';

const STATUS_BADGES: Record<AIUsageStatus, { label: string; className: string }> = {
  success: {
    label: 'Groq thành công',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  fallback: {
    label: 'Dự phòng cục bộ',
    className: 'border-[#CFE4FA] bg-[#EEF5FC] text-[#0057B8]',
  },
  blocked_limit: {
    label: 'Bị tạm khóa',
    className: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  error: {
    label: 'Lỗi API',
    className: 'border-red-200 bg-red-50 text-red-700',
  },
};

function buildDateRangeSeries(counters: AIDailyCounter[], days: number): AIDailyCounter[] {
  const map = new Map(counters.map((c) => [c.dateKey, c]));
  const result: AIDailyCounter[] = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = getVietnamDateKey(d);
    result.push(map.get(key) || emptyAIDailyCounter(key));
  }
  return result;
}

export const AdminAITrafficPage: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [settings, setSettings] = useState<AISettings>(DEFAULT_AI_SETTINGS);
  const [todayCounter, setTodayCounter] = useState<AIDailyCounter>(() => emptyAIDailyCounter());
  const [counters, setCounters] = useState<AIDailyCounter[]>([]);
  const [logs, setLogs] = useState<AIUsageLog[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [quotas, setQuotas] = useState<AIUserQuota[]>([]);

  const [chartDays, setChartDays] = useState<7 | 14 | 30>(14);
  const [studentSearch, setStudentSearch] = useState('');
  const [savingQuotaUid, setSavingQuotaUid] = useState<string | null>(null);

  const [logSearch, setLogSearch] = useState('');
  const [logStatusFilter, setLogStatusFilter] = useState<'all' | AIUsageStatus>('all');
  const [logSubjectFilter, setLogSubjectFilter] = useState<'all' | 'math' | 'literature'>('all');

  const loadData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    setLoadError(null);
    const todayKey = getVietnamDateKey();
    try {
      const [cfg, tCounter, allCounters, allLogs, allUsers, allQuotas] = await Promise.all([
        getAISettings(),
        getAIDailyCounter(todayKey),
        listAIDailyCounters(30).catch(() => [] as AIDailyCounter[]),
        listAllAIUsageLogs(500).catch(() => [] as AIUsageLog[]),
        listUsers().catch(() => [] as UserProfile[]),
        listAIUserQuotas().catch(() => [] as AIUserQuota[]),
      ]);
      setSettings(cfg);
      setTodayCounter(tCounter);
      setCounters(allCounters);
      setLogs(allLogs);
      setUsers(allUsers);
      setQuotas(allQuotas);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Không thể tải dữ liệu lưu lượng AI. Vui lòng thử lại.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(false);
  }, []);

  const todayKey = getVietnamDateKey();

  const todaySummary = useMemo(() => {
    const todayLogs = logs.filter((l) => l.dateKey === todayKey);
    const activeStudents = new Set(todayLogs.map((l) => l.userId)).size;
    const latencies = todayLogs
      .filter((l) => l.status === 'success' && l.latencyMs > 0)
      .map((l) => l.latencyMs);
    const avgLatencyMs =
      latencies.length > 0
        ? Math.round(latencies.reduce((s, v) => s + v, 0) / latencies.length)
        : 0;
    return { activeStudents, avgLatencyMs };
  }, [logs, todayKey]);

  const chartSeries = useMemo(() => {
    return buildDateRangeSeries(counters, chartDays).map((c) => ({
      dateLabel: `${c.dateKey.slice(8, 10)}/${c.dateKey.slice(5, 7)}`,
      dateKey: c.dateKey,
      success: c.successRequests,
      fallback: c.fallbackRequests,
      blockedAndError: c.blockedRequests + c.errorRequests,
      promptTokens: c.promptTokens,
      completionTokens: c.completionTokens,
      totalTokens: c.totalTokens,
    }));
  }, [counters, chartDays]);

  const quotaByUid = useMemo(() => {
    const m = new Map<string, AIUserQuota>();
    for (const q of quotas) m.set(q.uid, q);
    return m;
  }, [quotas]);

  const studentTrafficRows = useMemo(() => {
    const usageByUid = new Map<
      string,
      { todayCount: number; todayTokens: number; totalCount: number; totalTokens: number }
    >();

    for (const l of logs) {
      const cur = usageByUid.get(l.userId) || {
        todayCount: 0,
        todayTokens: 0,
        totalCount: 0,
        totalTokens: 0,
      };
      cur.totalCount += 1;
      cur.totalTokens += l.totalTokens || 0;
      if (l.dateKey === todayKey) {
        if (l.status === 'success' || l.status === 'fallback') {
          cur.todayCount += 1;
        }
        cur.todayTokens += l.totalTokens || 0;
      }
      usageByUid.set(l.userId, cur);
    }

    const q = studentSearch.trim().toLowerCase();
    return users
      .filter((u) => u.role === 'student')
      .map((u) => ({
        user: u,
        usage: usageByUid.get(u.uid) || {
          todayCount: 0,
          todayTokens: 0,
          totalCount: 0,
          totalTokens: 0,
        },
        quota: quotaByUid.get(u.uid) || null,
      }))
      .filter((row) => {
        if (!q) return true;
        return (
          row.user.fullName.toLowerCase().includes(q) ||
          row.user.email.toLowerCase().includes(q) ||
          row.user.className.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          b.usage.todayCount - a.usage.todayCount ||
          b.usage.totalTokens - a.usage.totalTokens ||
          b.usage.totalCount - a.usage.totalCount
      );
  }, [users, logs, quotaByUid, studentSearch, todayKey]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return logs.filter((l) => {
      if (logStatusFilter !== 'all' && l.status !== logStatusFilter) return false;
      if (logSubjectFilter !== 'all' && l.subject !== logSubjectFilter) return false;
      if (!q) return true;
      return (
        l.userName.toLowerCase().includes(q) ||
        l.userEmail.toLowerCase().includes(q) ||
        l.model.toLowerCase().includes(q) ||
        (l.errorMessage || '').toLowerCase().includes(q)
      );
    });
  }, [logs, logSearch, logStatusFilter, logSubjectFilter]);

  const handleToggleMasterSwitch = async () => {
    setStatusNotice(null);
    const next: AISettings = {
      ...settings,
      model: DEFAULT_GROQ_MODEL,
      enabled: !settings.enabled,
      updatedAt: new Date().toISOString(),
      updatedBy: user?.email || user?.uid || 'admin',
    };
    setSettings(next);
    try {
      await saveAISettings(next);
      setStatusNotice(
        next.enabled
          ? 'Đã bật Trợ lý AI & Chấm tự luận toàn hệ thống (không giới hạn lượt).'
          : 'Đã tạm tắt Trợ lý AI toàn hệ thống.'
      );
    } catch (err) {
      setSettings(settings);
      setLoadError(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái AI.');
    }
  };

  const handleToggleUserBlock = async (uid: string, nextBlocked: boolean) => {
    setSavingQuotaUid(uid);
    try {
      const payload: AIUserQuota = {
        uid,
        isBlocked: nextBlocked,
        dailyRequestLimit: null,
        updatedAt: new Date().toISOString(),
      };
      await saveAIUserQuota(payload);
      setQuotas((prev) => [...prev.filter((q) => q.uid !== uid), payload]);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Không thể cập nhật trạng thái AI của học sinh.'
      );
    } finally {
      setSavingQuotaUid(null);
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
      {/* Header & Provider Banner */}
      <div className="flex flex-col gap-4 rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CFE4FA] bg-[#EEF5FC] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0057B8]">
              <Cpu className="h-3.5 w-3.5" />
              Groq • {DEFAULT_GROQ_MODEL}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
              <InfinityIcon className="h-3.5 w-3.5" />
              Không giới hạn lượt &amp; token
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${
                isAITutorLive
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              {isAITutorLive
                ? 'API Groq trực tiếp đang hoạt động'
                : 'Chưa cấu hình VITE_GROQ_API_KEY (chạy chế độ dự phòng)'}
            </span>
          </div>

          <h1 className="font-display text-2xl font-extrabold text-[#0E1E36]">
            Giám sát lưu lượng sử dụng AI
          </h1>
          <p className="text-sm text-[#526581]">
            Theo dõi lưu lượng gọi mô hình <strong>{DEFAULT_GROQ_MODEL}</strong> trên Groq cho trợ
            lý gợi ý và chấm điểm tự luận Ngữ Văn (chế độ không giới hạn lưu lượng).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-4 py-2.5 text-xs font-bold text-[#0E1E36] transition hover:border-[#0057B8] hover:bg-white disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Làm mới
          </button>

          <button
            type="button"
            onClick={handleToggleMasterSwitch}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-xs transition ${
              settings.enabled
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            {settings.enabled ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                AI đang bật
              </>
            ) : (
              <>
                <Ban className="h-4 w-4" />
                AI đang tạm tắt
              </>
            )}
          </button>
        </div>
      </div>

      {statusNotice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {statusNotice}
        </div>
      )}

      {loadError && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="font-bold">Cảnh báo dữ liệu</p>
            <p className="mt-0.5 text-xs">{loadError}</p>
          </div>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7B8CA5]">
              Lượt gọi AI hôm nay
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF5FC] text-[#0057B8]">
              <Activity className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-extrabold text-[#0E1E36]">
            {todayCounter.totalRequests.toLocaleString('vi-VN')}
          </p>
          <p className="text-[11px] font-medium text-[#526581]">
            Không giới hạn lượt/ngày ({todayKey})
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7B8CA5]">
              Token tiêu thụ hôm nay
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF4EB] text-[#FF6E00]">
              <Gauge className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-extrabold text-[#0E1E36]">
            {todayCounter.totalTokens.toLocaleString('vi-VN')}
          </p>
          <p className="text-[11px] font-medium text-[#526581]">
            Prompt: {todayCounter.promptTokens.toLocaleString('vi-VN')} • Output:{' '}
            {todayCounter.completionTokens.toLocaleString('vi-VN')}
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7B8CA5]">
              Trạng thái &amp; Độ trễ
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-xs">
            <div className="rounded-lg bg-emerald-50 px-2.5 py-1.5 font-semibold text-emerald-700">
              Groq OK: <strong>{todayCounter.successRequests}</strong>
            </div>
            <div className="rounded-lg bg-[#EEF5FC] px-2.5 py-1.5 font-semibold text-[#0057B8]">
              Dự phòng: <strong>{todayCounter.fallbackRequests}</strong>
            </div>
            <div className="rounded-lg bg-amber-50 px-2.5 py-1.5 font-semibold text-amber-800">
              Tạm khóa: <strong>{todayCounter.blockedRequests}</strong>
            </div>
            <div className="rounded-lg bg-red-50 px-2.5 py-1.5 font-semibold text-red-700">
              Lỗi API: <strong>{todayCounter.errorRequests}</strong>
            </div>
          </div>
          <p className="text-[11px] font-medium text-[#526581]">
            Độ trễ trung bình: <strong>{todaySummary.avgLatencyMs} ms</strong>
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7B8CA5]">
              Người dùng AI hôm nay
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-[#0E1E36]">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-extrabold text-[#0E1E36]">
            {todaySummary.activeStudents}
            <span className="ml-1.5 text-xs font-semibold text-[#7B8CA5]">học sinh</span>
          </p>
          <p className="text-[11px] font-medium text-[#526581]">
            Tổng bản ghi nhật ký gần nhất: <strong>{logs.length}</strong>
          </p>
        </div>
      </div>

      {/* Traffic & Token Charts */}
      <div className="rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-2xs space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#0E1E36]">
              Biểu đồ lưu lượng AI theo ngày
            </h2>
            <p className="text-xs text-[#526581]">
              Thống kê số lượt gọi và tổng token sử dụng của toàn hệ thống
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-[#DCE5F0] bg-[#F6F9FC] p-1">
            {([7, 14, 30] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setChartDays(days)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  chartDays === days
                    ? 'bg-white text-[#0057B8] shadow-2xs'
                    : 'text-[#526581] hover:text-[#0E1E36]'
                }`}
              >
                {days} ngày
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#7B8CA5]">
              Lượt gọi theo trạng thái
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF3F8" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#526581' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#526581' }} />
                  <Tooltip />
                  <Bar dataKey="success" name="Groq thành công" stackId="a" fill="#10B981" />
                  <Bar dataKey="fallback" name="Dự phòng cục bộ" stackId="a" fill="#0057B8" />
                  <Bar
                    dataKey="blockedAndError"
                    name="Tạm khóa / Lỗi"
                    stackId="a"
                    fill="#F59E0B"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#7B8CA5]">
              Token tiêu thụ theo ngày
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF3F8" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#526581' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#526581' }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="promptTokens"
                    name="Prompt tokens"
                    stackId="1"
                    stroke="#0057B8"
                    fill="#CFE4FA"
                  />
                  <Area
                    type="monotone"
                    dataKey="completionTokens"
                    name="Completion tokens"
                    stackId="1"
                    stroke="#FF6E00"
                    fill="#FFD6B3"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Per-Student AI Usage Table */}
      <div className="rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-2xs space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#0E1E36]">
              Mức sử dụng AI theo Học sinh
            </h2>
            <p className="text-xs text-[#526581]">
              Tất cả học sinh mặc định dùng không giới hạn; quản trị viên có thể tạm khóa quyền AI
              nếu cần.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8CA5]" />
            <input
              type="text"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              placeholder="Tìm tên, email hoặc lớp..."
              className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] py-2 pl-9 pr-3 text-xs text-[#0E1E36] outline-none focus:border-[#0057B8] focus:bg-white"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EEF3F8] text-[11px] font-bold uppercase tracking-wider text-[#7B8CA5]">
                <th className="py-3 pr-3">Học sinh</th>
                <th className="px-3 py-3">Lượt hôm nay</th>
                <th className="px-3 py-3">Tổng token</th>
                <th className="px-3 py-3">Trạng thái AI</th>
                <th className="py-3 pl-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F8]">
              {studentTrafficRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-[#7B8CA5]">
                    Chưa có học sinh nào khớp từ khóa tìm kiếm.
                  </td>
                </tr>
              ) : (
                studentTrafficRows.slice(0, 30).map(({ user: stu, usage, quota }) => {
                  const isBlocked = Boolean(quota?.isBlocked);
                  const isSaving = savingQuotaUid === stu.uid;

                  return (
                    <tr key={stu.uid} className="hover:bg-[#F8FAFD]">
                      <td className="py-3 pr-3">
                        <p className="font-bold text-[#0E1E36]">
                          {stu.fullName || 'Chưa cập nhật tên'}
                        </p>
                        <p className="text-[11px] text-[#526581]">
                          {stu.email} {stu.className ? `• ${stu.className}` : ''}
                        </p>
                      </td>
                      <td className="px-3 py-3 font-semibold text-[#0E1E36]">
                        {usage.todayCount} lượt
                        <p className="text-[11px] font-normal text-[#7B8CA5]">
                          {usage.todayTokens.toLocaleString('vi-VN')} token hôm nay
                        </p>
                      </td>
                      <td className="px-3 py-3 font-semibold text-[#42546E]">
                        {usage.totalTokens.toLocaleString('vi-VN')}
                        <p className="text-[11px] font-normal text-[#7B8CA5]">
                          ({usage.totalCount} lượt tổng)
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        {isBlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
                            <ShieldAlert className="h-3 w-3" />
                            Đang khóa
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                            <Sparkles className="h-3 w-3" />
                            Không giới hạn
                          </span>
                        )}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleToggleUserBlock(stu.uid, !isBlocked)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition disabled:opacity-50 ${
                            isBlocked
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                          }`}
                        >
                          {isBlocked ? (
                            <>
                              <Unlock className="h-3 w-3" />
                              Mở khóa
                            </>
                          ) : (
                            <>
                              <Ban className="h-3 w-3" />
                              Khóa AI
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed AI Usage Logs */}
      <div className="rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-2xs space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#0E1E36]">
              Nhật ký lưu lượng AI gần đây
            </h2>
            <p className="text-xs text-[#526581]">
              Hiển thị tối đa 500 bản ghi mới nhất kèm token, độ trễ và model thực thi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8CA5]" />
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Lọc theo tên, email, model..."
                className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] py-2 pl-9 pr-3 text-xs text-[#0E1E36] outline-none focus:border-[#0057B8] focus:bg-white"
              />
            </div>

            <select
              value={logStatusFilter}
              onChange={(e) => setLogStatusFilter(e.target.value as 'all' | AIUsageStatus)}
              className="rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-2 text-xs font-semibold text-[#0E1E36] outline-none focus:border-[#0057B8]"
            >
              <option value="all">Mọi trạng thái</option>
              <option value="success">Groq thành công</option>
              <option value="fallback">Dự phòng cục bộ</option>
              <option value="blocked_limit">Bị tạm khóa</option>
              <option value="error">Lỗi API</option>
            </select>

            <select
              value={logSubjectFilter}
              onChange={(e) =>
                setLogSubjectFilter(e.target.value as 'all' | 'math' | 'literature')
              }
              className="rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3 py-2 text-xs font-semibold text-[#0E1E36] outline-none focus:border-[#0057B8]"
            >
              <option value="all">Cả 2 môn</option>
              <option value="math">Toán tư duy</option>
              <option value="literature">Ngữ Văn</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EEF3F8] text-[11px] font-bold uppercase tracking-wider text-[#7B8CA5]">
                <th className="py-3 pr-3">Thời gian</th>
                <th className="px-3 py-3">Học sinh</th>
                <th className="px-3 py-3">Môn</th>
                <th className="px-3 py-3">Model</th>
                <th className="px-3 py-3">Tokens (In / Out / Tổng)</th>
                <th className="px-3 py-3">Độ trễ</th>
                <th className="py-3 pl-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F8]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-[#7B8CA5]">
                    Chưa có nhật ký lưu lượng AI nào phù hợp bộ lọc.
                  </td>
                </tr>
              ) : (
                filteredLogs.slice(0, 80).map((log) => {
                  const badge = STATUS_BADGES[log.status];
                  return (
                    <tr key={log.id} className="hover:bg-[#F8FAFD]">
                      <td className="whitespace-nowrap py-3 pr-3 font-medium text-[#526581]">
                        {new Date(log.createdAt).toLocaleString('vi-VN')}
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-bold text-[#0E1E36]">{log.userName}</p>
                        <p className="text-[11px] text-[#7B8CA5]">{log.userEmail}</p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-semibold text-[#0E1E36]">
                        {getSubjectLabel(log.subject)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-[11px] font-semibold text-[#0057B8]">
                        {log.model}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-medium text-[#0E1E36]">
                        {log.promptTokens} / {log.completionTokens} /{' '}
                        <strong>{log.totalTokens}</strong>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-semibold text-[#42546E]">
                        {log.latencyMs} ms
                      </td>
                      <td className="py-3 pl-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        {log.errorMessage && (
                          <p className="mt-1 max-w-xs truncate text-[11px] text-[#7B8CA5]">
                            {log.errorMessage}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
