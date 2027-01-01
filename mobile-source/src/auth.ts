import { supabase } from './supabase';
import * as SecureStore from 'expo-secure-store';
import { saveSession } from './session';
export function normalizePhone(value: string) { let d = String(value || '').replace(/\D/g, ''); if (d.length === 11 && d.startsWith('80')) d = '375' + d.slice(2); else if (d.length === 10 && d.startsWith('0')) d = '375' + d.slice(1); return d; }
function legacyHash(value: string) { let h = 2166136261; for (const c of String(value)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); }
export async function signInLegacy(rawPhone: string, password: string) {
 const phone=normalizePhone(rawPhone); if(phone.length<9) throw new Error('Проверьте номер телефона'); if(!password) throw new Error('Введите пароль');
 const read=async(v:string)=>{const {data,error}=await supabase.from('yd_users').select('phone,name,pass_hash,role,extra').eq('phone',v).limit(2);if(error)throw error;if((data||[]).length>1)throw new Error('В базе найдено несколько записей с этим номером');return data?.[0]||null;};
 const row=await read(phone)||await read('+'+phone);if(!row)throw new Error('Пользователь не найден. Проверьте номер или зарегистрируйтесь.');
 if(row.extra&&row.extra.active===false)throw new Error('Учётная запись отключена. Обратитесь к администратору.');
 const hash=legacyHash(password);if(String(row.pass_hash||'')!==hash)throw new Error('Неверный пароль');
 try{await SecureStore.setItemAsync('yd_legacy_hash_'+phone,hash);}catch{/* optional compatibility cache */}
 const admins=['admin','superadmin','deputy','ops_manager','finance_manager','quality_manager'];
 const session={phone:String(row.phone||phone),name:row.name||'Клиент',role:admins.includes(String(row.role||'').toLowerCase())?'admin':(row.role||'client')};
 await saveSession(session);return session;
}
export async function registerLegacy(rawPhone:string,nameValue:string,password:string) {
 const phone=normalizePhone(rawPhone),name=String(nameValue||'').trim();
 if(phone.length<9)throw new Error('Проверьте номер телефона');if(name.length<2)throw new Error('Укажите имя (не менее 2 символов)');if(String(password||'').length<6)throw new Error('Пароль должен содержать не менее 6 символов');
 const {data:existing,error:readError}=await supabase.from('yd_users').select('phone').eq('phone',phone).limit(1);if(readError)throw readError;if(existing?.length)throw new Error('Аккаунт с таким номером уже существует. Войдите в него.');
 const {error}=await supabase.from('yd_users').insert({phone,name,pass_hash:legacyHash(password),role:'client'});
 if(error){if(/duplicate|unique/i.test(error.message||''))throw new Error('Аккаунт с таким номером уже существует. Войдите в него.');throw new Error('Не удалось создать аккаунт: '+(error.message||'ошибка базы данных'));}
 const session={phone,name,role:'client'};await saveSession(session);return session;
}
