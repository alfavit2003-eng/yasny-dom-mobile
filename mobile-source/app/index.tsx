import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

const SITE_URL = 'https://yasny-dom.onrender.com/';
const SITE_HOST = 'yasny-dom.onrender.com';
const HIDE_NATIVE_DOWNLOAD = `
(function () {
  window.__YD_NATIVE_APP__ = true;
  function install() {
    try {
      if (!document.documentElement) return false;
      if (document.body) document.body.classList.add('yd-native-app');
      var css = [
        '#ydAndroidDownload,#ydInstallOverlay{display:none!important;visibility:hidden!important;opacity:0!important;pointer-events:none!important}',
        'body.yd-native-app .topbar{position:sticky!important;top:0!important;z-index:100!important;display:grid!important;grid-template-columns:46px minmax(0,1fr) auto!important;gap:8px!important;align-items:center!important;width:calc(100% - 16px)!important;box-sizing:border-box!important;margin:8px!important;padding:10px 12px!important;border:1px solid rgba(255,255,255,.16)!important;border-radius:26px!important;background:linear-gradient(115deg,#102b27 0%,#174b3c 52%,#203b36 100%)!important;box-shadow:0 10px 28px rgba(13,49,38,.24),inset 0 1px 0 rgba(255,255,255,.14)!important}',
        'body.yd-native-app .avatar-btn{width:44px!important;height:44px!important;margin:0!important;border:2px solid rgba(220,255,198,.9)!important;border-radius:50%!important;box-shadow:0 4px 14px rgba(0,0,0,.2)!important}',
        'body.yd-native-app .addrbtn{min-width:0!important;min-height:42px!important;display:flex!important;gap:7px!important;align-items:center!important;justify-content:flex-start!important;box-sizing:border-box!important;padding:8px 11px!important;border:1px solid rgba(255,255,255,.17)!important;border-radius:999px!important;background:rgba(255,255,255,.11)!important;color:#fff!important;font-size:13px!important;font-weight:750!important}',
        'body.yd-native-app .addrbtn .ic{width:17px!important;height:17px!important;flex:0 0 17px!important;color:#d7ff9a!important}',
        'body.yd-native-app .addrbtn .txt{min-width:0!important;max-width:100%!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}',
        'body.yd-native-app .points-pill{min-height:44px!important;display:flex!important;align-items:center!important;gap:7px!important;box-sizing:border-box!important;padding:7px 11px!important;border:1px solid rgba(255,231,163,.55)!important;border-radius:999px!important;background:linear-gradient(135deg,#f6d477,#e6a93c)!important;color:#34230b!important;box-shadow:0 5px 16px rgba(220,164,58,.24)!important}',
        'body.yd-native-app .points-star{width:25px!important;height:25px!important;flex:0 0 25px!important}',
        'body.yd-native-app .points-copy{display:flex!important;flex-direction:column!important;line-height:1.05!important}',
        'body.yd-native-app .points-copy b{font-size:15px!important}',
        'body.yd-native-app .points-copy small{font-size:9px!important;letter-spacing:.02em!important}',
        '@media(max-width:380px){body.yd-native-app .topbar{grid-template-columns:40px minmax(0,1fr) auto!important;gap:5px!important;padding:8px!important}body.yd-native-app .avatar-btn{width:40px!important;height:40px!important}body.yd-native-app .addrbtn{gap:4px!important;padding:7px 7px!important;font-size:11px!important}body.yd-native-app .points-pill{gap:4px!important;padding:6px 7px!important}}'
      ].join('');
      var style=document.getElementById('yd-native-app-style');
      if(!style){style=document.createElement('style');style.id='yd-native-app-style';(document.head||document.documentElement).appendChild(style);}
      if(style.textContent!==css) style.textContent=css;
      ['ydAndroidDownload','ydInstallOverlay'].forEach(function(id){
        var node=document.getElementById(id);
        if(node){node.style.setProperty('display','none','important');node.style.setProperty('visibility','hidden','important');node.setAttribute('aria-hidden','true');}
      });
      return true;
    } catch(e) { return false; }
  }
  if(!install()){
    document.addEventListener('DOMContentLoaded',install,{once:true});
    var attempts=0, timer=setInterval(function(){attempts++;if(install()||attempts>40)clearInterval(timer);},100);
  }
  if(document.documentElement){
    new MutationObserver(function(){install();}).observe(document.documentElement,{childList:true,subtree:true});
  } else {
    document.addEventListener('DOMContentLoaded',function(){
      install();
      new MutationObserver(install).observe(document.documentElement,{childList:true,subtree:true});
    },{once:true});
  }
})();
true;
`;

