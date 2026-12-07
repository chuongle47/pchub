'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Lock, Eye, EyeOff, CheckCircle, ArrowLeft, KeyRound, AlertTriangle, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '50vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>Đang tải...</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const codeParam = searchParams.get('code');
  const tokenHashParam = searchParams.get('token_hash');
  const typeParam = searchParams.get('type');

  const [checkingSession, setCheckingSession] = useState(true);
  const [hasValidSession, setHasValidSession] = useState(false);
  const [accountEmail, setAccountEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // Clean up any legacy plaintext reset keys if present
    if (typeof window !== 'undefined') {
      localStorage.removeItem('pchub_last_reset_password');
      localStorage.removeItem('pchub_pending_reset_email');
    }

    const supabase = createClient();
    let mounted = true;

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if ((event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') && session?.user) {
        setHasValidSession(true);
        setAccountEmail(session.user.email || '');
        setCheckingSession(false);
      }
    });

    async function verifyRecoverySession() {
      try {
        if (codeParam) {
          const { data, error: exErr } = await supabase.auth.exchangeCodeForSession(codeParam);
          if (!mounted) return;
          if (!exErr && data.session?.user) {
            setHasValidSession(true);
            setAccountEmail(data.session.user.email || '');
            setCheckingSession(false);
            return;
          }
        }

        if (tokenHashParam && typeParam === 'recovery') {
          const { data, error: otpErr } = await supabase.auth.verifyOtp({
            token_hash: tokenHashParam,
            type: 'recovery',
          });
          if (!mounted) return;
          if (!otpErr && data.session?.user) {
            setHasValidSession(true);
            setAccountEmail(data.session.user.email || '');
            setCheckingSession(false);
            return;
          }
        }

        const { data: userData, error: userErr } = await supabase.auth.getUser();
        if (!mounted) return;
        if (!userErr && userData?.user) {
          setHasValidSession(true);
          setAccountEmail(userData.user.email || '');
        } else {
          setHasValidSession(false);
        }
      } catch {
        if (mounted) setHasValidSession(false);
      } finally {
        if (mounted) setCheckingSession(false);
      }
    }

    verifyRecoverySession();

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [codeParam, tokenHashParam, typeParam]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!hasValidSession) {
      setError('Phiên đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu gửi lại email.');
      return;
    }

    if (!password || password.length < 8) {
      setError('Mật khẩu mới phải có tối thiểu 8 ký tự.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không trùng khớp.');
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });

      if (updateError) {
        const msg = updateError.message.toLowerCase();
        if (msg.includes('different from the old password') || msg.includes('same password')) {
          setError('Mật khẩu mới phải khác mật khẩu hiện tại.');
        } else if (msg.includes('session') || msg.includes('jwt') || msg.includes('expired')) {
          setError('Liên kết đặt lại mật khẩu đã hết hạn. Vui lòng yêu cầu gửi lại email mới.');
          setHasValidSession(false);
        } else {
          setError(updateError.message || 'Không thể cập nhật mật khẩu. Vui lòng thử lại.');
        }
        return;
      }

      // Sign out recovery session so user logs in fresh with their new password
      try {
        await supabase.auth.signOut();
        await fetch('/api/auth/logout', { method: 'POST' });
      } catch {}

      setSuccess(true);
    } catch (err: any) {
      setError(err?.message || 'Không thể cập nhật mật khẩu. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div style={{
        background: '#edf0f5',
        minHeight: 'calc(100vh - 68px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 20px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#475569', fontSize: '14px', fontWeight: 600 }}>
          <Loader2 size={20} className="animate-spin" />
          Đang xác thực liên kết đặt lại mật khẩu...
        </div>
      </div>
    );
  }

  if (!hasValidSession && !success) {
    return (
      <div style={{
        background: '#edf0f5',
        minHeight: 'calc(100vh - 68px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 20px'
      }}>
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '460px',
          padding: '40px 44px',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
          textAlign: 'center'
        }}>
          <AlertTriangle size={56} style={{ color: '#f59e0b', margin: '0 auto 18px auto' }} />
          <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', marginBottom: '10px' }}>
            Liên kết không hợp lệ hoặc đã hết hạn
          </h1>
          <p style={{ fontSize: '14px', color: '#64748b', lineHeight: '1.6', marginBottom: '24px' }}>
            Vui lòng mở đúng liên kết đặt lại mật khẩu được gửi trong email của bạn hoặc yêu cầu gửi lại liên kết mới.
          </p>
          <Link
            href="/forgot-password"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              width: '100%',
              padding: '13px 24px',
              background: 'var(--color-primary)',
              color: 'white',
              textDecoration: 'none',
              borderRadius: '8px',
              fontWeight: 700,
              fontSize: '14px'
            }}
          >
            Yêu cầu đặt lại mật khẩu mới
          </Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div style={{
        background: '#edf0f5',
        minHeight: 'calc(100vh - 68px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 20px'
      }}>
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '460px',
          padding: '40px 44px',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
          textAlign: 'center'
        }}>
          <CheckCircle size={64} style={{ color: '#10b981', margin: '0 auto 20px auto' }} />
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', marginBottom: '12px' }}>
            Đổi mật khẩu thành công!
          </h1>
          <p style={{ fontSize: '14px', color: '#64748b', lineHeight: '1.6', marginBottom: '24px' }}>
            Mật khẩu mới của bạn đã được cập nhật thành công. Bạn có thể sử dụng mật khẩu mới này để đăng nhập vào PCHub ngay bây giờ.
          </p>
          <Link
            href="/login"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              width: '100%',
              padding: '13px 24px',
              background: 'var(--color-primary)',
              color: 'white',
              textDecoration: 'none',
              borderRadius: '8px',
              fontWeight: 700,
              fontSize: '14px'
            }}
          >
            Đăng nhập ngay
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      background: '#edf0f5',
      minHeight: 'calc(100vh - 68px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px'
    }}>
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '16px',
        width: '100%',
        maxWidth: '460px',
        padding: '40px 44px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)'
      }}>
        {/* Header */}
        <div style={{ marginBottom: '24px' }}>
          <Link 
            href="/forgot-password"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#64748b', textDecoration: 'none', marginBottom: '16px', fontSize: '13.5px' }}
          >
            <ArrowLeft size={16} />
            Quay lại
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb' }}>
              <KeyRound size={20} />
            </div>
            <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Đặt lại mật khẩu mới
            </h1>
          </div>
          {accountEmail && (
            <p style={{ fontSize: '13px', color: '#2563eb', fontWeight: 600, background: '#eff6ff', padding: '6px 12px', borderRadius: '6px', marginTop: '10px' }}>
              Tài khoản: {accountEmail}
            </p>
          )}
        </div>

        {/* Error */}
        {error && (
          <div style={{ padding: '12px 14px', background: '#fee2e2', border: '1px solid #fecaca', color: '#dc2626', borderRadius: '8px', fontSize: '13px', marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* New Password */}
          <div>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
              Mật khẩu mới (tối thiểu 8 ký tự)
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Nhập mật khẩu mới"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                style={{
                  width: '100%',
                  padding: '11px 38px 11px 42px',
                  border: '1.5px solid #e2e8f0',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  outline: 'none'
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#64748b',
                  cursor: 'pointer'
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
              Xác nhận mật khẩu mới
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Nhập lại mật khẩu mới"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
                style={{
                  width: '100%',
                  padding: '11px 38px 11px 42px',
                  border: '1.5px solid #e2e8f0',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  outline: 'none'
                }}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#64748b',
                  cursor: 'pointer'
                }}
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            style={{
              background: loading ? '#94a3b8' : 'var(--color-primary)',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              padding: '13px',
              fontSize: '14px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: loading ? 'not-allowed' : 'pointer',
              marginTop: '8px'
            }}
          >
            {loading ? 'Đang cập nhật...' : 'Xác nhận đổi mật khẩu'}
          </button>
        </form>
      </div>
    </div>
  );
}
