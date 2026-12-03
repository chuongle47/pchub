import { NextRequest, NextResponse } from 'next/server';
import { askGeminiPCHubAdvisor } from '@/lib/gemini';
import { getProducts } from '@/lib/db';
import { getProductImage } from '@/lib/product-ui';
import { parseUserHardwareIntent, KNOWN_BRANDS_CONFIG } from '@/lib/ai-query-parser';
import { matchPresetKeyFromText } from '@/lib/buildPresets';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  CatalogProduct,
  CompatRuleRow,
  checkBuild,
  filterCatalogForCurrentBuild,
  formatCatalogForPrompt,
  formatCurrentBuild,
  formatReport,
} from '@/lib/compatibility';

export const dynamic = 'force-dynamic';

function mapRecommendedProduct(p: any) {
  return {
    id: String(p.id),
    name: p.name,
    slug: p.slug,
    price: Number(p.price) || 0,
    original_price: Number(p.original_price || p.originalPrice || 0),
    image_url: getProductImage({
      name: p.name,
      category_name: p.category_name,
      category_slug: p.category_slug,
      brand_name: p.brand_name,
      image_url: p.image_url || p.image || (Array.isArray(p.images) ? p.images[0] : undefined),
    }),
    category_name: p.category_name || 'Linh kiện',
    category_slug: p.category_slug,
    brand_name: p.brand_name || 'Chính hãng',
  };
}

