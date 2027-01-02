import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

const SITE_URL = 'https://yasny-dom.onrender.com/';
const WORKSHOP_BOOT = `
(function(){
  document.documentElement.classList.add('yd-apk-app');
  var css = 'body.yd-workshop-standalone{margin:0!important;background:#0B1530!important;color:#F5F7FF!important}body.yd-workshop-standalone>:not(#msApp):not(.sprite):not(script):not(style){display:none!important}body.yd-workshop-standalone #msApp{position:fixed!important;inset:0!important;z-index:2147483000!important;width:100vw!important;height:100dvh!important;--ydw-bg:#0B1530!important;--ydw-surface:#14213D!important;--ydw-line:rgba(151,183,236,.2)!important;--ydw-text:#F5F7FF!important;--ydw-muted:#AEBBD4!important;--ydw-accent:#FF5364!important;color:#F5F7FF!important;background:radial-gradient(ellipse at 12% 0%,rgba(47,128,237,.24),transparent 40%),radial-gradient(ellipse at 100% 100%,rgba(240,68,82,.18),transparent 38%),#0B1530!important}body.yd-workshop-standalone #msApp #msLogin{display:grid!important;grid-template-columns:minmax(0,1fr)!important;place-items:center!important;min-height:100dvh!important;padding:24px 16px!important;background:transparent!important}body.yd-workshop-standalone #msApp #msLogin .ms-art{display:none!important}body.yd-workshop-standalone #msApp #msLogin .ms-form{width:100%!important;max-width:480px!important;min-width:0!important}body.yd-workshop-standalone #msApp #msLogin .ms-card{box-sizing:border-box!important;width:100%!important;padding:28px 24px!important;border:1px solid rgba(133,174,238,.28)!important;border-radius:26px!important;background:linear-gradient(145deg,rgba(26,45,79,.98),rgba(15,27,52,.98))!important;box-shadow:0 28px 80px rgba(0,0,0,.42),inset 0 1px rgba(255,255,255,.07)!important;color:#F5F7FF!important}body.yd-workshop-standalone #msApp #msLogin .ms-card:before{content:"";display:block;width:104px;height:104px;margin:0 auto 18px;background:url("https://yasny-dom.onrender.com/assets/images/workshop-icon.svg") center/contain no-repeat;filter:drop-shadow(0 10px 24px rgba(25,92,190,.25))}body.yd-workshop-standalone #msApp #msLogin .ms-card h2{color:#fff!important;text-align:center!important;font-size:26px!important;font-weight:850!important;letter-spacing:-.04em!important}body.yd-workshop-standalone #msApp #msLogin .ms-card p{color:#B9C8E1!important;text-align:center!important}body.yd-workshop-standalone #msApp #msLogin .tabs{display:grid!important;grid-template-columns:1fr 1fr!important;gap:8px!important;background:#0D1932!important;border:1px solid rgba(145,177,226,.2)!important;border-radius:15px!important;padding:5px!important}body.yd-workshop-standalone #msApp #msLogin .tabs button{min-height:44px!important;border-radius:11px!important;color:#C5D2E8!important;background:transparent!important;border:0!important;font-weight:800!important}body.yd-workshop-standalone #msApp #msLogin .tabs button.active{background:linear-gradient(110deg,#E83F54,#2F80ED)!important;color:#fff!important;box-shadow:0 5px 18px rgba(47,128,237,.24)!important}body.yd-workshop-standalone #msApp #msLogin .field label{color:#DCE7FA!important;font-weight:750!important}body.yd-workshop-standalone #msApp #msLogin input{min-height:52px!important;border-radius:13px!important;border:1px solid #38527D!important;background:#0C1830!important;color:#fff!important;font-size:16px!important;padding:13px 15px!important}body.yd-workshop-standalone #msApp #msLogin input:focus{border-color:#559CF5!important;box-shadow:0 0 0 3px rgba(47,128,237,.2)!important;outline:0!important}body.yd-workshop-standalone #msApp #msLogin .notice{border-radius:13px!important;background:rgba(47,128,237,.12)!important;border:1px solid rgba(82,153,242,.3)!important;color:#C8D9F4!important}body.yd-workshop-standalone #msApp #msLogin .btn.primary{min-height:52px!important;border:0!important;border-radius:14px!important;background:linear-gradient(105deg,#E83F54 0%,#C72D52 42%,#2F80ED 100%)!important;color:#fff!important;font-weight:850!important;box-shadow:0 12px 26px rgba(41,104,197,.28)!important}body.yd-workshop-standalone #msApp #msLogin .btn.linebtn{background:#17294A!important;color:#E5EEFF!important;border:1px solid #39547E!important;border-radius:12px!important}body.yd-workshop-standalone #msApp #msShell,body.yd-workshop-standalone #msApp #msShell>.ms-body,body.yd-workshop-standalone #msApp #msShell #msView{background:#0B1530!important;color:#F5F7FF!important}body.yd-workshop-standalone #msApp #msShell>.ms-top,body.yd-workshop-standalone #msApp #msShell .ms-rail,body.yd-workshop-standalone #msApp #msShell .ms-nav{background:rgba(17,31,58,.98)!important;background-image:none!important;border-color:rgba(142,177,235,.2)!important;color:#F5F7FF!important;box-shadow:0 8px 26px rgba(0,0,0,.16)!important}body.yd-workshop-standalone #msApp #msShell .ms-rail button,body.yd-workshop-standalone #msApp #msShell .ms-nav button{color:#C5D2E8!important;background:transparent!important;border:1px solid transparent!important;border-radius:13px!important;font-weight:750!important}body.yd-workshop-standalone #msApp #msShell .ms-rail button.on,body.yd-workshop-standalone #msApp #msShell .ms-nav button.on{color:#fff!important;background:linear-gradient(110deg,rgba(232,63,84,.95),rgba(47,128,237,.95))!important;border-color:rgba(255,255,255,.12)!important;box-shadow:0 7px 20px rgba(38,99,190,.24)!important}body.yd-workshop-standalone #msApp #msView :is(.ms-kpi,.ms-ord,.card,.panel,.box,.rule,.ms-stop,.ms-step,.ms-accordion,.ms-money-card,.ms-act-card,.ms-agreement-card,.ms-refill-card,.ms-panel){background:linear-gradient(145deg,#172847,#12203B)!important;color:#F5F7FF!important;border:1px solid rgba(143,177,232,.16)!important;border-radius:17px!important;box-shadow:0 10px 26px rgba(0,0,0,.14)!important}body.yd-workshop-standalone #msApp #msView :is(h1,h2,h3,h4,h5,b,strong){color:#F7F9FF!important}body.yd-workshop-standalone #msApp #msView :is(p,small,.muted,label){color:#B5C4DE!important}body.yd-workshop-standalone #msApp #msView button,body.yd-workshop-standalone #msApp #msModal button,body.yd-workshop-standalone #msApp #msSheet button{min-height:44px!important;border-radius:12px!important;font-weight:750!important}body.yd-workshop-standalone #msApp #msView button.btn.primary,body.yd-workshop-standalone #msApp #msModal button.btn.primary{background:linear-gradient(105deg,#E83F54,#2F80ED)!important;color:#fff!important;border:0!important}body.yd-workshop-standalone #msApp #msView button.btn.linebtn,body.yd-workshop-standalone #msApp #msModal button.btn.linebtn{background:#1A2E50!important;color:#E7EEFF!important;border:1px solid #3B5680!important}body.yd-workshop-standalone #msApp #msView :is(input,select,textarea),body.yd-workshop-standalone #msApp #msModal :is(input,select,textarea){background:#0D1A34!important;color:#F5F7FF!important;border:1px solid #3A5480!important;border-radius:12px!important;min-height:46px!important;font-size:15px!important}body.yd-workshop-standalone #msApp #msShell>.ms-top .ms-who b{color:#fff!important}body.yd-workshop-standalone #msApp #msShell>.ms-top .ms-who small{color:#B8C8E1!important}body.yd-workshop-standalone #msApp #msShell>.ms-top .ms-av{background:linear-gradient(135deg,#F04452,#2F80ED)!important;color:#fff!important}body.yd-workshop-standalone #msApp #msShell>.ms-top .ms-chip,body.yd-workshop-standalone #msApp #msShell>.ms-top .ms-ib{background:#1B3155!important;color:#DCE9FF!important;border:1px solid #3B5680!important}body.yd-workshop-standalone #msApp #msModal,body.yd-workshop-standalone #msApp #msModal #msMd,body.yd-workshop-standalone #msApp #msSheet{background:#142440!important;color:#F5F7FF!important;border-color:#3A5480!important}body.yd-workshop-standalone #msApp #msModal :is(h2,h3,h4,b,strong){color:#fff!important}body.yd-workshop-standalone #msApp #msModal :is(p,small,.muted,label){color:#B5C4DE!important}body.yd-workshop-standalone #msApp #msShell{height:100dvh!important;max-height:100dvh!important}body.yd-workshop-standalone #msApp #msShell #msView{overscroll-behavior:contain!important;-webkit-overflow-scrolling:touch!important}body.yd-workshop-standalone #msApp #msShell .ms-nav{padding-bottom:max(8px,env(safe-area-inset-bottom))!important}body.yd-workshop-standalone #msApp #msModal #msMd{max-height:94dvh!important;overflow-y:auto!important}body.yd-workshop-standalone #msLogin .inline button[onclick="closeMasterApp()"],body.yd-workshop-standalone #msShell .ms-top button[onclick="closeMasterApp()"]{display:none!important}';
  function boot(){
    try{
      if(window.__ydWorkshopReadySent===true)return true;
      if(!document.body || typeof window.openMasterApp!=='function' || typeof MS==='undefined' || !MS)return false;
      var app=document.getElementById('msApp');
      var login=document.getElementById('msLogin');
      var shell=document.getElementById('msShell');
      if(!app || !login || !shell)return false;

      // A master APK must never inherit either the workshop token or a master
      // session restored by the customer site's generic auth bootstrap.
      try{localStorage.removeItem('ms_session');localStorage.removeItem('yd_session');}catch(e){}
      try{sessionStorage.removeItem('ms_session');sessionStorage.removeItem('yd_session');}catch(e){}
      try{MS.session=null;MS.loginMode='master';}catch(e){}
      try{
        if(typeof session!=='undefined' && session && session.role==='master'){
          session=null;
          if(typeof put==='function')put('session',null);
        }
      }catch(e){}

      document.body.classList.add('yd-workshop-standalone');
      var st=document.getElementById('yd-workshop-standalone-style');
      if(!st){st=document.createElement('style');st.id='yd-workshop-standalone-style';st.textContent=css;(document.head||document.documentElement).appendChild(st);}

      // Open the workshop container, but always force the unauthenticated login.
      window.openMasterApp();
      try{MS.session=null;MS.loginMode='master';}catch(e){}
      app.classList.add('show');
      login.style.display='grid';
      shell.classList.remove('show');
      if(typeof window.msLoginTab==='function')window.msLoginTab('master');
      login.style.display='grid';
      shell.classList.remove('show');

      if(!window.__ydWorkshopReadySent){
        window.__ydWorkshopReadySent=true;
        try{window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify({type:'YD_WORKSHOP_READY'}));}catch(e){}
      }
      return true;
    }catch(e){
      window.__ydWorkshopBootError=String(e && (e.stack||e.message) || e);
      return false;
    }
  }
  var tries=0;
  if(boot())return true;
  var timer=setInterval(function(){tries++;if(boot()||tries>80)clearInterval(timer)},250);
})();
true;
`;

