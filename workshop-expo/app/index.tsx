import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as SecureStore from 'expo-secure-store';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';
import { workshopLogin, type WorkshopRole, type WorkshopSession } from '../lib/auth';
import { loadWorkshopData, updateOrderStatus, startShift, endShift, uploadOrderPhoto, loadMasters, assignOrder, saveWorkshopOperation, recordOrderEvent, requestMasterPayout, recordInventoryMovement, loadWorkshopActivity, subscribeWorkshopChanges, ORDER_LIFECYCLE, type Row, loadOrderTimeline, addOrderComment, saveOrderChecklist, createWorkshopMaster, updateWorkshopMaster, planWorkshopShift, loadWorkshopNotifications, markWorkshopNotificationRead, createWorkshopNotification, savePendingAction, flushPendingActions, getPendingActions, loadWorkshopMaster, recordInventoryMovementDetailed } from '../lib/data';

const C = { bg:'#0B1530', panel:'#142440', panel2:'#192D4E', line:'#2A4268', text:'#F5F7FF', muted:'#AEBBD4', red:'#E83F54', blue:'#2F80ED', green:'#43C59E' };
const tabs = [{id:'shift',label:'Смена',icon:'◷'},{id:'orders',label:'Заказы',icon:'▤'},{id:'route',label:'Маршрут',icon:'⌖'},{id:'kit',label:'Кейс',icon:'▣'},{id:'money',label:'Деньги',icon:'₽'},{id:'photos',label:'Фото',icon:'▧'},{id:'activity',label:'История',icon:'◷'},{id:'notifications',label:'Уведомления',icon:'●'},{id:'profile',label:'Профиль',icon:'●'}];
const adminTabs = [{id:'shift',label:'Смены',icon:'◷'},{id:'orders',label:'Все заказы',icon:'▤'},{id:'masters',label:'Мастера',icon:'♙'},{id:'money',label:'Выплаты',icon:'₽'},{id:'photos',label:'Фотоотчёты',icon:'▧'},{id:'activity',label:'Журнал',icon:'◷'},{id:'schedule',label:'График',icon:'▦'},{id:'reports',label:'Отчёты',icon:'▤'},{id:'notifications',label:'Уведомления',icon:'●'},{id:'profile',label:'Профиль',icon:'●'}];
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
 const [refreshing,setRefreshing]=useState(false);
 const [masters,setMasters]=useState<Row[]>([]);
 const [activity,setActivity]=useState<Row[]>([]);
 const [notifications,setNotifications]=useState<Row[]>([]);
 const [isOnline,setIsOnline]=useState(true);
 const [pendingCount,setPendingCount]=useState(0);
 const [masterProfile,setMasterProfile]=useState<Row|null>(null);
 const [selectedOrder,setSelectedOrder]=useState<Row|null>(null);
 const [timeline,setTimeline]=useState<Row[]>([]);
 const [detailComment,setDetailComment]=useState('');
 const [checklist,setChecklist]=useState<boolean[]>([false,false,false,false,false]);
 const [inventoryQty,setInventoryQty]=useState<Record<string,string>>({});
 const [masterModal,setMasterModal]=useState(false);
 const [editingMaster,setEditingMaster]=useState<Row|null>(null);
 const [masterName,setMasterName]=useState('');
 const [masterPhone,setMasterPhone]=useState('');
 const [masterPassword,setMasterPassword]=useState('');
 const [masterRate,setMasterRate]=useState('6');
 const [masterLevel,setMasterLevel]=useState('Профессионал');
 const [scheduleMaster,setScheduleMaster]=useState<Row|null>(null);
 const [scheduleDate,setScheduleDate]=useState(new Date().toISOString().slice(0,10));
 const [scheduleStart,setScheduleStart]=useState('09:00');
 const [scheduleEnd,setScheduleEnd]=useState('18:00');
 const [noticeTitle,setNoticeTitle]=useState('');
 const [noticeBody,setNoticeBody]=useState('');
 const nav=session?.role==='admin'?adminTabs:tabs;
 async function refresh(s=session) { if(!s)return; setRefreshing(true); try { setData(await loadWorkshopData(s));setActivity(await loadWorkshopActivity(s));if(s.role==='admin')setMasters(await loadMasters());else setMasterProfile(await loadWorkshopMaster(s.id));try{setNotifications(await loadWorkshopNotifications(s))}catch{setNotifications([])}setPendingCount((await getPendingActions()).length);setError(''); } catch(e:any) { setError(e.message||'Не удалось загрузить данные'); } finally {setRefreshing(false);} }
 useEffect(()=>{(async()=>{try{const raw=await SecureStore.getItemAsync('yd_workshop_session');if(raw){const s=JSON.parse(raw) as WorkshopSession;setSession(s);await refresh(s)}}catch{}})()},[]);
 useEffect(()=>{const unsub=NetInfo.addEventListener(st=>{const online=Boolean(st.isConnected);setIsOnline(online);if(online&&session)void flushPendingActions().then(r=>{setPendingCount(r.pending);if(r.synced)void refresh(session)}).catch(()=>{})});return()=>unsub()},[session?.id,session?.role]);
 useEffect(()=>{if(!session)return;let alive=true;let stop:(()=>void)|undefined;subscribeWorkshopChanges(()=>{if(alive)void refresh(session)}).then(fn=>{stop=fn;if(!alive)fn()}).catch(e=>setError(e.message||'Не удалось подключить обновления'));return()=>{alive=false;stop?.()}},[session?.id,session?.role]);
 async function login(){setBusy(true);setError('');try{const s=await workshopLogin(phone,password,mode);await SecureStore.setItemAsync('yd_workshop_session',JSON.stringify(s));setSession(s);setPassword('');setTab('shift');await refresh(s)}catch(e:any){setError(e.message||'Ошибка входа')}finally{setBusy(false)}}
 async function logout(){await SecureStore.deleteItemAsync('yd_workshop_session');setSession(null);setData(null);setTab('shift')}
 const orders=data?.orders||[];
 const active=orders.filter(o=>!['Завершена','Отменена'].includes(String(o.status))).length;
 const todayOrders=orders.filter(o=>String(o.date||'')===new Date().toISOString().slice(0,10));
 const activeShift=(data?.shifts||[]).find(x=>x.status!=='closed');
 async function toggleShift(){if(!session)return;try{if(activeShift)await endShift(String(activeShift.id));else await startShift(session);await refresh()}catch(e:any){setError(e.message||'Не удалось обновить смену')}}
 async function openDailyRoute() {
   const stops=todayOrders.map(o=>String(o.address||'').trim()).filter(Boolean);
   if(!stops.length){Alert.alert('Нет адресов','В заказах на сегодня не заполнены адреса.');return;}
   const destination=stops[stops.length-1];
   let origin='';try{const perm=await Location.requestForegroundPermissionsAsync();if(perm.granted){const pos=await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced});origin='&origin='+pos.coords.latitude+','+pos.coords.longitude}}catch{}
   const waypoints=stops.slice(0,-1).join('|');
   const url='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(destination)+(waypoints?'&waypoints='+encodeURIComponent(waypoints):'')+'&travelmode=driving'+origin;
   try{await Linking.openURL(url)}catch{Alert.alert('Навигация недоступна','Не удалось открыть маршрут в картах.')}
 }
 async function openRoute(o:Row) {
   const address=String(o.address||'').trim();
   if(!address){Alert.alert('Нет адреса','В заказе не указан адрес.');return;}
   let origin='';try{const perm=await Location.requestForegroundPermissionsAsync();if(perm.granted){const pos=await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced});origin='&origin='+pos.coords.latitude+','+pos.coords.longitude}}catch{}
   const url='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(address)+origin;
   try{await Linking.openURL(url)}catch{Alert.alert('Навигация недоступна','Не удалось открыть приложение карт.')}
 }
 async function addPhoto(o:Row, kind:'before'|'after'|'work'='work', source:'gallery'|'camera'='gallery') {
   if(!session)return;
   const permission=source==='camera'?await ImagePicker.requestCameraPermissionsAsync():await ImagePicker.requestMediaLibraryPermissionsAsync();
   if(!permission.granted){Alert.alert('Нужен доступ',source==='camera'?'Разрешите доступ к камере.':'Разрешите доступ к галерее, чтобы прикрепить фотоотчёт.');return;}
   const picked=source==='camera'?await ImagePicker.launchCameraAsync({mediaTypes:['images'],quality:0.75}):await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:0.75});
   if(picked.canceled||!picked.assets[0])return;
   setBusy(true);
   try{if(!isOnline){await savePendingAction({type:'photo',session,order:o,uri:picked.assets[0].uri,kind});setPendingCount((await getPendingActions()).length);Alert.alert('Сохранено офлайн','Фото загрузится после восстановления интернета.')}else{await uploadOrderPhoto(session,o,picked.assets[0].uri,kind);await refresh();Alert.alert('Готово',kind==='before'?'Фото «до» добавлено.':kind==='after'?'Фото «после» добавлено.':'Фото добавлено в отчёт по заказу.')}}
   catch(e:any){setError(e.message||'Не удалось загрузить фото')}
   finally{setBusy(false)}
 }
 const completed=orders.filter(o=>o.status==='Завершена');
 const completedGross=completed.reduce((a,o)=>a+Number(o.price||0),0);
 const rate=Number(masterProfile?.surcharge??6);
 const earned=session?.role==='master'?completedGross*(Number.isFinite(rate)?rate:6)/100:completedGross;
 const title=nav.find(x=>x.id===tab)?.label||'Мастерская';

 async function openOrder(o:Row){setSelectedOrder(o);setDetailComment('');try{const h=await loadOrderTimeline(String(o.id));setTimeline(h);const saved=h.find(x=>x.kind==='order_checklist');setChecklist(Array.isArray(saved?.payload?.items)?[0,1,2,3,4].map(i=>saved.payload.items[i]==='1'||saved.payload.items[i]===true):[false,false,false,false,false])}catch(e:any){setTimeline([]);setError(e.message||'Не удалось загрузить историю заказа')}}
 async function submitComment(){if(!session||!selectedOrder||!detailComment.trim())return;try{if(!isOnline){await savePendingAction({type:'order_comment',code:'order-comment:'+selectedOrder.id+':'+Date.now(),masterId:session.id,payload:{orderId:String(selectedOrder.id),note:detailComment.trim(),actor:session.name,actorRole:session.role}});setPendingCount((await getPendingActions()).length)}else await addOrderComment(session,selectedOrder,detailComment);setDetailComment('');await openOrder(selectedOrder);await refresh()}catch(e:any){setError(e.message||'Не удалось сохранить комментарий')}}
 async function saveChecklist(){if(!session||!selectedOrder)return;try{await saveOrderChecklist(session,selectedOrder,checklist.map(x=>x?'1':'0'));await openOrder(selectedOrder);Alert.alert('Готово','Чек-лист сохранён.')}catch(e:any){setError(e.message||'Не удалось сохранить чек-лист')}}
 async function inventoryMove(item:Row,movement:'issue'|'consume'|'writeoff'|'return'){if(!session)return;const qty=Number(inventoryQty[String(item.id)]||'1');if(!Number.isFinite(qty)||qty<=0){setError('Количество должно быть больше нуля');return}try{if(!isOnline){await savePendingAction({type:'inventory_movement',session,item,quantity:qty,movement,note:'Операция из приложения мастерской'});setPendingCount((await getPendingActions()).length);Alert.alert('Сохранено офлайн','Операция синхронизируется при подключении.');return}await recordInventoryMovementDetailed(session,item,qty,movement,undefined,'Операция из приложения мастерской');await refresh();Alert.alert('Записано','Складской журнал обновлён.')}catch(e:any){setError(e.message||'Не удалось записать движение материала')}}
 function openMasterEditor(master?:Row){setEditingMaster(master||null);setMasterName(String(master?.name||''));setMasterPhone(String(master?.phone||''));setMasterPassword('');setMasterRate(String(master?.surcharge??6));setMasterLevel(String(master?.level||'Профессионал'));setMasterModal(true)}
 async function saveMaster(){try{if(editingMaster)await updateWorkshopMaster(String(editingMaster.id),{name:masterName,phone:masterPhone,level:masterLevel,surcharge:Number(masterRate),password:masterPassword||undefined});else await createWorkshopMaster({name:masterName,phone:masterPhone,password:masterPassword,level:masterLevel,surcharge:Number(masterRate)});setMasterModal(false);await refresh();Alert.alert('Готово',editingMaster?'Мастер обновлён.':'Мастер добавлен.')}catch(e:any){setError(e.message||'Не удалось сохранить мастера')}}
 async function toggleMasterActive(master:Row){try{await updateWorkshopMaster(String(master.id),{active:master.active===false});await refresh()}catch(e:any){setError(e.message||'Не удалось изменить статус мастера')}}
 async function saveSchedule(){if(!scheduleMaster)return;try{await planWorkshopShift(scheduleMaster,scheduleDate,scheduleStart,scheduleEnd);await refresh();Alert.alert('Готово','Смена добавлена в график.')}catch(e:any){setError(e.message||'Не удалось запланировать смену')}}
 async function sendNotification(){if(!noticeTitle.trim()||!noticeBody.trim())return;try{await createWorkshopNotification('all',null,noticeTitle.trim(),noticeBody.trim(),'info');setNoticeTitle('');setNoticeBody('');await refresh();Alert.alert('Отправлено','Уведомление создано.')}catch(e:any){setError(e.message||'Не удалось отправить уведомление')}}
 async function markNotificationRead(n:Row){try{await markWorkshopNotificationRead(String(n.id));await refresh()}catch(e:any){setError(e.message||'Не удалось отметить уведомление')}}
 async function syncOffline(){try{const r=await flushPendingActions();setPendingCount(r.pending);await refresh();Alert.alert('Синхронизация','Отправлено: '+r.synced+'. Осталось: '+r.pending+'.')}catch(e:any){setError(e.message||'Ошибка синхронизации')}}
 async function markArrival(o:Row,event:'arrived'|'started'|'finished'){if(!session)return;let coords:any=null;try{const perm=await Location.requestForegroundPermissionsAsync();if(perm.granted){const pos=await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced});coords={latitude:pos.coords.latitude,longitude:pos.coords.longitude}}}catch{}try{await saveWorkshopOperation({code:'arrival:'+o.id+':'+event+':'+Date.now(),kind:'arrival',masterId:session.id,status:'recorded',payload:{orderId:String(o.id),event,coords,actor:session.name,at:new Date().toISOString()}});Alert.alert('Отметка сохранена','Действие записано в журнал.');await refresh()}catch(e:any){setError(e.message||'Не удалось сохранить геометку')}}

 const Card=({children,style}:any)=><View style={[styles.card,style]}>{children}</View>;
 const Metric=({label,value}:any)=><View style={styles.metric}><Text style={styles.metricLabel}>{label}</Text><Text style={styles.metricValue}>{value}</Text></View>;
 async function advanceOrder(o:Row) {
   if(!session)return;
   const current=String(o.status||'Новая');
   const idx=ORDER_LIFECYCLE.indexOf(current as any);
   const next=ORDER_LIFECYCLE[Math.min(idx<0?0:idx+1,ORDER_LIFECYCLE.length-1)];
   if(next===current)return;
   try{if(!isOnline){await savePendingAction({type:'order_status',orderId:String(o.id),status:next,session,order:o});setPendingCount((await getPendingActions()).length);Alert.alert('Сохранено офлайн','Статус синхронизируется при подключении.');return;}await updateOrderStatus(String(o.id),next);await recordOrderEvent(session,o,next);await refresh();}
   catch(e:any){setError(e.message||'Не удалось изменить этап заказа');}
 }
 function OrderCard({o}:{o:Row}) {
   const status=String(o.status||'Новая');
   const idx=ORDER_LIFECYCLE.indexOf(status as any);
   const next=ORDER_LIFECYCLE[Math.min(idx<0?0:idx+1,ORDER_LIFECYCLE.length-1)];
   return <Card>
     <View style={styles.row}><View style={{flex:1}}><Text style={styles.orderTitle}>Заказ {String(o.id).slice(-7)}</Text><Text style={styles.muted}>{o.date||'Дата не указана'} · {o.time||'время не указано'}</Text></View><Text style={styles.price}>{money(o.price)}</Text></View>
     <Text style={styles.body}>{o.service||'Уборка'} · {o.address||'Адрес уточняется'}</Text>
     <Text style={styles.muted}>{o.client_name||''} · {status}</Text>
     <View style={styles.row}><Pressable style={[styles.action,{flex:1}]} onPress={()=>openRoute(o)}><Text style={styles.actionText}>Маршрут</Text></Pressable>{session?.role==='master'?<Pressable style={[styles.action,{flex:1}]} onPress={()=>Alert.alert('Фотоотчёт','Какое фото добавить?',[{text:'До',onPress:()=>addPhoto(o,'before')},{text:'После',onPress:()=>addPhoto(o,'after')},{text:'Обычное',onPress:()=>addPhoto(o,'work')},{text:'Снять камерой (после)',onPress:()=>addPhoto(o,'after','camera')},{text:'Отмена',style:'cancel'}])}><Text style={styles.actionText}>＋ Фото до/после</Text></Pressable>:null}</View>
     {session?.role==='master'&&status!=='Завершена'&&status!=='Отменена'?<Pressable style={styles.action} onPress={()=>advanceOrder(o)}><Text style={styles.actionText}>Следующий этап: {next}</Text></Pressable>:null}
     {session?.role==='admin'?<><Text style={styles.muted}>Назначить мастера</Text><View style={styles.row}>{masters.slice(0,4).map(m=><Pressable key={m.id} style={[styles.action,{flex:1}]} onPress={async()=>{try{await assignOrder(String(o.id),String(m.id));await refresh()}catch(e:any){setError(e.message)}}}><Text style={styles.actionText}>{String(m.name||'Мастер').split(' ')[0]}</Text></Pressable>)}</View><Pressable style={styles.action} onPress={async()=>{try{await assignOrder(String(o.id),null);await refresh()}catch(e:any){setError(e.message)}}}><Text style={styles.actionText}>Снять назначение</Text></Pressable></>:null}
   </Card>;
 }
 if(!session) return <View style={styles.loginRoot}><View style={styles.brand}><Text style={styles.brandMark}>ЯД</Text><Text style={styles.brandName}>ЯСНЫЙ ДОМ</Text><Text style={styles.brandSub}>РАБОЧЕЕ ПРОСТРАНСТВО</Text></View><View style={styles.loginCard}><Text style={styles.heading}>Вход в мастерскую</Text><View style={styles.switch}>{(['master','admin'] as WorkshopRole[]).map(x=><Pressable key={x} onPress={()=>setMode(x)} style={[styles.switchBtn,mode===x&&styles.switchOn]}><Text style={[styles.switchText,mode===x&&{color:'#fff'}]}>{x==='master'?'Мастер':'Администратор'}</Text></Pressable>)}</View><TextInput value={phone} onChangeText={setPhone} placeholder="Номер телефона" placeholderTextColor={C.muted} keyboardType="phone-pad" style={styles.input}/><TextInput value={password} onChangeText={setPassword} placeholder="Пароль" placeholderTextColor={C.muted} secureTextEntry style={styles.input}/>{error?<Text style={styles.error}>{error}</Text>:null}<Pressable disabled={busy} onPress={login} style={styles.primary}>{busy?<ActivityIndicator color="#fff"/>:<Text style={styles.primaryText}>Войти в мастерскую</Text>}</Pressable><Text style={styles.hint}>Доступ проверяется по существующей учётной записи мастерской.</Text></View></View>;
 return <View style={styles.root}><View style={styles.header}><View><Text style={styles.headerKicker}>ЯСНЫЙ ДОМ · WORKSPACE</Text><Text style={styles.headerTitle}>{title}</Text><Text style={styles.muted}>{session.name} · {session.role==='admin'?'Администратор':'Мастер'}</Text></View><Pressable onPress={()=>refresh()} style={styles.sync}><Text style={styles.syncText}>↻</Text></Pressable></View>
 <ScrollView style={{flex:1}} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>refresh()} tintColor={C.blue}/>}>
 {error?<Text style={styles.error}>{error}</Text>:null}
 {tab==='shift'?<><View style={styles.metrics}><Metric label="Заказов в работе" value={active}/><Metric label="На сегодня" value={todayOrders.length}/><Metric label="Выполнено" value={completed.length}/></View><Card><Text style={styles.cardTitle}>Рабочая смена</Text><Text style={styles.body}>{data?.shifts?.find(x=>x.status!=='closed')?.status==='open'?'Смена открыта':'Смена не активна'}</Text><Text style={styles.muted}>История смен и отметки доступны ниже.</Text><Pressable style={styles.action} onPress={toggleShift}><Text style={styles.actionText}>{activeShift?'Завершить смену':'Начать смену'}</Text></Pressable></Card><Text style={styles.section}>Ближайшие заказы</Text>{orders.slice(0,4).map(o=><OrderCard key={o.id} o={o}/>)}<Text style={styles.section}>История смен</Text>{(data?.shifts||[]).slice(0,8).map(sh=><Card key={sh.id}><Text style={styles.cardTitle}>{sh.shift_date||'Смена'} · {sh.status==='closed'?'Завершена':'Открыта'}</Text><Text style={styles.muted}>{sh.start_time||'—'} — {sh.end_time||'сейчас'}</Text></Card>)}</>:null}
 {tab==='orders'?<><Text style={styles.section}>Список заказов · {orders.length}</Text>{orders.map(o=><OrderCard key={o.id} o={o}/>)}</>:null}
 {tab==='route'?<><Card><Text style={styles.cardTitle}>Маршрут на сегодня</Text><Text style={styles.body}>Откройте общий маршрут по всем адресам на сегодня или отдельный заказ.</Text><Pressable style={styles.action} onPress={openDailyRoute}><Text style={styles.actionText}>Построить общий маршрут ({todayOrders.length})</Text></Pressable></Card>{todayOrders.slice().sort((a,b)=>String(a.time||'').localeCompare(String(b.time||''))).map(o=><OrderCard key={o.id} o={o}/>)}</>:null}
 {tab==='kit'?<><Card><Text style={styles.cardTitle}>Кейс и инвентарь</Text><Text style={styles.body}>Позиции учёта: {data?.inventory.length||0}. Движения фиксируются в журнале мастерской.</Text></Card>{(data?.inventory||[]).map(x=><Card key={x.id}><Text style={styles.body}>{x.name||x.title||'Материал'} · {x.quantity??x.qty??0} {x.unit||'шт.'}</Text><View style={styles.row}>{(['consume','writeoff'] as const).map(k=><Pressable key={k} style={[styles.action,{flex:1}]} onPress={async()=>{if(!session)return;try{await recordInventoryMovement(session,x,1,k,k==='consume'?'Использовано на объекте':'Списание');await refresh();Alert.alert('Записано','Операция добавлена в журнал.')}catch(e:any){setError(e.message)}}}><Text style={styles.actionText}>{k==='consume'?'Использовал −1':'Списать −1'}</Text></Pressable>)}</View></Card>)}</>:null}
 {tab==='masters'&&session?.role==='admin'?<><Text style={styles.section}>Команда · {masters.length}</Text>{masters.map(m=><Card key={m.id}><Text style={styles.cardTitle}>{m.name||'Мастер'}</Text><Text style={styles.muted}>{m.phone||''} · {m.active===false?'Неактивен':'Активен'}</Text><Text style={styles.body}>Рейтинг: {m.rating??'—'} · Уровень: {m.level||'—'}</Text></Card>)}</>:null}
 {tab==='money'?<><View style={styles.metrics}><Metric label="Сумма выполненных заказов" value={money(earned)}/><Metric label="Запросов выплат" value={data?.ops.filter(x=>x.kind==='payout').length||0}/></View>{session?.role==='master'?<Card><Text style={styles.cardTitle}>Запросить выплату</Text><Text style={styles.body}>Сумма рассчитана по полной стоимости завершённых заказов. Финальную сумму подтверждает администратор.</Text><Pressable style={styles.action} onPress={async()=>{if(!session)return;try{await requestMasterPayout(session,earned,'Запрос из приложения мастерской');await refresh();Alert.alert('Запрос отправлен','Администратор увидит запрос в разделе выплат.')}catch(e:any){setError(e.message)}}}><Text style={styles.actionText}>Запросить {money(earned)}</Text></Pressable></Card>:null}{(data?.ops||[]).filter(x=>x.kind==='payout').map(x=><Card key={x.code}><Text style={styles.cardTitle}>Выплата · {x.status}</Text><Text style={styles.body}>{JSON.stringify(x.payload)}</Text>{session?.role==='admin'&&x.status==='pending'?<View style={styles.row}><Pressable style={[styles.action,{flex:1}]} onPress={async()=>{if(!session)return;try{await saveWorkshopOperation({code:String(x.code),kind:'payout',masterId:x.master_id||null,status:'approved',payload:{...(x.payload||{}),decision:'approved',decidedBy:session.name,decidedAt:new Date().toISOString()}});await refresh()}catch(e:any){setError(e.message)}}}><Text style={styles.actionText}>Одобрить</Text></Pressable><Pressable style={[styles.action,{flex:1}]} onPress={async()=>{if(!session)return;try{await saveWorkshopOperation({code:String(x.code),kind:'payout',masterId:x.master_id||null,status:'rejected',payload:{...(x.payload||{}),decision:'rejected',decidedBy:session.name,decidedAt:new Date().toISOString()}});await refresh()}catch(e:any){setError(e.message)}}}><Text style={styles.actionText}>Отклонить</Text></Pressable></View>:null}</Card>)}</>:null}
 {tab==='photos'?<><Text style={styles.section}>Фотоотчёты · {data?.photos.length||0}</Text>{(data?.photos||[]).map(p=><Card key={p.id||p.url}><Text style={styles.cardTitle}>Заказ {String(p.order_id||'').slice(-7)} · {p.kind||'Фото'}</Text><Text style={styles.muted}>{p.caption||''} · {p.ts?new Date(p.ts).toLocaleString('ru-RU'):''}</Text><Pressable style={styles.action} onPress={()=>Linking.openURL(String(p.url||''))}><Text style={styles.actionText}>Открыть фото</Text></Pressable></Card>)}</>:null}
 {tab==='activity'?<><Text style={styles.section}>Журнал операций · {activity.length}</Text>{activity.map((a,i)=><Card key={a.code||a.id||i}><Text style={styles.cardTitle}>{a.kind==='payout'?'Выплата':a.kind==='inventory_movement'?'Складская операция':'Изменение заказа'}</Text><Text style={styles.body}>{JSON.stringify(a.payload||{})}</Text><Text style={styles.muted}>{a.status||''} · {a.updated_at?new Date(a.updated_at).toLocaleString('ru-RU'):''}</Text></Card>)}</>:null}
 {tab==='profile'?<Card><Text style={styles.cardTitle}>{session.name}</Text><Text style={styles.body}>{session.phone}</Text><Text style={styles.muted}>{session.role==='admin'?'Администратор':'Мастер'}</Text><Pressable style={styles.action} onPress={logout}><Text style={styles.actionText}>Выйти из аккаунта</Text></Pressable></Card>:null}
 </ScrollView><View style={styles.nav}>{nav.map(x=><Pressable key={x.id} onPress={()=>setTab(x.id)} style={[styles.navBtn,tab===x.id&&styles.navActive]}><Text style={[styles.navIcon,tab===x.id&&{color:C.red}]}>{x.icon}</Text><Text style={[styles.navLabel,tab===x.id&&{color:C.text}]}>{x.label}</Text></Pressable>)}</View></View>;
}
const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:C.bg},loginRoot:{flex:1,backgroundColor:C.bg,justifyContent:'center',padding:22},brand:{alignItems:'center',marginBottom:30},brandMark:{width:76,height:76,textAlign:'center',textAlignVertical:'center',borderRadius:24,overflow:'hidden',backgroundColor:C.panel2,color:C.text,fontSize:25,fontWeight:'900',marginBottom:15},brandName:{color:C.text,fontSize:19,fontWeight:'900',letterSpacing:3},brandSub:{color:C.muted,fontSize:10,letterSpacing:2,marginTop:7},loginCard:{padding:22,borderRadius:26,backgroundColor:C.panel,borderWidth:1,borderColor:C.line,gap:13},heading:{fontSize:24,color:C.text,fontWeight:'900'},switch:{flexDirection:'row',backgroundColor:C.bg,padding:4,borderRadius:13,gap:5},switchBtn:{flex:1,padding:12,alignItems:'center',borderRadius:10},switchOn:{backgroundColor:C.blue},switchText:{color:C.muted,fontWeight:'800'},input:{backgroundColor:C.bg,borderColor:C.line,borderWidth:1,borderRadius:13,padding:15,color:C.text,fontSize:16},primary:{backgroundColor:C.red,padding:16,borderRadius:14,alignItems:'center'},primaryText:{color:'#fff',fontWeight:'900'},hint:{color:C.muted,fontSize:12,lineHeight:18},error:{color:'#FF8792',backgroundColor:'#421E32',padding:12,borderRadius:12,overflow:'hidden'},header:{paddingTop:58,paddingHorizontal:20,paddingBottom:16,flexDirection:'row',justifyContent:'space-between',alignItems:'center',borderBottomWidth:1,borderColor:C.line},headerKicker:{color:C.blue,fontSize:10,fontWeight:'900',letterSpacing:2},headerTitle:{color:C.text,fontSize:28,fontWeight:'900',marginTop:5},muted:{color:C.muted,fontSize:12,marginTop:4},sync:{width:42,height:42,borderRadius:14,backgroundColor:C.panel2,alignItems:'center',justifyContent:'center'},syncText:{color:C.text,fontSize:25},content:{padding:16,paddingBottom:26,gap:12},metrics:{flexDirection:'row',gap:9},metric:{flex:1,backgroundColor:C.panel,padding:13,borderRadius:16,borderWidth:1,borderColor:C.line},metricLabel:{color:C.muted,fontSize:11},metricValue:{color:C.text,fontSize:18,fontWeight:'900',marginTop:8},card:{backgroundColor:C.panel,padding:16,borderRadius:18,borderWidth:1,borderColor:C.line,gap:7},cardTitle:{color:C.text,fontSize:17,fontWeight:'900'},section:{color:C.text,fontSize:18,fontWeight:'900',marginTop:7},row:{flexDirection:'row',alignItems:'center',gap:10},orderTitle:{color:C.text,fontSize:16,fontWeight:'900'},price:{color:C.green,fontWeight:'900'},body:{color:C.text,fontSize:14,lineHeight:21,marginTop:4},action:{marginTop:8,backgroundColor:C.panel2,padding:12,borderRadius:12,alignItems:'center'},actionText:{color:C.text,fontWeight:'800'},nav:{flexDirection:'row',paddingHorizontal:6,paddingTop:8,paddingBottom:20,backgroundColor:C.panel,borderTopWidth:1,borderColor:C.line},navBtn:{flex:1,alignItems:'center',gap:3,paddingVertical:5,borderRadius:12},navActive:{backgroundColor:C.panel2},navIcon:{fontSize:19,color:C.muted},navLabel:{fontSize:10,color:C.muted,fontWeight:'700'}
});
