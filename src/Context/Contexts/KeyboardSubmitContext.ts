import {createContext} from 'react';

import type {KeyboardSubmitActionRef} from '#src/Libraries/Keyboard/KeyboardSubmit';

/** The enclosing keyboard submit scope, which a submit button registers itself with. */
export const KeyboardSubmitContext = createContext<KeyboardSubmitActionRef | undefined>(undefined);
