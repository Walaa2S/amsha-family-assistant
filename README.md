<div align="center">

<img src="assets/banner.png" width="720" alt="عمشة, an illustrated grandmother peeking over her black abaya" />

# عمشة

**The strict grandma who runs our family chat.**<br>
An Arabic-speaking Telegram assistant for the home, built on self-hosted n8n and Google Gemini.

![n8n](https://img.shields.io/badge/n8n-self--hosted-EA4B71?logo=n8n&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Node.js_24-F7DF1E?logo=javascript&logoColor=black)
![Telegram](https://img.shields.io/badge/Telegram-Bot_API-26A5E4?logo=telegram&logoColor=white)
![Gemini](https://img.shields.io/badge/Google-Gemini-8E75B2?logo=googlegemini&logoColor=white)

[What she does](#what-she-does) · [How it works](#how-it-works) · [Privacy](#privacy) · [Setup](#setup) · [بالعربي](#بالعربي)

</div>

---

In every home, something always gets forgotten: the groceries, an appointment, a receipt nobody can find. So I hired some help. You write to «عمشة» in the family group, in everyday Gulf Arabic, and she takes care of the rest.

<div align="center">
<img src="assets/demo.png" width="400" alt="Illustrated chat: a shopping list, where the car is, and a warranty check" />
<img src="assets/amsha.gif" width="400" alt="Animation: someone says the milk ran out and عمشة notes it down" />

<sub>Illustrations with sample data. The bot itself replies in Arabic.</sub>
</div>

## What she does

| | |
|---|---|
| 🛒 **Shopping** | A shared list, plus price history that shows when an item got cheaper or more expensive |
| 🚗 **Cars** | Who has the car, last wash, oil changes, registration and insurance dates, yearly costs |
| 🧾 **Warranties** | Expiry dates with receipt photos, and a reminder before they run out |
| 📅 **Appointments** | Reminders, wake-up calls and calendar files |
| 🧹 **Chores** | Tasks with points for whoever gets them done |
| ☀️ **Daily summary** | Sent to the group at 7 AM and 12 noon |

## How it works

```mermaid
flowchart TD
    A[Telegram group] --> B[n8n trigger node]
    B --> C{Bot logic<br/>bot.js}
    C -->|button or known phrase| D[Update data]
    C -->|free text addressed to عمشة| E[Gemini]
    E -->|structured actions| F[Validate in code]
    F --> D
    E -.->|unavailable| G[Rule-based fallback]
    G --> D
    D --> H[Reply in Telegram]
    D --> I[(n8n data)]
    I --> J[Daily backup to Google Drive]
```

A few decisions worth pointing out:

- **Gemini interprets, code decides.** The model returns a fixed set of actions. Every date, car and item is checked in code before anything is saved, and the model has no action for deleting warranties, appointments or car records.
- **She still works when the AI is down.** If Gemini fails, common phrases are handled by rules.
- **She asks instead of guessing.** "Remind me at 8" gets "morning or evening?"
- **No public server.** Long polling lets her run on a home PC.

## Privacy

- She only answers chats on an allowlist and ignores everyone else.
- In the group, only messages addressed to her are processed. Other family conversation is skipped.
- Messages she needs the AI to understand are sent to Gemini, with the household data needed to answer. Photos are not sent.
- The Telegram token and Gemini key live in n8n credentials, never in the code or the backups.

**This repository contains no family data.** Names, cars, IDs and examples are made up, and it is a clean copy with its own history.

## Setup

Written for Windows with Node.js 24 and n8n 2.x.

1. Install n8n with `npm install -g n8n`, run it once to create your account, then close it.
2. Copy the contents of `custom/` to `%USERPROFILE%\.n8n\custom`.
3. In `bot/bot.js`, set your own values:

   | Constant | What to put |
   |---|---|
   | `GROUP`, `OWNER` | Your Telegram group ID and your user ID |
   | `PEOPLE` | Family member names |
   | `CARS`, `ALIAS` | Car names, and the ways your family says them |
   | `CALL` | Your bot's username |

   Set `OWNER` in `custom/FamilyBackup.node.js` too.
4. Import the workflow: `n8n import:workflow --input=bot/workflow.json`
5. In n8n, open the `عقل البوت` node and replace its code with your edited `bot.js`.
6. Start n8n, add your Telegram and Gemini credentials, select them in the nodes, and activate the workflow.
7. In BotFather, turn off group privacy with `/setprivacy`, then add the bot to your group.

<details>
<summary>Optional: daily backup to Google Drive</summary>

1. Install Google Drive for desktop.
2. Copy `family-backup.example.json` to `family-backup.json` in the same `custom` folder and set your Drive path.
3. Run `node backup/flow.js backup.json <telegram credential id>`, then import `backup.json`.

</details>

### Tests

```bash
cd bot && node test.js .      # 329 checks
cd backup && node t.js        # 12 checks
```

The tests are written around the sample names and cars, so update them if you change those.

## Project layout

| Path | Contents |
|---|---|
| `bot/bot.js` | All the logic: sections, buttons, replies |
| `bot/flow.js`, `bot/schema.js` | Gemini node and n8n tables |
| `bot/workflow.json` | Ready to import, with no data |
| `bot/test.js` | Tests |
| `custom/` | Custom n8n nodes: receive, send, back up |
| `backup/` | Backup workflow and its tests |

## بالعربي

<div dir="rtl">

في كل بيت، فيه شيء دايماً ينّسى: غرض، أو موعد، أو فاتورة محد يدري وين راحت. فوظّفت عندنا مساعدة اسمها «عمشة»: بوت تيليجرام يعيش في قروب العائلة، نكلمه بلهجتنا ويرد علينا.

تتابع النواقص والأسعار، والسيارات ومن أخذها، والضمانات وصور فواتيرها، والمواعيد ومهام البيت، وترسل لستة اليوم الصبح والظهر.

**هذا المستودع ما فيه أي بيانات عائلية.** كل الأسماء والسيارات والأرقام هنا وهمية.

</div>

<div align="center">
<img src="assets/how-it-works-ar.png" width="400" alt="كيف تشتغل عمشة: خمس خطوات من الرسالة إلى النسخة الاحتياطية" />
<img src="assets/employee.png" width="400" alt="Employee of the month poster featuring عمشة" />
<br><br>
<img src="assets/stickers.png" width="640" alt="Twelve عمشة stickers" />
</div>

---

<div align="center">
<sub>Built by <a href="https://github.com/Walaa2S">Walaa2S</a>, with AI-assisted development using Claude Code.</sub>
</div>
