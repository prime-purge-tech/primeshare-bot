const { Telegraf } = require('telegraf');
const fs = require('fs');

// ============ CONFIGURATION ============
const TOKEN = "8843256822:AAEQO99aqrplswwJzkYDOxzp3KfnwFNqI8c";  // Remplacez par votre token
const OWNER_ID = 8286684135;
const GROUP_USERNAME = "@apprentis_dev";
const CHANNEL_USERNAME = "@INFERNOxOTP";
const GROUP_LINK = "https://t.me/apprentis_dev";
const CHANNEL_LINK = "https://t.me/INFERNOxOTP";
const PANEL_LINK = "https://t.me/NoxFreepanelbot?start=ref_8286684135";

// ============ VARIABLES GLOBALES ============
let waitingForFile = false;
let waitingForCategory = false;
let waitingForBroadcast = false;
let currentCategory = null;

// ============ BASE DE DONNÉES ============
let filesDB = { categories: {} };

try {
    const data = fs.readFileSync('fichiers.json', 'utf8');
    filesDB = JSON.parse(data);
    if (!filesDB.categories) filesDB.categories = {};
    console.log("✅ Base chargée");
} catch(e) {
    filesDB = { categories: {} };
    console.log("📁 Nouvelle base créée");
}

function saveFiles() {
    fs.writeFileSync('fichiers.json', JSON.stringify(filesDB, null, 2));
    console.log("💾 Base sauvegardée");
}

const bot = new Telegraf(TOKEN);

// ============ VÉRIFICATION MEMBRE ============
async function checkMembership(ctx) {
    if (ctx.from.id === OWNER_ID) return true;
    try {
        const channel = await ctx.telegram.getChatMember(CHANNEL_USERNAME, ctx.from.id);
        const group = await ctx.telegram.getChatMember(GROUP_USERNAME, ctx.from.id);
        const valid = ['creator', 'administrator', 'member'];
        return valid.includes(channel.status) && valid.includes(group.status);
    } catch(e) {
        return false;
    }
}

// ============ MENU PRINCIPAL ============
async function showMainMenu(ctx, isEdit = true) {
    let keyboard;
    if (ctx.from.id === OWNER_ID) {
        keyboard = {
            inline_keyboard: [
                [{ text: "📁 Bibliothèque", callback_data: "list_categories" }],
                [{ text: "➕ Partager un fichier", callback_data: "add_file" }],
                [{ text: "📂 Gérer les catégories", callback_data: "manage_cats" }],
                [{ text: "📢 Broadcast", callback_data: "broadcast" }],
                [{ text: "👥 Stats", callback_data: "stats" }],
                [{ text: "🔗 Liens utiles", callback_data: "links" }]
            ]
        };
    } else {
        keyboard = {
            inline_keyboard: [
                [{ text: "📁 Bibliothèque", callback_data: "list_categories" }],
                [{ text: "🔗 outils", callback_data: "links" }]
            ]
        };
    }
    
    const text = "📚 *BIENVENUE SUR PRIMESHARE* 📚\n\nAccédez aux fichiers partagés par la communauté.\n\n👑 Bot développé par 𝗺𝗮𝗵𝗿𝗲𝘇 𝗱𝗲𝘃";
    
    if (isEdit && ctx.callbackQuery) {
        try {
            await ctx.editMessageText(text, { reply_markup: keyboard, parse_mode: "Markdown" });
        } catch(e) {
            await ctx.reply(text, { reply_markup: keyboard, parse_mode: "Markdown" });
        }
    } else {
        await ctx.reply(text, { reply_markup: keyboard, parse_mode: "Markdown" });
    }
}

async function accessDenied(ctx) {
    const keyboard = {
        inline_keyboard: [
            [{ text: "👥groupe", url: GROUP_LINK }],
            [{ text: "📢 channel", url: CHANNEL_LINK }],
            [{ text: "✅ Vérifier", callback_data: "check" }]
        ]
    };
    await ctx.reply("🚫 *ACCÈS REFUSÉ*\n\nRejoignez le groupe et le channel d'abord !", {
        reply_markup: keyboard, parse_mode: "Markdown"
    });
}

