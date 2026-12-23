import React from 'react';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {FormView} from '#src/Components/Forms/FormView';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useOobe} from '#src/Context/Contexts/OobeContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppConstants} from '#src/Libraries/AppConstants';
import {AppPaths} from '#src/Libraries/AppPaths';

export const OobeSettingsScreen = () => {
  const {appConfig, updateAppConfig} = useConfig();
  const {oobeCompletedVersion, setOobeCompletedVersion} = useOobe();
  const openPath = useOpenPath();
  const {theme} = useAppTheme();

  async function resetOobeVersion() {
    await setOobeCompletedVersion(0);
  }

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <RowGroup title={'Config'}>
          <DataFieldListItem inline={true} title={'Expected'} description={String(AppConstants.oobeExpectedVersion)} />
          <DataFieldListItem inline={true} title={'Completed'} description={String(oobeCompletedVersion)} />
          <FormView>
            <PrimaryActionButton testID={'reset-button'} buttonText={'Reset'} onPress={resetOobeVersion} />
          </FormView>
        </RowGroup>
        <RowGroup title={'Welcome Card'}>
          <DataFieldListItem inline={true} title={'Dismissed'} description={String(appConfig.dismissWelcomeAboard)} />
          <FormView>
            <PrimaryActionButton
              testID={'reenableWelcomeCard-button'}
              buttonText={'Re-enable Welcome Card'}
              onPress={() => updateAppConfig({dismissWelcomeAboard: false})}
            />
          </FormView>
        </RowGroup>
        <RowGroup title={'Debugging'}>
          <FormView>
            <PrimaryActionButton
              testID={'enterOOBE-button'}
              buttonText={'Enter OOBE'}
              buttonColor={theme.colors.twitarrNeutralButton}
              onPress={() => openPath(AppPaths.oobe())}
            />
          </FormView>
        </RowGroup>
      </ScrollingContentView>
    </AppView>
  );
};
