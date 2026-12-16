'use client';

import React, { FormEvent, useState, useRef, useEffect } from 'react';
import {
  Bot,
  ChevronDown,
  MessageCircle,
  Send,
  X,
  Loader2,
  Sparkles,
  RefreshCw,
  ShoppingCart,
  Check,
  ShieldCheck,
  AlertTriangle,
  Cpu,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useUIStore, useCartStore, useBuilderStore } from '@/lib/store';
import {
  matchPresetKeyFromText,
  AI_BUILD_PRESETS,
  reconcileBuildComponents,
  balanceSystemComponents,
} from '@/lib/buildPresets';

const DEFAULT_SLOT_IMAGES: Record<string, string> = {
  cpu: '/images/cpu-box.jpg',
  mainboard: '/images/cat-mainboard.jpg',
  ram: '/images/ram-rgb.jpg',
  gpu: '/images/gpu-strix.jpg',
  storage: '/images/ssd-nvme.jpg',
  psu: '/images/cat-psu.jpg',
  case: '/images/hero-pc.jpg',
  cooling: '/images/hero-pc.jpg',
};

function mapSlotFromText(raw: string): string {
  const s = raw.toLowerCase();
  if (s.includes('cpu') || s.includes('vi xử lý')) return 'cpu';
  if (s.includes('mainboard') || s.includes('bo mạch')) return 'mainboard';
  if (s.includes('vga') || s.includes('gpu') || s.includes('card')) return 'gpu';
  if (s.includes('ram') || s.includes('bộ nhớ')) return 'ram';
  if (s.includes('ổ cứng') || s.includes('ssd') || s.includes('hdd') || s.includes('storage')) return 'storage';
  if (s.includes('nguồn') || s.includes('psu')) return 'psu';
  if (s.includes('vỏ') || s.includes('case')) return 'case';
  if (s.includes('tản') || s.includes('cooling')) return 'cooling';
  return '';
}

export function extractBuildComponentsFromText(text: string): Record<string, any> {
  const compMap: Record<string, any> = {};
  if (!text) return compMap;

  const lines = text.split('\n');
  let currentKey = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // 1. Parse Markdown Table row: supports 3-col (Loại | Sản phẩm | Giá) and 4/5-col (Loại | Sản phẩm | Hãng | Giá | Lý do)
    if (line.startsWith('|') && line.endsWith('|') && !line.includes('---')) {
      const cells = line
        .slice(1, -1)
        .split('|')
        .map((c) => c.replace(/\*\*/g, '').trim());
      if (cells.length >= 3) {
        const key = mapSlotFromText(cells[0]);
        if (key) {
          const name = cells[1];
          const rawPriceCell = cells.length === 3 ? cells[2] : cells[3];
          const price = parseInt(String(rawPriceCell || '').replace(/[^\d]/g, ''), 10) || 0;
          if (name && !/^(sản phẩm|tên sản phẩm)$/i.test(name)) {
            compMap[key] = {
              key,
              id: `ai-parsed-${key}-${Date.now()}`,
              name,
              price,
              tdp: key === 'cpu' ? 110 : key === 'gpu' ? 200 : key === 'mainboard' ? 45 : 15,
              specs: cells[4] || '',
              image: DEFAULT_SLOT_IMAGES[key] || '/images/hero-pc.jpg',
              slug: '',
            };
          }
          continue;
        }
      }
    }

    // 2. Parse numbered list format: e.g. "1. **CPU**: Intel Core i5 ... — 5.000.000₫"
    const prefixMatch = line.match(
      /^(\d+)\.\s*\*{0,2}(CPU|Mainboard|VGA|GPU|RAM|Ổ cứng|SSD|Nguồn|PSU|Vỏ Case|Case|Tản nhiệt)[^:]*\*{0,2}:\s*(.*)$/i
    );
    if (prefixMatch) {
      const key = mapSlotFromText(prefixMatch[2]);
      const rest = prefixMatch[3].trim();

      if (key) {
        const priceMatch = rest.match(/(?:—|–|[-:]|\s)\s*\*{0,2}([\d.,]+)\s*(?:₫|đ|vnđ|vnd|d)?\*{0,2}\s*$/i);
        let name = rest;
        let price = 0;
        if (priceMatch && priceMatch.index !== undefined) {
          name = rest.slice(0, priceMatch.index).trim().replace(/^[*—–:\s]+|[*—–:\s]+$/g, '');
          price = parseInt(priceMatch[1].replace(/[.,]/g, ''), 10) || 0;
        } else {
          name = rest.replace(/^[*—–:\s]+|[*—–:\s]+$/g, '');
        }

        currentKey = key;
        compMap[key] = {
          key,
          id: `ai-parsed-${key}-${Date.now()}`,
          name: name || `Linh kiện ${key.toUpperCase()}`,
          price,
          tdp: key === 'cpu' ? 125 : key === 'gpu' ? 220 : key === 'mainboard' ? 45 : 15,
          specs: '',
          image: DEFAULT_SLOT_IMAGES[key] || '/images/hero-pc.jpg',
          slug: '',
        };
      }
    } else if (currentKey && compMap[currentKey] && (line.includes('Thông số') || line.includes('•'))) {
      const specText = line.replace(/^[\s•*-]+/, '').replace(/^Thông số\*?:\s*/i, '').trim();
      compMap[currentKey].specs = specText;
      currentKey = '';
    }
  }

  return compMap;
}

type RecommendedProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  original_price?: number;
  image_url: string;
  category_name?: string;
  category_slug?: string;
  brand_name?: string;
  specs?: Record<string, any> | string;
  specs_summary?: string;
  socket?: string | null;
  ram_type?: 'DDR4' | 'DDR5' | null;
  wattage?: number | null;
  tdp?: number;
};

type CompatSummary = {
  compatibilityScore?: number;
  compatibilityLevel?: string;
  checksPassedCount?: number;
  checksTotalCount?: number;
  psuWattage?: number | null;
  psuLoadPercent?: number | null;
  psuHeadroomPercent?: number | null;
  bottleneck?: {
    percent: number;
    level: string;
    detail: string;
  };
  errors: string[];
  warnings: string[];
  insufficientData: string[];
  passed: string[];
  totalPrice: number;
  estimatedWattage: number;
  recommendedPsu: number;
  isEmpty?: boolean;
};

type Message = {
  from: 'ai' | 'user';
  text: string;
  timestamp?: string;
  isError?: boolean;
  products?: RecommendedProduct[];
  compatSummary?: CompatSummary | null;
};

const INITIAL_MESSAGE: Message = {
  from: 'ai',
  text:
    'Xin chào! Mình là **PCHub AI** — kỹ sư tư vấn linh kiện PC của cửa hàng PCHub.\n\n' +
    'Mình luôn đối chiếu trực tiếp với kho sản phẩm & công cụ kiểm tra tương thích thực tế tại PCHub để hỗ trợ bạn:\n' +
    '- **Lên cấu hình chuẩn nhu cầu**: Gaming eSports/AAA, Đồ họa 2D/3D Render, Dựng phim 4K, Lập trình/AI hay Văn phòng yên tĩnh.\n' +
    '- **Kiểm tra tương thích phần cứng**: Socket, chuẩn RAM, công suất nguồn, kích thước tản & case (lấy trực tiếp từ cấu hình bạn đang chọn trên Build PC).\n' +
    '- **So sánh hãng & tối ưu giá/hiệu năng (P/P)**: Chỉ rõ điểm mạnh/yếu từng dòng, mức khuyến mãi và phương án nâng cấp về sau.\n\n' +
    'Bạn đang cần **tư vấn cấu hình PC theo ngân sách**, **tìm linh kiện lẻ**, hay **kiểm tra tương thích bộ máy đang chọn**?',
};

