'use client';

import React, { useState, useEffect, useTransition } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Settings,
  Mail,
  Phone,
  MapPin,
  Clock,
  Share2,
  Save,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Eye,
  EyeOff,
  Bot,
  CreditCard,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import {
  ContactSettingsData,
  ApiKeysSettingsData,
  updateContactSettingsAction,
  updateApiKeysSettingsAction,
  testGeminiApiKeyAction,
} from '@/lib/actions/admin-settings';

interface SettingsManagementProps {
  initialContact: ContactSettingsData;
  initialApiKeys: ApiKeysSettingsData;
  envStatus: {
    hasEnvGemini: boolean;
    hasEnvResend: boolean;
    hasEnvVnpay: boolean;
  };
}

export function SettingsManagement({
  initialContact,
  initialApiKeys,
  envStatus,
}: SettingsManagementProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab') || 'contact';

  const [activeTab, setActiveTab] = useState<'contact' | 'api'>(
    tabParam === 'api' ? 'api' : 'contact'
  );

  const [contactForm, setContactForm] = useState<ContactSettingsData>(initialContact);
  const [apiForm, setApiForm] = useState<ApiKeysSettingsData>(initialApiKeys);

  const [showSecrets, setShowSecrets] = useState<{
    gemini: boolean;
    resend: boolean;
    vnpSecret: boolean;
  }>({
    gemini: false,
    resend: false,
    vnpSecret: false,
  });

  const [isPending, startTransition] = useTransition();
  const [testingGemini, setTestingGemini] = useState(false);
  const [geminiTestResult, setGeminiTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (tabParam === 'api' || tabParam === 'contact') {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const handleTabChange = (tab: 'contact' | 'api') => {
    setActiveTab(tab);
    setErrorMessage(null);
    setSaveSuccess(null);
    router.push(`/admin/settings?tab=${tab}`, { scroll: false });
  };

  const handleSaveContact = () => {
    setErrorMessage(null);
    setSaveSuccess(null);
    startTransition(async () => {
      try {
        await updateContactSettingsAction(contactForm);
        setSaveSuccess('Đã lưu thông tin liên hệ thành công! Website đã được cập nhật.');
        setTimeout(() => setSaveSuccess(null), 4000);
      } catch (err: any) {
        setErrorMessage(err?.message || 'Lỗi khi lưu thông tin liên hệ.');
      }
    });
  };

  const handleSaveApiKeys = () => {
    setErrorMessage(null);
    setSaveSuccess(null);
    startTransition(async () => {
      try {
        await updateApiKeysSettingsAction(apiForm);
        setSaveSuccess('Đã lưu cấu hình Key API thành công! Hệ thống áp dụng ngay lập tức.');
        setTimeout(() => setSaveSuccess(null), 4000);
      } catch (err: any) {
        setErrorMessage(err?.message || 'Lỗi khi lưu cấu hình Key API.');
      }
    });
  };

  const handleTestGemini = async () => {
    setTestingGemini(true);
    setGeminiTestResult(null);
    try {
      const result = await testGeminiApiKeyAction(apiForm.gemini_api_key);
      setGeminiTestResult(result);
    } catch (err: any) {
      setGeminiTestResult({
        ok: false,
        message: err?.message || 'Không thể kiểm tra Gemini API Key.',
      });
    } finally {
      setTestingGemini(false);
    }
  };

  const geminiSourceLabel = apiForm.gemini_api_key.trim()
    ? 'Đang dùng Key trong Cài đặt'
    : envStatus.hasEnvGemini
    ? 'Đang dùng biến môi trường (.env)'
    : 'Chưa cấu hình Key';

  const geminiSourceBadgeClass = apiForm.gemini_api_key.trim()
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : envStatus.hasEnvGemini
    ? 'bg-blue-50 text-blue-700 border-blue-200'
    : 'bg-amber-50 text-amber-700 border-amber-200';

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 bg-white border border-slate-200/90 rounded-2xl shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-600/20 shrink-0">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">Cài đặt hệ thống</h1>
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                PCHUB
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Quản lý thông tin liên hệ cửa hàng và khóa kết nối API hệ thống.
            </p>
          </div>
        </div>

        {/* Tab switcher & Primary Action Button */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center p-1 bg-slate-100 border border-slate-200 rounded-xl">
            <button
              type="button"
              onClick={() => handleTabChange('contact')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'contact'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Liên hệ</span>
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('api')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'api'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Key API</span>
            </button>
          </div>

          <button
            type="button"
            onClick={activeTab === 'contact' ? handleSaveContact : handleSaveApiKeys}
            disabled={isPending}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 transition-all cursor-pointer shrink-0"
          >
            {isPending ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>{activeTab === 'contact' ? 'Lưu thông tin liên hệ' : 'Lưu cấu hình Key API'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Notifications */}
      {saveSuccess && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-emerald-700 text-xs font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{saveSuccess}</span>
          </div>
          <span className="text-[11px] text-emerald-600">Đồng bộ tức thì</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* TAB 1: THÔNG TIN LIÊN HỆ */}
      {activeTab === 'contact' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Column (8 cols): Kênh hỗ trợ & Địa chỉ Showroom */}
          <div className="lg:col-span-8">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-slate-100">
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Kênh hỗ trợ & Địa chỉ Showroom</h2>
                  <p className="text-xs text-slate-500">
                    Thông tin hiển thị trên thanh đầu trang, chân trang và trang Liên hệ.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-blue-600" />
                    <span>Tổng đài Hotline bán hàng *</span>
                  </label>
                  <input
                    type="text"
                    value={contactForm.hotline}
                    onChange={(e) => setContactForm({ ...contactForm, hotline: e.target.value })}
                    placeholder="VD: 0322 323 233"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <span className="text-xs font-bold text-blue-600">Z</span>
                    <span>Số Zalo tư vấn kỹ thuật *</span>
                  </label>
                  <input
                    type="text"
                    value={contactForm.zalo}
                    onChange={(e) => setContactForm({ ...contactForm, zalo: e.target.value })}
                    placeholder="VD: 0333 333 333"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-blue-600" />
                    <span>Hòm thư tiếp nhận hỗ trợ *</span>
                  </label>
                  <input
                    type="email"
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    placeholder="support@pchub.vn"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-blue-600" />
                    <span>Thời gian phục vụ *</span>
                  </label>
                  <input
                    type="text"
                    value={contactForm.opening_hours}
                    onChange={(e) => setContactForm({ ...contactForm, opening_hours: e.target.value })}
                    placeholder="08:00 - 21:30 hàng ngày"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  <span>Địa chỉ Showroom trưng bày *</span>
                </label>
                <input
                  type="text"
                  value={contactForm.address}
                  onChange={(e) => setContactForm({ ...contactForm, address: e.target.value })}
                  placeholder="Số 06, Trần Văn Ơn, Phường Phú Lợi, TP Hồ Chí Minh"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Side Column (4 cols): Kênh Mạng Xã Hội */}
          <div className="lg:col-span-4">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-slate-100">
                <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-200">
                  <Share2 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Kênh Mạng Xã Hội</h2>
                  <p className="text-xs text-slate-500">Liên kết hiển thị ở chân trang website</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">Fanpage Facebook</label>
                  <input
                    type="url"
                    value={contactForm.facebook_url || ''}
                    onChange={(e) => setContactForm({ ...contactForm, facebook_url: e.target.value })}
                    placeholder="https://facebook.com/pchub.vn"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">Kênh TikTok</label>
                  <input
                    type="url"
                    value={contactForm.tiktok_url || ''}
                    onChange={(e) => setContactForm({ ...contactForm, tiktok_url: e.target.value })}
                    placeholder="https://tiktok.com/@pchub.vn"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">Kênh YouTube</label>
                  <input
                    type="url"
                    value={contactForm.youtube_url || ''}
                    onChange={(e) => setContactForm({ ...contactForm, youtube_url: e.target.value })}
                    placeholder="https://youtube.com/@pchub-vn"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveContact}
                disabled={isPending}
                className="w-full mt-5 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 text-white font-bold text-xs transition-all shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Lưu thông tin liên hệ</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: KEY API */}
      {activeTab === 'api' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Column (8 cols): Gemini AI + Email + VNPAY */}
          <div className="lg:col-span-8 space-y-6">
            {/* Gemini AI API Key Card */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-blue-50 text-blue-600 border border-blue-200">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Google Gemini AI API Key</h2>
                    <p className="text-xs text-slate-500">
                      Dùng cho Trợ lý tư vấn PCHub AI và phân tích tương thích trên trang Build PC.
                    </p>
                  </div>
                </div>
                <span className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border ${geminiSourceBadgeClass}`}>
                  {geminiSourceLabel}
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                    GEMINI_API_KEY
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <input
                        type={showSecrets.gemini ? 'text' : 'password'}
                        value={apiForm.gemini_api_key}
                        onChange={(e) => {
                          setApiForm({ ...apiForm, gemini_api_key: e.target.value });
                          setGeminiTestResult(null);
                        }}
                        placeholder="AIzaSy..."
                        autoComplete="off"
                        className="w-full pr-10 pl-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecrets((s) => ({ ...s, gemini: !s.gemini }))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        title={showSecrets.gemini ? 'Ẩn khóa API' : 'Hiện khóa API'}
                      >
                        {showSecrets.gemini ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleTestGemini}
                      disabled={testingGemini}
                      className="flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-800 border border-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${testingGemini ? 'animate-spin' : ''}`} />
                      <span>{testingGemini ? 'Đang kiểm tra...' : 'Kiểm tra kết nối'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Để trống nếu muốn dùng biến môi trường <code className="px-1 py-0.5 bg-slate-100 rounded text-slate-700">GEMINI_API_KEY</code> trên server. Khi API lỗi hoặc hết hạn mức, hệ thống tự chuyển sang bộ tư vấn nội bộ.
                  </p>
                </div>

                {geminiTestResult && (
                  <div
                    className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                      geminiTestResult.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    {geminiTestResult.ok ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    )}
                    <span>{geminiTestResult.message}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Email & Payment API Keys Card */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-slate-100">
                <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-200">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Key API Email & Cổng thanh toán</h2>
                  <p className="text-xs text-slate-500">
                    Cấu hình tùy chọn cho gửi email xác nhận đơn hàng (Resend) và thanh toán VNPAY.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-700">RESEND_API_KEY (Gửi email đơn hàng)</label>
                    <span className="text-[11px] text-slate-500">
                      {apiForm.resend_api_key.trim()
                        ? 'Dùng key cài đặt'
                        : envStatus.hasEnvResend
                        ? 'Dùng biến .env'
                        : 'Chưa cấu hình'}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type={showSecrets.resend ? 'text' : 'password'}
                      value={apiForm.resend_api_key}
                      onChange={(e) => setApiForm({ ...apiForm, resend_api_key: e.target.value })}
                      placeholder="re_..."
                      autoComplete="off"
                      className="w-full pr-10 pl-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSecrets((s) => ({ ...s, resend: !s.resend }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showSecrets.resend ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                      VNP_TMN_CODE (Mã website VNPAY)
                    </label>
                    <input
                      type="text"
                      value={apiForm.vnp_tmn_code}
                      onChange={(e) => setApiForm({ ...apiForm, vnp_tmn_code: e.target.value })}
                      placeholder="VD: CGXZLS0Z"
                      autoComplete="off"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                      VNP_HASH_SECRET (Chuỗi bí mật VNPAY)
                    </label>
                    <div className="relative">
                      <input
                        type={showSecrets.vnpSecret ? 'text' : 'password'}
                        value={apiForm.vnp_hash_secret}
                        onChange={(e) => setApiForm({ ...apiForm, vnp_hash_secret: e.target.value })}
                        placeholder="Nhập Hash Secret..."
                        autoComplete="off"
                        className="w-full pr-10 pl-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecrets((s) => ({ ...s, vnpSecret: !s.vnpSecret }))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showSecrets.vnpSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                    VNP_URL (Endpoint cổng thanh toán VNPAY)
                  </label>
                  <input
                    type="url"
                    value={apiForm.vnp_url}
                    onChange={(e) => setApiForm({ ...apiForm, vnp_url: e.target.value })}
                    placeholder="https://sandbox.vnpayment.vn/paymentv2/vpcpay.html"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Side Column (4 cols): Security & Priority Info */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-slate-100">
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Lưu ý bảo mật API</h2>
                  <p className="text-xs text-slate-500">Cơ chế ưu tiên & áp dụng tức thì</p>
                </div>
              </div>

              <ul className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
                <li>
                  <strong className="text-slate-800">Ưu tiên cấu hình:</strong> Key lưu tại đây được áp dụng ngay mà không cần deploy lại hệ thống.
                </li>
                <li>
                  <strong className="text-slate-800">Dự phòng tự động:</strong> Nếu bỏ trống một trường, hệ thống sẽ tự động lấy biến môi trường (<code className="px-1 py-0.5 bg-slate-100 rounded">.env</code>) tương ứng.
                </li>
                <li>
                  <strong className="text-slate-800">An toàn nhật ký:</strong> Toàn bộ khóa bí mật đều được che giấu tự động khi ghi nhật ký quản trị.
                </li>
              </ul>

              <button
                type="button"
                onClick={handleSaveApiKeys}
                disabled={isPending}
                className="w-full mt-5 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 text-white font-bold text-xs transition-all shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Lưu cấu hình Key API</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
