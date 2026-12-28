import {FezType} from '#src/Enums/FezType';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {FEZ_CHAT_SCREENS} from '#src/Hooks/Fez/useIsFezChatOpen';
import {AppPaths} from '#src/Libraries/AppPaths';
import {planPath} from '#src/Libraries/OpenPath';

jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));

const FEZ_ID = 'A442F3ED-39CE-42DC-AF50-07F5D6BD1557';

describe('FEZ_CHAT_SCREENS', () => {
  const chatTypes = Object.values(FezType).filter(type => type !== FezType.personalEvent);

  it.each(chatTypes)('has the screen that a chat of type %s opens', type => {
    const plan = planPath(AppPaths.fezChat(FEZ_ID, type), [...FEZ_CHAT_SCREENS], {});
    expect(plan).toMatchObject({kind: 'stack', params: {fezID: FEZ_ID}});
    expect(FEZ_CHAT_SCREENS).toContain(plan.kind === 'stack' ? plan.screen : undefined);
  });

  it('covers LFGs', () => {
    expect(chatTypes.some(FezTypeHelpers.isLFGType)).toBe(true);
  });
});
