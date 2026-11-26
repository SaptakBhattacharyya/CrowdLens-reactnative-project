// Configures Socket.io with place-specific rooms so updates only reach relevant viewers.
function setupSockets(io) {
  io.on('connection', (socket) => {
    socket.on('join:place', (placeId) => {
      if (placeId) {
        socket.join(`place:${placeId}`);
      }
    });

    socket.on('leave:place', (placeId) => {
      if (placeId) {
        socket.leave(`place:${placeId}`);
      }
    });
  });
}

// Broadcasts updated crowd aggregation to everyone viewing a specific place room
function emitPlaceCrowdUpdate(io, placeId, payload) {
  if (!io || !placeId) return;
  io.to(`place:${placeId}`).emit('crowd:updated', payload);
}

module.exports = { setupSockets, emitPlaceCrowdUpdate };
