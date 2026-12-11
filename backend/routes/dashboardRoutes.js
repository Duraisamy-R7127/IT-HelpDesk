const express = require('express');
const { getDashboardStats, getAdminReports } = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/stats', getDashboardStats);
router.get('/reports', authorize('admin'), getAdminReports);

module.exports = router;
