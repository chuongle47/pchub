import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function parseBudgetVnd(rawBudget: unknown): number {
  if (typeof rawBudget === 'number' && Number.isFinite(rawBudget) && rawBudget >= 0) {
    return Math.round(rawBudget);
  }
  if (typeof rawBudget !== 'string') return 0;
  const cleaned = rawBudget.trim().toLowerCase();
  if (!cleaned) return 0;

  // Match e.g. "25 - 40 triệu", "Dưới 15 triệu", "Trên 70 triệu", "20tr"
  const rangeMatch = cleaned.match(/(\d+(?:[.,]\d+)?)\s*[-–]\s*(\d+(?:[.,]\d+)?)\s*(?:triệu|tr)/i);
  if (rangeMatch) {
    const a = parseFloat(rangeMatch[1].replace(',', '.'));
    const b = parseFloat(rangeMatch[2].replace(',', '.'));
    if (Number.isFinite(a) && Number.isFinite(b)) {
      return Math.round(((a + b) / 2) * 1_000_000);
    }
  }

  const millionMatch = cleaned.match(/(\d+(?:[.,]\d+)?)\s*(?:triệu|tr)/i);
  if (millionMatch) {
    const val = parseFloat(millionMatch[1].replace(',', '.'));
    if (Number.isFinite(val)) return Math.round(val * 1_000_000);
  }

  const digits = Number(cleaned.replace(/[^\d]/g, ''));
  return Number.isFinite(digits) ? digits : 0;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, phone, email, subject, message } = body;

    if (!name || !phone || !message) {
      return NextResponse.json(
        { success: false, message: 'Vui lòng cung cấp đầy đủ họ tên, số điện thoại và nội dung tin nhắn.' },
        { status: 400 }
      );
    }

    const phoneClean = String(phone).replace(/\s+/g, '');
    if (!/^(0[3|5|7|8|9])[0-9]{8}$/.test(phoneClean)) {
      return NextResponse.json(
        { success: false, message: 'Số điện thoại không hợp lệ (cần 10 chữ số bắt đầu bằng 03, 05, 07, 08, 09).' },
        { status: 400 }
      );
    }

    const isQuote = Boolean(body.isQuote || String(subject || '').toLowerCase().includes('báo giá'));
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const ticketId = isQuote
      ? body.ticketId || `BG-${datePart}-${Math.floor(1000 + Math.random() * 9000)}`
      : `PCHUB-CONTACT-${Date.now().toString().slice(-6)}`;

    const admin = createAdminClient();

    // 1. Lưu vào bảng contacts trên Supabase (schema: id, name, phone, email, message, status)
    const fullContactMessage = subject ? `[${String(subject).trim()}]\n${String(message).trim()}` : String(message).trim();
    const { error: contactError } = await admin.from('contacts').insert({
      name: String(name).trim(),
      phone: phoneClean,
      email: email ? String(email).trim() : '',
      message: fullContactMessage,
      status: 'new',
    });

    if (contactError) {
      console.error('Lỗi lưu contact Supabase:', contactError);
    }

    // 2. Nếu là yêu cầu báo giá PC, lưu vào bảng quotes & quote_items trên Supabase
    if (isQuote) {
      const rawItems = Array.isArray(body.items) ? body.items : [];
      const setQuantity = Math.max(1, Number(body.quantity) || 1);

      // Resolve structured items to real products in DB (quote_items requires non-null product_id & category_id)
      const resolvedItems: Array<{
        product_id: string;
        category_id: string;
        quantity: number;
        unit_price: number;
      }> = [];

      for (const it of rawItems) {
        const itemQty = Math.max(1, Number(it.quantity ?? it.qty ?? 1)) * setQuantity;
        const explicitProdId = typeof it.product_id === 'string' && it.product_id.trim() ? it.product_id.trim() : null;
        const explicitCatId = typeof it.category_id === 'string' && it.category_id.trim() ? it.category_id.trim() : null;
        const itemName = String(it.name || it.productName || '').trim();

        let matchedProd: { id: string; category_id: string; price: number } | null = null;

        if (explicitProdId) {
          const { data: prodById } = await admin
            .from('products')
            .select('id, category_id, price')
            .eq('id', explicitProdId)
            .maybeSingle();
          if (prodById) matchedProd = prodById;
        }

        if (!matchedProd && itemName) {
          const { data: prodByName } = await admin
            .from('products')
            .select('id, category_id, price')
            .ilike('name', itemName)
            .limit(1)
            .maybeSingle();

          if (prodByName) {
            matchedProd = prodByName;
          } else {
            const safeToken = itemName.slice(0, 48).replace(/[%_]/g, '');
            if (safeToken.length >= 4) {
              const { data: prodFuzzy } = await admin
                .from('products')
                .select('id, category_id, price')
                .ilike('name', `%${safeToken}%`)
                .limit(1)
                .maybeSingle();
              if (prodFuzzy) matchedProd = prodFuzzy;
            }
          }
        }

        if (matchedProd) {
          const unitPrice = Number(it.price ?? it.unit_price) > 0
            ? Number(it.price ?? it.unit_price)
            : Number(matchedProd.price || 0);
          resolvedItems.push({
            product_id: matchedProd.id,
            category_id: explicitCatId || matchedProd.category_id,
            quantity: itemQty,
            unit_price: unitPrice,
          });
        }
      }

      const itemsSum = resolvedItems.reduce((sum, r) => sum + r.unit_price * r.quantity, 0);
      const rawItemsSum =
        rawItems.reduce(
          (sum: number, it: any) =>
            sum + (Number(it.price ?? it.unit_price) || 0) * Math.max(1, Number(it.quantity ?? it.qty ?? 1)),
          0
        ) * setQuantity;
      const computedTotal = itemsSum > 0 ? itemsSum : rawItemsSum > 0 ? rawItemsSum : parseBudgetVnd(body.budget) * setQuantity;

      const { data: quote, error: quoteError } = await admin
        .from('quotes')
        .insert({
          code: ticketId,
          customer_name: String(name).trim(),
          phone: phoneClean,
          email: email ? String(email).trim() : null,
          total: computedTotal,
          status: 'new',
          note: String(message).trim(),
        })
        .select('id')
        .single();

      if (quoteError) {
        console.error('Lỗi lưu quote Supabase:', quoteError);
        return NextResponse.json(
          { success: false, message: 'Không thể ghi nhận yêu cầu báo giá lúc này. Vui lòng thử lại.' },
          { status: 500 }
        );
      }

      if (quote && resolvedItems.length > 0) {
        const quoteItemsPayload = resolvedItems.map((r) => ({
          quote_id: quote.id,
          product_id: r.product_id,
          category_id: r.category_id,
          quantity: r.quantity,
          unit_price: r.unit_price,
        }));
        const { error: qiErr } = await admin.from('quote_items').insert(quoteItemsPayload);
        if (qiErr) {
          console.error('Lỗi lưu quote_items Supabase:', qiErr);
        }
      }
    }

    return NextResponse.json({
      success: true,
      ticketId,
      message: isQuote
        ? `Yêu cầu báo giá của bạn đã được tiếp nhận (Mã: ${ticketId}). Đội ngũ kỹ thuật PCHub sẽ gửi bảng báo giá chi tiết qua Zalo/Email trong vòng 15-30 phút!`
        : `Cảm ơn bạn! Yêu cầu hỗ trợ (Mã: ${ticketId}) đã được gửi thành công. Chúng tôi sẽ liên hệ lại với bạn sớm nhất.`,
    });
  } catch (error: any) {
    console.error('Error handling contact/quote:', error);
    return NextResponse.json(
      { success: false, message: 'Đã xảy ra lỗi khi gửi yêu cầu. Vui lòng thử lại sau.' },
      { status: 500 }
    );
  }
}
