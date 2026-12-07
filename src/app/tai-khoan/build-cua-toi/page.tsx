'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Cpu, Loader2, ExternalLink, Save } from 'lucide-react';

interface SavedBuildRow {
  id: string;
  title: string;
  description?: string | null;
  items: Record<string, any>;
  total_price: number;
  status: string;
  likes_count?: number;
  created_at: string;
}

export default function MyBuildsPage() {
  const router = useRouter();
  const [builds, setBuilds] = useState<SavedBuildRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingDraft, setSavingDraft] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [hasDraft, setHasDraft] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    try {
      const raw = localStorage.getItem('pchub_build_slots');
      if (raw && Object.keys(JSON.parse(raw)).length > 0) {
        setHasDraft(true);
      }
    } catch {}

    async function loadBuilds() {
      try {
        const res = await fetch('/api/account/builds', { cache: 'no-store' });
        const data = await res.json();
        if (active && data.success && Array.isArray(data.builds)) {
          setBuilds(data.builds);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadBuilds();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveCurrentDraft = async () => {
    try {
      const raw = localStorage.getItem('pchub_build_slots');
      if (!raw) return;
      const slotsObj = JSON.parse(raw);
      const entries = Object.entries(slotsObj).filter(([, v]: any) => v?.selected);
      if (entries.length === 0) return;

      const itemsMap: Record<string, any> = {};
      let total = 0;
      for (const [k, v] of entries as Array<[string, any]>) {
        itemsMap[k] = v.selected;
        total += Number(v.selected.price || 0) * Number(v.quantity || 1);
      }

      setSavingDraft(true);
      const res = await fetch('/api/account/builds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `Cấu hình PC (${new Date().toLocaleDateString('vi-VN')})`,
          description: `Lưu từ PC Builder gồm ${entries.length} linh kiện`,
          items: itemsMap,
          total_price: total,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.build) {
        setBuilds((prev) => [data.build, ...prev]);
        setNotice('Đã lưu cấu hình từ PC Builder vào tài khoản của bạn.');
        setTimeout(() => setNotice(''), 4000);
      }
    } finally {
      setSavingDraft(false);
    }
  };

  const handleOpenInBuilder = (b: SavedBuildRow) => {
    const preset = {
      id: b.id,
      title: b.title,
      verifiedCompatible: true,
      replaceCoreSlots: true,
      totalPrice: Number(b.total_price || 0),
      components: b.items || {},
    };
    try {
      localStorage.setItem('pchub_pending_ai_preset', JSON.stringify(preset));
    } catch {}
    router.push('/build-pc');
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/account/builds?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (res.ok) {
        setBuilds((prev) => prev.filter((b) => b.id !== id));
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', margin: 0 }}>Build PC của tôi</h1>
          <p style={{ fontSize: '13px', color: '#64748b', margin: '4px 0 0 0' }}>
            Quản lý các cấu hình máy tính đã lưu theo tài khoản PCHub của bạn
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {hasDraft && (
            <button
              type="button"
              disabled={savingDraft}
              onClick={handleSaveCurrentDraft}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 16px',
                background: '#ffffff',
                color: '#2563eb',
                border: '1px solid #bfdbfe',
                borderRadius: '10px',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Save size={15} /> {savingDraft ? 'Đang lưu...' : 'Lưu cấu hình đang chọn'}
            </button>
          )}
          <Link
            href="/build-pc"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 18px',
              background: '#2563eb',
              color: '#ffffff',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 700,
              textDecoration: 'none',
              boxShadow: '0 2px 8px rgba(37,99,235,0.25)',
            }}
          >
            <Plus size={16} /> Tạo cấu hình mới
          </Link>
        </div>
      </div>

      {notice && (
        <div style={{ padding: '12px 14px', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '10px', color: '#047857', fontSize: '13px', fontWeight: 600 }}>
          {notice}
        </div>
      )}

      {loading ? (
        <div style={{ padding: '44px', textAlign: 'center', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          <Loader2 size={18} className="animate-spin" /> Đang tải cấu hình đã lưu...
        </div>
      ) : builds.length === 0 ? (
        <div style={{ background: '#ffffff', border: '1px dashed #cbd5e1', borderRadius: '14px', padding: '48px 20px', textAlign: 'center' }}>
          <Cpu size={40} style={{ color: '#94a3b8', margin: '0 auto 12px' }} />
          <p style={{ margin: '0 0 6px', fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>Bạn chưa lưu cấu hình PC nào</p>
          <p style={{ margin: '0 0 18px', fontSize: '13px', color: '#64748b' }}>
            Hãy chọn linh kiện trên trang PC Builder hoặc chia sẻ cấu hình để lưu vào tài khoản.
          </p>
          <Link
            href="/build-pc"
            style={{ display: 'inline-block', padding: '10px 18px', borderRadius: '8px', background: '#2563eb', color: '#fff', fontWeight: 700, fontSize: '13px', textDecoration: 'none' }}
          >
            Mở PC Builder ngay
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {builds.map((b) => {
            const partsList = Object.values(b.items || {})
              .map((it: any) => (typeof it === 'string' ? it : it?.name))
              .filter(Boolean);
            const summaryParts = partsList.slice(0, 4).join(' · ');

            return (
              <div
                key={b.id}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  padding: '18px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '16px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: 1, minWidth: '240px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>{b.title}</h3>
                    <span style={{ fontSize: '11.5px', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: b.status === 'approved' ? '#dcfce7' : '#fef3c7', color: b.status === 'approved' ? '#15803d' : '#92400e' }}>
                      {b.status === 'approved' ? 'Đã duyệt công khai' : b.status === 'rejected' ? 'Từ chối công khai' : 'Đã lưu cá nhân'}
                    </span>
                  </div>
                  {summaryParts && (
                    <p style={{ margin: '0 0 6px', fontSize: '13px', color: '#475569' }}>{summaryParts}</p>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '13px' }}>
                    <span style={{ fontWeight: 800, color: '#2563eb' }}>
                      {Math.round(Number(b.total_price || 0)).toLocaleString('vi-VN')} ₫
                    </span>
                    <span style={{ color: '#94a3b8', fontSize: '12px' }}>
                      Lưu ngày {new Date(b.created_at).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => handleOpenInBuilder(b)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: '1px solid #bfdbfe',
                      background: '#eff6ff',
                      color: '#1d4ed8',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <ExternalLink size={14} /> Mở trong PC Builder
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === b.id}
                    onClick={() => handleDelete(b.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: '1px solid #fecaca',
                      background: '#fef2f2',
                      color: '#dc2626',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={14} /> Xóa
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
