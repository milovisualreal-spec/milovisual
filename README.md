# MiloVisual

Клиентский мод **MiloVisual** для Minecraft 1.21.11 (Fabric).

## Скачать

Готовые сборки публикуются в разделе [Releases](../../releases/latest): файл `milovisual-<версия>.jar`.

Последняя версия: **5.14** — [milovisual-5.14.jar](../../releases/latest).

## Установка

1. Установите Fabric Loader 0.18.0 или новее для Minecraft 1.21.11.
2. Скачайте `milovisual-5.14.jar` из Releases и положите в папку `mods`.
3. Убедитесь, что в `mods` лежит Fabric API.

Требования: Minecraft 1.21.11, Fabric Loader >= 0.18.0, Fabric API, Java 21+.

## Обновления

Новые версии выходят как GitHub Releases. При публикации релиза workflow `VK release notification` (`.github/workflows/vk-release.yml`) отправляет пост в сообщество ВКонтакте (метод VK API `wall.post`).

Для отправки нужны секреты репозитория (Settings → Secrets and variables → Actions):

- `VK_TOKEN` — ключ доступа сообщества ВК с правом «Стена»;
- `VK_GROUP_ID` — числовой ID сообщества ВК.

Проверить отправку вручную: Actions → **VK release notification** → **Run workflow**, указав тег релиза (например, `v5.14`).

## Структура

- `.github/workflows/vk-release.yml` — workflow публикации уведомлений о релизах в ВК;
- `scripts/vk_release_notify.mjs` — скрипт публикации (Node.js 22, без сторонних зависимостей).
