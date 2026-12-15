const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const MAX_MSG_PER_DAY = 5;
const MIN_GAP_MINUTES = 30;
const GROUP_NAME = 'اصبر ولك الأجر';

const client = new Client({
  authStrategy: new LocalAuth({ clientId: 'bot-ajr' }),
  puppeteer: {
    headless: true,
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  }
});

let users = {};

client.on('qr', (qr) => {
  console.log('--- امسح هذا الكود من تلفون +970567169677 ---');
  qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
  console.log('✅ البوت اشتغل على رقم +970567169677 وجاهز!');
});

client.on('authenticated', () => {
  console.log('✅ تم ربط رقم +970567169677 بنجاح');
});

client.on('group_join', async (notification) => {
  try {
    const chat = await notification.getChat();
    if (chat.name !== GROUP_NAME) return;
    await chat.sendMessage(`*بسم الله الرحمن الرحيم*\n\n*السلام عليكم ورحمة الله وبركاته،*\n\nأهلاً وسهلاً بكم في مجموعة *اصبر ولك الأجر*، ويسعدنا انضمامكم إلينا.\n\n*تنبيه تنظيمي:*\n1. مسموح *5 رسائل باليوم* فقط\n2. الرسائل تكون *متباعدة* مش دفعة وحدة\n3. الملصقات *لا تُحسب* من العدد\n\nنشكر لكم حسن تفهمكم وتعاونكم.`);
  } catch(e) {}
});

client.on('message', async (msg) => {
  try {
    const chat = await msg.getChat();
    if (!chat.isGroup) return;
    if (chat.name !== GROUP_NAME) return;
    if (msg.fromMe) return;
    if (msg.type === 'sticker') return;

    const sender = msg.author || msg.from;
    const now = Date.now();
    const today = new Date().toDateString();

    if (!users[sender]) users[sender] = { date: today, times: [] };
    if (users[sender].date !== today) users[sender] = { date: today, times: [] };

    if (msg.body === '!متبقي') {
      const count = users[sender].times.length;
      await chat.sendMessage(`باقيلك ${MAX_MSG_PER_DAY - count} رسائل اليوم، بارك الله فيك`);
      return;
    }
    if (msg.body === '!القوانين') {
      await chat.sendMessage(`*قوانين مجموعة اصبر ولك الأجر:*\n\n1. لا يزيد عدد الرسائل عن *5 رسائل في اليوم*\n2. تكون الرسائل *متباعدة* على مدار اليوم\n3. الملصقات *لا تُحسب*\n\nهدفنا الفائدة والوضوح، لا الكثرة.`);
      return;
    }

    const lastMsgTime = users[sender].times[users[sender].times.length - 1];
    if (lastMsgTime) {
      const diffMinutes = (now - lastMsgTime) / 60000;
      if (diffMinutes < MIN_GAP_MINUTES) {
        await msg.delete(true);
        await chat.sendMessage(`⚠️ @${sender.split('@')[0]} نرجو التباعد بين الرسائل، انتظر ${Math.ceil(MIN_GAP_MINUTES - diffMinutes)} دقيقة ثم أرسل، حتى تصل الفائدة للجميع.`, { mentions: [sender] });
        return;
      }
    }

    users[sender].times.push(now);
    const count = users[sender].times.length;

    if (count > MAX_MSG_PER_DAY) {
      await msg.delete(true);
      await chat.sendMessage(`⚠️ @${sender.split('@')[0]} وصلت للحد الأقصى، مسموحلك *5 رسائل باليوم* فقط، حتى يتمكن الجميع من قراءتها والاستفادة منها.`, { mentions: [sender] });
      return;
    }
  } catch (e) {
    console.log('خطأ:', e.message);
  }
});

client.initialize();