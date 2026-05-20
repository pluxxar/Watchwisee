// ═══════════════════════════════════════════
//  WatchWise — Global Config
//  Change anything here, all pages update!
// ═══════════════════════════════════════════

const WW = {
  // TMDB
  TMDB_KEY  : '848f30477a695dc3628ea1aa404f83bb',
  TMDB_BASE : 'https://api.themoviedb.org/3',
  TMDB_IMG  : 'https://image.tmdb.org/t/p/',

  // App
  APP_NAME  : 'WatchWise',
  POINTS_PER_WATCH : 10,
  POINTS_PER_REVIEW: 5,

  // localStorage keys (all in one place)
  LS: {
    pts       : 'cp_pts',
    watched   : 'cp_watched',
    watchlist : 'cp_watchlist',
    streak    : 'cp_streak',
    activity  : 'cp_activity',
    badges    : 'cp_badges',
    user      : 'cp_user',
  },


  // rEAD
  // Helpers
  get(key)       { return localStorage.getItem(this.LS[key]); },
  getJSON(key)   { try { return JSON.parse(this.get(key) || 'null'); } catch { return null; } },
  set(key, val)  { localStorage.setItem(this.LS[key], val); },
  setJSON(key, val) { this.set(key, JSON.stringify(val)); },

  pts()     { return parseInt(this.get('pts')  || '0'); },
  watched() { return this.getJSON('watched')   || []; },
  wl()      { return this.getJSON('watchlist') || []; },
  streak()  { return parseInt(this.get('streak') || '0'); },
  user()    { return this.get('user') || 'U'; },

  fmt(n)    { return String(n).padStart(3,'0'); },
  esc(s)    { return (s||'').replace(/'/g,"\\'").replace(/"/g,'&quot;'); },

  // API fetch wrapper
  async api(path) {
    const sep = path.includes('?') ? '&' : '?';
    const res = await fetch(`${this.TMDB_BASE}${path}${sep}api_key=${this.TMDB_KEY}`);
    if (!res.ok) throw new Error(`TMDB error: ${res.status}`);
    return res.json();
  },

  // Update nav pts pill
  syncNav() {
    const el = document.getElementById('nav-pts');
    if (el) el.textContent = this.fmt(this.pts()) + ' PTS';
    const av = document.getElementById('user-avatar');
    if (av) av.textContent = this.user().charAt(0).toUpperCase();
  },

  // Toast (shared across all pages)
  toast(msg, dur = 2800) {
    let t = document.getElementById('toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast';
      t.style.cssText = `position:fixed;bottom:28px;left:50%;transform:translateX(-50%) translateY(10px);background:#131316;border:1px solid rgba(200,245,73,0.2);border-radius:999px;padding:10px 22px;font-family:'IBM Plex Mono',monospace;font-size:12px;color:#c8f549;letter-spacing:0.3px;opacity:0;transition:all 0.3s;z-index:9999;white-space:nowrap;pointer-events:none;`;
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = '1'; t.style.transform = 'translateX(-50%) translateY(0)';
    clearTimeout(t._timer);
    t._timer = setTimeout(() => {
      t.style.opacity = '0'; t.style.transform = 'translateX(-50%) translateY(10px)';
    }, dur);
  },

  // Mark movie as watched
  markWatched(id, title) {
    const w = this.watched();
    if (w.includes(id)) { this.toast('Already watched! 👀'); return false; }
    w.push(id);
    const p = this.pts() + this.POINTS_PER_WATCH;
    const s = this.streak() + 1;
    this.setJSON('watched', w);
    this.set('pts', p);
    this.set('streak', s);
    this.logActivity(`Watched "${title}"`, this.POINTS_PER_WATCH);
    this.syncNav();
    this.toast(`+${this.POINTS_PER_WATCH} PTS — "${title}" added 🎬`);
    // badge checks
    if (w.length === 1)  setTimeout(()=>this.toast('🏅 Badge: First Watch!'), 1600);
    if (w.length === 5)  setTimeout(()=>this.toast('🍿 Badge: Five Movies!'), 1600);
    if (w.length === 10) setTimeout(()=>this.toast('🌟 Badge: Movie Buff!'), 1600);
    if (w.length === 25) setTimeout(()=>this.toast('📺 Badge: Binge Lord!'), 1600);
    return true;
  },

  // Toggle watchlist
  toggleWatchlist(id, title) {
    let wl = this.wl();
    if (wl.includes(id)) {
      wl = wl.filter(x => x !== id);
      this.setJSON('watchlist', wl);
      this.toast('Removed from watchlist');
      return false;
    } else {
      wl.push(id);
      this.setJSON('watchlist', wl);
      this.toast(`Added to watchlist ✓`);
      return true;
    }
  },

  // Log activity
  logActivity(text, ptsEarned = 0) {
    const activity = this.getJSON('activity') || [];
    const time = new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'});
    activity.push({ text, pts: ptsEarned, time });
    if (activity.length > 50) activity.shift();
    this.setJSON('activity', activity);
  },

  // Shared card HTML renderer
  movieCard(m, i = 0) {
    const yr   = (m.release_date||'').slice(0,4)||'—';
    const rt   = m.vote_average ? m.vote_average.toFixed(1) : '—';
    const done = this.watched().includes(m.id);
    const poster = m.poster_path
      ? `<img src="${this.TMDB_IMG}w400${m.poster_path}" alt="${this.esc(m.title)}" loading="lazy"/>`
      : `<div class="poster-empty">🎬</div>`;
    return `
      <div class="movie-card" style="animation-delay:${i*0.04}s" onclick="location.href='movie.html?id=${m.id}'">
        <div class="poster-wrap">
          ${poster}
          ${done ? `<div class="poster-badge">✓ watched</div>` : ''}
          <div class="hover-layer">
            ${!done ? `<div class="hover-pts">+${this.POINTS_PER_WATCH} PTS ON WATCH</div>` : ''}
            <button class="${done ? 'watch-btn watched-state':'watch-btn unwatched'}"
              onclick="event.stopPropagation();WW.markWatched(${m.id},'${this.esc(m.title)}');this.textContent='✓ Watched';this.className='watch-btn watched-state'">
              ${done ? '✓ Watched' : 'Mark as Watched'}
            </button>
          </div>
        </div>
        <div class="card-body">
          <div class="card-title">${m.title}</div>
          <div class="card-meta">
            <span class="card-yr">${yr}</span>
            <span class="card-rt">★ ${rt}</span>
          </div>
        </div>
      </div>`;
  },
};
