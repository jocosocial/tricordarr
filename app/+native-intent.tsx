/**
 * Rewrites an incoming external URL before the router sees it (Q6). `rewriteLink` is the single rewrite table, which
 * the in-app link opener would call too.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import {runDevCommand} from '#spike/devCommands';
import {rewriteLink} from '#spike/rewriteLink';

/**
 * Shared routes exist in every group, so a cold-start link with no group lands in an arbitrary one (the first by name).
 * For the initial URL only, pin the default group. A warm link keeps the focused tab on its own, so it is left alone.
 */
const withDefaultGroup = (p: string) => (/^\/forum(\/|$)/.test(p) ? `/(home)${p}` : p);

export async function redirectSystemPath({path, initial}: {path: string; initial: boolean}) {
  if (runDevCommand(path)) {
    return null;
  }
  // The dev client's own launch URL also comes through here (a real gotcha): keep it off the route table.
  if (path.includes('expo-development-client')) {
    // Spike only: a stashed link stands in for a cold-start deep link (dev launcher swallows the real one).
    const cold = initial ? await AsyncStorage.getItem('spike.coldLink').catch(() => null) : null;
    if (cold) {
      await AsyncStorage.removeItem('spike.coldLink');
      return withDefaultGroup(rewriteLink(cold));
    }
    return '/';
  }
  const out = rewriteLink(path);
  console.log(`[native-intent] ${path} -> ${out}`);
  return out;
}
