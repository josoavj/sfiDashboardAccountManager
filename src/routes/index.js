const express = require('express');
const authRoutes = require('./auth');
const userRoutes = require('./user');
const adminRoutes = require('./admin');

const router = express.Router();

// Montage des routes
router.use('/auth', authRoutes);
router.use('/user', userRoutes);
router.use('/admin', adminRoutes);

module.exports = router;