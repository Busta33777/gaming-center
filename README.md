# Gaming Center

Your games from Steam, Epic, the EA app, Battle.net, Minecraft and more in one library, with levels, booster packs and a profile you can customize. For Windows.

**[Download Gaming Center](https://github.com/Busta33777/gaming-center/releases/latest/download/Gaming-Center-Setup.exe)**

1. Sign in to Steam, the Epic Games Launcher, or both on your PC.
2. Download the file above and open it. It installs Gaming Center for your Windows account, adds it to the Start menu and your desktop, and opens it. No administrator rights needed.
3. The app isn't signed with a paid certificate, so Windows may show a warning. If you trust this download, choose More info, then Run anyway.
4. Create a Gaming Center account with a username and password, then link your Steam and Epic Games accounts.

If you already have an older Gaming Center open, quit it first: right-click its icon near the clock. To remove the app, use Windows Settings, Installed apps. Your progress is kept.

Rather not install anything? [Gaming-Center.exe](https://github.com/Busta33777/gaming-center/releases/latest/download/Gaming-Center.exe) is the whole app in a single file.

Sign in with the same username on another PC to get the same level, cards, gems and profile there.

**While you play**

Press Shift+Tab in a game to see your friends, Steam Chat, achievements, notes and the web on top of it. In Steam games the keys are Shift+F1, because Steam uses Shift+Tab there. You can change the keys or switch it off in Settings. Games in exclusive full screen may not show it: set those to borderless or windowed.

**On your iPhone**

Gaming Center also runs on your phone, made to fit both screens of the iPhone Duo and fine on other iPhones too. It shows your games, playtime, achievements, cards, badges and friends. You can edit your profile on it too. Games are still started on your PC.

1. On your PC, open Settings, then iPhone app, and press Connect a phone.
2. Scan the code it shows with your phone. In Safari, tap Share, then Add to Home Screen.
3. Open it from your Home Screen and type the 8 letters and numbers from your PC.

When a new version is out, an Update button appears at the top. Settings has a change log with what changed in every version.

## Is it safe?

You don't have to take anyone's word for it. All of the app's code is on this page, and you can read it or build the app yourself.

**What it reads on your PC**

- Steam's and Epic's own files, to find your games, playtime and achievements, and which Steam account is signed in
- Windows' list of installed programs, and files from the EA app, Battle.net, Xbox, Ubisoft Connect, GOG, Rockstar, Riot, Amazon Games and Roblox, to find installed games. It never opens their sign-in files
- The time played in your Minecraft Java worlds and CurseForge modpacks
- If you link your Xbox account (built in, but not switched on yet): your gamertag, the games you've played, and their playtime and achievements, from Xbox itself
- Which games are running, so it can show Stop and your status
- How long the mouse and keyboard have been idle, only to show you as Away
- Whether the overlay's own keys, such as Shift and Tab, are down. Only those keys, and only while a game is running. You can read this in [`main/keys.js`](main/keys.js). It asks Windows through [Koffi](https://github.com/Koromix/koffi) (MIT license), the only add-on in the app

For some of this it runs two tools that come with Windows: `reg.exe` to look up which launchers and games are installed, who is signed in to Steam and how fast your keyboard repeats held keys, and PowerShell to see which game is running and to close it when you press Stop. You can read those commands in [`main/steam.js`](main/steam.js), [`main/others.js`](main/others.js) and [`main/procs.js`](main/procs.js).

Only Steam and Epic share playtime, and Xbox will once linking is switched on. For the other services Gaming Center counts it while a game runs, by looking for programs in that game's own folder.

The in-game overlay is a normal window that lies on top of the game. It doesn't load anything into the game or read anything from it. You can read how it works in [`main/ingame.js`](main/ingame.js).

You add your Xbox and PlayStation games by hand. Sony has no official way for other apps to read them, so the app never connects to PlayStation.

**What it saves on your PC**

- Your progress, profile and settings, in `%APPDATA%\Gaming Center`
- After you sign in, keys for the online service, locked by Windows to your account on this PC. Your password is never saved
- If you link your Xbox account, a key from Microsoft that can only read Xbox, locked by Windows in the same way. It stays on this PC, and Unlink in Settings deletes it
- If you use Steam Chat, Steam's own sign-in cookies, the same as in a browser. Sign out in the chat page deletes them
- If you turn on "Start with Windows", the usual Windows startup entry
- If you install it, the app itself in %LOCALAPPDATA%\Programs\gaming-center, its shortcuts, and the usual entry in Windows' list of installed apps

**What it connects to**

- Steam: game names and pictures, and your public profile, friends list, status and achievements. Games from other services, Epic and consoles are looked up in its store by name, to find their cover, banner, icon and the screenshots on their trading cards
- The web page in the in-game overlay: only the pages you open there. Searches go to Google. Pages can't use your camera, microphone or location, and can't download files
- Steam Chat: only when you open it. It is Steam's own web page shown in a panel, so what you type goes straight to Steam
- Epic: the list of free games and game pictures
- Microsoft's store and Wikipedia: only the name of a game from another service or a console that Steam's store doesn't have or has no full set of pictures for, and the pictures themselves
- Your Microsoft and Xbox account: only if you link your Xbox account, to read your games, playtime, achievements and game pictures. You can also take the app's access away in your Microsoft account
- GitHub: to check for updates and download them when you click Update
- Gaming Center's own online service: for your account, visiting friends and your phone, as described below

It never asks for your password for Steam, Epic or any other game service. You only sign in on Steam's and Microsoft's own pages, which the app doesn't read. It has no ads and no tracking.

**What your account keeps online**

- Your username, and when the account was made and last used. No email address
- Your password only as a salted hash. Your PC scrambles it first, in a way that is slow on purpose, so the password itself is never sent. The same goes for your recovery code
- Which Steam account you linked. You prove it on Steam's own page in your browser, and the app never sees your Steam password
- A scrambled version of your Epic Games account number, to recognize the same account on another PC. The app gets it from the Epic Games Launcher's files and never asks you to sign in to Epic
- One copy of your progress: XP, gems, cards, badges, profile with your own pictures, notes, ratings, collections and settings, the names and playtime of games from other services, the console games you typed in, and, if you linked Xbox, your gamertag, Xbox account number and Xbox games. Only your own signed-in PCs can get it
- To stop password guessing, a scrambled version of the internet address that tries to sign in, for two days at most

If you forget your password, your recovery code or your linked Steam account gets you back in. Deleting your account in Settings deletes all of this right away, and so do two years without using it. You can read exactly how it works in [`main/account.js`](main/account.js), [`main/merge.js`](main/merge.js) and [`server/account.js`](server/account.js).

**What gets shared when you visit friends**

Once your Steam account is linked, sharing is on: a copy of your profile goes online, and anyone signed in to Gaming Center can visit it.

- Shared: your Steam ID, name, level, badges, best cards, and how your profile looks and reads, with the games, playtime and achievements in your showcases
- Never shared: notes on games, ratings, collections, hidden games, your location, pictures from your PC, and the badges that count your notes, ratings, collections, favorites, beaten games and friends
- Your games are left out if you turn off "Include my games", or if your Steam game details are private. The app checks that about once a day while it is open

"Let people visit my profile" in Settings turns sharing off and deletes the online copy. A copy that hasn't been updated for six months is deleted too. You can read exactly what is sent in [`main/card.js`](main/card.js).

**What your phone gets**

This is separate from your shared profile, and it only starts when you press Connect a phone. Then a copy goes to the online service that only your own connected phones can open.

- In the copy: your games with playtime, achievements, notes, ratings and collections, your cards and badges, your profile with its pictures and location, and your Steam friends list
- Not in the copy: hidden games
- While the phone app is open, the service asks Steam for your public friends list, to show who is online
- A phone connects with a code that works once and runs out after 10 minutes. It can change your profile, and nothing else on your PC
- When you edit your profile on your phone, the change and any photo you picked wait online until your PC has saved them, then they are deleted there. The app on your PC checks every change against the same rules as its own editor

Disconnecting in Settings deletes the copy, and so does disconnecting your last phone. A copy that hasn't been updated for six months is deleted too. You can read exactly what is sent in [`main/phone.js`](main/phone.js).

**Updates** are only installed if they carry the right signature, so a changed or fake file is refused. The code for that is in [`main/update.js`](main/update.js).

## Where things are

| Folder | What's in it |
| --- | --- |
| `main/` | The part that talks to Windows and the game services |
| `ui/` | Everything you see: pages, styles, artwork and fonts |
| `phone/` | The iPhone app |
| `server/` | The small online service that keeps accounts, shared profiles and the copy for your phone |
| `tools/` | The scripts that sign a new version and put the phone app together |
| `build/` | The app's icon and logo, and a small addition to the installer |

Good places to start: [`main/steam.js`](main/steam.js) and [`main/epic.js`](main/epic.js) find your games, [`main/others.js`](main/others.js) finds those from every other service, [`main/xbox.js`](main/xbox.js) signs in to Xbox and reads your games there, [`main/consoles.js`](main/consoles.js) keeps Xbox and PlayStation games, [`main/friends.js`](main/friends.js) reads your friends list, [`main/achievements.js`](main/achievements.js) reads your achievements, [`main/badges.js`](main/badges.js) has every badge and what it takes, [`ui/badge.js`](ui/badge.js) draws them, [`main/account.js`](main/account.js) signs you in and keeps your PCs the same, [`main/share.js`](main/share.js) sends and gets profiles, [`main/chat.js`](main/chat.js) shows Steam Chat, [`ui/edit.js`](ui/edit.js) is the profile editor on both your PC and phone, and [`main/main.js`](main/main.js) ties it all together.

## Build it yourself

You need [Node.js](https://nodejs.org) 22 or newer. Download the code, open a terminal in its folder, and run:

```
npm ci
npm start
```

To make your own `Gaming Center.exe` and `Gaming Center Setup.exe` in the `dist` folder:

```
npm run build
```

Your file won't be byte-for-byte the same as the download, because build details such as dates differ. Each release lists the SHA-256 of its official files, so you can check that your download is the real one:

```
Get-FileHash .\Gaming-Center-Setup.exe
```

## The online part

Accounts, shared profiles, and the phone app with its private copies are kept by a small service in [`server/worker.js`](server/worker.js) and [`server/account.js`](server/account.js). It runs on Cloudflare Workers with a D1 database. Without `share.server` in `package.json`, the app works on one PC without an account. To run your own service, put your database's ID in `server/wrangler.toml`, load `server/schema.sql` into it, run `node tools/phone.js` to put the phone app together, deploy with Cloudflare's `wrangler` tool, and put the address in `package.json` under `share.server`.

## License

Copyright (C) 2026 Busta33777

Gaming Center is free software under the [GNU General Public License, version 3](LICENSE). You can read, use, change and share it. If you share a changed version, it has to stay open source under the same license. It comes with no warranty.

The fonts in `ui/fonts` have their own license, the SIL Open Font License, included next to them.

Not affiliated with Valve, Epic Games, Apple or any other game service. Game names and pictures belong to their owners.