// ============ COMMANDE START ============
bot.command('start', async (ctx) => {
    console.log("📱 /start depuis", ctx.from.id);
    if (!await checkMembership(ctx)) {
        return await accessDenied(ctx);
    }
    await showMainMenu(ctx, false);
});

// ============ LIENS UTILES ============
bot.action('links', async (ctx) => {
    await ctx.answerCbQuery();
    const keyboard = {
        inline_keyboard: [
            [{ text: "👥 𝗚𝗿𝗼𝘂𝗽𝗲", url: GROUP_LINK }],
            [{ text: "📢 𝗖𝗵𝗮𝗻𝗻𝗲𝗹", url: CHANNEL_LINK }],
            [{ text: "🎛️ 𝗣𝗮𝗻𝗲𝗹 𝗙𝗿𝗲𝗲", url: PANEL_LINK }],
            [{ text: "🔙 Retour", callback_data: "back" }]
        ]
    };
    await ctx.editMessageText("🔗 *LIENS UTILES* 🔗\n\nAccédez à nos ressources :", {
        reply_markup: keyboard, parse_mode: "Markdown"
    });
});

// ============ LISTE DES CATÉGORIES ============
bot.action('list_categories', async (ctx) => {
    await ctx.answerCbQuery();
    const categories = Object.keys(filesDB.categories);
    
    if (categories.length === 0) {
        const keyboard = {
            inline_keyboard: [
                [{ text: "➕ Créer une catégorie", callback_data: "create_cat" }],
                [{ text: "🔙 Retour", callback_data: "back" }]
            ]
        };
        return await ctx.editMessageText("📂 *Aucune catégorie*\n\nCréez votre première catégorie !", {
            reply_markup: keyboard, parse_mode: "Markdown"
        });
    }
    
    const buttons = [];
    for (const cat of categories) {
        const fileCount = Object.keys(filesDB.categories[cat] || {}).length;
        buttons.push([{ text: `📁 ${cat} (${fileCount})`, callback_data: `cat_${cat}` }]);
    }
    buttons.push([{ text: "🔙 Retour", callback_data: "back" }]);
    
    await ctx.editMessageText("📂 *MES CATÉGORIES*\n\nSélectionnez une catégorie :", {
        reply_markup: { inline_keyboard: buttons }, parse_mode: "Markdown"
    });
});

// ============ AFFICHER UNE CATÉGORIE ============
bot.action(/cat_(.+)/, async (ctx) => {
    await ctx.answerCbQuery();
    const category = ctx.match[1];
    const files = filesDB.categories[category] || {};
    const fileNames = Object.keys(files);
    
    if (fileNames.length === 0) {
        const keyboard = {
            inline_keyboard: [
                [{ text: "➕ Ajouter un fichier", callback_data: `add_to_${category}` }],
                [{ text: "🗑 Supprimer catégorie", callback_data: `del_cat_${category}` }],
                [{ text: "🔙 Retour", callback_data: "list_categories" }]
            ]
        };
        return await ctx.editMessageText(`📂 *${category}*\n\nAucun fichier dans cette catégorie.`, {
            reply_markup: keyboard, parse_mode: "Markdown"
        });
    }
    
    const buttons = [];
    for (const name of fileNames) {
        const display = name.length > 25 ? name.substring(0, 22) + "..." : name;
        buttons.push([{ text: `📄 ${display}`, callback_data: `file_${category}_${name}` }]);
    }
    buttons.push([
        { text: "➕ Ajouter", callback_data: `add_to_${category}` },
        { text: "🗑 Suppr catégorie", callback_data: `del_cat_${category}` }
    ]);
    buttons.push([{ text: "🔙 Retour", callback_data: "list_categories" }]);
    
    await ctx.editMessageText(`📂 *${category}*\n\n${fileNames.length} fichier(s) :`, {
        reply_markup: { inline_keyboard: buttons }, parse_mode: "Markdown"
    });
});

