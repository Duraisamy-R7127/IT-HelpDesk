const multer = require('multer');
const AppError = require('../utils/AppError');

const ALLOWED_KB_MIME_TYPES = ['application/pdf', 'text/plain'];
const ALLOWED_ATTACHMENT_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  'text/plain',
];

const kbUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
  },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_KB_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('Only PDF and plain text (.txt) files are allowed for the knowledge base.', 400));
    }
  },
});

const ticketAttachmentUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 3 * 1024 * 1024, // 3 MB max per attachment
    files: 3,
  },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_ATTACHMENT_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('Unsupported attachment type. Allowed: PNG, JPG, WEBP, PDF, TXT.', 400));
    }
  },
});

module.exports = {
  kbUpload,
  ticketAttachmentUpload,
};
