import { supabase } from './supabase';

export type WorkshopRole = 'master' | 'admin';
export type WorkshopSession = { id: string; phone: string; name: string; role: WorkshopRole };

const ADMIN_ROLES = ['admin','superadmin','deputy','ops_manager','finance_manager','quality_manager'];
const LEGACY_ADMIN = '375259821452';
const cleanPhone = (v: string) => { let d = String(v || '').replace(/\\D/g, ''); if (d.length === 11 && d.startsWith('80')) d = '375' + d.slice(2); else if (d.length === 10 && d.startsWith('0')) d = '375' + d.slice(1); return d; };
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
  const pass = password.trim();
  if (phone.length < 9 || pass.length < (mode === 'admin' ? 4 : 8)) throw new Error('Проверьте телефон и пароль');

  // Legacy website normalizes Belarusian phone numbers before comparing them.
  // Stored records may contain +375, spaces, or punctuation, so compare normalized values.
  if (mode === 'master') {
    const { data, error } = await supabase.from('yd_masters')
      .select('id,phone,name,pass_hash,active');
    if (error) throw error;
    const matches = (data || []).filter((row: any) => cleanPhone(String(row.phone || '')) === phone);
    if (matches.length > 1) throw new Error('В базе несколько записей мастера с этим номером. Обратитесь к администратору.');
    const row: any = matches[0];
    if (!row || row.active === false || row.pass_hash !== legacyHash(pass)) {
      throw new Error('Мастер не найден, пароль неверный или доступ отключён');
    }
    return { id: String(row.id), phone: String(row.phone), name: row.name || 'Мастер', role: 'master' };
  }

  const { data, error } = await supabase.from('yd_users')
    .select('phone,name,pass_hash,role,extra');
  if (error) throw error;
  const matches = (data || []).filter((row: any) => cleanPhone(String(row.phone || '')) === phone);
  if (matches.length > 1) throw new Error('В базе несколько учётных записей с этим номером. Обратитесь к администратору.');
  const row: any = matches[0];
  const role = String(row?.role || '').trim().toLowerCase();
  const isSuperAdmin = phone === '375257873234' && role === 'superadmin';
  const allowed = ADMIN_ROLES.includes(role) || (phone === LEGACY_ADMIN && !!row);
  if (!row || (!allowed && !isSuperAdmin) || (row.extra && row.extra.active === false) || row.pass_hash !== legacyHash(pass)) {
    throw new Error('Администратор не найден или пароль неверный');
  }
  return { id: 'admin', phone: String(row.phone), name: row.name || 'Администратор', role: 'admin' };
}