const QUICK_QUESTIONS = [
  '🎮 Build PC Gaming 20 triệu',
  '🎨 PC Đồ họa 3D / Blender 35 triệu',
  '🎬 PC Dựng phim Premiere 25 triệu',
  '🤖 PC chạy AI Local tầm 40 triệu',
  '🔍 Kiểm tra cấu hình Build PC hiện tại',
  '⚡ So sánh VGA tầm 8 - 10 triệu tại PCHub',
  '💼 PC Văn phòng êm ái 10 triệu',
];

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInlineMarkdown(raw: string): string {
  let out = escapeHtml(raw);
  out = out.replace(/`([^`]+)`/g, '<code style="background:#f1f5f9;color:#0f172a;padding:1px 5px;border-radius:4px;font-size:12px;">$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return out;
}

function renderFormattedText(text: string): React.ReactNode {
  const cleanedText = text.replace(/```pchub-action[\s\S]*?```/gi, '').trim();
  const lines = cleanedText.split('\n');
  const nodes: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();

    if (!line) {
      nodes.push(<div key={`sp-${i}`} style={{ height: '6px' }} />);
      i++;
      continue;
    }

    // Markdown Table detection
    if (line.startsWith('|') && line.endsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const parsedRows = tableLines
        .filter((row) => !/^\|[\s:|-]+\|$/.test(row))
        .map((row) =>
          row
            .slice(1, -1)
            .split('|')
            .map((cell) => cell.trim())
        );

      if (parsedRows.length > 0) {
        const [header, ...bodyRows] = parsedRows;
        nodes.push(
          <div
            key={`tbl-${i}`}
            style={{
              overflowX: 'auto',
              margin: '8px 0 10px',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              background: '#ffffff',
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#f1f5f9', color: '#0f172a' }}>
                  {header.map((h, hi) => (
                    <th
                      key={hi}
                      style={{
                        padding: '8px 10px',
                        fontWeight: 800,
                        borderBottom: '1px solid #cbd5e1',
                        whiteSpace: 'nowrap',
                      }}
                      dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(h) }}
                    />
                  ))}
                </tr>
              </thead>
              <tbody>
                {bodyRows.map((row, ri) => (
                  <tr key={ri} style={{ borderBottom: ri === bodyRows.length - 1 ? 'none' : '1px solid #f1f5f9' }}>
                    {row.map((cell, ci) => (
                      <td
                        key={ci}
                        style={{
                          padding: '7px 10px',
                          color: ci === 0 ? '#1d4ed8' : '#334155',
                          fontWeight: ci === 0 ? 700 : 500,
                          verticalAlign: 'top',
                        }}
                        dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(cell) }}
                      />
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }
    }

    // Headings
    const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      nodes.push(
        <div
          key={`h-${i}`}
          style={{
            fontSize: headingMatch[1].length === 1 ? '15px' : '14px',
            fontWeight: 800,
            color: '#0f172a',
            margin: '6px 0 4px',
          }}
          dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(headingMatch[2]) }}
        />
      );
      i++;
      continue;
    }

    // Bullet / Numbered line
    if (/^([-•*]|\d+\.)\s+/.test(line)) {
      const cleanLine = line.replace(/^[-•*]\s+/, '• ');
      nodes.push(
        <div
          key={`li-${i}`}
          style={{ paddingLeft: '6px', marginBottom: '3px' }}
          dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(cleanLine) }}
        />
      );
      i++;
      continue;
    }

    nodes.push(
      <span
        key={`p-${i}`}
        style={{ display: 'block', marginBottom: '4px' }}
        dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(line) }}
      />
    );
    i++;
  }

  return <>{nodes}</>;
}

export default function AIChatWidget() {
  const router = useRouter();
  const open = useUIStore((state) => state.isChatOpen);
  const setOpen = useUIStore((state) => state.setChatOpen);
  const addItemToCart = useCartStore((state) => state.addItem);
  const builderSlots = useBuilderStore((state) => state.slots);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [addedId, setAddedId] = useState<string | null>(null);

  const chatContainerRef = useRef<HTMLDivElement>(null);

  const activeBuildList = Object.entries(builderSlots || {})
    .filter(([, v]) => Boolean(v))
    .map(([slot, prod]) => ({
      slot,
      id: prod!.id,
      name: prod!.name,
      price: prod!.price,
      category: prod!.category,
      slug: prod!.slug,
    }));

  const activeBuildTotal = activeBuildList.reduce((acc, item) => acc + (Number(item.price) || 0), 0);

  // ESC to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, setOpen]);

  // Listen external prompt triggers
  useEffect(() => {
    const handlePromptEvent = (e: any) => {
      const promptText = e.detail?.prompt;
      if (promptText) {
        setOpen(true);
        setTimeout(() => {
          sendMessage(promptText);
        }, 150);
      }
    };
    window.addEventListener('pchub:ai-chat-prompt', handlePromptEvent);
    return () => window.removeEventListener('pchub:ai-chat-prompt', handlePromptEvent);
  }, []);

  const sessionIdRef = useRef<string>('');
  const getOrCreateSessionId = () => {
    if (!sessionIdRef.current) {
      sessionIdRef.current = `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    }
    return sessionIdRef.current;
  };

  const handleClearChat = () => {
    sessionIdRef.current = `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setMessages([INITIAL_MESSAGE]);
  };

  const handleAddToCart = (e: React.MouseEvent, prod: RecommendedProduct) => {
    e.stopPropagation();
    addItemToCart({
      id: prod.id,
      name: prod.name,
      price: prod.price || 0,
      originalPrice: prod.original_price,
      image: prod.image_url,
      slug: prod.slug,
      category: prod.category_name,
      brand: prod.brand_name,
      quantity: 1,
    });
    setAddedId(prod.id);
    setTimeout(() => setAddedId(null), 2000);
  };

  const handleApplyBuild = (text: string, products?: RecommendedProduct[]) => {
    const textComponents = extractBuildComponentsFromText(text);
    const componentsMap: Record<string, any> = {};

    // Prioritize real verified catalog products returned by /api/ai/chat (preserve full hardware specs!)
    const hasVerifiedCatalogBuild = Boolean(products && products.length >= 4);

    if (products && products.length > 0) {
      products.forEach((p) => {
        const slotKey = mapSlotFromText(`${p.category_slug || ''} ${p.category_name || ''} ${p.name}`);
        if (slotKey && !componentsMap[slotKey]) {
          const specParts: string[] = [];
          if (p.specs_summary) {
            specParts.push(p.specs_summary);
          } else {
            if (p.socket) specParts.push(`Socket ${p.socket}`);
            if (p.ram_type) specParts.push(p.ram_type);
            if (p.wattage) specParts.push(`${p.wattage}W`);
          }
          componentsMap[slotKey] = {
            key: slotKey,
            id: p.id,
            name: p.name,
            price: Number(p.price) || 0,
            tdp: Number(p.tdp) || (slotKey === 'cpu' ? 110 : slotKey === 'gpu' ? 200 : slotKey === 'mainboard' ? 45 : 15),
            specs: specParts.join(' | ') || p.category_name || 'Chính hãng',
            rawSpecs: p.specs,
            socket: p.socket || undefined,
            ramType: p.ram_type || undefined,
            wattage: p.wattage || undefined,
            image: p.image_url || DEFAULT_SLOT_IMAGES[slotKey],
            slug: p.slug,
          };
        }
      });
    }

    // Fill any slot parsed from Markdown text if missing from real products
    Object.keys(textComponents).forEach((slotKey) => {
      if (!componentsMap[slotKey]) {
        componentsMap[slotKey] = textComponents[slotKey];
      }
    });

    const key = matchPresetKeyFromText(text);
    const rawFallbackPreset = AI_BUILD_PRESETS[key] || AI_BUILD_PRESETS['25m'];

    if (!hasVerifiedCatalogBuild) {
      const lowerText = text.toLowerCase();
      const targetGpu = (lowerText.match(/(rtx\s*\d+|4090|4080|4070|4060|3060)/) || [])[0];
      const targetRam = (lowerText.match(/(16gb|32gb|64gb|128gb|\d+\s*gb)/) || [])[0];
      const targetStorage = (lowerText.match(/(1tb|2tb|4tb|\d+\s*tb)/) || [])[0];
      const aesthetic = lowerText.includes('trắng') || lowerText.includes('white') ? 'white' : undefined;
      const fallbackPreset = balanceSystemComponents(rawFallbackPreset, { targetGpu, targetRam, targetStorage, aesthetic });

      Object.keys(fallbackPreset.components).forEach((slotKey) => {
        if (!componentsMap[slotKey]) {
          componentsMap[slotKey] = fallbackPreset.components[slotKey];
        }
      });
    }

    const reconciledComponents = hasVerifiedCatalogBuild
      ? componentsMap
      : reconcileBuildComponents(componentsMap);

    const dynamicPreset = {
      id: `custom-ai-${Date.now()}`,
      title: 'Cấu hình đề xuất từ PCHub AI',
      budgetLabel: rawFallbackPreset.budgetLabel,
      verifiedCompatible: hasVerifiedCatalogBuild,
      replaceCoreSlots: true,
      totalPrice: Object.values(reconciledComponents).reduce((acc: number, c: any) => acc + (c.price || 0), 0),
      components: reconciledComponents,
    };

    try {
      localStorage.setItem('pchub_pending_ai_preset', JSON.stringify(dynamicPreset));
      window.dispatchEvent(new CustomEvent('pchub_apply_ai_preset', { detail: dynamicPreset }));
    } catch (e) {
      console.error('Failed to save preset to storage:', e);
    }
    setOpen(false);
    router.push('/build-pc');
  };

  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  };

  useEffect(() => {
    if (open) {
      scrollToBottom();
    }
  }, [messages, open, loading]);

  const sendMessage = async (text = input) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: Message = { from: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = messages
        .filter((m) => !m.isError)
        .slice(-8)
        .map((m) => ({
          role: m.from === 'user' ? ('user' as const) : ('model' as const),
          content: m.text,
        }));

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history,
          currentBuild: activeBuildList,
          sessionId: getOrCreateSessionId(),
        }),
      });

      const data = await res.json();

      if (data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            from: 'ai',
            text: data.reply,
            products: data.recommendedProducts,
            compatSummary: data.compatSummary || null,
          },
        ]);
      } else {
        throw new Error(data.error || 'API Error');
      }
    } catch (err: any) {
      console.error('PCHub AI Chat error:', err);
      setMessages((prev) => [
        ...prev,
        {
          from: 'ai',
          text: 'PCHub AI hiện đang cập nhật dữ liệu. Bạn vui lòng thử lại sau giây lát hoặc đặt câu hỏi cụ thể hơn nhé!',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sendMessage();
  };

  return (
    <>
      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 10000,
            background: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            paddingTop: 'clamp(64px, 8vh, 96px)',
            paddingBottom: '24px',
            animation: 'fadeIn 0.2s ease-out',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(980px, calc(100vw - 32px))',
              height: 'min(720px, calc(100vh - 110px))',
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '20px',
              overflow: 'hidden',
              boxShadow: '0 25px 60px -10px rgba(15, 23, 42, 0.4), 0 0 0 1px rgba(255,255,255,0.1)',
              display: 'flex',
              flexDirection: 'column',
              animation: 'scaleUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {/* Header */}
            <div
              style={{
                background: 'linear-gradient(135deg, #0055d4 0%, #1d4ed8 100%)',
                padding: '14px 24px',
                color: '#fff',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Bot size={22} />
                </div>
                <div>
                  <strong style={{ display: 'block', fontSize: '15px', fontWeight: 800 }}>
                    PCHub AI — Kỹ sư tư vấn phần cứng PC
                  </strong>
                  <span style={{ fontSize: '11.5px', color: '#dbeafe', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#4ade80' }} />
                    Đồng bộ kho hàng &amp; kiểm tra tương thích thời gian thực
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  type="button"
                  onClick={handleClearChat}
                  title="Làm mới cuộc trò chuyện"
                  style={{
                    color: '#fff',
                    padding: '8px',
                    cursor: 'pointer',
                    background: 'rgba(255,255,255,0.12)',
                    border: 'none',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <RefreshCw size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  title="Đóng (ESC)"
                  style={{
                    color: '#fff',
                    padding: '8px',
                    cursor: 'pointer',
                    background: 'rgba(255,255,255,0.12)',
                    border: 'none',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <X size={19} />
                </button>
              </div>
            </div>

            {/* Active <CURRENT_BUILD> indicator strip */}
            {activeBuildList.length > 0 && (
              <div
                style={{
                  background: '#eff6ff',
                  borderBottom: '1px solid #bfdbfe',
                  padding: '8px 24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  fontSize: '12px',
                  color: '#1e40af',
                  flexShrink: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <Cpu size={14} />
                  <span style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                    Đang kết nối Build PC ({activeBuildList.length} linh kiện · {activeBuildTotal.toLocaleString('vi-VN')}₫)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => sendMessage('Kiểm tra tương thích cấu hình mình đang chọn trên Build PC')}
                  disabled={loading}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    border: '1px solid #93c5fd',
                    background: '#ffffff',
                    color: '#1d4ed8',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Kiểm tra ngay
                </button>
              </div>
            )}

            {/* Messages */}
            <div ref={chatContainerRef} style={{ flex: 1, padding: '20px 24px', overflowY: 'auto', background: '#f8fafc' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {messages.map((message, index) => (
                  <div
                    key={`${message.from}-${index}`}
                    style={{
                      display: 'flex',
                      justifyContent: message.from === 'user' ? 'flex-end' : 'flex-start',
                    }}
                  >
                    {message.from === 'ai' && (
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          background: '#0055d4',
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: '10px',
                          flexShrink: 0,
                          marginTop: '2px',
                        }}
                      >
                        <Bot size={18} />
                      </div>
                    )}
                    <div
                      style={{
                        maxWidth: message.from === 'user' ? '78%' : '86%',
                        padding: '12px 16px',
                        borderRadius: message.from === 'user' ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
                        background: message.from === 'user' ? 'linear-gradient(135deg, #0055d4, #1d4ed8)' : '#ffffff',
                        color: message.from === 'user' ? '#ffffff' : '#1e293b',
                        border: message.from === 'user' ? 'none' : '1px solid #e2e8f0',
                        fontSize: '13.5px',
                        lineHeight: '1.6',
                        boxShadow: message.from === 'user' ? '0 4px 12px rgba(0,85,212,0.22)' : '0 2px 8px rgba(0,0,0,0.04)',
                      }}
                    >
                      {message.from === 'user' ? (
                        <span style={{ whiteSpace: 'pre-wrap' }}>{message.text}</span>
                      ) : (
                        renderFormattedText(message.text)
                      )}

                      {/* Compat Summary Card with Score Meter, PSU Load %, and Bottleneck % */}
                      {message.from === 'ai' && message.compatSummary && !message.compatSummary.isEmpty && (() => {
                        const cs = message.compatSummary;
                        const hasErr = cs.errors.length > 0;
                        const score =
                          typeof cs.compatibilityScore === 'number'
                            ? cs.compatibilityScore
                            : hasErr
                            ? 45
                            : cs.warnings.length > 0
                            ? 90
                            : 98;
                        const barColor = hasErr ? '#dc2626' : score >= 92 ? '#16a34a' : '#d97706';
                        const bgColor = hasErr ? '#fef2f2' : score >= 92 ? '#f0fdf4' : '#fffbeb';
                        const borderColor = hasErr ? '#fecaca' : score >= 92 ? '#bbf7d0' : '#fde68a';

                        return (
                          <div
                            style={{
                              marginTop: '12px',
                              padding: '12px 14px',
                              borderRadius: '12px',
                              background: bgColor,
                              border: `1px solid ${borderColor}`,
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '8px',
                              fontSize: '12px',
                              color: '#1e293b',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 800, color: barColor, fontSize: '12.5px' }}>
                                {hasErr ? <AlertTriangle size={15} /> : <ShieldCheck size={15} />}
                                Mức độ tương thích: {score}% — {cs.compatibilityLevel || (hasErr ? `${cs.errors.length} lỗi xung đột` : 'Tương thích hoàn toàn')}
                              </span>
                              {typeof cs.checksPassedCount === 'number' && typeof cs.checksTotalCount === 'number' && cs.checksTotalCount > 0 && (
                                <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569', background: 'rgba(255,255,255,0.75)', padding: '2px 8px', borderRadius: '999px', border: '1px solid rgba(148,163,184,0.35)' }}>
                                  Đạt {cs.checksPassedCount}/{cs.checksTotalCount} tiêu chí kỹ thuật
                                </span>
                              )}
                            </div>

                            {/* Score Progress Bar */}
                            <div style={{ width: '100%', height: '7px', borderRadius: '999px', background: 'rgba(148, 163, 184, 0.25)', overflow: 'hidden' }}>
                              <div
                                style={{
                                  width: `${Math.max(8, Math.min(100, score))}%`,
                                  height: '100%',
                                  borderRadius: '999px',
                                  background: barColor,
                                  transition: 'width 0.35s ease',
                                }}
                              />
                            </div>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px', fontSize: '11.5px', color: '#334155' }}>
                              <span>
                                Tải nguồn:{' '}
                                <strong>
                                  ~{cs.estimatedWattage}W
                                  {cs.psuWattage ? ` / ${cs.psuWattage}W (${cs.psuLoadPercent}% tải)` : ` (PSU ≥ ${cs.recommendedPsu}W)`}
                                </strong>
                              </span>
                              {cs.bottleneck?.level && (
                                <span>
                                  Độ nghẽn CPU–VGA: <strong>{cs.bottleneck.level}</strong>
                                </span>
                              )}
                              <span>
                                Tổng báo cáo: <strong>{cs.totalPrice.toLocaleString('vi-VN')}₫</strong>
                              </span>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Recommended Products Cards */}
                      {message.products && message.products.length > 0 && (
                        <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div style={{ fontSize: '12px', fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            🛒 Linh kiện trong kho PCHub:
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '10px' }}>
                            {message.products.map((prod) => (
                              <div
                                key={prod.id}
                                onClick={() => {
                                  setOpen(false);
                                  router.push(`/product/${prod.slug}`);
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '10px',
                                  padding: '10px 12px',
                                  background: '#f8fafc',
                                  border: '1px solid #e2e8f0',
                                  borderRadius: '10px',
                                  cursor: 'pointer',
                                }}
                              >
                                <img
                                  src={prod.image_url}
                                  alt={prod.name}
                                  style={{
                                    width: '44px',
                                    height: '44px',
                                    objectFit: 'contain',
                                    borderRadius: '6px',
                                    background: '#fff',
                                    padding: '2px',
                                    border: '1px solid #f1f5f9',
                                  }}
                                />
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {prod.name}
                                  </div>
                                  <div style={{ fontSize: '12px', fontWeight: 800, color: '#ef4444', marginTop: '2px' }}>
                                    {prod.price ? `${prod.price.toLocaleString('vi-VN')}₫` : 'Liên hệ'}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => handleAddToCart(e, prod)}
                                  style={{
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    color: addedId === prod.id ? '#16a34a' : '#2563eb',
                                    background: addedId === prod.id ? '#dcfce7' : '#eff6ff',
                                    border: addedId === prod.id ? '1px solid #86efac' : '1px solid #bfdbfe',
                                    padding: '4px 8px',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '3px',
                                    flexShrink: 0,
                                  }}
                                >
                                  {addedId === prod.id ? <Check size={12} /> : <ShoppingCart size={12} />}
                                  <span>{addedId === prod.id ? 'Đã thêm' : '+ Giỏ'}</span>
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Apply Build to PC Builder (only when reply contains >= 3 distinct PC component slots) */}
                      {message.from === 'ai' &&
                        index > 0 &&
                        (Object.keys(extractBuildComponentsFromText(message.text)).length >= 3 ||
                          (message.products &&
                            new Set(
                              message.products
                                .map((p) => mapSlotFromText(`${p.category_slug || ''} ${p.category_name || ''} ${p.name}`))
                                .filter(Boolean)
                            ).size >= 3)) && (
                          <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px dashed #cbd5e1' }}>
                            <button
                              type="button"
                              onClick={() => handleApplyBuild(message.text, message.products)}
                              style={{
                                width: '100%',
                                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: '8px',
                                padding: '10px 16px',
                                fontSize: '13px',
                                fontWeight: 800,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px',
                              }}
                            >
                              <Sparkles size={15} />
                              <span>⚡ Áp Dụng Cấu Hình Này Vào PC Builder →</span>
                            </button>
                          </div>
                        )}
                    </div>
                  </div>
                ))}

                {loading && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '13px', paddingLeft: '42px' }}>
                    <Loader2 size={16} className="animate-spin" style={{ color: '#0055d4' }} />
                    <span>PCHub AI đang đối chiếu kho hàng &amp; kiểm tra tương thích...</span>
                  </div>
                )}
              </div>
            </div>

            {/* Quick chips & Input */}
            <div style={{ padding: '14px 24px', borderTop: '1px solid #e2e8f0', background: '#fff', flexShrink: 0 }}>
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '8px', scrollbarWidth: 'none' }}>
                {QUICK_QUESTIONS.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => sendMessage(question.replace(/^[\s\S]*?\s/, ''))}
                    disabled={loading}
                    style={{
                      whiteSpace: 'nowrap',
                      border: '1px solid #bfdbfe',
                      color: '#1d4ed8',
                      background: '#eff6ff',
                      borderRadius: '20px',
                      padding: '6px 14px',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: loading ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {question}
                  </button>
                ))}
              </div>

              <form onSubmit={submit} style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="ai-chat-input"
                  autoComplete="off"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Hỏi PCHub AI về build PC theo nhu cầu/ngân sách, so sánh hãng hoặc kiểm tra tương thích..."
                  disabled={loading}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    border: '1.5px solid #cbd5e1',
                    borderRadius: '12px',
                    padding: '12px 16px',
                    fontSize: '13.5px',
                    outline: 'none',
                    color: '#0f172a',
                    background: loading ? '#f8fafc' : '#ffffff',
                  }}
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Gửi câu hỏi"
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    color: '#fff',
                    background: loading || !input.trim() ? '#94a3b8' : 'linear-gradient(135deg, #0055d4, #1d4ed8)',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
                  }}
                >
                  {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Floating Button */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Đóng AI Advisor' : 'Mở AI Advisor'}
        className="ai-chat-floating-btn"
        style={{
          position: 'fixed',
          right: '22px',
          bottom: '22px',
          zIndex: 1001,
          width: '54px',
          height: '54px',
          borderRadius: '50%',
          background: '#0055d4',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          boxShadow: '0 8px 24px rgba(0,85,212,.4)',
          border: '2px solid #ffffff',
        }}
      >
        {open ? <ChevronDown size={24} /> : <MessageCircle size={24} />}
      </button>
    </>
  );
}
