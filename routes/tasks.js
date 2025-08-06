const express = require('express');
const auth = require('../middleware/auth');
const {
  createTask,
  getAllTasks,
  getTaskStats,
  getTaskById,
  updateTask,
  rateTask,
  deleteTask
} = require('../controllers/taskController');
const {
  createTaskValidation,
  updateTaskValidation,
  taskQueryValidation,
  rateTaskValidation
} = require('../validations/taskValidation');

const router = express.Router();

// All routes are protected
router.use(auth);

// Routes
router.post('/', createTaskValidation, createTask);
router.get('/', taskQueryValidation, getAllTasks);
router.get('/stats', getTaskStats);
router.get('/:id', getTaskById);
router.put('/:id', updateTaskValidation, updateTask);
router.put('/:id/rate', rateTaskValidation, rateTask);
router.delete('/:id', deleteTask);

module.exports = router;
