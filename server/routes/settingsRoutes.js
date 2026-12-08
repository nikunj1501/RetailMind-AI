const express = require('express');
const router = express.Router();
const { getSettings, updateSettings, changePassword } = require('../controllers/settingsController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', getSettings);
router.put('/', authorizeRoles('admin'), updateSettings);
router.put('/change-password', changePassword);

module.exports = router;
