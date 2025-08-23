const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const { profileUpdateSchema, passwordChangeSchema } = require('../utils/validation');
const bcrypt = require('bcrypt');

class UserController {
    static async getProfile(req, res, next) {
        try {
            const user = await User.findById(req.user.userId);
            
            if (!user) {
                return res.status(404).json({ error: 'Utilisateur non trouvé' });
            }

            // Supprimer le hash du mot de passe
            delete user.password_hash;

            res.json({ user });
        } catch (error) {
            next(error);
        }
    }

    static async updateProfile(req, res, next) {
        try {
            // Validation
            const { error, value } = profileUpdateSchema.validate(req.body);
            if (error) {
                return res.status(400).json({ error: error.details[0].message });
            }

            const { firstName, lastName, email } = value;
            const userId = req.user.userId;

            // Vérifier si l'email est déjà utilisé par un autre utilisateur
            if (email) {
                const existingUser = await User.findByEmail(email);
                if (existingUser && existingUser.id !== userId) {
                    return res.status(409).json({ error: 'Cet email est déjà utilisé' });
                }
            }

            // Mettre à jour le profil
            await User.updateProfile(userId, { firstName, lastName, email });

            await ActivityLog.create(userId, 'PROFILE_UPDATED', 'Profil mis à jour', req.ip, req.get('User-Agent'));

            res.json({ message: 'Profil mis à jour avec succès' });
        } catch (error) {
            next(error);
        }
    }

    static async changePassword(req, res, next) {
        try {
            // Validation
            const { error, value } = passwordChangeSchema.validate(req.body);
            if (error) {
                return res.status(400).json({ error: error.details[0].message });
            }

            const { currentPassword, newPassword } = value;
            const userId = req.user.userId;

            // Récupérer l'utilisateur avec le hash du mot de passe
            const user = await User.findById(userId);
            if (!user) {
                return res.status(404).json({ error: 'Utilisateur non trouvé' });
            }

            // Vérifier le mot de passe actuel
            const isValidPassword = await User.verifyPassword(currentPassword, user.password_hash);
            if (!isValidPassword) {
                return res.status(401).json({ error: 'Mot de passe actuel incorrect' });
            }

            // Hasher le nouveau mot de passe
            const newPasswordHash = await bcrypt.hash(newPassword, parseInt(process.env.SALT_ROUNDS) || 10);

            // Mettre à jour le mot de passe
            await User.updatePassword(userId, newPasswordHash);

            await ActivityLog.create(userId, 'PASSWORD_CHANGED', 'Mot de passe modifié', req.ip, req.get('User-Agent'));

            res.json({ message: 'Mot de passe modifié avec succès' });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = UserController;