// Публикует пост в сообществе ВКонтакте о новом релизе GitHub.
// Запускается из GitHub Actions при событии release (published).
// Требует переменные окружения: VK_TOKEN, VK_GROUP_ID.
// Флаги для локальной проверки: --test (тестовые данные), --dry-run (не отправлять).

import { existsSync, readFileSync } from "node:fs";
import process from "node:process";

const VK_API_VERSION = "5.199";
const MAX_MESSAGE_LENGTH = 3500;

function loadRelease() {
  const eventName = process.env.GITHUB_EVENT_NAME || "";
  const eventPath = process.env.GITHUB_EVENT_PATH || "";
  const repo = process.env.GITHUB_REPOSITORY || "owner/repo";

  let payload = {};
  if (eventPath && existsSync(eventPath)) {
    payload = JSON.parse(readFileSync(eventPath, "utf8"));
  }

  const isTest = process.argv.includes("--test") || eventName === "workflow_dispatch";
  if (isTest) {
    const inputs = payload.inputs || {};
    const tag = (inputs.tag || "v0.0.0-test").trim();
    return {
      name: (inputs.name || "Тестовый релиз").trim(),
      tag_name: tag,
      html_url: `https://github.com/${repo}/releases/tag/${tag}`,
      body: (inputs.body || "Проверка уведомления о новом релизе.").trim(),
      prerelease: false,
    };
  }

  const release = payload.release;
  if (!release) {
    throw new Error(
      "В событии GitHub нет данных о релизе. Скрипт запускается событием release (published) или вручную с флагом --test."
    );
  }
  return release;
}

function buildMessage(release, repo) {
  const title = (release.name || release.tag_name || "Новый релиз").trim();
  const tag = (release.tag_name || "").trim();
  const url = release.html_url || `https://github.com/${repo}/releases`;

  // Markdown-ссылки из описания релиза превращаем в обычный текст: ВК не рендерит markdown.
  let notes = (release.body || "").trim();
  notes = notes.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, "$1 ($2)");
  notes = notes.replace(/^#{1,6}\s+/gm, "");

  const lines = [];
  lines.push(release.prerelease ? `Предрелиз: ${title}` : `Новая версия: ${title}`);
  if (tag) lines.push(`Тег: ${tag}`);
  lines.push("");
  if (notes) lines.push(notes);
  lines.push("", `Подробнее и скачать: ${url}`);

  let message = lines.join("\n").trim();
  if (message.length > MAX_MESSAGE_LENGTH) {
    message = message.slice(0, MAX_MESSAGE_LENGTH - 1) + "…";
  }
  return { message, url };
}

async function wallPost({ token, groupId, message, url }) {
  const body = new URLSearchParams({
    owner_id: `-${groupId}`,
    from_group: "1",
    message,
    attachments: url,
    access_token: token,
    v: VK_API_VERSION,
  });

  const res = await fetch("https://api.vk.com/method/wall.post", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`VK вернул не-JSON (HTTP ${res.status}): ${text.slice(0, 300)}`);
  }

  if (data.error) {
    const e = data.error;
    const detail = e.error_text ? ` — ${e.error_text}` : "";
    throw new Error(`Ошибка VK API ${e.error_code}: ${e.error_msg}${detail}`);
  }
  return data.response;
}

async function main() {
  const release = loadRelease();
  const repo = process.env.GITHUB_REPOSITORY || "";
  const { message, url } = buildMessage(release, repo);

  console.log("Текст публикации:");
  console.log("-".repeat(40));
  console.log(message);
  console.log("-".repeat(40));

  if (process.argv.includes("--dry-run")) {
    console.log("Dry-run: в VK ничего не отправлено.");
    return;
  }

  const token = (process.env.VK_TOKEN || "").trim();
  const groupIdRaw = (process.env.VK_GROUP_ID || "").trim();
  if (!token) throw new Error("Не задан VK_TOKEN (секрет репозитория).");
  if (!groupIdRaw) throw new Error("Не задан VK_GROUP_ID (секрет репозитория).");

  const groupId = groupIdRaw.replace(/\D/g, "");
  if (!groupId) {
    throw new Error(`VK_GROUP_ID должен содержать числовой ID сообщества, получено: ${groupIdRaw}`);
  }

  const response = await wallPost({ token, groupId, message, url });
  console.log(`Пост опубликован: https://vk.com/wall-${groupId}_${response.post_id}`);
}

main().catch((err) => {
  console.error("Не удалось опубликовать релиз во ВКонтакте:", err.message);
  process.exit(1);
});
