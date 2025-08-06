const { validationResult } = require('express-validator');
const Task = require('../models/Task');
const { successResponse, errorResponse, formatValidationErrors, getPaginationInfo } = require('../utils/helpers');

/**
 * @desc    Create a new task
 * @route   POST /api/tasks
 * @access  Private
 */
const createTask = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, formatValidationErrors(errors));
    }

    const taskData = {
      ...req.body,
      user: req.user._id
    };

    const task = new Task(taskData);
    await task.save();
    await task.populate('user', 'username firstName lastName');

    return successResponse(res, { task }, 'Task created successfully', 201);

  } catch (error) {
    console.error('Create task error:', error);
    return errorResponse(res, 'Server error during task creation', 500);
  }
};

/**
 * @desc    Get all tasks for the authenticated user with filtering and pagination
 * @route   GET /api/tasks
 * @access  Private
 */
const getAllTasks = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, formatValidationErrors(errors));
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = { user: req.user._id };
    
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.category) filter.category = new RegExp(req.query.category, 'i');
    if (req.query.search) {
      filter.$or = [
        { title: new RegExp(req.query.search, 'i') },
        { description: new RegExp(req.query.search, 'i') }
      ];
    }

    // Build sort object
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
    const sort = { [sortBy]: sortOrder };

    const tasks = await Task.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('user', 'username firstName lastName');

    const total = await Task.countDocuments(filter);
    const pagination = getPaginationInfo(page, limit, total);

    return successResponse(res, { tasks, pagination });

  } catch (error) {
    console.error('Get tasks error:', error);
    return errorResponse(res, 'Server error during task retrieval', 500);
  }
};

/**
 * @desc    Get task statistics using MongoDB Aggregation
 * @route   GET /api/tasks/stats
 * @access  Private
 */
const getTaskStats = async (req, res) => {
  try {
    const stats = await Task.aggregate([
      // Match tasks for the current user
      {
        $match: {
          user: req.user._id
        }
      },
      // Group and calculate statistics
      {
        $group: {
          _id: null,
          totalTasks: { $sum: 1 },
          completedTasks: {
            $sum: {
              $cond: [{ $eq: ['$status', 'completed'] }, 1, 0]
            }
          },
          pendingTasks: {
            $sum: {
              $cond: [{ $eq: ['$status', 'pending'] }, 1, 0]
            }
          },
          inProgressTasks: {
            $sum: {
              $cond: [{ $eq: ['$status', 'in-progress'] }, 1, 0]
            }
          },
          highPriorityTasks: {
            $sum: {
              $cond: [{ $eq: ['$priority', 'high'] }, 1, 0]
            }
          },
          averageRating: {
            $avg: {
              $cond: [{ $ne: ['$rating', null] }, '$rating', null]
            }
          },
          totalEstimatedHours: {
            $sum: {
              $cond: [{ $ne: ['$estimatedHours', null] }, '$estimatedHours', 0]
            }
          },
          totalActualHours: {
            $sum: {
              $cond: [{ $ne: ['$actualHours', null] }, '$actualHours', 0]
            }
          }
        }
      }
    ]);

    // Get category breakdown
    const categoryStats = await Task.aggregate([
      {
        $match: {
          user: req.user._id,
          category: { $ne: null, $ne: '' }
        }
      },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          completed: {
            $sum: {
              $cond: [{ $eq: ['$status', 'completed'] }, 1, 0]
            }
          }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 10
      }
    ]);

    // Get priority breakdown
    const priorityStats = await Task.aggregate([
      {
        $match: {
          user: req.user._id
        }
      },
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 },
          completed: {
            $sum: {
              $cond: [{ $eq: ['$status', 'completed'] }, 1, 0]
            }
          }
        }
      }
    ]);

    // Get monthly task creation trend
    const monthlyTrend = await Task.aggregate([
      {
        $match: {
          user: req.user._id,
          createdAt: {
            $gte: new Date(new Date().setMonth(new Date().getMonth() - 6))
          }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 },
          completed: {
            $sum: {
              $cond: [{ $eq: ['$status', 'completed'] }, 1, 0]
            }
          }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      }
    ]);

    const result = {
      overview: stats[0] || {
        totalTasks: 0,
        completedTasks: 0,
        pendingTasks: 0,
        inProgressTasks: 0,
        highPriorityTasks: 0,
        averageRating: null,
        totalEstimatedHours: 0,
        totalActualHours: 0
      },
      categoryBreakdown: categoryStats,
      priorityBreakdown: priorityStats,
      monthlyTrend
    };

    // Calculate completion rate
    if (result.overview.totalTasks > 0) {
      result.overview.completionRate = (
        (result.overview.completedTasks / result.overview.totalTasks) * 100
      ).toFixed(2);
    } else {
      result.overview.completionRate = 0;
    }

    return successResponse(res, result);

  } catch (error) {
    console.error('Get task stats error:', error);
    return errorResponse(res, 'Server error during stats retrieval', 500);
  }
};

