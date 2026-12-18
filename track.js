/* Capital Tracker: cleaner tracking page, bigger logo, more reviews.
   Load this AFTER map.js:  <script src="map.js"></script><script src="track.js"></script> */
(function () {
  /* ---------- style for the new parts ---------- */
  const css = document.createElement("style");
  css.textContent = `
  header .brand img{width:50px!important;height:50px!important;border-radius:50%;box-shadow:0 0 0 2px #ffffff40}
  .track-hero{min-height:400px}.track-hero .page-hero-inner{padding:60px 24px 140px}
  .hero-logo{width:112px;height:112px;border-radius:50%;background:#fff;box-shadow:0 0 0 5px #fff,0 16px 36px #0008;margin-bottom:20px;display:block}
  .res-head{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding-bottom:16px;border-bottom:1px solid var(--ln)}
  .res-brand{display:flex;align-items:center;gap:14px}.res-brand img{width:68px;height:68px;border-radius:50%;box-shadow:0 0 0 3px #e6edf7}
  .res-brand .code{margin:0;font-size:22px;padding:6px 12px}.res-brand small{display:block;text-transform:uppercase;letter-spacing:.08em;font-size:11px}
  .kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:18px 0}
  .kpi{background:#f5f8fc;border:1px solid var(--ln);border-radius:12px;padding:14px}
  .kpi small{display:block;text-transform:uppercase;letter-spacing:.06em;font-size:11px}.kpi b{font-size:18px;color:var(--d)}
  .info-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:8px 0 22px}
  .info{border:1px solid var(--ln);border-radius:14px;padding:16px;background:#fff}
  .info h4{margin:0 0 8px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#a67a12}.info p{margin:0 0 4px;color:#33475f}
  .res-about{display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:center}
  .res-about img{width:100%;height:300px;object-fit:cover;border-radius:16px}
  .res-about p{color:#455a73}
  .rev-where{color:var(--mut);font-size:13px}
  .search{grid-template-columns:1fr auto!important}
  @media(max-width:760px){.search{grid-template-columns:1fr!important}.kpis,.info-grid,.res-about{grid-template-columns:1fr}.res-about img{height:220px}.track-hero{min-height:360px}}`;
  document.head.appendChild(css);

  const logoSrc = () => { const i = document.querySelector("header .brand img"); return i ? i.src : ""; };

  /* ---------- hero in the same style as the Home page ---------- */
  const hero = document.querySelector("#track .hero");
  if (hero) {
    hero.outerHTML = `<div class="page-hero track-hero" style="background:linear-gradient(90deg,rgba(5,20,45,.93),rgba(5,20,45,.55)),url('https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=2000&q=85') center/cover">
      <div class="page-hero-inner"><img class="hero-logo" src="${logoSrc()}" alt="Capital Tracker logo">
      <span class="eyebrow-light">Shipment tracking</span><h1>Know exactly where your shipment is.</h1>
      <p>Enter your tracking ID to see every step, from dispatch through customs to delivery.</p></div></div>`;
  }

  /* the tracking ID is all a customer needs */
  const nameLabel = $("tName") && $("tName").closest("label");
  if (nameLabel) nameLabel.remove();
  const goBtn = document.querySelector("#trackForm button");
  if (goBtn) goBtn.textContent = "Track shipment";
  const tile = [...document.querySelectorAll("#track .feats div")].find((d) => d.textContent.includes("Secure lookup"));
  if (tile && tile.querySelector("span")) tile.querySelector("span").textContent = "Every shipment has its own private tracking ID.";

  /* ---------- customer reviews (sample content) ---------- */
  const U = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=160&q=80`;
  const TRACK_REVIEWS = [
    { n: "Emily Carter", r: "Online retailer", w: "Austin, USA", p: U("1534528741775-53994a69daeb"), t: "Clear status at every stage. I could check my shipment and see exactly where customs stood without calling anyone." },
    { n: "Michael Johnson", r: "Importer", w: "Chicago, USA", p: U("1500648767791-00dcc994a43e"), t: "The tracking page is simple and professional. The delivery details and history made it easy to plan around arrival." },
    { n: "Jessica Miller", r: "Boutique owner", w: "Denver, USA", p: U("1573496359142-b8d87734a5a2"), t: "Printing the waybill with the QR code saved my team a lot of time when the goods arrived." },
    { n: "Oliver Bennett", r: "Distributor", w: "Manchester, UK", p: U("1506794778202-cad84cf45f1d"), t: "Straightforward updates and a clear timeline. I always knew which stage my goods had reached." },
    { n: "Charlotte Hughes", r: "E-commerce manager", w: "London, UK", p: U("1531123897727-8f129e1688ce"), t: "I shared the tracking ID with my customer and they followed the shipment themselves. It cut down our enquiries." },
    { n: "Harry Thompson", r: "Small business owner", w: "Bristol, UK", p: U("1472099645785-5658abf4ff4e"), t: "When my shipment was held for inspection the page showed it clearly, so there were no surprises." },
    { n: "Giulia Romano", r: "Fashion buyer", w: "Milan, Italy", p: U("1544005313-94ddf0286df2"), t: "Easy to read and well organised. The route and the milestones are clear from the first look." },
    { n: "Marco Bianchi", r: "Importer", w: "Rome, Italy", p: U("1507003211169-0a1dd7228f2d"), t: "Reliable information about customs clearance. I could tell my clients exactly what stage the shipment was in." },
    { n: "Francesca Rossi", r: "Boutique owner", w: "Florence, Italy", p: U("1438761681033-6461ffad8d80"), t: "The delivery details and the shipment history were all in one place. Very convenient." }
  ];
  /* If a portrait does not load, show the person's initials instead of a broken picture. */
  const initials = (n) => n.split(" ").map((w) => w[0]).join("").slice(0, 2);
  const fallback = (n) => "data:image/svg+xml," + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112"><rect width="112" height="112" rx="56" fill="#1c4fa3"/><text x="56" y="68" text-anchor="middle" font-family="Arial" font-size="40" font-weight="700" fill="#fff">${initials(n)}</text></svg>`);

  const aboutAndReviews = () => `
    <section class="card"><div class="res-about"><div>
      <span class="eyebrow-light" style="color:#a67a12">About Capital Tracker</span>
      <h2 style="color:var(--d);margin:8px 0 10px">A clearer view of every shipment</h2>
      ${ABOUT.text.map((t) => `<p>${esc(t)}</p>`).join("")}</div>
      <img loading="lazy" src="https://images.unsplash.com/photo-1565891741441-64926e441838?auto=format&fit=crop&w=1200&q=85" alt="Logistics team coordinating freight shipments"></div>
      <div class="value-grid">${ABOUT.points.map(([a, b]) => `<article><b>${esc(a)}</b><span>${esc(b)}</span></article>`).join("")}</div>
      <p class="chips">${Object.values(CARRIERS).flat().map((c) => `<span>${esc(c)}</span>`).join("")}</p>
      <small>Carrier names belong to their respective owners.</small></section>
    <section class="card" style="background:#eaf0f7"><div class="section-title"><span class="eyebrow-light">Customer experiences</span><h2>What our customers say</h2></div>
      <div class="reviews">${TRACK_REVIEWS.map((r) => `<figure class="rev">
        <img class="review-avatar" loading="lazy" src="${esc(r.p)}" alt="Portrait of ${esc(r.n)}" onerror="this.onerror=null;this.src='${fallback(r.n)}'">
        <div class="stars" aria-label="5 stars">★★★★★</div><blockquote>“${esc(r.t)}”</blockquote>
        <figcaption><b>${esc(r.n)}</b><small>${esc(r.r)}</small><span class="rev-where">${esc(r.w)}</span></figcaption></figure>`).join("")}</div>
      <p class="review-note">The names, portraits and review text above are sample content for the design. Replace them with genuine reviews and approved customer photos before using them as testimonials.</p></section>`;

  /* ---------- the result page ---------- */
  window.render = function (p) {
    const i = MAIN.indexOf(p.status), bad = i < 0, last = p.events[0], a = p.address || {};
    const day = (x) => x ? new Date(x + "T00:00:00").toLocaleDateString(undefined, { dateStyle: "long" }) : "-";
    const addr = [[a.house, a.street].filter(Boolean).join(" "), a.city, [a.state, a.postcode].filter(Boolean).join(" "), a.country].filter(Boolean).join(", ") || "-";
    const steps = MAIN.map((s, k) => `<li class="${!bad && k < i ? "done" : ""}${!bad && k === i ? " now" : ""}">${s}</li>`).join("");
    const ev = p.events.map((e, k) => `<li class="${k === 0 ? "new" : ""}"><b>${esc(e.status)}</b>${e.customs ? " · Customs: " + esc(e.customs) : ""}<br><small>${esc(e.location || "")} · ${when(e.at)}</small>${e.note ? "<br>" + esc(e.note) : ""}</li>`).join("");
    const loc = last ? `<div class="live"><span class="dot"></span><div><b>Current location: ${esc(last.location || "Not updated yet")}</b><small>Updated ${when(last.at)}</small></div></div>` : "";
    const hold = holdState(p) ? `<div class="holdbar">ON HOLD: ${esc(p.customs_stage ? "Customs " + p.customs_stage.toLowerCase() : p.status)}${last && last.location ? " at " + esc(last.location) : ""}. Movement will resume once this is cleared.</div>` : "";

    return `<div class="card">
      <div class="res-head"><div class="res-brand"><img src="${logoSrc()}" alt="Capital Tracker logo"><div><small>Tracking ID</small><div class="code">${esc(p.code)}</div></div></div>
        <button class="s" type="button" onclick="printWaybill()">Print waybill</button></div>
      <div class="kpis">
        <div class="kpi"><small>Status</small><b><span class="badge${bad ? " red" : ""}">${esc(p.status)}</span></b>${p.customs_stage ? `<br><small>Customs: ${esc(p.customs_stage)}</small>` : ""}</div>
        <div class="kpi"><small>Carrier</small><b>${esc(p.carrier || "To be assigned")}</b></div>
        <div class="kpi"><small>Estimated delivery</small><b>${esc(day(p.est_delivery))}</b></div></div>
      ${loc}${hold}
      <ol class="steps">${steps}</ol><div id="map" class="map"></div>
      <div class="info-grid">
        <div class="info"><h4>Sender</h4><p><b>${esc(p.sender)}</b></p><p>Sent on ${esc(day(p.sent_date))}</p><p>From: ${esc(p.origin)}</p></div>
        <div class="info"><h4>Receiver</h4><p><b>${esc(p.receiver)}</b></p><p>Email: ${esc(p.receiver_email || "-")}</p><p>Phone: ${esc(p.receiver_phone || "-")}</p><p>State: ${esc(a.state || "-")}</p><p>Country: ${esc(a.country || "-")}</p></div>
        <div class="info"><h4>Shipment</h4><p><b>${esc(p.name)}</b></p><p>${esc(p.category || "-")} · ${esc(p.quantity)} item(s)</p><p>${esc(p.weight_kg)} kg</p></div></div>
      <h3>History</h3><ul class="tl">${ev}</ul></div>` + aboutAndReviews();
  };

  /* ---------- search with the tracking ID only ---------- */
  $("trackForm").onsubmit = async (e) => {
    e.preventDefault();
    note("trackMsg", "Searching...");
    $("result").innerHTML = "";
    const { data, error } = await db.rpc("track_by_id", { p_code: $("tCode").value });
    if (error) return note("trackMsg", error.message, 1);
    if (!data) return note("trackMsg", "No shipment matches that tracking ID. Check it and try again.", 1);
    note("trackMsg", "");
    lastPkg = data;
    $("result").innerHTML = render(data);
    drawMap(data);
    $("result").scrollIntoView({ behavior: "smooth" });
  };
  // a scanned QR code or shared link opens the tracking page and searches straight away
  if ($("tCode").value) { show("track"); $("trackForm").onsubmit({ preventDefault() {} }); }
})();