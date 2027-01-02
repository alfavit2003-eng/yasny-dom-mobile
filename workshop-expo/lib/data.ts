import { supabase } from './supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { legacyHash } from './auth';
import type { WorkshopSession } from './auth';

export type Row = Record<string, any>;
export async function loadWorkshopData(session: WorkshopSession) {
  const [orders, shifts, ops, photos, inventory] = await Promise.all([
    session.role === 'admin'
      ? supabase.from('yd_orders').select('*').order('updated_at', { ascending: false }).limit(200)
      : supabase.from('yd_orders').select('*').eq('worker_id', session.id).order('date', { ascending: true }).limit(100),
    session.role === 'admin'
      ? supabase.from('yd_ops').select('*').eq('kind', 'shift').order('updated_at', { ascending: false }).limit(200)
      : supabase.from('yd_ops').select('*').eq('kind', 'shift').eq('master_id', session.id).order('updated_at', { ascending: false }).limit(100),
    session.role === 'admin'
      ? supabase.from('yd_ops').select('*').order('updated_at', { ascending: false }).limit(500)
      : supabase.from('yd_ops').select('*').eq('master_id', session.id).order('updated_at', { ascending: false }).limit(300),
    session.role === 'admin'
      ? supabase.from('yd_photos').select('*').order('ts', { ascending: false }).limit(300)
      : supabase.from('yd_photos').select('*').eq('master_id', session.id).order('ts', { ascending: false }).limit(100),
    supabase.from('yd_ops').select('*').eq('kind', 'inventory_item').order('updated_at', { ascending: false }).limit(200),
  ]);
  for (const result of [orders, shifts, ops, photos, inventory]) if (result.error) throw result.error;
  const shiftRows = (shifts.data || []).map((x: Row) => ({
    id: x.code, master_id: x.master_id, master_name: x.payload?.masterName || '',
    shift_date: x.date || x.payload?.shiftDate, start_time: x.payload?.startTime || '',
    end_time: x.payload?.endTime || '', status: x.status, comment: x.payload?.comment || '',
    updated_at: x.updated_at,
  }));
  const inventoryRows = (inventory.data || []).map((x: Row) => ({
    id: x.code, name: x.payload?.name || 'Материал', category: x.payload?.category || '',
    unit: x.payload?.unit || 'шт.', quantity: Number(x.payload?.quantity || 0),
    min_quantity: Number(x.payload?.minQuantity || 0), comment: x.payload?.comment || '',
  }));
  return { orders: orders.data || [], shifts: shiftRows, ops: ops.data || [], photos: photos.data || [], inventory: inventoryRows };
}
export async function startShift(session: WorkshopSession) {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  return saveWorkshopOperation({
    code: 'shift:' + session.id + ':' + date + ':' + Date.now(),
    kind: 'shift', masterId: session.id, date, status: 'open',
    payload: { masterName: session.name, shiftDate: date, startTime: now.toTimeString().slice(0, 8), endTime: null },
  });
}
export async function endShift(id: string) {
  const { data, error } = await supabase.from('yd_ops').select('*').eq('code', id).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Смена не найдена');
  const now = new Date();
  return saveWorkshopOperation({
    code: id, kind: 'shift', masterId: data.master_id, date: data.date, status: 'closed',
    payload: { ...(data.payload || {}), endTime: now.toTimeString().slice(0, 8), endedAt: now.toISOString() },
  });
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
    ts: Date.now(),
  });
  if (error) throw error;
  return publicData.publicUrl;
}

