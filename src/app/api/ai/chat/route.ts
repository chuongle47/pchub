import { NextRequest, NextResponse } from 'next/server';
import { askGeminiPCHubAdvisor } from '@/lib/gemini';
import { getProductImage } from '@/lib/product-ui';
import { parseUserHardwareIntent } from '@/lib/ai-query-parser';
import { matchPresetKeyFromText } from '@/lib/buildPresets';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import {
  CatalogProduct,
  CompatRuleRow,
  buildUserStateSummary,
  checkBuild,
  extractDdrType,
  extractSocket,
  extractTdp,
  extractWattage,
  filterCatalogForCurrentBuild,
  formatCatalogForPrompt,
  formatCurrentBuild,
  formatReport,
  formatSpecsSummary,
  parsePchubActionIds,
} from '@/lib/compatibility';

export const dynamic = 'force-dynamic';

function mapRecommendedProduct(p: any) {
  const slot = getSlotBucketKey(p);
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
    specs: p.specs || {},
    specs_summary: formatSpecsSummary(p),
    socket: extractSocket(p),
    ram_type: extractDdrType(p),
    wattage: extractWattage(p),
    tdp: extractTdp(p, slot),
  };
}

async function loadFullCatalog(admin: ReturnType<typeof createAdminClient>): Promise<CatalogProduct[]> {
  const selectCols =
    'id, name, slug, sku, price, sale_price, stock, warranty_months, specs, images, is_hot, is_active, category:categories(id, name, slug), brand:brands(id, name, slug)';

  // Load up to 3,000 active products in parallel (Supabase caps single query at 1,000 rows)
  const pages = await Promise.all([
    admin.from('products').select(selectCols).eq('is_active', true).order('price', { ascending: true }).range(0, 999),
    admin.from('products').select(selectCols).eq('is_active', true).order('price', { ascending: true }).range(1000, 1999),
    admin.from('products').select(selectCols).eq('is_active', true).order('price', { ascending: true }).range(2000, 2999),
  ]);

  const rawRows: any[] = [];
  for (const res of pages) {
    if (Array.isArray(res.data)) rawRows.push(...res.data);
  }

  return rawRows.map((p: any) => {
    const cat = Array.isArray(p.category) ? p.category[0] : p.category;
    const b = Array.isArray(p.brand) ? p.brand[0] : p.brand;
    const images = Array.isArray(p.images) ? p.images : [];
    const salePrice = p.sale_price && Number(p.sale_price) > 0 ? Number(p.sale_price) : null;
    const origPrice = Number(p.price || 0);

    return {
      id: String(p.id),
      name: p.name,
      slug: p.slug,
      sku: p.sku || '',
      category_name: cat?.name || 'Linh kiện',
      category_slug: cat?.slug || 'linh-kien',
      brand_name: b?.name || 'Chính hãng',
      brand_slug: b?.slug || 'khac',
      price: salePrice && salePrice < origPrice ? salePrice : origPrice,
      original_price: origPrice,
      sale_price: salePrice,
      stock: Number(p.stock ?? 10),
      warranty_months: Number(p.warranty_months ?? 36),
      specs: p.specs || {},
      images,
      image_url: images[0] || '/images/cpu-box.jpg',
    } as CatalogProduct & { images: string[]; image_url: string };
  });
}

function getSlotBucketKey(p: CatalogProduct): string {
  const c = `${p.category_slug || ''} ${p.category_name || ''}`.toLowerCase();
  if (c.includes('cpu') || c.includes('vi xử lý')) return 'cpu';
  if (c.includes('gpu') || c.includes('vga') || c.includes('card màn')) return 'gpu';
  if (c.includes('mainboard') || c.includes('bo mạch')) return 'mainboard';
  if (c.includes('ram') || c.includes('bộ nhớ')) return 'ram';
  if (c.includes('storage') || c.includes('ssd') || c.includes('hdd') || c.includes('ổ cứng')) return 'storage';
  if (c.includes('psu') || c.includes('nguồn')) return 'psu';
  if (c.includes('case') || c.includes('vỏ')) return 'case';
  if (c.includes('cooling') || c.includes('tản')) return 'cooling';
  if (c.includes('monitor') || c.includes('màn')) return 'monitor';
  if (c.includes('gear') || c.includes('chuột') || c.includes('phím')) return 'gear';
  if (c.includes('headset') || c.includes('tai nghe') || c.includes('audio')) return 'headset';
  return 'other';
}

