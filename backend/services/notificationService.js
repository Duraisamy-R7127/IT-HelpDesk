const Notification = require('../models/Notification');
const User = require('../models/User');

const createNotification = async ({ recipient, ticketId, type, title, message }) => {
  try {
    if (!recipient) return null;
    return await Notification.create({
      recipient,
      ticketId: ticketId || null,
      type,
      title,
      message,
    });
  } catch {
    return null;
  }
};

const notifyAdmins = async ({ ticketId, type, title, message }) => {
  try {
    const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
    if (!admins || admins.length === 0) return [];
    const docs = admins.map((a) => ({
      recipient: a._id,
      ticketId: ticketId || null,
      type,
      title,
      message,
    }));
    return await Notification.insertMany(docs);
  } catch {
    return [];
  }
};

module.exports = {
  createNotification,
  notifyAdmins,
};
