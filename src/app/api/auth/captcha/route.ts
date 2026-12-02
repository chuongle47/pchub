import { NextResponse } from 'next/server';
import { createCaptchaChallenge } from '@/lib/captcha';

export const dynamic = 'force-dynamic';

export async function GET() {
  const challenge = createCaptchaChallenge();
  const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || null;
  const secretKey = process.env.RECAPTCHA_SECRET_KEY || null;
  const recaptchaEnabled = Boolean(siteKey && secretKey);

  return NextResponse.json({
    success: true,
    question: challenge.question,
    token: challenge.token,
    recaptchaEnabled,
    siteKey: recaptchaEnabled ? siteKey : null,
  });
}
