// PCHub AI Hardware & Commercial Query Parser
// Extracts Category, Brand(s), Comparison intent, Price limits, and User Intent from natural language

export type UserWorkload =
  | 'gaming'
  | 'render_3d'
  | 'video_editing'
  | 'ai_dev'
  | 'streaming'
  | 'office'
  | 'workstation'
  | 'general';

export interface ParsedUserIntent {
  category?:
    | 'cpu'
    | 'gpu'
    | 'ram'
    | 'storage'
    | 'mainboard'
    | 'psu'
    | 'case'
    | 'cooling'
    | 'monitor'
    | 'keyboard'
    | 'mouse'
    | 'headset'
    | 'speaker'
    | 'laptop'
    | 'pc_build';
  categoryName?: string;
  brand?: string;
  brandSlug?: string;
  comparedBrands?: string[];
  isComparison?: boolean;
  isSingleComponentQuery?: boolean;
  isPolicyQuestion?: boolean;
  isBrandAdviceQuestion?: boolean;
  reusedSlots?: Array<'cpu' | 'gpu' | 'ram' | 'storage' | 'psu' | 'case' | 'cooling' | 'mainboard'>;
  existingPsuWatt?: number | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  targetPrice?: number | null;
  isPcBuild: boolean;
  isBudget: boolean;
  isPremium: boolean;
  workload?: UserWorkload;
  workloadName?: string;
  aesthetic?: 'white' | 'black' | 'rgb';
  customSlotChange?: {
    slot: 'cpu' | 'gpu' | 'ram' | 'storage' | 'psu' | 'case' | 'cooling' | 'mainboard';
    value: string;
  };
}

export const KNOWN_BRANDS_CONFIG = [
  { name: 'Intel', slug: 'intel', keywords: ['intel', 'core i3', 'core i5', 'core i7', 'core i9', 'core ultra'] },
  { name: 'AMD', slug: 'amd', keywords: ['amd', 'ryzen 3', 'ryzen 5', 'ryzen 7', 'ryzen 9', 'ryzen', 'radeon'] },
  { name: 'NVIDIA', slug: 'nvidia', keywords: ['nvidia', 'geforce', 'rtx', 'gtx'] },
  { name: 'Asus', slug: 'asus', keywords: ['asus', 'rog', 'tuf', 'proart'] },
  { name: 'MSI', slug: 'msi', keywords: ['msi', 'mag', 'mpg', 'gaming x', 'ventus'] },
  { name: 'Gigabyte', slug: 'gigabyte', keywords: ['gigabyte', 'aorus', 'eagle', 'windforce'] },
  { name: 'ASRock', slug: 'asrock', keywords: ['asrock', 'steel legend', 'taichi'] },
  { name: 'Kingston', slug: 'kingston', keywords: ['kingston', 'fury', 'fury beast', 'kc3000', 'nv2'] },
  { name: 'Corsair', slug: 'corsair', keywords: ['corsair', 'vengeance', 'dominator'] },
  { name: 'G.Skill', slug: 'gskill', keywords: ['g.skill', 'gskill', 'trident z', 'ripjaws'] },
  { name: 'Samsung', slug: 'samsung', keywords: ['samsung', 'odyssey', '980 pro', '990 pro'] },
  { name: 'WD', slug: 'wd', keywords: ['western digital', 'wd black', 'sn850', 'sn770'] },
  { name: 'Logitech', slug: 'logitech', keywords: ['logitech', 'logicool', 'g102', 'g502', 'g304', 'g pro'] },
  { name: 'Dell', slug: 'dell', keywords: ['dell', 'ultrasharp', 'alienware'] },
  { name: 'LG', slug: 'lg', keywords: ['lg', 'ultragear'] },
  { name: 'Sony', slug: 'sony', keywords: ['sony', 'wh-ch520', 'wh-1000xm'] },
  { name: 'HyperX', slug: 'hyperx', keywords: ['hyperx', 'cloud stinger', 'cloud ii', 'cloud iii', 'quadcast'] },
  { name: 'Rapoo', slug: 'rapoo', keywords: ['rapoo', 'v500', 'v700'] },
  { name: 'AOC', slug: 'aoc', keywords: ['aoc', 'agon', '24g2', '27g2'] },
  { name: 'Razer', slug: 'razer', keywords: ['razer', 'deathadder', 'viper', 'blackwidow'] },
  { name: 'Deepcool', slug: 'deepcool', keywords: ['deepcool', 'ak400', 'ak620', 'lt720', 'ls720'] },
  { name: 'Thermalright', slug: 'thermalright', keywords: ['thermalright', 'peerless assassin', 'phantom spirit'] },
  { name: 'Cooler Master', slug: 'cooler-master', keywords: ['cooler master', 'coolermaster', 'hyper 212'] },
  { name: 'PowerColor', slug: 'powercolor', keywords: ['powercolor', 'hellhound', 'red devil'] },
  { name: 'Sapphire', slug: 'sapphire', keywords: ['sapphire', 'nitro+', 'pulse'] },
  { name: 'Zotac', slug: 'zotac', keywords: ['zotac'] },
  { name: 'Galax', slug: 'galax', keywords: ['galax'] },
  { name: 'JBL', slug: 'jbl', keywords: ['jbl', 'flip', 'charge', 'quantum'] },
  { name: 'Edifier', slug: 'edifier', keywords: ['edifier'] },
  { name: 'E-Dra', slug: 'e-dra', keywords: ['e-dra', 'edra'] },
];

