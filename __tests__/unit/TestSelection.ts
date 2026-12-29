import {shouldDeselectAfterAction} from '#src/Libraries/Selection';

const selected = [{id: 'a'}, {id: 'b'}] as never[];
const fulfilled: PromiseSettledResult<unknown> = {status: 'fulfilled', value: undefined};
const rejected: PromiseSettledResult<unknown> = {status: 'rejected', reason: new Error('offline')};

describe('shouldDeselectAfterAction', () => {
  it('deselects when every request succeeded', () => {
    expect(shouldDeselectAfterAction(true, [fulfilled, fulfilled], selected, selected)).toBe(true);
  });

  it('deselects after an action that makes no requests', () => {
    expect(shouldDeselectAfterAction(true, [], selected, selected)).toBe(true);
  });

  it('keeps the selection when the setting is off', () => {
    expect(shouldDeselectAfterAction(false, [fulfilled], selected, selected)).toBe(false);
  });

  it('keeps the selection for a retry when any request failed', () => {
    expect(shouldDeselectAfterAction(true, [fulfilled, rejected], selected, selected)).toBe(false);
  });

  it('keeps a selection that changed while the action ran', () => {
    expect(shouldDeselectAfterAction(true, [fulfilled], selected, [...selected])).toBe(false);
  });
});
