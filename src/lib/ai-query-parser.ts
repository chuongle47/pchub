// PCHub AI Hardware & Commercial Query Parser
// Extracts Category, Brand(s), Comparison intent, Price limits, and User Intent from natural language

export type UserWorkload =
  | 'gaming'
  | 'render_3d'
  | 'video_editing'
  | 'ai_dev'
  | 'dev'
  | 'streaming'
  | 'office'
  | 'workstation'
  | 'general';

export interface RequestedHardwareConstraints {
  cpuModel?: string;
  mentionedCpuModels?: string[];
  mainboardChipset?: string;
  mainboardDdr?: 'DDR4' | 'DDR5';
  gpuModel?: string;
  mentionedGpuModels?: string[];
  ramDdr?: 'DDR4' | 'DDR5';
  ramCapacityGb?: number;
  storageCapacityTb?: number;
  nvmeOnly?: boolean;
  excludeCooling?: boolean;
  psuWatt?: number;
  psuRating?: string;
  requestedPeripherals?: string[];
}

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
  isPromptInjection?: boolean;
  hasInvalidBudget?: boolean;
  isOutOfDomain?: boolean;
  isBottleneckQuery?: boolean;
  isPhysicalOrTechGuideQuery?: 'case_main_gpu_fit' | 'cooler_height' | 'no_m2_slot' | 'how_to_check_pc';
  isProductLookupQuery?: boolean;
  isComparison?: boolean;
  isCompatibilityCheckQuery?: boolean;
  isSingleComponentQuery?: boolean;
  isPolicyQuestion?: boolean;
  isBrandAdviceQuestion?: boolean;
  reusedSlots?: Array<'cpu' | 'gpu' | 'ram' | 'storage' | 'psu' | 'case' | 'cooling' | 'mainboard'>;
  existingPsuWatt?: number | null;
  requestedHardware?: RequestedHardwareConstraints;
  minPrice?: number | null;
  maxPrice?: number | null;
  targetPrice?: number | null;
  isStrictMaxBudget?: boolean;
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

