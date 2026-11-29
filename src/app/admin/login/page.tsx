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
  const [timestamp, setTimestamp] = useState('');

  useEffect(() => {
    try {
      document.documentElement.classList.remove('dark');
    } catch {}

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
    <div className="w-full max-w-5xl rounded-xl overflow-hidden bg-white border border-slate-300 shadow-xl grid grid-cols-1 lg:grid-cols-12 transition-all">
      {/* 2. Cột bên trái (Dark Section - Thông tin hệ thống) */}
      <section className="lg:col-span-6 bg-[#0F172A] text-[#F8FAFC] p-8 lg:p-10 flex flex-col justify-between gap-8 relative overflow-hidden">
        <div className="flex flex-col gap-6 relative z-10">
          {/* Brand Header */}
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-md bg-[#1D4ED8] text-white flex items-center justify-center shrink-0 shadow-md">
              <Cpu className="w-6 h-6" />
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xl text-white tracking-tight">PCHub</span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#1E293B] text-[#E2E8F0] border border-slate-700 tracking-wider">
                  ADMIN PRO
                </span>
              </div>
              <span className="text-xs text-[#94A3B8]">Hệ thống quản trị bán lẻ v2.4</span>
            </div>
          </div>

          {/* Headline & Intro */}
          <div className="flex flex-col gap-2.5">
            <h1 className="text-2xl lg:text-[26px] font-bold text-white tracking-tight leading-snug">
              Trung Tâm Điều Hành &amp; Quản Trị Hệ Thống
            </h1>
            <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
              Nền tảng kiểm soát kho linh kiện, vận hành đơn hàng và tối ưu doanh số bán lẻ thời gian thực.
            </p>
          </div>

          {/* 3 Feature Highlights */}
          <div className="flex flex-col gap-3">
            <div className="rounded-lg bg-[#1E293B] border border-slate-700/60 p-4 flex items-start gap-3.5 transition-colors hover:bg-slate-800/80">
              <div className="w-9 h-9 rounded bg-[#1D4ED8]/25 text-[#B7C4FF] flex items-center justify-center shrink-0">
                <Zap className="w-5 h-5 text-blue-400" />
              </div>
              <div className="flex flex-col gap-0.5">
                <h2 className="text-sm font-semibold text-white">Quản lý kho &amp; Đơn hàng tự động</h2>
                <p className="text-xs text-[#94A3B8]">Đồng bộ tức thì với website cửa hàng</p>
              </div>
            </div>

            <div className="rounded-lg bg-[#1E293B] border border-slate-700/60 p-4 flex items-start gap-3.5 transition-colors hover:bg-slate-800/80">
              <div className="w-9 h-9 rounded bg-[#EDE9FE]/20 text-[#D2BBFF] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-purple-300" />
              </div>
              <div className="flex flex-col gap-0.5">
                <h2 className="text-sm font-semibold text-white">AI Advisor tư vấn cấu hình PC</h2>
                <p className="text-xs text-[#94A3B8]">Tích hợp Gemini 2.5 Pro chốt đơn</p>
              </div>
            </div>

            <div className="rounded-lg bg-[#1E293B] border border-slate-700/60 p-4 flex items-start gap-3.5 transition-colors hover:bg-slate-800/80">
              <div className="w-9 h-9 rounded bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="flex flex-col gap-0.5">
                <h2 className="text-sm font-semibold text-white">Bảo mật đa tầng &amp; Phân quyền</h2>
                <p className="text-xs text-[#94A3B8]">Audit Log giám sát mọi thao tác nội bộ</p>
              </div>
            </div>
          </div>
        </div>

        {/* Server Status Footer */}
        <div className="pt-4 border-t border-[#1E293B] flex items-center justify-between gap-3 text-xs relative z-10">
          <div className="inline-flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[#E2E8F0] font-medium">Máy chủ: Trực tuyến</span>
          </div>
          <span className="font-mono text-[#94A3B8] tabular-nums">{timestamp || '14:34:32 • 27/11/2026'}</span>
        </div>
      </section>

      {/* 3. Cột bên phải (Light Section - Form Đăng nhập) */}
      <section className="lg:col-span-6 bg-white p-8 lg:p-10 flex flex-col justify-between gap-8">
        <div className="flex flex-col gap-6">
          <header className="flex flex-col gap-1.5">
            <h2 className="text-2xl font-bold text-[#1A1B23] tracking-tight">
              Đăng nhập Quản trị viên
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Vui lòng nhập email và mật khẩu được cấp quyền để tiếp tục.
            </p>
          </header>

          {/* Error Notice */}
          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs leading-relaxed animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-5">
            {/* Email Input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#1A1B23]">
                Email / Tài khoản quản trị <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center">
                <Mail className="w-5 h-5 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@pchub.vn"
                  required
                  autoComplete="email"
                  className="w-full rounded-lg border border-slate-300 bg-white pl-11 pr-4 py-2.5 text-sm text-[#1A1B23] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#1A1B23]">
                Mật khẩu <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center">
                <Lock className="w-5 h-5 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu quản trị"
                  autoComplete="current-password"
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white pl-11 pr-11 py-2.5 text-sm text-[#1A1B23] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 focus:outline-none transition-colors font-mono"
                />
                <button
                  id="toggle-password"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-3 inline-flex items-center justify-center w-8 h-8 rounded text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember & Support Row */}
            <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8] cursor-pointer"
                />
                <span className="text-slate-600">Ghi nhớ phiên</span>
              </label>
              <span className="text-[#1D4ED8] font-medium hover:underline cursor-pointer">
                Hỗ trợ 24/7
              </span>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#1D4ED8] hover:bg-[#0037B0] text-white font-semibold text-sm transition-colors shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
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
        <footer className="pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[#1D4ED8] hover:underline font-medium"
          >
            <Store className="w-4 h-4 text-[#1D4ED8]" />
            <span>← Quay lại cửa hàng</span>
          </Link>
          <div className="inline-flex items-center gap-1.5 text-emerald-600 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span className="text-slate-600">Bảo mật 2 lớp SSL 256-bit</span>
          </div>
        </footer>
      </section>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 sm:p-6 lg:p-10 bg-slate-50 selection:bg-blue-600 selection:text-white overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-400/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Form Container */}
      <div className="w-full relative z-10 flex items-center justify-center">
        <Suspense
          fallback={
            <div className="w-full max-w-4xl h-[540px] bg-white rounded-3xl p-8 flex items-center justify-center shadow-xl border border-slate-200">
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
