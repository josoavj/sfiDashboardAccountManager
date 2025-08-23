const express = require('express');
const AdminController = require('../controllers/adminController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Toutes les routes admin nécessitent une authentification et des droits admin
router.use(authenticateToken);
router.use(requireAdmin);

router.get('/users', AdminController.getUsers);
router.put('/users/:id/toggle-status', AdminController.toggleUserStatus);
router.delete('/users/:id', AdminController.deleteUser);
router.get('/stats', AdminController.getStats);
router.get('/activity-logs', AdminController.getActivityLogs);

module.exports = router;