const { body } = require('express-validator');
const { TICKET_CATEGORIES } = require('../models/Ticket');

const aiChatValidator = [
  body('question')
    .trim()
    .notEmpty()
    .withMessage('Please enter a technical question.')
    .isLength({ min: 3, max: 1000 })
    .withMessage('Question must be between 3 and 1000 characters.'),
];

const knowledgeTextValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Document title is required')
    .isLength({ min: 3, max: 200 })
    .withMessage('Title must be between 3 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('category')
    .optional()
    .isIn(TICKET_CATEGORIES)
    .withMessage(`Category must be one of: ${TICKET_CATEGORIES.join(', ')}`),
  body('content')
    .optional()
    .trim()
    .isLength({ min: 20 })
    .withMessage('Document content must be at least 20 characters'),
];

module.exports = {
  aiChatValidator,
  knowledgeTextValidator,
};
