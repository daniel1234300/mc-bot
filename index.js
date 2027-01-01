const express = require('express');
const mineflayer = require('mineflayer');

const app = express();
let botStatus = 'Инициализация...';

app.get('/', (req, res) => res.send(`Status: ${botStatus}`));
app.listen(process.env.PORT || 3000, '0.0.0.0', () => {
  console.log('Веб-сервер запущен');
});

const CONFIG = {
  host: 'CsealC.aternos.me',
  username: 'KeepAliveBot',
  password: 'BotPassword123',
  version: '1.21.11',
  reconnectDelay: 20000 // пауза 20 сек перед перезаходом
};

let bot = null;
let isConnected = false;
let isConnecting = false;
let antiAfk = null;
let reconnectTimer = null;

// Флаг, чтобы .bind и /register сработали только один раз за всё время работы скрипта
let isRegistered = false;

process.on('uncaughtException', (err) => {
  console.log('[FATAL]', err.message);
  resetAndReconnect();
});

process.on('unhandledRejection', (err) => {
  console.log('[REJECTION]', err);
  resetAndReconnect();
});

function resetAndReconnect() {
  isConnected = false;
  isConnecting = false;

  if (antiAfk) {
    clearInterval(antiAfk);
    antiAfk = null;
  }

  if (bot) {
    try {
      bot.removeAllListeners();
      bot.end();
    } catch (e) {}
    bot = null;
  }

  if (reconnectTimer) return;

  botStatus = 'Ожидает перезахода (20 сек)...';
  console.log(`[RECONNECT] Повторный вход через ${CONFIG.reconnectDelay / 1000} сек...`);
  
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    startBot();
  }, CONFIG.reconnectDelay);
}

function startBot() {
  if (isConnecting || isConnected) return;
  isConnecting = true;
  botStatus = 'Подключается к серверу...';
  console.log('[CONNECT] Подключаюсь к', CONFIG.host);

  try {
    bot = mineflayer.createBot({
      host: CONFIG.host,
      username: CONFIG.username,
      version: CONFIG.version,
      connectTimeout: 15000
    });

    // Отслеживаем сообщения от сервера для одноразовой проверки и входа
    bot.on('messagestr', (message) => {
      const msg = message.trim();
      if (!msg) return;
      console.log('[CHAT]', msg);

      const lower = msg.toLowerCase();

      // Если сервер просит .bind или регистрацию (сработает только 1 раз)
      if (!isRegistered && (lower.includes('.bind') || lower.includes('/register') || lower.includes('/reg'))) {
        isRegistered = true;

        setTimeout(() => {
          if (bot && isConnected) {
            console.log('[AUTH] Одноразовая отправка: .bind');
            bot.chat('.bind');
          }
        }, 1500);

        setTimeout(() => {
          if (bot && isConnected) {
            console.log('[AUTH] Одноразовая отправка: /register');
            bot.chat(`/register ${CONFIG.password}`);
          }
        }, 3500);
      }
      // Если аккаунт уже зарегистрирован и сервер просит /login
      else if (lower.includes('/login') || lower.includes('/l ')) {
        setTimeout(() => {
          if (bot && isConnected) {
            console.log('[AUTH] Отправляю /login');
            bot.chat(`/login ${CONFIG.password}`);
          }
        }, 1500);
      }
    });

    bot.once('spawn', () => {
      isConnecting = false;
      isConnected = true;
      botStatus = 'В сети на сервере!';
      console.log('[OK] Бот успешно зашел на сервер!');

      // Анти-АФК: прыжок и поворот каждые 5 секунд (5000 мс)
      antiAfk = setInterval(() => {
        if (!bot || !isConnected) return;
        bot.setControlState('jump', true);
        setTimeout(() => {
          if (bot && isConnected) bot.setControlState('jump', false);
        }, 400);
        bot.look(Math.random() * Math.PI * 2, 0);
      }, 5000);
    });

    bot.on('kicked', (reason) => {
      console.log('[KICK] Бот кикнут:', reason);
      resetAndReconnect();
    });

    bot.on('error', (err) => {
      console.log('[ERR] Ошибка:', err.message);
      resetAndReconnect();
    });

    bot.on('end', (reason) => {
      console.log('[END] Соединение разорвано:', reason);
      resetAndReconnect();
    });
  } catch (err) {
    console.log('[CATCH] Ошибка создания бота:', err.message);
    resetAndReconnect();
  }
}

setInterval(() => {
  if (!isConnected && !isConnecting && !reconnectTimer) {
    console.log('[WATCHDOG] Бот не в сети, принудительный запуск...');
    startBot();
  }
}, 30000);

startBot();
