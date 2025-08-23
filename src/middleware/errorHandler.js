// Gestionnaire d'erreur global
const errorHandler = (error, req, res, next) => {
    console.error('Erreur non gérée:', error);
    
    // Erreur de validation MySQL
    if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'Données en conflit' });
    }
    
    // Erreur de connexion MySQL
    if (error.code === 'ECONNREFUSED') {
        return res.status(503).json({ error: 'Service temporairement indisponible' });
    }
    
    res.status(500).json({ error: 'Erreur interne du serveur' });
};

module.exports = errorHandler;