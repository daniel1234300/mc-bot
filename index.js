const express = require('express');
const mineflayer = require('mineflayer');

const app = express();
app.get('/', (req, res) => res.send('Bot is alive'));
app.listen(process.env.PORT || 3000, '0.0.0.0', () => {
  console.log('Веб-сервер запущен');
});

const CONFIG = {
  host: 'inv1ssmp.play.hosting',
  username: 'KeepAliveBot',
  password: 'BotPassword123', // придумай пароль для бота (без пробелов)
  version: '1.20.4',
  reconnectDelay: 20000
};

let antiAfk = null;

function startBot() {
  console.log('Подключаюсь к', CONFIG.host);
  try {
    const bot = mineflayer.createBot({
      host: CONFIG.host,
      username: CONFIG.username,
      version: CONFIG.version
    });

    bot.on('spawn', () => {
      console.log('Бот зашел на сервер, пробую войти в OpenLogin...');

      // Если бот зашел впервые — зарегистрируется, если уже есть — залогинится
      setTimeout(() => {
        bot.chat(`/register ${CONFIG.password} ${CONFIG.password}`);
      }, 2500);

      setTimeout(() => {
        bot.chat(`/login ${CONFIG.password}`);
      }, 4500);

      // Безопасный анти-АФК (взмах рукой вместо прыжка, чтобы не ругался PacketEvents/Grim)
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
