import {Pressable, Text, View} from 'react-native';

import {useSpikeState} from '#spike/SpikeState';

export default function Oobe() {
  const {setSignedIn} = useSpikeState();
  return (
    <View style={{flex: 1, justifyContent: 'center', padding: 24}}>
      <Text testID='oobe-title' style={{fontSize: 24}}>
        OOBE (guard: signed out)
      </Text>
      <Pressable testID='sign-in' onPress={() => setSignedIn(true)} style={{padding: 12, backgroundColor: '#8cf', marginTop: 16}}>
        <Text>Sign in</Text>
      </Pressable>
    </View>
  );
}
