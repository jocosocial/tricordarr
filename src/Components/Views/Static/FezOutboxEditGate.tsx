import React, {type ReactNode} from 'react';
import {Text} from 'react-native-paper';

import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useFezOutboxEdit} from '#src/Hooks/Fez/useFezOutbox';
import type {FezCreateOutboxItem} from '#src/Libraries/Outbox/OutboxSchema';

interface FezOutboxEditGateProps {
  /** The `outboxID` route param: the unsent item to reopen. */
  outboxID: string;
  /** Renders the create form once the item is in hand. */
  children: (item: FezCreateOutboxItem) => ReactNode;
}

/**
 * Reopens a chat (Seamail, LFG or private event) that was queued or drafted and never sent. The item is read
 * from the outbox on this device, so the form opens without the server. Explains itself in place of the form
 * when the item is gone or cannot be changed.
 */
export const FezOutboxEditGate = ({outboxID, children}: FezOutboxEditGateProps) => {
  const edit = useFezOutboxEdit(outboxID);

  if (edit.status === 'ready') {
    return <>{children(edit.item)}</>;
  }
  if (edit.status === 'loading') {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }
  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <PaddedContentView padTop={true}>
          <Text>
            {edit.status === 'missing'
              ? 'This is no longer waiting. It was sent or discarded.'
              : 'This is being sent and cannot be changed until the server answers. Once it is sent you can edit it the usual way.'}
          </Text>
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
