import { extractBudgetConstraints } from './ai-query-parser';

export interface CatalogProduct {
  id: string;
  name: string;
  slug?: string;
  sku?: string;
  category_name?: string;
  category_slug?: string;
  brand_name?: string;
  brand_slug?: string;
  price: number;
  original_price?: number;
  originalPrice?: number;
  sale_price?: number | null;
  stock?: number;
  warranty_months?: number;
  specs?: Record<string, any> | string;
  slot?: string;
  quantity?: number;
}

export interface CompatRuleRow {
  id?: string;
  rule_type: string;
  source_category?: string;
  target_category?: string;
  config?: Record<string, any>;
  is_active?: boolean;
}

export interface BottleneckAssessment {
  percent: number;
  level: string;
  detail: string;
}

export interface CheckBuildReport {
  compatibilityScore: number; // 0 - 100
  compatibilityLevel: string;
  checksPassedCount: number;
  checksTotalCount: number;
  psuWattage: number | null;
  psuLoadPercent: number | null;
  psuHeadroomPercent: number | null;
  bottleneck: BottleneckAssessment;
  errors: string[];
  warnings: string[];
  insufficientData: string[];
  passed: string[];
  totalPrice: number;
  estimatedWattage: number;
  recommendedPsu: number;
  isEmpty: boolean;
}

function normalizeSpecsObj(specs: any): Record<string, any> {
  if (!specs) return {};
  if (typeof specs === 'object' && !Array.isArray(specs)) return specs;
  return {};
}

function getSpecText(p: CatalogProduct): string {
  const s = normalizeSpecsObj(p.specs);
  const specStr =
    typeof p.specs === 'string'
      ? p.specs
      : Object.entries(s)
          .map(([k, v]) => `${k}:${Array.isArray(v) ? v.join(',') : v}`)
          .join(' ');
  return `${p.name || ''} ${specStr}`.toUpperCase();
}

export function detectSlot(p: CatalogProduct): string {
  if (p.slot) return p.slot.toLowerCase();
  const cat = `${p.category_slug || ''} ${p.category_name || ''}`.toLowerCase();
  const n = (p.name || '').toLowerCase();

  if (cat.includes('cpu') || cat.includes('vi xử lý')) return 'cpu';
  if (cat.includes('mainboard') || cat.includes('bo mạch')) return 'mainboard';
  if (cat.includes('ram') || cat.includes('bộ nhớ')) return 'ram';
  if (cat.includes('vga') || cat.includes('gpu') || cat.includes('card màn')) return 'gpu';
  if (cat.includes('ssd') || cat.includes('hdd') || cat.includes('storage') || cat.includes('ổ cứng')) return 'storage';
  if (cat.includes('psu') || cat.includes('nguồn')) return 'psu';
  if (cat.includes('case') || cat.includes('vỏ')) return 'case';
  if (cat.includes('cooling') || cat.includes('tản')) return 'cooling';
  if (cat.includes('monitor') || cat.includes('màn hình')) return 'monitor';

  if (n.includes('intel core') || n.includes('ryzen') || n.includes('athlon')) return 'cpu';
  if (n.includes('mainboard') || /\b(z790|b760|h610|z890|b860|b650|x670|x870|a620|b550|b450|a520|h510)\b/.test(n)) return 'mainboard';
  if (n.includes('ram') || n.includes('ddr4') || n.includes('ddr5')) return 'ram';
  if (n.includes('rtx') || n.includes('gtx') || n.includes('radeon') || /\brx\s*\d/.test(n)) return 'gpu';
  if (n.includes('ssd') || n.includes('nvme') || n.includes('hdd')) return 'storage';
  if (n.includes('nguồn') || /\bpsu\b/.test(n)) return 'psu';
  if (n.includes('case') || n.includes('vỏ máy')) return 'case';
  if (n.includes('tản nhiệt') || n.includes('aio')) return 'cooling';
  return 'other';
}

export function extractSocket(p: CatalogProduct): string | null {
  const s = normalizeSpecsObj(p.specs);
  if (s.socket) return String(s.socket).toUpperCase().replace(/\s+/g, '');

  const txt = getSpecText(p);
  if (txt.includes('LGA1851') || txt.includes('LGA 1851')) return 'LGA1851';
  if (txt.includes('LGA1700') || txt.includes('LGA 1700')) return 'LGA1700';
  if (txt.includes('LGA1200') || txt.includes('LGA 1200')) return 'LGA1200';
  if (txt.includes('LGA1151') || txt.includes('LGA 1151')) return 'LGA1151';
  if (txt.includes('AM5')) return 'AM5';
  if (txt.includes('AM4')) return 'AM4';

  const slot = detectSlot(p);
  if (slot === 'cpu') {
    if (/\bCORE ULTRA\b|\b(?:245|265|285|235)[KF]?\b/.test(txt)) return 'LGA1851';
    if (
      /\b(?:I[3579][- ]?(?:14|13|12)\d{3}[A-Z]*)\b/.test(txt) ||
      (txt.includes('INTEL') && /\b(?:14\d{3}|13\d{3}|12\d{3})[A-Z]*\b/.test(txt))
    )
      return 'LGA1700';
    if (/\b(?:I[3579][- ]?(?:11|10)\d{3}[A-Z]*)\b/.test(txt)) return 'LGA1200';
    if (/\bRYZEN\s*[3579]?\s*(?:7\d{3}|8\d{3}|9\d{3})/.test(txt)) return 'AM5';
    if (/\b(?:RYZEN\s*[3579]?\s*(?:1\d{3}|2\d{3}|3\d{3}|4\d{3}|5\d{3})|ATHLON\s*3000G)\b/.test(txt)) return 'AM4';
  }
  if (slot === 'mainboard') {
    if (/\b(Z890|B860)\b/.test(txt)) return 'LGA1851';
    if (/\b(Z790|B760|H610|Z690|B660)\b/.test(txt)) return 'LGA1700';
    if (/\b(Z590|B560|H510|Z490|B460|H410)\b/.test(txt)) return 'LGA1200';
    if (/\b(X870|X670|B650|A620|B850)\b/.test(txt)) return 'AM5';
    if (/\b(X570|B550|A520|B450|A320)\b/.test(txt)) return 'AM4';
  }
  return null;
}

export function extractDdrType(p: CatalogProduct): 'DDR4' | 'DDR5' | null {
  const s = normalizeSpecsObj(p.specs);
  const raw = String(s.ram_type || s.memory_type || s.ddr || '').toUpperCase();
  if (raw.includes('DDR5')) return 'DDR5';
  if (raw.includes('DDR4')) return 'DDR4';

  const txt = getSpecText(p);
  if (txt.includes('DDR5') || /\bD5\b/.test(txt)) return 'DDR5';
  if (txt.includes('DDR4') || /\bD4\b/.test(txt)) return 'DDR4';

  const slot = detectSlot(p);
  if (slot === 'mainboard') {
    const sock = extractSocket(p);
    if (sock === 'AM5' || sock === 'LGA1851') return 'DDR5';
    if (sock === 'AM4' || sock === 'LGA1200' || sock === 'LGA1151') return 'DDR4';
    // Intel LGA1700 boards without DDR5/D5 suffix default to DDR4 in VN retail naming
    if (sock === 'LGA1700') return 'DDR4';
  }
  return null;
}

export function extractWattage(p: CatalogProduct): number | null {
  const s = normalizeSpecsObj(p.specs);
  const w = parseInt(String(s.wattage || s.power_w || s.psu_wattage || '0').replace(/[^\d]/g, ''), 10);
  if (w >= 250) return w;
  const match = getSpecText(p).match(/\b(350|400|450|500|550|600|650|700|750|800|850|1000|1050|1200|1300|1500|1600)\s*W\b/);
  if (match) return parseInt(match[1], 10);
  if (detectSlot(p) === 'psu') {
    const numMatch = (p.name || '').match(/\b(450|500|550|600|650|700|750|800|850|1000|1200|1300|1500|1600)\b/);
    if (numMatch) return parseInt(numMatch[1], 10);
  }
  return null;
}

