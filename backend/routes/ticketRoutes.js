const express = require('express');
const {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  assignTicket,
  updateTicketStatus,
  deleteTicket,
  addComment,
} = require('../controllers/ticketController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { ticketAttachmentUpload } = require('../middleware/upload');
const {
  createTicketValidator,
  updateTicketValidator,
  assignTicketValidator,
  statusUpdateValidator,
  commentValidator,
} = require('../validators/ticketValidator');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  ticketAttachmentUpload.array('attachments', 3),
  createTicketValidator,
  validate,
  createTicket
);
router.get('/', getTickets);
router.get('/:id', getTicketById);
router.put('/:id', updateTicketValidator, validate, updateTicket);
router.patch('/:id/assign', authorize('admin'), assignTicketValidator, validate, assignTicket);
router.put('/:id/assign', authorize('admin'), assignTicketValidator, validate, assignTicket);
router.patch('/:id/status', statusUpdateValidator, validate, updateTicketStatus);
router.put('/:id/status', statusUpdateValidator, validate, updateTicketStatus);
router.delete('/:id', deleteTicket);
router.post('/:id/comments', commentValidator, validate, addComment);

module.exports = router;
