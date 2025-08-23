const Session = require('../models/Session');

// Middleware d'authentification
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Token d\'accès requis' });
    }

    try {
        const session = await Session.findByToken(token);

        if (!session) {
            return res.status(401).json({ error: 'Session expirée ou invalide' });
        }

        req.user = {
            userId: session.user_id,
            username: session.username,
            role: session.role_name
        };

        next();
    } catch (error) {
        console.error('Erreur d\'authentification:', error);
        return res.status(500).json({ error: 'Erreur interne du serveur' });
    }
};

// Middleware pour vérifier les droits admin
const requireAdmin = async (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Droits administrateur requis' });
    }
    next();
};

module.exports = {
    authenticateToken,
    requireAdmin
};