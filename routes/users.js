const express = require('express');
const auth = require('../middleware/auth');
const {
  getUserProfile,
  updateUserProfile,
  getUserDashboard,
  deactivateAccount,
  reactivateAccount
} = require('../controllers/userController');
const {
  profileUpdateValidation,
  passwordValidation
} = require('../validations/userValidation');

const router = express.Router();

// All routes are protected
router.use(auth);

// Routes
router.get('/profile', getUserProfile);
router.put('/profile', profileUpdateValidation, updateUserProfile);
router.get('/dashboard', getUserDashboard);
router.delete('/account', passwordValidation, deactivateAccount);
router.put('/reactivate', passwordValidation, reactivateAccount);

module.exports = router;
