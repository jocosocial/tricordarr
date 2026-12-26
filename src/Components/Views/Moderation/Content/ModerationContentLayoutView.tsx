import React, {type ReactNode} from 'react';
import {View} from 'react-native';

import {ColumnsView} from '#src/Components/Views/Content/ColumnsView';
import {usePageSpace} from '#src/Hooks/Layout/usePageSpace';

interface ModerationContentLayoutViewProps {
  /** Spans the top of the page in either layout, such as a profile that arranges itself by its own width. */
  header?: ReactNode;
  /** What is being moderated: the Content group. */
  content: ReactNode;
  /** What a moderator can do to it: visibility and state, a user's access, or a song's clips. */
  actions?: ReactNode;
  /** More about what it is: its edit history, participants or alternate accounts. */
  history?: ReactNode;
  /** The reports against it. */
  reports?: ReactNode;
  /** Its author, and links to more of their content. */
  author?: ReactNode;
}

/**
 * The sections of a moderate screen, laid out for the room the page has. With room for columns they are in two equal
 * ones: what the content is (content, history, author) on the left and what to do about it (reports, then actions) on
 * the right. Otherwise one column in the order a phone has always shown them: content, actions, history, reports,
 * author. Every moderate screen goes through this, so they all split the same way.
 */
export const ModerationContentLayoutView = ({
  header,
  content,
  actions,
  history,
  reports,
  author,
}: ModerationContentLayoutViewProps) => {
  const {pageSpace, onLayout} = usePageSpace();
  const about = (
    <>
      {content}
      {history}
      {author}
    </>
  );
  const decide = (
    <>
      {reports}
      {actions}
    </>
  );

  return (
    <View onLayout={onLayout}>
      {header}
      {pageSpace === 'columns' ? (
        <ColumnsView preset={'equal'} columns={[about, decide]} />
      ) : (
        <>
          {content}
          {actions}
          {history}
          {reports}
          {author}
        </>
      )}
    </View>
  );
};
