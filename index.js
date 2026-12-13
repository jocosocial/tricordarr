/**
 * @format
 * SPIKE entry point (expo-router). Question 8: keep the global error handlers, then hand over to expo-router.
 * The original entry is `git show HEAD:index.js`. expo-router registers the root as "main"; native registers
 * "Tricordarr", so we alias it below instead of touching native code.
 */
import 'react-native-get-random-values';

import {AppRegistry} from 'react-native';

import {installErrorLogging} from '#src/Libraries/Logger/ErrorHandlers';

installErrorLogging();

// Registers the root component as "main" (expo `registerRootComponent`).
import 'expo-router/entry';

// Native (AppDelegate / MainActivity) asks for "Tricordarr"; point it at the same component.
AppRegistry.registerRunnable('Tricordarr', AppRegistry.getRunnable('main'));
