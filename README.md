# 📚 PrimeShare Bot

<div align="center">
  
  ![Version](https://img.shields.io/badge/version-1.0.0-blue)
  ![Node](https://img.shields.io/badge/node-18+-green)
  ![Telegram](https://img.shields.io/badge/Telegram-Bot-blue)
  ![License](https://img.shields.io/badge/license-MIT-green)

  **PrimeShare - Le bot de partage de fichiers nouvelle génération**

  [🇫🇷 Français](#français) | [🇬🇧 English](#english)

</div>

---

## 🇫🇷 Français

### 📝 Description

**PrimeShare** est un bot Telegram puissant qui permet aux propriétaires de partager des fichiers et aux membres d'y accéder facilement. Idéal pour les communautés, les groupes d'apprentissage et les chaînes de partage de ressources.

### ✨ Fonctionnalités

| Fonctionnalité | Description |
|----------------|-------------|
| 📁 **Bibliothèque** | Accès à tous les fichiers partagés |
| 📂 **Catégories** | Organisation des fichiers par catégorie |
| ➕ **Partage** | Upload de documents, photos, vidéos |
| 🗑️ **Suppression** | Gestion complète des fichiers |
| 👥 **Stats** | Statistiques détaillées |
| 📢 **Broadcast** | Envoi de messages à tous les utilisateurs |
| 🔗 **Liens utiles** | Accès rapide aux ressources |
| ✅ **Vérification** | Contrôle d'accès via groupe/canal |

### 🎯 Commandes

| Commande | Description |
|----------|-------------|
| `/start` | Démarrer le bot et afficher le menu |
| `/broadcast` | Diffuser un message (owner uniquement) |

### 🔐 Accès

- Le bot vérifie automatiquement si l'utilisateur a rejoint :
  - Le groupe requis
  - Le canal requis
- Le propriétaire a un accès complet avec des fonctionnalités supplémentaires

### 🛠️ Technologies utilisées

- **Node.js** - Runtime JavaScript
- **Telegraf** - Framework Telegram Bot
- **JSON** - Stockage des données

### 📦 Installation

#### Prérequis
- Node.js 18+ installé
- Un compte Telegram
- Un token de bot (via [@BotFather](https://t.me/BotFather))

#### Étapes d'installation

1. **Cloner le dépôt**
```bash
git clone https://github.com/votre-username/primeshare-bot.git
cd primeshare-bot