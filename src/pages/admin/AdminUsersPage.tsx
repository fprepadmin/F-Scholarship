import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronRight,
  Search,
  Shield,
  ShieldAlert,
  UserCheck,
  UserX,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { listAttempts, listUsers, updateUserFields } from '../../services/dataService';
import type { Attempt, UserProfile, UserRole } from '../../types';
import { formatShortDate } from '../../utils/analytics';

export const AdminUsersPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [loading, setLoading] = useState(true);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [u, a] = await Promise.all([listUsers(), listAttempts()]);
        setUsers(u);
        setAttempts(a);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const attemptStatsByUser = useMemo(() => {
    const map = new Map<string, { count: number; avgScore: number }>();
    const grouped = new Map<string, Attempt[]>();
    for (const a of attempts) {
      const list = grouped.get(a.userId) || [];
      list.push(a);
      grouped.set(a.userId, list);
    }
    for (const [uid, list] of grouped.entries()) {
      const avg = list.reduce((sum, item) => sum + item.score, 0) / list.length;
      map.set(uid, { count: list.length, avgScore: Number(avg.toFixed(1)) });
    }
    return map;
  }, [attempts]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.schoolName.toLowerCase().includes(q) ||
        u.className.toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  const handleToggleActive = async (target: UserProfile) => {
    if (target.uid === currentUser?.uid) return;
    setBusyUid(target.uid);
    try {
      const updated = await updateUserFields(target.uid, { isActive: !target.isActive });
      if (updated) {
        setUsers((prev) => prev.map((u) => (u.uid === target.uid ? updated : u)));
      }
    } finally {
      setBusyUid(null);
    }
  };

  const handleToggleRole = async (target: UserProfile) => {
    if (target.uid === currentUser?.uid) return;
    setBusyUid(target.uid);
    try {
      const nextRole: UserRole = target.role === 'admin' ? 'student' : 'admin';
      const updated = await updateUserFields(target.uid, { role: nextRole });
      if (updated) {
        setUsers((prev) => prev.map((u) => (u.uid === target.uid ? updated : u)));
      }
    } finally {
      setBusyUid(null);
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
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0E1E36]">
            Quản lý <span className="italic text-[#0057B8]">Người dùng</span> tham gia
          </h1>
          <p className="mt-1 text-sm text-[#526581]">
            Theo dõi danh sách học sinh, xem phân tích tiến độ từng em, phân quyền và quản lý trạng thái.
          </p>
        </div>

        <div className="inline-flex shrink-0 rounded-xl border border-[#DCE5F0] bg-white p-1">
          {(['all', 'student', 'admin'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                roleFilter === r
                  ? 'bg-[#FF6E00] text-white'
                  : 'text-[#526581] hover:text-[#0E1E36]'
              }`}
            >
              {r === 'all' ? 'Tất cả' : r === 'student' ? 'Học sinh' : 'Quản trị viên'}
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8CA5]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo họ tên, email, lớp hoặc trường..."
          className="w-full rounded-xl border border-[#DCE5F0] bg-white py-2.5 pl-10 pr-4 text-xs text-[#0E1E36] outline-none focus:border-[#FF6E00]"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#DCE5F0] bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#DCE5F0] bg-[#F6F9FC] text-[#526581]">
              <tr>
                <th className="px-5 py-3.5 font-bold">Học sinh / Email</th>
                <th className="px-4 py-3.5 font-bold">Lớp &amp; Trường</th>
                <th className="px-4 py-3.5 font-bold">Vai trò</th>
                <th className="px-4 py-3.5 font-bold">Luyện tập</th>
                <th className="px-4 py-3.5 font-bold">Trạng thái</th>
                <th className="px-5 py-3.5 font-bold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F8]">
              {filteredUsers.map((u) => {
                const stat = attemptStatsByUser.get(u.uid);
                const isSelf = u.uid === currentUser?.uid;
                return (
                  <tr key={u.uid} className="hover:bg-[#F8FAFD]">
                    <td className="px-5 py-3.5">
                      <Link
                        to={`/admin/users/${u.uid}`}
                        className="font-bold text-[#0E1E36] hover:text-[#FF6E00] transition"
                      >
                        {u.fullName || 'Chưa hoàn tất hồ sơ'}
                      </Link>
                      <p className="text-[11px] text-[#526581]">{u.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#0E1E36]">{u.className || '—'}</p>
                      <p className="text-[11px] text-[#526581]">{u.schoolName || '—'}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-0.5 font-bold ${
                          u.role === 'admin'
                            ? 'bg-violet-50 text-violet-700'
                            : 'bg-[#EEF5FC] text-[#0057B8]'
                        }`}
                      >
                        <Shield className="h-3 w-3" />
                        {u.role === 'admin' ? 'Admin' : 'Học sinh'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {stat ? (
                        <div>
                          <p className="font-bold text-[#0E1E36]">{stat.count} lượt làm bài</p>
                          <p className="text-[11px] text-[#526581]">TB: {stat.avgScore} điểm</p>
                        </div>
                      ) : (
                        <span className="text-[#7B8CA5]">Chưa có lượt làm</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {u.isActive ? (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Hoạt động
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-rose-50 px-2 py-0.5 font-bold text-rose-700">
                          <ShieldAlert className="h-3 w-3" />
                          Tạm khóa
                        </span>
                      )}
                      <p className="mt-0.5 text-[10px] text-[#7B8CA5]">
                        Tham gia: {formatShortDate(u.createdAt)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/admin/users/${u.uid}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5F0] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#0057B8] hover:border-[#0057B8]"
                        >
                          Chi tiết
                          <ChevronRight className="h-3 w-3" />
                        </Link>
                        {!isSelf && (
                          <>
                            <button
                              type="button"
                              disabled={busyUid === u.uid}
                              onClick={() => handleToggleRole(u)}
                              className="whitespace-nowrap rounded-lg border border-[#DCE5F0] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#0E1E36] hover:border-[#FF6E00] hover:text-[#FF6E00]"
                            >
                              {u.role === 'admin' ? 'Đổi Học sinh' : 'Nâng Admin'}
                            </button>
                            <button
                              type="button"
                              disabled={busyUid === u.uid}
                              onClick={() => handleToggleActive(u)}
                              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                                u.isActive
                                  ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                  : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              {u.isActive ? (
                                <>
                                  <UserX className="h-3.5 w-3.5" />
                                  Khóa
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3.5 w-3.5" />
                                  Mở khóa
                                </>
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