export function extractTdp(p: CatalogProduct, slot: string): number {
  const s = normalizeSpecsObj(p.specs);
  const explicit = parseInt(String(s.tdp_watt || s.tdp || s.tdp_w || s.power_draw || '0').replace(/[^\d]/g, ''), 10);
  if (explicit > 0) return explicit;
  if (slot === 'cpu') {
    const txt = getSpecText(p);
    if (/I9|R9|7950|9950|14900|285K/.test(txt)) return 210;
    if (/I7|R7|7800|9700|14700|265K/.test(txt)) return 165;
    if (/I5|R5|7600|7500|14600|14400|13400|12400|245K|235/.test(txt)) return 110;
    return 65;
  }
  if (slot === 'gpu') {
    const txt = getSpecText(p);
    if (/5090|4090/.test(txt)) return 450;
    if (/5080|4080|7900\s*XTX/.test(txt)) return 320;
    if (/5070|4070\s*TI|7900\s*XT/.test(txt)) return 260;
    if (/4070|3070|7800\s*XT|7700/.test(txt)) return 215;
    if (/4060\s*TI|3060\s*TI|7600/.test(txt)) return 165;
    if (/4060|3060|3050|1650|RX\s*6600/.test(txt)) return 130;
    return 180;
  }
  if (slot === 'mainboard') return 45;
  if (slot === 'ram') return 12;
  if (slot === 'storage') return 10;
  if (slot === 'cooling') return 15;
  return 10;
}

function estimateCpuPerfTier(cpu: CatalogProduct): number {
  const txt = getSpecText(cpu);
  if (/9950X3D|9800X3D|7950X3D|7800X3D|14900K|285K/.test(txt)) return 6;
  if (/I9|RYZEN\s*9|14700K|13700K|265K|9700X|7900/.test(txt)) return 5;
  if (/14600K|13600K|245K|7700|9600X|7600X|7600|7500F|14400|13400|5700X3D|5800X3D/.test(txt)) return 4;
  if (/12400|5600X|5600|5700X|12600/.test(txt)) return 3;
  if (/I3|12100|13100|14100|5500|4500|3600|3200G|5600G/.test(txt)) return 2;
  return 1.5;
}

function estimateGpuPerfTier(gpu: CatalogProduct): number {
  const txt = getSpecText(gpu);
  if (/5090|4090/.test(txt)) return 6;
  if (/5080|4080|7900\s*XTX|5070\s*TI/.test(txt)) return 5.3;
  if (/4070\s*TI|4070\s*SUPER|5070|7900\s*XT|7800\s*XT/.test(txt)) return 4.5;
  if (/4070|4060\s*TI|7700\s*XT|3070|6750\s*XT/.test(txt)) return 3.8;
  if (/4060|7600|3060|6650\s*XT|6600|B580/.test(txt)) return 3;
  if (/3050|1660|1650|6500\s*XT/.test(txt)) return 2;
  return 2.5;
}

function assessBottleneck(cpu?: CatalogProduct, gpu?: CatalogProduct): BottleneckAssessment {
  if (!cpu && !gpu) {
    return {
      percent: 0,
      level: 'Chưa đủ dữ liệu CPU/VGA',
      detail: 'Cần chọn CPU và VGA để tính toán tỷ lệ nghẽn cổ chai.',
    };
  }
  if (cpu && !gpu) {
    return {
      percent: 0,
      level: 'Đồ họa tích hợp đồng bộ (0%)',
      detail: 'Sử dụng iGPU tích hợp cho văn phòng/lập trình/nhu cầu nhẹ, không phát sinh nghẽn cổ chai GPU rời.',
    };
  }
  if (!cpu && gpu) {
    return {
      percent: 0,
      level: 'Chưa chọn CPU',
      detail: 'Vui lòng chọn thêm CPU để tính độ cân bằng với VGA.',
    };
  }

  const cpuTier = estimateCpuPerfTier(cpu!);
  const gpuTier = estimateGpuPerfTier(gpu!);
  const diff = gpuTier - cpuTier; // > 0 means GPU is stronger than CPU; < 0 means CPU is stronger than GPU

  if (Math.abs(diff) <= 0.8) {
    const pct = Math.max(2, Math.round(3 + Math.abs(diff) * 4));
    return {
      percent: pct,
      level: `Cân bằng tối ưu (~${pct}%)`,
      detail: `CPU và VGA cùng phân khúc hiệu năng, khai thác ~${100 - pct}% sức mạnh đồ họa mà không bị nghẽn cổ chai.`,
    };
  }

  if (diff > 0.8) {
    // GPU stronger than CPU
    const pct = Math.min(35, Math.round(8 + (diff - 0.5) * 9));
    return {
      percent: pct,
      level: pct >= 18 ? `CPU nghẽn nhẹ VGA (~${pct}% ở 1080p)` : `Tương đối cân bằng (~${pct}%)`,
      detail:
        pct >= 18
          ? `VGA mạnh hơn phân khúc CPU (có thể nghẽn khoảng ${pct}% ở Full HD 1080p, nhưng sẽ giảm còn ~${Math.max(4, Math.round(pct * 0.5))}% khi chơi ở 2K/4K).`
          : `VGA nhỉnh hơn nhẹ so với CPU (~${pct}%), rất hợp để ưu tiên thiết lập đồ họa High–Ultra ở 1080p/2K.`,
    };
  }

  // CPU stronger than GPU (normal & healthy for eSports / Premiere / CPU-heavy work!)
  const pct = Math.min(22, Math.round(4 + (Math.abs(diff) - 0.6) * 5));
  return {
    percent: pct,
    level: `CPU dư hiệu năng (~${pct}%)`,
    detail: `CPU dư sức kéo 100% công suất VGA (rất tốt cho eSports FPS cao, render CPU/dựng phim và sẵn sàng nâng cấp VGA mạnh hơn về sau).`,
  };
}

export function formatSpecsSummary(p: CatalogProduct): string {
  if (typeof p.specs === 'string' && p.specs.trim()) return p.specs.trim();
  const s = normalizeSpecsObj(p.specs);
  const slot = detectSlot(p);
  const parts: string[] = [];
  const sock = extractSocket(p);
  const ddr = extractDdrType(p);

  if (slot === 'cpu') {
    const cores = s.core_count || s.cores;
    const threads = s.thread_count || s.threads;
    if (cores) parts.push(`${cores} nhân${threads ? ` ${threads} luồng` : ''}`);
    if (sock) parts.push(`Socket ${sock}`);
    if (Array.isArray(s.ram_support) && s.ram_support.length > 0) parts.push(s.ram_support.join('/'));
    const tdp = extractTdp(p, 'cpu');
    if (tdp > 0) parts.push(`${tdp}W TDP`);
  } else if (slot === 'mainboard') {
    if (sock) parts.push(`Socket ${sock}`);
    if (ddr) parts.push(ddr);
    if (s.form_factor) parts.push(String(s.form_factor));
  } else if (slot === 'ram') {
    if (ddr) parts.push(ddr);
    if (s.capacity || s.capacity_gb) parts.push(s.capacity ? String(s.capacity) : `${s.capacity_gb}GB`);
    if (s.kit) parts.push(String(s.kit));
    if (s.bus_speed_mhz || s.speed) parts.push(s.bus_speed_mhz ? `${s.bus_speed_mhz}MHz` : String(s.speed));
  } else if (slot === 'gpu') {
    if (s.vram_gb) parts.push(`${s.vram_gb}GB VRAM`);
    else if (s.vram) parts.push(String(s.vram));
    const tdp = extractTdp(p, 'gpu');
    if (tdp > 0) parts.push(`${tdp}W TDP`);
    if (s.length_mm) parts.push(`${s.length_mm}mm`);
  } else if (slot === 'psu') {
    const w = extractWattage(p);
    if (w) parts.push(`${w}W`);
    if (s.efficiency_rating || s.efficiency) parts.push(String(s.efficiency_rating || s.efficiency).replace(/_/g, ' '));
  } else if (slot === 'storage') {
    if (s.type || s.interface) parts.push(String(s.type || s.interface).replace(/_/g, ' '));
    if (s.capacity_gb) parts.push(s.capacity_gb >= 1000 ? `${s.capacity_gb / 1000}TB` : `${s.capacity_gb}GB`);
    else if (s.capacity) parts.push(String(s.capacity));
  } else if (slot === 'case') {
    if (Array.isArray(s.supported_mainboards)) parts.push(s.supported_mainboards.join('/'));
    if (s.max_gpu_length_mm) parts.push(`VGA max ${s.max_gpu_length_mm}mm`);
  } else if (slot === 'cooling') {
    if (Array.isArray(s.supported_sockets)) parts.push(s.supported_sockets.join('/'));
    if (s.radiator_size_mm) parts.push(`Rad ${s.radiator_size_mm}mm`);
    else if (s.height_mm) parts.push(`Cao ${s.height_mm}mm`);
  }

  return parts.length > 0 ? parts.join(' | ') : p.category_name || 'Chính hãng';
}

