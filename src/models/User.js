const { getDatabase } = require('../config/database');
const bcrypt = require('bcrypt');

class User {
    static async findByCredentials(login) {
        const db = getDatabase();
        const [users] = await db.execute(`
            SELECT u.*, r.name as role_name 
            FROM users u 
            JOIN roles r ON u.role_id = r.id 
            WHERE (u.username = ? OR u.email = ?) AND u.is_active = TRUE
        `, [login, login]);
        
        return users[0] || null;
    }

    static async findById(id) {
        const db = getDatabase();
        const [users] = await db.execute('SELECT * FROM user_details WHERE id = ?', [id]);
        return users[0] || null;
    }

    static async findByUsername(username) {
        const db = getDatabase();
        const [users] = await db.execute('SELECT id FROM users WHERE username = ?', [username]);
        return users[0] || null;
    }

    static async findByEmail(email) {
        const db = getDatabase();
        const [users] = await db.execute('SELECT id FROM users WHERE email = ?', [email]);
        return users[0] || null;
    }

    static async create(userData) {
        const db = getDatabase();
        const { username, email, password, firstName, lastName, roleId } = userData;
        
        const passwordHash = await bcrypt.hash(password, parseInt(process.env.SALT_ROUNDS) || 10);
        
        const [result] = await db.execute(`
            INSERT INTO users (username, email, password_hash, first_name, last_name, role_id) 
            VALUES (?, ?, ?, ?, ?, ?)
        `, [username, email, passwordHash, firstName, lastName, roleId]);
        
        return result.insertId;
    }

    static async updateProfile(userId, profileData) {
        const db = getDatabase();
        const { firstName, lastName, email } = profileData;
        
        await db.execute(`
            UPDATE users 
            SET first_name = ?, last_name = ?, email = ?, updated_at = NOW()
            WHERE id = ?
        `, [firstName, lastName, email, userId]);
    }

    static async updatePassword(userId, newPasswordHash) {
        const db = getDatabase();
        await db.execute(
            'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?',
            [newPasswordHash, userId]
        );
    }

    static async updateLastLogin(userId) {
        const db = getDatabase();
        await db.execute('UPDATE users SET last_login = NOW() WHERE id = ?', [userId]);
    }

    static async toggleStatus(userId) {
        const db = getDatabase();
        const [users] = await db.execute('SELECT is_active, username FROM users WHERE id = ?', [userId]);
        
        if (users.length === 0) {
            throw new Error('Utilisateur non trouvé');
        }

        const currentStatus = users[0].is_active;
        const newStatus = !currentStatus;

        await db.execute('UPDATE users SET is_active = ? WHERE id = ?', [newStatus, userId]);
        
        return { newStatus, username: users[0].username };
    }

    static async delete(userId) {
        const db = getDatabase();
        const [users] = await db.execute('SELECT username FROM users WHERE id = ?', [userId]);
        
        if (users.length === 0) {
            throw new Error('Utilisateur non trouvé');
        }

        await db.execute('DELETE FROM users WHERE id = ?', [userId]);
        return users[0].username;
    }

    static async getAll(page = 1, limit = 10) {
        const db = getDatabase();
        const offset = (page - 1) * limit;

        const [users] = await db.execute(`
            SELECT * FROM user_details 
            ORDER BY created_at DESC 
            LIMIT ? OFFSET ?
        `, [limit, offset]);

        const [total] = await db.execute('SELECT COUNT(*) as count FROM users');
        
        return {
            users,
            total: total[0].count,
            pages: Math.ceil(total[0].count / limit)
        };
    }

    static async getStats() {
        const db = getDatabase();
        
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

        return {
            totalUsers: totalUsers[0].count,
            activeUsers: activeUsers[0].count,
            recentLogins: recentLogins[0].count,
            usersByRole: roles
        };
    }

    static async verifyPassword(plainPassword, hashedPassword) {
        return await bcrypt.compare(plainPassword, hashedPassword);
    }
}

module.exports = User;