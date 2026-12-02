/// <reference types="@capacitor/local-notifications" />

import { config as loadEnv } from 'dotenv';
import { resolve } from 'node:path';
import type { CapacitorConfig } from '@capacitor/cli';

loadEnv({ path: resolve(__dirname, '.env') });

const defaultDeployUrl = 'https://janghong-jun.github.io/RoutineChallenger';
// const defaultDeployUrl = 'http://localhost:3000';
const serverUrl = (process.env.CAPACITOR_SERVER_URL ?? defaultDeployUrl).replace(/\/$/, '');
const isCleartext = serverUrl.startsWith('http://');

const config: CapacitorConfig = {
  appId: 'com.routinechallenger.app',
  appName: 'Routine Challenger',
  webDir: 'www',
  android: {
    allowMixedContent: false,
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_routine_challenger',
    },
  },
  server: {
    url: serverUrl,
    androidScheme: 'https',
    cleartext: isCleartext,
  },
};

export default config;
