'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, ArrowRight, User, Mail, Lock, Sparkles, Copy, Check, ShieldCheck, Phone, Calendar, RefreshCw } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/lib/store';
import { normalizeUser } from '@/lib/auth';

export default function RegisterPage() {
  const router = useRouter();
  const setUser = useAuthStore((state) => state.setUser);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    dob: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isGeneratedPass, setIsGeneratedPass] = useState(false);
  const [hasSavedPassword, setHasSavedPassword] = useState(false);
  const [copiedPass, setCopiedPass] = useState(false);
  const [captchaQuestion, setCaptchaQuestion] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [recaptchaSiteKey, setRecaptchaSiteKey] = useState<string | null>(null);
  const [recaptchaToken, setRecaptchaToken] = useState('');
  const recaptchaRef = useRef<HTMLDivElement | null>(null);
  const recaptchaWidgetIdRef = useRef<number | null>(null);

  const resetRecaptcha = () => {
    setRecaptchaToken('');
    const grecaptcha = typeof window !== 'undefined' ? (window as any).grecaptcha : null;
    if (grecaptcha && recaptchaWidgetIdRef.current !== null) {
      try {
        grecaptcha.reset(recaptchaWidgetIdRef.current);
      } catch {}
    }
  };

  const loadCaptcha = async () => {
    try {
      const res = await fetch('/api/auth/captcha', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setCaptchaQuestion(data.question);
        setCaptchaToken(data.token);
        setCaptchaAnswer('');
        setRecaptchaSiteKey(data.siteKey || null);
      }
    } catch {}
  };

  useEffect(() => {
    loadCaptcha();
  }, []);

  useEffect(() => {
    if (!recaptchaSiteKey || typeof window === 'undefined') return;
    let cancelled = false;

    const renderWidget = () => {
      if (cancelled) return;
      const grecaptcha = (window as any).grecaptcha;
      if (!grecaptcha?.ready) return;
      grecaptcha.ready(() => {
        if (cancelled || !recaptchaRef.current || recaptchaRef.current.childElementCount > 0) return;
        try {
          recaptchaWidgetIdRef.current = grecaptcha.render(recaptchaRef.current, {
            sitekey: recaptchaSiteKey,
            theme: 'light',
            callback: (token: string) => setRecaptchaToken(token),
            'expired-callback': () => setRecaptchaToken(''),
            'error-callback': () => setRecaptchaToken(''),
          });
        } catch {}
      });
    };

    if ((window as any).grecaptcha?.render) {
      renderWidget();
      return () => { cancelled = true; };
    }

    const existingScript = document.querySelector('script[src*="google.com/recaptcha/api.js"]');
    if (existingScript) {
      const interval = setInterval(() => {
        if ((window as any).grecaptcha?.render) {
          clearInterval(interval);
          renderWidget();
        }
      }, 100);
      return () => {
        cancelled = true;
        clearInterval(interval);
      };
    }

    (window as any).__pchubRecaptchaReady = renderWidget;
    const script = document.createElement('script');
    script.src = 'https://www.google.com/recaptcha/api.js?onload=__pchubRecaptchaReady&render=explicit&hl=vi';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [recaptchaSiteKey]);

  const handleGenerateStrongPassword = () => {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnpqrstuvwxyz';
    const numbers = '23456789';
    const symbols = '!@#$%^&*';
    const all = upper + lower + numbers + symbols;

    const pwdChars = [
      upper[Math.floor(Math.random() * upper.length)],
      lower[Math.floor(Math.random() * lower.length)],
      numbers[Math.floor(Math.random() * numbers.length)],
      symbols[Math.floor(Math.random() * symbols.length)],
    ];

    for (let i = 4; i < 14; i++) {
      pwdChars.push(all[Math.floor(Math.random() * all.length)]);
    }

    for (let i = pwdChars.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pwdChars[i], pwdChars[j]] = [pwdChars[j], pwdChars[i]];
    }

    const generated = pwdChars.join('');
    setFormData(prev => ({
      ...prev,
      password: generated,
      confirmPassword: generated
    }));
    setShowPassword(true);
    setShowConfirmPassword(true);
    setIsGeneratedPass(true);
    setHasSavedPassword(false);

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(generated).then(() => {
        setCopiedPass(true);
        setTimeout(() => setCopiedPass(false), 2500);
      }).catch(() => {});
    }
  };

  const handleCopyPassword = () => {
    if (formData.password && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(formData.password).then(() => {
        setCopiedPass(true);
        setTimeout(() => setCopiedPass(false), 2500);
      }).catch(() => {});
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'facebook') => {
    try {
      setLoading(true);
      setError('');
      const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : '';
      const { data, error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
        },
      });
      if (oauthErr) {
        setError(`Không thể kết nối đến ${provider}: ${oauthErr.message}`);
        return;
      }
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (err: any) {
      setError(`Lỗi xác thực ${provider}: ${err.message || 'Vui lòng thử lại.'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const emailTrimmed = (formData.email || '').trim();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(emailTrimmed)) {
      setError('Email không đúng định dạng');
      return;
    }

    const phoneClean = (formData.phone || '').replace(/\s+/g, '').trim();
    if (!/^(0[3|5|7|8|9])[0-9]{8}$/.test(phoneClean)) {
      setError('Số điện thoại không hợp lệ (cần 10 chữ số bắt đầu bằng 03, 05, 07, 08, 09)');
      return;
    }

    if (!formData.dob || new Date(formData.dob) > new Date()) {
      setError('Vui lòng chọn ngày sinh hợp lệ');
      return;
    }

    if (recaptchaSiteKey && !recaptchaToken) {
      setError('Vui lòng hoàn thành xác minh reCAPTCHA');
      return;
    }

    if (!recaptchaSiteKey && !captchaAnswer.trim()) {
      setError('Vui lòng nhập kết quả xác minh bảo mật');
      return;
    }

    if (!formData.password || formData.password.length < 8) {
      setError('Mật khẩu phải có tối thiểu 8 ký tự');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp');
      return;
    }

    if (isGeneratedPass && !hasSavedPassword) {
      setError('Vui lòng tích xác nhận "Tôi đã lưu / ghi nhớ mật khẩu này" trước khi đăng ký');
      return;
    }

    if (!formData.agreeTerms) {
      setError('Bạn cần đồng ý với điều khoản dịch vụ');
      return;
    }

    setLoading(true);

    try {
      const regRes = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: formData.fullName.trim(),
          phone: phoneClean,
          dob: formData.dob,
          email: emailTrimmed,
          password: formData.password,
          recaptchaToken,
          captchaToken,
          captchaAnswer: captchaAnswer.trim(),
        }),
      });
      const regData = await regRes.json();
      if (!regRes.ok || !regData.success) {
        setError(regData.message || 'Đăng ký không thành công. Vui lòng thử lại.');
        resetRecaptcha();
        loadCaptcha();
        return;
      }

      const { data: loginData, error: loginErr } = await supabase.auth.signInWithPassword({
        email: emailTrimmed,
        password: formData.password,
      });

      if (!loginErr && loginData.user) {
        const user = normalizeUser({
          id: loginData.user.id,
          email: loginData.user.email,
          name: formData.fullName.trim(),
          phone: phoneClean,
          dob: formData.dob,
          role: 'customer',
        });
        if (user) {
          setUser(user);
          document.cookie = `pchub-user=${encodeURIComponent(JSON.stringify(user))}; path=/; max-age=2592000; SameSite=Lax`;
          if (loginData.session?.access_token) {
            document.cookie = `pchub-token=${loginData.session.access_token}; path=/; max-age=2592000; SameSite=Lax`;
          }
        }
        router.push('/tai-khoan');
        router.refresh();
        return;
      }

      router.push('/login?registered=true');
    } catch (err: any) {
      setError(err?.message || 'Đăng ký không thành công. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const SHOW_REGISTER_FORM = true;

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
        padding: '40px 36px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)'
      }}>
        {!SHOW_REGISTER_FORM ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: '#eff6ff',
              color: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '20px'
            }}>
              <Lock size={30} />
            </div>

            <h1 style={{
              fontSize: '22px',
              fontWeight: 800,
              color: '#0f172a',
              marginBottom: '10px'
            }}>
              Đăng ký tài khoản tạm đóng
            </h1>

            <p style={{
              fontSize: '13.5px',
              color: '#64748b',
              lineHeight: '1.6',
              marginBottom: '24px'
            }}>
              Hệ thống đăng ký tài khoản mới hiện đang tạm ngừng để nâng cấp và hoàn thiện tính năng. Quý khách vui lòng đăng nhập bằng tài khoản sẵn có hoặc tiếp tục mua sắm không cần đăng ký.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
              <Link
                href="/login"
                style={{
                  background: 'var(--color-primary, #2563eb)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '12px 20px',
                  fontSize: '14px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  textDecoration: 'none',
                  transition: 'opacity 0.2s'
                }}
              >
                Đăng nhập ngay <ArrowRight size={16} />
              </Link>

              <Link
                href="/"
                style={{
                  background: '#f8fafc',
                  color: '#334155',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '12px 20px',
                  fontSize: '14px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textDecoration: 'none',
                  transition: 'background 0.2s'
                }}
              >
                Về Trang chủ
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <h1 style={{
                fontSize: '26px',
                fontWeight: 800,
                color: '#0f172a',
                marginBottom: '8px'
              }}>
                Tạo tài khoản mới 🎉
              </h1>
              <p style={{ fontSize: '13.5px', color: '#64748b', lineHeight: '1.5' }}>
                Đăng ký để trải nghiệm mua sắm linh kiện PC tuyệt vời
              </p>
            </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {/* Full Name */}
          <div>
            <div style={{ position: 'relative' }}>
              <User size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text"
                placeholder="Họ và tên"
                value={formData.fullName}
                onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                required
                style={{
                  width: '100%',
                  padding: '11px 14px 11px 42px',
                  border: '1.5px solid #e2e8f0',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  outline: 'none'
                }}
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <div style={{ position: 'relative' }}>
              <Mail size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="email"
                placeholder="Email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                required
                style={{
                  width: '100%',
                  padding: '11px 14px 11px 42px',
                  border: '1.5px solid #e2e8f0',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  outline: 'none'
                }}
              />
            </div>
          </div>

          {/* Phone & Date of Birth */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div style={{ position: 'relative' }}>
              <Phone size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="tel"
                placeholder="Số điện thoại"
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                required
                style={{
                  width: '100%',
                  padding: '11px 14px 11px 42px',
                  border: '1.5px solid #e2e8f0',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ position: 'relative' }}>
              <Calendar size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
              <input
                type="date"
                title="Ngày sinh"
                value={formData.dob}
                onChange={(e) => setFormData({...formData, dob: e.target.value})}
                max={new Date().toISOString().split('T')[0]}
                required
                style={{
                  width: '100%',
                  padding: '11px 12px 11px 42px',
                  border: '1.5px solid #e2e8f0',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  outline: 'none',
                  color: formData.dob ? '#0f172a' : '#64748b'
                }}
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155' }}>Mật khẩu</span>
              <button
                type="button"
                onClick={handleGenerateStrongPassword}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: '#2563eb',
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '6px',
                  padding: '3px 8px',
                  cursor: 'pointer',
                }}
              >
                <Sparkles size={12} color="#2563eb" /> Tạo mật khẩu mạnh
              </button>
            </div>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Mật khẩu"
                value={formData.password}
                onChange={(e) => {
                  setFormData({...formData, password: e.target.value});
                  if (isGeneratedPass) {
                    setIsGeneratedPass(false);
                    setHasSavedPassword(false);
                  }
                }}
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
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Xác nhận mật khẩu"
                value={formData.confirmPassword}
                onChange={(e) => {
                  setFormData({...formData, confirmPassword: e.target.value});
                  if (isGeneratedPass) {
                    setIsGeneratedPass(false);
                    setHasSavedPassword(false);
                  }
                }}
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

          {/* Checkbox & Security alert for Generated Strong Password in Register */}
          {isGeneratedPass && (
            <div style={{
              background: hasSavedPassword ? '#f0fdf4' : '#eff6ff',
              border: hasSavedPassword ? '1.5px solid #86efac' : '1.5px solid #bfdbfe',
              borderRadius: '10px',
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              transition: 'all 0.2s ease',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldCheck size={18} color={hasSavedPassword ? '#16a34a' : '#2563eb'} />
                  <div>
                    <div style={{ fontSize: '12.5px', fontWeight: 700, color: hasSavedPassword ? '#14532d' : '#1e3a8a' }}>
                      Mật khẩu mạnh đã tạo
                    </div>
                    <div style={{ fontSize: '11px', color: hasSavedPassword ? '#15803d' : '#3b82f6' }}>
                      Hãy sao chép và ghi nhớ mật khẩu này
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyPassword}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    background: copiedPass ? '#10b981' : '#ffffff',
                    color: copiedPass ? '#ffffff' : '#2563eb',
                    border: copiedPass ? '1px solid #10b981' : '1px solid #bfdbfe',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {copiedPass ? <Check size={13} /> : <Copy size={13} />}
                  {copiedPass ? 'Đã sao chép!' : 'Sao chép'}
                </button>
              </div>

              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 10px',
                background: '#ffffff',
                border: hasSavedPassword ? '1.5px solid #22c55e' : '1.5px dashed #93c5fd',
                borderRadius: '6px',
                cursor: 'pointer',
              }}>
                <input
                  type="checkbox"
                  checked={hasSavedPassword}
                  onChange={(e) => setHasSavedPassword(e.target.checked)}
                  style={{
                    width: '16px',
                    height: '16px',
                    accentColor: '#16a34a',
                    cursor: 'pointer'
                  }}
                />
                <span style={{
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: hasSavedPassword ? '#15803d' : '#1e293b',
                  userSelect: 'none'
                }}>
                  Tôi đã lưu / ghi nhớ mật khẩu này
                </span>
              </label>
            </div>
          )}

          {/* Security Verification (reCAPTCHA) */}
          <div style={{
            background: '#f8fafc',
            border: '1.5px solid #e2e8f0',
            borderRadius: '10px',
            padding: '12px 14px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 700, color: '#1e293b' }}>
                <ShieldCheck size={16} color="#16a34a" />
                {recaptchaSiteKey ? 'Xác minh bảo mật (Google reCAPTCHA)' : 'Xác minh bảo mật chống Bot'}
              </span>
              {!recaptchaSiteKey && (
                <button
                  type="button"
                  onClick={loadCaptcha}
                  title="Đổi mã xác minh khác"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    background: 'none',
                    border: 'none',
                    color: '#2563eb',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <RefreshCw size={12} /> Làm mới
                </button>
              )}
            </div>

            {recaptchaSiteKey ? (
              <div style={{ display: 'flex', justifyContent: 'center', overflowX: 'auto', paddingTop: '2px' }}>
                <div ref={recaptchaRef} />
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  background: '#0f172a',
                  color: '#ffffff',
                  fontFamily: 'monospace',
                  fontWeight: 800,
                  fontSize: '15px',
                  letterSpacing: '1px',
                  padding: '9px 14px',
                  borderRadius: '8px',
                  userSelect: 'none',
                  flexShrink: 0
                }}>
                  {captchaQuestion || '...'}
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Nhập kết quả"
                  value={captchaAnswer}
                  onChange={(e) => setCaptchaAnswer(e.target.value)}
                  required
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: '9px 12px',
                    border: '1.5px solid #cbd5e1',
                    borderRadius: '8px',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    background: '#ffffff',
                    outline: 'none'
                  }}
                />
              </div>
            )}
          </div>

          {/* Terms */}
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '13px', color: '#475569', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={formData.agreeTerms}
              onChange={(e) => setFormData({...formData, agreeTerms: e.target.checked})}
              required
              style={{ width: '16px', height: '16px', accentColor: '#2563eb', marginTop: '2px' }}
            />
            <span>
              Tôi đồng ý với <Link href="/terms" style={{ color: '#2563eb', textDecoration: 'none' }}>Điều khoản dịch vụ</Link> và <Link href="/privacy" style={{ color: '#2563eb', textDecoration: 'none' }}>Chính sách bảo mật</Link>
            </span>
          </label>

          {/* Error */}
          {error && (
            <div style={{ padding: '12px', background: '#fee2e2', color: '#dc2626', borderRadius: '8px', fontSize: '13px' }}>
              {error}
            </div>
          )}

          {/* Submit Button */}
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
              marginTop: '4px'
            }}
          >
            {loading ? 'Đang xử lý...' : 'Đăng ký'}
            <ArrowRight size={16} />
          </button>

        </form>

        {/* Social Buttons */}
        {true && (
          <>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              textAlign: 'center',
              color: '#94a3b8',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.6px',
              margin: '28px 0 20px 0'
            }}>
              <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }}></div>
              <span style={{ padding: '0 14px' }}>HOẶC ĐĂNG KÝ VỚI MẠNG XÃ HỘI</span>
              <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }}></div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
              <button 
                type="button"
                onClick={() => handleSocialLogin('google')}
                disabled={loading}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  padding: '11px',
                  border: '1.5px solid #e2e8f0',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  color: '#334155',
                  background: '#fff',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.15s'
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                </svg>
                Đăng ký với Google
              </button>
              
              <button 
                type="button"
                onClick={() => handleSocialLogin('facebook')}
                disabled={loading}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  padding: '11px',
                  border: '1.5px solid #e2e8f0',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  color: '#334155',
                  background: '#fff',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.15s'
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#1877f2" xmlns="http://www.w3.org/2000/svg">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
                Đăng ký với Facebook
              </button>
            </div>
          </>
        )}

        {/* Footer Link */}
        <div style={{ textAlign: 'center', marginTop: '24px', fontSize: '13px', color: '#64748b' }}>
          Đã có tài khoản?{' '}
          <Link href="/login" style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
            Đăng nhập ngay
          </Link>
        </div>
          </>
        )}

      </div>
    </div>
  );
}