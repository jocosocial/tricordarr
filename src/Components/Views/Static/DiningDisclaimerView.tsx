import React from 'react';
import {Text} from 'react-native-paper';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {DINING_DISCLAIMERS} from '#src/Libraries/Dining/Disclaimers';

interface DiningDisclaimerViewProps {
  onAcknowledge: () => void;
}

/**
 * The checkpoint shown the first time someone opens the dining menus: what the information is and where it comes from,
 * and a button that accepts it.
 */
export const DiningDisclaimerView = ({onAcknowledge}: DiningDisclaimerViewProps) => {
  const {commonStyles} = useStyles();

  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <ListTitleView title={'Before You Continue'} />
        <PaddedContentView padTop={true}>
          <Text style={commonStyles.marginBottom}>Please read and acknowledge the following to view the menus.</Text>
          {DINING_DISCLAIMERS.map(disclaimer => (
            <Text key={disclaimer} style={commonStyles.marginBottom}>
              {'\u2022  '}
              {disclaimer}
            </Text>
          ))}
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'diningDisclaimerAcknowledge-button'}
            buttonText={'I Understand'}
            onPress={onAcknowledge}
          />
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
