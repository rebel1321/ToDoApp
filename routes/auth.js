const express = require('express');
const auth = require('../middleware/auth');
const {
  register,
  login,
  getCurrentUser,
  changePassword,
  logout
} = require('../controllers/authController');
const {
  registerValidation,
  loginValidation,
  changePasswordValidation
} = require('../validations/authValidation');

const router = express.Router();

// Routes
router.post('/register', registerValidation, register);
router.post('/login', loginValidation, login);
router.get('/me', auth, getCurrentUser);
router.put('/change-password', auth, changePasswordValidation, changePassword);
router.post('/logout', auth, logout);

module.exports = router;
