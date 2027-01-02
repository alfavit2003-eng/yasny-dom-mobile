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
    session.role === 'admin'
      ? supabase.from('yd_ops').select('*').order('updated_at', { ascending: false }).limit(500)
      : supabase.from('yd_ops').select('*').eq('master_id', session.id).order('updated_at', { ascending: false }).limit(200),
    session.role === 'admin'
      ? supabase.from('yd_photos').select('*').order('ts', { ascending: false }).limit(300)
      : supabase.from('yd_photos').select('*').eq('master_id', session.id).order('ts', { ascending: false }).limit(100),
    supabase.from('yd_inventory_items').select('*').limit(200),
  ]);
  for (const result of [orders, shifts, ops, photos, inventory]) if (result.error) throw result.error;
  return { orders: orders.data || [], shifts: shifts.data || [], ops: ops.data || [], photos: photos.data || [], inventory: inventory.data || [] };
}
export async function startShift(session: WorkshopSession) {
  const now = new Date();
  const shift_date = now.toISOString().slice(0, 10);
  const start_time = now.toTimeString().slice(0, 8);
  const { error } = await supabase.from('yd_shifts').insert({
    master_id: session.id, master_name: session.name, shift_date, start_time, status: 'open',
  });
  if (error) throw error;
}
export async function endShift(id: string) {
  const now = new Date();
  const { error } = await supabase.from('yd_shifts').update({
    end_time: now.toTimeString().slice(0, 8), status: 'closed', updated_at: now.toISOString(),
  }).eq('id', id);
  if (error) throw error;
}
export async function updateOrderStatus(id: string, status: string) {
  const { error } = await supabase.from('yd_orders').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

export async function uploadOrderPhoto(session: WorkshopSession, order: Row, uri: string, kind = 'work') {
  const response = await fetch(uri);
  const blob = await response.blob();
  const ext = (uri.split('?')[0].split('.').pop() || 'jpg').toLowerCase();
  const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg';
  const path = `workshop/${session.id}/${String(order.id)}/${Date.now()}.${safeExt}`;
  const contentType = safeExt === 'png' ? 'image/png' : safeExt === 'webp' ? 'image/webp' : 'image/jpeg';
  const { error: uploadError } = await supabase.storage.from('Photos').upload(path, blob, { contentType, upsert: false });
  if (uploadError) throw uploadError;
  const { data: publicData } = supabase.storage.from('Photos').getPublicUrl(path);
  const { error } = await supabase.from('yd_photos').insert({
    order_id: order.id,
    client_phone: order.client_phone || null,
    master_id: session.id,
    kind,
    caption: kind === 'before' ? 'Фото до выполнения' : kind === 'after' ? 'Фото после выполнения' : 'Фотоотчёт мастера',
    author: session.name,
    url: publicData.publicUrl,
    ts: new Date().toISOString(),
  });
  if (error) throw error;
  return publicData.publicUrl;
}

export async function assignOrder(orderId: string, masterId: string | null) {
  const { error } = await supabase.from('yd_orders').update({
    worker_id: masterId,
    status: masterId ? 'Подтверждена' : 'Новая',
    updated_at: new Date().toISOString(),
  }).eq('id', String(orderId));
  if (error) throw error;
}

export async function saveWorkshopOperation(input: {
  code: string; kind: string; masterId?: string | null; date?: string | null;
  status?: string; payload?: Row;
}) {
  const payload = {
    ...(input.payload || {}),
    code: input.code,
    kind: input.kind,
    masterId: input.masterId ?? null,
    date: input.date ?? new Date().toISOString().slice(0, 10),
    status: input.status ?? 'pending',
    updatedAt: Date.now(),
    ts: Date.now(),
  };
  const { error } = await supabase.from('yd_ops').upsert({
    code: input.code,
    kind: input.kind,
    master_id: input.masterId ?? null,
    date: payload.date,
    status: payload.status,
    payload,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'code' });
  if (error) throw error;
  return payload;
}

export async function loadMasters() {
  const { data, error } = await supabase.from('yd_masters').select('*').order('name');
  if (error) throw error;
  return data || [];
}

export async function subscribeWorkshopChanges(onChange: (table: string) => void) {
  const channel = supabase.channel('yd-workshop-native-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'yd_orders' }, () => onChange('orders'))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'yd_shifts' }, () => onChange('shifts'))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'yd_ops' }, () => onChange('ops'))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'yd_photos' }, () => onChange('photos'))
    .subscribe();
  return () => { void supabase.removeChannel(channel); };
}


export const ORDER_LIFECYCLE = ['Новая', 'Подтверждена', 'В пути', 'На месте', 'В работе', 'Завершена'] as const;

export async function recordOrderEvent(session: WorkshopSession, order: Row, status: string) {
  return saveWorkshopOperation({
    code: `order-event:${order.id}:${Date.now()}`,
    kind: 'order_event',
    masterId: session.id,
    status: 'recorded',
    payload: { orderId: String(order.id), orderCode: String(order.id), status, actor: session.name, actorRole: session.role },
  });
}

export async function requestMasterPayout(session: WorkshopSession, amount: number, note = '') {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('Укажите сумму больше нуля');
  return saveWorkshopOperation({
    code: `payout-request:${session.id}:${Date.now()}`,
    kind: 'payout',
    masterId: session.id,
    status: 'pending',
    payload: { amount, currency: 'BYN', note, requestedBy: session.name, requestedAt: new Date().toISOString() },
  });
}

export async function recordInventoryMovement(session: WorkshopSession, item: Row, quantity: number, movement: 'issue' | 'consume' | 'writeoff', note = '') {
  if (!Number.isFinite(quantity) || quantity <= 0) throw new Error('Количество должно быть больше нуля');
  return saveWorkshopOperation({
    code: `stock:${movement}:${session.id}:${item.id}:${Date.now()}`,
    kind: 'inventory_movement',
    masterId: session.id,
    status: 'recorded',
    payload: {
      itemId: String(item.id), itemName: String(item.name || item.title || 'Материал'),
      quantity, movement, unit: item.unit || 'шт.', note, actor: session.name,
    },
  });
}

export async function loadWorkshopActivity(session: WorkshopSession) {
  let query = supabase.from('yd_ops').select('*')
    .in('kind', ['order_event', 'inventory_movement', 'payout'])
    .order('updated_at', { ascending: false }).limit(300);
  if (session.role !== 'admin') query = query.eq('master_id', session.id);
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}