export function checkBuild(items: CatalogProduct[], compatRules?: CompatRuleRow[]): CheckBuildReport {
  const validItems = (items || []).filter(Boolean);
  if (validItems.length === 0) {
    return {
      compatibilityScore: 0,
      compatibilityLevel: 'Chưa có linh kiện để kiểm tra',
      checksPassedCount: 0,
      checksTotalCount: 0,
      psuWattage: null,
      psuLoadPercent: null,
      psuHeadroomPercent: null,
      bottleneck: {
        percent: 0,
        level: 'Chưa có linh kiện',
        detail: 'Chưa có linh kiện được chọn trên Build PC.',
      },
      errors: [],
      warnings: [],
      insufficientData: [],
      passed: [],
      totalPrice: 0,
      estimatedWattage: 0,
      recommendedPsu: 0,
      isEmpty: true,
    };
  }

  const errors: string[] = [];
  const warnings: string[] = [];
  const insufficientData: string[] = [];
  const passed: string[] = [];

  const bySlot: Record<string, CatalogProduct[]> = {};
  for (const item of validItems) {
    const slot = detectSlot(item);
    bySlot[slot] = bySlot[slot] || [];
    bySlot[slot].push(item);

    if (item.stock !== undefined && Number(item.stock) <= 0) {
      errors.push(`Sản phẩm "${item.name}" hiện đang hết hàng (Tồn kho: 0).`);
    }
  }

  const cpu = bySlot.cpu?.[0];
  const mainboard = bySlot.mainboard?.[0];
  const ram = bySlot.ram?.[0];
  const gpu = bySlot.gpu?.[0];
  const psu = bySlot.psu?.[0];
  const pcCase = bySlot.case?.[0];
  const cooling = bySlot.cooling?.[0];
  const storage = bySlot.storage?.[0];

  // 1. CPU <-> Mainboard Socket, VRM & BIOS Update checks
  const cpuSocket = cpu ? extractSocket(cpu) : null;
  const mbSocket = mainboard ? extractSocket(mainboard) : null;
  if (cpu && mainboard) {
    if (!cpuSocket || !mbSocket) {
      insufficientData.push('Chưa đủ thông số Socket của CPU hoặc Mainboard để xác nhận chân cắm.');
    } else if (cpuSocket !== mbSocket) {
      errors.push(`Không tương thích Socket: CPU dùng ${cpuSocket} nhưng Mainboard dùng ${mbSocket}.`);
    } else {
      passed.push(`Socket CPU (${cpuSocket}) khớp 100% với Mainboard (${mbSocket}).`);

      // Rule 1A: VRM power delivery warning (high-TDP CPU on entry chipset)
      const mbSpecsObj = normalizeSpecsObj(mainboard.specs);
      const mbChipset = String(
        mbSpecsObj.chipset ||
          (mainboard.name.match(/\b(H610|B660|B760|Z690|Z790|A320|A520|B450|B550|X570|A620|B650|X670E?|X870E?)\b/i)?.[1] || '')
      ).toUpperCase();
      const cpuTdpVal = extractTdp(cpu, 'cpu');
      const isHighPowerCpu =
        cpuTdpVal >= 150 ||
        /\b(i[79]\s*[- ]?\s*1[234]\d{3}K|i5\s*[- ]?\s*1[34]600K|ryzen\s*9\s*[579]\d{3}X?3?D?)\b/i.test(cpu.name);
      if (isHighPowerCpu && /^(H610|A620|A520|A320)/i.test(mbChipset)) {
        warnings.push(
          `Dàn cấp nguồn VRM trên Mainboard phổ thông (${mbChipset}) khá yếu so với ${cpu.name} (~${cpuTdpVal}W TDP), dễ gây tụt xung (VRM throttling) khi tải nặng — nên cân nhắc lên dòng B760/Z790 hoặc B650/X670.`
        );
      }

      // Rule 1B: BIOS update warning (newer CPU generation on older chipset)
      const needsBiosCheck =
        (/\b14\d{3}[A-Z]*\b/i.test(cpu.name) && /^(Z690|B660|H610)$/i.test(mbChipset)) ||
        (/\bRYZEN\s*[3579]\s*5\d{3}/i.test(cpu.name) && /^(B450|A320|X470)$/i.test(mbChipset)) ||
        (/\bRYZEN\s*[3579]\s*9\d{3}/i.test(cpu.name) && /^(B650|X670|X670E|A620)$/i.test(mbChipset));
      if (needsBiosCheck) {
        warnings.push(
          `Cần kiểm tra và cập nhật phiên bản BIOS mới nhất cho Mainboard (${mbChipset}) để nhận và chạy ổn định với ${cpu.name}.`
        );
      }
    }
  }

  // 2. Mainboard <-> RAM DDR check + CPU ram_support check
  const mbDdr = mainboard ? extractDdrType(mainboard) : null;
  const ramDdr = ram ? extractDdrType(ram) : null;
  if (mainboard && ram) {
    if (!mbDdr || !ramDdr) {
      insufficientData.push('Chưa đủ thông số chuẩn RAM (DDR4/DDR5) giữa Mainboard và RAM.');
    } else if (mbDdr !== ramDdr) {
      errors.push(`Không tương thích chuẩn RAM: Mainboard hỗ trợ ${mbDdr} nhưng RAM là ${ramDdr}.`);
    } else {
      passed.push(`Chuẩn bộ nhớ RAM ${ramDdr} đồng bộ với Mainboard.`);
    }
  }
  if (cpu && ram && ramDdr) {
    const cpuRamSupport = normalizeSpecsObj(cpu.specs).ram_support;
    if (Array.isArray(cpuRamSupport) && cpuRamSupport.length > 0) {
      const supported = cpuRamSupport.map((r: any) => String(r).toUpperCase());
      if (!supported.some((r: string) => r.includes(ramDdr))) {
        errors.push(`CPU (${cpu.name}) chỉ hỗ trợ ${supported.join('/')}, không tương thích RAM ${ramDdr}.`);
      }
    }
  }

  // 3. RAM form factor (desktop DIMM vs laptop SODIMM), slots, max capacity & channels check
  if (ram) {
    const ramTxt = getSpecText(ram);
    const ramItems = bySlot.ram || [ram];
    const totalRamSticks = ramItems.reduce((acc, r) => {
      const rSp = normalizeSpecsObj(r.specs);
      const kitStr = String(rSp.kit || r.name || '');
      const kitMatch = kitStr.match(/\b(\d+)\s*[x×]\s*\d+\s*GB/i);
      const sticksPerUnit = kitMatch ? parseInt(kitMatch[1], 10) : Number(rSp.sticks || 1);
      return acc + sticksPerUnit * Math.max(1, Number(r.quantity || 1));
    }, 0);
    const totalRamGb = ramItems.reduce((acc, r) => {
      const rSp = normalizeSpecsObj(r.specs);
      const capPerUnit =
        Number(rSp.capacity_gb || 0) ||
        (r.name.match(/\b(\d+)\s*GB\b/i)?.[1] ? parseInt(r.name.match(/\b(\d+)\s*GB\b/i)![1], 10) : 0);
      return acc + capPerUnit * Math.max(1, Number(r.quantity || 1));
    }, 0);

    if (/SO-?DIMM|LAPTOP/i.test(ramTxt)) {
      errors.push(`RAM "${ram.name}" là chuẩn Laptop SO-DIMM, không lắp vừa khe RAM Desktop trên Mainboard.`);
    } else {
      // Rule 2: RAM slot count & max capacity vs Mainboard
      if (mainboard) {
        const mbSp = normalizeSpecsObj(mainboard.specs);
        const mbRamSlots = Number(mbSp.ram_slots || 0);
        const mbMaxRamGb = Number(mbSp.max_ram_capacity || 0);
        if (mbRamSlots > 0 && totalRamSticks > mbRamSlots) {
          errors.push(`Số thanh RAM (${totalRamSticks} thanh) vượt quá số khe cắm trên Mainboard (${mbRamSlots} khe).`);
        }
        if (mbMaxRamGb > 0 && totalRamGb > mbMaxRamGb) {
          errors.push(`Tổng dung lượng RAM (${totalRamGb}GB) vượt quá giới hạn tối đa Mainboard hỗ trợ (${mbMaxRamGb}GB).`);
        }
      }

      const isDualKit = totalRamSticks >= 2 || /\b2\s*[x×]\s*\d+|KIT\s*2|DUAL\b/i.test(ramTxt);
      if (!isDualKit && /\b(1X\d+|16GB|8GB|32GB)\b/.test(ramTxt) && !ramTxt.includes('2X')) {
        warnings.push('RAM đang là 1 thanh đơn (Single-Channel); nâng lên 2 thanh Dual-Channel sẽ tối ưu băng thông hơn.');
      } else if (isDualKit) {
        passed.push('RAM chạy kênh đôi (Dual-Channel) tối ưu băng thông đa nhiệm.');
      }
    }
  }

  // 4. Wattage, PSU connectors (12VHPWR <-> ATX 3.0) & Efficiency check (+ Admin compat_rules psu_wattage_guard)
  const estimatedWattage =
    validItems.reduce((sum, item) => sum + extractTdp(item, detectSlot(item)), 0) + 45;
  const gpuSpecsObj = gpu ? normalizeSpecsObj(gpu.specs) : {};
  let gpuRecPsu = Number(gpuSpecsObj.recommended_psu_watt || gpuSpecsObj.recommended_psu || 0);
  if (gpu && gpuRecPsu === 0) {
    const gn = gpu.name.toUpperCase();
    if (/5090/.test(gn)) gpuRecPsu = 1000;
    else if (/4090|5080|7900\s*XTX/.test(gn)) gpuRecPsu = 850;
    else if (/4080|4070\s*TI|5070\s*TI|3080|7900\s*XT/.test(gn)) gpuRecPsu = 750;
    else if (/7800\s*XT/.test(gn)) gpuRecPsu = 700;
    else if (/4070|3070|7700\s*XT/.test(gn)) gpuRecPsu = 650;
  }

  // Evaluate active psu_wattage_guard rules from compat_rules table if configured
  if (gpu && Array.isArray(compatRules)) {
    const gpuNameUpper = gpu.name.toUpperCase();
    for (const r of compatRules) {
      if (r.is_active !== false && r.rule_type === 'psu_wattage_guard' && Array.isArray(r.config?.rules)) {
        for (const subRule of r.config.rules) {
          const modelKw = String(subRule.gpu_keyword || subRule.model || '').toUpperCase();
          const minW = Number(subRule.min_psu || subRule.min_wattage || 0);
          if (modelKw && minW > 0 && gpuNameUpper.includes(modelKw)) {
            gpuRecPsu = Math.max(gpuRecPsu, minW);
          }
        }
      }
    }
  }

  const recommendedPsu = Math.max(500, Math.ceil((estimatedWattage * 1.35) / 50) * 50, gpuRecPsu);
  const psuWattage = psu ? extractWattage(psu) : null;
  let psuLoadPercent: number | null = null;
  let psuHeadroomPercent: number | null = null;

  if (psu) {
    const psuSpecsObj = normalizeSpecsObj(psu.specs);
    if (!psuWattage) {
      insufficientData.push('Chưa đủ thông số công suất (W) của nguồn PSU để tính tỷ lệ tải.');
    } else {
      psuLoadPercent = Math.min(150, Math.round((estimatedWattage / psuWattage) * 100));
      psuHeadroomPercent = Math.max(0, 100 - psuLoadPercent);
      if (psuWattage < estimatedWattage + 50 || (gpuRecPsu >= 700 && psuWattage <= gpuRecPsu - 150)) {
        errors.push(
          `Nguồn PSU ${psuWattage}W không đủ tải an toàn (${psuLoadPercent}% tải, hệ thống ~${estimatedWattage}W; khuyến nghị tối thiểu ${recommendedPsu}W).`
        );
      } else if (psuWattage < recommendedPsu) {
        warnings.push(
          `Nguồn PSU ${psuWattage}W chạy tải ~${psuLoadPercent}% (ước tính ~${estimatedWattage}W; khuyến nghị ${recommendedPsu}W để dư tải nâng cấp).`
        );
      } else {
        passed.push(
          `Nguồn ${psuWattage}W vận hành ở mức tải ~${psuLoadPercent}% (dư tải ${psuHeadroomPercent}% cho hệ thống ~${estimatedWattage}W).`
        );
      }
    }

    // Rule 3A: 12VHPWR / 16-pin GPU connector vs PSU ATX 3.0/3.1
    if (gpu) {
      const gpuConn = String(gpuSpecsObj.power_connectors || '');
      const needs12vhpwr = /12VHPWR|12V-2X6|16-?PIN/i.test(gpuConn);
      const psuAtx = String(psuSpecsObj.atx_version || '');
      const hasNative12vhpwr = /ATX\s*3\.[01]|PCIE5|12VHPWR/i.test(`${psuAtx} ${psu.name}`);
      if (needs12vhpwr && psuAtx && !hasNative12vhpwr) {
        warnings.push(
          `VGA dùng đầu nguồn 16-pin (12VHPWR) nhưng nguồn ${psu.name} (${psuAtx}) không có cáp 12VHPWR gốc — cần dùng cáp chuyển 8-pin đi kèm VGA hoặc chọn nguồn chuẩn ATX 3.0/3.1.`
        );
      }
    }

    // Rule 3B: Low PSU efficiency warning (below 80 Plus Bronze)
    const effRating = String(psuSpecsObj.efficiency_rating || psuSpecsObj.efficiency || '').trim();
    if (effRating && !/bronze|silver|gold|platinum|titanium/i.test(effRating)) {
      warnings.push(
        `Nguồn PSU có chuẩn hiệu suất thấp (${effRating.replace(/_/g, ' ')}); nên ưu tiên tối thiểu 80 Plus Bronze/Gold để điện áp ổn định và bền linh kiện.`
      );
    }
  }

  // 5. Case Form Factor, Cooling Socket/TDP/Radiator, GPU length/PCIe & PSU-Case modularity checks
  const caseSpecsObj = pcCase ? normalizeSpecsObj(pcCase.specs) : {};
  if (mainboard && pcCase) {
    const mbFfRaw = normalizeSpecsObj(mainboard.specs).form_factor || (/\bM-?ATX\b/i.test(mainboard.name) ? 'Micro-ATX' : /\bITX\b/i.test(mainboard.name) ? 'Mini-ITX' : /\bATX\b/i.test(mainboard.name) ? 'ATX' : '');
    const mbFf = String(mbFfRaw).toUpperCase().replace(/[\s-]+/g, '');
    const supportedBoards = caseSpecsObj.supported_mainboards;
    if (mbFf && Array.isArray(supportedBoards) && supportedBoards.length > 0) {
      const normalized = supportedBoards.map((b: any) => String(b).toUpperCase().replace(/[\s-]+/g, ''));
      const fits = normalized.some(
        (b: string) =>
          b === mbFf ||
          ((mbFf === 'MATX' || mbFf === 'MICROATX') && (b === 'MICROATX' || b === 'MATX' || b === 'ATX' || b === 'EATX')) ||
          (mbFf === 'MINIITX' && (b === 'MINIITX' || b === 'ITX' || b === 'MICROATX' || b === 'ATX'))
      );
      if (!fits) {
        errors.push(`Vỏ Case chỉ hỗ trợ Mainboard ${supportedBoards.join('/')}, không lắp vừa chuẩn ${mbFfRaw}.`);
      } else {
        passed.push(`Khoang Vỏ Case hỗ trợ chuẩn kích thước Mainboard (${mbFfRaw}).`);
      }
    } else if (mbFf) {
      passed.push(`Chuẩn kích thước Mainboard (${mbFfRaw}) tương thích vỏ Case Mid-Tower tiêu chuẩn.`);
    }
  }

  // Rule 8 & Rule 9: PSU Non-Modular in compact Case & Case airflow (0 included fans on high-TDP build)
  if (pcCase) {
    const supportedBoards: string[] = Array.isArray(caseSpecsObj.supported_mainboards) ? caseSpecsObj.supported_mainboards : [];
    const isCompactCase =
      supportedBoards.length > 0 &&
      !supportedBoards.some((b) => /^(ATX|E-?ATX)$/i.test(String(b).trim()));

    if (psu) {
      const modularity = String(normalizeSpecsObj(psu.specs).modularity || '');
      if (/non-?modular/i.test(modularity) && isCompactCase) {
        warnings.push(
          `Nguồn dây liền (Non-Modular) lắp trong vỏ Case cỡ nhỏ (${supportedBoards.join('/')}) sẽ hơi khó đi dây gọn — cân nhắc nguồn Semi/Full-Modular nếu muốn gọn thoáng hơn.`
        );
      }
    }

    if (caseSpecsObj.included_fans !== undefined && Number(caseSpecsObj.included_fans) === 0 && estimatedWattage >= 300) {
      warnings.push(
        `Vỏ Case chưa đi kèm sẵn quạt (0 quạt) trong khi hệ thống ước tính ~${estimatedWattage}W — nên lắp thêm 2–3 quạt Case để tối ưu luồng gió.`
      );
    }
  }

  if (cpu && cooling) {
    const coolerSpecsObj = normalizeSpecsObj(cooling.specs);
    const coolerSockets = coolerSpecsObj.supported_sockets;
    if (cpuSocket && Array.isArray(coolerSockets) && coolerSockets.length > 0) {
      const normalizedSockets = coolerSockets.map((s: any) => String(s).toUpperCase().replace(/\s+/g, ''));
      if (!normalizedSockets.includes(cpuSocket)) {
        errors.push(`Tản nhiệt (${cooling.name}) chỉ hỗ trợ socket ${coolerSockets.join('/')}, không gắn được CPU ${cpuSocket}.`);
      } else {
        passed.push(`Bộ ngàm Tản nhiệt hỗ trợ chuẩn socket ${cpuSocket}.`);
      }
    } else if (cpuSocket) {
      passed.push(`Tản nhiệt tương thích ngàm đa nền tảng (${cpuSocket}).`);
    }

    // Rule 5: Cooling TDP capacity vs CPU TDP
    const coolerTdpCap = Number(coolerSpecsObj.tdp_capacity_watt || 0);
    const cpuBaseTdp = extractTdp(cpu, 'cpu');
    if (coolerTdpCap > 0 && cpuBaseTdp > 0 && coolerTdpCap < cpuBaseTdp) {
      warnings.push(
        `Công suất giải nhiệt của tản (${coolerTdpCap}W) thấp hơn TDP của CPU ${cpu.name} (${cpuBaseTdp}W) — CPU có thể nóng và giảm xung khi chạy tải nặng kéo dài.`
      );
    }
  }

  // Rule 6: GPU <-> Mainboard PCIe x16 slot & PCIe version check
  if (gpu && mainboard) {
    const mbSp = normalizeSpecsObj(mainboard.specs);
    if (mbSp.pcie_x16_slots !== undefined && Number(mbSp.pcie_x16_slots) <= 0) {
      errors.push('Mainboard không có khe PCIe x16 phù hợp để gắn card đồ họa rời.');
    }
    const parsePcieNum = (raw: any): number => {
      const m = String(raw || '').match(/(\d+(?:\.\d+)?)/);
      return m ? parseFloat(m[1]) : 0;
    };
    const gpuPcie = parsePcieNum(gpuSpecsObj.pcie_version);
    let mbPcie = parsePcieNum(mbSp.pcie_version);
    if (!mbPcie && /\b(B450|A320|H410)\b/i.test(`${mbSp.chipset || ''} ${mainboard.name}`)) {
      mbPcie = 3.0;
    }
    if (gpuPcie > 0 && mbPcie > 0 && gpuPcie > mbPcie) {
      warnings.push(
        `VGA chuẩn PCIe ${gpuPcie.toFixed(1)} lắp trên Mainboard PCIe ${mbPcie.toFixed(1)} — vẫn tương thích ngược bình thường nhưng có thể giảm nhẹ băng thông ở một số tác vụ nặng.`
      );
    }
  }

  if (gpu && pcCase) {
    const gpuLen = Number(gpuSpecsObj.length_mm || 0);
    const maxGpuLen = Number(caseSpecsObj.max_gpu_length_mm || 0);
    if (gpuLen > 0 && maxGpuLen > 0) {
      if (gpuLen > maxGpuLen) {
        errors.push(`Chiều dài GPU (${gpuLen}mm) vượt quá giới hạn vỏ Case (${maxGpuLen}mm).`);
      } else {
        passed.push(`Kích thước GPU (${gpuLen}mm) lắp vừa khoang Case (tối đa ${maxGpuLen}mm).`);
      }
    } else if (gpuLen > 0) {
      passed.push(`Chiều dài GPU (${gpuLen}mm) nằm trong ngưỡng lắp đặt an toàn.`);
    }
  }

  // Rule 4: Cooler height & AIO Radiator exact support check vs Case
  if (cooling && pcCase) {
    const coolerSpecs = normalizeSpecsObj(cooling.specs);
    const coolerH = Number(coolerSpecs.height_mm || 0);
    const coolingTypeStr = String(coolerSpecs.cooling_type || '');
    const isLiquidAio = /liquid|aio/i.test(`${coolingTypeStr} ${cooling.name}`);
    const radFromType = coolingTypeStr.match(/(\d{3})/)?.[1];
    const radFromName = isLiquidAio ? cooling.name.match(/\b(120|140|240|280|360|420)\b/)?.[1] : undefined;
    const radSize = Number(coolerSpecs.radiator_size_mm || radFromType || radFromName || 0);
    const maxCoolerH = Number(caseSpecsObj.max_cooler_height_mm || 0);
    const caseRadRaw = caseSpecsObj.radiator_support_mm;
    const maxCaseRad = Array.isArray(caseRadRaw)
      ? Math.max(...caseRadRaw.map((x: any) => Number(x) || 0))
      : Number(caseRadRaw || 0);

    if (isLiquidAio && radSize > 0) {
      if (maxCaseRad > 0) {
        if (radSize > maxCaseRad) {
          errors.push(`Tản nhiệt nước AIO ${radSize}mm vượt quá kích thước Radiator tối đa vỏ Case hỗ trợ (${maxCaseRad}mm).`);
        } else {
          passed.push(`Tản nhiệt nước AIO ${radSize}mm lắp vừa khoang Radiator của Case (tối đa ${maxCaseRad}mm).`);
        }
      } else {
        passed.push(`Tản nhiệt nước AIO ${radSize}mm tương thích khay lắp Radiator của Case.`);
      }
    } else if (coolerH > 0 && maxCoolerH > 0) {
      if (coolerH > maxCoolerH) {
        errors.push(`Chiều cao tản nhiệt khí (${coolerH}mm) vượt quá giới hạn vỏ Case (${maxCoolerH}mm).`);
      } else {
        passed.push(`Chiều cao tản nhiệt (${coolerH}mm) vừa khoang Case (tối đa ${maxCoolerH}mm).`);
      }
    } else if (radSize > 0 && maxCaseRad > 0) {
      if (radSize > maxCaseRad) {
        errors.push(`Tản nhiệt Radiator ${radSize}mm vượt quá giới hạn hỗ trợ của vỏ Case (${maxCaseRad}mm).`);
      } else {
        passed.push(`Tản nhiệt Radiator ${radSize}mm lắp vừa khoang hỗ trợ của Case (tối đa ${maxCaseRad}mm).`);
      }
    }
  }

  // Rule 7: Storage M.2 NVMe slot availability & count check vs Mainboard
  if (storage && mainboard) {
    const mbSpecs = normalizeSpecsObj(mainboard.specs);
    const storageItems = bySlot.storage || [storage];
    const m2Count = storageItems.reduce((acc, st) => {
      const stTxt = getSpecText(st);
      const isM2Drive =
        (/NVME|M\.2/i.test(stTxt) || /M\.2/i.test(String(normalizeSpecsObj(st.specs).form_factor || ''))) &&
        !/2\.5_inch|3\.5_inch|870 EVO|3D NAND SATA/i.test(`${st.name} ${normalizeSpecsObj(st.specs).form_factor || ''}`);
      return acc + (isM2Drive ? Math.max(1, Number(st.quantity || 1)) : 0);
    }, 0);

    const storTxt = getSpecText(storage);
    const isNvme = /NVME|PCIe|M\.2/i.test(storTxt) && !/SATA|870 EVO|3D NAND SATA/i.test(storage.name || '');

    if (m2Count > 0 && mbSpecs.m2_slots !== undefined) {
      const mbM2Slots = Number(mbSpecs.m2_slots);
      if (mbM2Slots <= 0) {
        errors.push(`Mainboard không có khe cắm M.2 để lắp ổ cứng ${storage.name}.`);
      } else if (m2Count > mbM2Slots) {
        errors.push(`Số ổ M.2 (${m2Count} ổ) vượt quá số khe M.2 trên Mainboard (${mbM2Slots} khe).`);
      } else {
        passed.push(`Ổ cứng M.2 NVMe tương thích khe M.2 trên Mainboard (${m2Count}/${mbM2Slots} khe M.2).`);
      }
    } else if (mbSpecs.m2_slots && isNvme) {
      passed.push(`Ổ cứng M.2 NVMe tương thích khe M.2 trên Mainboard (${mbSpecs.m2_slots} khe M.2).`);
    } else {
      passed.push(`Chuẩn giao tiếp ổ cứng (${isNvme ? 'M.2 NVMe PCIe' : 'SATA III'}) tương thích với Mainboard.`);
    }
  }

  // 7. Required Core Slots Assertion: a full build (>=4 components) missing CPU or Mainboard or RAM cannot score 100/100%!
  if (validItems.length >= 4) {
    if (!cpu && mainboard) {
      errors.push('Cấu hình đang THIẾU CPU (vi xử lý) — không thể hoạt động hoặc đạt chuẩn tương thích.');
    }
    if (!mainboard && cpu) {
      errors.push('Cấu hình đang THIẾU Mainboard (bo mạch chủ) — không thể lắp đặt hệ thống.');
    }
    if (!ram) {
      errors.push('Cấu hình đang THIẾU RAM (bộ nhớ trong) — hệ thống không thể khởi động.');
    }
  }

  const bottleneck = assessBottleneck(cpu, gpu);
  const totalPrice = validItems.reduce((sum, it) => sum + (Number(it.price) || 0), 0);

  // Quantified 0-100 Compatibility Score calculation
  const checksPassedCount = passed.length;
  const checksTotalCount = passed.length + errors.length + warnings.length + insufficientData.length;

  let score = 100;
  score -= errors.length * 32;
  score -= warnings.length * 5;
  score -= insufficientData.length * 2;
  if (bottleneck.percent >= 20) score -= 4;
  if (errors.length === 0 && warnings.length === 0 && insufficientData.length === 0 && checksPassedCount >= 3) {
    score = Math.min(100, Math.max(96, score));
  }
  if (errors.length > 0) {
    score = Math.min(55, Math.max(15, score));
  } else {
    score = Math.min(100, Math.max(70, score));
  }

  const compatibilityLevel =
    errors.length > 0
      ? 'Không tương thích — Cần đổi linh kiện xung đột'
      : score >= 95 && warnings.length === 0
      ? 'Tương thích hoàn toàn (Đạt chuẩn kỹ thuật)'
      : score >= 85
      ? 'Tương thích tốt (Có lưu ý tối ưu nhẹ)'
      : 'Tương thích cơ bản (Cần kiểm tra thêm thông số)';

  return {
    compatibilityScore: score,
    compatibilityLevel,
    checksPassedCount,
    checksTotalCount,
    psuWattage,
    psuLoadPercent,
    psuHeadroomPercent,
    bottleneck,
    errors,
    warnings,
    insufficientData,
    passed,
    totalPrice,
    estimatedWattage,
    recommendedPsu,
    isEmpty: false,
  };
}

