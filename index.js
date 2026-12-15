const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const http = require('http');

// سيرفر صغير عشان Render ما يطفي الخدمة
const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Bot is running!');
}).listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

const client = new Client({
    authStrategy: new LocalAuth({
        dataPath: './.wwebjs_auth'
    }),
    puppeteer: {
        headless: true,
        timeout: 120000,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--single-process',
            '--disable-extensions',
            '--disable-background-timer-throttling',
            '--disable-backgrounding-occluded-windows',
            '--disable-renderer-backgrounding'
        ]
    },
    authTimeoutMs: 120000,
    qrMaxRetries: 10,
    takeoverOnConflict: true,
    restartOnAuthFail: true
});

client.on('qr', (qr) => {
    console.log('QR RECEIVED - امسح الكود من واتساب:');
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('✅ Bot is ready! البوت جاهز');
});

client.on('authenticated', () => {
    console.log('✅ Authenticated - تم تسجيل الدخول');
});

client.on('auth_failure', (msg) => {
    console.log('❌ Auth failure:', msg);
});

client.on('disconnected', (reason) => {
    console.log('❌ Disconnected:', reason);
});

// أوامر البوت
client.on('message', async (msg) => {
    try {
        const body = msg.body.trim().toLowerCase();
        const chat = await msg.getChat();

        // لا يرد على القروبات ولا على رسائله هو
        if (chat.isGroup || msg.fromMe) return;

        if (body === '!ping' || body === 'ping') {
            await msg.reply('pong 🏓 البوت شغال');
        }
        else if (body === '!help' || body === 'مساعدة' || body === '!مساعدة') {
            await msg.reply(
                `*أوامر البوت:*\n` +
                `!ping - فحص البوت\n` +
                `!help - قائمة الأوامر\n` +
                `!وقت - الوقت الحالي`
            );
        }
        else if (body === '!وقت' || body === '!time') {
            await msg.reply('الوقت الآن: ' + new Date().toLocaleString('ar-EG', { timeZone: 'Asia/Gaza' }));
        }
        else if (body === 'السلام عليكم' || body === 'سلام') {
            await msg.reply('وعليكم السلام ورحمة الله وبركاته 👋');
        }
    } catch (err) {
        console.log('Error in message handler:', err.message);
    }
});

client.initialize();
console.log('🚀 Starting bot... جاري تشغيل البوت');
