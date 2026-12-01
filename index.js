/**
 * @format
 */

// Polyfill for crypto.getRandomValues() required by uuid
import 'react-native-get-random-values';

import {AppRegistry} from 'react-native';

import {installErrorLogging} from '#src/Libraries/Logger/ErrorHandlers';

// eslint-disable-next-line no-restricted-imports
import App from './App';
// eslint-disable-next-line no-restricted-imports
import {name as appName} from './app.json';

// Log uncaught JS errors and unhandled promise rejections (logging only; RN's handling is unchanged).
installErrorLogging();

AppRegistry.registerComponent(appName, () => App);