function selectRepresentativeCatalog(
  filteredProducts: CatalogProduct[],
  intent: ReturnType<typeof parseUserHardwareIntent>,
  message: string,
  maxItems = 135,
  history: any[] = []
): CatalogProduct[] {
  const lowerMsg = message.toLowerCase();
  const isBuild =
    !intent.isComparison &&
    !intent.isSingleComponentQuery &&
    (intent.isPcBuild || /\b(build|cấu hình|lắp máy|dàn pc|dàn máy|bộ pc)\b/i.test(lowerMsg));
  const budget = intent.targetPrice || intent.maxPrice || 25000000;

  // Multi-brand / Comparison query (e.g. "so sánh giữa chip AMD và Intel tầm 10 triệu"):
  // Select balanced in-stock products from EVERY compared brand around the target price!
  if (!isBuild && (intent.isComparison || (intent.comparedBrands && intent.comparedBrands.length >= 2))) {
    const targetSlot = intent.category && intent.category !== 'pc_build' ? intent.category : null;
    const inStock = filteredProducts.filter((p) => (p.stock === undefined || Number(p.stock) > 0) && p.price > 0);
    const catPool = targetSlot
      ? inStock.filter((p) => {
          const s = getSlotBucketKey(p);
          const cTxt = `${s} ${p.category_slug || ''} ${p.category_name || ''}`.toLowerCase();
          return s === targetSlot || cTxt.includes(targetSlot);
        })
      : inStock;

    const activePool = catPool.length > 0 ? catPool : inStock;
    const picked = new Map<string, CatalogProduct>();
    const refPrice = intent.targetPrice || intent.maxPrice || intent.minPrice || 0;

    const sortByRefPrice = (arr: CatalogProduct[]) =>
      refPrice > 0
        ? [...arr].sort((a, b) => Math.abs(a.price - refPrice) - Math.abs(b.price - refPrice))
        : [...arr].sort((a, b) => a.price - b.price);

    if (intent.comparedBrands && intent.comparedBrands.length >= 2) {
      const perBrandCap = Math.max(12, Math.floor(maxItems / intent.comparedBrands.length));
      for (const bName of intent.comparedBrands) {
        const bLow = bName.toLowerCase();
        const brandItems = activePool.filter((p) => {
          const txt = `${p.brand_name || ''} ${p.name}`.toLowerCase();
          if (bLow === 'nvidia') return /nvidia|geforce|rtx|gtx/.test(txt);
          if (bLow === 'amd') return /amd|ryzen|radeon|\brx\s*\d/.test(txt);
          if (bLow === 'intel') return /intel|core\s*i|core\s*ultra/.test(txt);
          return txt.includes(bLow);
        });
        for (const item of sortByRefPrice(brandItems).slice(0, perBrandCap)) {
          picked.set(item.id, item);
        }
      }
    } else if (Array.isArray(history) && history.length > 0) {
      // Prioritize products explicitly mentioned in recent conversation turns (e.g. "so sánh 2 chip")
      for (let i = history.length - 1; i >= Math.max(0, history.length - 6); i--) {
        const turnTxt = String(history[i]?.content || history[i]?.text || '').toLowerCase();
        if (!turnTxt) continue;
        for (const item of activePool) {
          if (item.name && turnTxt.includes(item.name.toLowerCase()) && !picked.has(item.id)) {
            picked.set(item.id, item);
          }
        }
      }
    }

    for (const item of sortByRefPrice(activePool)) {
      if (picked.size >= maxItems) break;
      if (!picked.has(item.id)) picked.set(item.id, item);
    }

    return Array.from(picked.values()).slice(0, maxItems);
  }

  if (isBuild) {
    const slotRatios: Record<string, number> = {
      gpu: 0.38,
      cpu: 0.22,
      mainboard: 0.13,
      ram: 0.08,
      storage: 0.07,
      psu: 0.06,
      case: 0.03,
      cooling: 0.03,
    };

    const pickedMap = new Map<string, CatalogProduct>();
    const bySlot: Record<string, CatalogProduct[]> = {};

    for (const p of filteredProducts) {
      if (p.stock !== undefined && Number(p.stock) <= 0) continue;
      if (!p.price || p.price <= 0) continue;
      const s = getSlotBucketKey(p);
      bySlot[s] = bySlot[s] || [];
      bySlot[s].push(p);
    }

    // For each of the 8 PC slots, include items right around target budget (above & below) for smooth step-up/down optimization
    const preferIntelCpu = /\b(intel|core\s*i|core\s*ultra)\b/i.test(lowerMsg);
    const preferAmdCpu = /\b(amd|ryzen|athlon)\b/i.test(lowerMsg);
    const preferNvidiaGpu = /\b(nvidia|geforce|rtx|gtx)\b/i.test(lowerMsg);
    const preferAmdGpu = /\b(radeon|\brx\s*\d)\b/i.test(lowerMsg);

    for (const [slot, ratio] of Object.entries(slotRatios)) {
      const target = budget * ratio;
      let slotPool = bySlot[slot] || [];
      if (slot === 'cpu' && preferIntelCpu && !preferAmdCpu) {
        const intelOnly = slotPool.filter((p) => /intel|core/i.test(`${p.brand_name || ''} ${p.name}`));
        if (intelOnly.length > 0) slotPool = intelOnly;
      } else if (slot === 'cpu' && preferAmdCpu && !preferIntelCpu) {
        const amdOnly = slotPool.filter((p) => /amd|ryzen|athlon/i.test(`${p.brand_name || ''} ${p.name}`));
        if (amdOnly.length > 0) slotPool = amdOnly;
      } else if (slot === 'gpu' && preferNvidiaGpu && !preferAmdGpu) {
        const nvOnly = slotPool.filter((p) => /nvidia|geforce|rtx|gtx/i.test(`${p.brand_name || ''} ${p.name}`));
        if (nvOnly.length > 0) slotPool = nvOnly;
      } else if (slot === 'gpu' && preferAmdGpu && !preferNvidiaGpu) {
        const amdGpuOnly = slotPool.filter((p) => /amd|radeon|\brx\s*\d/i.test(`${p.brand_name || ''} ${p.name}`));
        if (amdGpuOnly.length > 0) slotPool = amdGpuOnly;
      }

      const pool = [...slotPool].sort((a, b) => Math.abs(a.price - target) - Math.abs(b.price - target));
      const budgetWindow = pool.slice(0, 7);

      // Also include a few lower and higher price anchors in that slot for flexibility
      const byPriceAsc = [...slotPool].sort((a, b) => a.price - b.price);
      const step = Math.max(1, Math.floor(byPriceAsc.length / 3));
      const anchors = [
        byPriceAsc[0],
        byPriceAsc[step],
        byPriceAsc[Math.min(byPriceAsc.length - 1, step * 2)],
      ].filter(Boolean);

      for (const item of [...budgetWindow, ...anchors]) {
        if (!pickedMap.has(item.id)) pickedMap.set(item.id, item);
      }
    }

    // Also include up to 10 query keyword matches (e.g., specific GPU/CPU model mentioned)
    const tokens = lowerMsg.split(/[\s,.\-_/]+/).filter((t) => t.length >= 3);
    for (const p of filteredProducts) {
      if (pickedMap.size >= maxItems) break;
      const pName = p.name.toLowerCase();
      if (tokens.some((tk) => pName.includes(tk)) && !pickedMap.has(p.id)) {
        pickedMap.set(p.id, p);
      }
    }

    return Array.from(pickedMap.values()).slice(0, maxItems);
  }

  // Non-build single-category / peripheral / brand / question queries
  const scored = filteredProducts.map((p) => {
    const pName = (p.name || '').toLowerCase();
    const pCat = `${p.category_slug || ''} ${p.category_name || ''}`.toLowerCase();
    const pBrand = (p.brand_name || '').toLowerCase();
    let score = p.stock !== undefined && Number(p.stock) <= 0 ? -50 : 10;

    if (intent.category && intent.category !== 'pc_build') {
      if (pCat.includes(intent.category) || pName.includes(intent.category)) score += 150;
    }
    if (intent.brand && (pBrand.includes(intent.brand.toLowerCase()) || pName.includes(intent.brand.toLowerCase()))) {
      score += 120;
    }
    if (intent.targetPrice && p.price > 0) {
      const diff = Math.abs(p.price - intent.targetPrice) / intent.targetPrice;
      if (diff <= 0.35) score += 80;
    }
    if (intent.maxPrice && p.price > 0 && p.price <= intent.maxPrice) {
      score += 50;
    }

    const tokens = lowerMsg.split(/[\s,.\-_/]+/).filter((t) => t.length >= 2);
    for (const tk of tokens) {
      if (pName.includes(tk)) score += 25;
    }
    return { p, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, maxItems).map((x) => x.p);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, history = [], currentBuild = [], sessionId } = body;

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
            (turn.role === 'user' && pastIntent.isPcBuild) ||
            turnText.includes('pchub-action') ||
            turnText.includes('| Loại | Sản phẩm | Giá |')
          ) {
            hadPastBuild = true;
            pastPresetKey = matchPresetKeyFromText(turnText);
            break;
          }
          if (turn.role === 'user' && pastIntent.category && pastIntent.category !== 'pc_build') {
            break;
          }
        }
      }
    }

    // Only treat a follow-up turn as modifying the previous PC build if the user explicitly uses a swap/modify verb
    // OR expresses a component preference ("muốn dùng chip amd", "dùng card nvidia", "lấy ram 32gb") right after seeing a PC build
    // AND is NOT asking a standalone comparison or general advisory question!
    const isHardGuardrailTurn = Boolean(
      currentIntent.isPromptInjection ||
        currentIntent.hasInvalidBudget ||
        currentIntent.isOutOfDomain ||
        currentIntent.isPhysicalOrTechGuideQuery ||
        currentIntent.isBottleneckQuery ||
        currentIntent.isProductLookupQuery
    );

    const isFollowUpBuildPreference =
      !isHardGuardrailTurn &&
      hadPastBuild &&
      !currentIntent.isComparison &&
      !currentIntent.isCompatibilityCheckQuery &&
      !currentIntent.isPolicyQuestion &&
      !currentIntent.isBrandAdviceQuestion &&
      /\b(muốn\s*dùng|dùng|chạy|xài|lấy|chọn|thích|ưu\s*tiên|đổi|thay|chuyển\s*sang|nâng|hạ|thêm|bớt|bỏ|rẻ\s*hơn|mạnh\s*hơn|tăng\s*lên|giảm\s*xuống)\b/i.test(
        lowerMessage
      ) &&
      !/\b(tư\s*vấn\s*lẻ|mua\s*lẻ|giá\s*bao\s*nhiêu|có\s*những\s*mẫu\s*nào|liệt\s*kê)\b/i.test(lowerMessage);

    const isStandaloneQuestion =
      isHardGuardrailTurn ||
      Boolean(currentIntent.isCompatibilityCheckQuery) ||
      Boolean(currentIntent.isComparison) ||
      Boolean(currentIntent.isPolicyQuestion) ||
      Boolean(currentIntent.isBrandAdviceQuestion) ||
      /\b(so\s*sánh|khác\s*gì|khác\s*nhau|vs|versus|là\s*gì|giá\s*bao\s*nhiêu|nên\s*mua\s*hãng\s*nào|tư\s*vấn\s*lẻ)\b/i.test(
        lowerMessage
      ) ||
      (Boolean(currentIntent.isSingleComponentQuery) &&
        !isFollowUpBuildPreference &&
        !/\b(đổi|thay|bỏ|giữ|nâng\s*ngân\s*sách|hạ\s*ngân\s*sách|tăng\s*ngân\s*sách|giảm\s*ngân\s*sách|trong\s*cấu\s*hình|của\s*bộ)\b/i.test(
          lowerMessage
        ));

    const isComponentSwapOrCustomization =
      hadPastBuild &&
      !isStandaloneQuestion &&
      isFollowUpBuildPreference &&
      !(
        /(chuột|bàn phím|tai nghe|loa)/i.test(lowerMessage) &&
        !/(cấu hình|pc|máy)/i.test(lowerMessage)
      );

    const isCurrentExplicitBuild =
      !isStandaloneQuestion &&
      (currentIntent.isPcBuild || currentIntent.category === 'pc_build' || isComponentSwapOrCustomization);
    const hasCurrentExplicitCat =
      Boolean(currentIntent.category && currentIntent.category !== 'pc_build') && !isComponentSwapOrCustomization;

    let inheritedCategory = isComponentSwapOrCustomization ? 'pc_build' : currentIntent.category;
    let inheritedCategoryName = isComponentSwapOrCustomization ? 'PC Trọn Bộ' : currentIntent.categoryName;
    let inheritedBrand =
      isComponentSwapOrCustomization || (currentIntent.comparedBrands?.length || 0) >= 2
        ? undefined
        : currentIntent.brand;
    let inheritedBrandSlug =
      isComponentSwapOrCustomization || (currentIntent.comparedBrands?.length || 0) >= 2
        ? undefined
        : currentIntent.brandSlug;
    let isPcBuild = isCurrentExplicitBuild;

    // Always inherit single-component category & price range from recent turns if current query omits them (e.g. "còn hãng asus thì sao?", "so sánh với msi?")
    let inheritedMinPrice = currentIntent.minPrice;
    let inheritedMaxPrice = currentIntent.maxPrice;
    let inheritedTargetPrice = currentIntent.targetPrice;

    if (!isHardGuardrailTurn && !hasCurrentExplicitCat && !isCurrentExplicitBuild && Array.isArray(history)) {
      for (let i = history.length - 1; i >= 0; i--) {
        const turn = history[i];
        const turnText = typeof turn.content === 'string' ? turn.content : typeof turn.text === 'string' ? turn.text : '';
        if (!turnText || turn.role !== 'user') continue;
        const pastIntent = parseUserHardwareIntent(turnText);
        if (pastIntent.category && pastIntent.category !== 'pc_build') {
          inheritedCategory = pastIntent.category;
          inheritedCategoryName = pastIntent.categoryName;
          if (!inheritedTargetPrice && !inheritedMaxPrice && !inheritedMinPrice) {
            inheritedTargetPrice = pastIntent.targetPrice;
            inheritedMaxPrice = pastIntent.maxPrice;
            inheritedMinPrice = pastIntent.minPrice;
          }
          break;
        }
        if (pastIntent.isPcBuild) break;
      }
    }

    if (
      !isStandaloneQuestion &&
      !isComponentSwapOrCustomization &&
      (!hasCurrentExplicitCat || !inheritedBrand || !isPcBuild) &&
      Array.isArray(history)
    ) {
      for (let i = history.length - 1; i >= 0; i--) {
        const turn = history[i];
        const turnText = typeof turn.content === 'string' ? turn.content : typeof turn.text === 'string' ? turn.text : '';
        if (!turnText || isCurrentExplicitBuild || hasCurrentExplicitCat) break;
        const pastIntent = parseUserHardwareIntent(turnText);
        if (!inheritedBrand && pastIntent.brand) {
          inheritedBrand = pastIntent.brand;
          inheritedBrandSlug = pastIntent.brandSlug;
        }
        if (!isPcBuild && pastIntent.isPcBuild && !currentIntent.category && !inheritedCategory) {
          isPcBuild = pastIntent.isPcBuild;
        }
      }
    }

    const finalIsPcBuild = isCurrentExplicitBuild || (isPcBuild && !inheritedCategory);
    const intent = {
      ...currentIntent,
      category: isCurrentExplicitBuild ? 'pc_build' : inheritedCategory || currentIntent.category,
      categoryName: isCurrentExplicitBuild ? 'PC Trọn Bộ' : inheritedCategoryName || currentIntent.categoryName,
      brand: isCurrentExplicitBuild ? undefined : currentIntent.brand || inheritedBrand,
      brandSlug: isCurrentExplicitBuild ? undefined : currentIntent.brandSlug || inheritedBrandSlug,
      minPrice: inheritedMinPrice,
      maxPrice: inheritedMaxPrice,
      targetPrice: inheritedTargetPrice,
      isPcBuild: finalIsPcBuild,
      isSingleComponentQuery: finalIsPcBuild ? false : currentIntent.isSingleComponentQuery,
    };

    // 3. Load ALL active products across all price tiers from Supabase (+ exact system count)
    const [allProducts, totalCountRes] = await Promise.all([
      loadFullCatalog(admin),
      admin.from('products').select('id', { count: 'exact', head: true }),
    ]);
    const totalSystemProducts =
      typeof totalCountRes.count === 'number' && totalCountRes.count >= allProducts.length
        ? totalCountRes.count
        : allProducts.length;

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
    const userState = buildUserStateSummary(message.trim(), Array.isArray(history) ? history : [], currentBuildProducts);

    // 5. Filter <CATALOG> to be compatible with <CURRENT_BUILD> & budget-matched across all 8 PC slots
    const compatibleCatalog = filterCatalogForCurrentBuild(allProducts, currentBuildProducts);
    const promptCatalogProducts = selectRepresentativeCatalog(
      compatibleCatalog,
      intent,
      message.trim(),
      72,
      Array.isArray(history) ? history : []
    );
    const catalogContext = formatCatalogForPrompt(promptCatalogProducts);

    // 6. Ask Gemini PCHub AI Advisor (with search_products, check_build, get_product tools & multi-turn memory)
    const advisorResult = await askGeminiPCHubAdvisor(message.trim(), history, catalogContext, intent, {
      currentBuildText,
      compatReportText,
      userStateText: userState.text,
      userState,
      catalogProducts: promptCatalogProducts,
      fullCatalogProducts: compatibleCatalog,
      allStoreProducts: allProducts,
      totalSystemProducts,
      compatRules,
      adminCustomPrompt,
      initialCompatReport,
    });

    // 7. Resolve Recommended Product Cards strictly from Real Catalog & pchub-action IDs
    const replyLower = (advisorResult.text || '').toLowerCase();
    const actionIds = advisorResult.actionIds?.length ? advisorResult.actionIds : parsePchubActionIds(advisorResult.text || '');
    const actionMatchedProducts = actionIds
      .map((id) => byId.get(String(id)) || bySlug.get(String(id)))
      .filter(Boolean) as CatalogProduct[];

    const buildProductsResolved =
      actionMatchedProducts.length >= 4
        ? actionMatchedProducts
        : advisorResult.verifiedBuildProducts && advisorResult.verifiedBuildProducts.length > 0
        ? advisorResult.verifiedBuildProducts
        : [];

    const isBuildQuery =
      intent.isPcBuild ||
      /build|cấu hình|lắp máy/i.test(lowerMessage) ||
      buildProductsResolved.length > 0;

    const suppressProductCards = Boolean(
      currentIntent.isPromptInjection || currentIntent.hasInvalidBudget || currentIntent.isOutOfDomain
    );

    let recommendedProducts: any[] = [];
    if (suppressProductCards) {
      recommendedProducts = [];
    } else if (buildProductsResolved.length > 0) {
      recommendedProducts = buildProductsResolved.slice(0, 8).map(mapRecommendedProduct);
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

    const distinctResolvedSlots = new Set(buildProductsResolved.map(getSlotBucketKey));
    const isMultiSlotPcBuild = distinctResolvedSlots.size >= 3;

    const activeReport =
      isMultiSlotPcBuild
        ? checkBuild(buildProductsResolved, compatRules)
        : advisorResult.verifiedCompatReport ||
          (!intent.isComparison && !intent.isSingleComponentQuery && !initialCompatReport.isEmpty
            ? initialCompatReport
            : null);

    // 8. Persist conversation turn to Supabase ai_conversations for /tai-khoan/lich-su-ai & /admin/ai-advisor
    const nowIso = new Date().toISOString();
    try {
      let userId: string | null = null;
      try {
        const supabaseServer = await createClient();
        const { data: authData } = await supabaseServer.auth.getUser();
        userId = authData?.user?.id || null;
      } catch {}

      const cleanSession = String(sessionId || `sess-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
      const storedSessionId = userId ? `u_${userId}_${cleanSession}` : `guest_${cleanSession}`;

      const { data: existingConv } = await admin
        .from('ai_conversations')
        .select('id, messages')
        .eq('session_id', storedSessionId)
        .maybeSingle();

      const newTurn = [
        { role: 'user', content: message.trim(), timestamp: nowIso },
        { role: 'assistant', content: advisorResult.text, timestamp: nowIso },
      ];

      if (existingConv) {
        const prevMsgs = Array.isArray(existingConv.messages) ? existingConv.messages : [];
        await admin
          .from('ai_conversations')
          .update({ messages: [...prevMsgs, ...newTurn].slice(-40) })
          .eq('id', existingConv.id);
      } else {
        await admin.from('ai_conversations').insert({
          session_id: storedSessionId,
          messages: newTurn,
          flagged: false,
        });
      }
    } catch (logErr) {
      console.warn('[PCHub AI Chat] Could not save conversation log:', logErr);
    }

    return NextResponse.json(
      {
        reply: advisorResult.text,
        modelUsed: advisorResult.modelUsed,
        recommendedProducts,
        actionIds:
          actionIds.length > 0
            ? actionIds
            : isMultiSlotPcBuild
            ? buildProductsResolved.map((p) => String(p.id))
            : [],
        compatSummary: activeReport,
        timestamp: nowIso,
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
