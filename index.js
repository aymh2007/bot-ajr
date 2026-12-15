const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const http = require('http');

let lastQR = null;

// سيرفر لعرض الـ QR كصورة
const PORT = process.env.PORT || 3000;
http.createServer(async (req, res) => {
    if (req.url === '/qr') {
        if (!lastQR) {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            return res.end('<h1>لسه ما طلع QR...</h1><p>استنى دقيقة واعمل تحديث للصفحة</p>');
        }
        try {
            const img = await qrcode.toBuffer(lastQR, { width: 500, margin: 2 });
            res.writeHead(200, { 'Content-Type': 'image/png' });
            return res.end(img);
        } catch (e) {
            res.writeHead(500);
            return res.end('Error');
        }
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h1>Bot is running! البوت شغال ✅</h1><p>لربط واتساب افتح <a href="/qr">/qr</a></p>');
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
    lastQR = qr;
    console.log('QR RECEIVED - افتح رابط الموقع /qr وامسحه');
});

client.on('ready', () => {
    console.log('✅ Bot is ready! البوت جاهز');
    lastQR = null;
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

client.on('message', async (msg) => {
    try {
        const body = msg.body.trim().toLowerCase();
        const chat = await msg.getChat();
        if (chat.isGroup || msg.fromMe) return;

        if (body === '!ping' || body === 'ping') {
            await msg.reply('pong 🏓 البوت شغال');
        }
        else if (body === '!help' || body === 'مساعدة' || body === '!مساعدة') {
            await msg.reply(`*أوامر البوت:*\n!ping - فحص البوت\n!help - قائمة الأوامر\n!وقت - الوقت الحالي`);
        }
        else if (body === '!وقت' || body === '!time') {
            await msg.reply('الوقت الآن: ' + new Date().toLocaleString('ar-EG', { timeZone: 'Asia/Gaza' }));
        }
        else if (body === 'السلام عليكم' || body === 'سلام') {
            await msg.reply('وعليكم السلام ورحمة الله وبركاته 👋');
        }
    } catch (err) {
        console.log('Error:', err.message);
    }
});

client.initialize();
console.log('🚀 Starting bot...');
