import { io } from 'socket.io-client';
import { SOCKET_URL } from '../constants/design.js';

export function createSocketConnection(token) {
  return io(SOCKET_URL, {
    withCredentials: true,
    auth: token ? { token } : undefined,
    transports: ['websocket', 'polling'],
  });
}
