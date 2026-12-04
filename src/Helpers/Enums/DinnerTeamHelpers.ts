import {DinnerTeam} from '#src/Enums/DinnerTeam';

/**
 * User-facing name for a dinner team. 'None' when unset.
 */
const getLabel = (team?: DinnerTeam) => {
  switch (team) {
    case DinnerTeam.red:
      return 'Red Team';
    case DinnerTeam.gold:
      return 'Gold Team';
    case DinnerTeam.sro:
      return 'Club SRO';
    default:
      return 'None';
  }
};

/**
 * Display helpers for dinner teams.
 */
export const DinnerTeamHelpers = {
  getLabel,
} as const;
