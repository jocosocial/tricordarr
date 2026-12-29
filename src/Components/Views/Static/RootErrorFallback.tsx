import React, {useEffect} from 'react';
import {Button, StyleSheet, Text, View} from 'react-native';

import {hideSplash} from '#src/Libraries/Splash';

interface RootErrorFallbackProps {
  error: Error;
  resetError: () => void;
}

/**
 * Last-resort fallback for the outermost error boundary, shown when a provider above the themed
 * CriticalErrorView fails. Deliberately uses only plain React Native components with hard-coded
 * styles, since the theme, styles, session and Paper may be the thing that broke.
 */
export const RootErrorFallback = (props: RootErrorFallbackProps) => {
  // An error during startup leaves no navigator to do this.
  useEffect(hideSplash, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Something went wrong</Text>
      <Text style={styles.message}>{props.error.message}</Text>
      <Button title={'Reload'} onPress={props.resetError} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 12,
  },
  message: {
    fontSize: 14,
    color: '#333333',
    textAlign: 'center',
    marginBottom: 24,
  },
});
