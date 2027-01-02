# Ясный Дом — Android

Репозиторий исходников и сборки Android-приложения.

## Актуальная структура

- `yasny-dom-mobile-test-v9.zip` — базовый Expo-проект.
- `mobile-source/` — актуальные файлы приложения, которые workflow накладывает поверх базового архива.
- `android-assets/` — исходная фирменная иконка.
- `.github/workflows/android-apk.yml` — сборка и публикация APK через GitHub Actions.

## Сборка

1. Откройте GitHub → Actions → **Build and publish Android APK**.
2. Запустите workflow вручную либо отправьте commit в `main`.
3. Workflow проверяет исходный архив, устанавливает Node.js и Java, устанавливает Android SDK, настраивает Firebase Android, устанавливает зависимости, генерирует иконку и splash, запускает тесты лояльности и подписок, выполняет Expo prebuild, встраивает `index.android.bundle`, собирает debug APK через Gradle и публикует APK в GitHub Release и Actions Artifact.

Expo EAS и `EXPO_TOKEN` текущему workflow не требуются.

## Firebase и уведомления

- Android package: `by.yasnydom.mobile`.
- Firebase project: `yasni-8b119`.
- Клиентский Firebase config находится в `mobile-source/google-services.json`. При необходимости workflow может переопределить его секретом GitHub Actions `GOOGLE_SERVICES_JSON_BASE64`.
- Приложение получает Android FCM device token и передаёт его в Supabase Edge Function `yd-push` действием `register_fcm`.
- Серверная отправка FCM использует секрет Supabase Edge Function `FCM_SERVICE_ACCOUNT` (JSON service account). Приватный ключ нельзя добавлять в APK, клиентский код или Git.
- Существующие Web Push-подписки сайта продолжают обслуживаться той же Edge Function.

## Важные ограничения

- Текущий APK — debug/test build, не production-подпись и не релиз Google Play.
- Сборка 55: версия приложения 1.7.x, Android versionCode 8; APK опубликован как предварительный релиз.
- В workflow есть автоматические тесты лояльности и подписок. Они не заменяют полное E2E-тестирование на реальном Android-устройстве.
- Реальные списания баллов, банковский эквайринг и безопасная миграция legacy phone/password авторизации требуют отдельной серверной проверки.
- Не включайте RLS массово и не меняйте схему БД без отдельной миграции и проверки всех существующих операций.
- Не храните service-role keys, Firebase service-account private key, пароли или иные серверные секреты в репозитории.


## Визуальная сборка 02.01.2027

- APK-only визуальная итерация: кабинет, быстрые действия, список заказов, баллы, подписки и мобильная компоновка админ-панели.
- Изменения оформления загружаются только для Android WebView с маркером `YasnyDomAndroidApp/1`.
- Бизнес-логика, Supabase schema/data, Edge Functions, секреты и push backend не менялись.


### Android visual iteration 3 — 2027-01-02
- APK-only catalog navigation: two top tabs (gold and violet) and full-width red packages tab.
- APK-only workshop login layout, customer navigation visibility, Telegram settings, compact quiz and profile button.
- No database, server logic, push backend or business-flow changes.
