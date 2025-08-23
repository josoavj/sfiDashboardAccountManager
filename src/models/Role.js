const { getDatabase } = require('../config/database');

class Role {
    static async findByName(name) {
        const db = getDatabase();
        const [roles] = await db.execute('SELECT id FROM roles WHERE name = ?', [name]);
        return roles[0] || null;
    }

    static async getAll() {
        const db = getDatabase();
        const [roles] = await db.execute('SELECT * FROM roles ORDER BY name');
        return roles;
    }
}

module.exports = Role;