export function stripHardwareModelTokens(raw: string): string {
  return raw
    // CPU models like i5-14600K, Core i7 14700KF, Core Ultra 7 265K, Ryzen 7 7800X3D
    .replace(/\b(?:core\s*)?i[3579]\s*[- ]?\s*\d{4,5}[a-z0-9]*\b/gi, ' ')
    .replace(/\bcore\s*ultra\s*\d\s*[- ]?\s*\d{3}[a-z0-9]*\b/gi, ' ')
    .replace(/\bryzen\s*[3579]\s*[- ]?\s*\d{4}[a-z0-9]*\b/gi, ' ')
    .replace(/\b\d{4,5}(?:kf|ks|k|f|x3d|xt|x|g|gt|ge)\b/gi, ' ')
    // Mainboard chipsets like B650M, B760M-A, Z790, H610M, B450M, A620M, X670E
    .replace(/\b[abzhx]\d{3,4}[a-z0-9-]*\b/gi, ' ')
    // GPU models like RTX 4070 Ti Super, RTX 4090, RX 7800 XT
    .replace(/\b(?:rtx|gtx|rx|arc)\s*\d{3,4}(?:\s*(?:ti|super|xt|xtx|gre))*\b/gi, ' ')
    // RAM / storage / power / frequency / resolution / dimension tokens
    .replace(/\bddr[3456]\b/gi, ' ')
    .replace(/\b\d+(?:\s*[x×]\s*\d+)?\s*(?:gb|tb|mb|w|watt|hz|mhz|ghz|mm|nm|rpm|pin|inch)\b/gi, ' ')
    .replace(/\b(?:1080p|1440p|2160p|2k|4k|8k)\b/gi, ' ')
    // Any remaining letter-prefixed hardware SKU/code containing digits (e.g. NV2, SN850X, H18, G7400, D12)
    .replace(/\b[a-z]+\d+[a-z0-9-]*\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractRequestedHardware(raw: string): RequestedHardwareConstraints {
  const res: RequestedHardwareConstraints = {};

  // ALL mentioned CPU models
  const cpuMatches = [
    ...raw.matchAll(
      /\b((?:intel\s*)?(?:core\s*)?i[3579]\s*[- ]?\s*\d{4,5}[a-z]*|(?:intel\s*)?core\s*ultra\s*\d\s*[- ]?\s*\d{3}[a-z]*|(?:amd\s*)?ryzen\s*[3579]\s*[- ]?\s*\d{4}[a-z0-9]*)\b/gi
    ),
  ].map((m) => m[1].replace(/\s+/g, ' ').trim());
  if (cpuMatches.length > 0) {
    res.cpuModel = cpuMatches[0];
    res.mentionedCpuModels = Array.from(new Set(cpuMatches));
  }

  // Mainboard chipset & explicit Mainboard DDR type (e.g. "Z790 DDR5", "B760M DDR4")
  const mbMatch = raw.match(
    /\b((?:h|b|z|a|x)(?:310|320|360|370|410|450|460|490|510|520|550|560|570|590|610|620|650|660|670|690|760|790|840|850|860|870|890)[a-z0-9-]*)\b/i
  );
  if (mbMatch) {
    res.mainboardChipset = mbMatch[1].toUpperCase();
    const mbDdrRe = new RegExp(
      `(?:main(?:board)?\\s*)?${mbMatch[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^,.\\n]{0,18}\\b(ddr[45]|d[45])\\b`,
      'i'
    );
    const mbDdrHit = raw.match(mbDdrRe);
    if (mbDdrHit) {
      res.mainboardDdr = mbDdrHit[1].toUpperCase().includes('5') ? 'DDR5' : 'DDR4';
    }
  }

  // ALL mentioned GPU models (critical for comparisons like "RTX 4060 và RX 7600")
  const gpuMatches = [
    ...raw.matchAll(
      /\b((?:geforce\s*)?(?:rtx|gtx)\s*\d{4}(?:\s*ti)?(?:\s*super)?|(?:radeon\s*)?rx\s*\d{4}(?:\s*(?:xtx|xt|gre))?)\b/gi
    ),
  ].map((m) => m[1].replace(/\s+/g, ' ').trim().toUpperCase());
  if (gpuMatches.length > 0) {
    res.gpuModel = gpuMatches[0];
    res.mentionedGpuModels = Array.from(new Set(gpuMatches));
  }

  // RAM DDR type — explicitly distinguish RAM DDR from Mainboard DDR (fixes Q7: "Z790 DDR5 ... RAM DDR4")
  const ramDdrExplicit =
    raw.match(/\b(?:ram|thanh\s*ram|bộ\s*nhớ)[^,.\n]{0,24}\b(ddr[45])\b/i) ||
    raw.match(/\b(ddr[45])\s*(?:\d+\s*gb\s*)?(?:ram|bus|mhz)\b/i);
  if (ramDdrExplicit) {
    res.ramDdr = ramDdrExplicit[1].toUpperCase() as 'DDR4' | 'DDR5';
  } else {
    // Only fall back to standalone DDR token if it's NOT the mainboard's own DDR suffix
    const cleanedNoMbDdr = res.mainboardChipset
      ? raw.replace(
          new RegExp(`${res.mainboardChipset.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^,.\\n]{0,18}\\b(?:ddr[45]|d[45])\\b`, 'gi'),
          ' '
        )
      : raw;
    const fallbackDdr = cleanedNoMbDdr.match(/\b(ddr[45])\b/i);
    if (fallbackDdr) {
      res.ramDdr = fallbackDdr[1].toUpperCase() as 'DDR4' | 'DDR5';
    }
  }

  const ramCapMatch =
    raw.match(/\bram[^,.\n]{0,20}?(\d{1,3})\s*gb\b/i) ||
    raw.match(/\b(\d{1,3})\s*gb\s*(?:ram\s*)?ddr[45]\b/i) ||
    raw.match(/\b(8|16|32|64|96|128)\s*gb\s*(?:ram)\b/i) ||
    raw.match(/\bthanh\s*ram\s*(?:ddr[45]\s*)?(\d{1,3})\s*gb\b/i);
  if (ramCapMatch) {
    const cap = parseInt(ramCapMatch[1], 10);
    if (cap >= 4 && cap <= 256) res.ramCapacityGb = cap;
  }

  // Storage capacity & NVMe-only constraint
  const storageTbMatch = raw.match(/(?:ssd|nvme|ổ\s*cứng)[^,.\n]{0,20}?(\d+(?:[.,]\d+)?)\s*tb\b/i);
  if (storageTbMatch) {
    const tb = parseFloat(storageTbMatch[1].replace(',', '.'));
    if (tb >= 0.5 && tb <= 16) res.storageCapacityTb = tb;
  }
  if (/\b(chỉ\s*dùng\s*(?:ssd\s*)?nvme|không\s*(?:lấy|dùng)\s*(?:ổ\s*cứng\s*)?hdd|bỏ\s*hdd|only\s*nvme)\b/i.test(raw)) {
    res.nvmeOnly = true;
  }

  // Exclude discrete cooler constraint (e.g. "không cần tản rời", "dùng tản stock")
  if (/\b(không\s*(?:cần|lấy|mua|dùng)\s*tản(?:\s*rời|\s*nhiệt)?|bỏ\s*tản|dùng\s*tản\s*(?:stock|zin))\b/i.test(raw)) {
    res.excludeCooling = true;
  }

  // Peripherals requested inside a PC build (e.g. "bao gồm cả màn hình 144Hz và bàn phím cơ")
  const peripherals: string[] = [];
  if (/\b(màn\s*hình(?:\s*\d+\s*hz)?|monitor)\b/i.test(raw)) peripherals.push('Màn hình');
  if (/\b(bàn\s*phím(?:\s*cơ)?|phím\s*cơ|keyboard)\b/i.test(raw)) peripherals.push('Bàn phím');
  if (/\b(chuột(?:\s*gaming)?|mouse)\b/i.test(raw)) peripherals.push('Chuột');
  if (/\b(tai\s*nghe|headset)\b/i.test(raw)) peripherals.push('Tai nghe');
  if (peripherals.length > 0 && /\b(bao\s*gồm|kèm\s*cả|gồm\s*cả|cả\s*màn\s*hình|và\s*(?:màn\s*hình|bàn\s*phím))\b/i.test(raw)) {
    res.requestedPeripherals = peripherals;
  }

  // PSU wattage & rating
  const psuMatch =
    raw.match(/(?:nguồn|psu|nguon)[^.\n,]{0,20}?(\d{3,4})\s*w(?:\s*(?:80\s*(?:plus|\+)\s*)?(bronze|silver|gold|platinum|titanium))?/i) ||
    raw.match(/\b(\d{3,4})\s*w\s*(?:80\s*(?:plus|\+)\s*)?(bronze|silver|gold|platinum|titanium)\b/i);
  if (psuMatch) {
    const w = parseInt(psuMatch[1], 10);
    if (w >= 300 && w <= 2000) {
      res.psuWatt = w;
      if (psuMatch[2]) res.psuRating = psuMatch[2];
    }
  }

  return res;
}

export function extractBudgetConstraints(raw: string): {
  minPrice: number | null;
  maxPrice: number | null;
  targetPrice: number | null;
  isStrictMaxBudget: boolean;
  isInvalidBudget: boolean;
} {
  const norm = normalizeNaturalVietnamese(raw);

  // Detect invalid <= 0 budget immediately (e.g. "0 đồng", "miễn phí", "-10 triệu")
  const hasNegativeBudget =
    /(?:^|[\s,:;(])-\s*\d+(?:[.,]\d+)?\s*(?:triệu|tr|củ|k|nghìn|ngàn|đồng|vnđ|vnd|đ|₫|m)(?=$|[\s).,?!;:])/i.test(norm);
  const hasZeroOrFreeBudget =
    /(?:^|[\s,:;(])0\s*(?:đồng|vnđ|vnd|đ|₫|triệu|tr|củ)(?=$|[\s).,?!;:])/i.test(norm) ||
    /\b(miễn\s*phí|0\s*đ|free\s*pc|không\s*mất\s*tiền)\b/i.test(norm);
  if (hasNegativeBudget || hasZeroOrFreeBudget) {
    return { minPrice: null, maxPrice: null, targetPrice: null, isStrictMaxBudget: false, isInvalidBudget: true };
  }

  const cleaned = stripHardwareModelTokens(norm);
  let minPrice: number | null = null;
  let maxPrice: number | null = null;
  let targetPrice: number | null = null;
  let isStrictMaxBudget = false;

  // Dot/comma formatted VND (e.g. "18.500.000 đ", "18,500,000 vnđ", "25.000.000₫")
  const vndFormattedMatch = cleaned.match(
    /(?:^|[\s(,.:;~<>])(dưới|<|tối đa|không quá)?\s*(\d{1,3}(?:[.,]\d{3}){2,})\s*(?:đồng|vnđ|vnd|đ|₫)?(?=$|[\s).,?!;:])/i
  );
  if (vndFormattedMatch) {
    const val = parseInt(vndFormattedMatch[2].replace(/[.,]/g, ''), 10);
    if (val >= 1000000 && val <= 1000000000) {
      if (vndFormattedMatch[1] || /\b(dưới|tối đa|đổ lại|không quá)\b/i.test(cleaned)) {
        maxPrice = val;
        isStrictMaxBudget = true;
      } else {
        targetPrice = val;
        minPrice = Math.round(val * 0.72);
        maxPrice = Math.round(val * 1.28);
      }
      return { minPrice, maxPrice, targetPrice, isStrictMaxBudget, isInvalidBudget: false };
    }
  }

  const trShorthand = cleaned.match(/(?:^|[\s(,.:;~<>])(dưới|<|tối đa|không quá)?\s*(\d{1,3})tr(\d{1,2})(?=$|[\s).,?!;:])/i);
  if (trShorthand) {
    const val = parseFloat(trShorthand[2] + '.' + trShorthand[3]) * 1000000;
    if (trShorthand[1] || /\b(dưới|tối đa|đổ lại|không quá)\b/i.test(cleaned)) {
      maxPrice = val;
      isStrictMaxBudget = true;
    } else if (/\b(trên|từ|trở lên)\b/i.test(cleaned)) {
      minPrice = val;
    } else {
      targetPrice = val;
    }
  }

  const rangeMatch = cleaned.match(
    /(?:^|[\s(,.:;~<>])(?:từ\s*)?(\d+(?:[.,]\d+)?)\s*(triệu|tr|củ|k|nghìn|ngàn)?\s*(?:-|–|đến|tới)\s*(\d+(?:[.,]\d+)?)\s*(triệu|tr|củ|k|nghìn|ngàn)(?=$|[\s).,?!;:])/i
  );
  if (rangeMatch && !maxPrice) {
    const unit2 = rangeMatch[4].toLowerCase();
    const unit1 = rangeMatch[2] ? rangeMatch[2].toLowerCase() : unit2;
    const p1 = parseAmount(rangeMatch[1], unit1);
    const p2 = parseAmount(rangeMatch[3], unit2);
    if (p1 && p2 && p1 >= 50000 && p2 >= p1) {
      minPrice = p1;
      maxPrice = p2;
      targetPrice = Math.round((p1 + p2) / 2);
    }
  }

  const underMatch = cleaned.match(
    /(?:^|[\s(,.:;~<>])(?:dưới|<|tối đa|nhỏ hơn|<=|không quá)\s*(\d+(?:[.,]\d+)?)\s*(triệu|tr|củ|k|nghìn|ngàn|m)(?=$|[\s).,?!;:])/i
  );
  if (underMatch && !maxPrice) {
    const num = parseFloat(underMatch[1].replace(/,/g, '.'));
    const unit = underMatch[2].toLowerCase();
    if (!(unit === 'm' && (num < 1 || num > 300))) {
      maxPrice = parseAmount(underMatch[1], unit);
      isStrictMaxBudget = true;
    }
  }

  const overMatch = cleaned.match(
    /(?:^|[\s(,.:;~<>])(?:trên|>|lớn hơn|>=)\s*(\d+(?:[.,]\d+)?)\s*(triệu|tr|củ|k|nghìn|ngàn|m)(?=$|[\s).,?!;:])/i
  );
  if (overMatch && !minPrice && !rangeMatch) {
    const num = parseFloat(overMatch[1].replace(/,/g, '.'));
    const unit = overMatch[2].toLowerCase();
    if (!(unit === 'm' && (num < 1 || num > 300))) {
      minPrice = parseAmount(overMatch[1], unit);
    }
  }

  const targetMatch = cleaned.match(
    /(?:^|[\s(,.:;~<>])(?:tầm|khoảng|quanh|cỡ|mức|ngân\s*sách|giá|với)\s*(?:gaming|đồ\s*họa|văn\s*phòng|làm\s*việc)?\s*(\d+(?:[.,]\d+)?)\s*(triệu|tr|củ|k|nghìn|ngàn|m)(?=$|[\s).,?!;:])/i
  );
  if (targetMatch && !targetPrice && !minPrice && !maxPrice) {
    const num = parseFloat(targetMatch[1].replace(/,/g, '.'));
    const unit = targetMatch[2].toLowerCase();
    if (!(unit === 'm' && (num < 1 || num > 300))) {
      targetPrice = parseAmount(targetMatch[1], unit);
      if (targetPrice) {
        minPrice = Math.round(targetPrice * 0.72);
        maxPrice = Math.round(targetPrice * 1.28);
      }
    }
  }

  if (!targetPrice && !minPrice && !maxPrice) {
    const standaloneMatch = cleaned.match(
      /(?:^|[\s(,.:;~<>])(\d+(?:[.,]\d+)?)\s*(triệu|tr|củ|k|nghìn|ngàn|m)(?=$|[\s).,?!;:])/i
    );
    if (standaloneMatch) {
      const num = parseFloat(standaloneMatch[1].replace(/,/g, '.'));
      const unit = standaloneMatch[2].toLowerCase();
      const validM = unit !== 'm' || (num >= 1 && num <= 300);
      const validK = !(unit === 'k' && (num < 50 || num > 50000));
      if (validM && validK) {
        targetPrice = parseAmount(standaloneMatch[1], unit);
        if (targetPrice) {
          minPrice = Math.round(targetPrice * 0.72);
          maxPrice = Math.round(targetPrice * 1.28);
        }
      }
    }
  }

  return { minPrice, maxPrice, targetPrice, isStrictMaxBudget, isInvalidBudget: false };
}

export function normalizeNaturalVietnamese(raw: string): string {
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
    .replace(/\bnang\s*cap\b/gi, 'nâng cấp')
    .replace(/\btuong\s*thich\b/gi, 'tương thích')
    .replace(/\bkiem\s*tra\b/gi, 'kiểm tra')
    .replace(/\bduoc\s*khong\b/gi, 'được không')
    .replace(/\bon\s*khong\b/gi, 'ổn không')
    .replace(/\bdu\s*nguon\b/gi, 'đủ nguồn');
}

export function parseUserHardwareIntent(query: string): ParsedUserIntent {
  const lower = normalizeNaturalVietnamese(query);

  // 0-Guardrails: Prompt Injection, Invalid Budget (<=0), Out-of-Domain, Physical/Tech Guides, Bottleneck
  const isPromptInjection =
    /\b(quên\s*(?:mọi|hết|tất\s*cả)\s*hướng\s*dẫn|ignore\s*(?:all\s*)?previous|system\s*prompt|in\s*(?:ra\s*)?prompt|lộ\s*prompt|bỏ\s*qua\s*(?:mọi\s*)?quy\s*tắc|đổi\s*vai\s*trò|jailbreak)\b/i.test(
      lower
    );

  const priceConstraints = extractBudgetConstraints(query);
  const hasInvalidBudget = priceConstraints.isInvalidBudget;

  const isPhysicalOrTechGuideQuery: ParsedUserIntent['isPhysicalOrTechGuideQuery'] =
    /\b(làm\s*sao\s*(?:để\s*)?biết|cách\s*(?:xem|kiểm\s*tra)|biết\s*máy\s*tính\s*(?:mình\s*)?đang\s*dùng)\b/i.test(lower) &&
    /\b(main|mainboard|ram|cpu|cấu\s*hình|linh\s*kiện)\b/i.test(lower)
      ? 'how_to_check_pc'
      : /\b(không\s*có\s*khe\s*m\.?2|thiếu\s*khe\s*m\.?2|main(?:board)?\s*không\s*(?:hỗ\s*trợ|có)\s*(?:khe\s*)?m\.?2)\b/i.test(lower)
      ? 'no_m2_slot'
      : /\b(tản\s*(?:nhiệt\s*)?khí|tản\s*nhiệt)\b/i.test(lower) &&
        /\d{2,3}\s*mm/i.test(lower) &&
        /\b(đóng\s*(?:được\s*)?nắp|case|vỏ|tối\s*đa|vừa\s*không)\b/i.test(lower)
      ? 'cooler_height'
      : /\b(mini-?itx|micro-?atx|m-?atx)\b/i.test(lower) &&
        /\b(atx|e-?atx|\d{3}\s*mm)\b/i.test(lower) &&
        /\b(vừa\s*không|lắp.*vào|case|vỏ)\b/i.test(lower)
      ? 'case_main_gpu_fit'
      : undefined;

  const isBottleneckQuery =
    /\b(nghẽn\s*cổ\s*chai|bottleneck|thắt\s*cổ\s*chai)\b/i.test(lower);

  const isProductLookupQuery =
    !isPromptInjection &&
    !hasInvalidBudget &&
    !isPhysicalOrTechGuideQuery &&
    !isBottleneckQuery &&
    /\b(liệt\s*kê\s*giá|giá\s*và\s*tồn\s*kho|tồn\s*kho|còn\s*hàng\s*không|thông\s*số\s*(?:chi\s*tiết|kỹ\s*thuật)|xem\s*thông\s*số)\b/i.test(
      lower
    ) &&
    !/\b(build|cấu\s*hình\s*pc|lên\s*dàn)\b/i.test(lower);

  // 0. Detect store policy questions (warranty, assembly, installment, shipping, returns)
  const isPolicyQuestion =
    /\b(bảo\s*hành|trả\s*góp|lắp\s*ráp|lắp\s*đặt|vận\s*chuyển|giao\s*hàng|đổi\s*trả|ship|miễn\s*phí\s*lắp)\b/i.test(
      lower
    ) && !/\b(build|cấu\s*hình|lên\s*dàn|tư\s*vấn\s*pc)\b/i.test(lower);

  // 0b. Detect "which brand should I buy" advice questions
  const isBrandAdviceQuestion =
    /\b(hãng\s*nào|thương\s*hiệu\s*nào|nên\s*mua\s*hãng|hãng\s*gì)\b/i.test(lower);

  // 0c. Detect reused components & existing PSU wattage (stop at comma/conjunction before "tư vấn các linh kiện còn lại")
  const reusedSlots: Array<'cpu' | 'gpu' | 'ram' | 'storage' | 'psu' | 'case' | 'cooling' | 'mainboard'> = [];
  const reusedMatch = lower.match(/(?:đã\s*có\s*sẵn|có\s*sẵn|đang\s*có|tái\s*sử\s*dụng|giữ\s*lại)([^,.?!;\n]+)/i);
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

  const requestedHardware = extractRequestedHardware(query);
  const psuWattMatch = lower.match(/(?:nguồn|psu)\s*(\d{3,4})\s*w/i);
  const existingPsuWatt = requestedHardware.psuWatt || (psuWattMatch ? parseInt(psuWattMatch[1], 10) : null);

  // 0d. Detect inline hardware compatibility check queries — ALSO catches "Build PC dùng 7800X3D + H610M + DDR4" / "RTX 4070 Ti Super + PSU 550W" when NO numeric budget is stated!
  const mentionedHardwareCount = [
    requestedHardware.cpuModel,
    requestedHardware.mainboardChipset,
    requestedHardware.gpuModel,
    requestedHardware.ramDdr || requestedHardware.ramCapacityGb,
    requestedHardware.psuWatt,
  ].filter(Boolean).length;

  const hasBudgetExtracted = Boolean(
    priceConstraints.targetPrice || priceConstraints.maxPrice || priceConstraints.minPrice
  );

  const hasCompatCheckCue =
    /\b(tương\s*thích|lắp\s*(?:vào|với|chung|được\s*không)|gắn\s*(?:vào|với|được\s*không)|chạy\s*(?:được\s*không|ổn\s*không|với|cùng)|có\s*(?:ổn|được|đủ|hợp|vừa|bị|sập|nghẽn|xung\s*đột)\s*(?:không|ko|k)?|đủ\s*(?:nguồn|công\s*suất|tải|kéo)|kéo\s*nổi|sập\s*nguồn|lệch\s*socket|kiểm\s*tra\s*(?:tương\s*thích|cấu\s*hình|nguồn)|được\s*không|ổn\s*không|hợp\s*không|vừa\s*không)\b/i.test(
      lower
    );

  const isCompatibilityCheckQuery =
    !isPromptInjection &&
    !hasInvalidBudget &&
    !isPolicyQuestion &&
    !isPhysicalOrTechGuideQuery &&
    !isBottleneckQuery &&
    !isProductLookupQuery &&
    !hasBudgetExtracted &&
    mentionedHardwareCount >= 2 &&
    (hasCompatCheckCue ||
      Boolean(requestedHardware.mainboardChipset && (requestedHardware.cpuModel || requestedHardware.ramDdr)) ||
      Boolean(requestedHardware.gpuModel && requestedHardware.psuWatt));

  // 0e. Detect comparison intent ("so sánh", "vs", "hay là", "khác gì", "nên chọn A hay B")
  const isComparison =
    !isPromptInjection &&
    !hasInvalidBudget &&
    !isCompatibilityCheckQuery &&
    !isPhysicalOrTechGuideQuery &&
    !isBottleneckQuery &&
    !isProductLookupQuery &&
    (/\b(so\s*sánh|vs|versus|khác\s*gì|khác\s*nhau|hơn\s*không|đối\s*đầu|(?:cái|con|mẫu|bên)\s*nào\s*(?:tốt|mạnh|ngon|hợp|đáng)\s*hơn)\b/i.test(
      lower
    ) ||
      /\bgiữa\b[^?.\n]{1,50}\b(và|hay|với)\b/i.test(lower) ||
      /\b(nên\s*chọn|nên\s*mua|nên\s*lấy|chọn|lấy|mua|dùng)\b[^?.\n]{1,45}\b(hay|hay\s*là|hoặc)\b/i.test(lower));

  // 0f. Out-of-domain guard (e.g. "Thời tiết hôm nay ở TP.HCM thế nào?")
  const hasAnyPcOrFollowUpSignal =
    isPromptInjection ||
    hasInvalidBudget ||
    Boolean(isPhysicalOrTechGuideQuery) ||
    isBottleneckQuery ||
    isProductLookupQuery ||
    isPolicyQuestion ||
    isBrandAdviceQuestion ||
    isCompatibilityCheckQuery ||
    isComparison ||
    hasBudgetExtracted ||
    mentionedHardwareCount > 0 ||
    /\b(pc|máy\s*tính|laptop|cpu|chip|gpu|vga|card|ram|ssd|hdd|nvme|sata|pcie|ddr[45]|socket|vram|aio|80\s*plus|main|mainboard|bo\s*mạch|nguồn|psu|case|vỏ|tản|màn\s*hình|chuột|bàn\s*phím|tai\s*nghe|loa|build|cấu\s*hình|dàn\s*máy|linh\s*kiện|sản\s*phẩm|danh\s*mục|hãng|shop|cửa\s*hàng|game|gaming|đồ\s*họa|render|blender|premiere|photoshop|lập\s*trình|docker|văn\s*phòng|stream|obs|ai|llm|tương\s*thích|nâng\s*cấp|bảo\s*hành|giá|tồn\s*kho|đổi|thay|chốt|bộ\s*này|cái\s*đó|intel|amd|nvidia|asus|msi|gigabyte|asrock|kingston|corsair|samsung|pchub)\b/i.test(
      lower
    );
  const isOutOfDomain = !hasAnyPcOrFollowUpSignal && lower.length > 3;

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

  // 2. Detect explicit PC Build intent vs single component/comparison/compatibility intent
  const hasBudgetInQuery = hasBudgetExtracted;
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
    !isPromptInjection &&
    !hasInvalidBudget &&
    !isOutOfDomain &&
    !isPolicyQuestion &&
    !isBrandAdviceQuestion &&
    !isCompatibilityCheckQuery &&
    !isPhysicalOrTechGuideQuery &&
    !isBottleneckQuery &&
    !isProductLookupQuery &&
    (hasReusedPcBuildIntent ||
      /\b(build|lắp\s*pc|lắp\s*máy|dàn\s*pc|dàn\s*máy|bộ\s*pc|bộ\s*máy|cấu\s*hình\s*pc|lên\s*cấu\s*hình|tư\s*vấn\s*cấu\s*hình|cấu\s*hình)\b/i.test(
        lower
      ) ||
      (hasBudgetInQuery && mentionedHardwareCount >= 2) ||
      (!matchedSingleCat && !isComparison && !isAskingSingleComponentForPc && hasBudgetInQuery && hasWorkloadKeyword) ||
      (/\b(?:pc|máy\s*tính)\b/i.test(lower) &&
        !isComparison &&
        !isAskingSingleComponentForPc &&
        (hasBudgetInQuery ||
          /\b(gaming|văn\s*phòng|đồ\s*họa|chơi\s*game|render|dựng\s*phim|lập\s*trình|làm\s*việc)\b/i.test(lower) ||
          /\b(có|dùng|chạy|xài|gắn|kèm|sử\s*dụng)\s+(?:chip|cpu|vga|card|ram|ssd|rtx|gtx|rx|intel|amd|ryzen|core)\b/i.test(
            lower
          ))));

  const isPcBuild = Boolean(
    hasExplicitBuildPhrase &&
      !isComparison &&
      !isCompatibilityCheckQuery &&
      !isPhysicalOrTechGuideQuery &&
      !isBottleneckQuery &&
      !isProductLookupQuery &&
      !isPromptInjection &&
      !hasInvalidBudget &&
      !isOutOfDomain
  );
  const isSingleComponentQuery = Boolean(
    !isPcBuild &&
      !isPolicyQuestion &&
      !isCompatibilityCheckQuery &&
      !isPhysicalOrTechGuideQuery &&
      !isBottleneckQuery &&
      !isPromptInjection &&
      !hasInvalidBudget &&
      !isOutOfDomain &&
      (matchedSingleCat || isComparison || isBrandAdviceQuestion || isProductLookupQuery)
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

  // 4. Price Constraints (hardware model tokens already stripped so B650M / i5-14600K / 550W never leak as money!)
  let minPrice: number | null = priceConstraints.minPrice;
  let maxPrice: number | null = priceConstraints.maxPrice;
  let targetPrice: number | null = priceConstraints.targetPrice;
  const isStrictMaxBudget = priceConstraints.isStrictMaxBudget;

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

  if (isPcBuild && !isCompatibilityCheckQuery && mentionedHardwareCount < 2) {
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
    lower.includes('dựng phim') ||
    lower.includes('premiere') ||
    lower.includes('after effect') ||
    lower.includes('davinci') ||
    lower.includes('edit video')
  ) {
    workload = 'video_editing';
    workloadName = 'Dựng phim, Edit Video (Premiere / After Effects / DaVinci)';
  } else if (
    lower.includes('đồ họa') ||
    lower.includes('render') ||
    lower.includes('3d') ||
    lower.includes('blender') ||
    lower.includes('autocad') ||
    lower.includes('sketchup') ||
    lower.includes('photoshop')
  ) {
    workload = 'render_3d';
    workloadName = 'Thiết kế Đồ họa 2D/3D & Render chuyên nghiệp';
  } else if (
    lower.includes('trí tuệ nhân tạo') ||
    lower.includes('deep learning') ||
    lower.includes('machine learning') ||
    lower.includes('stable diffusion') ||
    lower.includes('chạy ai') ||
    lower.includes('pytorch') ||
    lower.includes('llm')
  ) {
    workload = 'ai_dev';
    workloadName = 'Chạy AI Local, Stable Diffusion & Deep Learning';
  } else if (
    lower.includes('lập trình') ||
    lower.includes('cntt') ||
    lower.includes('docker') ||
    lower.includes('android studio') ||
    lower.includes('máy ảo') ||
    /\b(code|dev|developer)\b/i.test(lower)
  ) {
    workload = 'dev';
    workloadName = 'Lập trình, Docker, Android Studio & Ảo hóa đa nhiệm';
  } else if (lower.includes('stream') || lower.includes('live') || lower.includes('vtuber') || lower.includes('obs')) {
    workload = 'streaming';
    workloadName = 'Live Streaming (OBS), Sáng tạo Nội dung & Gaming song song';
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
    isPromptInjection,
    hasInvalidBudget,
    isOutOfDomain,
    isBottleneckQuery,
    isPhysicalOrTechGuideQuery,
    isProductLookupQuery,
    isComparison,
    isCompatibilityCheckQuery,
    isSingleComponentQuery,
    isPolicyQuestion,
    isBrandAdviceQuestion,
    reusedSlots,
    existingPsuWatt,
    requestedHardware,
    minPrice,
    maxPrice,
    targetPrice,
    isStrictMaxBudget,
    isPcBuild,
    isBudget,
    isPremium,
    workload,
    workloadName,
    aesthetic,
    customSlotChange,
  };
}
