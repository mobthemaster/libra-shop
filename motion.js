// Motion layer: smooth scroll (Lenis) + scroll-driven animation (GSAP ScrollTrigger).
// Every effect starts from content that is already visible, so the page still works if this file or the libraries fail.
(function () {
  const root = document.documentElement;
  let calm = false; try { calm = localStorage.getItem("locker-calm") === "1"; } catch (e) {}
  const nav = document.getElementById("nav");
  const navState = y => { nav.classList.toggle("solid", y > 40); };
  addEventListener("scroll", () => navState(scrollY), { passive: true }); navState(scrollY);

  if (calm || !window.gsap || !window.ScrollTrigger) {
    root.classList.add("static");
    const ld = document.getElementById("loader"); if (ld) ld.remove();
    document.querySelectorAll("[data-scroll]").forEach(a => a.addEventListener("click", e => { const t = document.querySelector(a.getAttribute("href")); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: calm ? "auto" : "smooth" }); } }));
    return;
  }
  root.classList.add("moving");
  gsap.registerPlugin(ScrollTrigger);
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

  // smooth scroll
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.11, smoothWheel: true, wheelMultiplier: 1.05, touchMultiplier: 1.4 });
    window.__lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    let last = 0;
    lenis.on("scroll", ({ scroll }) => {
      navState(scroll);
      nav.classList.toggle("tuck", root.classList.contains("tabs-stuck") || (scroll > 400 && scroll > last + 2 && !root.classList.contains("locked")));
      if (scroll < last - 2 && !root.classList.contains("tabs-stuck")) nav.classList.remove("tuck");
      last = scroll;
    });
  }
  const scrollTo = target => lenis ? lenis.scrollTo(target, { duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) }) : (typeof target === "number" ? window.scrollTo({ top: target, behavior: "smooth" }) : target.scrollIntoView({ behavior: "smooth" }));
  document.querySelectorAll("[data-scroll]").forEach(a => a.addEventListener("click", e => {
    const t = document.querySelector(a.getAttribute("href")); if (!t) return;
    e.preventDefault(); scrollTo(t);
  }));

  const ease = "expo.out";

  // loader: name rises, counter runs to 100, curtain lifts
  const loader = document.getElementById("loader");
  const pre = gsap.timeline({ defaults: { ease } });
  if (loader) {
    const cnt = { v: 0 };
    pre.from(".ld-word span", { yPercent: 120, rotate: 6, duration: 1, stagger: 0.12 })
      .to(cnt, { v: 100, duration: 1.1, ease: "power2.inOut", onUpdate: () => document.getElementById("ldCount").textContent = Math.round(cnt.v) }, 0.1)
      .to("#ldBar", { scaleX: 1, duration: 1.1, ease: "power2.inOut" }, 0.1)
      .to(".ld-word, .ld-foot", { yPercent: -40, autoAlpha: 0, duration: 0.6, ease: "power3.in" }, 1.25)
      .to(loader, { clipPath: "inset(0% 0% 100% 0%)", duration: 1, ease: "expo.inOut" }, 1.45)
      .add(() => loader.remove());
  }

  // intro
  const intro = gsap.timeline({ defaults: { ease }, delay: loader ? 1.75 : 0 });
  intro.from("#heroMedia", { scale: 1.18, filter: "brightness(0.2)", duration: 2.2 }, 0)
    .from("#heroTitle .ln > span", { yPercent: 115, rotate: 4, duration: 1.5, stagger: 0.12 }, 0.25)
    .from("[data-intro]", { y: 28, autoAlpha: 0, duration: 1.2, stagger: 0.1 }, 0.55)
    .from(nav.querySelector(".wrap"), { yPercent: -100, autoAlpha: 0, duration: 1.2 }, 0.4)
    .from("#scrollCue", { autoAlpha: 0, y: 12, duration: 1 }, 1.1);

  // 3D photo scenes (24/7 store, featured pieces): unfold as you scroll, then follow the mouse
  gsap.utils.toArray(".estate").forEach(sec => {
    const scene = sec.querySelector(".estate-scene"), sats = sec.querySelectorAll(".e-sat"), copy = sec.querySelectorAll(".estate-copy > *");
    const wide = matchMedia("(min-width: 901px)").matches;
    const flip = sec.classList.contains("flip") ? -1 : 1;
    gsap.timeline({ scrollTrigger: { trigger: sec, start: wide ? "top top" : "top 70%", end: wide ? "+=65%" : "bottom 60%", scrub: 0.6, pin: wide ? sec.querySelector(".estate-pin") : false } })
      .from(scene, { rotationX: 58, rotationY: 0, rotationZ: -12 * flip, scale: 0.62, yPercent: 22, ease: "power2.out", duration: 1 }, 0)
      .from(sats, { left: "30%", top: "20%", z: -60, autoAlpha: 0, scale: 0.7, ease: "power3.out", stagger: 0.06, duration: 0.8 }, 0.15)
      .from(copy, { x: -70 * flip, autoAlpha: 0, ease: "power3.out", stagger: 0.07, duration: 0.6 }, 0.3)
      .from(sec.querySelector(".estate-glow"), { autoAlpha: 0, scale: 0.6, duration: 1 }, 0);
    if (fine) {
      const tilt = sec.querySelector(".estate-tilt");
      const ry = gsap.quickTo(tilt, "rotationY", { duration: 0.9, ease: "power3" }), rx = gsap.quickTo(tilt, "rotationX", { duration: 0.9, ease: "power3" });
      sec.addEventListener("pointermove", e => { ry((e.clientX / innerWidth - 0.5) * 16); rx((0.5 - e.clientY / innerHeight) * 10); });
      sec.addEventListener("pointerleave", () => { ry(0); rx(0); });
    }
  });

  // hero shrinks into a framed card as you scroll
  const mm = gsap.matchMedia();
  mm.add({ wide: "(min-width: 760px)", narrow: "(max-width: 759px)" }, ctx => {
    const inset = ctx.conditions.wide ? "inset(10% 7% 12% 7% round 36px)" : "inset(14% 4% 18% 4% round 24px)";
    gsap.timeline({ scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom bottom", scrub: 1 } })
      .fromTo("#heroMedia", { clipPath: "inset(0% 0% 0% 0% round 0px)" }, { clipPath: inset, ease: "none" }, 0)
      .to("#heroVid, #heroMedia .poster", { scale: 1.12, ease: "none" }, 0)
      .to("#heroCopy", { yPercent: -35, autoAlpha: 0, ease: "power1.in" }, 0)
      .to("#scrollCue", { autoAlpha: 0, duration: 0.2 }, 0);
  });

  // statement: words light up as you read
  const st = document.getElementById("statement");
  if (st) {
    st.innerHTML = st.textContent.split(" ").map(w => '<span class="w">' + w.replace(/[<>&]/g, "") + "</span>").join(" ");
    gsap.fromTo(st.querySelectorAll(".w"), { opacity: 0.12 }, { opacity: 1, stagger: 0.08, ease: "none", scrollTrigger: { trigger: st, start: "top 78%", end: "bottom 42%", scrub: 0.6 } });
  }

  // generic reveals
  gsap.utils.toArray(".reveal").forEach(elm => {
    gsap.from(elm, { y: 48, autoAlpha: 0, duration: 1.3, ease, scrollTrigger: { trigger: elm, start: "top 88%", once: true } });
  });

  // car showcases: pinned stage, photos change with scroll, slow zoom on each
  gsap.utils.toArray(".showcase").forEach(sec => {
    const frames = sec.querySelectorAll(".frame"), n = frames.length;
    let cur = 0;
    ScrollTrigger.create({
      trigger: sec, start: "top top", end: "bottom bottom", scrub: true,
      onUpdate: self => { const i = Math.min(n - 1, Math.floor(self.progress * n * 0.999)); if (i !== cur) { cur = i; window.__setFrame(sec, i); } }
    });
    gsap.fromTo(frames, { scale: 1.14 }, { scale: 1, ease: "none", scrollTrigger: { trigger: sec, start: "top bottom", end: "bottom top", scrub: true } });
    const copy = sec.querySelectorAll(".copy > *");
    gsap.from(copy, { y: 60, autoAlpha: 0, duration: 1.3, stagger: 0.08, ease, scrollTrigger: { trigger: sec, start: "top 55%", once: true } });
    gsap.from(sec.querySelector(".pager"), { y: 30, autoAlpha: 0, duration: 1, ease, scrollTrigger: { trigger: sec, start: "top 40%", once: true } });
    gsap.fromTo(sec.querySelector(".stage"), { clipPath: "inset(6% 4% 6% 4% round 32px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: sec, start: "top bottom", end: "top top", scrub: true } });
  });
  window.__showcaseGo = (sec, i) => {
    const n = sec.querySelectorAll(".frame").length;
    const top = sec.getBoundingClientRect().top + (lenis ? lenis.scroll : scrollY);
    scrollTo(top + (sec.offsetHeight - innerHeight) * ((i + 0.5) / n));
  };

  // price count-up
  const fmt = n => "$" + Math.round(n).toLocaleString("en-US");
  document.querySelectorAll("[data-count]").forEach(elm => {
    const to = Number(elm.dataset.count), suffix = elm.dataset.suffix || "", final = elm.textContent;
    ScrollTrigger.create({ trigger: elm, start: "top 92%", once: true, onEnter: () => {
      const o = { v: 0 };
      gsap.to(o, { v: to, duration: 1.8, ease: "power3.out", onUpdate: () => elm.textContent = fmt(o.v) + suffix, onComplete: () => elm.textContent = final });
    } });
  });

  // wardrobe cards cascade in as they come into view (IntersectionObserver: never leaves a card stuck hidden)
  let queue = [], flushT = null;
  const flush = () => { queue.forEach((x, n) => x.animate([{ opacity: 0, transform: "translateY(50px) scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 1000, delay: Math.min(n, 8) * 55, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" })); queue = []; flushT = null; };
  const gio = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; gio.unobserve(e.target); queue.push(e.target); if (!flushT) flushT = requestAnimationFrame(flush); }), { rootMargin: "0px 0px -6% 0px" });
  const watchGrid = () => document.querySelectorAll(".item").forEach(x => { if (x.getBoundingClientRect().top > innerHeight) gio.observe(x); });
  watchGrid();
  window.__gridRendered = () => ScrollTrigger.refresh();

  // how-to numbers and outro
  gsap.from(".outro h2", { scale: 0.86, autoAlpha: 0, ease: "none", scrollTrigger: { trigger: ".outro", start: "top 95%", end: "top 45%", scrub: 0.6 } });

  // soft light that follows the cursor
  if (fine) {
    const glow = document.createElement("div"); glow.className = "cursor-glow"; document.body.append(glow);
    const gx = gsap.quickTo(glow, "x", { duration: 0.8, ease: "power3" }), gy = gsap.quickTo(glow, "y", { duration: 0.8, ease: "power3" });
    addEventListener("pointermove", e => { gx(e.clientX); gy(e.clientY); glow.classList.add("on"); }, { passive: true });
    document.addEventListener("pointerleave", () => glow.classList.remove("on"));
  }

  // magnetic buttons
  if (fine) document.querySelectorAll(".magnet, .bag, .music-btn").forEach(b => {
    const x = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3" }), y = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3" });
    b.addEventListener("pointermove", e => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.28); y((e.clientY - r.top - r.height / 2) * 0.35); });
    b.addEventListener("pointerleave", () => { gsap.to(b, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.4)" }); });
  });


  // tab switches: re-measure scroll animations, ease the new view in, bring the tab bar to the top
  const tabsWrap = document.getElementById("tabsWrap");
  window.__onTab = (name, o) => {
    const view = name === "home" ? document.getElementById("home") : document.querySelector('.view[data-view="' + name + '"]');
    ScrollTrigger.refresh();
    if (o.changed && !o.initial && view) gsap.fromTo(view, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: "expo.out", clearProps: "transform,opacity,visibility" });
    if (o.scroll) {
      const anchor = name === "home" ? document.getElementById("home") : tabsWrap;
      const top = anchor.getBoundingClientRect().top + (lenis ? lenis.scroll : scrollY) - 8;
      scrollTo(top);
    }
    if (o.initial) return;
    requestAnimationFrame(() => ScrollTrigger.refresh());
  };
  // home cards: rise in, tilt toward the pointer
  gsap.from(".cat", { y: 90, autoAlpha: 0, rotateX: 14, transformPerspective: 1200, duration: 1.4, stagger: 0.1, ease: "expo.out", scrollTrigger: { trigger: "#cats", start: "top 85%", once: true } });
  if (fine) document.querySelectorAll(".cat").forEach(c => {
    const rx = gsap.quickTo(c, "rotationX", { duration: 0.6, ease: "power3" }), ry = gsap.quickTo(c, "rotationY", { duration: 0.6, ease: "power3" });
    gsap.set(c, { transformPerspective: 1000 });
    c.addEventListener("pointermove", e => { const r = c.getBoundingClientRect(); rx((0.5 - (e.clientY - r.top) / r.height) * 8); ry(((e.clientX - r.left) / r.width - 0.5) * 8); });
    c.addEventListener("pointerleave", () => { rx(0); ry(0); });
  });
  const tabSentinel = document.createElement("div"); tabSentinel.className = "tab-sentinel"; tabsWrap.before(tabSentinel);
  new IntersectionObserver(([e]) => document.documentElement.classList.toggle("tabs-stuck", !e.isIntersecting && e.boundingClientRect.top < 0)).observe(tabSentinel);

  // reading progress + back to top
  const bar = document.createElement("div"); bar.className = "progress"; document.body.append(bar);
  gsap.to(bar, { scaleX: 1, ease: "none", scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 0.3 } });
  const up = document.createElement("button"); up.className = "to-top"; up.type = "button"; up.setAttribute("aria-label", "Back to the tabs");
  up.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.append(up);
  up.onclick = () => { const t = document.getElementById("tabsWrap"); const a = t.hidden ? document.getElementById("home") : t; scrollTo(a.getBoundingClientRect().top + (lenis ? lenis.scroll : scrollY) - 8); };
  ScrollTrigger.create({ start: () => innerHeight * 1.6, end: "max", onToggle: s => up.classList.toggle("on", s.isActive) });

  addEventListener("load", () => ScrollTrigger.refresh());
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
