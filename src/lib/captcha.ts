import crypto from 'crypto';

const CAPTCHA_SECRET =
  process.env.CAPTCHA_SECRET ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  'pchub-security-captcha-key-2026';

export function createCaptchaChallenge() {
  const a = Math.floor(2 + Math.random() * 14);
  const b = Math.floor(1 + Math.random() * 9);
  const ops = ['+', '-'] as const;
  const op = ops[Math.floor(Math.random() * ops.length)];
  const answer = op === '+' ? a + b : a - b;
  const question = `${a} ${op} ${b} = ?`;
  const exp = Date.now() + 5 * 60 * 1000; // 5 minutes
  const nonce = crypto.randomBytes(6).toString('hex');

  const payload = `${exp}.${nonce}.${answer}`;
  const sig = crypto.createHmac('sha256', CAPTCHA_SECRET).update(payload).digest('hex');
  const token = Buffer.from(`${exp}.${nonce}.${sig}`).toString('base64url');

  return { question, token };
}

export function verifyCaptchaChallenge(token: string, userAnswer: string): boolean {
  try {
    if (!token || !userAnswer.trim()) return false;
    const decoded = Buffer.from(token, 'base64url').toString('utf8');
    const [expStr, nonce, sig] = decoded.split('.');
    if (!expStr || !nonce || !sig) return false;

    const exp = Number(expStr);
    if (!Number.isFinite(exp) || Date.now() > exp) return false;

    const cleanAns = String(Number(userAnswer.trim()));
    if (cleanAns === 'NaN') return false;

    const payload = `${expStr}.${nonce}.${cleanAns}`;
    const expectedSig = crypto.createHmac('sha256', CAPTCHA_SECRET).update(payload).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
  } catch {
    return false;
  }
}

export async function verifyGoogleRecaptcha(recaptchaToken: string): Promise<boolean> {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret || !recaptchaToken) return false;
  try {
    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: recaptchaToken }),
    });
    const data = await res.json();
    return Boolean(data?.success);
  } catch {
    return false;
  }
}