export function formatReport(report: CheckBuildReport): string {
  if (report.isEmpty) {
    return 'Khách hàng chưa chọn cấu hình trên Build PC (chưa có linh kiện để chấm điểm tương thích).';
  }

  const lines: string[] = [];
  lines.push(
    `- **Mức độ tương thích:** **${report.compatibilityScore}/100% — ${report.compatibilityLevel}** *(Đạt ${report.checksPassedCount}/${Math.max(1, report.checksTotalCount)} hạng mục kiểm tra)*`
  );

  if (report.psuWattage && report.psuLoadPercent !== null) {
    lines.push(
      `- **Mức tải nguồn (PSU):** Tiêu thụ ước tính **~${report.estimatedWattage}W** / Nguồn **${report.psuWattage}W** (**Tải ~${report.psuLoadPercent}%**, dư tải an toàn **${report.psuHeadroomPercent}%**, khuyến nghị từ ${report.recommendedPsu}W)`
    );
  } else {
    lines.push(
      `- **Công suất tiêu thụ ước tính:** **~${report.estimatedWattage}W** *(Khuyến nghị nguồn PSU từ **${report.recommendedPsu}W**)*`
    );
  }

  lines.push(`- **Độ cân bằng CPU – VGA (Bottleneck):** **${report.bottleneck.level}** — ${report.bottleneck.detail}`);

  if (report.errors.length > 0) {
    lines.push(`- **Lỗi xung đột cần sửa (${report.errors.length}):**\n  • ${report.errors.join('\n  • ')}`);
  }
  if (report.warnings.length > 0) {
    lines.push(`- **Lưu ý tối ưu (${report.warnings.length}):**\n  • ${report.warnings.join('\n  • ')}`);
  }
  if (report.insufficientData.length > 0) {
    lines.push(`- **Thông số cần xác nhận thêm:** ${report.insufficientData.join(' ')}`);
  }
  if (report.passed.length > 0) {
    lines.push(`- **Chi tiết hạng mục đạt chuẩn:**\n  • ${report.passed.join('\n  • ')}`);
  }

  return lines.join('\n');
}

