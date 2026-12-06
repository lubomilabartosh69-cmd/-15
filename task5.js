// Задание 5 (Экспертный уровень): полноценное REST API с генерацией данных,
// пагинацией, сортировкой, поиском и валидацией
const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');

const app = new Koa();
const router = new Router({ prefix: '/students' });
const PORT = 3000;
const BASE_GROUP = 'ББМО-01-23';
const STUDENTS_COUNT = 50;

// ---------- Генерация данных на основе номера группы ----------

// Детерминированный генератор случайных чисел (mulberry32) с seed из строки
function seedFromString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MALE_NAMES = ['Александр', 'Алексей', 'Андрей', 'Антон', 'Артём', 'Дмитрий', 'Иван', 'Максим', 'Никита', 'Сергей'];
const FEMALE_NAMES = ['Александра', 'Анна', 'Анастасия', 'Алина', 'Екатерина', 'Мария', 'Ольга', 'Полина', 'София', 'Елена'];
const MALE_SURNAMES = ['Иванов', 'Петров', 'Сидоров', 'Смирнов', 'Кузнецов', 'Попов', 'Васильев', 'Новиков', 'Фёдоров', 'Морозов'];
const FEMALE_SURNAMES = ['Иванова', 'Петрова', 'Сидорова', 'Смирнова', 'Кузнецова', 'Попова', 'Васильева', 'Новикова', 'Фёдорова', 'Морозова'];

// Группы строятся от базовой: ББМО-01-23, ББМО-02-23, ББМО-01-22, ББМО-01-21, ББМО-01-24
function buildGroups(baseGroup) {
  const [prefix, num, year] = baseGroup.split('-');
  const y = Number(year);
  return [
    baseGroup,
    `${prefix}-02-${year}`,
    `${prefix}-${num}-${String(y - 1).padStart(2, '0')}`,
    `${prefix}-${num}-${String(y - 2).padStart(2, '0')}`,
    `${prefix}-${num}-${String(y + 1).padStart(2, '0')}`,
  ];
}

// Курс вычисляется из года поступления в номере группы (в пределах 1-4)
function courseFromGroup(group, currentYear = 2026) {
  const admission = 2000 + Number(group.split('-')[2]);
  // учебный год начинается осенью
  const now = new Date();
  const academicYear = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  const course = academicYear - admission + 1;
  return Math.min(4, Math.max(1, course));
}

function generateStudents(baseGroup, count) {
  const rnd = mulberry32(seedFromString(baseGroup));
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const groups = buildGroups(baseGroup);
  const list = [];
  for (let i = 1; i <= count; i++) {
    const female = rnd() < 0.5;
    const name = female
      ? `${pick(FEMALE_SURNAMES)} ${pick(FEMALE_NAMES)}`
      : `${pick(MALE_SURNAMES)} ${pick(MALE_NAMES)}`;
    const group = pick(groups);
    list.push({ id: i, name, group, course: courseFromGroup(group) });
  }
  return list;
}

let students = generateStudents(BASE_GROUP, STUDENTS_COUNT);
let nextId = STUDENTS_COUNT + 1;

// ---------- Вспомогательные функции ----------

const SORT_FIELDS = ['id', 'name', 'group', 'course'];
const GROUP_RE = /^[А-ЯЁA-Z]+-\d{2}-\d{2}$/i;

function fail(ctx, status, error) {
  ctx.status = status;
  ctx.body = { error, status };
}

function validate(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Тело запроса должно быть JSON-объектом';
  }
  const { name, group, course } = body;
  if (!partial || name !== undefined) {
    if (typeof name !== 'string' || name.trim().length < 2) return 'Поле "name" обязательно (строка от 2 символов)';
  }
  if (!partial || group !== undefined) {
    if (typeof group !== 'string' || !GROUP_RE.test(group.trim())) {
      return 'Поле "group" обязательно и должно иметь формат ББМО-01-23';
    }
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

function parseNonNegativeInt(value, def) {
  if (value === undefined) return def;
  if (!/^\d+$/.test(String(value))) return NaN;
  return Number(value);
}

// ---------- Маршруты ----------

// GET /students?limit=&offset=&sort=&search=&group=
router.get('/', (ctx) => {
  const { search, sort, group } = ctx.query;

  const limit = parseNonNegativeInt(ctx.query.limit, 10);
  const offset = parseNonNegativeInt(ctx.query.offset, 0);
  if (Number.isNaN(limit) || limit < 1 || limit > 100) {
    return fail(ctx, 400, 'Параметр "limit" должен быть целым числом от 1 до 100');
  }
  if (Number.isNaN(offset)) {
    return fail(ctx, 400, 'Параметр "offset" должен быть неотрицательным целым числом');
  }

  let result = [...students];

  // Фильтр по группе
  if (group) result = result.filter((s) => s.group === group);

  // Поиск по части имени (регистронезависимый)
  if (search) {
    const q = String(search).toLowerCase();
    result = result.filter((s) => s.name.toLowerCase().includes(q));
  }

  // Сортировка: sort=name | sort=-name | sort=course | sort=course,-name
  if (sort) {
    const rules = String(sort).split(',').map((raw) => {
      const desc = raw.startsWith('-');
      return { field: desc ? raw.slice(1) : raw, dir: desc ? -1 : 1 };
    });
    const bad = rules.find((r) => !SORT_FIELDS.includes(r.field));
    if (bad) {
      return fail(ctx, 400, `Недопустимое поле сортировки "${bad.field}". Доступно: ${SORT_FIELDS.join(', ')}`);
    }
    result.sort((a, b) => {
      for (const { field, dir } of rules) {
        const cmp =
          typeof a[field] === 'string'
            ? a[field].localeCompare(b[field], 'ru')
            : a[field] - b[field];
        if (cmp !== 0) return cmp * dir;
      }
      return 0;
    });
  }

  const total = result.length;
  ctx.body = {
    total,
    limit,
    offset,
    data: result.slice(offset, offset + limit),
  };
});

// GET /students/:id
router.get('/:id', (ctx) => {
  const i = findIndex(ctx.params.id);
  if (i === -1) return fail(ctx, 404, 'Студент не найден');
  ctx.body = students[i];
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
  ctx.body = student;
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
  ctx.body = updated;
});

// DELETE /students/:id
router.delete('/:id', (ctx) => {
  const i = findIndex(ctx.params.id);
  if (i === -1) return fail(ctx, 404, 'Студент не найден');
  const [removed] = students.splice(i, 1);
  ctx.body = { message: 'Студент успешно удалён', id: removed.id };
});

// ---------- Middleware ----------

app.use(async (ctx, next) => {
  try {
    await next();
    if (ctx.status === 404 && !ctx.body) {
      fail(ctx, 404, 'Маршрут не найден');
    }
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
  console.log(`Сгенерировано студентов: ${students.length} (группа ${BASE_GROUP})`);
  console.log(`Сервер запущен: http://localhost:${PORT}/students`);
});
