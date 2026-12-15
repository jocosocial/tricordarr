import {AuditEventType} from '#src/Enums/AuditEventType';
import {AuditEventTypeHelpers} from '#src/Helpers/Enums/AuditEventTypeHelpers';

describe('AuditEventTypeHelpers', () => {
  it('lists every event type exactly once', () => {
    expect([...AuditEventTypeHelpers.all].sort()).toEqual(Object.values(AuditEventType).sort());
  });

  it('labels every event type', () => {
    for (const eventType of AuditEventTypeHelpers.all) {
      expect(AuditEventTypeHelpers.getLabel(eventType).length).toBeGreaterThan(0);
    }
  });
});
