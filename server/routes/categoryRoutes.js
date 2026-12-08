const express = require('express');
const router = express.Router();
const { getCategories, createCategory, deleteCategory, updateCategory } = require('../controllers/categoryController');
const { protect, authorizeRoles, requirePermission } = require('../middleware/authMiddleware');

router.use(protect, authorizeRoles('admin', 'staff'));

router.get('/', getCategories);
router.post('/', requirePermission('categories'), createCategory);
router.put('/:id', requirePermission('categories'), updateCategory);
router.delete('/:id', requirePermission('categories'), deleteCategory);

module.exports = router;
