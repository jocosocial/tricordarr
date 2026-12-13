import {Link, router, useGlobalSearchParams, useLocalSearchParams, usePathname, useSegments} from 'expo-router';
import {useNavigation as useRNNavigation} from '@react-navigation/native';
import {useEffect} from 'react';
import {Pressable, ScrollView, Text, View} from 'react-native';

/**
 * A screen body that prints what the router knows (segments, pathname, params with their runtime types) and offers
 * push buttons so we can see where pushes land.
 */
export const Probe = ({title, links = []}: {title: string; links?: {label: string; href: string}[]}) => {
  const segments = useSegments();
  const pathname = usePathname();
  const local = useLocalSearchParams();
  const global = useGlobalSearchParams();
  useEffect(() => {
    console.log(`[probe] ${title} pathname=${pathname} segments=${segments.join('/')} params=${JSON.stringify(local)} types=${JSON.stringify(Object.fromEntries(Object.entries(local).map(([k, v]) => [k, Array.isArray(v) ? 'array' : typeof v])))} rnNav=${rnNav}`);
  }, [title, pathname, segments, local]);
  // Q9 evidence: does the app's own @react-navigation/native see expo-router's navigators?
  let rnNav = 'ok';
  try {
    const nav = useRNNavigation();
    rnNav = nav ? 'ok:' + typeof nav.getState : 'undefined';
  } catch (e) {
    rnNav = 'throws: ' + String((e as Error).message).slice(0, 60);
  }
  const types = Object.fromEntries(Object.entries(local).map(([k, v]) => [k, typeof v]));
  return (
    <ScrollView contentContainerStyle={{padding: 16, gap: 8}}>
      <Text testID='probe-title' style={{fontSize: 20, fontWeight: '700'}}>
        {title}
      </Text>
      <Text testID='probe-segments'>segments: {JSON.stringify(segments)}</Text>
      <Text testID='probe-pathname'>pathname: {pathname}</Text>
      <Text testID='probe-params'>
        params: {JSON.stringify(local)} types: {JSON.stringify(types)}
      </Text>
      <Text>global: {JSON.stringify(global)}</Text>
      {links.map(l => (
        <Pressable
          key={l.href}
          testID={`push-${l.label}`}
          onPress={() => router.push(l.href as never)}
          style={{padding: 10, backgroundColor: '#ddd', borderRadius: 6}}>
          <Text>push {l.label}</Text>
        </Pressable>
      ))}
      <View>
        <Link href={'/forum/search' as never}>
          <Text>Link /forum/search</Text>
        </Link>
      </View>
    </ScrollView>
  );
};
