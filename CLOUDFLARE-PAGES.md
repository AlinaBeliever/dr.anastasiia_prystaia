# Перенос сайту з Netlify на Cloudflare Pages

Сайт: https://proctolog-prystaia.com · репозиторій: `Anprystaia/dr.anastasiia_prystaia` · домен: Namecheap.
Усе робиться в **акаунті Cloudflare Анастасії**. Зміст і вигляд сайту не змінюються: Cloudflare збирає той самий код, що й Netlify.

Поки домен не переключено (крок 4), старий сайт на Netlify працює як раніше, тож кроки 1–3 нічого не ламають.

## Як це працюватиме після переносу

Cloudflare один раз підключається до репозиторію на GitHub. Далі **кожен коміт у гілку `main` сам публікує сайт** приблизно за 1–2 хв:
- збереження в адмінці `/admin/` (це коміт у GitHub);
- `git push` оновленого коду в `main`.

Щоб оновити код, заходити в Cloudflare не треба: досить `git push`. У Cloudflare можна тільки подивитися статус збірки (Workers & Pages → проєкт → Deployments).

## 1. Підключити репозиторій (одноразово)

1. https://dash.cloudflare.com, увійти в акаунт Анастасії.
2. **Workers & Pages** → **Create** → вкладка **Pages** → **Import an existing Git repository**.
   Саме **Pages**, а не Workers: Cloudflare часто пропонує Workers першим.
3. **Connect GitHub**. Відкриється GitHub: там має бути виконано вхід в акаунт **Anprystaia**, бо репозиторій належить йому.
   Install & Authorize → **Only select repositories** → `dr.anastasiia_prystaia`.
   Це єдиний вхід у GitHub, який потрібен. Якщо Анастасія підключає сама, далі все продовжується в Cloudflare.
4. Обрати репозиторій `dr.anastasiia_prystaia` → **Begin setup**.

## 2. Налаштування збірки

| Поле | Значення |
|---|---|
| Project name | `proctolog-prystaia` (буде адреса `proctolog-prystaia.pages.dev`) |
| Production branch | `main` |
| Framework preset | `None` |
| Build command | `node tools/build/build.mjs` |
| Build output directory | `site` |
| Root directory | залишити порожнім |
| Environment variables | `NODE_VERSION` = `22` |

**Save and Deploy**. Перша збірка триває 1–2 хв.

## 3. Перевірити тимчасову адресу

Відкрийте `https://proctolog-prystaia.pages.dev` і перевірте:
- головну, `/pryyom/`, `/online/`, `/interviu/`, `/dokumenty/`, неіснуючу сторінку (має показати 404);
- `/admin/` → «Увійти за допомогою токена доступу» → змінити дрібницю → «Опублікувати» → у Deployments з'являється нова збірка, і через 1–2 хв зміна видна на `.pages.dev`. Поверніть зміну назад;
- заголовки (у Терміналі):
  `curl -sI https://proctolog-prystaia.pages.dev/admin/ | grep -i -E "x-robots|cache-control"`
  має показати `noindex, nofollow` і `no-cache`.

Заголовки беруться з файлу `site/_headers`. Cloudflare не читає `netlify.toml`, тому ті самі правила повторено в `_headers`.

## 4. Підключити домен proctolog-prystaia.com

Щоб Cloudflare обслуговував кореневий домен (без `www`), DNS домену має бути в Cloudflare. Для цього потрібно змінити nameservers у Namecheap.

1. Cloudflare → **Add a domain** → `proctolog-prystaia.com` → план **Free**.
2. Cloudflare сам підтягне наявні DNS-записи. **Перевірте список**: якщо на домені є пошта (записи `MX`, `TXT` з `spf`/`dkim`), вони мають бути в списку. Записи, що вказують на Netlify (`A`/`CNAME` для `@` і `www`), можна видалити. Їх замінить крок 6.
3. Cloudflare покаже 2 nameservers (вигляду `xxx.ns.cloudflare.com`).
4. Namecheap → Domain List → `proctolog-prystaia.com` → **Manage** → **Nameservers** → **Custom DNS** → вставити обидва → зберегти.
5. Зачекайте, поки Cloudflare напише, що домен **Active**: зазвичай до години, іноді до 24 год. Під час переключення сайт може бути короткочасно недоступний.
6. Workers & Pages → проєкт → **Custom domains** → **Set up a custom domain**:
   - `proctolog-prystaia.com`;
   - потім ще `www.proctolog-prystaia.com`.
   SSL-сертифікат Cloudflare видає сам за кілька хвилин.
7. Переадресація `www` → без `www`: домен → **Rules** → **Redirect Rules** → шаблон **Redirect from WWW to root** → Deploy.

## 5. Налаштування домену в Cloudflare (щоб нічого не змінювало сторінки)

У домені `proctolog-prystaia.com`:
- **Scrape Shield** (або Security → Settings) → **Email Address Obfuscation**: **вимкнути**. Інакше Cloudflare переписує e-mail у HTML і додає свій скрипт.
- **Speed** → **Rocket Loader**: має бути **вимкнено** (за замовчуванням так і є).
- **SSL/TLS** → режим **Full** (або Full (strict)).

## 6. Вимкнути Netlify

Коли `https://proctolog-prystaia.com` відкривається з Cloudflare (у Deployments видно свіжу збірку, сайт працює, адмінка публікує):
- Netlify → сайт → **Domain management**: видалити `proctolog-prystaia.com`;
- **Site configuration** → **Build & deploy** → **Stop builds** (або видалити сайт повністю).

Файл `netlify.toml` Cloudflare ігнорує, тож його можна залишити або видалити. На сайт це не впливає.

## Безкоштовний тариф: ліміти

- 500 збірок на місяць: кожне збереження в адмінці й кожен push = 1 збірка. Для цього сайту запас великий.
- Трафік і кількість відвідувачів не обмежені.
- До 20 000 файлів і до 25 МБ на файл (зараз близько 75 файлів, 2.5 МБ).

## Якщо щось пішло не так

- **Збірка впала:** Deployments → збірка → **View details**, там журнал. Найчастіше причина в синтаксичній помилці в `content/*.json` або в шаблоні в `tools/build/`.
- **Повернути попередню версію:** Deployments → потрібна збірка → **⋯** → **Rollback to this deployment**.
- **Не використовуйте «Upload assets» (Direct Upload)** для цього проєкту. Проєкт без Git не публікує збереження з адмінки, а перевести його на Git потім не можна.
