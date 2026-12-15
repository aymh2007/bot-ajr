const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const http = require('http');

let lastQR = null;
const userMsgTimes = new Map();

// رقم المشرف - ما بينحسب عليه
const ADMIN = '970567169677@c.us';

function getToday() {
    return new Date().toISOString().slice(0, 10);
}

const WELCOME_MSG = `*بسم الله الرحمن الرحيم*

*السلام عليكم ورحمة الله وبركاته،*

أهلاً وسهلاً بكم جميعاً في هذه المجموعة، ويسعدنا انضمامكم إلينا، ونسأل الله أن تكون هذه المجموعة نافعة ومباركة للجميع.

*نودّ أن نلفت عنايتكم الكريمة إلى أمر تنظيمي يهدف إلى تحقيق أكبر قدر من الفائدة للجميع:*

عندما ترد رسائل كثيرة متتالية في وقت واحد، فإن كثيراً من الأعضاء لا يتمكنون من قراءتها جميعاً، وبذلك تفقد هذه الرسائل أثرها وفائدتها، على الرغم من أهميتها وقيمتها.

*وعليه، نرجو من الجميع الالتزام بما يلي:*
1. أن لا يزيد عدد الرسائل المرسلة عن *خمس رسائل في اليوم الواحد* كحد أقصى.
2. أن تكون الرسائل *متباعدة على مدار اليوم*، وليست مرسلة دفعة واحدة في وقت واحد.
3. أن يكون الهدف من كل رسالة هو الفائدة والوضوح، لا الكثرة.

*إن التزامنا بهذا التنظيم يضمن وصول الرسائل إلى الجميع، وقراءتها بعناية، والاستفادة منها على الوجه الأمثل.*

نشكر لكم حسن تفهمكم وتعاونكم، ونشكر كل من يحرص على نفع الآخرين وإفادتهم.

*أهلاً وسهلاً بكم مرة أخرى، ومرحباً بانضمامكم إلينا في مجموعة اصبر ولك الأجر.*`;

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

client.on('group_join', async (notification) => {
    try {
        const chat = await notification.getChat();
        await chat.sendMessage(WELCOME_MSG);
    } catch (e) { console.log(e.message); }
});

client.on('message', async (msg) => {
    try {
        const chat = await msg.getChat();
        if (!chat.isGroup) return;
        if (msg.fromMe) return;

        const body = msg.body.trim().toLowerCase();
        if (body === '!ترحيب') { await msg.reply(WELCOME_MSG); return; }
        if (body === '!ping') { await msg.reply('البوت شغال ✅'); return; }

        const authorId = msg.author || msg.from;

        // المشرف مستثنى - بيبعت براحته
        if (authorId === ADMIN) return;

        // نحسب كم رسالة بعت اليوم
        const key = chat.id._serialized + '_' + authorId + '_' + getToday();
        let count = userMsgTimes.get(key) || 0;

        if (count >= 5) {
            await msg.delete(true);
            await chat.sendMessage(`⚠️ @${authorId.split('@')[0]} وصلت للحد الأقصى اليوم (5 رسائل)، بكرا بتقدر ترسل من جديد.`, { mentions: [authorId] });
            return;
        }

        userMsgTimes.set(key, count + 1);
        console.log(`رسالة ${count + 1}/5 من ${authorId}`);
    } catch (e) { console.log('Error:', e.message); }
});

client.initialize();
console.log('Starting bot...');