export const CATEGORY_KEYWORDS_CONFIG = [
  { key: 'monitor' as const, name: 'Màn hình máy tính', words: ['màn hình', 'monitor'] },
  { key: 'mouse' as const, name: 'Chuột máy tính', words: ['chuột không dây', 'chuột gaming', 'chuột', 'mouse'] },
  { key: 'keyboard' as const, name: 'Bàn phím', words: ['bàn phím cơ', 'bàn phím gaming', 'bàn phím', 'keyboard', 'phím cơ'] },
  { key: 'headset' as const, name: 'Tai nghe', words: ['tai nghe không dây', 'tai nghe gaming', 'tai nghe', 'headphone', 'headset'] },
  { key: 'speaker' as const, name: 'Loa máy tính', words: ['loa bluetooth', 'loa máy tính', 'loa vi tính', 'loa', 'speaker'] },
  { key: 'laptop' as const, name: 'Laptop', words: ['laptop gaming', 'laptop văn phòng', 'laptop', 'máy tính xách tay'] },
  { key: 'cpu' as const, name: 'CPU - Vi xử lý', words: ['bộ vi xử lý', 'vi xử lý', 'cpu', 'chip', 'core i3', 'core i5', 'core i7', 'core i9', 'core ultra', 'ryzen'] },
  { key: 'gpu' as const, name: 'Card màn hình (VGA)', words: ['card màn hình', 'card đồ họa', 'vga', 'gpu', 'geforce', 'rtx', 'gtx', 'radeon', 'rx 6', 'rx 7'] },
  { key: 'ram' as const, name: 'RAM - Bộ nhớ trong', words: ['bộ nhớ trong', 'thanh ram', 'kit ram', 'ddr4', 'ddr5', 'ram'] },
  { key: 'storage' as const, name: 'Ổ cứng SSD/HDD', words: ['ổ cứng ssd', 'ổ cứng hdd', 'ổ cứng', 'ssd', 'hdd', 'nvme', 'm.2'] },
  { key: 'mainboard' as const, name: 'Mainboard - Bo mạch chủ', words: ['bo mạch chủ', 'mainboard', 'bo mạch', 'main b760', 'main z790', 'main b650', 'main h610', 'main b550'] },
  { key: 'psu' as const, name: 'Nguồn máy tính (PSU)', words: ['nguồn máy tính', 'nguồn psu', 'bộ nguồn', 'psu', 'nguồn'] },
  { key: 'case' as const, name: 'Vỏ Case', words: ['vỏ máy tính', 'vỏ case', 'case máy tính', 'vỏ thùng'] },
  { key: 'cooling' as const, name: 'Tản nhiệt', words: ['tản nhiệt nước', 'tản nhiệt khí', 'tản nhiệt', 'tản aio', 'tản khí', 'fan case'] },
];

