// Задание 4 (Сложный уровень): API студентов, параметры URL и query-параметры
const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');

const app = new Koa();
const router = new Router({ prefix: '/students' });
const PORT = 3000;

let students = [
  { id: 1, name: 'Анна', group: 'ББМО-01-23', course: 2 },
  { id: 2, name: 'Иван', group: 'ББМО-01-23', course: 2 },
  { id: 3, name: 'Мария', group: 'ББМО-02-23', course: 2 },
  { id: 4, name: 'Любомила', group: 'ББМО-01-22', course: 3 },
];
let nextId = 5;

// Вычисления на основе номера группы: ББМО-01-23 -> специальность 01, год поступления 2023
function parseGroup(group) {
  const m = /^([А-ЯЁA-Z]+)-(\d{2})-(\d{2})$/i.exec(group);
  if (!m) return null;
  return { prefix: m[1], number: m[2], admissionYear: 2000 + Number(m[3]) };
}

function withGroupInfo(student) {
  const info = parseGroup(student.group);
  return info ? { ...student, admissionYear: info.admissionYear } : student;
}

// Валидация. partial=true для PUT (обновляются только переданные поля)
function validate(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Тело запроса должно быть JSON-объектом';
  }
  const { name, group, course } = body;
  if (!partial || name !== undefined) {
    if (typeof name !== 'string' || name.trim() === '') return 'Поле "name" обязательно (непустая строка)';
  }
  if (!partial || group !== undefined) {
    if (typeof group !== 'string' || group.trim() === '') return 'Поле "group" обязательно (непустая строка)';
    if (!parseGroup(group.trim())) return 'Поле "group" должно иметь формат ББМО-01-23';
  }
  if (!partial || course !== undefined) {
    if (!Number.isInteger(course) || course < 1 || course > 4) {
      return 'Поле "course" обязательно (целое число от 1 до 4)';
    }
  }
  if (partial && name === undefined && group === undefined && course === undefined) {
    return 'Нужно передать хотя бы одно поле: name, group или course';
  }
  return null;
}

function findIndex(idParam) {
  const id = Number(idParam);
  return Number.isInteger(id) ? students.findIndex((s) => s.id === id) : -1;
}

function fail(ctx, status, error) {
  ctx.status = status;
  ctx.body = { error, status };
}

// GET /students и GET /students?group=ББМО-01-23
router.get('/', (ctx) => {
  const { group } = ctx.query;
  let result = students;
  if (group) result = result.filter((s) => s.group === group);
  ctx.body = result.map(withGroupInfo);
});

// GET /students/:id
router.get('/:id', (ctx) => {
  const i = findIndex(ctx.params.id);
  if (i === -1) return fail(ctx, 404, 'Студент не найден');
  ctx.body = withGroupInfo(students[i]);
});

// POST /students
router.post('/', (ctx) => {
  const body = ctx.request.body;
  const error = validate(body);
  if (error) return fail(ctx, 400, error);
  const student = {
    id: nextId++,
    name: body.name.trim(),
    group: body.group.trim(),
    course: body.course,
  };
  students.push(student);
  ctx.status = 201;
  ctx.body = withGroupInfo(student);
});

// PUT /students/:id
router.put('/:id', (ctx) => {
  const i = findIndex(ctx.params.id);
  if (i === -1) return fail(ctx, 404, 'Студент не найден');
  const body = ctx.request.body;
  const error = validate(body, true);
  if (error) return fail(ctx, 400, error);
  const updated = { ...students[i] };
  if (body.name !== undefined) updated.name = body.name.trim();
  if (body.group !== undefined) updated.group = body.group.trim();
  if (body.course !== undefined) updated.course = body.course;
  students[i] = updated;
  ctx.body = withGroupInfo(updated);
});

// DELETE /students/:id
router.delete('/:id', (ctx) => {
  const i = findIndex(ctx.params.id);
  if (i === -1) return fail(ctx, 404, 'Студент не найден');
  const [removed] = students.splice(i, 1);
  ctx.body = { message: 'Студент успешно удалён', id: removed.id };
});

app.use(async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    ctx.status = err.status || 500;
    ctx.body = { error: err.expose ? err.message : 'Внутренняя ошибка сервера', status: ctx.status };
  }
});
app.use(
  bodyParser({
    onerror(err, ctx) {
      ctx.throw(400, 'Некорректный JSON в теле запроса');
    },
  })
);
app.use(router.routes()).use(router.allowedMethods());

app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}/students`);
});
