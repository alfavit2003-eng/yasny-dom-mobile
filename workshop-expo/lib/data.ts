import { supabase } from './supabase';
import type { WorkshopSession } from './auth';

export type Row = Record<string, any>;
export async function loadWorkshopData(session: WorkshopSession) {
  const [orders, shifts, ops, photos, inventory] = await Promise.all([
    session.role === 'admin'
      ? supabase.from('yd_orders').select('*').order('updated_at', { ascending: false }).limit(200)
      : supabase.from('yd_orders').select('*').eq('worker_id', session.id).order('date', { ascending: true }).limit(100),
    session.role === 'admin'
      ? supabase.from('yd_shifts').select('*').order('shift_date', { ascending: false }).limit(100)
      : supabase.from('yd_shifts').select('*').eq('master_id', session.id).order('shift_date', { ascending: false }).limit(60),
    supabase.from('yd_ops').select('*').order('updated_at', { ascending: false }).limit(500),
    supabase.from('yd_photos').select('*').eq('master_id', session.id).order('ts', { ascending: false }).limit(100),
    supabase.from('yd_inventory_items').select('*').limit(200),
  ]);
  for (const result of [orders, shifts, ops, photos, inventory]) if (result.error) throw result.error;
  return { orders: orders.data || [], shifts: shifts.data || [], ops: ops.data || [], photos: photos.data || [], inventory: inventory.data || [] };
}
export async function updateOrderStatus(id: string, status: string) {
  const { error } = await supabase.from('yd_orders').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}
