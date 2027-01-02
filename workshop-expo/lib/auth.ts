import { supabase } from './supabase';

export type WorkshopRole = 'master' | 'admin';
export type WorkshopSession = { id: string; phone: string; name: string; role: WorkshopRole };

const ADMIN_ROLES = ['admin','superadmin','deputy','ops_manager','finance_manager','quality_manager'];
const LEGACY_ADMIN = '375259821452';
const cleanPhone = (v: string) => v.replace(/\\D/g, '');
export function legacyHash(value: string) {
  let h = 2166136261;
  for (const c of String(value)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}

/**
 * Compatibility login for the existing yd_masters / yd_users records.
 * This intentionally does not create or alter any database credentials.
 */
export async function workshopLogin(phoneInput: string, password: string, mode: WorkshopRole): Promise<WorkshopSession> {
  const phone = cleanPhone(phoneInput);
  if (phone.length < 9 || password.trim().length < (mode === 'admin' ? 4 : 8)) throw new Error('Проверьте телефон и пароль');
  if (mode === 'master') {
    const { data, error } = await supabase.from('yd_masters').select('id,phone,name,pass_hash,active,level').eq('phone', phone).maybeSingle();
    if (error) throw error;
    if (!data || data.active === false || data.pass_hash !== legacyHash(password.trim())) throw new Error('Мастер не найден, пароль неверный или доступ отключён');
    return { id: String(data.id), phone: String(data.phone), name: data.name || 'Мастер', role: 'master' };
  }
  const { data, error } = await supabase.from('yd_users').select('phone,name,pass_hash,role,extra').eq('phone', phone).maybeSingle();
  if (error) throw error;
  const role = String(data?.role || '').toLowerCase();
  const allowed = ADMIN_ROLES.includes(role) || phone === LEGACY_ADMIN;
  if (!data || !allowed || (data.extra && data.extra.active === false) || data.pass_hash !== legacyHash(password.trim())) throw new Error('Администратор не найден или пароль неверный');
  return { id: 'admin', phone: String(data.phone), name: data.name || 'Администратор', role: 'admin' };
}
