'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, Package, Tag, CheckCheck, Loader2, ArrowRight } from 'lucide-react';

interface NotificationItem {
  id: string;
  type: 'order' | 'promo' | 'system';
  title: string;
  message: string;
  createdAt: string;
  unread: boolean;
  href?: string;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadNotifications() {
      try {
        const res = await fetch('/api/account/notifications', { cache: 'no-store' });
        const data = await res.json();
        if (active && data.success && Array.isArray(data.notifications)) {
          setNotifications(data.notifications);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadNotifications();
    return () => {
      active = false;
    };
  }, []);

  const unreadCount = notifications.filter((n) => n.unread).length;

  const markRead = async (ids: string[]) => {
    if (ids.length === 0) return;
    setMarking(true);
    try {
      const res = await fetch('/api/account/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      if (res.ok) {
        const idSet = new Set(ids);
        setNotifications((prev) => prev.map((n) => (idSet.has(n.id) ? { ...n, unread: false } : n)));
      }
    } finally {
      setMarking(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', margin: 0 }}>Thông báo của tôi</h1>
          <p style={{ fontSize: '13px', color: '#64748b', margin: '4px 0 0 0' }}>
            Cập nhật trạng thái đơn hàng và ưu đãi mới nhất trực tiếp từ PCHub
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', fontWeight: 800, color: '#2563eb', background: '#eff6ff', border: '1px solid #bfdbfe', padding: '5px 12px', borderRadius: '999px' }}>
            {unreadCount} chưa đọc
          </span>
          {unreadCount > 0 && (
            <button
              type="button"
              disabled={marking}
              onClick={() => markRead(notifications.filter((n) => n.unread).map((n) => n.id))}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#334155',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <CheckCheck size={14} /> Đánh dấu tất cả đã đọc
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '44px', textAlign: 'center', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          <Loader2 size={18} className="animate-spin" /> Đang tải thông báo...
        </div>
      ) : notifications.length === 0 ? (
        <div style={{ background: '#ffffff', border: '1px dashed #cbd5e1', borderRadius: '14px', padding: '48px 20px', textAlign: 'center' }}>
          <Bell size={36} style={{ color: '#94a3b8', margin: '0 auto 10px' }} />
          <p style={{ margin: 0, color: '#475569', fontSize: '14px', fontWeight: 600 }}>Hiện chưa có thông báo nào</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {notifications.map((item) => {
            const isOrder = item.type === 'order';
            const Icon = isOrder ? Package : Tag;
            const iconColor = isOrder ? '#2563eb' : '#d97706';
            const iconBg = isOrder ? '#eff6ff' : '#fffbeb';

            return (
              <div
                key={item.id}
                onClick={() => item.unread && markRead([item.id])}
                style={{
                  background: item.unread ? '#f8fbff' : '#ffffff',
                  border: item.unread ? '1.5px solid #bfdbfe' : '1px solid #e2e8f0',
                  borderRadius: '14px',
                  padding: '16px 18px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '14px',
                  cursor: item.unread ? 'pointer' : 'default',
                }}
              >
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: iconBg, color: iconColor, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon size={20} />
                </div>

                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <h3 style={{ margin: 0, fontSize: '14.5px', fontWeight: 700, color: '#0f172a' }}>{item.title}</h3>
                      {item.unread && (
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#2563eb', display: 'inline-block' }} />
                      )}
                    </div>
                    <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                      {new Date(item.createdAt).toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <p style={{ margin: '0 0 8px', fontSize: '13px', color: '#475569', lineHeight: 1.5 }}>{item.message}</p>
                  {item.href && (
                    <Link
                      href={item.href}
                      onClick={() => item.unread && markRead([item.id])}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12.5px', fontWeight: 700, color: '#2563eb', textDecoration: 'none' }}
                    >
                      Xem chi tiết <ArrowRight size={13} />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
