import {Stack} from 'expo-router/js-stack';

/** One stack per tab group, JS-based (`expo-router/js-stack`), shared by every group via the array directory. */
export const unstable_settings = {};
export default function GroupStack() {
  return <Stack />;
}
