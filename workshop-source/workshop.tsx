import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

const SITE_URL = 'https://yasny-dom.onrender.com/';
const WORKSHOP_BOOT = `
(function(){
  document.documentElement.classList.add('yd-apk-app');
  var css = 'body.yd-workshop-standalone{margin:0!important;background:#10251a!important}body.yd-workshop-standalone>:not(#msApp):not(.sprite):not(script):not(style){display:none!important}body.yd-workshop-standalone #msApp{position:fixed!important;inset:0!important;z-index:2147483000!important;width:100vw!important;height:100dvh!important}body.yd-workshop-standalone #msLogin .inline button[onclick="closeMasterApp()"],body.yd-workshop-standalone #msShell .ms-top button[onclick="closeMasterApp()"]{display:none!important}';
  function boot(){
    try{
      document.body.classList.add('yd-workshop-standalone');
      var st=document.getElementById('yd-workshop-standalone-style');
      if(!st){st=document.createElement('style');st.id='yd-workshop-standalone-style';st.textContent=css;(document.head||document.documentElement).appendChild(st);}
      if(typeof window.openMasterApp==='function'){window.openMasterApp();return true;}
    }catch(e){}
    return false;
  }
  var tries=0;
  if(boot())return true;
  var timer=setInterval(function(){tries++;if(boot()||tries>40)clearInterval(timer)},250);
})();
true;
`;

export default function WorkshopApp() {
  const web = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  return (
    <View style={styles.root}>
      <WebView
        ref={web}
        source={{ uri: SITE_URL }}
        style={styles.web}
        originWhitelist={['https://*']}
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        cacheEnabled
        setSupportMultipleWindows={false}
        userAgent="Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36 YasnyDomAndroidApp/1 YasnyDomWorkshopApp/1"
        injectedJavaScriptBeforeContentLoaded="document.documentElement.classList.add('yd-apk-app');true;"
        injectedJavaScript={WORKSHOP_BOOT}
        onLoadEnd={() => {
          setLoading(false);
          web.current?.injectJavaScript(WORKSHOP_BOOT);
        }}
        onError={() => setLoading(false)}
        onHttpError={() => setLoading(false)}
        pullToRefreshEnabled
        allowsBackForwardNavigationGestures={false}
      />
      {loading ? <View pointerEvents="none" style={styles.loading}><ActivityIndicator color="#a8d58a" /></View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#10251a' },
  web: { flex: 1, backgroundColor: '#10251a' },
  loading: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: '#10251a' },
});