export function formatCurrentBuild(items: CatalogProduct[]): string {
  if (!items || items.length === 0) {
    return 'Trống (khách hàng chưa chọn linh kiện nào trên trang Build PC).';
  }
  return items
    .map((p) => {
      const slot = detectSlot(p).toUpperCase();
      const priceStr = Number(p.price) ? `${Number(p.price).toLocaleString('vi-VN')}₫` : 'Liên hệ';
      return `- [Slot: ${slot}] id=${p.id} | ${p.name} | Hãng: ${p.brand_name || 'Chính hãng'} | Giá bán: ${priceStr}`;
    })
    .join('\n');
}

export function filterCatalogForCurrentBuild(
  allProducts: CatalogProduct[],
  currentBuild: CatalogProduct[]
): CatalogProduct[] {
  if (!currentBuild || currentBuild.length === 0) return allProducts;

  const cpu = currentBuild.find((p) => detectSlot(p) === 'cpu');
  const mainboard = currentBuild.find((p) => detectSlot(p) === 'mainboard');
  const ram = currentBuild.find((p) => detectSlot(p) === 'ram');

  const activeSocket = (cpu && extractSocket(cpu)) || (mainboard && extractSocket(mainboard)) || null;
  const activeDdr = (mainboard && extractDdrType(mainboard)) || (ram && extractDdrType(ram)) || null;

  return allProducts.filter((p) => {
    const slot = detectSlot(p);
    if (activeSocket && (slot === 'cpu' || slot === 'mainboard')) {
      const sock = extractSocket(p);
      if (sock && sock !== activeSocket) return false;
    }
    if (activeDdr && (slot === 'mainboard' || slot === 'ram')) {
      const ddr = extractDdrType(p);
      if (ddr && ddr !== activeDdr) return false;
    }
    return true;
  });
}

