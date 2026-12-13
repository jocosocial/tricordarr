import {Stack} from 'expo-router/js-stack';

/** The one JS stack layout every group re-exports (a group's own `_layout.tsx` adds only its `anchor`). */
export default function GroupStack() {
  return <Stack />;
}
