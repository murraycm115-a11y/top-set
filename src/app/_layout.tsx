import { Archivo_500Medium } from '@expo-google-fonts/archivo/500Medium';
import { Archivo_700Bold } from '@expo-google-fonts/archivo/700Bold';
import { SofiaSansExtraCondensed_800ExtraBold } from '@expo-google-fonts/sofia-sans-extra-condensed/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as Splash from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { boot, status, useData } from '@/lib/store';
import { bootTimers, whenRunEnds } from '@/lib/timers';
import { bootLive } from '@/lib/live';
import { finishRun } from '@/lib/workout';
import { C, DoneBar, Sheets, T } from '@/ui';
import { View } from 'react-native';

Splash.preventAutoHideAsync().catch(() => {});
whenRunEnds(finishRun);
let started = false;

export default function Root() {
  const [fonts, err] = useFonts({ Archivo_500Medium, Archivo_700Bold, SofiaSansExtraCondensed_800ExtraBold });
  useData();
  useEffect(() => { if (started) return; started = true; boot().then(bootTimers).then(bootLive); }, []);
  const ok = (fonts || err) && (status.loaded || status.error);
  useEffect(() => { if (ok) Splash.hideAsync().catch(() => {}); }, [ok]);
  if (!ok) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return <View style={{ flex: 1, backgroundColor: C.bg }}>
    <StatusBar style="light" />
    {!!status.error && <View style={{ backgroundColor: C.bad, paddingTop: 56, padding: 14 }}><T b c={C.ink}>{status.error}</T></View>}
    <Stack screenOptions={{ headerStyle: { backgroundColor: C.bg }, headerTintColor: C.text, headerShadowVisible: false, headerTitleStyle: { fontFamily: 'Archivo_700Bold' }, headerBackButtonDisplayMode: 'minimal', contentStyle: { backgroundColor: C.bg } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Top Set' }} />
      <Stack.Screen name="run" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
    </Stack>
    <Sheets /><DoneBar />
  </View>;
}
