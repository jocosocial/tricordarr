import React, {useState} from 'react';

import {SliderRow} from '#src/Components/Forms/Fields/SliderRow';
import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {FormSection} from '#src/Components/Forms/FormSection';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {TextScalePreviewView} from '#src/Components/Views/Settings/TextScalePreviewView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {
  formatTextScale,
  indexToTextScale,
  resolveTextScale,
  TEXT_SCALE_STOPS,
  textScaleToIndex,
} from '#src/Libraries/TextScale';

export const AppearanceSettingsScreen = () => {
  const {appConfig, updateAppConfig} = useConfig();
  const [useSystemTheme, setUseSystemTheme] = useState(appConfig.accessibility.useSystemTheme);
  const [darkMode, setDarkMode] = useState(appConfig.accessibility.darkMode);
  const [reverseSwipeOrientation, setReverseSwipeOrientation] = React.useState(
    appConfig.userPreferences.reverseSwipeOrientation,
  );
  const [showScrollButton, setShowScrollButton] = useState(appConfig.userPreferences.showScrollButton);
  const [showSwipeGrip, setShowSwipeGrip] = useState(appConfig.userPreferences.showSwipeGrip);
  const [deselectOnAction, setDeselectOnAction] = useState(appConfig.userPreferences.deselectOnAction);
  // The slider's position while dragging. The app changes only when it is released, so the preview shows the result.
  const [textScaleIndex, setTextScaleIndex] = useState(
    textScaleToIndex(resolveTextScale(appConfig.accessibility.textScale)),
  );

  /** Saves the text size when the slider is released. */
  const handleTextScaleComplete = (value: number) => {
    updateAppConfig({accessibility: {textScale: indexToTextScale(value)}});
  };

  const toggleSystemTheme = () => {
    const newValue = !appConfig.accessibility.useSystemTheme;
    updateAppConfig({
      accessibility: {
        useSystemTheme: newValue,
      },
    });
    setUseSystemTheme(newValue);
  };

  const toggleDarkMode = () => {
    const newValue = !appConfig.accessibility.darkMode;
    updateAppConfig({
      accessibility: {
        darkMode: newValue,
      },
    });
    setDarkMode(newValue);
  };

  const handleOrientation = () => {
    updateAppConfig({
      userPreferences: {
        reverseSwipeOrientation: !reverseSwipeOrientation,
      },
    });
    setReverseSwipeOrientation(!reverseSwipeOrientation);
  };

  const handleShowScrollButton = () => {
    const newValue = !showScrollButton;
    updateAppConfig({
      userPreferences: {
        showScrollButton: newValue,
      },
    });
    setShowScrollButton(newValue);
  };

  const handleShowSwipeGrip = () => {
    const newValue = !showSwipeGrip;
    updateAppConfig({
      userPreferences: {
        showSwipeGrip: newValue,
      },
    });
    setShowSwipeGrip(newValue);
  };

  const handleDeselectOnAction = () => {
    const newValue = !deselectOnAction;
    updateAppConfig({
      userPreferences: {
        deselectOnAction: newValue,
      },
    });
    setDeselectOnAction(newValue);
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <FormSection title={'Theme'}>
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
        </FormSection>
        <FormSection title={'Text'}>
          <SliderRow
            testID={'textScale-slider'}
            label={'Text Size'}
            value={textScaleIndex}
            minimumValue={0}
            maximumValue={TEXT_SCALE_STOPS.length - 1}
            step={1}
            formatValue={value => formatTextScale(indexToTextScale(value))}
            onValueChange={setTextScaleIndex}
            onSlidingComplete={handleTextScaleComplete}
            helperText={"Default follows your device's text size. Other sizes replace it."}
          />
          <TextScalePreviewView scale={indexToTextScale(textScaleIndex)} />
        </FormSection>
        <FormSection title={'Lists'}>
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
            testID={'showSwipeGrip-switch'}
            label={'Show Swipe Grips'}
            onValueChange={handleShowSwipeGrip}
            value={showSwipeGrip}
            helperText={'Show a grip on the edges of list items that can be swiped.'}
          />
          <SwitchRow
            testID={'showScrollButton-switch'}
            label={'Show Scroll Buttons'}
            onValueChange={handleShowScrollButton}
            value={showScrollButton}
            helperText={'Show buttons to scroll to the top or bottom of long lists.'}
          />
          <SwitchRow
            testID={'deselectOnAction-switch'}
            label={'Deselect on Action'}
            onValueChange={handleDeselectOnAction}
            value={deselectOnAction}
            helperText={'Clear the selection after performing an action on the selected list items.'}
          />
        </FormSection>
      </ScrollingContentView>
    </AppView>
  );
};
