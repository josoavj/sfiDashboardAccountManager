const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');

class AdminController {
    static async getUsers(req, res, next) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 10;

            const result = await User.getAll(page, limit);

            res.json({
                users: result.users,
                pagination: {
                    page,
                    limit,
                    total: result.total,
                    pages: result.pages
                }
            });
        } catch (error) {
            next(error);
        }
    }

    static async toggleUserStatus(req, res, next) {
        try {
            const userId = parseInt(req.params.id);

            const result = await User.toggleStatus(userId);

            const action = result.newStatus ? 'USER_ACTIVATED' : 'USER_DEACTIVATED';
            await ActivityLog.create(
                req.user.userId,
                action,
                `Utilisateur ${result.username} ${result.newStatus ? 'activé' : 'désactivé'}`,
                req.ip,
                req.get('User-Agent')
            );

            res.json({
                message: `Utilisateur ${result.newStatus ? 'activé' : 'désactivé'} avec succès`,
                is_active: result.newStatus
            });
        } catch (error) {
            if (error.message === 'Utilisateur non trouvé') {
                return res.status(404).json({ error: error.message });
            }
            next(error);
        }
    }

    static async deleteUser(req, res, next) {
        try {
            const userId = parseInt(req.params.id);

            // Empêcher la suppression de son propre compte
            if (userId === req.user.userId) {
                return res.status(400).json({ error: 'Impossible de supprimer votre propre compte' });
            }

            const username = await User.delete(userId);

            await ActivityLog.create(
                req.user.userId,
                'USER_DELETED',
                `Utilisateur ${username} supprimé`,
                req.ip,
                req.get('User-Agent')
            );

            res.json({ message: 'Utilisateur supprimé avec succès' });
        } catch (error) {
            if (error.message === 'Utilisateur non trouvé') {
                return res.status(404).json({ error: error.message });
            }
            next(error);
        }
    }

    static async getStats(req, res, next) {
        try {
            const stats = await User.getStats();
            res.json(stats);
        } catch (error) {
            next(error);
        }
    }

    static async getActivityLogs(req, res, next) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;

            const result = await ActivityLog.getAll(page, limit);

            res.json({
                logs: result.logs,
                pagination: {
                    page,
                    limit,
                    total: result.total,
                    pages: result.pages
                }
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = AdminController;