function parseAmount(numStr: string, unit: string): number | null {
  const val = parseFloat(numStr.replace(/,/g, '.'));
  if (isNaN(val)) return null;
  if (unit === 'k' || unit === 'nghìn' || unit === 'ngàn') return val * 1000;
  if (
    unit === 'tr' ||
    unit === 'triệu' ||
    unit === 'trieu' ||
    unit === 'tiệu' ||
    unit === 'trệu' ||
    unit === 'tịu' ||
    unit === 'm' ||
    unit === 'củ' ||
    unit === 'cu'
  ) {
    return val * 1000000;
  }
  return val;
}

function normalizeNaturalVietnamese(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/\b(tiệu|trệu|tịu|triêu|triẹu|trieu|trieeu)\b/gi, 'triệu')
    .replace(/(\d+(?:[.,]\d+)?)\s*cu\b/gi, '$1 củ')
    .replace(/\bchoi\s*game\b/gi, 'chơi game')
    .replace(/\bdo\s*hoa\b/gi, 'đồ họa')
    .replace(/\bvan\s*phong\b/gi, 'văn phòng')
    .replace(/\blam\s*viec\b/gi, 'làm việc')
    .replace(/\bcong\s*viec\b/gi, 'công việc')
    .replace(/\bhoc\s*tap\b/gi, 'học tập')
    .replace(/\blap\s*trinh\b/gi, 'lập trình')
    .replace(/\bdung\s*phim\b/gi, 'dựng phim')
    .replace(/\bmay\s*tinh\b/gi, 'máy tính')
    .replace(/\bcau\s*hinh\b/gi, 'cấu hình')
    .replace(/\btu\s*van\b/gi, 'tư vấn')
    .replace(/\bso\s*sanh\b/gi, 'so sánh')
    .replace(/\bnang\s*cap\b/gi, 'nâng cấp');
}

