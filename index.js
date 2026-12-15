const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const http = require('http');
const puppeteer = require('puppeteer');

let lastQR = null;

// بنحفظ أوقات رسائل كل عضو
const userMsgTimes = new Map();

// رقم المشرف - مستثنى من كل القوانين
const ADMIN = '970567169677@c.us';

const PORT = process.env.PORT || 3000;
http.createServer(async (req, res) => {
    if (req.url === '/qr') {
        if (!lastQR) {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            return res.end('<h1>لسه ما طلع QR...</h1><p>استنى دقيقة واعمل تحديث</p>');
        }
        const img = await qrcode.toBuffer(lastQR, { width: 500, margin: 2 });
        res.writeHead(200, { 'Content-Type': 'image/png' });
        return res.end(img);
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h1>Bot is running ✅</h1><p>افتح <a href="/qr">/qr</a></p>');
}).listen(PORT, () => console.log(`Server on ${PORT}`));

const client = new Client({
    authStrategy: new LocalAuth({ dataPath: './.wwebjs_auth' }),
    puppeteer: {
        executablePath: puppeteer.executablePath(),
        headless: true,
        timeout: 120000,
        args: ['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-first-run','--no-zygote','--single-process']
    },
    authTimeoutMs: 120000,
    qrMaxRetries: 10,
    takeoverOnConflict: true
});

client.on('qr', (qr) => { lastQR = qr; console.log('QR RECEIVED'); });
client.on('ready', () => { console.log('Bot is ready'); lastQR = null; });
client.on('authenticated', () => console.log('Authenticated'));
client.on('disconnected', (r) => console.log('Disconnected:', r));

client.on('message', async (msg) => {
    try {
        const chat = await msg.getChat();
        // جروب فقط
        if (!chat.isGroup) return;
        if (msg.fromMe) return;

        const body = msg.body.trim().toLowerCase();
        // أمر فحص بس للمشرف
        if (body === '!ping') {
            await msg.reply('البوت شغال ✅ - بيطبق قانون 5 رسائل باليوم');
            return;
        }

        const authorId = msg.author || msg.from;

        // المشرف مستثنى - بيبعت براحته
        if (authorId === ADMIN) return;

        const now = Date.now();
        const groupId = chat.id._serialized;
        const key = groupId + '_' + authorId;

        // نجيب كل أوقات رسائل هاد العضو
        let times = userMsgTimes.get(key) || [];

        // نمسح رسائل الأيام القديمة - بنخلي بس رسائل اليوم
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        times = times.filter(t => t >= startOfDay.getTime());

        // نحسب كم رسالة بعت بآخر 30 دقيقة
        const last30Min = times.filter(t => now - t < 30 * 60 * 1000);

        // القانون 1 - من التعليمات: الرسائل لازم تكون متباعدة، مش دفعة وحدة
        // ممنوع أكثر من رسالتين كل 30 دقيقة
        if (last30Min.length >= 2) {
            await msg.delete(true);
            await chat.sendMessage(`⏳ @${authorId.split('@')[0]} الرجاء التباعد بين الرسائل، ممنوع أكثر من رسالتين كل 30 دقيقة، حسب تعليمات المجموعة.`, { mentions: [authorId] });
            console.log('حذف - أكثر من 2 كل 30 دقيقة:', authorId);
            return;
        }

        // القانون 2 - من التعليمات: 5 رسائل باليوم كحد أقصى
        if (times.length >= 5) {
            await msg.delete(true);
            await chat.sendMessage(`⚠️ @${authorId.split('@')[0]} وصلت للحد الأقصى اليوم (5 رسائل في اليوم الواحد)، بكرا بتقدر ترسل من جديد.`, { mentions: [authorId] });
            console.log('حذف - تجاوز 5 باليوم:', authorId);
            return;
        }

        // مسموح - بنسجل وقت الرسالة
        times.push(now);
        userMsgTimes.set(key, times);
        console.log(`رسالة مقبولة ${times.length}/5 اليوم، و ${last30Min.length + 1}/2 كل 30 دقيقة - من ${authorId}`);

    } catch (e) {
        console.log('Error:', e.message);
    }
});

client.initialize();
console.log('Starting bot...');
