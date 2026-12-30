# Rovex

A game launcher for Windows that puts your Steam, Epic, EA, Battle.net, Minecraft and other games in one library. Playing earns you booster packs with trading cards of your own games. The cards level you up, and you get a profile you can decorate however you want. There's an iPhone version too.

Rovex used to be called Gaming Center. If you already have that, just update it. Your account and progress stay the same.

**[Download Rovex](https://github.com/Busta33777/gaming-center/releases/latest/download/Rovex-Setup.exe)** (Windows, free)

![The home page, with the last game played at the top](screenshots/home.jpg)

## What it looks like

| | |
| --- | --- |
| ![The library](screenshots/library.jpg) | ![The trading cards of one game](screenshots/cards.jpg) |
| All your games in one place | Every game has five cards to collect, plus a foil set |
| ![A foil card up close](screenshots/foil.jpg) | ![Account badges](screenshots/badges.jpg) |
| About 1 in 50 cards is a foil | Badges for playing, collecting and a few odd things |
| ![A profile page](screenshots/profile.jpg) | ![The friends page](screenshots/friends.jpg) |
| Your profile, in your colors | See what your Steam friends are playing |

MapleCat and their friends are made up for these pictures.

## Getting started

1. Sign in to Steam, the Epic Games Launcher, or both on your PC.
2. Download the file above and open it. It installs for your Windows account only, so you don't need administrator rights. You'll find it in the Start menu and on your desktop.
3. Windows may show a warning, because the app isn't signed with a paid certificate. If you trust this download, choose More info, then Run anyway.
4. Make a Rovex account with a username and password, then link your Steam and Epic accounts.

If an older version is still open (it may still say Gaming Center), quit it first by right-clicking its icon near the clock. To uninstall, go to Installed apps in Windows Settings. Your progress is kept.

If you'd rather not install anything, [Rovex.exe](https://github.com/Busta33777/gaming-center/releases/latest/download/Rovex.exe) is the whole app in one file.

Sign in with the same username on another PC and your level, cards, gems and profile come with you. When there's a new version, an Update button shows up at the top. The change log in Settings lists what changed in each one.

## While you play

Press Shift+Tab in a game to open your friends, Steam Chat, achievements, notes and a web browser on top of it. Steam already uses Shift+Tab, so in Steam games it's Shift+F1. You can change the keys or turn this off in Settings.

Games in exclusive full screen may not show it. Set those to borderless or windowed.

## On your iPhone

<p>
<img src="screenshots/phone-home.jpg" width="32%" alt="The phone app's home page">
<img src="screenshots/phone-games.jpg" width="32%" alt="The library on a phone">
<img src="screenshots/phone-profile.jpg" width="32%" alt="A profile on a phone">
</p>

The phone app has your games, playtime, achievements, cards, badges and friends, and you can edit your profile on it. It was made to fit both screens of the iPhone Duo, and it works on other iPhones too. You still start games on your PC.

1. On your PC, go to Settings, then iPhone app, and press Connect a phone.
2. Scan the code with your phone. In Safari, tap Share, then Add to Home Screen.
3. Open it from your Home Screen and type in the 8 letters and numbers from your PC.

You can pick the opening animation on your phone under Profile, This phone.

## Is it safe?

All the code is on this page, so you can read it or build the app yourself. Below is everything it reads, saves and sends.

### What it reads on your PC

- Steam's and Epic's own files, to find your games, playtime and achievements, and to see which Steam account is signed in.
- Windows' list of installed programs, plus files from the EA app, Battle.net, Xbox, Ubisoft Connect, GOG, Rockstar, Riot, Amazon Games and Roblox, to find installed games. It never opens their sign-in files.
- The time played in your Minecraft Java worlds and CurseForge modpacks.
- Which games are running, so it can show a Stop button and your status.
- How long the mouse and keyboard have been idle, which it only uses to show you as Away.
- Whether the overlay's keys (such as Shift and Tab) are held down. It checks those keys and no others, and only while a game is running. That code is in [`main/keys.js`](main/keys.js). It asks Windows through [Koffi](https://github.com/Koromix/koffi) (MIT license), the only add-on in the app.
- If you link an Xbox account: your gamertag, the games you've played, and their playtime and achievements, straight from Xbox. This is built in but not switched on yet.

It runs `reg.exe`, a tool that comes with Windows, to look up which launchers and games are installed, who is signed in to Steam, and how fast your keyboard repeats held keys. To see which game is running, and to close it when you press Stop, it asks Windows directly. The code is in [`main/steam.js`](main/steam.js), [`main/others.js`](main/others.js) and [`main/procs.js`](main/procs.js).

Steam and Epic share your playtime with the app, and Xbox will once linking is switched on. For everything else, Rovex counts the time itself by looking for running programs in that game's folder.

The in-game overlay is a normal window that sits on top of the game. It doesn't load anything into the game or read anything from it. See [`main/ingame.js`](main/ingame.js).

Xbox and PlayStation games are added by hand. Sony has no official way for other apps to read them, so the app never connects to PlayStation.

### What it saves on your PC

- Your progress, profile and settings, in `%APPDATA%\Gaming Center`. The folder kept the app's old name so nobody loses anything.
- Once you sign in, keys for the online service. Windows locks them to your account on this PC. Your password is never saved.
- If you link Xbox, a key from Microsoft that can only read Xbox, locked the same way. It stays on this PC, and Unlink in Settings deletes it.
- If you use Steam Chat, Steam's own sign-in cookies, like a browser would. Signing out on the chat page deletes them.
- If you turn on "Start with Windows", the usual Windows startup entry.
- If you install it, the app itself in `%LOCALAPPDATA%\Programs\gaming-center`, its shortcuts, and its entry in Windows' list of installed apps.

### What it connects to

- Steam, for game names and pictures, and for your public profile, friends list, status and achievements. It also looks up Epic, console and other games in Steam's store by name, to find their cover, banner, icon and the screenshots on their trading cards.
- Steam Chat, only when you open it. It's Steam's own web page in a panel, so what you type goes straight to Steam.
- Epic, for the list of free games and for game pictures.
- Microsoft's store and Wikipedia, when Steam's store doesn't have a game or is missing some of its pictures. They only get the name of the game.
- Your Microsoft and Xbox account, only if you link it, to read your games, playtime, achievements and game pictures. You can also remove the app's access in your Microsoft account.
- Whatever pages you open in the overlay's browser. Searches go to Google. Pages can't use your camera, microphone or location, and they can't download files.
- GitHub, to check for updates and to download one when you click Update.
- Rovex's own online service, for your account, visiting friends and your phone. More on that below.

It never asks for your Steam or Epic password, or the one for any other game service. You only sign in on Steam's and Microsoft's own pages, and the app doesn't read those. There are no ads and no tracking.

### What your account keeps online

- Your username, when the account was made, and when it was last used.
- Your email address, and whether you ticked the box for monthly updates. The box starts empty, and you can change both in Settings under Account. Accounts from before 1.18.0 are asked for an address the next time Rovex opens.
- Your password as a salted hash. Your PC scrambles it first, in a way that's slow on purpose, so the password itself is never sent. Your recovery code works the same way.
- Which Steam account you linked. You prove it's yours on Steam's own page in your browser, and the app never sees your Steam password.
- A scrambled version of your Epic account number, to recognize the same account on another PC. The app gets it from the Epic Games Launcher's files and never asks you to sign in to Epic.
- One copy of your progress: XP, gems, cards, badges, your profile with your own pictures, notes, ratings, collections, settings, the names and playtime of games from other services, and console games you typed in. If you linked Xbox, it also has your gamertag, Xbox account number and Xbox games. Only PCs signed in to your account can get it.
- A scrambled version of the internet address that tries to sign in, for two days at most, to stop password guessing.

The person who runs Rovex can see a list of accounts: username, email address, when the account was made and last used, which Steam account is linked and whether Epic is, how many PCs and phones are signed in, and the level of people who share their profile. That's used to keep the service running, to send updates to people who asked for them, and to ban accounts that misuse it. A ban keeps the username, Steam account and email address on a list, so deleting the account doesn't undo it. Passwords and recovery codes can't be seen, because the service doesn't have them.

If you forget your password, your recovery code or your linked Steam account gets you back in. Deleting your account in Settings deletes all of this right away. It's also deleted after two years without use. The code is in [`main/account.js`](main/account.js), [`main/merge.js`](main/merge.js) and [`server/account.js`](server/account.js).

### What friends can see

Sharing is on once you link your Steam account. A copy of your profile goes online, and anyone signed in to Rovex can visit it.

They can see your Steam ID, name, level, badges, best cards, and how your profile looks and reads, along with the games, playtime and achievements in your showcases.

They can't see your notes on games, ratings, collections, hidden games, location, or pictures from your PC. Badges that count your notes, ratings, collections, favorites, beaten games and friends are left out as well.

Your games are left out if you turn off "Include my games", or if your Steam game details are private. The app checks that about once a day while it's open.

To stop sharing, turn off "Let people visit my profile" in Settings, which also deletes the online copy. A copy that hasn't been updated for six months is deleted too. [`main/card.js`](main/card.js) shows exactly what gets sent.

### What your phone gets

This is separate from your shared profile and only starts when you press Connect a phone. A copy then goes to the online service, and only your own connected phones can open it.

- It has your username, your games with playtime, achievements, notes, ratings and collections, your cards and badges, your profile with its pictures and location, and your Steam friends list. Hidden games are left out.
- While the phone app is open, the service asks Steam for your public friends list to show who's online.
- The code for connecting a phone works once and runs out after 10 minutes. A connected phone can change your profile and nothing else on your PC.
- When you edit your profile on your phone, the change and any photo you picked wait online until your PC has saved them. Then they're deleted there. The PC app checks every change against the same rules as its own editor.

Disconnecting in Settings deletes the copy, and so does disconnecting your last phone. A copy that hasn't been updated for six months is deleted too. [`main/phone.js`](main/phone.js) shows exactly what gets sent.

### Updates

An update is only installed if it has the right signature, so a changed or fake file is refused. That code is in [`main/update.js`](main/update.js).

## Finding your way around the code

| Folder | What's in it |
| --- | --- |
| `main/` | The part that talks to Windows and the game services |
| `ui/` | Everything you see: pages, styles, artwork and fonts |
| `phone/` | The iPhone app |
| `server/` | The small online service for accounts, shared profiles and the copy for your phone |
| `tools/` | Scripts that sign a new version, make the installer's window and put the phone app together |
| `build/` | The app's icon and logo, and the installer's window |
| `screenshots/` | The pictures on this page |

[`main/main.js`](main/main.js) ties it all together. Some other files worth opening:

- Finding games: [`main/steam.js`](main/steam.js), [`main/epic.js`](main/epic.js), and [`main/others.js`](main/others.js) for every other service
- Consoles: [`main/xbox.js`](main/xbox.js) signs in to Xbox and reads your games there, [`main/consoles.js`](main/consoles.js) keeps Xbox and PlayStation games
- Friends and achievements: [`main/friends.js`](main/friends.js), [`main/achievements.js`](main/achievements.js), and [`main/chat.js`](main/chat.js) for Steam Chat
- Badges: [`main/badges.js`](main/badges.js) has every badge and what it takes, [`ui/badge.js`](ui/badge.js) draws them
- Accounts and sharing: [`main/account.js`](main/account.js) signs you in and keeps your PCs the same, [`main/share.js`](main/share.js) sends and gets profiles
- The profile editor, on both PC and phone: [`ui/edit.js`](ui/edit.js)

## Build it yourself

You need [Node.js](https://nodejs.org) 22 or newer. Download the code, open a terminal in its folder, and run:

```
npm ci
npm start
```

To make your own `Rovex.exe` and `Rovex Setup.exe` in the `dist` folder:

```
npm run build
```

Your file won't match the download byte for byte, because things like build dates differ. Each release lists the SHA-256 of its official files, so you can check that you have the real one:

```
Get-FileHash .\Rovex-Setup.exe
```

## The online part

Accounts, shared profiles and the phone app run on a small service in [`server/worker.js`](server/worker.js) and [`server/account.js`](server/account.js), using Cloudflare Workers and a D1 database. If you take `share.server` out of `package.json`, the app works on one PC without an account.

To run your own service:

1. Put your database's ID in `server/wrangler.toml` and load `server/schema.sql` into the database.
2. Run `node tools/phone.js` to put the phone app together.
3. Deploy with Cloudflare's `wrangler` tool.
4. Put the address in `package.json` under `share.server`.

## License

Copyright (C) 2026 Busta33777

Rovex is free software under the [GNU General Public License, version 3](LICENSE). You can read, use, change and share it. If you share a changed version, it has to stay open source under the same license. It comes with no warranty.

The fonts in `ui/fonts` have their own license, the SIL Open Font License, included next to them.

Not affiliated with Valve, Epic Games, Apple or any other game service. Game names and pictures belong to their owners.