export function parseUserHardwareIntent(query: string): ParsedUserIntent {
  const lower = normalizeNaturalVietnamese(query);

  // 0. Detect store policy questions (warranty, assembly, installment, shipping, returns)
  const isPolicyQuestion =
    /\b(bảo\s*hành|trả\s*góp|lắp\s*ráp|lắp\s*đặt|vận\s*chuyển|giao\s*hàng|đổi\s*trả|ship|miễn\s*phí\s*lắp)\b/i.test(
      lower
    ) && !/\b(build|cấu\s*hình|lên\s*dàn|tư\s*vấn\s*pc)\b/i.test(lower);

  // 0b. Detect "which brand should I buy" advice questions
  const isBrandAdviceQuestion =
    /\b(hãng\s*nào|thương\s*hiệu\s*nào|nên\s*mua\s*hãng|hãng\s*gì)\b/i.test(lower);

  // 0c. Detect reused components & existing PSU wattage (e.g. "đã có sẵn SSD 1TB và vỏ case ATX", "nguồn 550w")
  const reusedSlots: Array<'cpu' | 'gpu' | 'ram' | 'storage' | 'psu' | 'case' | 'cooling' | 'mainboard'> = [];
  const reusedMatch = lower.match(/(?:đã\s*có\s*sẵn|có\s*sẵn|đang\s*có|tái\s*sử\s*dụng|giữ\s*lại)([^.?!;\n]+)/i);
  if (reusedMatch) {
    const seg = reusedMatch[1];
    if (/\b(ssd|hdd|ổ\s*cứng|nvme)\b/i.test(seg)) reusedSlots.push('storage');
    if (/\b(case|vỏ)\b/i.test(seg)) reusedSlots.push('case');
    if (/\b(nguồn|psu)\b/i.test(seg)) reusedSlots.push('psu');
    if (/\b(ram|ddr4|ddr5)\b/i.test(seg)) reusedSlots.push('ram');
    if (/\b(tản|cooling|aio)\b/i.test(seg)) reusedSlots.push('cooling');
    if (/\b(vga|card|gpu|rtx|gtx|rx)\b/i.test(seg)) reusedSlots.push('gpu');
    if (/\b(main|mainboard|bo\s*mạch)\b/i.test(seg)) reusedSlots.push('mainboard');
    if (/\b(cpu|chip|i3|i5|i7|i9|ryzen)\b/i.test(seg)) reusedSlots.push('cpu');
  }
  const hasReusedPcBuildIntent =
    reusedSlots.length > 0 &&
    /\b(còn\s*lại|thiếu|tư\s*vấn|build|cấu\s*hình|lắp|chơi\s*game|gaming|đồ\s*họa|văn\s*phòng|làm\s*việc)\b/i.test(
      lower
    ) &&
    !/\b(nâng\s*cấp\s*(?:card|vga|gpu|ram|ssd|cpu|tản|nguồn)|mua\s*(?:thêm|lẻ)\s*(?:card|vga|gpu|ram|ssd))\b/i.test(
      lower
    );

  const psuWattMatch = lower.match(/(?:nguồn|psu)\s*(\d{3,4})\s*w/i);
  const existingPsuWatt = psuWattMatch ? parseInt(psuWattMatch[1], 10) : null;

  // 0d. Detect comparison intent ("so sánh", "vs", "hay là", "khác gì", "nên chọn A hay B")
  // Note: Do NOT treat "dùng chip AMD với PC 35 triệu" or "mua PC với 20 triệu" as comparison!
  const isComparison =
    /\b(so\s*sánh|vs|versus|khác\s*gì|khác\s*nhau|hơn\s*không|đối\s*đầu|(?:cái|con|mẫu|bên)\s*nào\s*(?:tốt|mạnh|ngon|hợp|đáng)\s*hơn)\b/i.test(
      lower
    ) ||
    /\bgiữa\b[^?.\n]{1,50}\b(và|hay|với)\b/i.test(lower) ||
    /\b(nên\s*chọn|nên\s*mua|nên\s*lấy|chọn|lấy|mua|dùng)\b[^?.\n]{1,45}\b(hay|hay\s*là|hoặc)\b/i.test(lower);

  // 1. Detect explicit single component category first
  let matchedSingleCat: (typeof CATEGORY_KEYWORDS_CONFIG)[number] | undefined = undefined;
  for (const c of CATEGORY_KEYWORDS_CONFIG) {
    if (c.words.some((w) => lower.includes(w))) {
      matchedSingleCat = c;
      break;
    }
  }

  // Infer CPU category if comparing Intel & AMD without saying "VGA/GPU"
  if (!matchedSingleCat && lower.includes('intel') && lower.includes('amd')) {
    matchedSingleCat = CATEGORY_KEYWORDS_CONFIG.find((c) => c.key === 'cpu');
  }
  // Infer GPU category if comparing NVIDIA & AMD
  if (!matchedSingleCat && lower.includes('nvidia') && (lower.includes('amd') || lower.includes('radeon'))) {
    matchedSingleCat = CATEGORY_KEYWORDS_CONFIG.find((c) => c.key === 'gpu');
  }

  // 2. Detect explicit PC Build intent vs single component/comparison intent
  const hasBudgetInQuery = /\b(\d+(?:[.,]\d+)?)\s*(triệu|tr|m|củ)\b/i.test(lower);
  const hasWorkloadKeyword =
    /\b(gaming|chơi\s*game|game|valorant|cs2|lmht|lol|pubg|aaa|đồ\s*họa|render|blender|3d|dựng\s*phim|premiere|davinci|photoshop|văn\s*phòng|học\s*tập|kế\s*toán|lập\s*trình|code|docker|chạy\s*ai|llm|stream|làm\s*việc|workstation|công\s*việc|đa\s*nhiệm)\b/i.test(
      lower
    );
  const isAskingSingleComponentForPc =
    /\b(nâng\s*cấp|lắp\s*vào|gắn\s*vào|thay\s*(?:cpu|chip|vga|card|ram|ssd|nguồn|main|tản)|mua\s*(?:lẻ|riêng|thêm))\b/i.test(
      lower
    ) ||
    (/\b(cho\s*pc|cho\s*máy)\b/i.test(lower) &&
      !hasBudgetInQuery &&
      !/\b(build|lắp|dựng|lên|bộ\s*pc|dàn\s*pc)\b/i.test(lower));

  const hasExplicitBuildPhrase =
    !isPolicyQuestion &&
    !isBrandAdviceQuestion &&
    (hasReusedPcBuildIntent ||
      /\b(build|lắp\s*pc|lắp\s*máy|dàn\s*pc|dàn\s*máy|bộ\s*pc|bộ\s*máy|cấu\s*hình\s*pc|lên\s*cấu\s*hình|tư\s*vấn\s*cấu\s*hình|cấu\s*hình)\b/i.test(
        lower
      ) ||
      (!matchedSingleCat && !isComparison && !isAskingSingleComponentForPc && hasBudgetInQuery && hasWorkloadKeyword) ||
      (/\b(?:pc|máy\s*tính)\b/i.test(lower) &&
        !isComparison &&
        !isAskingSingleComponentForPc &&
        (/\b(triệu|tr|củ|gaming|văn\s*phòng|đồ\s*họa|chơi\s*game|render|dựng\s*phim|lập\s*trình)\b/i.test(lower) ||
          /\b(có|dùng|chạy|xài|gắn|kèm|sử\s*dụng)\s+(?:chip|cpu|vga|card|ram|ssd|rtx|gtx|rx|intel|amd|ryzen|core)\b/i.test(
            lower
          ))));

  const isPcBuild = Boolean(hasExplicitBuildPhrase && !isComparison);
  const isSingleComponentQuery = Boolean(
    !isPcBuild && !isPolicyQuestion && (matchedSingleCat || isComparison || isBrandAdviceQuestion)
  );

  let detectedCategory: ParsedUserIntent['category'] = undefined;
  let detectedCategoryName: string | undefined = undefined;

  if (isPcBuild) {
    detectedCategory = 'pc_build';
    detectedCategoryName = 'Cấu hình PC trọn bộ';
  } else if (matchedSingleCat) {
    detectedCategory = matchedSingleCat.key;
    detectedCategoryName = matchedSingleCat.name;
  }

  // 3. Detect ALL mentioned Brands (critical for comparisons like "AMD và Intel")
  const matchedBrands: Array<{ name: string; slug: string }> = [];
  for (const b of KNOWN_BRANDS_CONFIG) {
    if (b.keywords.some((w) => new RegExp(`(?:^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|[^a-z0-9])`, 'i').test(lower))) {
      if (!matchedBrands.some((mb) => mb.slug === b.slug)) {
        matchedBrands.push({ name: b.name, slug: b.slug });
      }
    }
  }

  const comparedBrands = matchedBrands.map((b) => b.name);
  // Only lock single `brand` filter when NOT comparing multiple brands!
  const detectedBrand = matchedBrands.length === 1 ? matchedBrands[0].name : undefined;
  const detectedBrandSlug = matchedBrands.length === 1 ? matchedBrands[0].slug : undefined;

  // 4. Detect Price Constraints
  let minPrice: number | null = null;
  let maxPrice: number | null = null;
  let targetPrice: number | null = null;

  const trShorthand = lower.match(/(?:dưới|<|tối đa)?\s*(\d+)tr(\d+)\b/);
  if (trShorthand) {
    const val = parseFloat(trShorthand[1] + '.' + trShorthand[2]) * 1000000;
    if (lower.includes('dưới') || lower.includes('<') || lower.includes('tối đa') || lower.includes('đổ lại')) {
      maxPrice = val;
    } else if (lower.includes('trên') || lower.includes('>') || lower.includes('từ') || lower.includes('trở lên')) {
      minPrice = val;
    } else {
      targetPrice = val;
    }
  }

  const rangeMatch = lower.match(
    /(?:từ\s*)?(\d+(?:[.,]\d+)?)\s*(triệu|tr|m|củ|k|nghìn|ngàn)?\s*(?:-|–|đến|tới)\s*(\d+(?:[.,]\d+)?)\s*(triệu|tr|m|củ|k|nghìn|ngàn)\b/i
  );
  if (rangeMatch && !maxPrice) {
    const unit2 = rangeMatch[4].toLowerCase();
    const unit1 = rangeMatch[2] ? rangeMatch[2].toLowerCase() : unit2;
    minPrice = parseAmount(rangeMatch[1], unit1);
    maxPrice = parseAmount(rangeMatch[3], unit2);
    if (minPrice && maxPrice) {
      targetPrice = Math.round((minPrice + maxPrice) / 2);
    }
  }

  const underMatch = lower.match(/(?:dưới|<|tối đa|nhỏ hơn|<=)\s*(\d+(?:[.,]\d+)?)\s*(triệu|tr|m|củ|k|nghìn|ngàn)?\b/i);
  if (underMatch && !maxPrice) {
    const num = parseFloat(underMatch[1].replace(/,/g, '.'));
    const unit = underMatch[2] ? underMatch[2].toLowerCase() : num < 100 ? 'triệu' : 'k';
    maxPrice = parseAmount(underMatch[1], unit);
  }

  const overMatch = lower.match(
    /(?:trên|>|lớn hơn|>=)\s*(\d+(?:[.,]\d+)?)\s*(triệu|tr|m|củ|k|nghìn|ngàn)?\s*(?:trở lên)?\b/i
  );
  if (overMatch && !minPrice && !rangeMatch) {
    const num = parseFloat(overMatch[1].replace(/,/g, '.'));
    const unit = overMatch[2] ? overMatch[2].toLowerCase() : num < 100 ? 'triệu' : 'k';
    minPrice = parseAmount(overMatch[1], unit);
  }

  const targetMatch = lower.match(
    /(?:tầm|khoảng|quanh|cỡ|mức|ngân\s*sách|giá|build\s*pc|pc)\s*(?:gaming|đồ\s*họa|văn\s*phòng)?\s*(\d+(?:[.,]\d+)?)\s*(triệu|tr|m|củ|k|nghìn|ngàn)?\b/i
  );
  if (targetMatch && !targetPrice && !minPrice && !maxPrice) {
    const num = parseFloat(targetMatch[1].replace(/,/g, '.'));
    const unit = targetMatch[2] ? targetMatch[2].toLowerCase() : num < 100 ? 'triệu' : 'k';
    targetPrice = parseAmount(targetMatch[1], unit);
    if (targetPrice) {
      minPrice = Math.round(targetPrice * 0.72);
      maxPrice = Math.round(targetPrice * 1.28);
    }
  }

  if (!targetPrice && !minPrice && !maxPrice) {
    const standaloneMatch = lower.match(/\b(\d+(?:[.,]\d+)?)\s*(triệu|tr|m|củ|k|nghìn|ngàn)\b/i);
    if (standaloneMatch) {
      const unit = standaloneMatch[2].toLowerCase();
      targetPrice = parseAmount(standaloneMatch[1], unit);
      if (targetPrice) {
        minPrice = Math.round(targetPrice * 0.72);
        maxPrice = Math.round(targetPrice * 1.28);
      }
    }
  }

  const isBudget =
    lower.includes('giá rẻ') ||
    lower.includes('tiết kiệm') ||
    lower.includes('bình dân') ||
    lower.includes('sinh viên') ||
    lower.includes('rẻ nhất') ||
    lower.includes('thấp nhất');
  const isPremium =
    lower.includes('cao cấp') ||
    lower.includes('xịn') ||
    lower.includes('flagship') ||
    lower.includes('tốt nhất') ||
    lower.includes('cao nhất') ||
    lower.includes('mạnh nhất') ||
    lower.includes('khủng nhất') ||
    lower.includes('đỉnh nhất') ||
    lower.includes('max setting') ||
    lower.includes('top tier');

  if (isPcBuild) {
    if (isPremium && !targetPrice && !minPrice) {
      targetPrice = 50000000;
      minPrice = 45000000;
    } else if (isBudget && !targetPrice && !maxPrice) {
      targetPrice = 10000000;
      maxPrice = 12000000;
    }
  }

  // 5. Detect Workload / Purpose
  let workload: UserWorkload | undefined = undefined;
  let workloadName: string | undefined = undefined;

  if (
    lower.includes('đồ họa') ||
    lower.includes('render') ||
    lower.includes('3d') ||
    lower.includes('blender') ||
    lower.includes('autocad') ||
    lower.includes('sketchup') ||
    lower.includes('dựng phim') ||
    lower.includes('premiere') ||
    lower.includes('after effect') ||
    lower.includes('photoshop')
  ) {
    workload = 'render_3d';
    workloadName = 'Thiết kế Đồ họa 2D/3D & Render / Dựng phim chuyên nghiệp';
  } else if (
    lower.includes('trí tuệ nhân tạo') ||
    lower.includes('deep learning') ||
    lower.includes('machine learning') ||
    lower.includes('chạy ai') ||
    lower.includes('lập trình') ||
    lower.includes('code') ||
    lower.includes('docker') ||
    lower.includes('máy ảo') ||
    lower.includes('pytorch') ||
    lower.includes('llm') ||
    lower.includes('dev')
  ) {
    workload = 'ai_dev';
    workloadName = 'Lập trình, Chạy AI / Deep Learning & Ảo hóa Máy ảo';
  } else if (lower.includes('stream') || lower.includes('live') || lower.includes('vtuber') || lower.includes('obs')) {
    workload = 'streaming';
    workloadName = 'Live Streaming, Sáng tạo Nội dung & Gaming song song';
  } else if (
    lower.includes('game') ||
    lower.includes('gaming') ||
    lower.includes('wukong') ||
    lower.includes('cyberpunk') ||
    lower.includes('fps') ||
    lower.includes('pubg') ||
    lower.includes('valorant') ||
    lower.includes('cs2')
  ) {
    workload = 'gaming';
    workloadName = 'Gaming AAA 2K/4K Max Setting & Esports FPS';
  } else if (
    lower.includes('văn phòng') ||
    lower.includes('kế toán') ||
    lower.includes('học tập') ||
    lower.includes('bán hàng') ||
    lower.includes('excel')
  ) {
    workload = 'office';
    workloadName = 'Văn phòng, Kế toán đa nhiệm & Học tập yên tĩnh';
  } else if (
    lower.includes('làm việc') ||
    lower.includes('workstation') ||
    lower.includes('công việc') ||
    lower.includes('đa nhiệm')
  ) {
    workload = 'workstation';
    workloadName = 'Làm việc chuyên nghiệp, Đa nhiệm & Sáng tạo nội dung';
  }

  // 6. Detect Aesthetic
  let aesthetic: 'white' | 'black' | 'rgb' | undefined = undefined;
  if (lower.includes('trắng') || lower.includes('white') || lower.includes('bạch mã')) aesthetic = 'white';
  else if (lower.includes('đen') || lower.includes('black') || lower.includes('stealth')) aesthetic = 'black';
  else if (lower.includes('bể cá') || lower.includes('rgb') || lower.includes('led')) aesthetic = 'rgb';

  // 7. Detect Specific Component Modification Slot
  let customSlotChange:
    | { slot: 'cpu' | 'gpu' | 'ram' | 'storage' | 'psu' | 'case' | 'cooling' | 'mainboard'; value: string }
    | undefined = undefined;
  if (lower.includes('chip') || lower.includes('cpu')) {
    customSlotChange = {
      slot: 'cpu',
      value: lower.includes('amd') || lower.includes('ryzen') ? 'amd' : lower.includes('intel') ? 'intel' : 'custom',
    };
  } else if (lower.includes('card') || lower.includes('vga') || lower.includes('gpu')) {
    const gpuMatch = lower.match(/(rtx\s*\d+|rx\s*\d+|4090|4080|4070|4060|3060|3050)/);
    customSlotChange = { slot: 'gpu', value: gpuMatch ? gpuMatch[0] : 'custom' };
  } else if (lower.includes('ram')) {
    const ramMatch = lower.match(/(16gb|32gb|64gb|128gb|\d+\s*gb)/);
    customSlotChange = { slot: 'ram', value: ramMatch ? ramMatch[0] : 'custom' };
  } else if (lower.includes('vỏ') || lower.includes('case')) {
    customSlotChange = { slot: 'case', value: aesthetic || 'custom' };
  } else if (lower.includes('tản') || lower.includes('cooling')) {
    customSlotChange = { slot: 'cooling', value: lower.includes('nước') || lower.includes('aio') ? 'liquid' : 'air' };
  } else if (lower.includes('ssd') || lower.includes('ổ cứng')) {
    const ssdMatch = lower.match(/(1tb|2tb|4tb|500gb|\d+\s*tb)/);
    customSlotChange = { slot: 'storage', value: ssdMatch ? ssdMatch[0] : 'custom' };
  }

  return {
    category: detectedCategory,
    categoryName: detectedCategoryName,
    brand: detectedBrand,
    brandSlug: detectedBrandSlug,
    comparedBrands,
    isComparison,
    isSingleComponentQuery,
    isPolicyQuestion,
    isBrandAdviceQuestion,
    reusedSlots,
    existingPsuWatt,
    minPrice,
    maxPrice,
    targetPrice,
    isPcBuild,
    isBudget,
    isPremium,
    workload,
    workloadName,
    aesthetic,
    customSlotChange,
  };
}
