# Редактирование портфолио

| Страница | Адрес | Файл |
| --- | --- | --- |
| Главная | https://soulyix.space/ | `index.html` |
| Все проекты | https://soulyix.space/projects/ | `projects/index.html` |
| Услуги | https://soulyix.space/services/ | `services/index.html` |

Тексты, проекты, услуги и цены редактируются в `js/content.js`. Для полей `ru` и `en` указывайте обе версии текста. Чтобы показать проект на главной, задайте ему `featured: true`. Все записи из `projects` видны в каталоге.

Превью проектов храните в `assets/projects/`. Локальные пути в `image`, `video`, `url` и `source` задавайте от папки сайта, например `assets/projects/example.webp`. В HTML используйте пути относительно страницы: `./services/` на главной и `../css/style.css` на вложенной странице.

Для перехода к разделу добавьте его ID к ссылке, например `./services/#process`. После открытия раздела сайт уберёт якорь из адресной строки.

Для проверки откройте папку `abt` в VS Code, запустите Live Preview и переходите по адресам `/`, `/projects/` и `/services/` на локальном сервере. В GitHub Pages эти адреса открывают `index.html` из соответствующих папок. Файлы `projects.html` и `services.html` сохраняют работоспособность старых ссылок.
