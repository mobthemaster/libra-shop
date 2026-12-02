// Music: small Spotify button top right; opens a glass panel with the official Spotify player and an EsDeeKid track list.
// Spotify's player loads only when the panel first opens, and keeps playing when the panel closes.
(function () {
  const TRACKS = [
    { name: "LV Sandals", by: "EsDeeKid, fakemink, Rico Ace", id: "5uz5v1hRZLjNGatcPtOWUv" },
    { name: "Phantom", by: "EsDeeKid, Rico Ace", id: "57Z6TJCTMACXxdrcwZ3Zvf" },
    { name: "Century", by: "EsDeeKid", id: "1lJOLxDS8kS2rihrqezMcv" },
    { name: "4 Raws", by: "EsDeeKid", id: "554qQSs9lpRVq6TlaaiIKT" },
    { name: "Panic", by: "EsDeeKid", id: "7eCiTvwXk0GEEhWyNmZ7Rv" },
    { name: "Rottweiler", by: "EsDeeKid", id: "7mcxFbFdnFFbWwPflgqqKE" }
  ];
  const btn = document.getElementById("musicBtn"), panel = document.getElementById("musicPanel"), list = document.getElementById("musicList"), host = document.getElementById("spotifyHost");
  if (!btn || !panel) return;
  let current = 0, controller = null, pending = null, loading = false;
  try { current = Math.max(0, TRACKS.findIndex(t => t.id === localStorage.getItem("locker-track"))); } catch (e) {}

  TRACKS.forEach((t, i) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "track"; b.dataset.i = i;
    const n = document.createElement("span"); n.className = "t-name"; n.textContent = t.name;
    const by = document.createElement("span"); by.className = "t-by"; by.textContent = t.by;
    const eq = document.createElement("span"); eq.className = "t-eq"; eq.innerHTML = "<i></i><i></i><i></i>";
    b.append(eq, n, by);
    b.onclick = () => pick(i, true);
    list.append(b);
  });
  function mark() { list.querySelectorAll(".track").forEach((b, i) => b.setAttribute("aria-current", String(i === current))); }
  mark();

  function pick(i, play) {
    current = i; mark();
    try { localStorage.setItem("locker-track", TRACKS[i].id); } catch (e) {}
    const uri = "spotify:track:" + TRACKS[i].id;
    if (controller) { controller.loadUri(uri); if (play) setTimeout(() => controller.play(), 400); }
    else { pending = { uri, play }; boot(); }
  }

  function boot() {
    if (loading) return; loading = true;
    window.onSpotifyIframeApiReady = api => {
      const el = document.createElement("div"); host.append(el);
      api.createController(el, { uri: "spotify:track:" + TRACKS[current].id, width: "100%", height: 152, theme: "dark" }, c => {
        controller = c;
        c.addListener("playback_update", e => { const on = e && e.data && !e.data.isPaused; btn.classList.toggle("playing", on); panel.classList.toggle("playing", on); });
        c.addListener("ready", () => { if (pending && pending.play) { c.play(); pending = null; } });
        if (pending) { if (pending.uri !== "spotify:track:" + TRACKS[current].id) c.loadUri(pending.uri); if (pending.play) setTimeout(() => c.play(), 600); pending = null; }
      });
    };
    const s = document.createElement("script"); s.src = "https://open.spotify.com/embed/iframe-api/v1"; s.async = true;
    s.onerror = () => { host.textContent = "Spotify didn't load. Check your connection and try again."; };
    document.head.append(s);
  }

  function open(on) {
    panel.classList.toggle("on", on); btn.setAttribute("aria-expanded", String(on));
    if (on && !controller && !loading) { pending = { uri: "spotify:track:" + TRACKS[current].id, play: true }; boot(); }
  }
  btn.onclick = () => open(!panel.classList.contains("on"));

  // browsers only allow sound after the visitor's first tap or key press, so: load Spotify quietly,
  // then start the song on the very first interaction (unless they paused it themselves)
  let userPaused = false;
  setTimeout(boot, 1200);
  const kick = () => {
    if (userPaused) return;
    if (controller) controller.play(); else pending = { uri: "spotify:track:" + TRACKS[current].id, play: true };
    toast();
  };
  ["pointerdown", "keydown", "touchstart"].forEach(ev => document.addEventListener(ev, kick, { once: true, capture: true }));
  function toast() {
    const t = document.createElement("div"); t.className = "now-toast"; t.setAttribute("role", "status");
    t.textContent = "Now playing: " + TRACKS[current].name + " · EsDeeKid";
    document.body.append(t); setTimeout(() => t.remove(), 3200);
  }
  document.getElementById("musicClose").onclick = () => open(false);
  document.addEventListener("keydown", e => { if (e.key === "Escape") open(false); });
  document.addEventListener("pointerdown", e => { if (panel.classList.contains("on") && !panel.contains(e.target) && !btn.contains(e.target)) open(false); });
})();