export async function assignOrder(orderId: string, masterId: string | null) {
  const { error } = await supabase.from('yd_orders').update({
    worker_id: masterId,
    status: masterId ? 'Подтверждена' : 'Новая',
    updated_at: Date.now(),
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
    updated_at: Date.now(),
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
    .on('postgres_changes', { event: '*', schema: 'public', table: 'yd_notifications' }, () => onChange('notifications'))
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
    .in('kind', ['order_event', 'inventory_movement', 'payout', 'order_comment', 'order_checklist', 'arrival'])
    .order('updated_at', { ascending: false }).limit(300);
  if (session.role !== 'admin') query = query.eq('master_id', session.id);
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}


/** Extended workshop features use existing project tables; no schema migration is required. */
export async function loadOrderTimeline(orderId: string) {
  const { data, error } = await supabase.from('yd_ops').select('*')
    .in('kind', ['order_event', 'order_comment', 'order_checklist', 'arrival'])
    .order('updated_at', { ascending: false }).limit(300);
  if (error) throw error;
  return (data || []).filter((x: Row) => String(x.payload?.orderId || x.payload?.order_id || '') === String(orderId));
}

export async function addOrderComment(session: WorkshopSession, order: Row, note: string) {
  const text = note.trim();
  if (!text) throw new Error('Введите комментарий');
  return saveWorkshopOperation({
    code: `order-comment:${order.id}:${Date.now()}`,
    kind: 'order_comment',
    masterId: session.id,
    status: 'recorded',
    payload: { orderId: String(order.id), note: text, actor: session.name, actorRole: session.role },
  });
}

export async function saveOrderChecklist(session: WorkshopSession, order: Row, items: string[]) {
  return saveWorkshopOperation({
    code: `order-checklist:${order.id}`,
    kind: 'order_checklist',
    masterId: session.id,
    status: 'saved',
    payload: { orderId: String(order.id), items, actor: session.name, actorRole: session.role },
  });
}

export async function createWorkshopMaster(input: { name: string; phone: string; password: string; level?: string; surcharge?: number }) {
  const name = input.name.trim();
  const phone = input.phone.replace(/\D/g, '');
  if (!name || phone.length < 9 || input.password.trim().length < 8) throw new Error('Укажите имя, телефон и пароль не короче 8 символов');
  const { error } = await supabase.from('yd_masters').insert({
    id: `master-${Date.now()}`, name, phone, pass_hash: legacyHash(input.password.trim()),
    level: input.level || 'Профессионал', surcharge: Number(input.surcharge ?? 6), active: true,
  });
  if (error) throw error;
}

export async function updateWorkshopMaster(id: string, patch: Row) {
  const update: Row = {};
  if (patch.name !== undefined) update.name = String(patch.name).trim();
  if (patch.phone !== undefined) update.phone = String(patch.phone).replace(/\D/g, '');
  if (patch.active !== undefined) update.active = Boolean(patch.active);
  if (patch.level !== undefined) update.level = String(patch.level);
  if (patch.surcharge !== undefined) update.surcharge = Number(patch.surcharge);
  if (patch.password) update.pass_hash = legacyHash(String(patch.password).trim());
  const { error } = await supabase.from('yd_masters').update(update).eq('id', id);
  if (error) throw error;
}

export async function planWorkshopShift(master: Row, date: string, startTime: string, endTime: string, comment = '') {
  if (!master?.id || !date || !startTime || !endTime) throw new Error('Заполните мастера, дату и время смены');
  return saveWorkshopOperation({
    code: 'shift-plan:' + master.id + ':' + date + ':' + startTime,
    kind: 'shift', masterId: String(master.id), date, status: 'planned',
    payload: { masterName: String(master.name || 'Мастер'), shiftDate: date, startTime, endTime, comment },
  });
}

export async function createWorkshopInventoryItem(input: { name: string; category?: string; unit?: string; quantity?: number; minQuantity?: number; comment?: string }) {
  const name = input.name.trim();
  if (!name) throw new Error('Укажите название материала');
  const code = 'inventory-item:' + Date.now();
  return saveWorkshopOperation({
    code, kind: 'inventory_item', status: 'active',
    payload: { name, category: input.category || '', unit: input.unit || 'шт.', quantity: Number(input.quantity || 0), minQuantity: Number(input.minQuantity || 0), comment: input.comment || '' },
  });
}

export async function recordInventoryMovementDetailed(session: WorkshopSession, item: Row, quantity: number, movement: 'issue' | 'consume' | 'writeoff' | 'return', orderId?: string, note = '') {
  const amount = Number(quantity);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('Количество должно быть больше нуля');
  const itemCode = String(item.id);
  const { data: latestItem, error: itemLoadError } = await supabase.from('yd_ops').select('*').eq('code', itemCode).maybeSingle();
  if (itemLoadError) throw itemLoadError;
  const itemPayload = latestItem?.payload || {};
  const current = Number(itemPayload.quantity ?? item.quantity ?? 0);
  const next = movement === 'return' ? current + amount : current - amount;
  if (next < 0) throw new Error('Недостаточно остатка на складе');
  await saveWorkshopOperation({
    code: itemCode, kind: 'inventory_item', status: 'active',
    payload: { name: itemPayload.name || item.name || 'Материал', category: itemPayload.category || item.category || '', unit: itemPayload.unit || item.unit || 'шт.', quantity: next, minQuantity: Number(itemPayload.minQuantity ?? item.min_quantity ?? 0), comment: itemPayload.comment || item.comment || '' },
  });
  return saveWorkshopOperation({
    code: 'stock-ledger:' + movement + ':' + session.id + ':' + itemCode + ':' + Date.now(),
    kind: 'inventory_movement', masterId: session.id, status: 'recorded',
    payload: { itemId: itemCode, itemName: String(item.name || 'Материал'), quantity: amount, movement, unit: item.unit || 'шт.', orderId: orderId || null, note, actor: session.name },
  });
}

export async function loadWorkshopNotifications(session: WorkshopSession) {
  const { data, error } = await supabase.from('yd_ops').select('*')
    .eq('kind', 'notification').order('updated_at', { ascending: false }).limit(200);
  if (error) throw error;
  return (data || []).filter((x: Row) => {
    const p = x.payload || {};
    const recipientType = p.recipientType || 'all';
    const recipientId = p.recipientId || null;
    return !p.isRead && (recipientType === 'all' || recipientType === session.role || (recipientType === 'master' && recipientId === session.id));
  }).map((x: Row) => ({ id: x.code, title: x.payload?.title || '', message: x.payload?.message || '', is_read: Boolean(x.payload?.isRead), created_at: x.updated_at ? new Date(Number(x.updated_at)).toISOString() : '', payload: x.payload }));
}

export async function markWorkshopNotificationRead(id: string) {
  const { data, error } = await supabase.from('yd_ops').select('*').eq('code', id).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Уведомление не найдено');
  return saveWorkshopOperation({ code: id, kind: 'notification', masterId: data.master_id, status: 'read', payload: { ...(data.payload || {}), isRead: true } });
}

export async function createWorkshopNotification(recipientType: string, recipientId: string | null, title: string, message: string, notificationType = 'info') {
  return saveWorkshopOperation({
    code: 'notification:' + Date.now() + ':' + Math.random().toString(36).slice(2),
    kind: 'notification', masterId: recipientId, status: 'unread',
    payload: { recipientType, recipientId, title, message, notificationType, isRead: false },
  });
}

export async function savePendingAction(action: Row) {
  const key = 'yd_workshop_offline_queue_v1';
  const raw = await AsyncStorage.getItem(key);
  const queue: Row[] = raw ? JSON.parse(raw) : [];
  queue.push({ ...action, queuedAt: Date.now(), id: `offline-${Date.now()}-${Math.random().toString(36).slice(2)}` });
  await AsyncStorage.setItem(key, JSON.stringify(queue));
  return queue.length;
}

export async function getPendingActions() {
  const raw = await AsyncStorage.getItem('yd_workshop_offline_queue_v1');
  return raw ? JSON.parse(raw) as Row[] : [];
}

export async function flushPendingActions() {
  const state = await NetInfo.fetch();
  if (!state.isConnected) return { synced: 0, pending: (await getPendingActions()).length };
  const key = 'yd_workshop_offline_queue_v1';
  const queue = await getPendingActions();
  const remaining: Row[] = [];
  let synced = 0;
  for (const action of queue) {
    try {
      if (action.type === 'shift_start') {
        await startShift(action.session);
      } else if (action.type === 'shift_end') {
        await endShift(String(action.shiftId));
      } else if (action.type === 'order_status') {
        await updateOrderStatus(String(action.orderId), String(action.status));
        if (action.session && action.order) await recordOrderEvent(action.session, action.order, String(action.status));
      } else if (action.type === 'order_comment') {
        await saveWorkshopOperation({ code: action.code, kind: 'order_comment', masterId: action.masterId, status: 'recorded', payload: action.payload });
      } else if (action.type === 'order_checklist') {
        await saveWorkshopOperation({ code: action.code, kind: 'order_checklist', masterId: action.masterId, status: 'saved', payload: action.payload });
      } else if (action.type === 'inventory_movement') {
        await recordInventoryMovementDetailed(action.session, action.item, Number(action.quantity), action.movement, action.orderId, action.note);
      } else if (action.type === 'photo') {
        await uploadOrderPhoto(action.session, action.order, action.uri, action.kind);
      } else if (action.type === 'arrival') {
        await saveWorkshopOperation({ code: action.code, kind: 'arrival', masterId: action.masterId, status: 'recorded', payload: action.payload });
      }
      synced += 1;
    } catch {
      remaining.push(action);
    }
  }
  await AsyncStorage.setItem(key, JSON.stringify(remaining));
  return { synced, pending: remaining.length };
}

export async function loadWorkshopMaster(id: string) {
  const { data, error } = await supabase.from('yd_masters').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data || null;
}

export async function cacheWorkshopSnapshot(session: WorkshopSession, data: Row) {
  await AsyncStorage.setItem('yd_workshop_cache_' + session.id, JSON.stringify(data));
}
export async function loadCachedWorkshopSnapshot(session: WorkshopSession) {
  const raw = await AsyncStorage.getItem('yd_workshop_cache_' + session.id);
  return raw ? JSON.parse(raw) as Row : null;
}
