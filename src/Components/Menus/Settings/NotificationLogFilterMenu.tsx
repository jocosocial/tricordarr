import React from 'react';
import {Divider} from 'react-native-paper';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {FilterMenuAnchor} from '#src/Components/Menus/FilterMenuAnchor';
import {SelectableMenuItem} from '#src/Components/Menus/Items/SelectableMenuItem';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import type {NotificationLogStatusFilter} from '#src/Libraries/NotificationLog/merging';

export type NotificationLogTimeFilter = 'all' | '1h' | '24h';

interface NotificationLogTypeOption {
  value: string;
  label: string;
}

interface NotificationLogFilterMenuProps {
  typeFilter?: string;
  setTypeFilter: (value: string | undefined) => void;
  timeFilter: NotificationLogTimeFilter;
  setTimeFilter: (value: NotificationLogTimeFilter) => void;
  /** Only rows with this status; undefined shows everything. */
  statusFilter?: NotificationLogStatusFilter;
  setStatusFilter: (value: NotificationLogStatusFilter | undefined) => void;
  /** Type options actually present in the loaded entries, sorted by display label. */
  typeOptions: NotificationLogTypeOption[];
}

const timeOptions: {value: Exclude<NotificationLogTimeFilter, 'all'>; label: string}[] = [
  {value: '1h', label: 'Last Hour'},
  {value: '24h', label: 'Last 24 Hours'},
];

const statusOptions: {value: NotificationLogStatusFilter; label: string}[] = [
  {value: 'missed', label: 'Missed by This Device'},
  {value: 'notOnServer', label: 'Not on Server'},
];

/**
 * Header filter menu for NotificationLogScreen. The type filter's options are derived from
 * whatever types are actually present in the loaded log (passed in as `typeOptions`), since
 * hardcoding all ~20 NotificationTypeData values would make the menu unusable.
 *
 * There is no explicit "All Types" / "All Time" row: no filter selected already means "all",
 * so an "all" entry would just be a confusing second way to say the same thing. Long-pressing
 * the anchor clears back to that state.
 */
export const NotificationLogFilterMenu = ({
  typeFilter,
  setTypeFilter,
  timeFilter,
  setTimeFilter,
  statusFilter,
  setStatusFilter,
  typeOptions,
}: NotificationLogFilterMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();

  const clearFilters = () => {
    setTypeFilter(undefined);
    setTimeFilter('all');
    setStatusFilter(undefined);
  };

  const handleTypeSelection = (value: string) => {
    setTypeFilter(value === typeFilter ? undefined : value);
    closeMenu();
  };

  const handleTimeSelection = (value: Exclude<NotificationLogTimeFilter, 'all'>) => {
    setTimeFilter(value === timeFilter ? 'all' : value);
    closeMenu();
  };

  const handleStatusSelection = (value: NotificationLogStatusFilter) => {
    setStatusFilter(value === statusFilter ? undefined : value);
    closeMenu();
  };

  const anyActiveFilter = typeFilter !== undefined || timeFilter !== 'all' || statusFilter !== undefined;

  const menuAnchor = <FilterMenuAnchor active={anyActiveFilter} onPress={openMenu} onLongPress={clearFilters} />;

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={menuAnchor}>
      {typeOptions.map(option => (
        <SelectableMenuItem
          key={option.value}
          title={option.label}
          selected={typeFilter === option.value}
          onPress={() => handleTypeSelection(option.value)}
        />
      ))}
      <Divider bold={true} />
      {timeOptions.map(option => (
        <SelectableMenuItem
          key={option.value}
          title={option.label}
          selected={timeFilter === option.value}
          onPress={() => handleTimeSelection(option.value)}
        />
      ))}
      <Divider bold={true} />
      {statusOptions.map(option => (
        <SelectableMenuItem
          key={option.value}
          title={option.label}
          selected={statusFilter === option.value}
          onPress={() => handleStatusSelection(option.value)}
        />
      ))}
    </AppMenu>
  );
};
