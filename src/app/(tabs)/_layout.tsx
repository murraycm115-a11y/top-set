import { NativeTabs } from 'expo-router/native-tabs';
import { C } from '@/ui';
export default function Tabs() {
  return <NativeTabs tintColor={C.work} minimizeBehavior="never">
    <NativeTabs.Trigger name="index"><NativeTabs.Trigger.Icon sf="dumbbell.fill" md="fitness_center" /><NativeTabs.Trigger.Label>Train</NativeTabs.Trigger.Label></NativeTabs.Trigger>
    <NativeTabs.Trigger name="timer"><NativeTabs.Trigger.Icon sf="timer" md="timer" /><NativeTabs.Trigger.Label>Timer</NativeTabs.Trigger.Label></NativeTabs.Trigger>
    <NativeTabs.Trigger name="progress"><NativeTabs.Trigger.Icon sf="chart.xyaxis.line" md="show_chart" /><NativeTabs.Trigger.Label>Progress</NativeTabs.Trigger.Label></NativeTabs.Trigger>
    <NativeTabs.Trigger name="history"><NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" /><NativeTabs.Trigger.Label>History</NativeTabs.Trigger.Label></NativeTabs.Trigger>
    <NativeTabs.Trigger name="programs"><NativeTabs.Trigger.Icon sf="list.bullet.rectangle" md="list_alt" /><NativeTabs.Trigger.Label>Programs</NativeTabs.Trigger.Label></NativeTabs.Trigger>
  </NativeTabs>;
}
