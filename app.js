// Shop logic: renders cars, featured, fits and wardrobe, runs the basket and the negotiate box.
// Animations live in motion.js; this file works on its own if the animation libraries fail to load.
(function () {
  const cars = window.SHOP_CARS || [], items = window.SHOP_ITEMS || [];
  const all = {};
  const biz = window.SHOP_BUSINESS;
  if (biz) all[biz.id] = { name: biz.name + " · Business", img: biz.img, price: biz.price, tokens: 0, pay: biz.pay, kind: "Business" };
  cars.forEach(c => all[c.id] = { name: c.name, img: c.imgs[0], price: c.price, tokens: c.tokens || 0, pay: c.pay, kind: "Car" });
  items.forEach(i => all[i.id] = { name: i.name + (i.qty > 1 ? " x" + i.qty : ""), img: "img/" + i.id + ".webp", price: i.price, tokens: i.tokens || 0, pay: i.pay, kind: i.cat });
  const $ = id => document.getElementById(id);
  let calm = false; try { calm = localStorage.getItem("locker-calm") === "1"; } catch (e) {}
  const payLabel = { cash: "Cash", tokens: "Tokens", either: "Cash or tokens" };
  const money = n => "$" + Math.round(Number(n)).toLocaleString("en-US");
  const hasPrice = p => p.price != null || p.tokens > 0;
  const priceText = p => {
    if (!hasPrice(p)) return "Make an offer";
    const parts = [];
    if (p.price != null) parts.push(p.pay === "tokens" ? Number(p.price).toLocaleString("en-US") + " tokens" : money(p.price));
    if (p.tokens) parts.push(p.tokens + " tokens");
    return parts.join(" + ");
  };
  const payText = p => p.price != null && p.tokens ? "Cash + tokens" : payLabel[p.pay] || "Cash or tokens";
  const payClass = p => p.price != null && p.tokens ? "mixed" : p.pay;
  const worth = p => (p.price || 0) + (p.tokens || 0) / 1000;
  const offerText = o => [o.cash ? money(o.cash) : "", o.tokens ? o.tokens + " tokens" : ""].filter(Boolean).join(" + ");
  const parseMoney = v => { const s = String(v).trim(); const n = Number(s.replace(/[^0-9.]/g, "")); if (!n) return 0; return /m$/i.test(s) ? n * 1e6 : /k$/i.test(s) ? n * 1e3 : n; };
  const photoLabel = src => ({ front: "Front", side: "Side", rear: "Rear", cabin: "Cabin", 34: "Three-quarter" })[src.split("-").pop().split(".")[0]] || "Photo";

  let basket = [], offers = {};
  try { basket = JSON.parse(localStorage.getItem("locker-basket-v2") || "[]").filter(id => all[id]); offers = JSON.parse(localStorage.getItem("locker-offers") || "{}"); } catch (e) {}
  const save = () => { try { localStorage.setItem("locker-basket-v2", JSON.stringify(basket)); localStorage.setItem("locker-offers", JSON.stringify(offers)); } catch (e) {} };
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function paint(b) {
    const on = basket.includes(b.dataset.id);
    b.setAttribute("aria-pressed", String(on));
    if (b.classList.contains("plus")) { b.textContent = on ? "✓" : "+"; b.setAttribute("aria-label", (on ? "Remove " : "Add ") + all[b.dataset.id].name); }
    else b.textContent = on ? "Added" : "Add to basket";
  }
  function addButton(id, plus) {
    const b = el("button", "add" + (plus ? " plus" : "")); b.type = "button"; b.dataset.id = id;
    b.onclick = () => toggle(id, b); paint(b); return b;
  }
  function dealButton(id, small) {
    const b = el("button", "deal" + (small ? " small" : ""), small ? "Negotiate" : "Negotiate price"); b.type = "button";
    b.onclick = () => openDeal(id); return b;
  }
  function priceRow(p) {
    const w = el("div", "meta");
    w.append(el("span", "price" + (hasPrice(p) ? "" : " offer"), priceText(p)), el("span", "pay " + payClass(p), payText(p)));
    return w;
  }

  // business
  if (biz && $("storeBtns")) $("storeBtns").append(addButton(biz.id), dealButton(biz.id));

  // garage: one pinned showcase per car, photos change as you scroll (motion.js) or by tapping the pager
  $("carCount").textContent = cars.length;
  cars.forEach((c, ci) => {
    const sec = el("section", "showcase" + (c.sold ? " sold" : "")); sec.dataset.n = c.imgs.length; sec.style.setProperty("--n", c.imgs.length);
    const stage = el("div", "stage");
    const frames = el("div", "frames");
    c.imgs.forEach((src, n) => { const f = el("img", "frame" + (n === 0 ? " on" : "")); f.src = src; f.alt = c.name + ", " + photoLabel(src).toLowerCase(); if (n) f.loading = "lazy"; frames.append(f); });
    const copy = el("div", "wrap copy");
    const parts = c.name.split(" ");
    copy.append(el("p", "make", "0" + (ci + 1) + " · " + parts[0]), el("h3", null, parts.slice(1).join(" ")), el("p", "sub", c.sub));
    const pr = el("p", "big-price", priceText(all[c.id])); if (c.price) { pr.dataset.count = c.price; }
    copy.append(pr, el("p", "pay " + payClass(all[c.id]), payText(all[c.id])));
    const btns = el("div", "btns"); btns.append(addButton(c.id), dealButton(c.id, false)); copy.append(btns);
    const pager = el("div", "pager");
    c.imgs.forEach((src, n) => {
      const b = el("button", null, photoLabel(src)); b.type = "button"; b.setAttribute("aria-pressed", String(n === 0)); b.dataset.n = n;
      b.onclick = () => { if (window.__showcaseGo) window.__showcaseGo(sec, n); else setFrame(sec, n); };
      pager.append(b);
    });
    stage.append(frames, el("div", "stage-shade"), copy, pager);
    sec.append(stage); $("cars").append(sec);
  });
  function setFrame(sec, n) {
    sec.querySelectorAll(".frame").forEach((f, i) => f.classList.toggle("on", i === n));
    sec.querySelectorAll(".pager button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === n)));
  }
  window.__setFrame = setFrame;

  // featured
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); }), { threshold: .2 }) : null;
  function loopVideo(media, label) {
    const v = el("video"); v.muted = true; v.loop = true; v.playsInline = true; v.preload = "metadata"; v.poster = "media/" + media + ".jpg"; v.src = "media/" + media + ".mp4"; v.setAttribute("aria-label", label);
    if (io) io.observe(v); else v.autoplay = true; return v;
  }
  // featured: big photo with a thumbnail strip, details beside it
  items.filter(i => i.featured && !i.sold).forEach((i, n) => {
    const photos = i.photos || ["img/" + i.id + ".webp"];
    const sec = el("article", "feature reveal" + (n % 2 ? " flip" : ""));
    const media = el("div", "fx-media");
    const main = el("img", "fx-main"); main.src = photos[0]; main.alt = i.name; media.append(main);
    if (photos.length > 1) {
      const th = el("div", "fx-thumbs");
      photos.forEach((src, j) => {
        const b = el("button", "fx-thumb"); b.type = "button"; b.setAttribute("aria-label", "Photo " + (j + 1)); b.setAttribute("aria-pressed", String(j === 0));
        const im = el("img"); im.src = src; im.alt = ""; im.loading = "lazy"; b.append(im);
        b.onclick = () => { main.src = src; th.querySelectorAll(".fx-thumb").forEach(x => x.setAttribute("aria-pressed", String(x === b))); if (!calm) main.animate([{ opacity: .3, transform: "scale(1.03)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: "cubic-bezier(.22,1,.36,1)" }); };
        th.append(b);
      });
      media.append(th);
    }
    const copy = el("div", "fx-copy");
    const pr = el("p", "fx-price", priceText(all[i.id])); if (i.price) { pr.dataset.count = i.price; if (i.tokens) pr.dataset.suffix = " + " + i.tokens + " tokens"; }
    const btns = el("div", "btns"); btns.append(addButton(i.id), dealButton(i.id));
    copy.append(el("p", "fx-flag", "Featured · " + i.cat), el("h3", "fx-title", i.name), el("p", "fx-blurb", i.blurb || ""), pr, el("p", "fx-pay", payText(all[i.id]) + " · open to offers"), btns);
    sec.append(media, copy); $("featured").append(sec);
  });

  // wardrobe
  const cats = ["All", ...new Set(items.map(i => i.cat))];
  let cat = "All", query = "", sort = "featured";
  $("itemCount").textContent = items.filter(i => !i.sold).length;
  function renderChips() {
    $("chips").textContent = "";
    cats.forEach(c => { const b = el("button", "chip", c); b.type = "button"; b.setAttribute("aria-pressed", String(c === cat)); b.onclick = () => { cat = c; renderChips(); renderGrid(true); }; $("chips").append(b); });
  }
  function renderGrid(animate) {
    const grid = $("grid"); grid.textContent = "";
    const q = query.trim().toLowerCase();
    const list = items.filter(i => (cat === "All" || i.cat === cat) && (!q || (i.name + " " + i.cat).toLowerCase().includes(q)))
      .sort((a, b) => sort === "high" ? worth(all[b.id]) - worth(all[a.id]) : sort === "low" ? worth(all[a.id]) - worth(all[b.id]) : (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
    if (!list.length) { grid.append(el("p", "empty", "Nothing matches. Try another word.")); return; }
    list.forEach(i => {
      const card = el("article", "item" + (i.sold ? " sold" : "") + (i.featured ? " hot" : ""));
      const pic = el("div", "pic"); const img = el("img"); img.src = "img/" + i.id + ".webp"; img.alt = i.name; img.loading = "lazy"; img.width = 264; img.height = 216;
      pic.append(img, el("span", "badge", i.sold ? "Sold" : i.featured ? "Featured" : i.cat)); if (i.qty > 1) pic.append(el("span", "qty", "x" + i.qty));
      const l1 = el("div", "line1"); const t = el("div"); t.append(el("h3", null, i.name), priceRow(all[i.id]));
      l1.append(t, addButton(i.id, true));
      card.append(pic, l1, dealButton(i.id, true)); grid.append(card);
    });
    if (animate && !calm) [...grid.children].slice(0, 24).forEach((c, n) => c.animate([{ opacity: 0, transform: "translateY(24px) scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 600, delay: n * 28, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }));
    if (window.__gridRendered) window.__gridRendered();
  }
  $("search").addEventListener("input", e => { query = e.target.value; renderGrid(true); });
  $("sort").addEventListener("change", e => { sort = e.target.value; renderGrid(true); });

  // ticker: the priciest pieces scroll past in a loop
  const top = items.filter(i => !i.sold && hasPrice(all[i.id])).sort((x, y) => worth(all[y.id]) - worth(all[x.id])).slice(0, 12);
  const track = $("tickerTrack");
  if (track && top.length) {
    const row = () => { const r = el("div", "tick-row"); top.forEach(i => { const t = el("span", "tick"); const im = el("img"); im.src = "img/" + i.id + ".webp"; im.alt = ""; t.append(im, el("b", null, i.name), el("span", null, priceText(all[i.id]))); r.append(t); }); return r; };
    const r2 = row(); r2.setAttribute("aria-hidden", "true");
    track.append(row(), r2);
  }

  // fly a picture of the item into the basket button
  function fly(src) {
    if (calm || !src) return;
    const card = src.closest(".item, .showcase, .estate, .feature");
    const pic = card && card.querySelector(".pic img, .frame.on, .e-main img, .fx-main");
    const bag = document.getElementById("nav").classList.contains("tuck") || $("openBag").getBoundingClientRect().bottom < 0 ? $("tabBag") : $("openBag");
    if (!pic) { bump(); return; }
    const a = pic.getBoundingClientRect(), b = bag.getBoundingClientRect();
    const ghost = el("img", "flyer"); ghost.src = pic.tagName === "VIDEO" ? pic.poster : pic.currentSrc || pic.src;
    const size = Math.min(140, a.width, a.height);
    Object.assign(ghost.style, { left: a.left + a.width / 2 - size / 2 + "px", top: a.top + a.height / 2 - size / 2 + "px", width: size + "px", height: size + "px" });
    document.body.append(ghost);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    ghost.animate([
      { transform: "translate(0,0) scale(1)", opacity: 1, borderRadius: "18px" },
      { transform: `translate(${dx * .55}px, ${dy * .55 - 90}px) scale(.6)`, opacity: 1, offset: .55 },
      { transform: `translate(${dx}px, ${dy}px) scale(.12)`, opacity: .4, borderRadius: "50%" }
    ], { duration: 820, easing: "cubic-bezier(.6,0,.3,1)" }).onfinish = () => { ghost.remove(); bump(); };
  }
  function bump() { if (!calm) [$("openBag"), $("tabBag")].forEach(b => b && b.animate([{ transform: "scale(1)" }, { transform: "scale(1.14)" }, { transform: "scale(1)" }], { duration: 420, easing: "cubic-bezier(.34,1.56,.64,1)" })); }

  // negotiate
  let dealId = null;
  function openDeal(id) {
    dealId = id; const p = all[id];
    $("dealImg").src = p.img; $("dealName").textContent = p.name; $("dealAsk").textContent = hasPrice(p) ? "Asking " + priceText(p) : "No set price. Name your offer.";
    const o = offers[id] || {};
    $("dealCash").value = o.cash ? Math.round(o.cash).toLocaleString("en-US") : "";
    $("dealTokens").value = o.tokens || "";
    $("tokenField").hidden = !(p.tokens || p.pay !== "cash");
    $("dealNote").value = o.note || "";
    const chips = $("dealChips"); chips.textContent = "";
    if (p.price != null && p.pay !== "tokens") {
      [["Full price", 1], ["5% off", .95], ["10% off", .9], ["15% off", .85]].forEach(([label, f]) => {
        const b = el("button", "chip", label); b.type = "button";
        b.onclick = () => { $("dealCash").value = Math.round(p.price * f).toLocaleString("en-US"); if (p.tokens) $("dealTokens").value = f === 1 ? p.tokens : Math.max(0, Math.round(p.tokens * f)); chips.querySelectorAll(".chip").forEach(x => x.setAttribute("aria-pressed", String(x === b))); updateGap(); };
        chips.append(b);
      });
    }
    chips.hidden = !chips.children.length;
    updateGap(); lockScroll(true);
    $("deal").classList.add("on"); $("dealScrim").classList.add("on"); setTimeout(() => $("dealCash").focus({ preventScroll: true }), 80);
  }
  function updateGap() {
    const p = all[dealId]; const cash = parseMoney($("dealCash").value);
    const g = $("dealGap");
    if (p && p.price && cash) { const pct = Math.round((1 - cash / p.price) * 100); g.textContent = pct > 0 ? pct + "% under asking" : pct < 0 ? Math.abs(pct) + "% over asking" : "Full asking price"; g.hidden = false; }
    else g.hidden = true;
  }
  $("dealCash").addEventListener("input", updateGap);
  const closeDeal = () => { if (!$("deal").classList.contains("on")) return; $("deal").classList.remove("on"); $("dealScrim").classList.remove("on"); lockScroll(false); };
  $("dealScrim").onclick = closeDeal; $("dealClose").onclick = closeDeal;
  $("dealForm").addEventListener("submit", e => {
    e.preventDefault();
    const cash = parseMoney($("dealCash").value), tokens = Number($("dealTokens").value) || 0;
    if (!cash && !tokens) { $("dealCash").focus(); toast("Type an offer first"); return; }
    offers[dealId] = { cash, tokens, note: $("dealNote").value.trim() };
    if (!basket.includes(dealId)) basket = [...basket, dealId];
    save(); document.querySelectorAll('.add[data-id="' + dealId + '"]').forEach(paint); renderBasket(); closeDeal(); bump();
    toast("Offer added: " + offerText(offers[dealId]));
  });

  // basket
  function toggle(id, src) {
    const adding = !basket.includes(id);
    basket = adding ? [...basket, id] : basket.filter(x => x !== id);
    if (!adding) delete offers[id];
    save(); document.querySelectorAll('.add[data-id="' + id + '"]').forEach(paint); renderBasket();
    if (adding) { fly(src); toast("Added " + all[id].name); }
  }
  function totals() {
    let cash = 0, tokens = 0, open = false;
    basket.forEach(id => {
      const o = offers[id], p = all[id];
      if (o) { cash += o.cash; tokens += o.tokens; }
      else if (hasPrice(p)) { if (p.pay === "tokens") tokens += p.price || 0; else cash += p.price || 0; tokens += p.tokens || 0; }
      else open = true;
    });
    return { cash, tokens, open };
  }
  function renderBasket() {
    const lines = $("lines"); lines.textContent = "";
    basket.forEach(id => {
      const p = all[id]; const li = el("li"); const img = el("img"); img.src = p.img; img.alt = "";
      const t = el("div"); t.append(el("div", null, p.name));
      const o = offers[id];
      t.append(el("small", o ? "mine" : null, o ? "Your offer: " + offerText(o) : hasPrice(p) ? priceText(p) : "Make an offer"));
      const acts = el("div", "acts"); acts.append(dealButton(id, true));
      const rm = el("button", "rm", "Remove"); rm.type = "button"; rm.onclick = () => toggle(id); acts.append(rm);
      li.append(img, t, acts); lines.append(li);
    });
    const tt = totals();
    const sum = [tt.cash ? money(tt.cash) : "", tt.tokens ? tt.tokens + " tokens" : ""].filter(Boolean).join(" + ");
    $("offer").value = basket.length ? (sum ? sum + (tt.open ? " + offer on the rest" : "") : "") : "";
    $("emptyHint").hidden = basket.length > 0; $("count").textContent = basket.length; if ($("tabCount")) $("tabCount").textContent = basket.length; $("makeOrder").disabled = !basket.length; $("out").hidden = true;
  }
  $("orderForm").addEventListener("submit", e => {
    e.preventDefault(); const f = new FormData(e.target);
    const line = id => { const p = all[id], o = offers[id]; let s = "- " + p.name; if (hasPrice(p)) s += " | asking " + priceText(p); if (o) s += " | my offer " + offerText(o) + (o.note ? " | " + o.note : ""); return s; };
    const text = ["Bruce's Locker order", "From: " + f.get("name") + (f.get("id") ? " #" + f.get("id") : ""), "Contact: " + (f.get("contact") || "-"), "Wants:",
      ...basket.map(line), "Total offer: " + f.get("offer") + " | paying in " + f.get("pay"), f.get("note") ? "Note: " + f.get("note") : ""].filter(Boolean).join("\n");
    $("orderText").value = text; $("out").hidden = false; $("orderText").scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
  let tt;
  function toast(msg) { let t = document.querySelector(".toast"); if (!t) { t = el("div", "toast"); t.setAttribute("role", "status"); document.body.append(t); } t.textContent = msg; t.hidden = false; t.classList.remove("in"); void t.offsetWidth; t.classList.add("in"); clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 1900); }
  async function copy(text, done, field) { try { await navigator.clipboard.writeText(text); toast(done); } catch (e) { if (field) { field.focus(); field.select(); } toast("Select the text and copy it"); } }
  $("copyOrder").onclick = () => copy($("orderText").value, "Copied! Now DM it to modthemaster on Discord", $("orderText"));
  document.querySelectorAll("[data-copy]").forEach(b => b.onclick = () => copy($(b.dataset.copy).textContent, "Copied " + $(b.dataset.copy).textContent));

  function lockScroll(on) { const l = window.__lenis; if (l) on ? l.stop() : l.start(); document.documentElement.classList.toggle("locked", on); }
  const open = on => { if ($("drawer").classList.contains("on") === on) return; $("drawer").classList.toggle("on", on); $("scrim").classList.toggle("on", on); lockScroll(on); };
  $("openBag").onclick = () => open(true); if ($("tabBag")) $("tabBag").onclick = () => open(true); $("outroBag").onclick = () => open(true); $("closeBag").onclick = () => open(false); $("scrim").onclick = () => open(false);
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeDeal(); open(false); } });

  const mt = $("motionToggle");
  if (mt) { mt.textContent = calm ? "Turn animations on" : "Turn animations off"; mt.onclick = () => { try { localStorage.setItem("locker-calm", calm ? "0" : "1"); } catch (e) {} location.reload(); }; }

  // "send me a DM" box shown under every finished order, house offer and trade
  function dmStep() {
    const box = el("div", "dm-step");
    box.append(el("strong", null, "Last step: DM this to me on Discord"));
    const ol = el("ol");
    const li1 = el("li", null, "Tap Copy above.");
    const li2 = el("li"); li2.append("Open Discord and DM ", el("b", "user", "modthemaster"), ".");
    const li3 = el("li", null, "Paste it and send. I reply fast.");
    ol.append(li1, li2, li3);
    const link = el("a", null, "Open Discord"); link.href = "https://discord.com/app"; link.target = "_blank"; link.rel = "noopener";
    box.append(ol, link, el("p", "hint", "No Discord? Call me in game on 100 000-0077."));
    return box;
  }
  $("out").append(dmStep());
  document.querySelectorAll(".msgout").forEach(o => o.append(dmStep()));

  // tabs: Clothing / Garage / Business / Buying
  const TABS = ["clothing", "garage", "business", "buying"];
  const pill = $("tabPill");
  function movePill() {
    const on = document.querySelector('.tab[aria-selected="true"]'); if (!on || !pill) return;
    pill.style.width = on.offsetWidth + "px"; pill.style.transform = "translateX(" + on.offsetLeft + "px)";
  }
  let current = null;
  function setTab(name, opts) {
    if (!TABS.includes(name)) name = "home";
    const changed = name !== current; current = name;
    const isHome = name === "home";
    document.documentElement.classList.toggle("at-home", isHome);
    $("home").hidden = !isHome; $("tabsWrap").hidden = isHome;
    document.querySelectorAll(".view").forEach(v => v.hidden = v.dataset.view !== name);
    document.querySelectorAll(".tab").forEach(t => { const on = t.dataset.tab === name; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; });
    document.querySelectorAll("[data-tablink]").forEach(l => l.classList.toggle("on", l.dataset.tablink === name));
    movePill();
    if (!(opts && opts.initial)) { try { history.replaceState(null, "", isHome ? location.pathname + location.search : "#" + name); } catch (e) {} }
    if (window.__onTab) window.__onTab(name, Object.assign({ changed }, opts || {}));
    else if (opts && opts.scroll) (isHome ? $("home") : $("tabsWrap")).scrollIntoView({ behavior: calm ? "auto" : "smooth" });
  }
  window.__setTab = setTab;
  document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => setTab(t.dataset.tab, { scroll: true })));
  $("tabsWrap").addEventListener("keydown", e => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const i = TABS.indexOf(current) + (e.key === "ArrowRight" ? 1 : -1);
    const n = TABS[(i + TABS.length) % TABS.length]; setTab(n, { scroll: false }); $("tab-" + n).focus();
  });
  document.querySelectorAll("[data-tablink]").forEach(l => l.addEventListener("click", e => { e.preventDefault(); setTab(l.dataset.tablink, { scroll: true }); }));
  addEventListener("resize", movePill);
  if (document.fonts) document.fonts.ready.then(movePill);
  // "Next" button at the end of each tab keeps people scrolling through the shop
  const LABEL = { clothing: "Clothing", garage: "Garage", business: "Business", buying: "Buying" };
  const ORDER = ["business", "garage", "clothing", "buying"];
  document.querySelectorAll(".view").forEach(v => {
    const nx = ORDER[(ORDER.indexOf(v.dataset.view) + 1) % ORDER.length];
    const wrap = el("div", "next-tab"); const b = el("button"); b.type = "button";
    b.append(el("small", null, "Next"), LABEL[nx], el("i", null, "→"));
    b.onclick = () => setTab(nx, { scroll: true }); wrap.append(b); v.append(wrap);
  });

  const fromHash = (location.hash || "").slice(1);
  // home: category cards
  const stat = { business: biz ? biz.name + " · " + priceText(all[biz.id]) : "", garage: cars.length + " cars from " + priceText(all[cars.slice().sort((x, y) => x.price - y.price)[0].id]),
    clothing: items.filter(i => !i.sold).length + " pieces, from masks to pets" };
  document.querySelectorAll("[data-stat]").forEach(s => { if (stat[s.dataset.stat]) s.textContent = stat[s.dataset.stat]; });
  document.querySelectorAll(".cat").forEach(c => {
    c.addEventListener("click", () => setTab(c.dataset.go, { scroll: true }));
    const v = c.querySelector("video");
    if (v) { c.addEventListener("pointerenter", () => v.play().catch(() => {})); c.addEventListener("pointerleave", () => v.pause()); if (!matchMedia("(hover: hover)").matches) { v.autoplay = true; v.play().catch(() => {}); } }
    c.addEventListener("pointermove", e => { const r = c.getBoundingClientRect(); c.style.setProperty("--mx", (e.clientX - r.left) / r.width * 100 + "%"); c.style.setProperty("--my", (e.clientY - r.top) / r.height * 100 + "%"); });
  });
  $("tabHome").onclick = () => setTab("home", { scroll: true });
  $("startBtn").addEventListener("click", e => { e.preventDefault(); setTab("home", { scroll: true }); });
  setTab(TABS.includes(fromHash) ? fromHash : "home", { initial: true });

  // message forms (sell me a house, trade)
  function wireMsg(form, build) {
    const out = form.querySelector(".msgout"), ta = out.querySelector("textarea");
    form.addEventListener("submit", e => { e.preventDefault(); ta.value = build(new FormData(form)); out.hidden = false; ta.scrollIntoView({ block: "nearest", behavior: "smooth" }); });
    out.querySelector(".copy-msg").onclick = () => copy(ta.value, "Copied! Now DM it to modthemaster on Discord", ta);
  }
  wireMsg($("houseForm"), f => ["House for Bruce", "From: " + f.get("name"), "Contact: " + f.get("contact"), "Where: " + f.get("where"), "Price: " + f.get("price"),
    f.get("what") ? "Has: " + f.get("what") : "", f.get("swap") ? "Open to a swap from your locker" : ""].filter(Boolean).join("\n"));

  const pick = $("tPick"), picked = [];
  const groups = [["Business", biz ? [biz] : []], ["Cars", cars], ["Clothing and items", items.filter(i => !i.sold)]];
  groups.forEach(([label, list]) => {
    if (!list.length) return; const g = document.createElement("optgroup"); g.label = label;
    list.forEach(x => { const o = document.createElement("option"); o.value = x.id; o.textContent = all[x.id].name + (hasPrice(all[x.id]) ? " · " + priceText(all[x.id]) : ""); g.append(o); });
    pick.append(g);
  });
  function renderPicked() {
    const box = $("tPicked"); box.textContent = "";
    picked.forEach(id => { const c = el("button", "pick-chip"); c.type = "button"; c.append(el("span", null, all[id].name), el("b", null, "×")); c.setAttribute("aria-label", "Remove " + all[id].name); c.onclick = () => { picked.splice(picked.indexOf(id), 1); renderPicked(); }; box.append(c); });
  }
  pick.addEventListener("change", () => { const id = pick.value; if (id && !picked.includes(id)) { picked.push(id); renderPicked(); } pick.value = ""; });
  wireMsg($("tradeForm"), f => ["Trade offer for Bruce's Locker", "From: " + f.get("name"), "Contact: " + f.get("contact"), "My item: " + f.get("item") + ", worth " + f.get("worth"),
    "I want: " + (picked.length ? picked.map(id => all[id].name + (hasPrice(all[id]) ? " at " + priceText(all[id]) : "")).join(", ") : "make me an offer"),
    f.get("note") ? "Note: " + f.get("note") : ""].filter(Boolean).join("\n"));

  renderChips(); renderGrid(false); renderBasket();

  // auto-update: if a newer version is live than the one this browser cached, reload once onto it
  (async () => {
    try {
      const mine = ((document.querySelector('script[src*="app.js?v="]') || {}).src || "").match(/v=(\d+)/);
      const html = await (await fetch(location.pathname + "?fresh=" + Date.now(), { cache: "no-store" })).text();
      const live = html.match(/app\.js\?v=(\d+)/);
      if (mine && live && mine[1] !== live[1] && !sessionStorage.getItem("locker-upd-" + live[1])) {
        sessionStorage.setItem("locker-upd-" + live[1], "1");
        location.replace(location.pathname + "?v=" + live[1] + location.hash);
      }
    } catch (e) {}
  })();
})();
