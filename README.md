# Gaming Center

Your Steam and Epic games in one library, with levels, booster packs and a profile you can customize. For Windows.

**[Download Gaming Center](https://github.com/Busta33777/gaming-center/releases/latest/download/Gaming-Center.exe)**

1. Sign in to Steam, the Epic Games Launcher, or both on your PC.
2. Download the file above and open it. There is nothing to install.
3. The app isn't signed with a paid certificate, so Windows may show a warning. If you trust this download, choose More info, then Run anyway.

**On your iPhone**

Gaming Center also runs on your phone, made to fit both screens of the iPhone Duo and fine on other iPhones too. It shows your games, playtime, achievements, cards, badges and friends. It is for looking, so games are still started on your PC.

1. On your PC, open Settings, then iPhone app, and press Connect a phone.
2. Scan the code it shows with your phone. In Safari, tap Share, then Add to Home Screen.
3. Open it from your Home Screen and type the 8 letters and numbers from your PC.

When a new version is out, an Update button appears at the top. Settings has a change log with what changed in every version.

## Is it safe?

You don't have to take anyone's word for it. All of the app's code is on this page, and you can read it or build the app yourself.

**What it reads on your PC**

- Steam's and Epic's own files, to find your games, playtime and achievements, and which Steam account is signed in
- Which games are running, so it can show Stop and your status
- How long the mouse and keyboard have been idle, only to show you as Away

For some of this it runs two tools that come with Windows: `reg.exe` to look up where Steam and Epic are and who is signed in, and PowerShell to see which game is running and to close it when you press Stop. You can read those commands in [`main/steam.js`](main/steam.js) and [`main/procs.js`](main/procs.js).

**What it saves on your PC**

- Your progress, profile and settings, in `%APPDATA%\Gaming Center`
- If you sign in to visit friends or connect a phone, a key for the online service, locked by Windows to your account on this PC
- If you turn on "Start with Windows", the usual Windows startup entry

**What it connects to**

- Steam: game names and pictures, and your public profile, friends list, status and achievements
- Epic: the list of free games and game pictures
- GitHub: to check for updates and download them when you click Update
- Gaming Center's own online service: only after you sign in to visit friends or connect a phone, as described below

It never asks for your Steam or Epic password. It has no ads and no tracking.

**What gets shared when you visit friends**

Nothing is uploaded until you choose Sign in through Steam. That opens Steam's own page in your browser, and the app never sees your password. After that, sharing is on: a copy of your profile goes online, and anyone signed in to Gaming Center can visit it.

- Shared: your Steam ID, name, level, badges, best cards, and how your profile looks and reads, with the games, playtime and achievements in your showcases
- Never shared: notes on games, ratings, collections, hidden games, your location, and pictures from your PC
- Your games are left out if you turn off "Include my games", or if your Steam game details are private. The app checks that about once a day while it is open

"Let people visit my profile" in Settings turns sharing off and deletes the online copy. A copy that hasn't been updated for six months is deleted too. You can read exactly what is sent in [`main/card.js`](main/card.js).

**What your phone gets**

This is separate from your shared profile, and it only starts when you press Connect a phone. Then a copy goes to the online service that only your own connected phones can open.

- In the copy: your games with playtime, achievements, notes, ratings and collections, your cards and badges, your profile with its pictures and location, and your Steam friends list
- Not in the copy: hidden games
- While the phone app is open, the service asks Steam for your public friends list, to show who is online
- A phone connects with a code that works once and runs out after 10 minutes. It can look, but it can't change anything on your PC

Disconnecting in Settings deletes the copy, and so does disconnecting your last phone. A copy that hasn't been updated for six months is deleted too. You can read exactly what is sent in [`main/phone.js`](main/phone.js).

**Updates** are only installed if they carry the right signature, so a changed or fake file is refused. The code for that is in [`main/update.js`](main/update.js).

## Where things are

| Folder | What's in it |
| --- | --- |
| `main/` | The part that talks to Windows, Steam and Epic |
| `ui/` | Everything you see: pages, styles, artwork and fonts |
| `phone/` | The iPhone app |
| `server/` | The small online service that keeps shared profiles and the copy for your phone |
| `tools/` | The scripts that sign a new version and put the phone app together |
| `build/` | The app's icon and logo |

Good places to start: [`main/steam.js`](main/steam.js) and [`main/epic.js`](main/epic.js) find your games, [`main/friends.js`](main/friends.js) reads your friends list, [`main/achievements.js`](main/achievements.js) reads your achievements, [`main/share.js`](main/share.js) sends and gets profiles, and [`main/main.js`](main/main.js) ties it all together.

## Build it yourself

You need [Node.js](https://nodejs.org) 22 or newer. Download the code, open a terminal in its folder, and run:

```
npm ci
npm start
```

To make your own `Gaming Center.exe` in the `dist` folder:

```
npm run build
```

Your file won't be byte-for-byte the same as the download, because build details such as dates differ. Each release lists the SHA-256 of its official file, so you can check that your download is the real one:

```
Get-FileHash .\Gaming-Center.exe
```

## The online part

Shared profiles, and the phone app with its private copies, are kept by a small service in [`server/worker.js`](server/worker.js). It runs on Cloudflare Workers with a D1 database. You don't need it to build the app. To run your own, put your database's ID in `server/wrangler.toml`, load `server/schema.sql` into it, run `node tools/phone.js` to put the phone app together, deploy with Cloudflare's `wrangler` tool, and put the address in `package.json` under `share.server`.

## License

Copyright (C) 2026 Busta33777

Gaming Center is free software under the [GNU General Public License, version 3](LICENSE). You can read, use, change and share it. If you share a changed version, it has to stay open source under the same license. It comes with no warranty.

The fonts in `ui/fonts` have their own license, the SIL Open Font License, included next to them.

Not affiliated with Valve, Epic Games or Apple. Game names and pictures belong to their owners.
