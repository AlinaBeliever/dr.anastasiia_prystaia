# Перенос сайту з Netlify на Cloudflare (Workers)

Сайт: https://proctolog-prystaia.com · репозиторій: `Anprystaia/dr.anastasiia_prystaia` · домен: Namecheap.
Проєкт у Cloudflare: **Worker `dr-anastasiia-prystaia`** в акаунті Анастасії (Workers & Pages), підключений до репозиторію.
Зміст і вигляд сайту не змінюються: Cloudflare збирає той самий код, що й Netlify, і віддає папку `site/` як статичні файли.

Поки домен не переключено (крок 4), старий сайт на Netlify працює як раніше.

## Файли в репозиторії

| Файл | Навіщо |
|---|---|
| `wrangler.jsonc` | назва Worker'а, папка `site/`, сторінка 404 для неіснуючих адрес, адреса `*.workers.dev` |
| `.node-version` | версія Node для збірки (22) |
| `site/_headers` | заголовки безпеки, кешу, `noindex` для `/admin/` (як у `netlify.toml`) |
| `site/.assetsignore` | щоб `_headers` не віддавався як файл сайту |

Назва в `wrangler.jsonc` (`"name"`) має **збігатися з назвою Worker'а в Cloudflare**. Якщо перейменуєте Worker, змініть і її.

## Як це працюватиме

Кожен коміт у гілку `main` (збереження в адмінці `/admin/` або `git push`) → Cloudflare запускає збірку й деплой → через 1–2 хв сайт оновлено.
Заходити в Cloudflare для оновлення не треба. Статус видно в Worker → **Deployments** / **Builds**.

## 1. Налаштування збірки (одноразово)

Workers & Pages → `dr-anastasiia-prystaia` → **Settings** → **Build**:

| Поле | Значення |
|---|---|
| Git repository | `Anprystaia/dr.anastasiia_prystaia` (уже підключено) |
| Branch control → Production branch | `main` |
| Build command | `node tools/build/build.mjs` |
| Deploy command | `npx wrangler deploy` |
| Non-production branch deploy command | `npx wrangler versions upload` (за замовчуванням, можна не чіпати) |
| Path (Root directory) | `/` (порожньо) |
| Build variables | не потрібні (версія Node береться з `.node-version`) |

Збережіть і запустіть збірку: **Deployments** → **Retry build** або зробіть будь-який коміт у `main`.

## 2. Перевірити адресу workers.dev

Після успішної збірки сайт відкривається за адресою `https://dr-anastasiia-prystaia.an-prystaia.workers.dev`.
Якщо адреса не працює: Worker → **Settings** → **Domains & Routes** → у рядку `workers.dev` → **Enable**.

Перевірте:
- головну, `/pryyom/`, `/online/`, `/interviu/`, `/dokumenty/`, неіснуючу адресу (має показати сторінку 404);
- `/admin/` → «Увійти за допомогою токена доступу» → змінити дрібницю → «Опублікувати» → у Deployments з'являється нова збірка, через 1–2 хв зміна видна. Поверніть зміну назад;
- заголовки (у Терміналі):
  `curl -sI https://dr-anastasiia-prystaia.an-prystaia.workers.dev/admin/ | grep -i -E "x-robots|cache-control"`
  має показати `noindex, nofollow` і `no-cache`;
- `https://…workers.dev/_headers` має давати 404.

## 3. Домен proctolog-prystaia.com → Cloudflare DNS

1. Cloudflare → **Domains** → **Onboard a domain** (Add a domain) → `proctolog-prystaia.com` → план **Free**.
2. Cloudflare підтягне наявні DNS-записи. **Перевірте**: якщо на домені є пошта (`MX`, `TXT` зі `spf`/`dkim`), записи мають лишитися. Записи `A`/`CNAME` для `@` і `www`, що ведуть на Netlify, видаліть: їх замінить крок 4.
3. Cloudflare покаже 2 nameservers (`xxx.ns.cloudflare.com`).
4. Namecheap → Domain List → `proctolog-prystaia.com` → **Manage** → **Nameservers** → **Custom DNS** → вставити обидва → зберегти.
5. Дочекайтеся статусу **Active** у Cloudflare: зазвичай до години, іноді до 24 год. Під час переключення сайт може бути короткочасно недоступний.

## 4. Прив'язати домен до Worker'а

Worker `dr-anastasiia-prystaia` → **Settings** → **Domains & Routes** → **Add** → **Custom domain**:
- `proctolog-prystaia.com`;
- потім ще `www.proctolog-prystaia.com`.

DNS-запис і SSL-сертифікат Cloudflare створює сам за кілька хвилин.

Переадресація `www` → без `www`: домен → **Rules** → **Redirect Rules** → шаблон **Redirect from WWW to root** → Deploy.

## 5. Налаштування домену (щоб Cloudflare не змінював сторінки)

У домені `proctolog-prystaia.com`:
- **Email Address Obfuscation** (Scrape Shield / Security → Settings): **вимкнути**. Інакше Cloudflare переписує e-mail у HTML і додає свій скрипт.
- **Rocket Loader** (Speed): **вимкнено** (за замовчуванням так і є).
- **SSL/TLS** → режим **Full (strict)**.

## 6. Вимкнути Netlify

Коли `https://proctolog-prystaia.com` працює з Cloudflare і адмінка публікує зміни:
- Netlify → сайт → **Domain management**: видалити `proctolog-prystaia.com`;
- **Site configuration** → **Build & deploy** → **Stop builds** (або видалити сайт).

`netlify.toml` Cloudflare ігнорує, тож його можна залишити або видалити.

## Безкоштовний тариф: ліміти

- **Відвідування не обмежені.** Сайт складається лише зі статичних файлів, коду Worker'а в ньому немає, а запити до статичних файлів безкоштовні й безлімітні. Ліміт 100 000 запитів на день (Usage → Requests today) стосується тільки коду Worker'а, тож для цього сайту лічильник лишатиметься біля нуля.
- **3 000 хвилин збірки на місяць**, 1 збірка за раз. Одна збірка триває близько хвилини.
- До 20 000 файлів, до 25 МБ на файл (зараз близько 75 файлів, 2.5 МБ).

## Якщо щось пішло не так

- **Збірка впала:** Deployments/Builds → збірка → журнал. Найчастіші причини:
  - синтаксична помилка в `content/*.json` або в шаблоні в `tools/build/`;
  - назва в `wrangler.jsonc` не збігається з назвою Worker'а.
- **Повернути попередню версію:** Worker → **Deployments** → потрібна версія → **Rollback**.
