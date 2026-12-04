import {createContext, type Dispatch, type SetStateAction, useContext} from 'react';
import type ReconnectingWebSocket from 'reconnecting-websocket';

import type {WebSocketStorage, WebSocketStorageType} from '#src/Context/Reducers/Fez/FezSocketReducer';
import type {OpenFezSocket} from '#src/Libraries/Network/Websockets';

interface SocketContextType {
  fezSockets: WebSocketStorage;
  dispatchFezSockets: Dispatch<WebSocketStorageType>;
  openFezSocket: (fezID: string) => Promise<OpenFezSocket>;
  closeFezSocket: (fezID: string) => void;
  notificationSocket?: ReconnectingWebSocket;
  setNotificationSocket: Dispatch<SetStateAction<ReconnectingWebSocket | undefined>>;
  closeNotificationSocket: () => void;
  openNotificationSocket: () => void;
}

export const SocketContext = createContext(<SocketContextType>{});

export const useSocket = () => useContext(SocketContext);
