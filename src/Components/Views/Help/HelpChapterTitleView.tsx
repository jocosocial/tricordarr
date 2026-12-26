import React, {type PropsWithChildren} from 'react';

import {RowGroup} from '#src/Components/Lists/RowGroup';

interface HelpChapterTitleViewProps extends PropsWithChildren {
  title: string;
}

/**
 * Help Chapters are broad chunks of content. A chapter is a group of rows like the ones in Settings: its title above an
 * outlined box, with each topic or link inside it as a row. Topics must be children of the chapter to be in the box.
 */
export const HelpChapterTitleView = ({title, children}: HelpChapterTitleViewProps) => {
  return <RowGroup title={title}>{children}</RowGroup>;
};
