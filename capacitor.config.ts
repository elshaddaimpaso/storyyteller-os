import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.vercel.storyyos',
  appName: 'Story OS',
  webDir: 'out',
  server: {
    url: process.env.CAPACITOR_SERVER_URL ?? 'https://storyyos.vercel.app',
    androidScheme: 'https'
  }
};

export default config;