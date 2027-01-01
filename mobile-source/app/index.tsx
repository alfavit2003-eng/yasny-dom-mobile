import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { WebView, WebViewNavigation } from 'react-native-webview';

const SITE_URL = 'https://yasny-dom.onrender.com/';
const SITE_HOST = 'yasny-dom.onrender.com';
const HIDE_NATIVE_DOWNLOAD = `
(function () {
  var css = '#ydAndroidDownload{display:none!important}';
  function apply() {
    try {
      if (!document.getElementById('yd-native-app-style')) {
        var style = document.createElement('style');
        style.id = 'yd-native-app-style';
        style.textContent = css;
        (document.head || document.documentElement).appendChild(style);
      }
      var card = document.getElementById('ydAndroidDownload');
      if (card) card.style.setProperty('display', 'none', 'important');
    } catch (e) {}
  }
  apply();
  new MutationObserver(apply).observe(document.documentElement, { childList: true, subtree: true });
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

  const allowNavigation = useCallback((request: WebViewNavigation) => {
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
        onLoadEnd={() => setLoading(false)}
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
