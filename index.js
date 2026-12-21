const express = require('express');
const app = express();

let botStatus = 'Запуск...';
app.get('/', (req, res) => res.send(`Bot status: ${botStatus}`));
app.listen(process.env.PORT || 3000, '0.0.0.0', () => {
  console.log('Веб-сервер запущен');
});

const mineflayer = require('mineflayer');

const CONFIG = {
  host: 'inv1ssmp.play.hosting',
  username: 'KeepAliveBot',
  password: 'BotPassword123',
  version: '1.21.4',
  reconnectDelay: 20000
};

let bot = null;
let antiAfk = null;
let reconnectTimer = null;

// Защита от падения всего Node.js при редких сетевых ошибках
process.on('uncaughtException', (err) => {
  console.log('Глобальная ошибка:', err.message);
  scheduleReconnect();
});

function scheduleReconnect() {
  if (antiAfk) {
    clearInterval(antiAfk);
    antiAfk = null;
  }
  if (reconnectTimer) return; // не дублируем таймер

  botStatus = 'Ожидает перезахода...';
  console.log(`Перезаход через ${CONFIG.reconnectDelay / 1000} сек...`);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    startBot();
  }, CONFIG.reconnectDelay);
}

function startBot() {
  if (bot) {
    try { bot.removeAllListeners(); bot.end(); } catch (e) {}
    bot = null;
  }

  botStatus = 'Подключается...';
  console.log('Подключаюсь к', CONFIG.host);

  try {
    bot = mineflayer.createBot({
      host: CONFIG.host,
      username: CONFIG.username,
      version: CONFIG.version
    });

    bot.on('spawn', () => {
      botStatus = 'В сети на сервере!';
      console.log('Бот успешно зашел на сервер!');

      setTimeout(() => {
        if (bot) bot.chat(`/register ${CONFIG.password} ${CONFIG.password}`);
      }, 2500);
      setTimeout(() => {
        if (bot) bot.chat(`/login ${CONFIG.password}`);
      }, 4500);

      antiAfk = setInterval(() => {
        if (!bot) return;
        bot.setControlState('jump', true);
        setTimeout(() => {
          if (bot) bot.setControlState('jump', false);
        }, 500);
        bot.look(Math.random() * Math.PI * 2, 0);
      }, 25000);
    });

    bot.on('kicked', (reason) => {
      console.log('Кикнут сервером:', reason);
      scheduleReconnect();
    });

    bot.on('error', (err) => {
      console.log('Ошибка соединения:', err.message);
      scheduleReconnect();
    });

    bot.on('end', () => {
      console.log('Соединение закрыто.');
      scheduleReconnect();
    });
  } catch (err) {
    console.log('Ошибка запуска:', err.message);
    scheduleReconnect();
  }
}

startBot();
