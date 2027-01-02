import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as SecureStore from 'expo-secure-store';
import { workshopLogin, type WorkshopRole, type WorkshopSession } from '../lib/auth';
import { loadWorkshopData, updateOrderStatus, startShift, endShift, uploadOrderPhoto, loadMasters, assignOrder, saveWorkshopOperation, type Row } from '../lib/data';

const C = { bg:'#0B1530', panel:'#142440', panel2:'#192D4E', line:'#2A4268', text:'#F5F7FF', muted:'#AEBBD4', red:'#E83F54', blue:'#2F80ED', green:'#43C59E' };
const tabs = [{id:'shift',label:'Смена',icon:'◷'},{id:'orders',label:'Заказы',icon:'▤'},{id:'route',label:'Маршрут',icon:'⌖'},{id:'kit',label:'Кейс',icon:'▣'},{id:'money',label:'Деньги',icon:'₽'},{id:'profile',label:'Профиль',icon:'●'}];
const adminTabs = [{id:'shift',label:'Смены',icon:'◷'},{id:'orders',label:'Все заказы',icon:'▤'},{id:'masters',label:'Мастера',icon:'♙'},{id:'money',label:'Выплаты',icon:'₽'},{id:'profile',label:'Профиль',icon:'●'}];
const money = (v:any) => new Intl.NumberFormat('ru-RU',{style:'currency',currency:'BYN',maximumFractionDigits:0}).format(Number(v)||0);

