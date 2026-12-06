// Задание 2 (Средний уровень): REST API для пользователей (GET/POST/PUT/DELETE)
const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');

const app = new Koa();
const router = new Router({ prefix: '/api/users' });
const PORT = 3000;

// "База данных" в памяти
let users = [
  { id: 1, name: 'Иванов Иван', group: 'ББМО-01-23' },
  { id: 2, name: 'Петрова Анна', group: 'ББМО-01-23' },
  { id: 3, name: 'Бартош Любомила', group: 'ББМО-01-23' },
];
let nextId = 4;

function validateUser(body) {
  if (!body || typeof body !== 'object') return 'Тело запроса должно быть JSON-объектом';
  const { name, group } = body;
  if (typeof name !== 'string' || name.trim() === '') return 'Поле "name" обязательно (непустая строка)';
  if (typeof group !== 'string' || group.trim() === '') return 'Поле "group" обязательно (непустая строка)';
  return null;
}

function findIndexById(idParam) {
  const id = Number(idParam);
  if (!Number.isInteger(id)) return -1;
  return users.findIndex((u) => u.id === id);
}

// GET /api/users
router.get('/', (ctx) => {
  ctx.body = users;
});

// POST /api/users
router.post('/', (ctx) => {
  const error = validateUser(ctx.request.body);
  if (error) {
    ctx.status = 400;
    ctx.body = { error, status: 400 };
    return;
  }
  const user = {
    id: nextId++,
    name: ctx.request.body.name.trim(),
    group: ctx.request.body.group.trim(),
  };
  users.push(user);
  ctx.status = 201;
  ctx.body = user;
});

// PUT /api/users/:id
router.put('/:id', (ctx) => {
  const index = findIndexById(ctx.params.id);
  if (index === -1) {
    ctx.status = 404;
    ctx.body = { error: 'Пользователь не найден', status: 404 };
    return;
  }
  const error = validateUser(ctx.request.body);
  if (error) {
    ctx.status = 400;
    ctx.body = { error, status: 400 };
    return;
  }
  users[index] = {
    id: users[index].id,
    name: ctx.request.body.name.trim(),
    group: ctx.request.body.group.trim(),
  };
  ctx.body = users[index];
});

// DELETE /api/users/:id
router.delete('/:id', (ctx) => {
  const index = findIndexById(ctx.params.id);
  if (index === -1) {
    ctx.status = 404;
    ctx.body = { error: 'Пользователь не найден', status: 404 };
    return;
  }
  users.splice(index, 1);
  ctx.body = { message: 'Пользователь успешно удалён' };
});

app.use(
  bodyParser({
    // некорректный JSON -> 400
    onerror(err, ctx) {
      ctx.throw(400, 'Некорректный JSON в теле запроса');
    },
  })
);

// Обработка ошибок парсера и прочих
app.use(async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    ctx.status = err.status || 500;
    ctx.body = { error: err.expose ? err.message : 'Внутренняя ошибка сервера', status: ctx.status };
  }
});

app.use(router.routes()).use(router.allowedMethods());

app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}/api/users`);
});
