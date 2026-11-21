const jwt = require('jsonwebtoken');

const getUserIdFromToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET).id;
  } catch {
    return null;
  }
};

/**
 * Each authenticated socket joins its own `user:<id>` room. The server pushes
 * notifications there (see utils/notify.js). Clients cannot emit events to other users.
 */
module.exports = (io) => {
  io.on('connection', (socket) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    const userId = token ? getUserIdFromToken(token) : null;

    if (userId) {
      socket.userId = userId;
      socket.join(`user:${userId}`);
    }

    socket.on('join-vehicle', (vehicleId) => {
      if (typeof vehicleId === 'string') socket.join(`vehicle:${vehicleId}`);
    });

    socket.on('leave-vehicle', (vehicleId) => {
      if (typeof vehicleId === 'string') socket.leave(`vehicle:${vehicleId}`);
    });
  });
};
