import React, {useState} from 'react';

import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {FormView} from '#src/Components/Forms/FormView';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';

export const AppearanceSettingsScreen = () => {
  const {appConfig, updateAppConfig} = useConfig();
  const [useSystemTheme, setUseSystemTheme] = useState(appConfig.accessibility.useSystemTheme);
  const [darkMode, setDarkMode] = useState(appConfig.accessibility.darkMode);
  const [reverseSwipeOrientation, setReverseSwipeOrientation] = React.useState(
    appConfig.userPreferences.reverseSwipeOrientation,
  );
  const [showScrollButton, setShowScrollButton] = useState(appConfig.userPreferences.showScrollButton);

  const toggleSystemTheme = () => {
    const newValue = !appConfig.accessibility.useSystemTheme;
    updateAppConfig({
      ...appConfig,
      accessibility: {
        ...appConfig.accessibility,
        useSystemTheme: newValue,
      },
    });
    setUseSystemTheme(newValue);
  };

  const toggleDarkMode = () => {
    const newValue = !appConfig.accessibility.darkMode;
    updateAppConfig({
      ...appConfig,
      accessibility: {
        ...appConfig.accessibility,
        darkMode: newValue,
      },
    });
    setDarkMode(newValue);
  };

  const handleOrientation = () => {
    updateAppConfig({
      ...appConfig,
      userPreferences: {
        ...appConfig.userPreferences,
        reverseSwipeOrientation: !reverseSwipeOrientation,
      },
    });
    setReverseSwipeOrientation(!reverseSwipeOrientation);
  };

  const handleShowScrollButton = () => {
    const newValue = !showScrollButton;
    updateAppConfig({
      ...appConfig,
      userPreferences: {
        ...appConfig.userPreferences,
        showScrollButton: newValue,
      },
    });
    setShowScrollButton(newValue);
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <ListSection>
          <ListSubheader>Theme</ListSubheader>
        </ListSection>
        <FormView>
          <SwitchRow
            testID={'useSystemTheme-switch'}
            label={'Use System Theme'}
            onValueChange={toggleSystemTheme}
            value={useSystemTheme}
            helperText={'Match your devices color scheme automatically.'}
          />
          <SwitchRow
            testID={'darkMode-switch'}
            label={'Dark Mode'}
            onValueChange={toggleDarkMode}
            value={darkMode}
            helperText={'White or light text on black or dark background.'}
            disabled={useSystemTheme}
          />
        </FormView>
        <ListSection>
          <ListSubheader>Lists</ListSubheader>
        </ListSection>
        <FormView>
          <SwitchRow
            testID={'reverseSwipeOrientation-switch'}
            label={'Reverse Swipe Orientation'}
            onValueChange={handleOrientation}
            helperText={
              'Switches the orientation of certain horizontal swipe gestures and UI components. Could be useful if you are left-handed.'
            }
            value={reverseSwipeOrientation}
          />
          <SwitchRow
            testID={'showScrollButton-switch'}
            label={'Show Scroll Buttons'}
            onValueChange={handleShowScrollButton}
            value={showScrollButton}
            helperText={'Show buttons to scroll to the top or bottom of long lists.'}
          />
        </FormView>
      </ScrollingContentView>
    </AppView>
  );
};
