import {createContext, useContext} from 'react';
import type {ViewInstance} from 'react-native';

/** Scrolls the enclosing scroll view so that `view`, somewhere inside it, is near the top. */
export type ScrollToView = (view: ViewInstance) => void;

/** Provided by `ScrollingContentView`. Outside one, it does nothing. */
export const ScrollToViewContext = createContext<ScrollToView>(() => {});

export const useScrollToView = () => useContext(ScrollToViewContext);
