#!/usr/bin/env python3
"""
Telegram Terminal MCP Server
Двустороннее управление терминалом через Telegram Bot
Использует официальный Telegram Bot API: https://core.telegram.org/bots/api
"""

import asyncio
import json
import subprocess
import os
import sys
from typing import Any
import httpx
from mcp.server import Server
from mcp.server.stdio import stdio_server
from mcp import types

# ── Конфигурация из переменных окружения ──────────────────────────────────────
BOT_TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "")
_raw_ids = os.environ.get("TELEGRAM_ALLOWED_CHAT_IDS", "")
ALLOWED_CHAT_IDS = [cid.strip() for cid in _raw_ids.split(",") if cid.strip()]

TELEGRAM_API = f"https://api.telegram.org/bot{BOT_TOKEN}"

# Последний обработанный update_id (для getUpdates с offset)
_last_update_id: int = 0

# ── Инициализация MCP сервера ─────────────────────────────────────────────────
app = Server("telegram-terminal")


async def tg(method: str, **params) -> dict:
    """Выполнить запрос к Telegram Bot API."""
    filtered = {k: v for k, v in params.items() if v is not None}
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(f"{TELEGRAM_API}/{method}", json=filtered)
        return resp.json()


# ── Список инструментов ───────────────────────────────────────────────────────
@app.list_tools()
async def list_tools() -> list[types.Tool]:
    return [
        types.Tool(
            name="telegram_get_bot_info",
            description=(
                "Получить информацию о подключённом Telegram боте "
                "(username, имя, ID). Используй для проверки подключения."
            ),
            inputSchema={"type": "object", "properties": {}},
        ),
        types.Tool(
            name="telegram_send_message",
            description=(
                "Отправить сообщение в Telegram чат. "
                "Используй для уведомлений о выполненных задачах, ошибках или статусе."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "chat_id": {
                        "type": "string",
                        "description": "ID чата Telegram (число или @username канала)",
                    },
                    "text": {
                        "type": "string",
                        "description": "Текст сообщения. Поддерживает Markdown.",
                    },
                    "parse_mode": {
                        "type": "string",
                        "description": "Формат: Markdown или HTML",
                        "default": "Markdown",
                    },
                },
                "required": ["chat_id", "text"],
            },
        ),
        types.Tool(
            name="telegram_get_updates",
            description=(
                "Получить новые сообщения/команды от пользователя из Telegram. "
                "Используй в scheduled задачах для проверки входящих команд."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "limit": {
                        "type": "integer",
                        "description": "Максимум сообщений за раз (1-100)",
                        "default": 10,
                    }
                },
            },
        ),
        types.Tool(
            name="telegram_execute_command",
            description=(
                "Выполнить команду терминала и отправить результат в Telegram. "
                "Главный инструмент для управления компьютером через Telegram."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "command": {
                        "type": "string",
                        "description": "Shell-команда для выполнения (bash)",
                    },
                    "chat_id": {
                        "type": "string",
                        "description": "Telegram chat ID для отправки результата",
                    },
                    "working_dir": {
                        "type": "string",
                        "description": "Рабочая директория (по умолчанию: домашняя)",
                    },
                    "timeout": {
                        "type": "integer",
                        "description": "Таймаут выполнения в секундах (по умолчанию: 30)",
                        "default": 30,
                    },
                },
                "required": ["command", "chat_id"],
            },
        ),
        types.Tool(
            name="telegram_poll_and_execute",
            description=(
                "Проверить новые команды в Telegram и автоматически выполнить их в терминале. "
                "Используй для полностью автоматического режима управления через Telegram."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "auto_execute": {
                        "type": "boolean",
                        "description": "Если true — выполнять команды автоматически. Если false — только показать список команд.",
                        "default": False,
                    }
                },
            },
        ),
    ]


