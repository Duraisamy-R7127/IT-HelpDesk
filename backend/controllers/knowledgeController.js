const KnowledgeDocument = require('../models/KnowledgeDocument');
const AppError = require('../utils/AppError');
const { extractTextFromFile } = require('../services/rag/documentProcessor');
const {
  indexKnowledgeDocument,
  removeDocumentVectors,
} = require('../services/rag/ragService');
const { invalidateKnowledgeCache } = require('../services/cache/redisClient');

const createKnowledgeDocument = async (req, res, next) => {
  try {
    const { title, description, category } = req.body;
    const isPublished =
      req.body.isPublished === undefined
        ? true
        : req.body.isPublished === true || req.body.isPublished === 'true';
    let content = req.body.content ? req.body.content.trim() : '';
    let sourceType = 'text';
    let originalFilename = '';

    if (req.file) {
      content = await extractTextFromFile(req.file);
      sourceType = req.file.mimetype === 'application/pdf' ? 'pdf' : 'txt';
      originalFilename = req.file.originalname;
    }

    if (!content || content.length < 20) {
      return next(
        new AppError(
          'Document content must be at least 20 characters (either via text input or uploaded PDF/TXT file).',
          400
        )
      );
    }

    const doc = new KnowledgeDocument({
      title,
      description: description || '',
      category: category || 'Other',
      content,
      sourceType,
      originalFilename,
      isPublished,
      uploadedBy: req.user._id,
    });

    const indexResult = await indexKnowledgeDocument(doc);
    await doc.save();
    await invalidateKnowledgeCache();

    res.status(201).json({
      success: true,
      message: indexResult.indexed
        ? 'Knowledge document created and indexed in Pinecone.'
        : `Knowledge document saved. ${indexResult.reason}`,
      document: doc,
      indexing: indexResult,
    });
  } catch (error) {
    next(error);
  }
};

const getKnowledgeDocuments = async (req, res, next) => {
  try {
    const { category, search, published } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (req.user.role !== 'admin') {
      filter.isPublished = true;
    } else if (published === 'true' || published === 'false') {
      filter.isPublished = published === 'true';
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
      ];
    }

    const documents = await KnowledgeDocument.find(filter)
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: documents.length,
      documents,
    });
  } catch (error) {
    next(error);
  }
};

const updateKnowledgeDocument = async (req, res, next) => {
  try {
    const doc = await KnowledgeDocument.findById(req.params.id);
    if (!doc) {
      return next(new AppError('Knowledge document not found.', 404));
    }

    const oldVectorIds = [...(doc.vectorIds || [])];
    let contentChanged = false;

    if (req.body.title) doc.title = req.body.title;
    if (req.body.description !== undefined) doc.description = req.body.description;
    if (req.body.category) doc.category = req.body.category;
    if (req.body.isPublished !== undefined) {
      doc.isPublished = req.body.isPublished === true || req.body.isPublished === 'true';
    }

    if (req.file) {
      doc.content = await extractTextFromFile(req.file);
      doc.sourceType = req.file.mimetype === 'application/pdf' ? 'pdf' : 'txt';
      doc.originalFilename = req.file.originalname;
      contentChanged = true;
    } else if (req.body.content && req.body.content.trim() !== doc.content) {
      doc.content = req.body.content.trim();
      contentChanged = true;
    }

    let indexing = { indexed: doc.isIndexed };
    if (contentChanged) {
      await removeDocumentVectors(oldVectorIds);
      indexing = await indexKnowledgeDocument(doc);
    }

    await doc.save();
    await invalidateKnowledgeCache();

    res.status(200).json({
      success: true,
      message: 'Knowledge document updated successfully.',
      document: doc,
      indexing,
    });
  } catch (error) {
    next(error);
  }
};

const deleteKnowledgeDocument = async (req, res, next) => {
  try {
    const doc = await KnowledgeDocument.findById(req.params.id);
    if (!doc) {
      return next(new AppError('Knowledge document not found.', 404));
    }

    await removeDocumentVectors(doc.vectorIds || []);
    await KnowledgeDocument.findByIdAndDelete(doc._id);
    await invalidateKnowledgeCache();

    res.status(200).json({
      success: true,
      message: 'Knowledge document deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

const togglePublishKnowledgeDocument = async (req, res, next) => {
  try {
    const doc = await KnowledgeDocument.findById(req.params.id);
    if (!doc) {
      return next(new AppError('Knowledge document not found.', 404));
    }

    doc.isPublished = !doc.isPublished;
    await doc.save();
    await invalidateKnowledgeCache();

    res.status(200).json({
      success: true,
      message: doc.isPublished ? 'Article published.' : 'Article unpublished.',
      document: doc,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createKnowledgeDocument,
  getKnowledgeDocuments,
  updateKnowledgeDocument,
  togglePublishKnowledgeDocument,
  deleteKnowledgeDocument,
};
