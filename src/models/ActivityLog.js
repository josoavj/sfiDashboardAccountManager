const { getDatabase } = require('../config/database');

class ActivityLog {
    static async create(userId, action, details = null, ipAddress = null, userAgent = null) {
        try {
            const db = getDatabase();
            await db.execute(
                'INSERT INTO activity_logs (user_id, action, details, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)',
                [userId, action, details, ipAddress, userAgent]
            );
        } catch (error) {
            console.error('Erreur lors du logging:', error);
        }
    }

    static async getAll(page = 1, limit = 20) {
        const db = getDatabase();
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

        return {
            logs,
            total: total[0].count,
            pages: Math.ceil(total[0].count / limit)
        };
    }
}

module.exports = ActivityLog;