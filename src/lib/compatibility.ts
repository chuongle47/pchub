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
}

export interface CompatRuleRow {
  id?: string;
  rule_type: string;
  source_category?: string;
  target_category?: string;
  config?: Record<string, any>;
  is_active?: boolean;
}

export interface CheckBuildReport {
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
    if (/\b(?:I[3579][- ]?(?:14|13|12)\d{3}[A-Z]*)\b/.test(txt) || (txt.includes('INTEL') && /\b(?:14\d{3}|13\d{3}|12\d{3})[A-Z]*\b/.test(txt))) return 'LGA1700';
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
  }
  return null;
}

export function extractWattage(p: CatalogProduct): number | null {
  const s = normalizeSpecsObj(p.specs);
  const w = Number(s.wattage || s.power_w || s.psu_wattage || 0);
  if (w > 0) return w;
  const match = getSpecText(p).match(/(\d{3,4})\s*W?\b/) && getSpecText(p).match(/(\d{3,4})\s*W\b/);
  if (match) return parseInt(match[1], 10);
  if (detectSlot(p) === 'psu') {
    const numMatch = (p.name || '').match(/\b(450|500|550|600|650|700|750|800|850|1000|1200|1300|1500|1600)\b/);
    if (numMatch) return parseInt(numMatch[1], 10);
  }
  return null;
}

