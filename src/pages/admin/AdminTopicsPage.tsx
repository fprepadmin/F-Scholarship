import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Flame, FolderPlus, Plus, Search, Trash2 } from 'lucide-react';
import { deleteTopic, listQuestions, listTopics } from '../../services/dataService';
import type { Question, SubjectId, Topic } from '../../types';
import { getSubjectLabel } from '../../utils/analytics';

export const AdminTopicsPage: React.FC = () => {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [t, q] = await Promise.all([listTopics(), listQuestions()]);
        setTopics(t);
        setQuestions(q);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filteredTopics = useMemo(() => {
    const q = search.trim().toLowerCase();
    return topics.filter((t) => {
      if (subjectFilter !== 'all' && t.subject !== subjectFilter) return false;
      if (!q) return true;
      return (
        t.code.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      );
    });
  }, [topics, subjectFilter, search]);

  const handleDelete = async (topicId: string) => {
    await deleteTopic(topicId);
    setTopics((prev) => prev.filter((t) => t.id !== topicId));
    setConfirmDeleteId(null);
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
            Quản lý <span className="italic text-[#FF6E00]">Dạng / Chủ đề</span>
          </h1>
          <p className="mt-1 text-sm text-[#526581]">
            Phân chia cấu trúc chuyên đề cho hai môn Toán học và Ngữ Văn.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/questions/new"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-white px-4 py-2.5 text-xs font-bold text-[#0E1E36] transition hover:border-[#0057B8] hover:text-[#0057B8]"
          >
            <Plus className="h-4 w-4" />
            Thêm câu hỏi
          </Link>
          <Link
            to="/admin/topics/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-orange-gradient px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
          >
            <FolderPlus className="h-4 w-4" />
            Tạo dạng / chủ đề mới
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8CA5]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã hoặc tên dạng bài..."
            className="w-full rounded-xl border border-[#DCE5F0] bg-white py-2.5 pl-10 pr-4 text-xs text-[#0E1E36] outline-none focus:border-[#FF6E00]"
          />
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

      {filteredTopics.length === 0 ? (
        <div className="rounded-3xl border border-[#DCE5F0] bg-white p-10 text-center">
          <FolderPlus className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-bold text-[#0E1E36]">Chưa có dạng bài / chủ đề nào</p>
          <p className="mt-1 text-xs text-[#526581]">
            Tạo dạng bài mới hoặc dùng tính năng Nhập đề bằng JSON trong mục Đề ôn tập.
          </p>
          <Link
            to="/admin/topics/new"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand-orange-gradient px-4 py-2 text-xs font-bold text-white"
          >
            <FolderPlus className="h-4 w-4" />
            Tạo dạng bài đầu tiên
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredTopics.map((topic) => {
            const count = questions.filter((q) => q.topicId === topic.id).length;
            return (
              <div
                key={topic.id}
                className="flex flex-col justify-between rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-[#F6F9FC] px-2 py-0.5 text-[11px] font-bold text-[#0E1E36] border border-[#DCE5F0]">
                        {topic.code}
                      </span>
                      <span className="rounded-md bg-[#EEF5FC] px-2 py-0.5 text-[11px] font-bold text-[#0057B8]">
                        {getSubjectLabel(topic.subject)}
                      </span>
                      {topic.priorityBoost && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#FFF4EB] px-2 py-0.5 text-[11px] font-bold text-[#D95B00]">
                          <Flame className="h-3 w-3" />
                          Ưu tiên
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <Link
                        to={`/admin/topics/${topic.id}/edit`}
                        aria-label="Sửa dạng bài"
                        className="rounded-lg p-1.5 text-[#526581] hover:bg-[#F6F9FC] hover:text-[#FF6E00]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </Link>
                      {confirmDeleteId === topic.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(topic.id)}
                            className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-bold text-white"
                          >
                            Xóa
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-[#DCE5F0] px-2 py-1 text-[11px] font-semibold text-[#526581]"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(topic.id)}
                          aria-label="Xóa dạng bài"
                          className="rounded-lg p-1.5 text-[#526581] hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h2 className="mt-2.5 font-display text-base font-bold text-[#0E1E36]">
                    {topic.name}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#526581]">{topic.description}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#EEF3F8] pt-3">
                  <span className="text-xs font-bold text-[#0E1E36]">{count} câu hỏi</span>
                  <div className="flex gap-3">
                    <Link
                      to={`/admin/questions?topic=${topic.id}`}
                      className="text-xs font-semibold text-[#526581] hover:text-[#0057B8]"
                    >
                      Xem câu hỏi
                    </Link>
                    <Link
                      to={`/admin/questions/new?topic=${topic.id}`}
                      className="text-xs font-bold text-[#FF6E00] hover:underline"
                    >
                      + Thêm câu
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
