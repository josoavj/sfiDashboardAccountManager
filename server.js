const app = require('./src/app');
const config = require('./src/config/database');

const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        // Initialiser la connexion à la base de données
        await config.initDatabase();
        
        app.listen(PORT, () => {
            console.log(`🚀 Serveur démarré sur le port ${PORT}`);
            console.log(`📡 API disponible sur http://localhost:${PORT}/api`);
        });
    } catch (error) {
        console.error('❌ Erreur lors du démarrage:', error);
        process.exit(1);
    }
}

startServer();