import {Stack} from 'expo-router/js-stack';

import {SpikeStateProvider, useSpikeState} from '#spike/SpikeState';

export const unstable_settings = {anchor: '(tabs)'};

const Guarded = () => {
  const {signedIn, loaded} = useSpikeState();
  // Hold the navigator until the persisted session is read, or a cold-start link would hit the wrong guard.
  if (!loaded) {
    return null;
  }
  return (
    <Stack screenOptions={{headerShown: false}}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name='(tabs)' />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name='oobe' />
      </Stack.Protected>
    </Stack>
  );
};

/** Root layout: a root Stack with an OOBE vs signed-in guard (Q1/Q9). */
export default function RootLayout() {
  return (
    <SpikeStateProvider>
      <Guarded />
    </SpikeStateProvider>
  );
}
