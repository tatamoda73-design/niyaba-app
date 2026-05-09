const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');

let mainWindow;
let db;

// تهيئة قاعدة البيانات
function initDatabase() {
    const dbPath = path.join(app.getPath('userData'), 'niyaba.db');
    db = new sqlite3.Database(dbPath);
    db.run(`CREATE TABLE IF NOT EXISTS appeals (
        id TEXT PRIMARY KEY,
        fileName TEXT,
        content TEXT,
        fileData BLOB,
        uploadedAt TEXT
    )`);
    console.log('قاعدة البيانات موجودة في:', dbPath);
}

// إنشاء نافذة التطبيق
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true
        },
        icon: path.join(__dirname, 'icon.ico'), // يمكنك إضافة أيقونة لاحقاً
        title: 'نيابة النقض - النظام الذكي'
    });
    mainWindow.loadFile('index.html');
    // فتح أدوات المطور (يمكنك إزالة هذا السطر في الإصدار النهائي)
    // mainWindow.webContents.openDevTools();
}

// عند جاهزية التطبيق
app.whenReady().then(() => {
    initDatabase();
    createWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

// ------------------- معالجات IPC (الاتصال بين الواجهة وقاعدة البيانات) -------------------

// حفظ طعن جديد
ipcMain.handle('save-appeal', async (event, appeal) => {
    return new Promise((resolve, reject) => {
        const stmt = db.prepare(`INSERT OR REPLACE INTO appeals (id, fileName, content, fileData, uploadedAt) VALUES (?, ?, ?, ?, ?)`);
        stmt.run(appeal.id, appeal.fileName, appeal.content, appeal.fileData, appeal.uploadedAt, function(err) {
            if (err) reject(err);
            else resolve(true);
        });
        stmt.finalize();
    });
});

// جلب جميع الطعون
ipcMain.handle('get-all-appeals', async () => {
    return new Promise((resolve, reject) => {
        db.all(`SELECT * FROM appeals`, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
});

// مسح جميع البيانات
ipcMain.handle('clear-all-appeals', async () => {
    return new Promise((resolve, reject) => {
        db.run(`DELETE FROM appeals`, (err) => {
            if (err) reject(err);
            else resolve(true);
        });
    });
});

// تصدير قاعدة البيانات كاملة (مع الملفات)
ipcMain.handle('export-database', async (event, data) => {
    const { filePath } = await dialog.showSaveDialog({
        title: 'حفظ قاعدة البيانات',
        defaultPath: `niyaba_backup_${Date.now()}.json`,
        filters: [{ name: 'JSON', extensions: ['json'] }]
    });
    if (filePath) {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
        return true;
    }
    return false;
});

// استيراد قاعدة بيانات (سيتم مسح القديمة ثم إضافة الجديدة)
ipcMain.handle('import-database', async (event, fileContent) => {
    const imported = JSON.parse(fileContent);
    // مسح الجدول أولاً
    await new Promise((resolve, reject) => {
        db.run(`DELETE FROM appeals`, (err) => {
            if (err) reject(err);
            else resolve();
        });
    });
    // إدخال البيانات الجديدة
    for (const item of imported) {
        await new Promise((resolve, reject) => {
            const stmt = db.prepare(`INSERT INTO appeals (id, fileName, content, fileData, uploadedAt) VALUES (?, ?, ?, ?, ?)`);
            stmt.run(item.id, item.fileName, item.content, item.fileData, item.uploadedAt, (err) => {
                if (err) reject(err);
                else resolve();
            });
            stmt.finalize();
        });
    }
    return imported.length;
});