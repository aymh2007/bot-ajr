const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const GROUP_NAME = 'اصبر ولك الأجر';
const COOLDOWN_MINUTES = 30;
const lastMessageTime = new Map();

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--single-process',
            '--disable-gpu'
        ]
    }
});

client.on('qr', (qr) => {
    console.log('=== امسح كود QR هذا ===');
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('✅ البوت جاهز وشغال!');
    console.log('المجموعة المستهدفة:', GROUP_NAME);
});

client.on('message', async (msg) => {
    try {
        const chat = await msg.getChat();
        
        // بس مجموعة اصبر ولك الأجر
        if (!chat.isGroup) return;
        if (chat.name !== GROUP_NAME) return;

        // تجاهل رسائل البوت نفسه
        if (msg.fromMe) return;

        const body = msg.body ? msg.body.trim() : '';
        const sender = msg.author || msg.from;
        const now = Date.now();

        // تجاهل الملصقات والصور والفيديو - ما بتنحسب
        if (msg.hasMedia || msg.type === 'sticker') {
            // الملصقات والصور مسموحة دائما
            if (body === '!القوانين' || body === '!متبقي') {
                // كمل للاوامر تحت
            } else {
                return;
            }
        }

        // أمر القوانين
        if (body === '!القوانين') {
            await msg.reply(
                '📜 *قوانين مجموعة اصبر ولك الأجر*\n\n' +
                '1️⃣ مسموح رسالة واحدة كل 30 دقيقة\n' +
                '2️⃣ الملصقات والصور ما بتنحسب\n' +
                '3️⃣ اكتب !متبقي لتعرف كم ضايلك\n\n' +
                'اصبر ولك الأجر 🤲'
            );
            return;
        }

        // أمر متبقي
        if (body === '!متبقي') {
            const last = lastMessageTime.get(sender);
            if (!last) {
                await msg.reply('✅ بتقدر تبعت هلأ، ما بعتت أي رسالة من قبل.');
                return;
            }
            const diffMin = Math.floor((now - last) / 60000);
            const remaining = COOLDOWN_MINUTES - diffMin;
            if (remaining <= 0) {
                await msg.reply('✅ بتقدر تبعت هلأ، خلصت الـ 30 دقيقة.');
            } else {
                await msg.reply(`⏳ ضايلك ${remaining} دقيقة عشان تقدر تبعت رسالة جديدة.`);
            }
            return;
        }

        // لو الرسالة فاضية تجاهلها
        if (!body) return;

        // فحص الـ 30 دقيقة
        const last = lastMessageTime.get(sender);
        if (last) {
            const diffMin = (now - last) / 60000;
            if (diffMin < COOLDOWN_MINUTES) {
                await msg.delete(true);
                console.log(`تم حذف رسالة من ${sender} - لسه ما مر 30 دقيقة`);
                return;
            }
        }

        // حفظ وقت الرسالة
        lastMessageTime.set(sender, now);
        console.log(`رسالة مقبولة من ${sender}: ${body}`);

    } catch (err) {
        console.error('خطأ:', err);
    }
});

client.initialize();