/**
 * @desc    Get a single task by ID
 * @route   GET /api/tasks/:id
 * @access  Private
 */
const getTaskById = async (req, res) => {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      user: req.user._id
    }).populate('user', 'username firstName lastName');

    if (!task) {
      return errorResponse(res, 'Task not found', 404);
    }

    return successResponse(res, { task });

  } catch (error) {
    console.error('Get task error:', error);
    
    if (error.name === 'CastError') {
      return errorResponse(res, 'Invalid task ID', 400);
    }

    return errorResponse(res, 'Server error during task retrieval', 500);
  }
};

/**
 * @desc    Update a task
 * @route   PUT /api/tasks/:id
 * @access  Private
 */
const updateTask = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, formatValidationErrors(errors));
    }

    const task = await Task.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!task) {
      return errorResponse(res, 'Task not found', 404);
    }

    // Update task fields
    Object.keys(req.body).forEach(key => {
      if (req.body[key] !== undefined) {
        task[key] = req.body[key];
      }
    });

    await task.save();
    await task.populate('user', 'username firstName lastName');

    return successResponse(res, { task }, 'Task updated successfully');

  } catch (error) {
    console.error('Update task error:', error);
    
    if (error.name === 'CastError') {
      return errorResponse(res, 'Invalid task ID', 400);
    }

    return errorResponse(res, 'Server error during task update', 500);
  }
};

/**
 * @desc    Rate a completed task
 * @route   PUT /api/tasks/:id/rate
 * @access  Private
 */
const rateTask = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, formatValidationErrors(errors));
    }

    const { rating, ratingComment } = req.body;

    const task = await Task.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!task) {
      return errorResponse(res, 'Task not found', 404);
    }

    if (task.status !== 'completed') {
      return errorResponse(res, 'Only completed tasks can be rated', 400);
    }

    task.rating = rating;
    if (ratingComment) {
      task.ratingComment = ratingComment;
    }

    await task.save();
    await task.populate('user', 'username firstName lastName');

    return successResponse(res, { task }, 'Task rated successfully');

  } catch (error) {
    console.error('Rate task error:', error);
    
    if (error.name === 'CastError') {
      return errorResponse(res, 'Invalid task ID', 400);
    }

    return errorResponse(res, 'Server error during task rating', 500);
  }
};

/**
 * @desc    Delete a task
 * @route   DELETE /api/tasks/:id
 * @access  Private
 */
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!task) {
      return errorResponse(res, 'Task not found', 404);
    }

    await Task.findByIdAndDelete(req.params.id);

    return successResponse(res, null, 'Task deleted successfully');

  } catch (error) {
    console.error('Delete task error:', error);
    
    if (error.name === 'CastError') {
      return errorResponse(res, 'Invalid task ID', 400);
    }

    return errorResponse(res, 'Server error during task deletion', 500);
  }
};

module.exports = {
  createTask,
  getAllTasks,
  getTaskStats,
  getTaskById,
  updateTask,
  rateTask,
  deleteTask
};