export default function WorkshopHome() {
 const [session,setSession]=useState<WorkshopSession|null>(null);
 const [mode,setMode]=useState<WorkshopRole>('master');
 const [phone,setPhone]=useState('');
 const [password,setPassword]=useState('');
 const [busy,setBusy]=useState(false);
 const [tab,setTab]=useState('shift');
 const [data,setData]=useState<{orders:Row[];shifts:Row[];ops:Row[];photos:Row[];inventory:Row[]}|null>(null);
 const [error,setError]=useState('');
 const [refreshing,setRefreshing]=useState(false);\n const [masters,setMasters]=useState<Row[]>([]);
 const nav=session?.role==='admin'?adminTabs:tabs;
 async function refresh(s=session) { if(!s)return; setRefreshing(true); try { setData(await loadWorkshopData(s));if(s.role==='admin')setMasters(await loadMasters());setError(''); } catch(e:any) { setError(e.message||'Не удалось загрузить данные'); } finally {setRefreshing(false);} }
 useEffect(()=>{(async()=>{try{const raw=await SecureStore.getItemAsync('yd_workshop_session');if(raw){const s=JSON.parse(raw) as WorkshopSession;setSession(s);await refresh(s)}}catch{}})()},[]);
 async function login(){setBusy(true);setError('');try{const s=await workshopLogin(phone,password,mode);await SecureStore.setItemAsync('yd_workshop_session',JSON.stringify(s));setSession(s);setPassword('');setTab('shift');await refresh(s)}catch(e:any){setError(e.message||'Ошибка входа')}finally{setBusy(false)}}
 async function logout(){await SecureStore.deleteItemAsync('yd_workshop_session');setSession(null);setData(null);setTab('shift')}
 const orders=data?.orders||[];
 const active=orders.filter(o=>!['Завершена','Отменена'].includes(String(o.status))).length;
 const todayOrders=orders.filter(o=>String(o.date||'')===new Date().toISOString().slice(0,10));
 const activeShift=(data?.shifts||[]).find(x=>x.status!=='closed');
 async function toggleShift(){if(!session)return;try{if(activeShift)await endShift(String(activeShift.id));else await startShift(session);await refresh()}catch(e:any){setError(e.message||'Не удалось обновить смену')}}
 async function openRoute(o:Row) {
   const address=String(o.address||'').trim();
   if(!address){Alert.alert('Нет адреса','В заказе не указан адрес.');return;}
   const url='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(address);
   try{await Linking.openURL(url)}catch{Alert.alert('Навигация недоступна','Не удалось открыть приложение карт.')}
 }
 async function addPhoto(o:Row) {
   if(!session)return;
   const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();
   if(!permission.granted){Alert.alert('Нужен доступ к фото','Разрешите доступ к галерее, чтобы прикрепить фотоотчёт.');return;}
   const picked=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:0.75});
   if(picked.canceled||!picked.assets[0])return;
   setBusy(true);
   try{await uploadOrderPhoto(session,o,picked.assets[0].uri);await refresh();Alert.alert('Готово','Фото добавлено в отчёт по заказу.')}
   catch(e:any){setError(e.message||'Не удалось загрузить фото')}
   finally{setBusy(false)}
 }
 const completed=orders.filter(o=>o.status==='Завершена');
 const earned=completed.reduce((a,o)=>a+Number(o.price||0),0);
 const title=nav.find(x=>x.id===tab)?.label||'Мастерская';
 const Card=({children,style}:any)=><View style={[styles.card,style]}>{children}</View>;
 const Metric=({label,value}:any)=><View style={styles.metric}><Text style={styles.metricLabel}>{label}</Text><Text style={styles.metricValue}>{value}</Text></View>;
 function OrderCard({o}:{o:Row}) { return <Card><View style={styles.row}><View style={{flex:1}}><Text style={styles.orderTitle}>Заказ {String(o.id).slice(-7)}</Text><Text style={styles.muted}>{o.date||'Дата не указана'} · {o.time||'время не указано'}</Text></View><Text style={styles.price}>{money(o.price)}</Text></View><Text style={styles.body}>{o.service||'Уборка'} · {o.address||'Адрес уточняется'}</Text><Text style={styles.muted}>{o.client_name||''} · {o.status||'Новый'}</Text><View style={styles.row}><Pressable style={[styles.action,{flex:1}]} onPress={()=>openRoute(o)}><Text style={styles.actionText}>Открыть маршрут</Text></Pressable>{session?.role==='master'?<Pressable style={[styles.action,{flex:1}]} onPress={()=>addPhoto(o)}><Text style={styles.actionText}>＋ Фотоотчёт</Text></Pressable>:null}</View>{session?.role==='master'&&o.status!=='Завершена'?<Pressable style={styles.action} onPress={()=>Alert.alert('Изменить статус','Отметить заказ выполненным?', [{text:'Отмена',style:'cancel'},{text:'Завершён',onPress:async()=>{try{await updateOrderStatus(String(o.id),'Завершена');await refresh() }catch(e:any){setError(e.message)}}}])}><Text style={styles.actionText}>Завершить заказ</Text></Pressable>:null}</Card> }
 if(!session) return <View style={styles.loginRoot}><View style={styles.brand}><Text style={styles.brandMark}>ЯД</Text><Text style={styles.brandName}>ЯСНЫЙ ДОМ</Text><Text style={styles.brandSub}>РАБОЧЕЕ ПРОСТРАНСТВО</Text></View><View style={styles.loginCard}><Text style={styles.heading}>Вход в мастерскую</Text><View style={styles.switch}>{(['master','admin'] as WorkshopRole[]).map(x=><Pressable key={x} onPress={()=>setMode(x)} style={[styles.switchBtn,mode===x&&styles.switchOn]}><Text style={[styles.switchText,mode===x&&{color:'#fff'}]}>{x==='master'?'Мастер':'Администратор'}</Text></Pressable>)}</View><TextInput value={phone} onChangeText={setPhone} placeholder="Номер телефона" placeholderTextColor={C.muted} keyboardType="phone-pad" style={styles.input}/><TextInput value={password} onChangeText={setPassword} placeholder="Пароль" placeholderTextColor={C.muted} secureTextEntry style={styles.input}/>{error?<Text style={styles.error}>{error}</Text>:null}<Pressable disabled={busy} onPress={login} style={styles.primary}>{busy?<ActivityIndicator color="#fff"/>:<Text style={styles.primaryText}>Войти в мастерскую</Text>}</Pressable><Text style={styles.hint}>Доступ проверяется по существующей учётной записи мастерской.</Text></View></View>;
 return <View style={styles.root}><View style={styles.header}><View><Text style={styles.headerKicker}>ЯСНЫЙ ДОМ · WORKSPACE</Text><Text style={styles.headerTitle}>{title}</Text><Text style={styles.muted}>{session.name} · {session.role==='admin'?'Администратор':'Мастер'}</Text></View><Pressable onPress={()=>refresh()} style={styles.sync}><Text style={styles.syncText}>↻</Text></Pressable></View>
 <ScrollView style={{flex:1}} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>refresh()} tintColor={C.blue}/>}>
 {error?<Text style={styles.error}>{error}</Text>:null}
 {tab==='shift'?<><View style={styles.metrics}><Metric label="Заказов в работе" value={active}/><Metric label="На сегодня" value={todayOrders.length}/><Metric label="Выполнено" value={completed.length}/></View><Card><Text style={styles.cardTitle}>Рабочая смена</Text><Text style={styles.body}>{data?.shifts?.find(x=>x.status!=='closed')?.status==='open'?'Смена открыта':'Смена не активна'}</Text><Text style={styles.muted}>История смен и отметки доступны ниже.</Text><Pressable style={styles.action} onPress={toggleShift}><Text style={styles.actionText}>{activeShift?'Завершить смену':'Начать смену'}</Text></Pressable></Card><Text style={styles.section}>Ближайшие заказы</Text>{orders.slice(0,4).map(o=><OrderCard key={o.id} o={o}/>)}</>:null}
 {tab==='orders'?<><Text style={styles.section}>Список заказов · {orders.length}</Text>{orders.map(o=><OrderCard key={o.id} o={o}/>)}</>:null}
 {tab==='route'?<><Card><Text style={styles.cardTitle}>Маршрут на сегодня</Text><Text style={styles.body}>Откройте адрес любого заказа в картах. Порядок ниже — по времени начала работ.</Text></Card>{todayOrders.slice().sort((a,b)=>String(a.time||'').localeCompare(String(b.time||''))).map(o=><OrderCard key={o.id} o={o}/>)}</>:null}
 {tab==='kit'?<><Card><Text style={styles.cardTitle}>Кейс и инвентарь</Text><Text style={styles.body}>Позиции учёта: {data?.inventory.length||0}</Text></Card>{(data?.inventory||[]).map(x=><Card key={x.id}><Text style={styles.body}>{x.name||x.title||'Материал'} · {x.quantity??x.qty??0} {x.unit||'шт.'}</Text></Card>)}</>:null}
 {tab==='masters'&&session?.role==='admin'?<><Text style={styles.section}>Команда · {masters.length}</Text>{masters.map(m=><Card key={m.id}><Text style={styles.cardTitle}>{m.name||'Мастер'}</Text><Text style={styles.muted}>{m.phone||''} · {m.active===false?'Неактивен':'Активен'}</Text><Text style={styles.body}>Рейтинг: {m.rating??'—'} · Уровень: {m.level||'—'}</Text></Card>)}</>:null}\n {tab==='money'?<><View style={styles.metrics}><Metric label="Начислено по выполненным" value={money(earned)}/><Metric label="Запросов выплат" value={data?.ops.filter(x=>x.kind==='payout').length||0}/></View>{(data?.ops||[]).filter(x=>x.kind==='payout').map(x=><Card key={x.code}><Text style={styles.cardTitle}>Выплата · {x.status}</Text><Text style={styles.body}>{JSON.stringify(x.payload)}</Text></Card>)}</>:null}
 {tab==='profile'?<Card><Text style={styles.cardTitle}>{session.name}</Text><Text style={styles.body}>{session.phone}</Text><Text style={styles.muted}>{session.role==='admin'?'Администратор':'Мастер'}</Text><Pressable style={styles.action} onPress={logout}><Text style={styles.actionText}>Выйти из аккаунта</Text></Pressable></Card>:null}
 </ScrollView><View style={styles.nav}>{nav.map(x=><Pressable key={x.id} onPress={()=>setTab(x.id)} style={[styles.navBtn,tab===x.id&&styles.navActive]}><Text style={[styles.navIcon,tab===x.id&&{color:C.red}]}>{x.icon}</Text><Text style={[styles.navLabel,tab===x.id&&{color:C.text}]}>{x.label}</Text></Pressable>)}</View></View>;
}
const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:C.bg},loginRoot:{flex:1,backgroundColor:C.bg,justifyContent:'center',padding:22},brand:{alignItems:'center',marginBottom:30},brandMark:{width:76,height:76,textAlign:'center',textAlignVertical:'center',borderRadius:24,overflow:'hidden',backgroundColor:C.panel2,color:C.text,fontSize:25,fontWeight:'900',marginBottom:15},brandName:{color:C.text,fontSize:19,fontWeight:'900',letterSpacing:3},brandSub:{color:C.muted,fontSize:10,letterSpacing:2,marginTop:7},loginCard:{padding:22,borderRadius:26,backgroundColor:C.panel,borderWidth:1,borderColor:C.line,gap:13},heading:{fontSize:24,color:C.text,fontWeight:'900'},switch:{flexDirection:'row',backgroundColor:C.bg,padding:4,borderRadius:13,gap:5},switchBtn:{flex:1,padding:12,alignItems:'center',borderRadius:10},switchOn:{backgroundColor:C.blue},switchText:{color:C.muted,fontWeight:'800'},input:{backgroundColor:C.bg,borderColor:C.line,borderWidth:1,borderRadius:13,padding:15,color:C.text,fontSize:16},primary:{backgroundColor:C.red,padding:16,borderRadius:14,alignItems:'center'},primaryText:{color:'#fff',fontWeight:'900'},hint:{color:C.muted,fontSize:12,lineHeight:18},error:{color:'#FF8792',backgroundColor:'#421E32',padding:12,borderRadius:12,overflow:'hidden'},header:{paddingTop:58,paddingHorizontal:20,paddingBottom:16,flexDirection:'row',justifyContent:'space-between',alignItems:'center',borderBottomWidth:1,borderColor:C.line},headerKicker:{color:C.blue,fontSize:10,fontWeight:'900',letterSpacing:2},headerTitle:{color:C.text,fontSize:28,fontWeight:'900',marginTop:5},muted:{color:C.muted,fontSize:12,marginTop:4},sync:{width:42,height:42,borderRadius:14,backgroundColor:C.panel2,alignItems:'center',justifyContent:'center'},syncText:{color:C.text,fontSize:25},content:{padding:16,paddingBottom:26,gap:12},metrics:{flexDirection:'row',gap:9},metric:{flex:1,backgroundColor:C.panel,padding:13,borderRadius:16,borderWidth:1,borderColor:C.line},metricLabel:{color:C.muted,fontSize:11},metricValue:{color:C.text,fontSize:18,fontWeight:'900',marginTop:8},card:{backgroundColor:C.panel,padding:16,borderRadius:18,borderWidth:1,borderColor:C.line,gap:7},cardTitle:{color:C.text,fontSize:17,fontWeight:'900'},section:{color:C.text,fontSize:18,fontWeight:'900',marginTop:7},row:{flexDirection:'row',alignItems:'center',gap:10},orderTitle:{color:C.text,fontSize:16,fontWeight:'900'},price:{color:C.green,fontWeight:'900'},body:{color:C.text,fontSize:14,lineHeight:21,marginTop:4},action:{marginTop:8,backgroundColor:C.panel2,padding:12,borderRadius:12,alignItems:'center'},actionText:{color:C.text,fontWeight:'800'},nav:{flexDirection:'row',paddingHorizontal:6,paddingTop:8,paddingBottom:20,backgroundColor:C.panel,borderTopWidth:1,borderColor:C.line},navBtn:{flex:1,alignItems:'center',gap:3,paddingVertical:5,borderRadius:12},navActive:{backgroundColor:C.panel2},navIcon:{fontSize:19,color:C.muted},navLabel:{fontSize:10,color:C.muted,fontWeight:'700'}
});
