const express = require('express');
const {
  getUsers,
  getTechnicians,
  createUser,
  getUserById,
  getUserTickets,
  updateUser,
  deleteUser,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createStaffValidator, updateUserValidator } = require('../validators/userValidator');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/', getUsers);
router.get('/technicians', getTechnicians);
router.post('/', createStaffValidator, validate, createUser);
router.get('/:id', getUserById);
router.get('/:id/tickets', getUserTickets);
router.put('/:id', updateUserValidator, validate, updateUser);
router.delete('/:id', deleteUser);

module.exports = router;
