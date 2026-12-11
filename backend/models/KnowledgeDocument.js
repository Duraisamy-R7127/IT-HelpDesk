const mongoose = require('mongoose');
const { TICKET_CATEGORIES } = require('./Ticket');

const knowledgeDocumentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Document title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    category: {
      type: String,
      enum: TICKET_CATEGORIES,
      default: 'Other',
    },
    content: {
      type: String,
      required: [true, 'Document content is required'],
    },
    sourceType: {
      type: String,
      enum: ['text', 'txt', 'pdf'],
      default: 'text',
    },
    originalFilename: {
      type: String,
      default: '',
    },
    chunkCount: {
      type: Number,
      default: 0,
    },
    vectorIds: {
      type: [String],
      default: [],
    },
    isIndexed: {
      type: Boolean,
      default: false,
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

knowledgeDocumentSchema.index({ title: 'text', description: 'text', content: 'text' });

module.exports = mongoose.model('KnowledgeDocument', knowledgeDocumentSchema);
