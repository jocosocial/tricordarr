import {useReducer} from 'react';
import type ReconnectingWebSocket from 'reconnecting-websocket';

import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('FezSocketReducer.ts');

export interface WebSocketStorage {
  [key: string]: ReconnectingWebSocket;
}

export enum WebSocketStorageActions {
  upsert = 'UPSERT',
  delete = 'DELETE',
  clear = 'CLEAR',
}

export type WebSocketStorageType =
  | {type: WebSocketStorageActions.upsert; key: string; socket: ReconnectingWebSocket}
  | {type: WebSocketStorageActions.delete; key: string}
  | {type: WebSocketStorageActions.clear};

const webSocketStorageReducer = (storage: WebSocketStorage, action: WebSocketStorageType) => {
  logger.debug('Got action:', action.type);
  switch (action.type) {
    case WebSocketStorageActions.upsert: {
      return {
        ...storage,
        [action.key]: action.socket,
      };
    }
    case WebSocketStorageActions.delete: {
      const {[action.key]: _removed, ...rest} = storage;
      return rest;
    }
    case WebSocketStorageActions.clear: {
      // @TODO should this also close?
      return {};
    }
    default: {
      throw new Error(`Unknown WebSocketStorageActions: ${action}`);
    }
  }
};

export const useWebSocketStorageReducer = (initialState: WebSocketStorage = {}) =>
  useReducer(webSocketStorageReducer, initialState);
