import React, {type PropsWithChildren} from 'react';

import {UserHeaderContext, type UserHeaderContextType} from '#src/Context/Contexts/UserHeaderContext';
import type {UserHeader} from '#src/Structs/ControllerStructs';

const contains = (headers: UserHeader[] = [], header: UserHeader) => {
  return headers.map(h => h.userID).includes(header.userID);
};

const userHeaderContextValue: UserHeaderContextType = {contains};

export const UserHeaderProvider = ({children}: PropsWithChildren) => {
  return <UserHeaderContext.Provider value={userHeaderContextValue}>{children}</UserHeaderContext.Provider>;
};
