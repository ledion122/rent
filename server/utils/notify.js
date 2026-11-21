const Notification = require('../models/Notification');

/**
 * Store a notification and push it live over socket.io.
 * Never throws: a failed notification must not break the request that caused it.
 */
const notify = async (req, { user, type = 'booking', title, message, relatedId, link }) => {
  try {
    const notification = await Notification.create({ user, type, title, message, relatedId, link });
    const io = req.app.get('io');
    if (io) io.to(`user:${user}`).emit('notification', notification);
    return notification;
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
};

module.exports = notify;
