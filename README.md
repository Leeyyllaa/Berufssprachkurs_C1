# Wortschatz C1

A German flashcard app for *Im Berufssprachkurs C1*. The app starts empty. Lessons, saved positions and ratings live in the current browser or installed app on this device. Export a backup before changing devices, deleting the app, clearing site data or changing the site address.

## Run on your Windows computer

1. Install Node.js 22.12 or newer if needed. Open PowerShell.
2. Run these commands one line at a time.

```powershell
cd C:\Projekte\Berufssprachkurs_C1
npm.cmd install
npm.cmd test
npm.cmd run build
npm.cmd run dev
```

3. Open the **Local** link printed by Vite, usually http://localhost:5173/. Leave PowerShell open. Press Ctrl+C to stop.
4. Choose **Importieren**, select [the five-word example](samples/lektion-01-beispiel.json) and tap **Import bestätigen**. This file is for testing only. Delete it under **Importieren → Lektionen verwalten** before importing the real first lesson.

The initial installation needs internet access. If your PC blocks npm in the coding assistant, run the commands in your own PowerShell window. For an offline test, use `npm.cmd run preview` after building, open its localhost address and wait for the service worker to install. Reload once, then disconnect and reload again. Development mode does not install the service worker.

## Publish with GitHub Desktop

1. Sign in to GitHub Desktop. Choose **File → Add local repository** and select this project folder. If it says the folder is not a repository, click **create a repository**. Use the existing folder name and its parent as the local path. Check that the resulting folder contains `package.json` and `.github`.
2. Make sure the branch is named **main**. Check the files in **Changes**. Include `.github/workflows/pages.yml`, the sample, schema and source files. Keep private lessons and backup files outside this folder. If there are uncommitted changes, type a summary and choose **Commit to main**.
3. Choose **Publish repository**, then publish it as a public repository for free GitHub Pages hosting. Everyone can read the published code and sample. The app does not upload your imports.
4. On github.com open the repository, then **Settings → Pages → Build and deployment → Source → GitHub Actions**.
5. Under **Actions → GitHub Pages**, choose **Run workflow** on **main**. If the first automatic run failed before you enabled Pages, run it again now. Each future push to main runs the tests, builds the app and deploys it automatically.
6. Wait for a green check mark. Open **Settings → Pages → Visit site**. The project URL is `https://USERNAME.github.io/REPOSITORY/`. For a repository named `USERNAME.github.io`, it is `https://USERNAME.github.io/`. The workflow reads the base path from GitHub Pages. No code change is needed.

## Install on your phone

Open the published HTTPS address on your phone while online.

- **iPhone** — In Safari tap **Teilen → Zum Home-Bildschirm → Hinzufügen**. Enable opening as a web app if offered.
- **Android** — In Chrome tap **⋮ → App installieren** or **Zum Startbildschirm hinzufügen** and confirm.

Open the new icon while still online and wait for the first load to finish. Close and reopen it in airplane mode to verify offline access. Import your lessons inside the installed app. Browser tabs, other devices and the installed app may have separate storage. Use **Mehr → Sicherung** to transfer progress.

## Study and protect your progress

- **Lernen** follows file order. Tap the card to flip. Scroll inside the card for longer examples. Swipe right for **Gewusst**, left for **Nicht gewusst**. **Zurück** and **Weiter** move without rating. Finishing resets the position to the first card.
- **Gemischt wiederholen** lets you select lessons. Missed cards return after three to five intervening cards, or at the end if fewer remain. The summary counts every attempt and lists each missed word once. **Fehlerliste** uses the latest result only.
- **Importieren** accepts pasted JSON or a file matching [the schema](schema/lesson.schema.json). Keep lesson IDs stable and word IDs unique across lessons. Reimporting updates the content and preserves results for matching IDs. Missing words stay at the end unless you choose deletion.
- **Mehr → Sicherung → Sicherung exportieren** opens sharing or downloads a JSON file. Save it somewhere safe. The date indicates when the export was handed to your device. Check that you saved the file. **Sicherung wiederherstellen** replaces the current data after confirmation. The app requests persistent storage, but browsers can decline it.
- Speech depends on your device. For offline pronunciation install a local German (Germany) voice in your phone’s speech settings.
