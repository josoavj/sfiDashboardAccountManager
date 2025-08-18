-- Script SQL pour la gestion des comptes utilisateurs et administrateurs
-- Compatible avec MySQL/MariaDB

-- Création de la base de données
CREATE DATABASE IF NOT EXISTS user_management_db;
USE user_management_db;

-- Table des rôles
CREATE TABLE roles (
                       id INT AUTO_INCREMENT PRIMARY KEY,
                       name VARCHAR(50) NOT NULL UNIQUE,
                       description VARCHAR(255),
                       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des utilisateurs
CREATE TABLE users (
                       id INT AUTO_INCREMENT PRIMARY KEY,
                       username VARCHAR(50) NOT NULL UNIQUE,
                       email VARCHAR(100) NOT NULL UNIQUE,
                       password_hash VARCHAR(255) NOT NULL,
                       first_name VARCHAR(100),
                       last_name VARCHAR(100),
                       role_id INT NOT NULL,
                       is_active BOOLEAN DEFAULT TRUE,
                       email_verified BOOLEAN DEFAULT FALSE,
                       last_login TIMESTAMP NULL,
                       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                       updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                       FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT
);

-- Table des sessions (pour la gestion des tokens)
CREATE TABLE user_sessions (
                               id INT AUTO_INCREMENT PRIMARY KEY,
                               user_id INT NOT NULL,
                               token VARCHAR(255) NOT NULL UNIQUE,
                               expires_at TIMESTAMP NOT NULL,
                               created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                               FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Table de logs des activités
CREATE TABLE activity_logs (
                               id INT AUTO_INCREMENT PRIMARY KEY,
                               user_id INT,
                               action VARCHAR(100) NOT NULL,
                               details TEXT,
                               ip_address VARCHAR(45),
                               user_agent TEXT,
                               created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                               FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Insertion des rôles par défaut
INSERT INTO roles (name, description) VALUES
                                          ('admin', 'Administrateur avec tous les privilèges'),
                                          ('user', 'Utilisateur standard'),
                                          ('moderator', 'Modérateur avec privilèges limités');

-- Création d'un utilisateur administrateur par défaut
-- Mot de passe: admin123 (hash bcrypt avec salt 10)
INSERT INTO users (username, email, password_hash, first_name, last_name, role_id, email_verified) VALUES
-- IMPORTANT: Pour des raisons de sécurité, aucun utilisateur administrateur par défaut n'est créé.
-- Après l'installation, veuillez créer un compte administrateur avec un mot de passe fort en utilisant un outil de hachage bcrypt.
-- Exemple de commande pour générer un hash bcrypt (à exécuter dans votre terminal) :
--   node -e "console.log(require('bcrypt').hashSync('VOTRE_MOT_DE_PASSE', 10))"

-- Index pour optimiser les performances
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_role ON users(role_id);
CREATE INDEX idx_sessions_token ON user_sessions(token);
CREATE INDEX idx_sessions_user ON user_sessions(user_id);
CREATE INDEX idx_logs_user ON activity_logs(user_id);
CREATE INDEX idx_logs_action ON activity_logs(action);

-- Vue pour les informations utilisateur complètes
CREATE VIEW user_details AS
SELECT
    u.id,
    u.username,
    u.email,
    u.first_name,
    u.last_name,
    r.name as role_name,
    u.is_active,
    u.email_verified,
    u.last_login,
    u.created_at,
    u.updated_at
FROM users u
         LEFT JOIN roles r ON u.role_id = r.id;