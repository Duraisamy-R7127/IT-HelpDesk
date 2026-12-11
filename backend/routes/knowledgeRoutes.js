const express = require('express');
const {
  createKnowledgeDocument,
  getKnowledgeDocuments,
  updateKnowledgeDocument,
  togglePublishKnowledgeDocument,
  deleteKnowledgeDocument,
} = require('../controllers/knowledgeController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { kbUpload } = require('../middleware/upload');
const { knowledgeTextValidator } = require('../validators/aiValidator');

const router = express.Router();

router.use(protect);

router.get('/', getKnowledgeDocuments);
router.post(
  '/',
  authorize('admin'),
  kbUpload.single('file'),
  knowledgeTextValidator,
  validate,
  createKnowledgeDocument
);
router.put(
  '/:id',
  authorize('admin'),
  kbUpload.single('file'),
  updateKnowledgeDocument
);
router.patch('/:id/publish', authorize('admin'), togglePublishKnowledgeDocument);
router.delete('/:id', authorize('admin'), deleteKnowledgeDocument);

module.exports = router;
