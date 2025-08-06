const { validationResult } = require('express-validator');
const User = require('../models/User');
const Task = require('../models/Task');
const { successResponse, errorResponse, formatValidationErrors } = require('../utils/helpers');

/**
 * @desc    Get user profile
 * @route   GET /api/users/profile
 * @access  Private
 */
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return errorResponse(res, 'User not found', 404);
    }

    return successResponse(res, { user });

  } catch (error) {
    console.error('Get profile error:', error);
    return errorResponse(res, 'Server error during profile retrieval', 500);
  }
};

/**
 * @desc    Update user profile
 * @route   PUT /api/users/profile
 * @access  Private
 */
const updateUserProfile = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, formatValidationErrors(errors));
    }

    const { username, email, firstName, lastName } = req.body;

    // Check if username or email already exists (excluding current user)
    if (username || email) {
      const existingUser = await User.findOne({
        _id: { $ne: req.user._id },
        $or: [
          ...(username ? [{ username }] : []),
          ...(email ? [{ email }] : [])
        ]
      });

      if (existingUser) {
        return errorResponse(res, 'Username or email already exists', 400);
      }
    }

    // Update user
    const updateData = {};
    if (username !== undefined) updateData.username = username;
    if (email !== undefined) updateData.email = email;
    if (firstName !== undefined) updateData.firstName = firstName;
    if (lastName !== undefined) updateData.lastName = lastName;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    );

    return successResponse(res, { user }, 'Profile updated successfully');

  } catch (error) {
    console.error('Update profile error:', error);
    return errorResponse(res, 'Server error during profile update', 500);
  }
};

/**
 * @desc    Get user dashboard data with aggregation
 * @route   GET /api/users/dashboard
 * @access  Private
 */
const getUserDashboard = async (req, res) => {
  try {
    // Get user's task statistics using aggregation
    const dashboardData = await Task.aggregate([
      {
        $match: {
          user: req.user._id
        }
      },
      {
        $facet: {
          // Overall statistics
          overview: [
            {
              $group: {
                _id: null,
                totalTasks: { $sum: 1 },
                completedTasks: {
                  $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
                },
                pendingTasks: {
                  $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
                },
                inProgressTasks: {
                  $sum: { $cond: [{ $eq: ['$status', 'in-progress'] }, 1, 0] }
                },
                overdueTasks: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $ne: ['$dueDate', null] },
                          { $lt: ['$dueDate', new Date()] },
                          { $ne: ['$status', 'completed'] }
                        ]
                      },
                      1,
                      0
                    ]
                  }
                },
                averageRating: {
                  $avg: { $cond: [{ $ne: ['$rating', null] }, '$rating', null] }
                }
              }
            }
          ],
          
          // Recent tasks (last 7 days)
          recentTasks: [
            {
              $match: {
                createdAt: {
                  $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
                }
              }
            },
            {
              $sort: { createdAt: -1 }
            },
            {
              $limit: 5
            },
            {
              $project: {
                title: 1,
                status: 1,
                priority: 1,
                createdAt: 1,
                dueDate: 1
              }
            }
          ],
          
          // Upcoming tasks (due in next 7 days)
          upcomingTasks: [
            {
              $match: {
                dueDate: {
                  $gte: new Date(),
                  $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                },
                status: { $ne: 'completed' }
              }
            },
            {
              $sort: { dueDate: 1 }
            },
            {
              $limit: 5
            },
            {
              $project: {
                title: 1,
                status: 1,
                priority: 1,
                dueDate: 1
              }
            }
          ],
          
          // High priority incomplete tasks
          highPriorityTasks: [
            {
              $match: {
                priority: 'high',
                status: { $ne: 'completed' }
              }
            },
            {
              $sort: { createdAt: -1 }
            },
            {
              $limit: 5
            },
            {
              $project: {
                title: 1,
                status: 1,
                createdAt: 1,
                dueDate: 1
              }
            }
          ],
          
          // Task completion trend (last 30 days)
          completionTrend: [
            {
              $match: {
                completedAt: {
                  $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
                }
              }
            },
            {
              $group: {
                _id: {
                  $dateToString: {
                    format: '%Y-%m-%d',
                    date: '$completedAt'
                  }
                },
                count: { $sum: 1 }
              }
            },
            {
              $sort: { '_id': 1 }
            }
          ]
        }
      }
    ]);

    const result = dashboardData[0];
    
    // Calculate completion rate
    const overview = result.overview[0] || {
      totalTasks: 0,
      completedTasks: 0,
      pendingTasks: 0,
      inProgressTasks: 0,
      overdueTasks: 0,
      averageRating: null
    };

    if (overview.totalTasks > 0) {
      overview.completionRate = ((overview.completedTasks / overview.totalTasks) * 100).toFixed(2);
    } else {
      overview.completionRate = 0;
    }

    // Get user info
    const userInfo = {
      username: req.user.username,
      firstName: req.user.firstName,
      lastName: req.user.lastName,
      email: req.user.email,
      lastLogin: req.user.lastLogin,
      memberSince: req.user.createdAt
    };

    const dashboardResult = {
      user: userInfo,
      overview,
      recentTasks: result.recentTasks,
      upcomingTasks: result.upcomingTasks,
      highPriorityTasks: result.highPriorityTasks,
      completionTrend: result.completionTrend
    };

    return successResponse(res, dashboardResult);

  } catch (error) {
    console.error('Get dashboard error:', error);
    return errorResponse(res, 'Server error during dashboard data retrieval', 500);
  }
};

/**
 * @desc    Deactivate user account
 * @route   DELETE /api/users/account
 * @access  Private
 */
const deactivateAccount = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, formatValidationErrors(errors));
    }

    const { password } = req.body;

    // Get user with password
    const user = await User.findById(req.user._id);

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return errorResponse(res, 'Invalid password', 400);
    }

    // Deactivate account instead of deleting
    user.isActive = false;
    await user.save();

    return successResponse(res, null, 'Account deactivated successfully');

  } catch (error) {
    console.error('Deactivate account error:', error);
    return errorResponse(res, 'Server error during account deactivation', 500);
  }
};

/**
 * @desc    Reactivate user account
 * @route   PUT /api/users/reactivate
 * @access  Private
 */
const reactivateAccount = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, formatValidationErrors(errors));
    }

    const { password } = req.body;

    // Get user with password
    const user = await User.findById(req.user._id);

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return errorResponse(res, 'Invalid password', 400);
    }

    // Reactivate account
    user.isActive = true;
    await user.save();

    return successResponse(res, null, 'Account reactivated successfully');

  } catch (error) {
    console.error('Reactivate account error:', error);
    return errorResponse(res, 'Server error during account reactivation', 500);
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
  getUserDashboard,
  deactivateAccount,
  reactivateAccount
};
