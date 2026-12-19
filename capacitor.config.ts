import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tathainguyen.hanziquiz',
  appName: 'TN HanziQuiz',
  webDir: 'dist',
  android: {
    allowMixedContent: true,
    backgroundColor: '#f3f7fb',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
