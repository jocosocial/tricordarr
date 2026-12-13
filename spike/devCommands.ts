import AsyncStorage from '@react-native-async-storage/async-storage';
import {router} from 'expo-router';
import {StackActions} from 'expo-router/react-navigation';

import {setSignedIn} from '#spike/SpikeState';

/**
 * Dev-only command channel so the spike can be driven with `xcrun simctl openurl` / `adb shell am start`:
 *   tricordarr://__signin, __signout, __do?cmd=push|navigate|replace|back|dismissAll&href=/forum/<uuid>
 * Returns true when the URL was a command (the caller then returns `null` so the router stays put).
 */
export const runDevCommand = (path: string): boolean => {
  const m = path.match(/__(signin|signout|do|cold)(?:\?(.*))?$/);
  if (!m) {
    return false;
  }
  const params = new URLSearchParams(m[2] ?? '');
  if (m[1] === 'cold') {
    AsyncStorage.setItem('spike.coldLink', params.get('href') ?? '').catch(() => {});
  } else if (m[1] === 'signin') {
    setSignedIn(true);
  } else if (m[1] === 'signout') {
    setSignedIn(false);
  } else {
    const cmd = params.get('cmd');
    const href = params.get('href') ?? '/';
    setTimeout(() => {
      console.log(`[cmd] ${cmd} ${href}`);
      if (cmd === 'push') router.push(href as never);
      else if (cmd === 'navigate') router.navigate(href as never);
      else if (cmd === 'replace') router.replace(href as never);
      else if (cmd === 'back') router.back();
      else if (cmd === 'tab' || cmd === 'popTop') {
        // Tab-level semantics through the tab navigator itself, as NavRail / useOpenDestination do today.
        const {state, emitter, navigateToTab} = (globalThis as any).__tabBar;
        const route = state.routes.find((r: {name: string}) => r.name === href);
        if (cmd === 'tab') {
          const emit = emitter.emit({type: 'tabPress', target: route.key, canPreventDefault: true});
          if (!emit.defaultPrevented) {
            navigateToTab(route.key);
          }
        } else if (route.state?.key) {
          (globalThis as any).__tabBar.rootRef.dispatch({...StackActions.popToTop(), target: route.state.key});
        }
      } else if (cmd === 'dismissAll') router.dismissAll();
      else if (cmd === 'dismissTo') router.dismissTo(href as never);
      else if (cmd === 'popToTop') router.dismissAll();
    }, 0);
  }
  return true;
};
