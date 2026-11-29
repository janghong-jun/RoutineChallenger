import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { getKoreaTodayDateString } from '@routine-challenger/core';
import { WebAppShell } from './src/WebAppShell';
import { getWebAppUrl, isHybridWebMode } from './src/config';

export default function App() {
  const webUrl = getWebAppUrl();

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <StatusBar style="auto" />
        {isHybridWebMode() ? (
          <WebAppShell url={webUrl} />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.title}>Routine Challenger</Text>
            <Text style={styles.caption}>EXPO_PUBLIC_WEB_APP_URL을 설정하세요.</Text>
            <Text style={styles.koreaToday}>오늘(한국) {getKoreaTodayDateString()}</Text>
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f5f6f8',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#101418',
  },
  caption: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  koreaToday: {
    marginTop: 16,
    fontSize: 13,
    color: '#4b5563',
  },
});