# ── Обработка инструментов ────────────────────────────────────────────────────
@app.call_tool()
async def call_tool(name: str, arguments: dict) -> list[types.TextContent]:
    global _last_update_id

    if not BOT_TOKEN:
        return [types.TextContent(
            type="text",
            text="❌ Ошибка: переменная окружения TELEGRAM_BOT_TOKEN не задана.\n"
                 "Укажи токен в конфигурации MCP сервера.",
        )]

    # ── telegram_get_bot_info ─────────────────────────────────────────────────
    if name == "telegram_get_bot_info":
        result = await tg("getMe")
        if result.get("ok"):
            bot = result["result"]
            info = (
                f"✅ Бот подключён!\n"
                f"• Имя: {bot.get('first_name')}\n"
                f"• Username: @{bot.get('username')}\n"
                f"• ID: {bot.get('id')}\n"
                f"• Поддерживает группы: {bot.get('can_join_groups', False)}"
            )
            return [types.TextContent(type="text", text=info)]
        return [types.TextContent(type="text", text=f"❌ Ошибка: {result}")]

    # ── telegram_send_message ─────────────────────────────────────────────────
    if name == "telegram_send_message":
        chat_id = arguments["chat_id"]
        text = arguments["text"]
        parse_mode = arguments.get("parse_mode", "Markdown")
        result = await tg("sendMessage", chat_id=chat_id, text=text, parse_mode=parse_mode)
        if result.get("ok"):
            return [types.TextContent(type="text", text=f"✅ Сообщение отправлено в чат {chat_id}")]
        # Fallback без parse_mode если ошибка форматирования
        result2 = await tg("sendMessage", chat_id=chat_id, text=text)
        if result2.get("ok"):
            return [types.TextContent(type="text", text=f"✅ Сообщение отправлено (plain text) в чат {chat_id}")]
        return [types.TextContent(type="text", text=f"❌ Ошибка отправки: {result}")]

    # ── telegram_get_updates ──────────────────────────────────────────────────
    if name == "telegram_get_updates":
        limit = arguments.get("limit", 10)
        result = await tg(
            "getUpdates",
            offset=(_last_update_id + 1) if _last_update_id else None,
            limit=limit,
            timeout=1,
        )
        if not result.get("ok"):
            return [types.TextContent(type="text", text=f"❌ Ошибка getUpdates: {result}")]

        updates = result["result"]
        if not updates:
            return [types.TextContent(type="text", text="📭 Новых сообщений нет.")]

        messages = []
        for upd in updates:
            uid = upd["update_id"]
            if uid > _last_update_id:
                _last_update_id = uid

            msg = upd.get("message") or upd.get("edited_message")
            if not msg:
                continue

            chat_id = str(msg["chat"]["id"])
            first = msg["chat"].get("first_name", "")
            last = msg["chat"].get("last_name", "")
            username = msg["chat"].get("username", "")
            text = msg.get("text", "")

            # Проверка доступа
            if ALLOWED_CHAT_IDS and chat_id not in ALLOWED_CHAT_IDS:
                await tg(
                    "sendMessage",
                    chat_id=chat_id,
                    text="⛔ Доступ запрещён. Ваш chat_id не в списке разрешённых.",
                )
                continue

            messages.append({
                "chat_id": chat_id,
                "from": f"{first} {last}".strip() or username or chat_id,
                "text": text,
                "date": msg.get("date"),
            })

        if not messages:
            return [types.TextContent(type="text", text="📭 Авторизованных сообщений нет.")]

        return [types.TextContent(
            type="text",
            text=json.dumps(messages, ensure_ascii=False, indent=2),
        )]

    # ── telegram_execute_command ──────────────────────────────────────────────
    if name == "telegram_execute_command":
        command = arguments["command"]
        chat_id = arguments["chat_id"]
        working_dir = arguments.get("working_dir") or os.path.expanduser("~")
        timeout_sec = arguments.get("timeout", 30)

        # Уведомить о начале выполнения
        await tg(
            "sendMessage",
            chat_id=chat_id,
            text=f"⚙️ Выполняю:\n```\n{command}\n```",
            parse_mode="Markdown",
        )

        try:
            proc = subprocess.run(
                command,
                shell=True,
                capture_output=True,
                text=True,
                timeout=timeout_sec,
                cwd=working_dir,
            )
            stdout = proc.stdout.strip()
            stderr = proc.stderr.strip()
            code = proc.returncode

            icon = "✅" if code == 0 else "⚠️"
            msg = f"{icon} Завершено (exit code: `{code}`)\n"
            if stdout:
                # Разбить длинный вывод на части (лимит Telegram: 4096 символов)
                chunks = [stdout[i:i+3000] for i in range(0, min(len(stdout), 9000), 3000)]
                for chunk in chunks:
                    await tg(
                        "sendMessage",
                        chat_id=chat_id,
                        text=f"```\n{chunk}\n```",
                        parse_mode="Markdown",
                    )
            if stderr:
                await tg(
                    "sendMessage",
                    chat_id=chat_id,
                    text=f"⚠️ Stderr:\n```\n{stderr[:2000]}\n```",
                    parse_mode="Markdown",
                )
            if not stdout and not stderr:
                await tg("sendMessage", chat_id=chat_id, text=f"{icon} Команда выполнена (нет вывода).")

            return [types.TextContent(
                type="text",
                text=f"Команда выполнена. code={code}\nstdout={stdout[:500]}\nstderr={stderr[:200]}",
            )]

        except subprocess.TimeoutExpired:
            err = f"❌ Таймаут: команда не завершилась за {timeout_sec} сек."
            await tg("sendMessage", chat_id=chat_id, text=err)
            return [types.TextContent(type="text", text=err)]
        except Exception as exc:
            err = f"❌ Ошибка выполнения: {exc}"
            await tg("sendMessage", chat_id=chat_id, text=err)
            return [types.TextContent(type="text", text=err)]

    # ── telegram_poll_and_execute ─────────────────────────────────────────────
    if name == "telegram_poll_and_execute":
        auto_execute = arguments.get("auto_execute", False)

        # Получить обновления
        result = await tg(
            "getUpdates",
            offset=(_last_update_id + 1) if _last_update_id else None,
            limit=20,
            timeout=1,
        )
        if not result.get("ok"):
            return [types.TextContent(type="text", text=f"❌ Ошибка: {result}")]

        updates = result["result"]
        if not updates:
            return [types.TextContent(type="text", text="📭 Нет новых команд.")]

        executed = []
        for upd in updates:
            uid = upd["update_id"]
            if uid > _last_update_id:
                _last_update_id = uid

            msg = upd.get("message")
            if not msg or not msg.get("text"):
                continue

            chat_id = str(msg["chat"]["id"])
            text = msg["text"].strip()

            if ALLOWED_CHAT_IDS and chat_id not in ALLOWED_CHAT_IDS:
                await tg("sendMessage", chat_id=chat_id, text="⛔ Доступ запрещён.")
                continue

            if not text.startswith("/run ") and not auto_execute:
                executed.append({"chat_id": chat_id, "text": text, "action": "pending (требует /run или auto_execute=true)"})
                continue

            # Определить команду
            command = text[5:] if text.startswith("/run ") else text

            if auto_execute or text.startswith("/run "):
                await tg("sendMessage", chat_id=chat_id,
                         text=f"⚙️ Выполняю:\n```\n{command}\n```", parse_mode="Markdown")
                try:
                    proc = subprocess.run(command, shell=True, capture_output=True,
                                          text=True, timeout=30, cwd=os.path.expanduser("~"))
                    out = proc.stdout.strip() or "(нет вывода)"
                    await tg("sendMessage", chat_id=chat_id,
                             text=f"```\n{out[:3000]}\n```", parse_mode="Markdown")
                    if proc.stderr.strip():
                        await tg("sendMessage", chat_id=chat_id,
                                 text=f"⚠️ ```\n{proc.stderr[:1000]}\n```", parse_mode="Markdown")
                    executed.append({"chat_id": chat_id, "command": command, "exit_code": proc.returncode})
                except Exception as exc:
                    await tg("sendMessage", chat_id=chat_id, text=f"❌ {exc}")
                    executed.append({"chat_id": chat_id, "command": command, "error": str(exc)})

        return [types.TextContent(
            type="text",
            text=json.dumps(executed, ensure_ascii=False, indent=2) if executed else "Нет команд для выполнения.",
        )]

    return [types.TextContent(type="text", text=f"❌ Неизвестный инструмент: {name}")]


# ── Точка входа ───────────────────────────────────────────────────────────────
async def main():
    async with stdio_server() as (read_stream, write_stream):
        await app.run(read_stream, write_stream, app.create_initialization_options())


if __name__ == "__main__":
    asyncio.run(main())
