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
  reconnectDelay: 20000
};

let bot = null;
let isConnected = false;
let isConnecting = false;
let antiAfk = null;
let reconnectTimer = null;

// Флаг, чтобы .bind отправился только 1 раз после регистрации
let bindSent = false;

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

    // Логируем сообщения чата и ловим запрос .bind после входа
    bot.on('messagestr', (message) => {
      const msg = message.trim();
      if (!msg) return;
      console.log('[CHAT]', msg);

      // Если сервер после авторизации просит написать .bind — отвечаем (1 раз)
      if (!bindSent && msg.toLowerCase().includes('.bind')) {
        bindSent = true;
        setTimeout(() => {
          if (bot && isConnected) {
            console.log('[AUTH] Сервер попросил .bind -> отправляю!');
            bot.chat('.bind');
          }
        }, 1200);
      }
    });

    bot.once('spawn', () => {
      isConnecting = false;
      isConnected = true;
      botStatus = 'В сети на сервере!';
      console.log('[OK] Бот успешно зашел на сервер!');

      // 1. Сначала проходим окно авторизации (пробуем /register и /login)
      setTimeout(() => {
        if (bot && isConnected) {
          console.log('[AUTH] Отправляю /register');
          bot.chat(`/register ${CONFIG.password} ${CONFIG.password}`);
        }
      }, 1500);

      setTimeout(() => {
        if (bot && isConnected) {
          console.log('[AUTH] Отправляю /login');
          bot.chat(`/login ${CONFIG.password}`);
        }
      }, 3000);

      // 2. После входа отправляем .bind (один раз за сессию работы бота)
      setTimeout(() => {
        if (bot && isConnected && !bindSent) {
          bindSent = true;
          console.log('[AUTH] Отправляю .bind после входа');
          bot.chat('.bind');
        }
      }, 5000);

      // 3. Прыжок каждые 5 секунд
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