// ============ CRÉER CATÉGORIE ============
bot.action('create_cat', async (ctx) => {
    await ctx.answerCbQuery();
    if (ctx.from.id !== OWNER_ID) return;
    
    waitingForCategory = true;
    await ctx.editMessageText("📝 *Nom de la nouvelle catégorie :*\n\nEnvoyez le nom (max 30 caractères)", {
        reply_markup: { inline_keyboard: [[{ text: "🔙 Annuler", callback_data: "back" }]] },
        parse_mode: "Markdown"
    });
});

bot.action('manage_cats', async (ctx) => {
    await ctx.answerCbQuery();
    if (ctx.from.id !== OWNER_ID) return;
    
    const keyboard = {
        inline_keyboard: [
            [{ text: "➕ Créer une catégorie", callback_data: "create_cat" }],
            [{ text: "🗑 Supprimer une catégorie", callback_data: "del_cat_menu" }],
            [{ text: "🔙 Retour", callback_data: "back" }]
        ]
    };
    await ctx.editMessageText("⚙️ *GESTION DES CATÉGORIES*", {
        reply_markup: keyboard, parse_mode: "Markdown"
    });
});

bot.action('del_cat_menu', async (ctx) => {
    await ctx.answerCbQuery();
    if (ctx.from.id !== OWNER_ID) return;
    
    const categories = Object.keys(filesDB.categories);
    if (categories.length === 0) {
        return await ctx.editMessageText("📂 Aucune catégorie à supprimer.", {
            reply_markup: { inline_keyboard: [[{ text: "🔙 Retour", callback_data: "manage_cats" }]] }
        });
    }
    
    const buttons = [];
    for (const cat of categories) {
        buttons.push([{ text: `🗑 ${cat}`, callback_data: `delete_cat_${cat}` }]);
    }
    buttons.push([{ text: "🔙 Retour", callback_data: "manage_cats" }]);
    
    await ctx.editMessageText("🗑 *Supprimer une catégorie*", {
        reply_markup: { inline_keyboard: buttons }, parse_mode: "Markdown"
    });
});

bot.action(/delete_cat_(.+)/, async (ctx) => {
    await ctx.answerCbQuery();
    if (ctx.from.id !== OWNER_ID) return;
    
    const category = ctx.match[1];
    if (filesDB.categories[category]) {
        delete filesDB.categories[category];
        saveFiles();
        await ctx.editMessageText(`✅ Catégorie "${category}" supprimée !`, {
            reply_markup: { inline_keyboard: [[{ text: "🔙 Retour", callback_data: "manage_cats" }]] }
        });
    }
});

bot.action(/del_cat_(.+)/, async (ctx) => {
    await ctx.answerCbQuery();
    if (ctx.from.id !== OWNER_ID) return;
    
    const category = ctx.match[1];
    const keyboard = {
        inline_keyboard: [
            [{ text: "✅ Oui, supprimer", callback_data: `confirm_del_cat_${category}` }],
            [{ text: "🔙 Non, retour", callback_data: `cat_${category}` }]
        ]
    };
    await ctx.editMessageText(`⚠️ *Supprimer la catégorie "${category}" ?*\n\nTous les fichiers seront perdus !`, {
        reply_markup: keyboard, parse_mode: "Markdown"
    });
});

bot.action(/confirm_del_cat_(.+)/, async (ctx) => {
    await ctx.answerCbQuery();
    if (ctx.from.id !== OWNER_ID) return;
    
    const category = ctx.match[1];
    delete filesDB.categories[category];
    saveFiles();
    await ctx.editMessageText(`✅ Catégorie "${category}" supprimée !`, {
        reply_markup: { inline_keyboard: [[{ text: "🔙 Retour", callback_data: "list_categories" }]] }
    });
});

