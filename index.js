/**
 * @format
 */

// Polyfill for crypto.getRandomValues() required by uuid
import 'react-native-get-random-values';
// Before the app's modules load: forms build their schemas as they are imported.
import '#src/Libraries/ValidationMessages';

import {AppRegistry} from 'react-native';

import {installErrorLogging} from '#src/Libraries/Logger/ErrorHandlers';
import {configureValidation} from '#src/Libraries/Network/Validation';
import {holdSplash} from '#src/Libraries/Splash';

// eslint-disable-next-line no-restricted-imports
import App from './App';
// eslint-disable-next-line no-restricted-imports
import {name as appName} from './app.json';

// Before anything renders, or the splash is gone by the time this runs.
holdSplash();

// Log uncaught JS errors and unhandled promise rejections (logging only; RN's handling is unchanged).
installErrorLogging();

// Schema validation of socket messages and API responses (zod) runs without its eval-based JIT.
configureValidation();

AppRegistry.registerComponent(appName, () => App);
