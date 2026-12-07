'use client';

import { useEffect, useState } from 'react';
import { Bot, Sparkles, Calendar, ChevronDown, ChevronUp, Trash2, Loader2, MessageSquare } from 'lucide-react';
import { useUIStore } from '@/lib/store';

interface ChatTurn {
  role: 'user' | 'assistant' | 'model';
  content: string;
  timestamp?: string;
}

interface SavedConversation {
  id: string;
  session_id: string;
  title: string;
  summary: string;
  messageCount: number;
  messages: ChatTurn[];
  created_at: string;
}

export default function AIHistoryPage() {
  const setChatOpen = useUIStore((s) => s.setChatOpen);
  const [conversations, setConversations] = useState<SavedConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      try {
        const res = await fetch('/api/account/ai-history', { cache: 'no-store' });
        const data = await res.json();
        if (active && data.success && Array.isArray(data.conversations)) {
          setConversations(data.conversations);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHistory();
    return () => {
      active = false;
    };
  }, []);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/account/ai-history?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (res.ok) {
        setConversations((prev) => prev.filter((c) => c.id !== id));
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
          <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', margin: 0 }}>Lịch sử AI Chat & Tư vấn</h1>
          <p style={{ fontSize: '13px', color: '#64748b', margin: '4px 0 0 0' }}>
            Xem lại toàn bộ các phiên tư vấn cấu hình thực tế của bạn với PCHub AI
          </p>
        </div>
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            background: '#2563eb',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(37,99,235,0.25)',
            whiteSpace: 'nowrap',
          }}
        >
          <Sparkles size={16} /> Hỏi PCHub AI mới
        </button>
      </div>

      {loading ? (
        <div style={{ padding: '44px', textAlign: 'center', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          <Loader2 size={18} className="animate-spin" /> Đang tải lịch sử hội thoại AI...
        </div>
      ) : conversations.length === 0 ? (
        <div style={{ background: '#ffffff', border: '1px dashed #cbd5e1', borderRadius: '14px', padding: '48px 20px', textAlign: 'center' }}>
          <Bot size={40} style={{ color: '#94a3b8', margin: '0 auto 12px' }} />
          <p style={{ margin: '0 0 6px', fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>Chưa có phiên tư vấn AI nào</p>
          <p style={{ margin: '0 0 18px', fontSize: '13px', color: '#64748b' }}>
            Mỗi lần bạn trò chuyện với PCHub AI khi đã đăng nhập, lịch sử sẽ tự động được lưu tại đây.
          </p>
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            style={{ padding: '10px 18px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}
          >
            Bắt đầu trò chuyện với PCHub AI
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {conversations.map((conv) => {
            const isOpen = expandedId === conv.id;
            return (
              <div
                key={conv.id}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  padding: '18px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', fontWeight: 700, color: '#2563eb', background: '#eff6ff', padding: '2px 9px', borderRadius: '999px' }}>
                        <MessageSquare size={12} /> {conv.messageCount} tin nhắn
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#64748b' }}>
                        <Calendar size={12} /> {new Date(conv.created_at).toLocaleString('vi-VN')}
                      </span>
                    </div>
                    <h3 style={{ margin: '0 0 6px', fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>{conv.title}</h3>
                    {!isOpen && conv.summary && (
                      <p style={{ margin: 0, fontSize: '13px', color: '#64748b', lineHeight: 1.5 }}>{conv.summary}</p>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : conv.id)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#334155', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                    >
                      {isOpen ? <>Thu gọn <ChevronUp size={14} /></> : <>Xem chi tiết <ChevronDown size={14} /></>}
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === conv.id}
                      onClick={() => handleDelete(conv.id)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 10px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '420px', overflowY: 'auto' }}>
                    {conv.messages.map((m, idx) => {
                      const isUser = m.role === 'user';
                      const cleanText = String(m.content || '').replace(/```pchub-action[\s\S]*?```/gi, '').trim();
                      return (
                        <div
                          key={idx}
                          style={{
                            alignSelf: isUser ? 'flex-end' : 'flex-start',
                            maxWidth: '90%',
                            padding: '10px 14px',
                            borderRadius: '10px',
                            background: isUser ? '#2563eb' : '#f8fafc',
                            color: isUser ? '#ffffff' : '#1e293b',
                            border: isUser ? 'none' : '1px solid #e2e8f0',
                            fontSize: '13px',
                            lineHeight: 1.6,
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          {cleanText}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
