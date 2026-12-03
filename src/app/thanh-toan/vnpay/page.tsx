'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ShieldCheck,
  QrCode,
  Building2,
  CreditCard,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Lock,
  ArrowLeft,
} from 'lucide-react';

const VN_BANKS = [
  { code: 'NCB', name: 'Ngân hàng NCB (Test Sandbox)' },
  { code: 'VCB', name: 'Vietcombank' },
  { code: 'BIDV', name: 'BIDV' },
  { code: 'CTG', name: 'VietinBank' },
  { code: 'TCB', name: 'Techcombank' },
  { code: 'MB', name: 'MB Bank' },
  { code: 'ACB', name: 'ACB' },
  { code: 'VPB', name: 'VPBank' },
  { code: 'STB', name: 'Sacombank' },
  { code: 'TPB', name: 'TPBank' },
];

function VnpayQrBox({ orderId, amount }: { orderId: string; amount: number }) {
  // Deterministic visual QR matrix seeded from orderId + amount (zero external network dependency)
  const size = 21;
  const seedStr = `${orderId}-${amount}`;
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }

  const isFinder = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= size - 7;
    const inBottomLeft = r >= size - 7 && c < 7;
    if (!inTopLeft && !inTopRight && !inBottomLeft) return null;

    const lr = r >= size - 7 ? r - (size - 7) : r;
    const lc = c >= size - 7 ? c - (size - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const cells: boolean[][] = [];
  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) {
      const f = isFinder(r, c);
      if (f !== null) {
        row.push(f);
      } else {
        const bit = ((seed ^ (r * 73856093) ^ (c * 19349663)) >>> ((r + c) % 16)) & 1;
        row.push(bit === 1);
      }
    }
    cells.push(row);
  }

  return (
    <div style={{ display: 'inline-block', padding: '14px', background: '#ffffff', borderRadius: '14px', border: '2px solid #005BAA', boxShadow: '0 8px 24px rgba(0,91,170,0.12)' }}>
      <svg width="176" height="176" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges">
        <rect width={size} height={size} fill="#ffffff" />
        {cells.map((row, r) =>
          row.map((filled, c) =>
            filled ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" /> : null
          )
        )}
      </svg>
    </div>
  );
}

function VnpayGatewayContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const orderId = searchParams.get('orderId') || 'ORD-PCHUB';
  const amount = Number(searchParams.get('amount') || 0);
  const orderInfo = searchParams.get('orderInfo') || `Thanh toan don hang ${orderId}`;

  const [channel, setChannel] = useState<'VNPAYQR' | 'VNBANK' | 'INTCARD'>('VNPAYQR');
  const [selectedBank, setSelectedBank] = useState('NCB');
  const [cardNumber, setCardNumber] = useState('9704198526191432198');
  const [cardHolder, setCardHolder] = useState('NGUYEN VAN A');
  const [cardDate, setCardDate] = useState('07/15');
  const [otpCode, setOtpCode] = useState('123456');
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [submitting, setSubmitting] = useState<'pay' | 'cancel' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const handleAction = async (action: 'pay' | 'cancel') => {
    if (submitting) return;
    setError('');

    if (action === 'pay' && channel === 'VNBANK') {
      if (!cardNumber.trim() || !cardHolder.trim() || !otpCode.trim()) {
        setError('Vui lòng nhập đầy đủ thông tin thẻ ngân hàng và mã OTP.');
        return;
      }
    }

    setSubmitting(action);
    try {
      const res = await fetch('/api/payment/vnpay/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderCode: orderId,
          action,
          channel,
          bankCode: channel === 'VNBANK' ? selectedBank : channel,
        }),
      });
      const data = await res.json();
      if (res.ok && data?.redirectUrl) {
        router.push(data.redirectUrl);
        return;
      }
      setError(data?.message || 'Không thể xử lý giao dịch VNPAY.');
    } catch (err: any) {
      setError(err?.message || 'Lỗi kết nối cổng thanh toán VNPAY.');
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div style={{ background: '#f1f5f9', minHeight: '100vh', padding: '32px 16px 60px' }}>
      <div style={{ maxWidth: '940px', margin: '0 auto' }}>
        {/* Top bar */}
        <div
          style={{
            background: '#ffffff',
            borderRadius: '14px',
            padding: '16px 24px',
            border: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '20px',
            boxShadow: '0 2px 10px rgba(15,23,42,0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                fontWeight: 900,
                fontSize: '20px',
                letterSpacing: '-0.5px',
              }}
            >
              <span style={{ color: '#ED1C24' }}>VN</span>
              <span style={{ color: '#005BAA' }}>PAY</span>
            </div>
            <span style={{ width: '1px', height: '20px', background: '#cbd5e1' }} />
            <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#334155' }}>
              Cổng thanh toán trực tuyến PCHub
            </span>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              padding: '6px 14px',
              borderRadius: '999px',
              fontSize: '13px',
              fontWeight: 800,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <Clock size={15} />
            Giao dịch hết hạn sau: {mm}:{ss}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '20px',
            alignItems: 'start',
          }}
        >
          {/* Left: Order info */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              overflow: 'hidden',
              boxShadow: '0 4px 16px rgba(15,23,42,0.04)',
            }}
          >
            <div style={{ background: 'linear-gradient(135deg, #005BAA 0%, #1d4ed8 100%)', padding: '18px 22px', color: '#ffffff' }}>
              <div style={{ fontSize: '12px', opacity: 0.85, fontWeight: 600 }}>THÔNG TIN ĐƠN HÀNG</div>
              <div style={{ fontSize: '26px', fontWeight: 900, marginTop: '6px', fontVariantNumeric: 'tabular-nums' }}>
                {amount.toLocaleString('vi-VN')} ₫
              </div>
            </div>

            <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13.5px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '10px' }}>
                <span style={{ color: '#64748b' }}>Đơn vị thụ hưởng</span>
                <strong style={{ color: '#0f172a' }}>PCHub Computer Store</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '10px' }}>
                <span style={{ color: '#64748b' }}>Mã đơn hàng</span>
                <strong style={{ color: '#005BAA', fontFamily: 'monospace' }}>{orderId}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', borderBottom: '1px solid #f1f5f9', paddingBottom: '10px' }}>
                <span style={{ color: '#64748b', flexShrink: 0 }}>Nội dung</span>
                <span style={{ color: '#0f172a', fontWeight: 600, textAlign: 'right' }}>{orderInfo}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Phí giao dịch</span>
                <strong style={{ color: '#16a34a' }}>Miễn phí (0₫)</strong>
              </div>

              <div style={{ marginTop: '6px', padding: '12px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#475569' }}>
                <Lock size={15} color="#005BAA" style={{ flexShrink: 0 }} />
                <span>Giao dịch được mã hóa bảo mật chuẩn PCI DSS qua cổng thanh toán VNPAY.</span>
              </div>
            </div>
          </div>

          {/* Right: Payment channel */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              padding: '22px',
              boxShadow: '0 4px 16px rgba(15,23,42,0.04)',
            }}
          >
            <h2 style={{ fontSize: '16px', fontWeight: 800, color: '#0f172a', margin: '0 0 14px' }}>
              Chọn phương thức thanh toán VNPAY
            </h2>

            {/* Method selector */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '20px' }}>
              {[
                { id: 'VNPAYQR' as const, label: 'VNPAY-QR', Icon: QrCode },
                { id: 'VNBANK' as const, label: 'Thẻ ATM / Bank', Icon: Building2 },
                { id: 'INTCARD' as const, label: 'Visa / Master', Icon: CreditCard },
              ].map(({ id, label, Icon }) => {
                const active = channel === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setChannel(id)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '12px 8px',
                      borderRadius: '10px',
                      border: `2px solid ${active ? '#005BAA' : '#e2e8f0'}`,
                      background: active ? '#eff6ff' : '#ffffff',
                      color: active ? '#005BAA' : '#475569',
                      fontWeight: 700,
                      fontSize: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    <Icon size={20} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {channel === 'VNPAYQR' && (
              <div style={{ textAlign: 'center', padding: '10px 0 16px' }}>
                <p style={{ fontSize: '13px', color: '#475569', margin: '0 0 14px' }}>
                  Mở ứng dụng <strong>Mobile Banking</strong> hoặc <strong>Ví VNPAY</strong> để quét mã thanh toán
                </p>
                <VnpayQrBox orderId={orderId} amount={amount} />
                <div style={{ marginTop: '12px', fontSize: '12px', color: '#64748b' }}>
                  Hỗ trợ hơn 40 ngân hàng (Vietcombank, BIDV, Techcombank, MB, ACB, TPBank...)
                </div>
              </div>
            )}

            {channel === 'VNBANK' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                    Ngân hàng nội địa
                  </label>
                  <select
                    value={selectedBank}
                    onChange={(e) => setSelectedBank(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '13px' }}
                  >
                    {VN_BANKS.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                    Số thẻ ATM / Tài khoản
                  </label>
                  <input
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="9704 1985 2619 1432 198"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                      Tên chủ thẻ
                    </label>
                    <input
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '13px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                      Ngày phát hành / OTP
                    </label>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <input
                        value={cardDate}
                        onChange={(e) => setCardDate(e.target.value)}
                        style={{ width: '48%', padding: '10px 8px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '13px' }}
                      />
                      <input
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="OTP"
                        style={{ width: '52%', padding: '10px 8px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '13px' }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {channel === 'INTCARD' && (
              <div style={{ padding: '14px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0', marginBottom: '16px', fontSize: '13px', color: '#334155' }}>
                <div style={{ fontWeight: 700, marginBottom: '6px' }}>Thanh toán thẻ quốc tế Visa / Mastercard / JCB</div>
                <p style={{ margin: 0, color: '#64748b', lineHeight: 1.5 }}>
                  Hỗ trợ 3D-Secure bảo mật cao. Bấm <strong>Xác nhận thanh toán</strong> bên dưới để hoàn tất thanh toán đơn hàng <strong>{orderId}</strong>.
                </p>
              </div>
            )}

            {error && (
              <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#fef2f2', color: '#dc2626', fontSize: '12.5px', fontWeight: 600, marginBottom: '14px' }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                type="button"
                disabled={submitting !== null}
                onClick={() => handleAction('pay')}
                style={{
                  width: '100%',
                  padding: '13px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#005BAA',
                  color: '#ffffff',
                  fontSize: '14px',
                  fontWeight: 800,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
              >
                {submitting === 'pay' ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                Xác nhận thanh toán ({amount.toLocaleString('vi-VN')}₫)
              </button>

              <button
                type="button"
                disabled={submitting !== null}
                onClick={() => handleAction('cancel')}
                style={{
                  width: '100%',
                  padding: '11px',
                  borderRadius: '10px',
                  border: '1.5px solid #e2e8f0',
                  background: '#ffffff',
                  color: '#64748b',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                {submitting === 'cancel' ? <Loader2 size={15} className="animate-spin" /> : <XCircle size={15} />}
                Hủy thanh toán
              </button>
            </div>

            <div style={{ marginTop: '14px', textAlign: 'center' }}>
              <Link href="/thanh-toan" style={{ fontSize: '12px', color: '#2563eb', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                <ArrowLeft size={13} /> Chọn phương thức thanh toán khác
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function VnpayCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', gap: '8px' }}>
          <Loader2 size={20} className="animate-spin" /> Đang kết nối cổng thanh toán VNPAY...
        </div>
      }
    >
      <VnpayGatewayContent />
    </Suspense>
  );
}
