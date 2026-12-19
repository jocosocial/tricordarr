import {createContext, useContext} from 'react';

import type {TodayCardsShown} from '#src/Hooks/Account/useTodayCardShown';

/**
 * Whether each Today card below the banners is showing, and what it needs to render. The Today screen computes it once
 * (useTodayCardsShown) and provides it, so the screen sizes its columns from the same values the cards render from,
 * and each visibility check runs once. Outside the Today screen every card reads as hidden.
 */
export const TodayCardsShownContext = createContext<TodayCardsShown | undefined>(undefined);

/** The Today screen's card visibility, or undefined outside it. */
export const useTodayCardsShownContext = () => useContext(TodayCardsShownContext);
