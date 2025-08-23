const { getDatabase } = require('../config/database');
const crypto = require('crypto');

class Session {
    static async create(userId, expiryHours = 24) {
        const db = getDatabase();
        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + expiryHours * 60 * 60 * 1000);
        
        await db.execute(
            'INSERT INTO user_sessions (user_id, token, expires_at) VALUES (?, ?, ?)',
            [userId, token, expiresAt]
        );
        
        return token;
    }

    static async findByToken(token) {
        const db = getDatabase();
        const [sessions] = await db.execute(`
            SELECT s.*, u.id, u.username, r.name as role_name
            FROM user_sessions s
            JOIN users u ON s.user_id = u.id
            JOIN roles r ON u.role_id = r.id
            WHERE s.token = ? AND s.expires_at > NOW() AND u.is_active = TRUE
        `, [token]);
        
        return sessions[0] || null;
    }

    static async delete(token) {
        const db = getDatabase();
        await db.execute('DELETE FROM user_sessions WHERE token = ?', [token]);
    }

    static async cleanup() {
        const db = getDatabase();
        await db.execute('DELETE FROM user_sessions WHERE expires_at < NOW()');
    }
}

module.exports = Session;