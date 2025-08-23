const User = require('../models/User');
const Role = require('../models/Role');
const Session = require('../models/Session');
const ActivityLog = require('../models/ActivityLog');
const { registerSchema, loginSchema } = require('../utils/validation');

class AuthController {
    static async register(req, res, next) {
        try {
            // Validation
            const { error, value } = registerSchema.validate(req.body);
            if (error) {
                return res.status(400).json({ error: error.details[0].message });
            }

            const { username, email, password, firstName, lastName } = value;

            // Vérifier si l'utilisateur existe déjà
            const existingUser = await User.findByUsername(username);
            const existingEmail = await User.findByEmail(email);

            if (existingUser || existingEmail) {
                return res.status(409).json({ error: 'Nom d\'utilisateur ou email déjà utilisé' });
            }

            // Récupérer l'ID du rôle 'user'
            const userRole = await Role.findByName('user');
            if (!userRole) {
                return res.status(500).json({ error: 'Rôle utilisateur non trouvé' });
            }

            // Créer l'utilisateur
            const userId = await User.create({
                username,
                email,
                password,
                firstName,
                lastName,
                roleId: userRole.id
            });

            await ActivityLog.create(userId, 'USER_REGISTERED', `Nouveau compte créé: ${username}`, req.ip, req.get('User-Agent'));

            res.status(201).json({
                message: 'Compte créé avec succès',
                userId
            });

        } catch (error) {
            next(error);
        }
    }

    static async login(req, res, next) {
        try {
            // Validation
            const { error, value } = loginSchema.validate(req.body);
            if (error) {
                return res.status(400).json({ error: error.details[0].message });
            }

            const { login, password } = value;

            // Rechercher l'utilisateur
            const user = await User.findByCredentials(login);
            if (!user) {
                await ActivityLog.create(null, 'LOGIN_FAILED', `Tentative de connexion échouée: ${login}`, req.ip, req.get('User-Agent'));
                return res.status(401).json({ error: 'Identifiants invalides' });
            }

            // Vérifier le mot de passe
            const isValidPassword = await User.verifyPassword(password, user.password_hash);
            if (!isValidPassword) {
                await ActivityLog.create(user.id, 'LOGIN_FAILED', 'Mot de passe incorrect', req.ip, req.get('User-Agent'));
                return res.status(401).json({ error: 'Identifiants invalides' });
            }

            // Créer une session
            const token = await Session.create(user.id);

            // Mettre à jour last_login
            await User.updateLastLogin(user.id);

            await ActivityLog.create(user.id, 'LOGIN_SUCCESS', 'Connexion réussie', req.ip, req.get('User-Agent'));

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
            next(error);
        }
    }

    static async logout(req, res, next) {
        try {
            const token = req.headers['authorization'].split(' ')[1];
            await Session.delete(token);

            await ActivityLog.create(req.user.userId, 'LOGOUT', 'Déconnexion', req.ip, req.get('User-Agent'));

            res.json({ message: 'Déconnexion réussie' });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = AuthController;