export function formatVnd(amount: number): string {
  return `${Math.round(Number(amount) || 0).toLocaleString('vi-VN')} ₫`;
}

export interface UserStateSummary {
  text: string;
  budget?: number;
  previousBudget?: number;
  workload?: string;
  softwareOrGames: string[];
  monitor?: string;
  reusableParts: string[];
  preferredCpuBrand?: 'intel' | 'amd';
  preferredBrands: string[];
  avoidedBrands: string[];
  lastBuildIds: string[];
}

export function parsePchubActionIds(text: string): string[] {
  if (!text) return [];
  const matches = [...text.matchAll(/```pchub-action\s*([\s\S]*?)```/gi)];
  for (let i = matches.length - 1; i >= 0; i--) {
    try {
      const parsed = JSON.parse(matches[i][1].trim());
      if (parsed && parsed.type === 'add_to_build' && Array.isArray(parsed.ids)) {
        return parsed.ids.map((x: any) => String(x)).filter(Boolean);
      }
    } catch {
      // ignore invalid JSON block
    }
  }
  return [];
}

function isStandalonePartOrComparisonTurn(low: string): boolean {
  const isCompare = /\b(so sánh|vs|versus|khác gì|hay là|hơn không|đối đầu)\b/i.test(low);
  const mentionsPart =
    /\b(chip|cpu|vga|gpu|card màn|ram|ssd|hdd|ổ cứng|main|mainboard|bo mạch|nguồn|psu|tản|case|vỏ|màn hình|chuột|bàn phím|tai nghe)\b/i.test(
      low
    );
  const mentionsFullBuild = /\b(build|cấu hình|dàn pc|dàn máy|bộ pc|bộ máy|lắp máy|lắp pc|ngân sách máy)\b/i.test(low);
  if (isCompare && !mentionsFullBuild) return true;
  if (mentionsPart && !mentionsFullBuild && !/\b(đổi|thay|nâng ngân sách|tăng ngân sách|giảm ngân sách)\b/i.test(low)) {
    return true;
  }
  return false;
}

