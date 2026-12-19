const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('Bot is alive'));
app.listen(process.env.PORT || 3000, '0.0.0.0', () => {
  console.log('Веб-сервер запущен');
});

const bedrock = require('bedrock-protocol');

const CONFIG = {
  host: 'inv1ssmp.play.hosting',
  port: 19132, // <-- ВПИШИ СЮДА ПОРТ ИЗ Geyser-Spigot/config.yml
  username: 'KeepAliveBot',
  password: 'BotPassword123',
  reconnectDelay: 20000
};

function startBot() {
  console.log('Подключаюсь через Geyser (Bedrock) к', CONFIG.host);
  try {
    const client = bedrock.createClient({
      host: CONFIG.host,
      port: CONFIG.port,
      username: CONFIG.username,
      offline: true // для пиратских серверов / Floodgate
    });

    client.on('spawn', () => {
      console.log('Бот успешно зашел на сервер через Bedrock!');
      setTimeout(() => {
        client.queue('text', {
          type: 'chat',
          needs_translation: false,
          source_name: CONFIG.username,
          xuid: '',
          platform_chat_id: '',
          message: `/register ${CONFIG.password} ${CONFIG.password}`
        });
      }, 2500);

      setTimeout(() => {
        client.queue('text', {
          type: 'chat',
          needs_translation: false,
          source_name: CONFIG.username,
          xuid: '',
          platform_chat_id: '',
          message: `/login ${CONFIG.password}`
        });
      }, 4500);
    });

    client.on('disconnect', (packet) => {
      console.log('Отключен сервером:', packet.message);
    });

    client.on('error', (err) => {
      console.log('Ошибка:', err.message);
    });

    client.on('close', () => {
      console.log('Соединение закрыто. Перезаход через 20 сек...');
      setTimeout(startBot, CONFIG.reconnectDelay);
    });
  } catch (err) {
    console.log('Ошибка запуска:', err.message);
    setTimeout(startBot, CONFIG.reconnectDelay);
  }
}

startBot();
