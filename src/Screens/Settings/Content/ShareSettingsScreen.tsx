import React from 'react';

import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {FormView} from '#src/Components/Forms/FormView';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';

/**
 * Content settings for how the Share action behaves.
 */
export const ShareSettingsScreen = () => {
  const {appConfig, updateAppConfig} = useConfig();
  const [shareOpensSheet, setShareOpensSheet] = React.useState(appConfig.userPreferences.shareOpensSheet);

  /**
   * Persists shareOpensSheet and keeps local switch state in sync.
   */
  const handleShareOpensSheet = () => {
    const newShareOpensSheet = !shareOpensSheet;
    updateAppConfig({
      ...appConfig,
      userPreferences: {
        ...appConfig.userPreferences,
        shareOpensSheet: newShareOpensSheet,
      },
    });
    setShareOpensSheet(newShareOpensSheet);
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <FormView>
          <SwitchRow
            testID={'shareOpensSheet-switch'}
            label={'Use Advanced Sharing by Default'}
            onValueChange={handleShareOpensSheet}
            helperText={
              'Tapping any Share button opens the advanced share sheet instead of sharing the link to other apps.'
            }
            value={shareOpensSheet}
          />
        </FormView>
      </ScrollingContentView>
    </AppView>
  );
};
