// API Express.js pour la gestion des utilisateurs et administrateurs
const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();

// Configuration
const PORT = process.env.PORT || 3000;
const SALT_ROUNDS = 10;

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(cors());

// Rate limiting
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 tentatives par IP
    message: { error: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.' }
});

// Configuration base de données
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'user_management_db'
};

let db;

// Initialisation de la connexion DB
async function initDatabase() {
    try {
        db = await mysql.createConnection(dbConfig);
// Initialisation du pool de connexions DB
async function initDatabase() {
    try {
        db = mysql.createPool(dbConfig);
        // Test de la connexion avec une requête simple
        await db.query('SELECT 1');
        console.log('✅ Connexion à la base de données établie (pool)');
    } catch (error) {
        console.error('❌ Erreur de connexion à la base de données:', error);
        process.exit(1);
    }
}

// Middleware d'authentification
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Token d\'accès requis' });
    }

    try {
        // Vérifier si la session existe et est valide
        const [sessions] = await db.execute(`
      SELECT s.*, u.id, u.username, r.name as role_name
      FROM user_sessions s
      JOIN users u ON s.user_id = u.id
      JOIN roles r ON u.role_id = r.id
      WHERE s.token = ? AND s.expires_at > NOW() AND u.is_active = TRUE
    `, [token]);

        if (sessions.length === 0) {
            return res.status(401).json({ error: 'Session expirée ou invalide' });
        }

      WHERE s.expires_at > NOW() AND u.is_active = TRUE
    `);

        // Find session with constant-time comparison
        let session = null;
        for (const s of sessions) {
            const storedToken = Buffer.from(s.token, 'utf8');
            const providedToken = Buffer.from(token, 'utf8');
            if (storedToken.length === providedToken.length &&
                crypto.timingSafeEqual(storedToken, providedToken)) {
                session = s;
                break;
            }
        }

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
    try {
        const [users] = await db.execute(`
      SELECT r.name as role_name 
      FROM users u 
      JOIN roles r ON u.role_id = r.id 
      WHERE u.id = ?
    `, [req.user.userId]);

        if (users.length === 0 || users[0].role_name !== 'admin') {
            return res.status(403).json({ error: 'Droits administrateur requis' });
        }

        next();
    } catch (error) {
        res.status(500).json({ error: 'Erreur lors de la vérification des droits' });
    }
};

// Fonction pour logger les activités
const logActivity = async (userId, action, details = null, req = null) => {
    try {
        await db.execute(
            'INSERT INTO activity_logs (user_id, action, details, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)',
            [
                userId,
                action,
                details,
                req?.ip || null,
                req?.get('User-Agent') || null
            ]
        );
    } catch (error) {
        console.error('Erreur lors du logging:', error);
    }
};

// ROUTES D'AUTHENTIFICATION

// Inscription
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, email, password, firstName, lastName } = req.body;

        // Validation
        if (!username || !email || !password) {
            return res.status(400).json({ error: 'Tous les champs sont requis' });
        }

        // Vérifier si l'utilisateur existe déjà
        const [existingUsers] = await db.execute(
            'SELECT id FROM users WHERE username = ? OR email = ?',
            [username, email]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({ error: 'Nom d\'utilisateur ou email déjà utilisé' });
        }

        // Hasher le mot de passe
        const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

        // Récupérer l'ID du rôle 'user'
        const [roles] = await db.execute('SELECT id FROM roles WHERE name = ?', ['user']);
        const userRoleId = roles[0].id;

        // Créer l'utilisateur
        const [result] = await db.execute(`
      INSERT INTO users (username, email, password_hash, first_name, last_name, role_id) 
      VALUES (?, ?, ?, ?, ?, ?)
    `, [username, email, passwordHash, firstName || null, lastName || null, userRoleId]);

        await logActivity(result.insertId, 'USER_REGISTERED', `Nouveau compte créé: ${username}`, req);

        res.status(201).json({
            message: 'Compte créé avec succès',
            userId: result.insertId
        });

    } catch (error) {
        console.error('Erreur lors de l\'inscription:', error);
        res.status(500).json({ error: 'Erreur interne du serveur' });
    }
});

// Connexion
app.post('/api/auth/login', authLimiter, async (req, res) => {
    try {
        const { login, password } = req.body;

        if (!login || !password) {
            return res.status(400).json({ error: 'Login et mot de passe requis' });
        }

        // Rechercher l'utilisateur (par username ou email)
        const [users] = await db.execute(`
      SELECT u.*, r.name as role_name 
      FROM users u 
      JOIN roles r ON u.role_id = r.id 
      WHERE (u.username = ? OR u.email = ?) AND u.is_active = TRUE
    `, [login, login]);

        if (users.length === 0) {
            await logActivity(null, 'LOGIN_FAILED', `Tentative de connexion échouée: ${login}`, req);
            return res.status(401).json({ error: 'Identifiants invalides' });
        }

        const user = users[0];

        // Vérifier le mot de passe
        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        if (!isValidPassword) {
            await logActivity(user.id, 'LOGIN_FAILED', 'Mot de passe incorrect', req);
            return res.status(401).json({ error: 'Identifiants invalides' });
        }

        // Créer un token aléatoirement sécurisé
        const token = crypto.randomBytes(32).toString('hex');

        // Sauvegarder la session
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h
        await db.execute(
            'INSERT INTO user_sessions (user_id, token, expires_at) VALUES (?, ?, ?)',
            [user.id, token, expiresAt]
        );

        // Mettre à jour last_login
        await db.execute(
            'UPDATE users SET last_login = NOW() WHERE id = ?',
            [user.id]
        );

        await logActivity(user.id, 'LOGIN_SUCCESS', 'Connexion réussie', req);

        res.json({
            message: 'Connexion réussie',
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                firstName: user.first_name,
                lastName: user.last_name,
                role: user.role_name
            }
        });

    } catch (error) {
        console.error('Erreur lors de la connexion:', error);
        res.status(500).json({ error: 'Erreur interne du serveur' });
    }
});

// Déconnexion
app.post('/api/auth/logout', authenticateToken, async (req, res) => {
    try {
        const token = req.headers['authorization'].split(' ')[1];

        // Supprimer la session
        await db.execute('DELETE FROM user_sessions WHERE token = ?', [token]);

        await logActivity(req.user.userId, 'LOGOUT', 'Déconnexion', req);

        res.json({ message: 'Déconnexion réussie' });
    } catch (error) {
        console.error('Erreur lors de la déconnexion:', error);
        res.status(500).json({ error: 'Erreur interne du serveur' });
    }
});

// ROUTES UTILISATEURS

// Profil utilisateur
app.get('/api/user/profile', authenticateToken, async (req, res) => {
    try {
        const [users] = await db.execute('SELECT * FROM user_details WHERE id = ?', [req.user.userId]);

        if (users.length === 0) {
            return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }

        const user = users[0];
        delete user.password_hash;

        res.json({ user });
    } catch (error) {
        console.error('Erreur lors de la récupération du profil:', error);
        res.status(500).json({ error: 'Erreur interne du serveur' });
    }
});

// Modifier le profil
app.put('/api/user/profile', authenticateToken, async (req, res) => {
    try {
        const { firstName, lastName, email } = req.body;
        const userId = req.user.userId;

        // Vérifier si l'email est déjà utilisé par un autre utilisateur
        if (email) {
            const [existingUsers] = await db.execute(
                'SELECT id FROM users WHERE email = ? AND id != ?',
                [email, userId]
            );

            if (existingUsers.length > 0) {
                return res.status(409).json({ error: 'Cet email est déjà utilisé' });
            }
        }

        // Mettre à jour le profil
        await db.execute(`
      UPDATE users 
      SET first_name = ?, last_name = ?, email = ?, updated_at = NOW()
      WHERE id = ?
    `, [firstName, lastName, email, userId]);

        await logActivity(userId, 'PROFILE_UPDATED', 'Profil mis à jour', req);

        res.json({ message: 'Profil mis à jour avec succès' });
    } catch (error) {
        console.error('Erreur lors de la mise à jour du profil:', error);
        res.status(500).json({ error: 'Erreur interne du serveur' });
    }
});

// Changer le mot de passe
app.put('/api/user/change-password', authenticateToken, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.user.userId;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ error: 'Mots de passe requis' });
        }

        // Vérifier le mot de passe actuel
        const [users] = await db.execute('SELECT password_hash FROM users WHERE id = ?', [userId]);
        const user = users[0];

        const isValidPassword = await bcrypt.compare(currentPassword, user.password_hash);
        if (!isValidPassword) {
            return res.status(401).json({ error: 'Mot de passe actuel incorrect' });
        }

        // Hasher le nouveau mot de passe
        const newPasswordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

        // Mettre à jour le mot de passe
        await db.execute(
            'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?',
            [newPasswordHash, userId]
        );

        await logActivity(userId, 'PASSWORD_CHANGED', 'Mot de passe modifié', req);

        res.json({ message: 'Mot de passe modifié avec succès' });
    } catch (error) {
        console.error('Erreur lors du changement de mot de passe:', error);
        res.status(500).json({ error: 'Erreur interne du serveur' });
    }
});

// ROUTES ADMINISTRATEUR

// Lister tous les utilisateurs (admin seulement)
app.get('/api/admin/users', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        const [users] = await db.execute(`
      SELECT * FROM user_details 
      ORDER BY created_at DESC 
      LIMIT ? OFFSET ?
    `, [limit, offset]);

        const [total] = await db.execute('SELECT COUNT(*) as count FROM users');
        const totalUsers = total[0].count;

        res.json({
            users,
            pagination: {
                page,
                limit,
                total: totalUsers,
                pages: Math.ceil(totalUsers / limit)
            }
        });
    } catch (error) {
        console.error('Erreur lors de la récupération des utilisateurs:', error);
        res.status(500).json({ error: 'Erreur interne du serveur' });
    }
});

// Activer/Désactiver un utilisateur (admin seulement)
app.put('/api/admin/users/:id/toggle-status', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const userId = parseInt(req.params.id);

        // Récupérer l'état actuel de l'utilisateur
        const [users] = await db.execute('SELECT is_active, username FROM users WHERE id = ?', [userId]);

        if (users.length === 0) {
            return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }

        const currentStatus = users[0].is_active;
        const newStatus = !currentStatus;

        // Mettre à jour le statut
        await db.execute('UPDATE users SET is_active = ? WHERE id = ?', [newStatus, userId]);

        const action = newStatus ? 'USER_ACTIVATED' : 'USER_DEACTIVATED';
        await logActivity(
            req.user.userId,
            action,
            `Utilisateur ${users[0].username} ${newStatus ? 'activé' : 'désactivé'}`,
            req
        );

        res.json({
            message: `Utilisateur ${newStatus ? 'activé' : 'désactivé'} avec succès`,
            is_active: newStatus
        });
    } catch (error) {
        console.error('Erreur lors de la modification du statut:', error);
        res.status(500).json({ error: 'Erreur interne du serveur' });
    }
});

// Supprimer un utilisateur (admin seulement)
app.delete('/api/admin/users/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const userId = parseInt(req.params.id);

        // Vérifier que l'utilisateur existe
        const [users] = await db.execute('SELECT username FROM users WHERE id = ?', [userId]);

        if (users.length === 0) {
            return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }

        // Empêcher la suppression de son propre compte
        if (userId === req.user.userId) {
            return res.status(400).json({ error: 'Impossible de supprimer votre propre compte' });
        }

        // Supprimer l'utilisateur (les sessions et logs seront supprimés automatiquement via CASCADE)
        await db.execute('DELETE FROM users WHERE id = ?', [userId]);

        await logActivity(
            req.user.userId,
            'USER_DELETED',
            `Utilisateur ${users[0].username} supprimé`,
            req
        );

        res.json({ message: 'Utilisateur supprimé avec succès' });
    } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        res.status(500).json({ error: 'Erreur interne du serveur' });
    }
});

// Statistiques (admin seulement)
app.get('/api/admin/stats', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const [totalUsers] = await db.execute('SELECT COUNT(*) as count FROM users');
        const [activeUsers] = await db.execute('SELECT COUNT(*) as count FROM users WHERE is_active = TRUE');
        const [recentLogins] = await db.execute(`
      SELECT COUNT(*) as count FROM users 
      WHERE last_login > DATE_SUB(NOW(), INTERVAL 30 DAY)
    `);
        const [roles] = await db.execute(`
      SELECT r.name, COUNT(u.id) as count 
      FROM roles r 
      LEFT JOIN users u ON r.id = u.role_id 
      GROUP BY r.id, r.name
    `);

        res.json({
            totalUsers: totalUsers[0].count,
            activeUsers: activeUsers[0].count,
            recentLogins: recentLogins[0].count,
            usersByRole: roles
        });
    } catch (error) {
        console.error('Erreur lors de la récupération des statistiques:', error);
        res.status(500).json({ error: 'Erreur interne du serveur' });
    }
});

// Logs d'activité (admin seulement)
app.get('/api/admin/activity-logs', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        const [logs] = await db.execute(`
      SELECT 
        al.*,
        u.username
      FROM activity_logs al
      LEFT JOIN users u ON al.user_id = u.id
      ORDER BY al.created_at DESC
      LIMIT ? OFFSET ?
    `, [limit, offset]);

        const [total] = await db.execute('SELECT COUNT(*) as count FROM activity_logs');

        res.json({
            logs,
            pagination: {
                page,
                limit,
                total: total[0].count,
                pages: Math.ceil(total[0].count / limit)
            }
        });
    } catch (error) {
        console.error('Erreur lors de la récupération des logs:', error);
        res.status(500).json({ error: 'Erreur interne du serveur' });
    }
});

// Route de test
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'API fonctionnelle' });
});

// Gestionnaire d'erreur global
app.use((error, req, res, next) => {
    console.error('Erreur non gérée:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
});

// Route 404
app.use('*', (req, res) => {
    res.status(404).json({ error: 'Route non trouvée' });
});

// Démarrage du serveur
async function startServer() {
    await initDatabase();

    app.listen(PORT, () => {
        console.log(`🚀 Serveur démarré sur le port ${PORT}`);
        console.log(`📡 API disponible sur http://localhost:${PORT}/api`);
    });
}

startServer().catch(error => {
    console.error('❌ Erreur lors du démarrage:', error);
    process.exit(1);
});

module.exports = app;