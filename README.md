## Description

- Account manager 
- **Techno:** ReactJS, ExpressJS

## Contributors

- **[josoavj](https://github.com/josoavj)**
- **[haritsimba](https://github.com/haritsimba)**


## 🏗️ Architecture

```
src/
├── config/          # Configuration (base de données)
├── models/          # Modèles de données (User, Role, Session, ActivityLog)
├── controllers/     # Logique métier (Auth, User, Admin)
├── middleware/      # Middlewares (authentification, validation, erreurs)
├── routes/          # Définition des routes
├── utils/           # Utilitaires (validation, etc.)
└── app.js           # Configuration de l'application Express
```

## 🚀 Installation

1. **Cloner le projet**
```bash
git clone https://github.com/josoavj/sfiDashboardAccountManager.git
cd sfiDashboardAccountManager
```

2. **Installer les dépendances**
```bash
npm install
```

3. **Configuration de l'environnement**
```bash
cp .env.example .env
# Modifier les variables dans .env
```

4. **Créer la base de données**
```bash
cd "Script Database"
mariadb -u db_user -p -e "source Account.sql"
```

5. **Démarrer le serveur**
```bash
npm start
```

## 📝 API Endpoints

### Authentification
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `POST /api/auth/logout` - Déconnexion (protégé)

### Utilisateur
- `GET /api/user/profile` - Profil utilisateur (protégé)
- `PUT /api/user/profile` - Modifier le profil (protégé)
- `PUT /api/user/change-password` - Changer le mot de passe (protégé)

### Administration
- `GET /api/admin/users` - Lister les utilisateurs (admin)
- `PUT /api/admin/users/:id/toggle-status` - Activer/désactiver un utilisateur (admin)
- `DELETE /api/admin/users/:id` - Supprimer un utilisateur (admin)
- `GET /api/admin/stats` - Statistiques (admin)
- `GET /api/admin/activity-logs` - Logs d'activité (admin)

### Utilitaires
- `GET /api/health` - Vérification de l'état de l'API

## 🔐 Sécurité

- Hachage des mots de passe avec bcrypt
- Gestion des sessions avec tokens sécurisés
- Rate limiting sur les routes sensibles
- Validation des données avec Joi
- Logs d'activité complets

## 🛠️ Technologies

- **Node.js** - Runtime JavaScript
- **Express.js** - Framework web
- **MySQL** - Base de données
- **bcrypt** - Hachage des mots de passe
- **Joi** - Validation des données
- **express-rate-limit** - Limitation du taux de requêtes

## 📋 Variables d'environnement

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=user_management_db
PORT=3000
NODE_ENV=development
SALT_ROUNDS=10
SESSION_EXPIRY_HOURS=24
```

## 📊 Structure de la base de données

- `roles` - Rôles des utilisateurs
- `users` - Informations des utilisateurs
- `user_sessions` - Sessions actives
- `activity_logs` - Journaux d'activité
- `user_details` - Vue combinée des utilisateurs et rôles
