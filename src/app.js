const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Middleware global
app.use(express.json({ limit: '10mb' }));
app.use(cors());

// Rate limiting global
const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // 100 requêtes par IP
    message: { error: 'Trop de requêtes. Réessayez dans 15 minutes.' }
});

app.use('/api', globalLimiter);

// Routes
app.use('/api', routes);

// Route de santé
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'API fonctionnelle' });
});

// Gestionnaire d'erreur global
app.use(errorHandler);

// Route 404
app.use('*', (req, res) => {
    res.status(404).json({ error: 'Route non trouvée' });
});

module.exports = app;