#!/bin/bash
# ╔══════════════════════════════════════════════════════════════════╗
# ║   Telegram Terminal MCP — Скрипт установки и настройки          ║
# ╚══════════════════════════════════════════════════════════════════╝

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CLAUDE_CONFIG="$HOME/.claude/settings.json"

echo ""
echo "🤖 Telegram Terminal MCP — Установка"
echo "======================================"
echo ""

# ── 1. Проверка Python ────────────────────────────────────────────
if ! command -v python3 &>/dev/null; then
    echo "❌ Python3 не найден. Установи Python 3.10+"
    exit 1
fi
PYTHON=$(command -v python3)
echo "✅ Python: $($PYTHON --version)"

# ── 2. Установка зависимостей ─────────────────────────────────────
echo ""
echo "📦 Устанавливаю зависимости..."
$PYTHON -m pip install -q --upgrade mcp httpx
echo "✅ Зависимости установлены"

# ── 3. Ввод токена ────────────────────────────────────────────────
echo ""
echo "🔑 Введи токен Telegram бота (от @BotFather):"
echo "   Формат: 123456789:ABCdef..."
read -r -s BOT_TOKEN
if [ -z "$BOT_TOKEN" ]; then
    echo "❌ Токен не введён. Прерываю."
    exit 1
fi

echo ""
echo "👤 Введи твой Telegram chat_id (число)."
echo "   Узнать можно через @userinfobot — отправь ему /start"
echo "   Можно оставить пустым (небезопасно — бот ответит всем):"
read -r CHAT_ID

# ── 4. Обновление конфига Claude ──────────────────────────────────
echo ""
echo "⚙️  Настраиваю ~/.claude/settings.json ..."

mkdir -p "$HOME/.claude"

# Создать или обновить settings.json
if [ -f "$CLAUDE_CONFIG" ]; then
    # Файл существует — добавить/обновить секцию mcpServers
    EXISTING=$(cat "$CLAUDE_CONFIG")
    python3 - <<PYEOF
import json, sys

config_path = "$CLAUDE_CONFIG"
with open(config_path) as f:
    cfg = json.load(f)

cfg.setdefault("mcpServers", {})
cfg["mcpServers"]["telegram-terminal"] = {
    "command": "$PYTHON",
    "args": ["$SCRIPT_DIR/server.py"],
    "env": {
        "TELEGRAM_BOT_TOKEN": "$BOT_TOKEN",
        "TELEGRAM_ALLOWED_CHAT_IDS": "$CHAT_ID"
    }
}

with open(config_path, "w") as f:
    json.dump(cfg, f, indent=2, ensure_ascii=False)

print("✅ Конфиг обновлён")
PYEOF
else
    # Файл не существует — создать новый
    cat > "$CLAUDE_CONFIG" <<JSON
{
  "mcpServers": {
    "telegram-terminal": {
      "command": "$PYTHON",
      "args": ["$SCRIPT_DIR/server.py"],
      "env": {
        "TELEGRAM_BOT_TOKEN": "$BOT_TOKEN",
        "TELEGRAM_ALLOWED_CHAT_IDS": "$CHAT_ID"
      }
    }
  }
}
JSON
    echo "✅ Конфиг создан"
fi

# ── 5. Проверка подключения ───────────────────────────────────────
echo ""
echo "🔍 Проверяю подключение к Telegram..."
RESULT=$(curl -s "https://api.telegram.org/bot${BOT_TOKEN}/getMe")
if echo "$RESULT" | grep -q '"ok":true'; then
    BOT_NAME=$(echo "$RESULT" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['result']['first_name'])")
    BOT_USERNAME=$(echo "$RESULT" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['result']['username'])")
    echo "✅ Бот подключён: $BOT_NAME (@$BOT_USERNAME)"
else
    echo "⚠️  Не удалось проверить токен. Проверь правильность:"
    echo "   $RESULT"
fi

# ── 6. Итог ───────────────────────────────────────────────────────
echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║  ✅ Установка завершена!                          ║"
echo "╠══════════════════════════════════════════════════╣"
echo "║  Перезапусти Claude Desktop / Cowork             ║"
echo "║  чтобы MCP сервер загрузился.                    ║"
echo "║                                                   ║"
echo "║  Команды в Telegram боте:                         ║"
echo "║  /run ls -la      — выполнить команду             ║"
echo "║  /run pwd         — текущая директория            ║"
echo "║  /run df -h       — место на диске                ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
