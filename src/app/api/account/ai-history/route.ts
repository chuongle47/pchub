import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const admin = createAdminClient();
    const prefix = `u_${user.id}_`;

    const { data: rows, error: dbErr } = await admin
      .from('ai_conversations')
      .select('id, session_id, messages, flagged, created_at')
      .like('session_id', `${prefix}%`)
      .order('created_at', { ascending: false })
      .limit(50);

    if (dbErr) {
      return NextResponse.json({ success: false, error: dbErr.message }, { status: 500 });
    }

    const conversations = (rows || []).map((row: any) => {
      const msgs = Array.isArray(row.messages) ? row.messages : [];
      const firstUser = msgs.find((m: any) => m.role === 'user');
      const lastAi = [...msgs].reverse().find((m: any) => m.role === 'assistant' || m.role === 'model');
      const cleanLastAi = String(lastAi?.content || '')
        .replace(/```pchub-action[\s\S]*?```/gi, '')
        .replace(/[#*|>`]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      return {
        id: row.id,
        session_id: row.session_id,
        title: String(firstUser?.content || 'Phiên tư vấn PCHub AI').slice(0, 90),
        summary: cleanLastAi.slice(0, 180) + (cleanLastAi.length > 180 ? '...' : ''),
        messageCount: msgs.length,
        messages: msgs,
        created_at: row.created_at,
      };
    });

    return NextResponse.json({ success: true, conversations });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Lỗi tải lịch sử AI' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Thiếu ID hội thoại.' }, { status: 400 });
    }

    const admin = createAdminClient();
    const prefix = `u_${user.id}_`;

    const { error: delErr } = await admin
      .from('ai_conversations')
      .delete()
      .eq('id', id)
      .like('session_id', `${prefix}%`);

    if (delErr) {
      return NextResponse.json({ success: false, error: delErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Lỗi xóa lịch sử AI' }, { status: 500 });
  }
}