export function buildUserStateSummary(
  currentMessage: string,
  history: Array<{ role: string; content?: string; text?: string }> = [],
  currentBuild: CatalogProduct[] = []
): UserStateSummary {
  const userTurns = [
    ...history
      .filter((h) => h.role === 'user')
      .map((h) => String(h.content || h.text || '')),
    currentMessage,
  ].filter(Boolean);

  let budget: number | undefined;
  let previousBudget: number | undefined;
  let workload: string | undefined;
  const softwareSet = new Set<string>();
  let monitor: string | undefined;
  const reusableParts = new Set<string>();
  let preferredCpuBrand: 'intel' | 'amd' | undefined;
  const preferredBrands = new Set<string>();
  const avoidedBrands = new Set<string>();

  const extractBudgetFromText = (t: string): number | undefined => {
    const c = extractBudgetConstraints(t);
    const val = c.isStrictMaxBudget ? c.maxPrice : c.targetPrice || c.maxPrice;
    if (val && val >= 2000000 && val <= 500000000) return Math.round(val);
    return undefined;
  };

  const KNOWN_BRANDS = [
    'asus',
    'msi',
    'gigabyte',
    'asrock',
    'intel',
    'amd',
    'nvidia',
    'galax',
    'zotac',
    'corsair',
    'gskill',
    'kingston',
    'samsung',
    'wd',
    'seagate',
    'nzxt',
    'deepcool',
    'coolermaster',
    'seasonic',
    'fsp',
    'thermalright',
    'powercolor',
    'sapphire',
    'colorfull',
    'palit',
    'inno3d',
  ];

  for (const turn of userTurns) {
    const low = turn
      .toLowerCase()
      .replace(/\blam\s*viec\b/gi, 'làm việc')
      .replace(/\bcong\s*viec\b/gi, 'công việc')
      .replace(/\bchoi\s*game\b/gi, 'chơi game')
      .replace(/\bdo\s*hoa\b/gi, 'đồ họa')
      .replace(/\bvan\s*phong\b/gi, 'văn phòng')
      .replace(/\blap\s*trinh\b/gi, 'lập trình')
      .replace(/\bdung\s*phim\b/gi, 'dựng phim');
    const standalonePartTurn = isStandalonePartOrComparisonTurn(low);
    const isFreshNewBuildTurn =
      !standalonePartTurn &&
      /\b(build|lên cấu hình|tư vấn cấu hình|tư vấn pc|dàn máy|cho mình cấu hình|mình muốn build)\b/i.test(low) &&
      !/\b(cấu hình trên|bộ trên|đổi sang|thay sang|nâng cấp từ|như trên)\b/i.test(low);

    // Only treat price as a full-PC build budget when the turn is NOT a single-part / comparison price query!
    let turnFoundBudget: number | undefined = undefined;
    if (!standalonePartTurn) {
      turnFoundBudget = extractBudgetFromText(low);
      if (turnFoundBudget) {
        if (budget && budget !== turnFoundBudget) previousBudget = budget;
        budget = turnFoundBudget;
      }
    }

    // If the user starts a brand-new build with a new budget, clear stale workload & brand preferences from unrelated older turns!
    if (isFreshNewBuildTurn && turnFoundBudget) {
      workload = undefined;
      preferredCpuBrand = undefined;
      preferredBrands.clear();
      avoidedBrands.clear();
    }

    if (/blender|3ds\s*max|v-?ray|unreal|sketchup|lumion|enscape|3d|render/i.test(low)) workload = 'Đồ họa 3D / Render';
    else if (/premiere|davinci|after\s*effects|dựng\s*phim|edit\s*video|video/i.test(low)) workload = 'Dựng video / Motion Graphics';
    else if (/\bai\b|llm|stable\s*diffusion|machine learning|học máy|cuda|deep learning/i.test(low)) workload = 'AI / Machine Learning';
    else if (/photoshop|illustrator|2d|đồ họa/i.test(low)) workload = 'Đồ họa 2D';
    else if (/docker|máy ảo|android\s*studio|lập trình|cntt|\bcode\b|\bdev\b/i.test(low)) workload = 'Lập trình / Dev';
    else if (/stream|obs|vtuber/i.test(low)) workload = 'Streaming / OBS';
    else if (/python|pandas|data|dữ liệu|nas|lưu trữ|server/i.test(low)) workload = 'Dữ liệu / NAS / Máy chủ';
    else if (/văn phòng|học tập|kế toán|excel|word|nhẹ/i.test(low)) workload = 'Văn phòng / Học tập';
    else if (/làm\s*việc|workstation|công\s*việc|đa\s*nhiệm/i.test(low)) workload = 'Làm việc chuyên nghiệp / Đa nhiệm';
    else if (/valorant|cs2|lol|lmht|dota|esports|aaa|game|gaming|chơi game/i.test(low)) workload = 'Gaming';

    for (const sw of [
      'Valorant',
      'CS2',
      'LMHT',
      'Dota 2',
      'Cyberpunk',
      'Black Myth Wukong',
      'GTA V',
      'PUBG',
      'Blender',
      '3ds Max',
      'V-Ray',
      'Unreal',
      'SketchUp',
      'Premiere',
      'DaVinci Resolve',
      'After Effects',
      'Photoshop',
      'Illustrator',
      'Docker',
      'Android Studio',
      'OBS',
      'Python',
      'Excel',
      'LLM',
    ]) {
      if (low.includes(sw.toLowerCase())) softwareSet.add(sw);
    }

    const monMatch = turn.match(/(4k|1440p|2k|1080p|full\s*hd|60hz|120hz|144hz|165hz|240hz|360hz)/gi);
    if (monMatch) monitor = Array.from(new Set(monMatch.map((x) => x.toUpperCase()))).join(' ');

    if (/(?:đã có|có sẵn|tái sử dụng|dùng lại|giữ lại)[^,.\n]{0,60}/i.test(low)) {
      const m = turn.match(/(?:đã có|có sẵn|tái sử dụng|dùng lại|giữ lại)[^,.\n]{0,60}/i);
      if (m) reusableParts.add(m[0].trim());
    }

    // Do not lock preferredCpuBrand when the user is comparing BOTH Intel and AMD or asking a standalone compatibility check!
    const mentionsBothCpuBrands =
      /\b(intel|core i|core ultra)\b/i.test(low) && /\b(amd|ryzen|athlon)\b/i.test(low);
    const isCompatTurn =
      /\b(tương thích|lắp.*được không|gắn.*được không|chạy.*ổn không|chạy.*được không|có ổn không|đủ nguồn|sập nguồn)\b/i.test(
        low
      );

    if (!mentionsBothCpuBrands && !isCompatTurn) {
      if (/\b(intel|core i|core ultra)\b/i.test(low) && !/(né|tránh|không lấy|không dùng|không thích|bỏ)\s*(?:intel)/i.test(low)) {
        preferredCpuBrand = 'intel';
      }
      if (/\b(amd|ryzen|athlon)\b/i.test(low) && !/(né|tránh|không lấy|không dùng|không thích|bỏ)\s*(?:amd|ryzen)/i.test(low)) {
        preferredCpuBrand = 'amd';
      }
    }

    for (const b of KNOWN_BRANDS) {
      const avoidRe = new RegExp(`(?:né|tránh|không\\s*(?:lấy|dùng|thích|mua)|bỏ)\\s+${b}\\b`, 'i');
      if (avoidRe.test(low)) {
        avoidedBrands.add(b.toUpperCase());
        preferredBrands.delete(b.toUpperCase());
        if (b === 'amd' && preferredCpuBrand === 'amd') preferredCpuBrand = 'intel';
        if (b === 'intel' && preferredCpuBrand === 'intel') preferredCpuBrand = 'amd';
      } else if (!mentionsBothCpuBrands && new RegExp(`(?:thích|ưu tiên|chọn|lấy)\\s+${b}\\b`, 'i').test(low)) {
        preferredBrands.add(b.toUpperCase());
        avoidedBrands.delete(b.toUpperCase());
      }
    }
  }

  let lastBuildIds: string[] = [];
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role !== 'user') {
      const txt = String(history[i].content || history[i].text || '');
      const ids = parsePchubActionIds(txt);
      if (ids.length > 0) {
        lastBuildIds = ids;
        break;
      }
    }
  }

  if (currentBuild && currentBuild.length > 0) {
    for (const item of currentBuild) {
      reusableParts.add(`[Build PC đang chọn] ${item.name}`);
    }
  }

  const lines: string[] = [];
  if (budget) {
    lines.push(
      `- Ngân sách build PC hiện tại: ${formatVnd(budget)}${
        previousBudget ? ` (lượt trước khách nêu ${formatVnd(previousBudget)})` : ''
      }`
    );
  }
  if (workload) lines.push(`- Mục đích chính: ${workload}`);
  if (softwareSet.size > 0) lines.push(`- Game / Phần mềm: ${Array.from(softwareSet).join(', ')}`);
  if (monitor) lines.push(`- Màn hình: ${monitor}`);
  if (preferredCpuBrand || preferredBrands.size > 0) {
    const prefs = [preferredCpuBrand?.toUpperCase(), ...preferredBrands].filter(Boolean);
    lines.push(`- Hãng ưu tiên: ${Array.from(new Set(prefs)).join(', ')}`);
  }
  if (avoidedBrands.size > 0) lines.push(`- Hãng khách muốn né: ${Array.from(avoidedBrands).join(', ')}`);
  if (reusableParts.size > 0) lines.push(`- Linh kiện sẵn có / đang giữ: ${Array.from(reusableParts).join('; ')}`);
  if (lastBuildIds.length > 0) lines.push(`- Cấu hình gần nhất đã đề xuất (IDs): ${lastBuildIds.join(', ')}`);

  return {
    text:
      lines.length > 0
        ? lines.join('\n')
        : 'Chưa có thông tin nền; hãy trả lời đúng trọng tâm câu hỏi hiện tại của khách.',
    budget,
    previousBudget,
    workload,
    softwareOrGames: Array.from(softwareSet),
    monitor,
    reusableParts: Array.from(reusableParts),
    preferredCpuBrand,
    preferredBrands: Array.from(preferredBrands),
    avoidedBrands: Array.from(avoidedBrands),
    lastBuildIds,
  };
}

