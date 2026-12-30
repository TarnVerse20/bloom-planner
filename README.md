# Bloom Planner

**A Mac planner where your habits grow into a night garden.** Finish a habit and its flower blooms.

![Bloom Planner home screen](screenshots/today.png)

## What it does

- **Habits:** daily goals, timers and streaks
- **Sleep, water, meals, mood and workouts:** quick logging on one page
- **Budget:** monthly money, spending by category and a saving goal
- **Reading and calendar:** track your books and plan your days
- **Two themes:** Forest (dark) and Mist (light)

![Budget page](screenshots/budget.png)

## Make it yours

The app asks for your name the first time you open it. To change it later, click your name in the greeting or open **Settings**.

## Install

You need a Mac with Apple silicon, macOS 14 or later, and Apple's Command Line Tools (`xcode-select --install`).

```sh
git clone https://github.com/TarnVerse20/bloom-planner.git
cd bloom-planner
./build.sh
```

This builds the app and puts it in your Applications folder.

## Privacy

There is no account and no tracking. Everything stays on your Mac, with a daily backup in `~/Library/Application Support/Bloom Planner`.

## Built with

Swift for the Mac window, and HTML, CSS and JavaScript for the pages.
