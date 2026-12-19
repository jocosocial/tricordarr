import React from 'react';
import {Text} from 'react-native-paper';

import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';

/**
 * Shown in place of a screen that is only available while experiments are enabled.
 */
export const ExperimentsView = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <PaddedContentView padTop={true}>
          <Text>This feature is experimental and is only available while experiments are enabled.</Text>
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
