import React from 'react';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {FilterMenuAnchor} from '#src/Components/Menus/FilterMenuAnchor';
import {SelectableMenuItem} from '#src/Components/Menus/Items/SelectableMenuItem';
import type {AuditEventType} from '#src/Enums/AuditEventType';
import {AuditEventTypeHelpers} from '#src/Helpers/Enums/AuditEventTypeHelpers';
import {useMenu} from '#src/Hooks/Menu/useMenu';

interface AuditLogFilterMenuProps {
  eventType?: AuditEventType;
  onEventTypeChange: (eventType: AuditEventType | undefined) => void;
}

/**
 * Header filter for the audit log: pick one event type to show. Picking the selected type again, or
 * long-pressing the anchor, shows every type.
 */
export const AuditLogFilterMenu = ({eventType, onEventTypeChange}: AuditLogFilterMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();

  const menuAnchor = (
    <FilterMenuAnchor active={!!eventType} onPress={openMenu} onLongPress={() => onEventTypeChange(undefined)} />
  );

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={menuAnchor}>
      {AuditEventTypeHelpers.all.map(type => (
        <SelectableMenuItem
          key={type}
          title={AuditEventTypeHelpers.getLabel(type)}
          selected={type === eventType}
          onPress={() => {
            onEventTypeChange(type === eventType ? undefined : type);
            closeMenu();
          }}
        />
      ))}
    </AppMenu>
  );
};
