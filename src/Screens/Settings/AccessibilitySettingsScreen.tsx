import {Formik} from 'formik';
import React, {useState} from 'react';

import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {FormView} from '#src/Components/Forms/FormView';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';

export const AccessibilitySettingsScreen = () => {
  const {commonStyles} = useStyles();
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
        <Formik initialValues={{}} onSubmit={() => {}}>
          <FormView>
            <BooleanField
              name={'useSystemTheme'}
              testID={'useSystemTheme-switch'}
              label={'Use System Theme'}
              onPress={toggleSystemTheme}
              value={useSystemTheme}
              helperText={'Match your devices color scheme automatically.'}
              style={commonStyles.paddingHorizontalSmall}
            />
            <BooleanField
              name={'darkMode'}
              testID={'darkMode-switch'}
              label={'Dark Mode'}
              onPress={toggleDarkMode}
              value={darkMode}
              helperText={'White or light text on black or dark background.'}
              disabled={useSystemTheme}
              style={commonStyles.paddingHorizontalSmall}
            />
          </FormView>
        </Formik>
        <ListSection>
          <ListSubheader>Lists</ListSubheader>
        </ListSection>
        <Formik initialValues={{}} onSubmit={() => {}}>
          <FormView>
            <BooleanField
              name={'reverseSwipeOrientation'}
              testID={'reverseSwipeOrientation-switch'}
              label={'Reverse Swipe Orientation'}
              onPress={handleOrientation}
              style={commonStyles.paddingHorizontalSmall}
              helperText={
                'Switches the orientation of certain horizontal swipe gestures and UI components. Could be useful if you are left-handed.'
              }
              value={reverseSwipeOrientation}
            />
            <BooleanField
              name={'showScrollButton'}
              testID={'showScrollButton-switch'}
              label={'Show scroll button'}
              onPress={handleShowScrollButton}
              value={showScrollButton}
              helperText={'Show a button to scroll to top or bottom in long lists.'}
              style={commonStyles.paddingHorizontalSmall}
            />
          </FormView>
        </Formik>
      </ScrollingContentView>
    </AppView>
  );
};
