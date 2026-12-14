import type {StackScreenProps} from '@react-navigation/stack';
import pluralize from 'pluralize';
import React from 'react';

import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {FezType} from '#src/Enums/FezType';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {MainStackComponents, MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {useBoardgameQuery} from '#src/Queries/Boardgames/BoardgameQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {MaintenanceModeScreen} from '#src/Screens/Checkpoint/MaintenanceModeScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {LfgCreateScreenBase} from '#src/Screens/LFG/LfgCreateScreenBase';
import type {BoardgameData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<MainStackParamList, typeof MainStackComponents.boardgameCreateLfgScreen>;

/**
 * Pure write action (creates an LFG under the current user), so this stays behind
 * LoggedInScreen even though the rest of Boardgames is viewable while logged out.
 */
export const BoardgameCreateLfgScreen = (props: Props) => {
  return (
    <MaintenanceModeScreen>
      <LoggedInScreen>
        <PreRegistrationScreen helpScreen={CommonStackComponents.boardgameHelpScreen}>
          <DisabledFeatureScreen
            feature={SwiftarrFeature.gameslist}
            urlPath={`/boardgames/${props.route.params.boardgameID}/createfez`}>
            <BoardgameCreateLfgScreenInner {...props} />
          </DisabledFeatureScreen>
        </PreRegistrationScreen>
      </LoggedInScreen>
    </MaintenanceModeScreen>
  );
};

/**
 * Loads the game by ID, so the screen can open from a link as well as from another screen, and renders the form.
 */
const BoardgameCreateLfgScreenInner = ({route}: Props) => {
  const {data, error, refetch} = useBoardgameQuery({boardgameID: route.params.boardgameID});
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load this game.'}>
      {boardgame => <BoardgameCreateLfgForm boardgame={boardgame} />}
    </LoadGateView>
  );
};

const BoardgameCreateLfgForm = ({boardgame}: {boardgame: BoardgameData}) => {
  const description = `Play a board game! We'll be playing "${
    boardgame.gameName
  }".\n\nRemember, LFG is not a game reservation service. The game library has ${
    boardgame.numCopies
  } ${pluralize('copy', boardgame.numCopies)} of this game.`;
  return (
    <LfgCreateScreenBase
      title={`Play ${boardgame.gameName}`}
      info={description}
      fezType={FezType.gaming}
      location={'Dining Room, Deck 3 Aft'}
      duration={boardgame.avgPlayingTime}
      minCapacity={boardgame.minPlayers}
      maxCapacity={boardgame.maxPlayers}
    />
  );
};
