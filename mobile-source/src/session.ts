import * as SecureStore from 'expo-secure-store';
export type YDSession = { phone: string; name: string; role: string };
const KEY = 'yd_mobile_session_v1';
export async function saveSession(session: YDSession) { await SecureStore.setItemAsync(KEY, JSON.stringify(session)); }
export async function readSession(): Promise<YDSession | null> {
  try { const raw = await SecureStore.getItemAsync(KEY); if (!raw) return null; const v = JSON.parse(raw); if (!v || typeof v.phone !== 'string' || !v.phone) return null; return { phone: v.phone, name: String(v.name || 'Пользователь'), role: String(v.role || 'client') }; } catch { return null; }
}
export async function clearSession() { try { await SecureStore.deleteItemAsync(KEY); } catch { /* secure storage may be unavailable on web */ } }
