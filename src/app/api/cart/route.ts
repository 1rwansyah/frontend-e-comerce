import { supabase } from '../../../lib/supabase/client';
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const userId = req.headers.get('x-user-id')!;
  const { data, error } = await supabase.from('carts').select('*, products(*)').eq('user_id', userId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const body = await req.json();
  const { user_id, product_id, qty } = body;
  const { data, error } = await supabase.from('carts').upsert({ user_id, product_id, qty }).select();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
