const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('Bot is alive'));
app.listen(process.env.PORT || 3000, '0.0.0.0', () => {
  console.log('Веб-сервер запущен');
});

const mineflayer = require('mineflayer');

const CONFIG = {
  host: '216.75.75.48',
  port: 25696, // Твой настоящий порт из лога!
  username: 'KeepAliveBot',
  password: 'BotPassword123',
  version: '1.21.4',
  reconnectDelay: 20000
};

let antiAfk = null;

function startBot() {
  console.log('Подключаюсь к', CONFIG.host + ':' + CONFIG.port);
  try {
    const bot = mineflayer.createBot({
      host: CONFIG.host,
      port: CONFIG.port,
      username: CONFIG.username,
      version: CONFIG.version,
      hideErrors: true
    });

    bot.on('spawn', () => {
      console.log('Бот успешно зашел на сервер!');
      setTimeout(() => bot.chat(`/register ${CONFIG.password} ${CONFIG.password}`), 2500);
      setTimeout(() => bot.chat(`/login ${CONFIG.password}`), 4500);

      antiAfk = setInterval(() => {
        bot.swingArm();
      }, 25000);
    });

    bot.on('kicked', (reason) => console.log('Кикнут:', reason));
    bot.on('error', (err) => console.log('Ошибка:', err.message));

    bot.on('end', () => {
      if (antiAfk) clearInterval(antiAfk);
      console.log('Отключен. Перезаход через 20 сек...');
      setTimeout(startBot, CONFIG.reconnectDelay);
    });
  } catch (err) {
    console.log('Ошибка запуска:', err.message);
    setTimeout(startBot, CONFIG.reconnectDelay);
  }
}

startBot();
