import { io } from 'socket.io-client';
import { API_CONFIG } from '../constants/config';

let socketInstance = null;

function getSocket() {
  if (!socketInstance) {
    socketInstance = io(API_CONFIG.socketUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: false,
    });
  }
  return socketInstance;
}

// Joins a place-specific Socket.io room and returns a cleanup callback to leave on unmount.
export function subscribeToPlaceUpdates(placeId, onCrowdUpdated, onConnectionChange) {
  if (!placeId) return () => {};
  const targetId = String(placeId);
  const socket = getSocket();

  const joinRoom = () => {
    socket.emit('join:place', targetId);
    onConnectionChange?.(true);
  };

  const handleDisconnect = () => {
    onConnectionChange?.(false);
  };

  const handleUpdate = (payload) => {
    if (payload && String(payload.placeId) === targetId) {
      onCrowdUpdated?.(payload);
    }
  };

  socket.on('connect', joinRoom);
  socket.on('disconnect', handleDisconnect);
  socket.on('crowd:updated', handleUpdate);

  if (!socket.connected) {
    socket.connect();
  } else {
    joinRoom();
  }

  return () => {
    socket.emit('leave:place', targetId);
    socket.off('connect', joinRoom);
    socket.off('disconnect', handleDisconnect);
    socket.off('crowd:updated', handleUpdate);
  };
}
