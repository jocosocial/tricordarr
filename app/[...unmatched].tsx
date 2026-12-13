import {usePathname} from 'expo-router';
import {Text, View} from 'react-native';

/** Placeholder for SiteUILinkScreen: anything no native route claims. */
export default function Unmatched() {
  const pathname = usePathname();
  return (
    <View style={{flex: 1, justifyContent: 'center', padding: 24}}>
      <Text testID='unmatched-title'>SiteUI web view placeholder</Text>
      <Text testID='unmatched-path'>path: {pathname}</Text>
    </View>
  );
}