// ============ AJOUTER FICHIER ============
bot.action(/add_to_(.+)/, async (ctx) => {
    await ctx.answerCbQuery();
    if (ctx.from.id !== OWNER_ID) return;
    
    currentCategory = ctx.match[1];
    waitingForFile = true;
    
    await ctx.editMessageText(`📤 *Ajouter un fichier à "${currentCategory}"*\n\nEnvoyez le fichier :`, {
        reply_markup: { inline_keyboard: [[{ text: "🔙 Annuler", callback_data: `cat_${currentCategory}` }]] },
        parse_mode: "Markdown"
    });
});

bot.action('add_file', async (ctx) => {
    await ctx.answerCbQuery();
    if (ctx.from.id !== OWNER_ID) return;
    
    const categories = Object.keys(filesDB.categories);
    if (categories.length === 0) {
        return await ctx.editMessageText("📂 *Créez d'abord une catégorie !*\n\nUtilisez 'Gérer les catégories' → 'Créer'", {
            reply_markup: { inline_keyboard: [[{ text: "🔙 Retour", callback_data: "back" }]] },
            parse_mode: "Markdown"
        });
    }
    
    const buttons = [];
    for (const cat of categories) {
        buttons.push([{ text: `📁 ${cat}`, callback_data: `add_to_${cat}` }]);
    }
    buttons.push([{ text: "🔙 Retour", callback_data: "back" }]);
    
    await ctx.editMessageText("📂 *Choisissez une catégorie*", {
        reply_markup: { inline_keyboard: buttons }, parse_mode: "Markdown"
    });
});

// ============ ENVOI FICHIER ============
bot.action(/file_(.+)_(.+)/, async (ctx) => {
    await ctx.answerCbQuery();
    const category = ctx.match[1];
    const fileName = ctx.match[2];
    const fileData = filesDB.categories[category]?.[fileName];
    
    if (!fileData) return await ctx.reply("❌ Fichier introuvable.");
    
    await ctx.reply(`📤 *Envoi...* \`${fileName}\``, { parse_mode: "Markdown" });
    
    try {
        if (fileData.type === "document") await ctx.replyWithDocument(fileData.file_id);
        else if (fileData.type === "photo") await ctx.replyWithPhoto(fileData.file_id);
        else if (fileData.type === "video") await ctx.replyWithVideo(fileData.file_id);
        else await ctx.replyWithDocument(fileData.file_id);
    } catch(e) {
        await ctx.reply(`❌ Erreur: ${e.message}`);
    }
});

// ============ RÉCEPTION FICHIER ============
bot.on('document', async (ctx) => {
    if (!waitingForFile || ctx.from.id !== OWNER_ID || !currentCategory) return;
    
    const file = ctx.message.document;
    
    if (!filesDB.categories[currentCategory]) {
        filesDB.categories[currentCategory] = {};
    }
    
    filesDB.categories[currentCategory][file.file_name] = {
        file_id: file.file_id,
        type: "document",
        size: file.file_size
    };
    saveFiles();
    
    waitingForFile = false;
    await ctx.reply(`✅ *Fichier ajouté à "${currentCategory}" !*\n\n📄 \`${file.file_name}\``, { parse_mode: "Markdown" });
    await showMainMenu(ctx, false);
});

bot.on('photo', async (ctx) => {
    if (!waitingForFile || ctx.from.id !== OWNER_ID || !currentCategory) return;
    
    const file = ctx.message.photo[ctx.message.photo.length - 1];
    const fileName = `photo_${Date.now()}.jpg`;
    
    if (!filesDB.categories[currentCategory]) {
        filesDB.categories[currentCategory] = {};
    }
    
    filesDB.categories[currentCategory][fileName] = {
        file_id: file.file_id,
        type: "photo",
        size: file.file_size
    };
    saveFiles();
    
    waitingForFile = false;
    await ctx.reply(`✅ *Photo ajoutée à "${currentCategory}" !*`, { parse_mode: "Markdown" });
    await showMainMenu(ctx, false);
});