export default function WorkshopApp() {
  const web = useRef<WebView>(null);
  const [workshopReady, setWorkshopReady] = useState(false);
  return (
    <View style={styles.root}>
      <WebView
        ref={web}
        source={{ uri: SITE_URL }}
        style={[styles.web, { opacity: workshopReady ? 1 : 0 }]}
        originWhitelist={['https://*']}
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        cacheEnabled
        setSupportMultipleWindows={false}
        userAgent="Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36 YasnyDomAndroidApp/1 YasnyDomWorkshopApp/1"
        injectedJavaScriptBeforeContentLoaded={WORKSHOP_BOOT}
        injectedJavaScript={WORKSHOP_BOOT}
        onMessage={(event) => {
          try {
            const message = JSON.parse(String(event.nativeEvent.data || '{}'));
            if (message?.type === 'YD_WORKSHOP_READY') setWorkshopReady(true);
          } catch {}
        }}
        onLoadEnd={() => web.current?.injectJavaScript(WORKSHOP_BOOT)}
        pullToRefreshEnabled
        allowsBackForwardNavigationGestures={false}
      />
      {!workshopReady && (
        <View pointerEvents="none" style={styles.startup}>
          <Text style={styles.startupTitle}>Ясный Дом</Text>
          <Text style={styles.startupSubtitle}>Мастерская</Text>
          <Text style={styles.startupHint}>Загрузка рабочего пространства…</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#10251a' },
  web: { flex: 1, backgroundColor: '#0B1530' },
  startup: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B1530' },
  startupTitle: { color: '#F5F7FF', fontSize: 28, fontWeight: '800' },
  startupSubtitle: { color: '#8FB8F2', fontSize: 20, fontWeight: '700', marginTop: 6 },
  startupHint: { color: '#AEBBD4', fontSize: 13, marginTop: 22 },
});
