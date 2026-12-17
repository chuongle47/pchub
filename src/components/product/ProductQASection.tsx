'use client';

import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, Send, User, CheckCircle2, 
  Phone, ShieldCheck, Clock, HelpCircle, ThumbsUp, 
  Search, Headset, ChevronDown, Check
} from 'lucide-react';

export interface QAItem {
  id: string;
  authorName: string;
  authorPhoneOrEmail?: string;
  question: string;
  createdAt: string;
  category?: 'compatibility' | 'warranty' | 'shipping' | 'general';
  likes: number;
  status?: 'pending' | 'approved';
  answer?: {
    staffName: string;
    staffRole: string;
    content: string;
    answeredAt: string;
  };
}

interface ProductQASectionProps {
  productId: string;
  productName: string;
  categoryName?: string;
  brandName?: string;
}

export default function ProductQASection({
  productId,
  productName,
  categoryName = 'Linh kiện',
  brandName = 'Chính hãng',
}: ProductQASectionProps) {
  // Form State
  const [authorName, setAuthorName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [questionContent, setQuestionContent] = useState('');
  const [selectedTag, setSelectedTag] = useState<'all' | 'compatibility' | 'warranty' | 'shipping'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [likedIds, setLikedIds] = useState<string[]>([]);

  const [questions, setQuestions] = useState<QAItem[]>([]);

  // Load approved Q&A questions from Supabase via /api/reviews
  useEffect(() => {
    if (!productId) return;
    let active = true;
    // Clear legacy seed/localStorage cache if present
    try {
      localStorage.removeItem(`pchub-qa-${productId}`);
    } catch {}

    fetch(`/api/reviews?productId=${encodeURIComponent(productId)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data.success || !Array.isArray(data.qa)) return;
        const mapped: QAItem[] = data.qa.map((item: any) => ({
          id: item.id,
          authorName: item.authorName || 'Khách hàng',
          question: item.question || '',
          createdAt: item.createdAt
            ? new Date(item.createdAt).toLocaleDateString('vi-VN', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'Vừa xong',
          category: item.category || 'general',
          likes: 0,
          status: 'approved',
          answer: item.reply
            ? {
                staffName: 'Ban quản trị PCHub',
                staffRole: 'Hỗ trợ kỹ thuật',
                content: item.reply,
                answeredAt: 'Đã phản hồi',
              }
            : undefined,
        }));
        setQuestions(mapped);
      })
      .catch((err) => console.warn('Q&A fetch warning:', err));

    return () => {
      active = false;
    };
  }, [productId]);

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!authorName.trim() || !contactInfo.trim() || !questionContent.trim()) {
      alert('Vui lòng điền đầy đủ Họ tên, Số điện thoại/Email và nội dung câu hỏi!');
      return;
    }

    setIsSubmitting(true);
    try {
      const qaCategory = selectedTag === 'all' ? 'compatibility' : selectedTag;
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          reviewer: authorName.trim(),
          reviewerEmail: contactInfo.trim(),
          review: questionContent.trim(),
          rating: 5,
          type: 'qa',
          qaCategory,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setQuestionContent('');
        setAuthorName('');
        setContactInfo('');
        setSuccessNotice(
          `Cảm ơn bạn! Câu hỏi & bình luận đã được gửi tới hệ thống và đang chờ ban quản trị phê duyệt tại trang Quản trị.`
        );
        setTimeout(() => setSuccessNotice(null), 6000);
      } else {
        alert(data.error || 'Không thể gửi câu hỏi. Vui lòng thử lại!');
      }
    } catch (err) {
      console.error('Error submitting Q&A:', err);
      alert('Không thể kết nối đến hệ thống.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleLike = (id: string) => {
    if (likedIds.includes(id)) {
      setLikedIds(prev => prev.filter(i => i !== id));
      setQuestions(prev => prev.map(q => q.id === id ? { ...q, likes: Math.max(0, q.likes - 1) } : q));
    } else {
      setLikedIds(prev => [...prev, id]);
      setQuestions(prev => prev.map(q => q.id === id ? { ...q, likes: q.likes + 1 } : q));
    }
  };

  // Filtering
  const filteredQuestions = questions.filter(q => {
    if (selectedTag !== 'all' && q.category !== selectedTag) return false;
    if (searchQuery.trim()) {
      const qLower = searchQuery.toLowerCase();
      return (
        q.question.toLowerCase().includes(qLower) ||
        (q.answer && q.answer.content.toLowerCase().includes(qLower)) ||
        q.authorName.toLowerCase().includes(qLower)
      );
    }
    return true;
  });

  return (
    <section
      id="product-qa"
      style={{
        background: '#ffffff',
        borderRadius: '16px',
        border: '1px solid #e2e8f0',
        padding: '28px',
        marginBottom: '40px',
        scrollMarginTop: '100px',
        boxShadow: '0 2px 12px rgba(0,0,0,0.02)',
      }}
    >
      {/* Header Section */}
      <div style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        borderBottom: '1px solid #f1f5f9',
        paddingBottom: '20px',
        marginBottom: '24px',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 3px 8px rgba(37, 99, 235, 0.25)',
            }}>
              <MessageSquare size={18} />
            </div>
            <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Hỏi & Đáp Về Sản Phẩm
            </h2>
            <span style={{
              fontSize: '11px',
              fontWeight: 800,
              background: '#dcfce7',
              color: '#15803d',
              padding: '2px 8px',
              borderRadius: '12px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#16a34a' }} />
              Nhân viên trực 24/7
            </span>
          </div>
          <p style={{ fontSize: '13.5px', color: '#64748b', margin: 0 }}>
            Thắc mắc về tương thích chân cắm, hiệu năng hoặc dịch vụ? Hãy để lại câu hỏi để được Kỹ thuật viên PCHub hỗ trợ nhanh nhất!
          </p>
        </div>

        {/* Quick Contact Badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <a
            href="tel:19008888"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: '8px',
              color: '#1d4ed8',
              fontSize: '12.5px',
              fontWeight: 700,
              textDecoration: 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <Phone size={14} />
            <span>Hotline: 1900 8888</span>
          </a>

          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 14px',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            color: '#475569',
            fontSize: '12.5px',
            fontWeight: 600,
          }}>
            <Clock size={14} color="#16a34a" />
            <span>Phản hồi: ~5-15 phút</span>
          </div>
        </div>
      </div>

      {/* Success Notification Alert */}
      {successNotice && (
        <div style={{
          background: '#ecfdf5',
          border: '1px solid #a7f3d0',
          color: '#065f46',
          padding: '14px 18px',
          borderRadius: '10px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontWeight: 700,
          fontSize: '13.5px',
          boxShadow: '0 4px 12px rgba(16, 185, 129, 0.1)',
        }}>
          <CheckCircle2 size={20} color="#10b981" />
          <span>{successNotice}</span>
        </div>
      )}

      {/* Interactive Ask Question Form */}
      <form
        onSubmit={handleSubmitQuestion}
        style={{
          background: '#f8fafc',
          border: '1.5px solid #e2e8f0',
          borderRadius: '14px',
          padding: '20px',
          marginBottom: '28px',
        }}
      >
        <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <HelpCircle size={16} color="#2563eb" />
          <span>Đặt câu hỏi mới về sản phẩm này:</span>
        </div>

        {/* Textarea for question */}
        <textarea
          rows={3}
          value={questionContent}
          onChange={e => setQuestionContent(e.target.value)}
          placeholder={`Nhập câu hỏi của bạn về ${productName} (Ví dụ: Sản phẩm này có gắn vừa case của mình không? Nguồn bao nhiêu W là tối ưu?...)`}
          style={{
            width: '100%',
            padding: '12px 14px',
            borderRadius: '10px',
            border: '1px solid #cbd5e1',
            background: '#ffffff',
            fontSize: '13.5px',
            fontFamily: 'inherit',
            lineHeight: '1.5',
            color: '#0f172a',
            resize: 'vertical',
            outline: 'none',
            boxSizing: 'border-box',
            marginBottom: '14px',
          }}
          required
        />

        {/* User Info Fields & Submit Button */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
          gap: '12px',
          alignItems: 'center',
        }}>
          <input
            type="text"
            value={authorName}
            onChange={e => setAuthorName(e.target.value)}
            placeholder="Họ và tên của bạn *"
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              fontSize: '13px',
              outline: 'none',
              boxSizing: 'border-box',
            }}
            required
          />

          <input
            type="text"
            value={contactInfo}
            onChange={e => setContactInfo(e.target.value)}
            placeholder="Số điện thoại hoặc Email để nhận giải đáp *"
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              fontSize: '13px',
              outline: 'none',
              boxSizing: 'border-box',
            }}
            required
          />

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              width: '100%',
              padding: '10px 16px',
              background: '#2563eb',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 700,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: '0 3px 8px rgba(37, 99, 235, 0.25)',
              transition: 'background 0.15s ease',
            }}
          >
            <Send size={14} />
            <span>{isSubmitting ? 'Đang gửi...' : 'Gửi câu hỏi'}</span>
          </button>
        </div>

        <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ShieldCheck size={13} color="#16a34a" />
            <span>Thông tin liên hệ của bạn được bảo mật tuyệt đối và chỉ dùng để chuyên viên hỗ trợ.</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#2563eb' }}>
            <span>🛡️</span>
            <em>Câu hỏi & bình luận sẽ được duyệt trước khi hiển thị công khai.</em>
          </div>
        </div>
      </form>

      {/* Filter and Search Bar for Existing Q&As */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        marginBottom: '20px',
      }}>
        {/* Category Filter Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setSelectedTag('all')}
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              border: selectedTag === 'all' ? '1px solid #2563eb' : '1px solid #e2e8f0',
              background: selectedTag === 'all' ? '#2563eb' : '#f8fafc',
              color: selectedTag === 'all' ? '#ffffff' : '#475569',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Tất cả ({questions.length})
          </button>

          <button
            type="button"
            onClick={() => setSelectedTag('compatibility')}
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              border: selectedTag === 'compatibility' ? '1px solid #2563eb' : '1px solid #e2e8f0',
              background: selectedTag === 'compatibility' ? '#2563eb' : '#f8fafc',
              color: selectedTag === 'compatibility' ? '#ffffff' : '#475569',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Tương thích & Cấu hình
          </button>

          <button
            type="button"
            onClick={() => setSelectedTag('warranty')}
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              border: selectedTag === 'warranty' ? '1px solid #2563eb' : '1px solid #e2e8f0',
              background: selectedTag === 'warranty' ? '#2563eb' : '#f8fafc',
              color: selectedTag === 'warranty' ? '#ffffff' : '#475569',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Bảo hành & Đổi trả
          </button>

          <button
            type="button"
            onClick={() => setSelectedTag('shipping')}
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              border: selectedTag === 'shipping' ? '1px solid #2563eb' : '1px solid #e2e8f0',
              background: selectedTag === 'shipping' ? '#2563eb' : '#f8fafc',
              color: selectedTag === 'shipping' ? '#ffffff' : '#475569',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Giao hàng 2H
          </button>
        </div>

        {/* Search Input */}
        <div style={{
          position: 'relative',
          minWidth: '220px',
        }}>
          <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm câu hỏi..."
            style={{
              width: '100%',
              padding: '7px 12px 7px 32px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '12.5px',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>
      </div>

      {/* Q&A List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {filteredQuestions.length > 0 ? (
          filteredQuestions.map(item => (
            <div
              key={item.id}
              style={{
                border: '1px solid #f1f5f9',
                borderRadius: '12px',
                padding: '18px',
                background: '#ffffff',
                boxShadow: '0 1px 4px rgba(0,0,0,0.01)',
              }}
            >
              {/* Question Row */}
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', marginBottom: '14px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: '#eff6ff',
                  color: '#2563eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '13px',
                  fontWeight: 800,
                  flexShrink: 0,
                }}>
                  Q
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '13.5px', color: '#0f172a' }}>{item.authorName}</strong>
                    <span style={{ fontSize: '11px', color: '#94a3b8' }}>• {item.createdAt}</span>
                    {item.status === 'pending' && (
                      <span style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        background: '#fef3c7',
                        color: '#92400e',
                        padding: '1px 7px',
                        borderRadius: '6px',
                        border: '1px solid #fde68a',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}>
                        ⏳ Đang chờ duyệt
                      </span>
                    )}
                  </div>
                  <p style={{ margin: 0, fontSize: '14px', color: '#1e293b', fontWeight: 600, lineHeight: '1.45' }}>
                    {item.question}
                  </p>
                </div>
              </div>

              {/* Staff Answer Box */}
              {item.answer && (
                <div style={{
                  marginLeft: '44px',
                  background: '#f8fafc',
                  borderLeft: '3px solid #2563eb',
                  borderRadius: '0 10px 10px 0',
                  padding: '14px 16px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <strong style={{ fontSize: '13px', color: '#0f172a' }}>{item.answer.staffName}</strong>
                      <span style={{
                        fontSize: '10px',
                        fontWeight: 800,
                        background: '#eff6ff',
                        color: '#2563eb',
                        padding: '1px 6px',
                        borderRadius: '4px',
                        border: '1px solid #bfdbfe',
                      }}>
                        {item.answer.staffRole}
                      </span>
                    </div>
                    <span style={{ fontSize: '11px', color: '#94a3b8' }}>{item.answer.answeredAt}</span>
                  </div>

                  <p style={{ margin: 0, fontSize: '13px', color: '#334155', lineHeight: '1.55' }}>
                    {item.answer.content}
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginTop: '8px' }}>
                    <button
                      type="button"
                      onClick={() => handleToggleLike(item.id)}
                      style={{
                        background: likedIds.includes(item.id) ? '#eff6ff' : 'transparent',
                        border: 'none',
                        color: likedIds.includes(item.id) ? '#2563eb' : '#64748b',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '4px 8px',
                        borderRadius: '6px',
                      }}
                    >
                      <ThumbsUp size={12} />
                      <span>Hữu ích ({item.likes})</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '36px 20px',
            color: '#64748b',
            background: '#f8fafc',
            borderRadius: '12px',
          }}>
            <MessageSquare size={32} color="#cbd5e1" style={{ margin: '0 auto 8px' }} />
            <p style={{ margin: 0, fontSize: '14px', fontWeight: 600 }}>Chưa tìm thấy câu hỏi phù hợp</p>
            <p style={{ margin: '4px 0 0', fontSize: '12px' }}>Hãy là người đầu tiên đặt câu hỏi về sản phẩm này ở khung phía trên!</p>
          </div>
        )}
      </div>
    </section>
  );
}
