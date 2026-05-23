# Telegram Terminal MCP

Этот проект содержит MCP-сервер для двустороннего управления терминалом через Telegram Bot.

## Доступные инструменты

После подключения MCP появятся следующие инструменты:

| Инструмент | Описание |
|---|---|
| `telegram_get_bot_info` | Проверить подключение бота |
| `telegram_send_message` | Отправить сообщение в Telegram |
| `telegram_get_updates` | Получить новые команды от пользователя |
| `telegram_execute_command` | Выполнить команду и отправить результат в Telegram |
| `telegram_poll_and_execute` | Авто-режим: проверить и выполнить все новые /run команды |

## Как пользователь управляет через Telegram

Отправь боту:
- `/run <команда>` — выполнить shell команду
- Примеры: `/run ls -la`, `/run df -h`, `/run ps aux`

## Узнать свой chat_id

Напиши боту @userinfobot в Telegram → `/start` → получишь свой ID.
