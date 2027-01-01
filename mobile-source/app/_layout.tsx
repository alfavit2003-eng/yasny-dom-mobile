import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function Layout() {
  return (
    <>
      <StatusBar style="dark" backgroundColor="#F5F8F5" />
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />
    </>
  );
}
