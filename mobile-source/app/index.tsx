import { useCallback, useEffect, useRef } from 'react';
import { BackHandler, Linking, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

const SITE_URL = 'https://yasny-dom.onrender.com/';

export default function App() {
  const web = useRef<WebView>(null);

  const handleBack = useCallback(() => {
    if (web.current) {
      web.current.goBack();
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', handleBack);
    return () => subscription.remove();
  }, [handleBack]);

  const handleNavigation = useCallback((request: { url: string }) => {
    const url = request.url || '';
    if (url.startsWith('https://') || url.startsWith('http://') || url.startsWith('about:') || url.startsWith('blob:') || url.startsWith('data:')) {
      return true;
    }
    if (url.startsWith('tel:') || url.startsWith('mailto:')) {
      Linking.openURL(url).catch(() => {});
    }
    return false;
  }, []);

  return (
    <View style={styles.root}>
      <WebView
        ref={web}
        source={{ uri: SITE_URL }}
        style={styles.web}
        originWhitelist={['http://*', 'https://*', 'about:*', 'blob:*', 'data:*']}
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        javaScriptCanOpenWindowsAutomatically
        setSupportMultipleWindows={false}
        onShouldStartLoadWithRequest={handleNavigation}
        onOpenWindow={({ nativeEvent }) => {
          const url = nativeEvent.targetUrl || '';
          if (url.startsWith('https://') || url.startsWith('http://')) {
            web.current?.injectJavaScript('location.href = ' + JSON.stringify(url) + '; true;');
          }
        }}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        cacheEnabled
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#ffffff' },
  web: { flex: 1, backgroundColor: '#ffffff' }
});
