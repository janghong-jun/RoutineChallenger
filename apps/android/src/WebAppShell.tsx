import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import WebView from 'react-native-webview';
import type { WebViewMessageEvent, WebViewProps } from 'react-native-webview';

/** RN 0.88 + React 19에서 WebView JSX 타입 충돌 우회 */
const HybridWebView = WebView as unknown as React.ComponentType<WebViewProps>;

export interface WebAppShellProps {
  url: string;
}

export const WebAppShell: React.FC<WebAppShellProps> = ({ url }) => {
  const webRef = useRef<React.ElementRef<typeof WebView>>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleReload = useCallback(() => {
    setError(null);
    setLoading(true);
    webRef.current?.reload();
  }, []);

  const onMessage = useCallback((event: WebViewMessageEvent) => {
    // 향후 웹 ↔ 네이티브 브리지(알림, 파일 등) 확장 지점
    void event.nativeEvent.data;
  }, []);

  return (
    <View style={styles.root}>
      {error ? (
        <View style={styles.errorBar}>
          <Text style={styles.errorText} numberOfLines={2}>
            {error}
          </Text>
          <Pressable onPress={handleReload} style={styles.retryButton}>
            <Text style={styles.retryLabel}>다시 시도</Text>
          </Pressable>
        </View>
      ) : null}

      <HybridWebView
        // @ts-expect-error react-native-webview ref types vs React 19
        ref={webRef}
        source={{ uri: url }}
        style={styles.webview}
        onLoadStart={() => {
          setLoading(true);
          setError(null);
        }}
        onLoadEnd={() => setLoading(false)}
        onError={event => {
          setLoading(false);
          setError(event.nativeEvent.description || '페이지를 불러오지 못했습니다.');
        }}
        onHttpError={event => {
          if (event.nativeEvent.statusCode >= 400) {
            setError(`HTTP ${event.nativeEvent.statusCode}`);
          }
        }}
        onMessage={onMessage}
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        allowsBackForwardNavigationGestures
        originWhitelist={['http://*', 'https://*']}
        setSupportMultipleWindows={false}
      />

      {loading ? (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator size="large" color="#0e9f6e" />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#f5f6f8',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(245, 246, 248, 0.75)',
  },
  errorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fff1f1',
    borderBottomWidth: 1,
    borderBottomColor: '#ffc9c9',
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#c92a2a',
  },
  retryButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#101418',
    borderRadius: 8,
  },
  retryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
});