export default function App() {
  const web = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);

  const handleBack = useCallback(() => {
    if (web.current) {
      web.current.goBack();
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', handleBack);
    return () => sub.remove();
  }, [handleBack]);

  const openExternal = useCallback((url: string) => {
    Linking.openURL(url).catch(() => {});
  }, []);

  const allowNavigation = useCallback((request: { url: string }) => {
    const url = request.url || '';
    if (url.startsWith('about:') || url.startsWith('data:') || url.startsWith('blob:')) return true;
    try {
      const parsed = new URL(url);
      if (parsed.hostname === SITE_HOST || parsed.hostname.endsWith('.onrender.com')) return true;
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'tel:' || parsed.protocol === 'mailto:') {
        openExternal(url);
        return false;
      }
      openExternal(url);
      return false;
    } catch {
      return false;
    }
  }, [openExternal]);

  return (
    <View style={styles.root}>
      <WebView
        ref={web}
        source={{ uri: SITE_URL }}
        style={styles.web}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        allowsBackForwardNavigationGestures
        pullToRefreshEnabled={Platform.OS === 'android'}
        setSupportMultipleWindows={false}
        onShouldStartLoadWithRequest={allowNavigation}
        onOpenWindow={({ nativeEvent }) => openExternal(nativeEvent.targetUrl)}
        injectedJavaScriptBeforeContentLoaded={HIDE_NATIVE_DOWNLOAD}
        onLoadStart={() => { setLoading(true); setFailed(false); }}
        onLoadProgress={({ nativeEvent }) => setProgress(nativeEvent.progress)}
        onLoadEnd={() => { setLoading(false); web.current?.injectJavaScript(HIDE_NATIVE_DOWNLOAD); }}
        onError={() => { setLoading(false); setFailed(true); }}
        onHttpError={({ nativeEvent }) => {
          if (nativeEvent.statusCode >= 500) setFailed(true);
        }}
        javaScriptCanOpenWindowsAutomatically
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        cacheEnabled
      />
      {loading && (
        <View pointerEvents="none" style={styles.loading}>
          <View style={styles.mark}><Text style={styles.markText}>ЯД</Text></View>
          <Text style={styles.brand}>Ясный Дом</Text>
          <ActivityIndicator color="#1B6A50" size="large" style={styles.spinner} />
          <View style={styles.track}><View style={[styles.fill, { width: `${Math.max(8, progress * 100)}%` }]} /></View>
        </View>
      )}
      {failed && !loading && (
        <View style={styles.error}>
          <Text style={styles.errorTitle}>Не удалось загрузить сайт</Text>
          <Text style={styles.errorText}>Проверьте интернет-соединение и попробуйте ещё раз.</Text>
          <Text onPress={() => web.current?.reload()} style={styles.retry}>Повторить загрузку</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F8F5' },
  web: { flex: 1, backgroundColor: '#F5F8F5' },
  loading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F8F5' },
  mark: { width: 82, height: 82, borderRadius: 27, backgroundColor: '#142B2A', alignItems: 'center', justifyContent: 'center' },
  markText: { color: '#D7FF72', fontSize: 28, fontWeight: '900', letterSpacing: -1 },
  brand: { color: '#173D32', fontSize: 27, fontWeight: '900', marginTop: 18 },
  spinner: { marginTop: 26 },
  track: { width: 150, height: 4, borderRadius: 4, backgroundColor: '#DCE8DF', marginTop: 18, overflow: 'hidden' },
  fill: { height: 4, borderRadius: 4, backgroundColor: '#1B6A50' },
  error: { ...StyleSheet.absoluteFillObject, backgroundColor: '#F5F8F5', alignItems: 'center', justifyContent: 'center', padding: 28 },
  errorTitle: { color: '#173D32', fontSize: 21, fontWeight: '900', textAlign: 'center' },
  errorText: { color: '#64756E', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 10 },
  retry: { color: '#176B52', fontSize: 15, fontWeight: '800', marginTop: 22, padding: 12 }
});
