'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ShieldCheck,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  ArrowRight,
  Store,
  Lock,
  Mail,
  Cpu,
  Sparkles,
  Zap,
} from 'lucide-react';
import Link from 'next/link';

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || '/admin';
  const urlError = searchParams.get('error');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(
    urlError === 'forbidden'
      ? 'Tài khoản của bạn không có quyền truy cập khu vực quản trị.'
      : null
  );
  const [loading, setLoading] = useState(false);
  const [timestamp, setTimestamp] = useState('14:34:32 • 27/11/2026');

  useEffect(() => {
    try {
      document.documentElement.classList.remove('dark');
    } catch { }

    const updateTime = () => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const formatted = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(
        now.getSeconds()
      )} • ${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
      setTimestamp(formatted);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const result = await res.json();
      if (!res.ok || !result.success) {
        throw new Error(result.error || 'Email hoặc mật khẩu không chính xác.');
      }

      router.push(nextUrl);
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Đã có lỗi xảy ra khi xác thực tài khoản.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[960px] rounded-2xl overflow-hidden bg-white border border-slate-200/90 shadow-2xl grid grid-cols-1 lg:grid-cols-12 transition-all">
      {/* Cột bên trái (Dark Section) */}
      <section
        style={{ padding: '34px 28px 28px', minHeight: '540px' }}
        className="lg:col-span-6 bg-[#0F172A] text-[#F8FAFC] flex flex-col justify-between relative select-none"
      >
        <div className="flex flex-col gap-5">
          {/* Brand Header */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-500/20">
              <Cpu className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg text-white tracking-tight">PCHub</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#1E293B] text-slate-300 border border-slate-700/80 tracking-wider">
                  ADMIN PRO
                </span>
              </div>
              <span className="text-[11px] text-[#94A3B8]">Hệ thống quản trị bán lẻ v2.4</span>
            </div>
          </div>

          {/* Headline & Intro */}
          <div className="flex flex-col gap-2">
            <h1
              style={{ fontSize: '25px', fontWeight: 700, lineHeight: 1.28 }}
              className="text-white tracking-tight"
            >
              Trung Tâm Điều Hành<br />&amp; Quản Trị Hệ Thống
            </h1>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Nền tảng kiểm soát kho linh kiện, vận hành đơn hàng và tối ưu doanh số bán lẻ thời gian thực.
            </p>
          </div>

          {/* 3 Feature Highlights */}
          <div className="flex flex-col gap-3">
            <div className="rounded-lg bg-[#1E293B] border border-slate-700/50 p-3.5 flex items-center gap-3.5 transition-colors">
              <div className="w-9 h-9 rounded-lg bg-[#1D4ED8]/25 text-blue-400 flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 text-blue-400" />
              </div>
              <div className="flex flex-col min-w-0 gap-0.5">
                <div
                  style={{ fontSize: '13px', fontWeight: 600, lineHeight: 1.35 }}
                  className="text-white"
                >
                  Quản lý kho &amp; Đơn hàng tự động
                </div>
                <p className="text-[11.5px] text-[#94A3B8]">Đồng bộ tức thì với website cửa hàng</p>
              </div>
            </div>

            <div className="rounded-lg bg-[#1E293B] border border-slate-700/50 p-3.5 flex items-center gap-3.5 transition-colors">
              <div className="w-9 h-9 rounded-lg bg-purple-500/20 text-purple-300 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-purple-300" />
              </div>
              <div className="flex flex-col min-w-0 gap-0.5">
                <div
                  style={{ fontSize: '13px', fontWeight: 600, lineHeight: 1.35 }}
                  className="text-white"
                >
                  AI Advisor tư vấn cấu hình PC
                </div>
                <p className="text-[11.5px] text-[#94A3B8]">Tích hợp Gemini 2.5 Pro chốt đơn</p>
              </div>
            </div>

            <div className="rounded-lg bg-[#1E293B] border border-slate-700/50 p-3.5 flex items-center gap-3.5 transition-colors">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="flex flex-col min-w-0 gap-0.5">
                <div
                  style={{ fontSize: '13px', fontWeight: 600, lineHeight: 1.35 }}
                  className="text-white"
                >
                  Bảo mật đa tầng &amp; Phân quyền
                </div>
                <p className="text-[11.5px] text-[#94A3B8]">Audit Log giám sát mọi thao tác nội bộ</p>
              </div>
            </div>
          </div>
        </div>

        {/* Server Status Footer */}
        <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-3 text-xs">
          <div className="inline-flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[#E2E8F0] font-medium text-xs">Máy chủ: Trực tuyến</span>
          </div>
          <span className="font-mono text-xs text-[#94A3B8] tabular-nums">{timestamp}</span>
        </div>
      </section>

      {/* Cột bên phải (Light Section - Form Đăng nhập) */}
      <section
        style={{ padding: '34px 38px 28px', minHeight: '540px' }}
        className="lg:col-span-6 bg-white flex flex-col justify-between"
      >
        <div className="flex flex-col gap-5">
          <header className="flex flex-col gap-1">
            <h2
              style={{ fontSize: '22px', fontWeight: 700, lineHeight: 1.3 }}
              className="text-slate-900 tracking-tight"
            >
              Đăng nhập Quản trị viên
            </h2>
            <p className="text-xs text-slate-500">
              Vui lòng nhập email và mật khẩu được cấp quyền để tiếp tục.
            </p>
          </header>

          {/* Error Notice */}
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs leading-relaxed animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            {/* Email Input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Email / Tài khoản quản trị <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@pchub.vn"
                  required
                  autoComplete="email"
                  style={{ paddingLeft: '40px', paddingRight: '14px' }}
                  className="w-full h-10 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Mật khẩu <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu quản trị"
                  autoComplete="current-password"
                  required
                  style={{ paddingLeft: '40px', paddingRight: '40px' }}
                  className="w-full h-10 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 focus:outline-none transition-colors font-mono"
                />
                <button
                  id="toggle-password"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-7 h-7 rounded text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember & Support Row */}
            <div className="flex items-center justify-between gap-3 text-xs pt-0.5">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8] cursor-pointer"
                />
                <span className="text-slate-600 font-medium">Ghi nhớ phiên</span>
              </label>
              <span className="text-[#1D4ED8] font-medium hover:underline cursor-pointer">
                Hỗ trợ 24/7
              </span>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 mt-1 inline-flex items-center justify-center gap-2 px-5 rounded-lg bg-[#1D4ED8] hover:bg-[#1e40af] text-white font-medium text-xs sm:text-sm transition-colors shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang xác thực hệ thống...</span>
                </>
              ) : (
                <>
                  <span>Đăng nhập hệ thống</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Bottom Trust Footer */}
        <footer className="pt-4 border-t border-slate-200/80 flex items-center justify-between gap-3 text-xs text-slate-500">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 transition-colors"
          >
            <Store className="w-3.5 h-3.5 text-slate-400" />
            <span>← Quay lại cửa hàng</span>
          </Link>
          <div className="inline-flex items-center gap-1.5 text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
            <span>Bảo mật 2 lớp SSL 256-bit</span>
          </div>
        </footer>
      </section>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-[#F4F6FB] selection:bg-blue-600 selection:text-white">
      {/* Main Form Container */}
      <div className="w-full relative z-10 flex items-center justify-center">
        <Suspense
          fallback={
            <div className="w-full max-w-[960px] h-[540px] bg-white rounded-2xl p-8 flex items-center justify-center shadow-xl border border-slate-200">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
          }
        >
          <AdminLoginForm />
        </Suspense>
      </div>
    </div>
  );
}
