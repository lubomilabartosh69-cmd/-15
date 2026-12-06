# Лабораторная работа №15
Исследование методов создания простого сервера с использованием фреймворка Koa.js

**Студент:** Бартош Любомила, группа 477 (ББМО-01-23)

## Запуск

```bash
npm install
npm run task1   # или task2 ... task5
```

Сервер: http://localhost:3000

## Проверка (curl)

### Задание 2
```bash
curl http://localhost:3000/api/users
curl -X POST http://localhost:3000/api/users -H "Content-Type: application/json" -d '{"name":"Сидоров Сидор","group":"ББМО-01-23"}'
curl -X PUT http://localhost:3000/api/users/1 -H "Content-Type: application/json" -d '{"name":"Петров Петр","group":"ББМО-02-23"}'
curl -X DELETE http://localhost:3000/api/users/1
curl http://localhost:3000/api/users/999 -X PUT -H "Content-Type: application/json" -d '{"name":"a","group":"b"}'   # 404
curl -X POST http://localhost:3000/api/users -H "Content-Type: application/json" -d '{"name":""}'                  # 400
```

### Задание 3
```bash
curl http://localhost:3000/protected                                   # 401
curl http://localhost:3000/protected -H "Authorization: Bearer token"  # 200
curl http://localhost:3000/error                                       # 500
```

### Задание 4
```bash
curl "http://localhost:3000/students"
curl "http://localhost:3000/students?group=ББМО-01-23"
curl http://localhost:3000/students/1
curl -X POST http://localhost:3000/students -H "Content-Type: application/json" -d '{"name":"Анна","group":"ББМО-01-23","course":2}'
curl -X PUT http://localhost:3000/students/1 -H "Content-Type: application/json" -d '{"course":3}'
curl -X DELETE http://localhost:3000/students/1
```

### Задание 5
```bash
curl "http://localhost:3000/students?limit=5&offset=10"
curl "http://localhost:3000/students?sort=-name"
curl "http://localhost:3000/students?sort=course&limit=10"
curl "http://localhost:3000/students?limit=10&offset=0&sort=name&search=Ан"
```

## Фиксация изменений (Git)

```bash
git init                      # если репозиторий ещё не создан
git checkout -b lab15
git add .
git commit -m "Лабораторная работа №15: сервер на Koa.js (задания 1-5)"
git remote add origin <URL_вашего_репозитория>   # если ещё не добавлен
git push -u origin lab15
```

Затем на GitHub/GitLab создайте **Pull Request** из ветки `lab15` в `main`.
Файл `.gitignore` с содержимым `node_modules/` добавьте до коммита.