function selectRepresentativeCatalog(
  filteredProducts: CatalogProduct[],
  intent: ReturnType<typeof parseUserHardwareIntent>,
  message: string,
  maxItems = 110
): CatalogProduct[] {
  const lowerMsg = message.toLowerCase();
  const scored = filteredProducts.map((p) => {
    const pName = (p.name || '').toLowerCase();
    const pCat = `${p.category_slug || ''} ${p.category_name || ''}`.toLowerCase();
    const pBrand = (p.brand_name || '').toLowerCase();
    let score = p.stock !== undefined && Number(p.stock) <= 0 ? -50 : 10;

    if (intent.category && intent.category !== 'pc_build') {
      if (pCat.includes(intent.category) || pName.includes(intent.category)) {
        score += 120;
      }
    }
    if (intent.brand && (pBrand.includes(intent.brand.toLowerCase()) || pName.includes(intent.brand.toLowerCase()))) {
      score += 100;
    }
    if (intent.targetPrice && p.price > 0) {
      const diff = Math.abs(p.price - intent.targetPrice) / intent.targetPrice;
      if (diff <= 0.35) score += 60;
    }
    if (intent.maxPrice && p.price > 0 && p.price <= intent.maxPrice) {
      score += 40;
    }

    const tokens = lowerMsg.split(/[\s,.\-_/]+/).filter((t) => t.length >= 2);
    for (const tk of tokens) {
      if (pName.includes(tk)) score += 25;
    }
    return { p, score };
  });

  scored.sort((a, b) => b.score - a.score);

  // Ensure diverse PC slots are always represented alongside query-matched top picks
  const pickedMap = new Map<string, CatalogProduct>();
  const coreSlots = ['cpu', 'mainboard', 'ram', 'gpu', 'vga', 'ssd', 'storage', 'psu', 'nguồn', 'case', 'cooling', 'tản'];
  const slotBuckets: Record<string, CatalogProduct[]> = {};

  for (const { p } of scored) {
    const c = `${p.category_slug || ''} ${p.category_name || ''}`.toLowerCase();
    const key = coreSlots.find((s) => c.includes(s)) || 'other';
    slotBuckets[key] = slotBuckets[key] || [];
    if (slotBuckets[key].length < 10) {
      slotBuckets[key].push(p);
    }
  }

  // First take top 45 overall query matches
  for (const { p } of scored.slice(0, 45)) {
    pickedMap.set(p.id, p);
  }
  // Then ensure up to 8 candidates per hardware category up to maxItems
  for (const bucket of Object.values(slotBuckets)) {
    for (const p of bucket) {
      if (pickedMap.size >= maxItems) break;
      if (!pickedMap.has(p.id)) pickedMap.set(p.id, p);
    }
  }

  return Array.from(pickedMap.values()).slice(0, maxItems);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, history = [], currentBuild = [] } = body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return NextResponse.json({ error: 'Nội dung câu hỏi không được để trống' }, { status: 400 });
    }

    const admin = createAdminClient();

    // 1. Load AI Settings & Compatibility Rules
    let adminCustomPrompt = '';
    let isAiEnabled = true;
    let compatRules: CompatRuleRow[] = [];

    try {
      const [{ data: aiSettings }, { data: rules }] = await Promise.all([
        admin.from('ai_settings').select('*').eq('id', 1).maybeSingle(),
        admin.from('compat_rules').select('*').eq('is_active', true),
      ]);
      if (aiSettings) {
        if (aiSettings.enabled === false) isAiEnabled = false;
        if (aiSettings.system_prompt) adminCustomPrompt = aiSettings.system_prompt;
      }
      if (Array.isArray(rules)) compatRules = rules;
    } catch {}

    if (!isAiEnabled) {
      return NextResponse.json({
        reply: 'Trợ lý AI PCHub hiện đang được bảo trì để nâng cấp dữ liệu. Quý khách vui lòng liên hệ hotline hoặc nhân viên tư vấn để được hỗ trợ trực tiếp.',
        modelUsed: 'system',
        recommendedProducts: [],
        timestamp: new Date().toISOString(),
      });
    }

    // 2. Intent Detection + Conversational Memory
    const currentIntent = parseUserHardwareIntent(message.trim());
    const lowerMessage = message.trim().toLowerCase();

    let hadPastBuild = false;
    let pastPresetKey: string | undefined = undefined;
    if (Array.isArray(history) && history.length > 0) {
      for (let i = history.length - 1; i >= 0; i--) {
        const turn = history[i];
        const turnText = typeof turn.content === 'string' ? turn.content : typeof turn.text === 'string' ? turn.text : '';
        if (turnText) {
          const pastIntent = parseUserHardwareIntent(turnText);
          if (
            pastIntent.isPcBuild ||
            turnText.toLowerCase().includes('cấu hình') ||
            turnText.toLowerCase().includes('bảng linh kiện') ||
            turnText.includes('build-pc')
          ) {
            hadPastBuild = true;
            pastPresetKey = matchPresetKeyFromText(turnText);
            break;
          }
        }
      }
    }

    const isComponentSwapOrCustomization =
      hadPastBuild &&
      /(muốn|đổi|thay|chuyển|lấy|dùng|nâng|hạ|thêm|bớt|chọn|amd|intel|ryzen|nvidia|rtx|vỏ|case|tản|nguồn|ram|ssd|main|trắng|đen|triệu|tr)/i.test(
        lowerMessage
      ) &&
      !(
        /(chuột|bàn phím|tai nghe|loa)/i.test(lowerMessage) &&
        !/(cấu hình|pc|máy)/i.test(lowerMessage)
      );

    const isCurrentExplicitBuild =
      currentIntent.isPcBuild || currentIntent.category === 'pc_build' || isComponentSwapOrCustomization;
    const hasCurrentExplicitCat =
      Boolean(currentIntent.category && currentIntent.category !== 'pc_build') && !isComponentSwapOrCustomization;

    let inheritedCategory = isComponentSwapOrCustomization ? 'pc_build' : currentIntent.category;
    let inheritedCategoryName = isComponentSwapOrCustomization ? 'PC Trọn Bộ' : currentIntent.categoryName;
    let inheritedBrand = isComponentSwapOrCustomization ? undefined : currentIntent.brand;
    let inheritedBrandSlug = isComponentSwapOrCustomization ? undefined : currentIntent.brandSlug;
    let isPcBuild = isCurrentExplicitBuild;

    if (!isComponentSwapOrCustomization && (!hasCurrentExplicitCat || !inheritedBrand || !isPcBuild) && Array.isArray(history)) {
      for (let i = history.length - 1; i >= 0; i--) {
        const turn = history[i];
        const turnText = typeof turn.content === 'string' ? turn.content : typeof turn.text === 'string' ? turn.text : '';
        if (!turnText || isCurrentExplicitBuild || hasCurrentExplicitCat) break;
        const pastIntent = parseUserHardwareIntent(turnText);
        if (!inheritedCategory && pastIntent.category && pastIntent.category !== 'pc_build') {
          inheritedCategory = pastIntent.category;
          inheritedCategoryName = pastIntent.categoryName;
        }
        if (!inheritedBrand && pastIntent.brand) {
          inheritedBrand = pastIntent.brand;
          inheritedBrandSlug = pastIntent.brandSlug;
        }
        if (!isPcBuild && pastIntent.isPcBuild) {
          isPcBuild = pastIntent.isPcBuild;
        }
      }
    }

    const intent = {
      ...currentIntent,
      category: isCurrentExplicitBuild ? 'pc_build' : inheritedCategory || currentIntent.category,
      categoryName: isCurrentExplicitBuild ? 'PC Trọn Bộ' : inheritedCategoryName || currentIntent.categoryName,
      brand: isCurrentExplicitBuild ? undefined : currentIntent.brand || inheritedBrand,
      brandSlug: isCurrentExplicitBuild ? undefined : currentIntent.brandSlug || inheritedBrandSlug,
      isPcBuild: isCurrentExplicitBuild || isPcBuild,
    };

    // 3. Load Real Product Catalog from Supabase
    const mainResult = await getProducts({ limit: 1000 });
    const allProducts: CatalogProduct[] = (mainResult?.products || []) as CatalogProduct[];

    const byId = new Map<string, CatalogProduct>();
    const bySlug = new Map<string, CatalogProduct>();
    for (const p of allProducts) {
      byId.set(String(p.id), p);
      if (p.slug) bySlug.set(String(p.slug), p);
    }

    // 4. Resolve <CURRENT_BUILD> & run checkBuild -> <COMPAT_REPORT>
    const currentBuildProducts: CatalogProduct[] = [];
    if (Array.isArray(currentBuild)) {
      for (const rawItem of currentBuild) {
        if (!rawItem) continue;
        const matched =
          (rawItem.id && byId.get(String(rawItem.id))) ||
          (rawItem.slug && bySlug.get(String(rawItem.slug))) ||
          allProducts.find((p) => rawItem.name && p.name.toLowerCase() === String(rawItem.name).toLowerCase());

        if (matched) {
          currentBuildProducts.push({ ...matched, slot: rawItem.slot || matched.slot });
        } else if (rawItem.name) {
          currentBuildProducts.push({
            id: String(rawItem.id || `custom-${currentBuildProducts.length}`),
            name: String(rawItem.name),
            price: Number(rawItem.price || 0),
            category_name: rawItem.category || rawItem.slot || 'Linh kiện',
            slot: rawItem.slot,
          });
        }
      }
    }

    const initialCompatReport = checkBuild(currentBuildProducts, compatRules);
    const currentBuildText = formatCurrentBuild(currentBuildProducts);
    const compatReportText = formatReport(initialCompatReport);

    // 5. Filter <CATALOG> to be compatible with <CURRENT_BUILD> & prioritize query matches
    const compatibleCatalog = filterCatalogForCurrentBuild(allProducts, currentBuildProducts);
    const promptCatalogProducts = selectRepresentativeCatalog(compatibleCatalog, intent, message.trim(), 110);
    const catalogContext = formatCatalogForPrompt(promptCatalogProducts);

    // 6. Ask Gemini PCHub AI Advisor (with check_build tool & verified local fallback)
    const advisorResult = await askGeminiPCHubAdvisor(message.trim(), history, catalogContext, intent, {
      currentBuildText,
      compatReportText,
      catalogProducts: promptCatalogProducts,
      compatRules,
      adminCustomPrompt,
      initialCompatReport,
    });

    // 7. Resolve Recommended Product Cards strictly from Real Catalog
    const replyLower = (advisorResult.text || '').toLowerCase();
    const isBuildQuery =
      intent.isPcBuild ||
      /build|cấu hình|lắp máy/i.test(lowerMessage) ||
      Boolean(advisorResult.verifiedBuildProducts?.length);

    let recommendedProducts: any[] = [];
    if (advisorResult.verifiedBuildProducts && advisorResult.verifiedBuildProducts.length > 0) {
      recommendedProducts = advisorResult.verifiedBuildProducts.slice(0, 8).map(mapRecommendedProduct);
    } else {
      const recScored = promptCatalogProducts
        .map((p) => {
          const pName = (p.name || '').toLowerCase();
          const pCat = `${p.category_slug || ''} ${p.category_name || ''}`.toLowerCase();
          const pBrand = (p.brand_name || '').toLowerCase();
          let score = 0;

          if (replyLower.includes(pName) && pName.length >= 4) score += 300;
          if (intent.category && intent.category !== 'pc_build' && pCat.includes(intent.category)) score += 120;
          if (intent.brand && (pBrand.includes(intent.brand.toLowerCase()) || pName.includes(intent.brand.toLowerCase()))) {
            score += 100;
          }
          if (intent.maxPrice && p.price > intent.maxPrice * 1.1) score -= 200;

          const words = pName.split(/[\s\-_\/,.]+/).filter((w) => w.length >= 3);
          for (const w of words) {
            if (replyLower.includes(w)) score += 15;
          }

          return { p, score };
        })
        .filter((x) => x.score >= (isBuildQuery ? 45 : 80))
        .sort((a, b) => b.score - a.score);

      const seenNames = new Set<string>();
      for (const { p } of recScored) {
        if (!seenNames.has(p.name)) {
          seenNames.add(p.name);
          recommendedProducts.push(mapRecommendedProduct(p));
        }
        if (recommendedProducts.length >= (isBuildQuery ? 8 : 4)) break;
      }
    }

    const activeReport =
      advisorResult.verifiedCompatReport || (!initialCompatReport.isEmpty ? initialCompatReport : null);

    return NextResponse.json(
      {
        reply: advisorResult.text,
        modelUsed: advisorResult.modelUsed,
        recommendedProducts,
        compatSummary: activeReport,
        timestamp: new Date().toISOString(),
      },
      { headers: { 'Content-Type': 'application/json; charset=utf-8' } }
    );
  } catch (err: any) {
    console.error('[PCHub AI Chat Endpoint Error]:', err);
    return NextResponse.json(
      {
        reply:
          'Hệ thống PCHub AI hiện đang bận xử lý dữ liệu. Bạn vui lòng thử lại sau giây lát hoặc liên hệ nhân viên PCHub để được hỗ trợ ngay!',
        error: err.message,
      },
      { status: 500 }
    );
  }
}
