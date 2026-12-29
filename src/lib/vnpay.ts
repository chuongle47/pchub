import crypto from 'crypto';

export interface VnpayConfig {
  tmnCode?: string;
  hashSecret?: string;
  vnpUrl?: string;
}

export function isVnpayConfigured(config?: VnpayConfig): boolean {
  const tmn = (config?.tmnCode ?? process.env.VNP_TMN_CODE ?? '').trim();
  const secret = (config?.hashSecret ?? process.env.VNP_HASH_SECRET ?? '').trim();
  return Boolean(tmn && secret);
}

function formatVnpayDate(date: Date): string {
  // VNPAY strictly requires YYYYMMDDHHmmss in Vietnam time (UTC+7)
  const vnTime = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    vnTime.getUTCFullYear().toString() +
    pad(vnTime.getUTCMonth() + 1) +
    pad(vnTime.getUTCDate()) +
    pad(vnTime.getUTCHours()) +
    pad(vnTime.getUTCMinutes()) +
    pad(vnTime.getUTCSeconds())
  );
}

function sortAndEncodeParams(obj: Record<string, string | number>): string {
  return Object.keys(obj)
    .sort()
    .map((k) => {
      const encodedKey = encodeURIComponent(k);
      const encodedVal = encodeURIComponent(String(obj[k])).replace(/%20/g, '+');
      return `${encodedKey}=${encodedVal}`;
    })
    .join('&');
}

export function createVnpayPaymentUrl(opts: {
  orderRef: string;
  amount: number;
  orderInfo: string;
  ipAddr: string;
  returnUrl: string;
  bankCode?: string;
  config?: VnpayConfig;
}): string {
  const tmnCode = (opts.config?.tmnCode ?? process.env.VNP_TMN_CODE ?? '').trim();
  const secretKey = (opts.config?.hashSecret ?? process.env.VNP_HASH_SECRET ?? '').trim();
  const vnpUrl = (opts.config?.vnpUrl ?? process.env.VNP_URL ?? 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html').trim();

  const now = new Date();
  const expire = new Date(now.getTime() + 15 * 60 * 1000);

  const params: Record<string, string | number> = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: tmnCode,
    vnp_Locale: 'vn',
    vnp_CurrCode: 'VND',
    vnp_TxnRef: opts.orderRef,
    vnp_OrderInfo: opts.orderInfo.replace(/[^a-zA-Z0-9\s\-_]/g, ' ').trim() || `Thanh toan ${opts.orderRef}`,
    vnp_OrderType: 'other',
    vnp_Amount: Math.round(Number(opts.amount || 0) * 100),
    vnp_ReturnUrl: opts.returnUrl,
    vnp_IpAddr: opts.ipAddr || '127.0.0.1',
    vnp_CreateDate: formatVnpayDate(now),
    vnp_ExpireDate: formatVnpayDate(expire),
  };

  if (opts.bankCode) {
    params.vnp_BankCode = opts.bankCode;
  }

  const signData = sortAndEncodeParams(params);
  const hmac = crypto.createHmac('sha512', secretKey);
  const secureHash = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

  return `${vnpUrl}?${signData}&vnp_SecureHash=${secureHash}`;
}

export function verifyVnpayParams(query: URLSearchParams, config?: VnpayConfig): {
  isValid: boolean;
  params: Record<string, string>;
} {
  const secretKey = (config?.hashSecret ?? process.env.VNP_HASH_SECRET ?? '').trim();
  const rawParams: Record<string, string> = {};
  query.forEach((value, key) => {
    rawParams[key] = value;
  });

  const secureHash = rawParams.vnp_SecureHash || '';
  if (!secretKey || !secureHash) {
    return { isValid: false, params: rawParams };
  }

  const signParams: Record<string, string> = { ...rawParams };
  delete signParams.vnp_SecureHash;
  delete signParams.vnp_SecureHashType;

  const signData = sortAndEncodeParams(signParams);
  const expectedHash = crypto
    .createHmac('sha512', secretKey)
    .update(Buffer.from(signData, 'utf-8'))
    .digest('hex');

  try {
    const a = Buffer.from(secureHash.toLowerCase(), 'utf8');
    const b = Buffer.from(expectedHash.toLowerCase(), 'utf8');
    const isValid = a.length === b.length && crypto.timingSafeEqual(a, b);
    return { isValid, params: rawParams };
  } catch {
    return { isValid: false, params: rawParams };
  }
}

export function getVnpayResponseMessage(code: string): string {
  const map: Record<string, string> = {
    '00': 'Giao dịch thanh toán thành công',
    '07': 'Trừ tiền thành công. Giao dịch bị nghi ngờ (liên quan tới lừa đảo/giao dịch bất thường).',
    '09': 'Thẻ/Tài khoản chưa đăng ký dịch vụ InternetBanking tại ngân hàng.',
    '10': 'Xác thực thông tin thẻ/tài khoản không đúng quá 3 lần.',
    '11': 'Đã hết hạn chờ thanh toán. Xin vui lòng thực hiện lại giao dịch.',
    '12': 'Thẻ/Tài khoản của khách hàng bị khóa.',
    '13': 'Nhập sai mật khẩu xác thực giao dịch (OTP).',
    '24': 'Khách hàng đã hủy giao dịch thanh toán.',
    '51': 'Tài khoản không đủ số dư để thực hiện giao dịch.',
    '65': 'Tài khoản đã vượt quá hạn mức giao dịch trong ngày.',
    '75': 'Ngân hàng thanh toán đang bảo trì.',
    '79': 'Nhập sai mật khẩu thanh toán quá số lần quy định.',
    '99': 'Giao dịch không thành công.',
  };
  return map[code] || `Thanh toán chưa hoàn tất (mã ${code || '99'}).`;
}
