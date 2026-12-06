// Задание 3 (Продвинутый уровень): middleware — логирование, ошибки, авторизация
const Koa = require('koa');
const Router = require('@koa/router');

const app = new Koa();
const router = new Router();
const PORT = 3000;

const pad = (n) => String(n).padStart(2, '0');
function formatDate(d) {
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  );
}

// 1. Middleware логирования
// Формат: [2024-01-15 14:30:25] GET /users - 15ms
async function logger(ctx, next) {
  const start = new Date();
  try {
    await next();
  } finally {
    const end = new Date();
    const ms = end - start;
    console.log(
      `[${formatDate(start)}] ${ctx.method} ${ctx.path} - ${ms}ms (окончание: ${formatDate(end)})`
    );
  }
}

// 2. Middleware обработки ошибок
async function errorHandler(ctx, next) {
  try {
    await next();
    if (ctx.status === 404 && !ctx.body) {
      ctx.throw(404, 'Маршрут не найден');
    }
  } catch (err) {
    const status = err.status || 500;
    ctx.status = status;
    ctx.body = {
      error: status === 500 ? 'Внутренняя ошибка сервера' : err.message,
      status,
    };
  }
}

// 3. Middleware авторизации (проверка заголовка Authorization)
async function auth(ctx, next) {
  const header = ctx.get('Authorization');
  if (!header) {
    ctx.throw(401, 'Требуется авторизация: отсутствует заголовок Authorization');
  }
  await next();
}

app.use(logger);
app.use(errorHandler);

router.get('/', (ctx) => {
  ctx.body = { message: 'Сервер работает. Маршруты: /protected, /error' };
});

// Защищённый маршрут
router.get('/protected', auth, (ctx) => {
  ctx.body = { message: 'Доступ разрешён', authorization: ctx.get('Authorization') };
});

// Маршрут для проверки обработчика ошибок
router.get('/error', () => {
  throw new Error('Тестовая ошибка');
});

app.use(router.routes()).use(router.allowedMethods());

app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});
