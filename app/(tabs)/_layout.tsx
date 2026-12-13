import {Tabs, useNavigationContainerRef, usePathname} from 'expo-router';
import {useEffect} from 'react';
import {Pressable, Text, View} from 'react-native';

const MAIN: string[] = ["home","forums","seamail","lfg","schedule"];
const DESTS: string[] = ["photostream","directory","favorites","performers","quartermaster","microkaraoke","boardgames","karaoke","dailyThemes","hunts","map","time","faq","codeOfConduct","help","eventFeedback","performerSelf","shutternauts","regCodes","huntManage","communitySupport","moderator","admin","settings","profile"];

/** The app's own bottom bar: draws only the five main tabs; focused destination highlights nothing. */
// NOTE (Q5): expo-router 58's tabBar props are {state, descriptors, emitter, navigateToTab, insets}: there is no
// `navigation` prop as in React Navigation 7's BottomTabBarProps.
const AppTabBar = ({state, emitter, navigateToTab}: any) => {
  const pathname = usePathname();
  const rootRef = useNavigationContainerRef();
  const focusedName = state.routes[state.index]?.name;
  // Evidence logging: focused tab plus each mounted tab's stack depth/route names (the Destinations.ts questions).
  const summary = JSON.stringify({
    focused: focusedName,
    mounted: state.routes
      .filter(r => (r as any).state)
      .map(r => `${r.name}:[${((r as any).state.routes as {name: string; params?: any}[]).map(x => x.name + (x.params?.forumID ? '=' + String(x.params.forumID).slice(0, 4) : '')).join(' > ')}]`),
  });
  // Expose the real tab navigation to the dev command channel (stands in for TabBarPropsContext).
  (globalThis as any).__tabBar = {state, emitter, navigateToTab, rootRef};
  useEffect(() => {
    console.log('[tabs-state] ' + summary);
  }, [summary]);
  return (
    <View testID='tabbar' style={{paddingBottom: 24, paddingTop: 8, backgroundColor: '#eee'}}>
      <Text testID='tabbar-state' style={{fontSize: 10}}>
        focused={focusedName} path={pathname} routes={state.routes.length}
      </Text>
      <View style={{flexDirection: 'row'}}>
        {state.routes
          .map((route, index) => ({route, index}))
          .filter(({route}) => MAIN.some(m => route.name === `(${m})`))
          .map(({route, index}) => (
            <Pressable
              key={route.key}
              testID={`tab-${route.name}`}
              style={{flex: 1, alignItems: 'center'}}
              onPress={() => {
                const event = emitter.emit({type: 'tabPress', target: route.key, canPreventDefault: true});
                if (!event.defaultPrevented) {
                  navigateToTab(route.key);
                }
              }}>
              <Text style={{fontWeight: state.index === index ? '800' : '400'}}>{route.name}</Text>
            </Pressable>
          ))}
      </View>
    </View>
  );
};

export const unstable_settings = {anchor: '(home)'};

/** Tabs with a custom bar. Destination groups are registered with `href: null` (hidden). */
export default function TabsLayout() {
  return (
    <Tabs tabBar={props => <AppTabBar {...props} />} screenOptions={{headerShown: false}} backBehavior='firstRoute'>
      {MAIN.map(m => (
        <Tabs.Screen key={m} name={`(${m})`} />
      ))}
      {DESTS.map(d => (
        <Tabs.Screen key={d} name={`(${d})`} options={{href: null}} />
      ))}
    </Tabs>
  );
}