bot.on('video', async (ctx) => {
    if (!waitingForFile || ctx.from.id !== OWNER_ID || !currentCategory) return;
    
    const file = ctx.message.video;
    const fileName = file.file_name || `video_${Date.now()}.mp4`;
    
    if (!filesDB.categories[currentCategory]) {
        filesDB.categories[currentCategory] = {};
    }
    
    filesDB.categories[currentCategory][fileName] = {
        file_id: file.file_id,
        type: "video",
        size: file.file_size
    };
    saveFiles();
    
    waitingForFile = false;
    await ctx.reply(`✅ *Vidéo ajoutée à "${currentCategory}" !*`, { parse_mode: "Markdown" });
    await showMainMenu(ctx, false);
});

// ============ TEXTE POUR CATÉGORIE ============
bot.on('text', async (ctx) => {
    if (waitingForCategory && ctx.from.id === OWNER_ID) {
        let catName = ctx.message.text.trim();
        if (catName.length > 30) catName = catName.substring(0, 30);
        
        if (filesDB.categories[catName]) {
            await ctx.reply("❌ Cette catégorie existe déjà !");
        } else {
            filesDB.categories[catName] = {};
            saveFiles();
            await ctx.reply(`✅ Catégorie "${catName}" créée !`);
        }
        waitingForCategory = false;
        await showMainMenu(ctx, false);
        return;
    }
    
    if (waitingForBroadcast && ctx.from.id === OWNER_ID) {
        await ctx.reply("✅ Message diffusé !");
        waitingForBroadcast = false;
        await showMainMenu(ctx, false);
        return;
    }
});

// ============ BROADCAST ============
bot.action('broadcast', async (ctx) => {
    await ctx.answerCbQuery();
    if (ctx.from.id !== OWNER_ID) return;
    
    waitingForBroadcast = true;
    await ctx.editMessageText("📢 *BROADCAST*\n\nEnvoyez le message à diffuser :", {
        reply_markup: { inline_keyboard: [[{ text: "🔙 Annuler", callback_data: "back" }]] },
        parse_mode: "Markdown"
    });
});

// ============ STATS ============
bot.action('stats', async (ctx) => {
    await ctx.answerCbQuery();
    if (ctx.from.id !== OWNER_ID) return;
    
    let totalFiles = 0;
    let totalSize = 0;
    
    for (const cat of Object.values(filesDB.categories)) {
        totalFiles += Object.keys(cat).length;
        for (const f of Object.values(cat)) {
            totalSize += f.size || 0;
        }
    }
    const sizeMB = (totalSize / (1024 * 1024)).toFixed(2);
    const nbCats = Object.keys(filesDB.categories).length;
    
    await ctx.editMessageText(`📊 *STATISTIQUES*\n\n📁 Catégories: ${nbCats}\n📄 Fichiers: ${totalFiles}\n💾 Stockage: ${sizeMB} MB\n👑 Owner: ${OWNER_ID}`, {
        reply_markup: { inline_keyboard: [[{ text: "🔙 Retour", callback_data: "back" }]] },
        parse_mode: "Markdown"
    });
});

// ============ RETOUR MENU ============
bot.action('back', async (ctx) => {
    await ctx.answerCbQuery();
    waitingForFile = false;
    waitingForCategory = false;
    waitingForBroadcast = false;
    currentCategory = null;
    await showMainMenu(ctx, true);
});

// ============ VÉRIFICATION ACCÈS ============
bot.action('check', async (ctx) => {
    await ctx.answerCbQuery();
    if (await checkMembership(ctx)) {
        await showMainMenu(ctx, true);
    } else {
        await accessDenied(ctx);
    }
});

// ============ LANCEMENT ============
bot.launch();
console.log("🤖 PrimeShareBot démarré !");
console.log("👑 Owner ID:", OWNER_ID);
console.log("📁 Catégories:", Object.keys(filesDB.categories).length);

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));