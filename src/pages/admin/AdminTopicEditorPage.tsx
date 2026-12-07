import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { generateId, listTopics, saveTopic } from '../../services/dataService';
import type { SubjectId, Topic } from '../../types';

export const AdminTopicEditorPage: React.FC = () => {
  const { topicId } = useParams<{ topicId: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(topicId);

  const [existingTopics, setExistingTopics] = useState<Topic[]>([]);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState<SubjectId>('math');
  const [priorityBoost, setPriorityBoost] = useState(false);
  const [order, setOrder] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const list = await listTopics();
        setExistingTopics(list);
        if (topicId) {
          const found = list.find((t) => t.id === topicId);
          if (found) {
            setEditingTopic(found);
            setCode(found.code);
            setName(found.name);
            setDescription(found.description);
            setSubject(found.subject);
            setPriorityBoost(found.priorityBoost);
            setOrder(found.order);
          }
        } else {
          setOrder(list.length + 1);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [topicId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const item: Topic = editingTopic
        ? {
            ...editingTopic,
            code: code.trim().toUpperCase(),
            name: name.trim(),
            description: description.trim(),
            subject,
            targetExam: 'both',
            priorityBoost,
            order: Number(order) || existingTopics.length + 1,
            updatedAt: now,
          }
        : {
            id: generateId('topic'),
            code: code.trim().toUpperCase(),
            name: name.trim(),
            description: description.trim(),
            subject,
            targetExam: 'both',
            priorityBoost,
            order: Number(order) || existingTopics.length + 1,
            createdAt: now,
            updatedAt: now,
          };

      await saveTopic(item);
      navigate('/admin/topics');
    } finally {
      setSaving(false);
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
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/topics"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#526581] hover:text-[#FF6E00]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại danh sách dạng bài
          </Link>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-[#0E1E36]">
            {isEdit ? 'Chỉnh sửa Dạng / Chủ đề' : 'Tạo Dạng / Chủ đề mới'}
          </h1>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-[#DCE5F0] bg-white p-6 shadow-2xs space-y-5"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">Mã dạng bài</label>
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="VD: TOAN-01"
              className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3.5 py-2.5 text-xs text-[#0E1E36] outline-none focus:border-[#FF6E00] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">Môn học</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value as SubjectId)}
              className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3.5 py-2.5 text-xs text-[#0E1E36] outline-none focus:border-[#FF6E00] focus:bg-white"
            >
              <option value="math">Toán học</option>
              <option value="literature">Ngữ Văn</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">Thứ tự hiển thị</label>
            <input
              type="number"
              min={1}
              value={order}
              onChange={(e) => setOrder(Number(e.target.value))}
              className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3.5 py-2.5 text-xs text-[#0E1E36] outline-none focus:border-[#FF6E00] focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">Tên dạng / chủ đề</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="VD: Tư duy Logic & Quy luật dãy số"
            className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3.5 py-2.5 text-xs text-[#0E1E36] outline-none focus:border-[#FF6E00] focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-[#0E1E36]">Mô tả chuyên đề</label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mô tả nội dung trọng tâm, kỹ năng cần đạt..."
            className="w-full rounded-xl border border-[#DCE5F0] bg-[#F8FAFD] px-3.5 py-2.5 text-xs text-[#0E1E36] outline-none focus:border-[#FF6E00] focus:bg-white"
          />
        </div>

        <label className="flex items-center gap-2.5 rounded-xl border border-[#DCE5F0] bg-[#F6F9FC] p-3.5 text-xs font-semibold text-[#0E1E36] cursor-pointer">
          <input
            type="checkbox"
            checked={priorityBoost}
            onChange={(e) => setPriorityBoost(e.target.checked)}
            className="h-4 w-4 rounded border-[#C5D1E0] text-[#FF6E00]"
          />
          Đẩy mạnh ôn tập ưu tiên (hiển thị nổi bật cho toàn bộ học sinh)
        </label>

        <div className="flex justify-end gap-2.5 border-t border-[#EEF3F8] pt-4">
          <Link
            to="/admin/topics"
            className="rounded-xl border border-[#DCE5F0] px-4 py-2.5 text-xs font-bold text-[#42546E] hover:bg-slate-50"
          >
            Hủy
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-orange-gradient px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:brightness-105 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Đang lưu...' : 'Lưu dạng bài'}
          </button>
        </div>
      </form>
    </div>
  );
};
