# Your personal site

This is a free, fast personal website with five sections:

- **Writing**: lists your Substack posts automatically. Each post links to Substack, so the views count there.
- **Podcast**: shows Spotify players for your show and its episodes.
- **Videos**: shows your YouTube videos grouped by category. Each video gets its own page.
- **Home**: shows the latest from each section, plus a Substack subscribe box.
- **About Me**: shows an introduction and a few headed sections about you.

It's hosted free on **GitHub Pages**. A custom domain is the only cost.

---

## 1. Put it on GitHub (about 10 minutes)

1. Create a free account at github.com if you don't have one.
2. Click **New repository**. Name it anything (for example `website`), set it to **Public**, and create it.
3. On the empty repo page, click **uploading an existing file**. Drag in **everything from this folder**: `site/`, `scripts/`, `.github/`, and `README.md`. Then click **Commit changes**.
   - The `.github` folder is hidden on Mac. Press **Cmd + Shift + .** in Finder to show it. Without that folder, the site won't build.
4. In the repo, go to **Settings → Pages**. Under **Source**, choose **GitHub Actions**.
5. Go to the **Actions** tab. If you see the "Build and deploy site" run, wait for the green check. If you don't, click it and choose **Run workflow**.

Your site is now live at `https://YOUR-USERNAME.github.io/website/`. The link appears in Settings → Pages.

## 2. Add your content

All content lives in one file, **`site/data/content.json`**. Edit it on GitHub by clicking the file, then the pencil icon. Commit the change, and the site rebuilds in about a minute.

| What | Field | Value to paste |
|---|---|---|
| Your Substack | `substackUrl` (and `social.substack`) | `https://yourname.substack.com` |
| Name, tagline, bio | `siteName`, `tagline`, `about` | Plain text |
| About Me page | `aboutMe.intro` and `aboutMe.sections` | An introduction, then a `heading` and `text` for each section |
| Podcast show player | `podcast.spotifyShowUrl` | The Spotify link for your show |
| Podcast episode | add to `podcast.episodes` | `title`, `date` (YYYY-MM-DD), `spotifyUrl`, `notes` |
| Listen-on buttons | `podcast.listenOn` | Links to Spotify, Apple, and RSS. Leave any blank to hide it. |
| Video | add to `videos` | `youtube` (any YouTube link), `title`, `date`, `category`, `description` |
| Footer links | `social` | YouTube channel, LinkedIn, email |

**To get a Spotify link:** open the episode or show in Spotify, then choose **Share → Copy link**.

**Example video entry.** Copy this block, then put a comma between entries:
```json
{
  "youtube": "https://www.youtube.com/watch?v=VIDEO_ID",
  "title": "My talk on solar materials",
  "date": "2026-11-10",
  "category": "Talks",
  "description": "A short summary."
}
```
Delete the "replace me" examples once you've added your own.

If the site stops showing content after an edit, the usual cause is a JSON typo, such as a missing comma or an extra trailing comma. To find it, paste the file into jsonlint.com.

## 3. How the Substack sync works

`scripts/fetch_substack.py` reads `yourname.substack.com/feed` and saves the posts into `site/data/posts.json`. GitHub runs it:
- every time you change anything in the repo
- automatically every 6 hours
- whenever you click **Actions → Build and deploy site → Run workflow**, which is handy right after you publish

Substack's feed only includes recent posts. The script keeps older posts it has already seen, so your archive grows over time.

> GitHub pauses scheduled runs if a repo has had no commits for 60 days. If posts stop appearing, make any small edit or click Run workflow, and the schedule restarts.

## 4. Connect your custom domain

**Buy the domain.** Good registrars sell at fair prices with free privacy protection: **Cloudflare Registrar** (sells at cost), **Porkbun**, and **Namecheap**. Most `.com` names cost roughly $10–15 a year. Watch out for cheap first-year prices that renew much higher.

**Point it at GitHub.** In your registrar's DNS settings, add these records:

| Type | Name / Host | Value |
|---|---|---|
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| CNAME | `www` | `YOUR-USERNAME.github.io` |

Remove any default "parking" A records or URL-forwarding entries the registrar added. If you use Cloudflare, set these records to **DNS only** (grey cloud) at first.

**Tell GitHub.** Go to **Settings → Pages → Custom domain**, enter `yourdomain.com`, and save. DNS can take anywhere from a few minutes to a few hours to update. Once the check passes, tick **Enforce HTTPS**. Your site is then at `https://yourdomain.com`, and `www` redirects to it.

Optional but recommended: verify the domain under your GitHub account settings (**Settings → Pages → Add a domain**). That stops anyone else from claiming it on GitHub.

## Previewing on your computer

Opening the HTML files directly won't load the content, because browsers block that. Instead, run this from this folder:
```
cd site && python3 -m http.server
```
Then open http://localhost:8000.

## Changing the look

The colors and fonts are at the top of `site/assets/style.css`. Change `--accent` for a different highlight color. Dark mode follows the visitor's system setting automatically.
