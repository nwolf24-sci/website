// Renders every page from data/content.json and data/posts.json.
// You normally won't need to edit this file. Change content in content.json.

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const fmtDate = (d) => {
  if (!d) return "";
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(d) ? d + "T12:00:00" : d);
  return isNaN(date) ? "" : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};

const ytId = (u) => {
  if (!u) return "";
  if (/^[\w-]{11}$/.test(u)) return u;
  const m = u.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/);
  return m ? m[1] : "";
};

const spotifyEmbed = (u) => {
  const m = (u || "").match(/open\.spotify\.com\/(?:embed\/)?(episode|show)\/([A-Za-z0-9]+)/);
  return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}?utm_source=generator` : "";
};

const substackBase = (c) => (c.substackUrl && !c.substackUrl.includes("YOURNAME") ? c.substackUrl.replace(/\/$/, "") : "");

async function load(path) {
  const r = await fetch(path, { cache: "no-cache" });
  if (!r.ok) throw new Error(`Couldn't load ${path}`);
  return r.json();
}

// ---------- shared pieces ----------
function chrome(c, page) {
  const nav = [["index.html", "Home", "home"], ["blog.html", "Writing", "blog"],
    ["podcast.html", "Podcast", "podcast"], ["videos.html", "Videos", "videos"],
    ["about.html", "About Me", "about"]];
  document.querySelector("header.site").innerHTML = `
    <a class="brand" href="index.html">${esc(c.siteName)}</a>
    <nav>${nav.map(([h, l, k]) =>
      `<a href="${h}"${k === page || (page === "video" && k === "videos") ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav>`;
  const s = c.social || {};
  const links = [["Substack", s.substack], ["YouTube", s.youtube], ["LinkedIn", s.linkedin],
    ["Email", s.email && (s.email.includes(":") ? s.email : "mailto:" + s.email)]].filter(([, u]) => u && !u.includes("YOURNAME"));
  document.querySelector("footer.site").innerHTML = `
    <span>© ${new Date().getFullYear()} ${esc(c.siteName)}</span>
    <span class="links">${links.map(([l, u]) => `<a href="${esc(u)}" rel="me noopener">${l}</a>`).join("")}</span>`;
  document.title = page === "home" ? c.siteName : `${document.title} · ${c.siteName}`;
}

function postCard(p) {
  return `<article class="post">
    <a class="post-link" href="${esc(p.link)}" target="_blank" rel="noopener">
      ${p.image ? `<img class="post-img" src="${esc(p.image)}" alt="" loading="lazy">` : ""}
      <div>
        <p class="meta">${fmtDate(p.date)}</p>
        <h3>${esc(p.title)}</h3>
        <p class="excerpt">${esc(p.excerpt)}</p>
        <span class="cta">Read on Substack →</span>
      </div>
    </a></article>`;
}

function videoCard(v) {
  const id = ytId(v.youtube);
  const thumb = id ? `<img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy">` : `<div class="thumb-empty">Add a YouTube link</div>`;
  const href = id ? `video.html?v=${id}` : "#";
  return `<a class="video-card" href="${href}">
    <div class="thumb">${thumb}<span class="play" aria-hidden="true"></span></div>
    <p class="meta">${fmtDate(v.date)}${v.category ? " · " + esc(v.category) : ""}</p>
    <h3>${esc(v.title)}</h3></a>`;
}

function episodeBlock(ep) {
  const src = spotifyEmbed(ep.spotifyUrl);
  return `<article class="episode">
    <p class="meta">${fmtDate(ep.date)}</p>
    <h3>${esc(ep.title)}</h3>
    ${ep.notes ? `<p>${esc(ep.notes)}</p>` : ""}
    ${src ? `<iframe class="spotify" src="${src}" height="152" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" title="${esc(ep.title)}"></iframe>` : ""}
  </article>`;
}

function subscribeBox(c) {
  const base = substackBase(c);
  if (!base || c.showSubscribeBox === false) return "";
  return `<section class="subscribe">
    <h2>Get new posts by email</h2>
    <iframe src="${base}/embed" height="150" frameborder="0" scrolling="no" title="Subscribe on Substack"></iframe>
  </section>`;
}

const sortByDate = (arr) => [...(arr || [])].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

// ---------- pages ----------
const pages = {
  home(c, posts) {
    const eps = sortByDate(c.podcast?.episodes);
    const vids = sortByDate(c.videos);
    return `
      <section class="hero">
        <h1>${esc(c.siteName)}</h1>
        <p class="tagline">${esc(c.tagline)}</p>
        <p class="about">${esc(c.about)}</p>
      </section>
      <section>
        <div class="section-head"><h2>Latest writing</h2><a href="blog.html">All posts →</a></div>
        <div class="posts">${posts.slice(0, 3).map(postCard).join("") || "<p class='empty'>No posts yet.</p>"}</div>
      </section>
      ${eps.length ? `<section>
        <div class="section-head"><h2>Latest episode</h2><a href="podcast.html">All episodes →</a></div>
        ${episodeBlock(eps[0])}</section>` : ""}
      ${vids.length ? `<section>
        <div class="section-head"><h2>Recent videos</h2><a href="videos.html">All videos →</a></div>
        <div class="video-grid">${vids.slice(0, 3).map(videoCard).join("")}</div></section>` : ""}
      ${subscribeBox(c)}`;
  },

  blog(c, posts) {
    const base = substackBase(c);
    return `
      <section class="page-head"><h1>Writing</h1>
        <p>Essays and notes, published on ${base ? `<a href="${esc(base)}">Substack</a>` : "Substack"}.</p></section>
      <div class="posts">${posts.map(postCard).join("") || "<p class='empty'>No posts yet.</p>"}</div>
      ${subscribeBox(c)}`;
  },

  podcast(c) {
    const p = c.podcast || {};
    const show = spotifyEmbed(p.spotifyShowUrl);
    const listen = Object.entries(p.listenOn || {}).filter(([, u]) => u);
    return `
      <section class="page-head"><h1>${esc(p.title || "Podcast")}</h1>
        <p>${esc(p.description)}</p>
        ${listen.length ? `<p class="pills">${listen.map(([l, u]) => `<a class="pill" href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join("")}</p>` : ""}
      </section>
      ${show ? `<iframe class="spotify" src="${show}" height="352" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" title="Podcast player"></iframe>` : ""}
      <h2 class="list-title">Episodes</h2>
      <div class="episodes">${sortByDate(p.episodes).map(episodeBlock).join("") || "<p class='empty'>Episodes coming soon.</p>"}</div>`;
  },

  videos(c) {
    const groups = {};
    sortByDate(c.videos).forEach((v) => (groups[v.category || "Videos"] ??= []).push(v));
    const youtube = c.social?.youtube;
    return `
      <section class="page-head"><h1>Videos</h1>
        <p>${youtube ? `Also on <a href="${esc(youtube)}">YouTube</a>.` : "Talks, explainers, and more."}</p></section>
      ${Object.entries(groups).map(([cat, vs]) => `
        <section><h2 class="list-title">${esc(cat)}</h2>
        <div class="video-grid">${vs.map(videoCard).join("")}</div></section>`).join("") || "<p class='empty'>Videos coming soon.</p>"}`;
  },

  video(c) {
    const id = new URLSearchParams(location.search).get("v");
    const v = (c.videos || []).find((x) => ytId(x.youtube) === id);
    if (!v) return `<section class="page-head"><h1>Video not found</h1><p><a href="videos.html">← Back to videos</a></p></section>`;
    document.title = v.title;
    const more = sortByDate(c.videos).filter((x) => x !== v && x.category === v.category && ytId(x.youtube)).slice(0, 3);
    return `
      <p><a href="videos.html">← All videos</a></p>
      <div class="embed"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(v.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>
      <p class="meta">${fmtDate(v.date)}${v.category ? " · " + esc(v.category) : ""}</p>
      <h1 class="video-title">${esc(v.title)}</h1>
      <p class="about">${esc(v.description)}</p>
      <p><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Watch on YouTube →</a></p>
      ${more.length ? `<h2 class="list-title">More in ${esc(v.category)}</h2><div class="video-grid">${more.map(videoCard).join("")}</div>` : ""}`;
  },

  about(c) {
    const a = c.aboutMe || {};
    return `
      <section class="page-head"><h1>About Me</h1>
        <p>${esc(a.intro)}</p></section>
      ${(a.sections || []).map((s) => `
        <div><h2 class="list-title">${esc(s.heading)}</h2>
        <p class="about">${esc(s.text)}</p></div>`).join("")}`;
  },
};

(async () => {
  const page = document.body.dataset.page;
  const main = document.querySelector("main");
  try {
    const [c, feed] = await Promise.all([load("data/content.json"), load("data/posts.json").catch(() => ({ posts: [] }))]);
    chrome(c, page);
    // Pages without a renderer (404) keep the text written in their HTML.
    if (pages[page]) main.innerHTML = pages[page](c, sortByDate(feed.posts));
  } catch (e) {
    if (pages[page]) main.innerHTML = `<p class="empty">Couldn't load the site content. If you opened this file directly, run a local server instead (see README).</p>`;
    console.error(e);
  }
})();