export function extractTdp(p: CatalogProduct, slot: string): number {
  const s = normalizeSpecsObj(p.specs);
  const explicit = Number(s.tdp_watt || s.tdp || s.tdp_w || s.power_draw || 0);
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

export function formatSpecsSummary(p: CatalogProduct): string {
  if (typeof p.specs === 'string' && p.specs.trim()) return p.specs.trim();
  const s = normalizeSpecsObj(p.specs);
  const slot = detectSlot(p);
  const parts: string[] = [];
  const sock = extractSocket(p);
  const ddr = extractDdrType(p);

  if (slot === 'cpu') {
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
    if (s.kit) parts.push(String(s.kit));
    if (s.bus_speed_mhz) parts.push(`${s.bus_speed_mhz}MHz`);
  } else if (slot === 'gpu') {
    if (s.vram_gb) parts.push(`${s.vram_gb}GB VRAM`);
    const tdp = extractTdp(p, 'gpu');
    if (tdp > 0) parts.push(`${tdp}W TDP`);
    if (s.length_mm) parts.push(`${s.length_mm}mm`);
  } else if (slot === 'psu') {
    const w = extractWattage(p);
    if (w) parts.push(`${w}W`);
    if (s.efficiency_rating) parts.push(String(s.efficiency_rating).replace(/_/g, ' '));
  } else if (slot === 'storage') {
    if (s.type) parts.push(String(s.type).replace(/_/g, ' '));
    if (s.capacity_gb) parts.push(s.capacity_gb >= 1000 ? `${s.capacity_gb / 1000}TB` : `${s.capacity_gb}GB`);
  } else if (slot === 'case') {
    if (Array.isArray(s.supported_mainboards)) parts.push(s.supported_mainboards.join('/'));
    if (s.max_gpu_length_mm) parts.push(`VGA max ${s.max_gpu_length_mm}mm`);
  } else if (slot === 'cooling') {
    if (Array.isArray(s.supported_sockets)) parts.push(s.supported_sockets.join('/'));
    if (s.radiator_size_mm) parts.push(`Rad ${s.radiator_size_mm}mm`);
    else if (s.height_mm) parts.push(`Cao ${s.height_mm}mm`);
  }

  return parts.length > 0 ? parts.join(' | ') : (p.category_name || 'Chính hãng');
}

export function checkBuild(
  items: CatalogProduct[],
  _compatRules?: CompatRuleRow[]
): CheckBuildReport {
  const validItems = (items || []).filter(Boolean);
  if (validItems.length === 0) {
    return {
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

  // 1. CPU <-> Mainboard Socket check
  const cpuSocket = cpu ? extractSocket(cpu) : null;
  const mbSocket = mainboard ? extractSocket(mainboard) : null;
  if (cpu && mainboard) {
    if (!cpuSocket || !mbSocket) {
      insufficientData.push('Chưa đủ thông số Socket của CPU hoặc Mainboard để xác nhận chân cắm.');
    } else if (cpuSocket !== mbSocket) {
      errors.push(`Không tương thích Socket: CPU dùng ${cpuSocket} nhưng Mainboard dùng ${mbSocket}.`);
    } else {
      passed.push(`Socket CPU (${cpuSocket}) khớp với Mainboard (${mbSocket}).`);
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
      passed.push(`Chuẩn RAM ${ramDdr} tương thích với Mainboard.`);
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

  // 3. RAM form factor (desktop DIMM vs laptop SODIMM) & channels check
  if (ram) {
    const ramTxt = getSpecText(ram);
    if (/SO-?DIMM|LAPTOP/i.test(ramTxt)) {
      errors.push(`RAM "${ram.name}" là chuẩn Laptop SO-DIMM, không lắp vừa khe RAM Desktop trên Mainboard.`);
    }
    const isDualKit = /\b2\s*X\s*\d+|KIT\s*2|DUAL\b/.test(ramTxt) || (bySlot.ram?.length || 0) >= 2;
    if (!isDualKit && /\b(1X\d+|16GB|8GB|32GB)\b/.test(ramTxt) && !ramTxt.includes('2X')) {
      warnings.push('RAM hiện tại có thể đang là 1 thanh (Single-Channel); ưu tiên 2 thanh đồng bộ nếu cần băng thông tối đa.');
    }
  }

  // 4. Wattage & PSU check
  const estimatedWattage =
    validItems.reduce((sum, item) => sum + extractTdp(item, detectSlot(item)), 0) + 45;
  const gpuRecPsu = gpu ? Number(normalizeSpecsObj(gpu.specs).recommended_psu_watt || 0) : 0;
  const recommendedPsu = Math.max(500, Math.ceil((estimatedWattage * 1.35) / 50) * 50, gpuRecPsu);

  if (psu) {
    const psuW = extractWattage(psu);
    if (!psuW) {
      insufficientData.push('Chưa đủ thông số công suất (W) của nguồn PSU để đối chiếu mức tải.');
    } else if (psuW < estimatedWattage + 50) {
      errors.push(`Nguồn PSU ${psuW}W không đủ an toàn cho hệ thống ước tính ~${estimatedWattage}W (khuyến nghị từ ${recommendedPsu}W).`);
    } else if (psuW < recommendedPsu) {
      warnings.push(`Nguồn PSU ${psuW}W chạy sát tải (ước tính ~${estimatedWattage}W, khuyến nghị dự phòng ${recommendedPsu}W để nâng cấp sau).`);
    } else {
      passed.push(`Nguồn ${psuW}W đáp ứng dư tải cho công suất ước tính ~${estimatedWattage}W.`);
    }
  }

  // 5. Case Form Factor, Cooling Socket, GPU length & Cooler height checks
  if (mainboard && pcCase) {
    const mbFf = String(normalizeSpecsObj(mainboard.specs).form_factor || '').toUpperCase().replace(/\s+/g, '');
    const supportedBoards = normalizeSpecsObj(pcCase.specs).supported_mainboards;
    if (mbFf && Array.isArray(supportedBoards) && supportedBoards.length > 0) {
      const normalized = supportedBoards.map((b: any) => String(b).toUpperCase().replace(/\s+/g, ''));
      const fits = normalized.some(
        (b: string) =>
          b === mbFf ||
          (mbFf === 'MATX' && b === 'MICRO-ATX') ||
          (mbFf === 'MICRO-ATX' && (b === 'MICRO-ATX' || b === 'MATX'))
      );
      if (!fits) {
        errors.push(`Vỏ Case chỉ hỗ trợ Mainboard ${supportedBoards.join('/')}, không lắp vừa chuẩn ${normalizeSpecsObj(mainboard.specs).form_factor}.`);
      } else {
        passed.push(`Vỏ Case hỗ trợ chuẩn Mainboard ${normalizeSpecsObj(mainboard.specs).form_factor}.`);
      }
    }
  }

  if (cpu && cooling) {
    const coolerSockets = normalizeSpecsObj(cooling.specs).supported_sockets;
    if (cpuSocket && Array.isArray(coolerSockets) && coolerSockets.length > 0) {
      const normalizedSockets = coolerSockets.map((s: any) => String(s).toUpperCase().replace(/\s+/g, ''));
      if (!normalizedSockets.includes(cpuSocket)) {
        errors.push(`Tản nhiệt (${cooling.name}) chỉ hỗ trợ socket ${coolerSockets.join('/')}, không gắn được CPU ${cpuSocket}.`);
      } else {
        passed.push(`Tản nhiệt hỗ trợ ngàm socket ${cpuSocket}.`);
      }
    }
  }

  if (gpu && pcCase) {
    const gpuLen = Number(normalizeSpecsObj(gpu.specs).length_mm || 0);
    const maxGpuLen = Number(normalizeSpecsObj(pcCase.specs).max_gpu_length_mm || 0);
    if (gpuLen > 0 && maxGpuLen > 0) {
      if (gpuLen > maxGpuLen) {
        errors.push(`Kích thước GPU (${gpuLen}mm) vượt quá chiều dài tối đa hỗ trợ của vỏ Case (${maxGpuLen}mm).`);
      } else {
        passed.push(`Chiều dài GPU (${gpuLen}mm) lắp vừa vỏ Case (tối đa ${maxGpuLen}mm).`);
      }
    } else {
      insufficientData.push('Chưa đủ thông số chiều dài GPU / chiều dài tối đa vỏ Case hỗ trợ để xác nhận vừa khít.');
    }
  }

  if (cooling && pcCase) {
    const coolerSpecs = normalizeSpecsObj(cooling.specs);
    const coolerH = Number(coolerSpecs.height_mm || 0);
    const radSize = Number(coolerSpecs.radiator_size_mm || 0);
    const maxCoolerH = Number(normalizeSpecsObj(pcCase.specs).max_cooler_height_mm || 0);
    if (coolerH > 0 && maxCoolerH > 0) {
      if (coolerH > maxCoolerH) {
        errors.push(`Chiều cao tản nhiệt (${coolerH}mm) vượt quá giới hạn của Case (${maxCoolerH}mm).`);
      } else {
        passed.push(`Chiều cao tản nhiệt (${coolerH}mm) lắp vừa vỏ Case (tối đa ${maxCoolerH}mm).`);
      }
    } else if (radSize > 0) {
      const maxGpuLen = Number(normalizeSpecsObj(pcCase.specs).max_gpu_length_mm || 0);
      if (radSize >= 360 && maxGpuLen > 0 && maxGpuLen < 350) {
        warnings.push(`Tản nhiệt nước AIO ${radSize}mm cần Case khoang rộng (nên kiểm tra hỗ trợ radiator ${radSize}mm trên vỏ Case).`);
      } else {
        passed.push(`Tản nhiệt nước AIO ${radSize}mm phù hợp không gian lắp đặt tiêu chuẩn của Case.`);
      }
    } else {
      insufficientData.push('Chưa đủ thông số kích thước tản nhiệt / hỗ trợ radiator của vỏ Case.');
    }
  }

  // 6. Storage M.2 / SATA ports notice when specs incomplete
  if (storage && mainboard) {
    const mbSpecs = normalizeSpecsObj(mainboard.specs);
    if (!mbSpecs.m2_slots && !mbSpecs.sata_ports) {
      insufficientData.push('Chưa đủ thông số số khe M.2 / cổng SATA chi tiết của Mainboard.');
    } else {
      passed.push('Mainboard có khe lưu trữ phù hợp với ổ cứng đã chọn.');
    }
  }

  const totalPrice = validItems.reduce((sum, it) => sum + (Number(it.price) || 0), 0);

  return {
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
    return 'Khách hàng chưa chọn cấu hình trên Build PC (không có linh kiện để kiểm tra).';
  }

  const lines: string[] = [];
  lines.push(`LỖI: ${report.errors.length > 0 ? '\n  - ' + report.errors.join('\n  - ') : 'Không có'}`);
  lines.push(`CẢNH BÁO: ${report.warnings.length > 0 ? '\n  - ' + report.warnings.join('\n  - ') : 'Không có'}`);
  lines.push(
    `CHƯA ĐỦ DỮ LIỆU: ${
      report.insufficientData.length > 0 ? '\n  - ' + report.insufficientData.join('\n  - ') : 'Không có'
    }`
  );
  lines.push(`ĐÃ XÁC NHẬN ĐẠT: ${report.passed.length > 0 ? '\n  - ' + report.passed.join('\n  - ') : 'Chưa đủ cặp linh kiện để đối chiếu'}`);
  lines.push(`TỔNG TIỀN: ${report.totalPrice.toLocaleString('vi-VN')}₫ (${report.totalPrice} VND)`);
  lines.push(
    `CÔNG SUẤT ƯỚC TÍNH: ~${report.estimatedWattage}W (Khuyến nghị nguồn từ ${report.recommendedPsu}W)`
  );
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
    const mRange = t.match(/(\d+)\s*[-–đến]+\s*(\d+)\s*(tr|triệu|m|củ)/i);
    if (mRange) return Number(mRange[2]) * 1000000;
    const mSingle = t.match(/(\d+(?:[.,]\d+)?)\s*(tr|triệu|m|củ)/i);
    if (mSingle) {
      const val = Math.round(parseFloat(mSingle[1].replace(',', '.')) * 1000000);
      if (val >= 1000000) return val;
    }
    return undefined;
  };

  const KNOWN_BRANDS = ['asus', 'msi', 'gigabyte', 'asrock', 'intel', 'amd', 'nvidia', 'galax', 'zotac', 'corsair', 'gskill', 'kingston', 'samsung', 'wd', 'seagate', 'nzxt', 'deepcool', 'coolermaster', 'seasonic', 'fsp', 'thermalright', 'powercolor', 'sapphire', 'colorfull', 'palit', 'inno3d'];

  for (const turn of userTurns) {
    const low = turn.toLowerCase();

    const foundBudget = extractBudgetFromText(low);
    if (foundBudget) {
      if (budget && budget !== foundBudget) previousBudget = budget;
      budget = foundBudget;
    }

    if (/blender|3ds\s*max|v-?ray|unreal|sketchup|lumion|enscape|3d|render/i.test(low)) workload = 'Đồ họa 3D / Render';
    else if (/premiere|davinci|after\s*effects|dựng\s*phim|video/i.test(low)) workload = 'Dựng video / Motion Graphics';
    else if (/\bai\b|llm|machine learning|học máy|cuda|deep learning/i.test(low)) workload = 'AI / Machine Learning';
    else if (/photoshop|illustrator|2d|đồ họa/i.test(low)) workload = 'Đồ họa 2D';
    else if (/docker|máy ảo|android|lập trình|code|dev/i.test(low)) workload = 'Lập trình / Dev';
    else if (/python|pandas|data|dữ liệu|nas|lưu trữ|server/i.test(low)) workload = 'Dữ liệu / NAS / Máy chủ';
    else if (/văn phòng|học tập|kế toán|excel|word|nhẹ/i.test(low)) workload = 'Văn phòng / Học tập';
    else if (/valorant|cs2|lol|lmht|dota|esports|aaa|game|gaming|chơi game|stream/i.test(low)) workload = 'Gaming';

    for (const sw of ['Valorant', 'CS2', 'LMHT', 'Dota 2', 'Cyberpunk', 'Black Myth Wukong', 'GTA V', 'PUBG', 'Blender', '3ds Max', 'V-Ray', 'Unreal', 'SketchUp', 'Premiere', 'DaVinci Resolve', 'After Effects', 'Photoshop', 'Illustrator', 'Docker', 'Python', 'Excel', 'LLM']) {
      if (low.includes(sw.toLowerCase())) softwareSet.add(sw);
    }

    const monMatch = turn.match(/(4k|1440p|2k|1080p|full\s*hd|60hz|120hz|144hz|165hz|240hz|360hz)/gi);
    if (monMatch) monitor = Array.from(new Set(monMatch.map((x) => x.toUpperCase()))).join(' ');

    if (/(?:đã có|có sẵn|tái sử dụng|dùng lại|giữ lại)[^.\n]{0,60}/i.test(low)) {
      const m = turn.match(/(?:đã có|có sẵn|tái sử dụng|dùng lại|giữ lại)[^.\n]{0,60}/i);
      if (m) reusableParts.add(m[0].trim());
    }

    if (/\b(intel|core i|core ultra)\b/i.test(low) && !/(né|tránh|không lấy|không thích|bỏ)\s*(?:intel)/i.test(low)) {
      preferredCpuBrand = 'intel';
    }
    if (/\b(amd|ryzen|athlon)\b/i.test(low) && !/(né|tránh|không lấy|không thích|bỏ)\s*(?:amd|ryzen)/i.test(low)) {
      preferredCpuBrand = 'amd';
    }

    for (const b of KNOWN_BRANDS) {
      const avoidRe = new RegExp(`(?:né|tránh|không\\s*(?:lấy|dùng|thích|mua)|bỏ)\\s+${b}\\b`, 'i');
      if (avoidRe.test(low)) {
        avoidedBrands.add(b.toUpperCase());
        preferredBrands.delete(b.toUpperCase());
      } else if (new RegExp(`(?:thích|ưu tiên|chọn|lấy)\\s+${b}\\b`, 'i').test(low)) {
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
    lines.push(`- Ngân sách hiện tại: ${formatVnd(budget)}${previousBudget ? ` (lượt trước khách nêu ${formatVnd(previousBudget)})` : ''}`);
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
    text: lines.length > 0 ? lines.join('\n') : 'Chưa có thông tin nền; hãy khai thác ngắn gọn nếu thiếu dữ liệu quan trọng.',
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
