import React from 'react';

import {LogListItem} from '#src/Components/Lists/Items/Settings/LogListItem';
import {useDownloadSheet} from '#src/Context/Contexts/DownloadSheetContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {type LogEntry, LogLevel} from '#src/Libraries/Logger/types';

interface LogEntryListItemProps {
  entry: LogEntry;
}

const getLevelColor = (level: LogLevel, theme: ReturnType<typeof useAppTheme>['theme']) => {
  switch (level) {
    case LogLevel.ERROR:
      return theme.colors.twitarrNegativeButton;
    case LogLevel.WARN:
      return theme.colors.twitarrYellow;
    default:
      return undefined;
  }
};

/**
 * A row in the app log viewer: the entry's time, level and tag, tinted by level. Long press shares the raw entry.
 */
export const LogEntryListItem = ({entry}: LogEntryListItemProps) => {
  const {theme} = useAppTheme();
  const {openDownloadSheet} = useDownloadSheet();

  const handleLongPress = () => {
    openDownloadSheet({
      title: 'Share Log Entry',
      mimeType: 'text/plain',
      contents: entry.raw,
      mode: 'text',
    });
  };

  return (
    <LogListItem
      title={`${entry.timestamp.toLocaleString()} · ${entry.level.toUpperCase()} · ${entry.tag}`}
      description={entry.message}
      titleColor={getLevelColor(entry.level, theme)}
      onLongPress={handleLongPress}
    />
  );
};
