import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import Tabs from 'expo-router/js-tabs';
import { AppState, Text } from 'react-native';
import type { SQLiteDatabase } from 'expo-sqlite';
import { migrate } from '../db/db';
import { toKey } from '../lib/dates';
import { syncReminders } from '../lib/notifications';
import { colors } from '../lib/theme';

/** Veritabanını hazırlar; açılışta ve her yeni günde hatırlatıcıları önümüzdeki günler için yeniden kurar. */
async function init(db: SQLiteDatabase) {
  await migrate(db);
  syncReminders(db);
  // Uygulama kapanmadan günlerce arka planda kalabilir; yalnızca açılışta kurulsaydı hatırlatıcılar biterdi.
  let day = toKey(new Date());
  AppState.addEventListener('change', (state) => {
    const today = toKey(new Date());
    if (state !== 'active' || today === day) return;
    day = today;
    syncReminders(db);
  });
}

const icon = (glyph: string) => () => <Text style={{ fontSize: 20 }}>{glyph}</Text>;

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="zihin.db" onInit={init}>
      <StatusBar style="dark" />
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: colors.primary,
          headerStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          sceneStyle: { backgroundColor: colors.bg },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Bugün', tabBarIcon: icon('☀️') }} />
        <Tabs.Screen name="week" options={{ title: 'Hafta', tabBarIcon: icon('🗓️') }} />
        <Tabs.Screen name="map" options={{ title: 'Zihin Haritası', tabBarLabel: 'Harita', tabBarIcon: icon('🧠') }} />
        <Tabs.Screen name="people" options={{ title: 'Kişiler', tabBarIcon: icon('👫') }} />
      </Tabs>
    </SQLiteProvider>
  );
}
