// Задание 1 (Базовый уровень): простой HTTP-сервер на Koa.js
const Koa = require('koa');

const app = new Koa();
const PORT = 3000;

app.use(async (ctx) => {
  const now = new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Minsk' });

  ctx.type = 'html';
  ctx.body = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <title>Лабораторная работа №15</title>
  <style>
    body { font-family: Arial, sans-serif; background: #f0f4f8; display: flex;
           justify-content: center; padding-top: 60px; }
    .card { background: #fff; padding: 30px 40px; border-radius: 12px;
            box-shadow: 0 4px 12px rgba(0,0,0,.15); max-width: 520px; }
    h1 { color: #2c5282; margin-top: 0; }
    .meta { color: #4a5568; line-height: 1.7; }
    .hello { margin-top: 20px; padding: 12px; background: #ebf8ff;
             border-left: 4px solid #3182ce; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Лабораторная работа №15</h1>
    <div class="meta">
      <div><b>Студент:</b> Бартош Любомила</div>
      <div><b>Группа:</b> ББМО-01-23 (группа 477)</div>
      <div><b>Текущая дата и время:</b> ${now}</div>
    </div>
    <div class="hello">Добро пожаловать! Этот сервер работает на Koa.js.</div>
  </div>
</body>
</html>`;
});

app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});