export function formatCatalogForPrompt(products: CatalogProduct[]): string {
  if (!products || products.length === 0) {
    return 'Hiện không có sản phẩm nào phù hợp trong dữ liệu.';
  }

  return products
    .map((p) => {
      const cat = p.category_name || 'Linh kiện';
      const brand = p.brand_name || 'Chính hãng';
      const salePrice = Number(p.price) || 0;
      const origPrice = Number(p.original_price || p.originalPrice || salePrice);
      const priceText = salePrice > 0 ? formatVnd(salePrice) : 'Liên hệ';
      const promoText =
        origPrice > salePrice && salePrice > 0
          ? ` | Giá gốc: ${formatVnd(origPrice)} (Giảm ${Math.round(((origPrice - salePrice) / origPrice) * 100)}%)`
          : '';
      const stockNum = p.stock !== undefined ? Number(p.stock) : 10;
      const stockText = stockNum > 0 ? `Còn hàng (${stockNum})` : 'Hết hàng (0)';
      const warrantyText = `${Number(p.warranty_months ?? 36)} tháng`;

      let specsText = 'Chưa có thông số chi tiết';
      if (p.specs && typeof p.specs === 'object') {
        const pairs = Object.entries(p.specs)
          .filter(([, v]) => v !== null && v !== undefined && v !== '')
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join('/') : v}`);
        if (pairs.length > 0) specsText = pairs.join(', ');
      } else if (typeof p.specs === 'string' && p.specs.trim()) {
        specsText = p.specs.trim();
      }

      return `- id=${p.id} | [${cat}] ${p.name} | Hãng: ${brand} | Giá bán: ${priceText}${promoText} | Tồn kho: ${stockText} | Bảo hành: ${warrantyText} | Thông số: ${specsText}`;
    })
    .join('\n');
}
