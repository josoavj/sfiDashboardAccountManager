const express = require('express');
const rateLimit = require('express-rate-limit');
const AuthController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Rate limiting pour les routes d'authentification
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 tentatives par IP
    message: { error: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.' }
});

// Routes publiques
router.post('/register', AuthController.register);
router.post('/login', authLimiter, AuthController.login);

// Routes protégées
router.post('/logout', authenticateToken, AuthController.logout);

module.exports = router;