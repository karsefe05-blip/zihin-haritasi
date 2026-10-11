import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import Tabs from 'expo-router/js-tabs';
import { Text } from 'react-native';
import { migrate } from '../db/db';
import { colors } from '../lib/theme';

const icon = (glyph: string) => () => <Text style={{ fontSize: 20 }}>{glyph}</Text>;

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="zihin.db" onInit={migrate}>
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
      </Tabs>
    </SQLiteProvider>
  );
}
