const path = require('path');

const {mergeConfig} = require('@react-native/metro-config');
const {getDefaultConfig} = require('expo/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('metro-config').MetroConfig}
 */
const config = {
  resolver: {
    alias: {
      '#src': path.resolve(__dirname, 'src'),
      '#assets': path.resolve(__dirname, 'assets'),
      '#specs': path.resolve(__dirname, 'specs'),
      '#spike': path.resolve(__dirname, 'spike'),
    },
    // SPIKE (Q9): expo-router 58 vendors its own React Navigation, so the app's `@react-navigation/*` hooks see no
    // navigation context. Redirect them to the vendored copy.
    resolveRequest: (context, moduleName, platform) => {
      const m = moduleName.match(/^@react-navigation\/(native|stack|bottom-tabs|elements|core|routers|native-stack)$/);
      if (m && !context.originModulePath.includes('node_modules/expo-router')) {
        return context.resolveRequest(context, `expo-router/build/react-navigation/${m[1]}`, platform);
      }
      return context.resolveRequest(context, moduleName, platform);
    },
    // https://github.com/vonovak/react-navigation-header-buttons/blob/master/INSTALL.md
    unstable_enablePackageExports: true,
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
