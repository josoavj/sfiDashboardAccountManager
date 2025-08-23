const mysql = require('mysql2/promise');

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'user_management_db'
};

let db;

async function initDatabase() {
    try {
        db = await mysql.createConnection(dbConfig);
        console.log('✅ Connexion à la base de données établie');
        return db;
    } catch (error) {
        console.error('❌ Erreur de connexion à la base de données:', error);
        throw error;
    }
}

function getDatabase() {
    if (!db) {
        throw new Error('Base de données non initialisée');
    }
    return db;
}

module.exports = {
    initDatabase,
    getDatabase
};