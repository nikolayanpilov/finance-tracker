# Мои финансы

Русскоязычный трекер доходов и расходов в EUR. Записи доступны после входа и синхронизируются через Cloud Firestore.

1. Создайте отдельный проект Firebase и зарегистрируйте веб-приложение. В `firebase-config.js` вставьте объект веб-конфигурации после `export default`. Не добавляйте ключи сервисных аккаунтов.
2. Включите Authentication → Sign-in method → Google; в Settings → Authorized domains добавьте `nikolayanpilov.github.io`.
3. Создайте Cloud Firestore в Production mode и опубликуйте `firestore.rules`. Не заменяйте ими правила существующего проекта календаря.
4. В GitHub откройте Settings → Pages → Deploy from a branch → `main` → `/ (root)`.
5. Войдите через Google и добавьте тестовый расход 12,50 EUR. Проверьте синхронизацию на другом устройстве с тем же аккаунтом, затем убедитесь, что другой аккаунт не видит тестовую запись.
