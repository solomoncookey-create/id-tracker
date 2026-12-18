/* Capital Tracker: simple country/state map.
   Load this AFTER the main script in index.html:  <script src="map.js"></script>
   - Normal: two blinking markers (sending from / sending to) with an arrow between them.
   - Held: a red blinking "ON HOLD" marker appears in the middle of the line.
   - Admin picks countries from a list; an optional state/region is placed on the map if found. */
(function () {
  const COUNTRIES = {"Nigeria":[9.08,7.4],"Ghana":[5.6,-0.19],"Kenya":[-1.29,36.82],"South Africa":[-25.75,28.23],"Egypt":[30.04,31.24],"Ethiopia":[9.03,38.74],"Morocco":[34.02,-6.84],"Senegal":[14.72,-17.47],"Cameroon":[3.85,11.5],"Tanzania":[-6.79,39.21],
  "United Kingdom":[51.51,-0.13],"Ireland":[53.35,-6.26],"France":[48.86,2.35],"Germany":[52.52,13.4],"Netherlands":[52.37,4.9],"Belgium":[50.85,4.35],"Spain":[40.42,-3.7],"Italy":[41.9,12.5],"Switzerland":[46.95,7.45],"Denmark":[55.68,12.57],"Sweden":[59.33,18.07],"Norway":[59.91,10.75],"Turkey":[39.93,32.86],"Russia":[55.76,37.62],
  "United Arab Emirates":[24.45,54.38],"Saudi Arabia":[24.71,46.68],"Qatar":[25.29,51.53],"India":[28.61,77.21],"Pakistan":[33.68,73.05],"Bangladesh":[23.81,90.41],"China":[39.9,116.41],"Hong Kong":[22.32,114.17],"Japan":[35.68,139.65],"South Korea":[37.57,126.98],"Singapore":[1.35,103.82],"Malaysia":[3.14,101.69],"Thailand":[13.76,100.5],"Vietnam":[21.03,105.85],"Indonesia":[-6.21,106.85],"Philippines":[14.6,120.98],
  "Australia":[-35.28,149.13],"New Zealand":[-41.29,174.78],"United States":[38.91,-77.04],"Canada":[45.42,-75.7],"Mexico":[19.43,-99.13],"Brazil":[-15.79,-47.88],"Argentina":[-34.6,-58.38],"Colombia":[4.71,-74.07],"Chile":[-33.45,-70.67]};

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const countryOptions = () => '<option value="">Choose country</option>' +
    Object.keys(COUNTRIES).sort().map((c) => `<option>${esc(c)}</option>`).join("");

  /* ---- the map on the tracking result ---- */
  window.drawMap = function (p) {
    const el = $("map");
    if (!el || !window.L) return;
    if (map) { map.remove(); map = null; }

    const o = p.origin_lat != null ? [p.origin_lat, p.origin_lng] : null;
    const d = p.dest_lat != null ? [p.dest_lat, p.dest_lng] : null;
    if (!o || !d) { el.outerHTML = '<p class="note">The map is not available for this package.</p>'; return; }

    const hold = holdState(p);
    map = L.map(el, { scrollWheelZoom: false });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      { maxZoom: 18, attribution: "&copy; OpenStreetMap contributors" }).addTo(map);

    const mark = (ll, text, extra) => L.marker(ll, {
      icon: L.divIcon({ className: "pin now" + extra, iconSize: [18, 18] })
    }).addTo(map).bindTooltip(text, { permanent: true, direction: "top", offset: [0, -10] });

    mark(o, "From: " + p.origin, "");
    mark(d, "To: " + p.destination, "");
    L.polyline([o, d], { color: hold ? "#b3261e" : "#0a1f44", weight: 3, dashArray: "8 8", opacity: 0.7 }).addTo(map);

    // the middle of the line, as it looks on the map
    const P = L.Projection.SphericalMercator;
    const a = P.project(L.latLng(o[0], o[1])), b = P.project(L.latLng(d[0], d[1]));
    const mid = P.unproject(L.point((a.x + b.x) / 2, (a.y + b.y) / 2));

    let turn = () => {};
    if (hold) {
      mark(mid, "ON HOLD" + (p.customs_stage ? ": Customs " + p.customs_stage.toLowerCase() : ""), " hold");
    } else {
      L.marker(mid, { icon: L.divIcon({ className: "arrow", html: '<span id="arr">➤</span>', iconSize: [26, 26] }), interactive: false }).addTo(map);
      turn = () => {
        const s = $("arr"); if (!s) return;
        const pa = map.latLngToLayerPoint(o), pb = map.latLngToLayerPoint(d);
        s.style.transform = `rotate(${Math.atan2(pb.y - pa.y, pb.x - pa.x) * 180 / Math.PI}deg)`;
      };
    }
    map.fitBounds([o, d], { padding: [70, 70], maxZoom: 7 });
    map.on("zoomend", turn); turn();
    setTimeout(() => { if (map) { map.invalidateSize(); turn(); } }, 200);
  };

  /* ---- finding a state or region (country is used if the state is not found) ---- */
  async function geoState(state, country) {
    try {
      const r = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(state + ", " + country));
      const j = await r.json();
      if (j[0]) return [+j[0].lat, +j[0].lon];
    } catch (e) { /* fall back to the country */ }
    return null;
  }
  window.locateRoute = async function (f) {
    const os = (f.origin_state || "").trim(), ds = (f.delivery_state || "").trim();
    let o = COUNTRIES[f.origin] || null, d = COUNTRIES[f.delivery_country] || null, warn = "";
    if (os) { const g = await geoState(os, f.origin); await wait(1100); if (g) o = g; else warn += "The starting state was not found, so the country is marked. "; }
    if (ds) { const g = await geoState(ds, f.delivery_country); if (g) d = g; else warn += "The delivery state was not found, so the country is marked. "; }
    return { o, d, warn, origin: os ? os + ", " + f.origin : f.origin, destination: ds ? ds + ", " + f.delivery_country : f.delivery_country };
  };

  /* ---- admin form: countries from a list, optional state ---- */
  try {
    const form = $("pkgForm");
    const lab = (n) => form.querySelector(`[name="${n}"]`).closest("label");
    lab("origin").outerHTML = '<label>Sending from (country)<select name="origin" id="rFrom" required></select></label>';
    lab("destination").outerHTML = '<label>Sending from: state / region (optional, shown on the map)<input name="origin_state" placeholder="e.g. Lagos"></label>';
    lab("delivery_country").outerHTML = '<label>Sending to (country)<select name="delivery_country" id="rTo" required></select></label>';
    lab("delivery_state").outerHTML = '<label>Delivery state / region (shown on the map)<input name="delivery_state" placeholder="e.g. Lagos"></label>';
    $("rFrom").innerHTML = countryOptions();
    $("rTo").innerHTML = countryOptions();

    form.onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      for (const k of ["weight_kg", "quantity", "declared_value"]) f[k] = f[k] === "" ? null : Number(f[k]);
      if (!f.est_delivery) f.est_delivery = null;
      if (!f.carrier) f.carrier = null;

      note("pkgMsg", (f.origin_state || f.delivery_state) ? "Locating the state on the map..." : "");
      const r = await locateRoute(f);
      delete f.origin_state;
      Object.assign(f, {
        origin: r.origin, destination: r.destination,
        origin_lat: r.o ? r.o[0] : null, origin_lng: r.o ? r.o[1] : null,
        dest_lat: r.d ? r.d[0] : null, dest_lng: r.d ? r.d[1] : null
      });

      const { data, error } = await db.from("packages").insert(f).select("tracking_code").single();
      if (error) return note("pkgMsg", error.message, 1);

      note("pkgMsg", r.warn, !!r.warn);
      e.target.reset(); $("rSent").value = today();
      $("regCode").textContent = data.tracking_code;
      lastMsg = `Hello ${f.receiver_name}, your package "${f.name}" has been registered with Capital Tracker.\nTracking ID: ${data.tracking_code}\nTo track it, open ${location.origin} and enter the ID with the sender name: ${f.sender_name}.`;
      $("regDone").hidden = false;
      $("regDone").scrollIntoView({ behavior: "smooth" });
      loadAdmin();
    };
  } catch (err) {
    console.warn("map.js: the registration form was not changed", err);
  }

  /* ---- admin update: no map lookup needed any more ---- */
  try {
    $("updForm").onsubmit = async (e) => {
      e.preventDefault();
      if ($("uCarrier").value !== upCarrier) {
        const r = await db.rpc("set_carrier", { p_package: upd, p_carrier: $("uCarrier").value });
        if (r.error) return note("admMsg", r.error.message, 1);
      }
      const { error } = await db.rpc("add_update", {
        p_package: upd, p_status: $("uStatus").value, p_customs: $("uCustoms").value,
        p_location: $("uLoc").value, p_note: $("uNote").value
      });
      if (error) return note("admMsg", error.message, 1);
      note("admMsg", "Update saved. The customer will see it on the tracking page.");
      $("updCard").hidden = true; $("uLoc").value = $("uNote").value = ""; loadAdmin();
    };
  } catch (err) {
    console.warn("map.js: the update form was not changed", err);
  }
})();
/* Capital Tracker: simple country/state map.
   Load this AFTER the main script in index.html:  <script src="map.js"></script>
   - Normal: two blinking markers (sending from / sending to) with an arrow between them.
   - Held: a red blinking "ON HOLD" marker appears in the middle of the line.
   - Admin picks countries from a list; an optional state/region is placed on the map if found. */
(function () {
  const COUNTRIES = {"Nigeria":[9.08,7.4],"Ghana":[5.6,-0.19],"Kenya":[-1.29,36.82],"South Africa":[-25.75,28.23],"Egypt":[30.04,31.24],"Ethiopia":[9.03,38.74],"Morocco":[34.02,-6.84],"Senegal":[14.72,-17.47],"Cameroon":[3.85,11.5],"Tanzania":[-6.79,39.21],
  "United Kingdom":[51.51,-0.13],"Ireland":[53.35,-6.26],"France":[48.86,2.35],"Germany":[52.52,13.4],"Netherlands":[52.37,4.9],"Belgium":[50.85,4.35],"Spain":[40.42,-3.7],"Italy":[41.9,12.5],"Switzerland":[46.95,7.45],"Denmark":[55.68,12.57],"Sweden":[59.33,18.07],"Norway":[59.91,10.75],"Turkey":[39.93,32.86],"Russia":[55.76,37.62],
  "United Arab Emirates":[24.45,54.38],"Saudi Arabia":[24.71,46.68],"Qatar":[25.29,51.53],"India":[28.61,77.21],"Pakistan":[33.68,73.05],"Bangladesh":[23.81,90.41],"China":[39.9,116.41],"Hong Kong":[22.32,114.17],"Japan":[35.68,139.65],"South Korea":[37.57,126.98],"Singapore":[1.35,103.82],"Malaysia":[3.14,101.69],"Thailand":[13.76,100.5],"Vietnam":[21.03,105.85],"Indonesia":[-6.21,106.85],"Philippines":[14.6,120.98],
  "Australia":[-35.28,149.13],"New Zealand":[-41.29,174.78],"United States":[38.91,-77.04],"Canada":[45.42,-75.7],"Mexico":[19.43,-99.13],"Brazil":[-15.79,-47.88],"Argentina":[-34.6,-58.38],"Colombia":[4.71,-74.07],"Chile":[-33.45,-70.67]};

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const countryOptions = () => '<option value="">Choose country</option>' +
    Object.keys(COUNTRIES).sort().map((c) => `<option>${esc(c)}</option>`).join("");

  /* ---- the map on the tracking result ---- */
  window.drawMap = function (p) {
    const el = $("map");
    if (!el || !window.L) return;
    if (map) { map.remove(); map = null; }

    const o = p.origin_lat != null ? [p.origin_lat, p.origin_lng] : null;
    const d = p.dest_lat != null ? [p.dest_lat, p.dest_lng] : null;
    if (!o || !d) { el.outerHTML = '<p class="note">The map is not available for this package.</p>'; return; }

    const hold = holdState(p);
    map = L.map(el, { scrollWheelZoom: false });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      { maxZoom: 18, attribution: "&copy; OpenStreetMap contributors" }).addTo(map);

    const mark = (ll, text, extra) => L.marker(ll, {
      icon: L.divIcon({ className: "pin now" + extra, iconSize: [18, 18] })
    }).addTo(map).bindTooltip(text, { permanent: true, direction: "top", offset: [0, -10] });

    mark(o, "From: " + p.origin, "");
    mark(d, "To: " + p.destination, "");
    L.polyline([o, d], { color: hold ? "#b3261e" : "#0a1f44", weight: 3, dashArray: "8 8", opacity: 0.7 }).addTo(map);

    // the middle of the line, as it looks on the map
    const P = L.Projection.SphericalMercator;
    const a = P.project(L.latLng(o[0], o[1])), b = P.project(L.latLng(d[0], d[1]));
    const mid = P.unproject(L.point((a.x + b.x) / 2, (a.y + b.y) / 2));

    let turn = () => {};
    if (hold) {
      mark(mid, "ON HOLD" + (p.customs_stage ? ": Customs " + p.customs_stage.toLowerCase() : ""), " hold");
    } else {
      L.marker(mid, { icon: L.divIcon({ className: "arrow", html: '<span id="arr">➤</span>', iconSize: [26, 26] }), interactive: false }).addTo(map);
      turn = () => {
        const s = $("arr"); if (!s) return;
        const pa = map.latLngToLayerPoint(o), pb = map.latLngToLayerPoint(d);
        s.style.transform = `rotate(${Math.atan2(pb.y - pa.y, pb.x - pa.x) * 180 / Math.PI}deg)`;
      };
    }
    map.fitBounds([o, d], { padding: [70, 70], maxZoom: 7 });
    map.on("zoomend", turn); turn();
    setTimeout(() => { if (map) { map.invalidateSize(); turn(); } }, 200);
  };

  /* ---- finding a state or region (country is used if the state is not found) ---- */
  async function geoState(state, country) {
    try {
      const r = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(state + ", " + country));
      const j = await r.json();
      if (j[0]) return [+j[0].lat, +j[0].lon];
    } catch (e) { /* fall back to the country */ }
    return null;
  }
  window.locateRoute = async function (f) {
    const os = (f.origin_state || "").trim(), ds = (f.delivery_state || "").trim();
    let o = COUNTRIES[f.origin] || null, d = COUNTRIES[f.delivery_country] || null, warn = "";
    if (os) { const g = await geoState(os, f.origin); await wait(1100); if (g) o = g; else warn += "The starting state was not found, so the country is marked. "; }
    if (ds) { const g = await geoState(ds, f.delivery_country); if (g) d = g; else warn += "The delivery state was not found, so the country is marked. "; }
    return { o, d, warn, origin: os ? os + ", " + f.origin : f.origin, destination: ds ? ds + ", " + f.delivery_country : f.delivery_country };
  };

  /* ---- admin form: countries from a list, optional state ---- */
  try {
    const form = $("pkgForm");
    const lab = (n) => form.querySelector(`[name="${n}"]`).closest("label");
    lab("origin").outerHTML = '<label>Sending from (country)<select name="origin" id="rFrom" required></select></label>';
    lab("destination").outerHTML = '<label>Sending from: state / region (optional, shown on the map)<input name="origin_state" placeholder="e.g. Lagos"></label>';
    lab("delivery_country").outerHTML = '<label>Sending to (country)<select name="delivery_country" id="rTo" required></select></label>';
    lab("delivery_state").outerHTML = '<label>Delivery state / region (shown on the map)<input name="delivery_state" placeholder="e.g. Lagos"></label>';
    $("rFrom").innerHTML = countryOptions();
    $("rTo").innerHTML = countryOptions();

    form.onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      for (const k of ["weight_kg", "quantity", "declared_value"]) f[k] = f[k] === "" ? null : Number(f[k]);
      if (!f.est_delivery) f.est_delivery = null;
      if (!f.carrier) f.carrier = null;

      note("pkgMsg", (f.origin_state || f.delivery_state) ? "Locating the state on the map..." : "");
      const r = await locateRoute(f);
      delete f.origin_state;
      Object.assign(f, {
        origin: r.origin, destination: r.destination,
        origin_lat: r.o ? r.o[0] : null, origin_lng: r.o ? r.o[1] : null,
        dest_lat: r.d ? r.d[0] : null, dest_lng: r.d ? r.d[1] : null
      });

      const { data, error } = await db.from("packages").insert(f).select("tracking_code").single();
      if (error) return note("pkgMsg", error.message, 1);

      note("pkgMsg", r.warn, !!r.warn);
      e.target.reset(); $("rSent").value = today();
      $("regCode").textContent = data.tracking_code;
      lastMsg = `Hello ${f.receiver_name}, your package "${f.name}" has been registered with Capital Tracker.\nTracking ID: ${data.tracking_code}\nTo track it, open ${location.origin} and enter your tracking ID.`;
      $("regDone").hidden = false;
      $("regDone").scrollIntoView({ behavior: "smooth" });
      loadAdmin();
    };
  } catch (err) {
    console.warn("map.js: the registration form was not changed", err);
  }

  /* ---- admin update: no map lookup needed any more ---- */
  try {
    $("updForm").onsubmit = async (e) => {
      e.preventDefault();
      if ($("uCarrier").value !== upCarrier) {
        const r = await db.rpc("set_carrier", { p_package: upd, p_carrier: $("uCarrier").value });
        if (r.error) return note("admMsg", r.error.message, 1);
      }
      const { error } = await db.rpc("add_update", {
        p_package: upd, p_status: $("uStatus").value, p_customs: $("uCustoms").value,
        p_location: $("uLoc").value, p_note: $("uNote").value
      });
      if (error) return note("admMsg", error.message, 1);
      note("admMsg", "Update saved. The customer will see it on the tracking page.");
      $("updCard").hidden = true; $("uLoc").value = $("uNote").value = ""; loadAdmin();
    };
  } catch (err) {
    console.warn("map.js: the update form was not changed", err);
  }

  /* ---- admin: edit every detail of a package after the ID is created ---- */
  try {
    const rn = document.querySelector("#regDone .note");
    if (rn) rn.textContent = "Send this tracking ID to the customer. The tracking ID is all they need to see the package.";

    const reg = $("pkgForm");
    const card = document.createElement("div");
    card.className = "card"; card.id = "editCard"; card.hidden = true;
    card.innerHTML = '<h2 id="editTitle"></h2><form id="editForm">' +
      reg.innerHTML.replace(/id="r/g, 'id="e').replace("Register package", "Save changes") +
      '<div><button type="button" class="s" id="editCancel">Cancel</button></div></form><p id="editMsg" class="note" hidden></p>';
    $("admRows").closest(".card").before(card);
    $("eFrom").innerHTML = countryOptions();
    $("eTo").innerHTML = countryOptions();
    fillCarriers($("eCarrier"), "Choose carrier");

    let editId = null;
    const ef = $("editForm");
    const splitPlace = (v) => { const s = String(v || ""), k = s.lastIndexOf(", "); return k < 0 ? ["", s] : [s.slice(0, k), s.slice(k + 2)]; };

    async function openEdit(id) {
      const { data: p, error } = await db.from("packages").select("*").eq("id", id).single();
      if (error) return note("admMsg", error.message, 1);
      const [os, oc] = splitPlace(p.origin);
      const v = {
        name: p.name, category: p.category, description: p.description, weight_kg: p.weight_kg, quantity: p.quantity,
        declared_value: p.declared_value, currency: p.currency, sender_name: p.sender_name, receiver_name: p.receiver_name,
        receiver_email: p.receiver_email, receiver_phone: p.receiver_phone, origin: oc, origin_state: os,
        delivery_country: p.delivery_country, delivery_state: p.delivery_state, sent_date: p.sent_date,
        delivery_house: p.delivery_house, delivery_street: p.delivery_street, delivery_city: p.delivery_city,
        delivery_postcode: p.delivery_postcode, carrier: p.carrier, est_delivery: p.est_delivery
      };
      for (const [k, val] of Object.entries(v)) { const el = ef.elements.namedItem(k); if (el) el.value = val == null ? "" : val; }
      editId = id;
      $("editTitle").textContent = "Edit details: " + p.tracking_code;
      note("editMsg", "");
      card.hidden = false;
      card.scrollIntoView({ behavior: "smooth" });
    }

    ef.onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(ef));
      for (const k of ["weight_kg", "quantity", "declared_value"]) f[k] = f[k] === "" ? null : Number(f[k]);
      if (!f.est_delivery) f.est_delivery = null;
      if (!f.carrier) f.carrier = null;
      note("editMsg", "Saving...");
      const r = await locateRoute(f);
      delete f.origin_state;
      Object.assign(f, {
        origin: r.origin, destination: r.destination,
        origin_lat: r.o ? r.o[0] : null, origin_lng: r.o ? r.o[1] : null,
        dest_lat: r.d ? r.d[0] : null, dest_lng: r.d ? r.d[1] : null
      });
      const { error } = await db.from("packages").update(f).eq("id", editId);
      if (error) return note("editMsg", error.message, 1);
      note("editMsg", "Saved. The customer now sees the new details. " + r.warn, !!r.warn);
      loadAdmin();
    };
    $("editCancel").onclick = () => { card.hidden = true; };
    $("admRows").addEventListener("click", (e) => { const b = e.target.closest("[data-edit]"); if (b) openEdit(b.dataset.edit); });

    window.loadAdmin = async function () {
      const { data, error } = await db.from("packages")
        .select("id,tracking_code,name,sender_name,origin,destination,status,carrier").order("created_at", { ascending: false });
      if (error) return note("admMsg", error.message, 1);
      $("admRows").innerHTML = (data || []).map((p) => `<tr><td><b>${esc(p.tracking_code)}</b></td><td>${esc(p.name)}</td><td>${esc(p.sender_name)}</td><td>${esc(p.origin)} → ${esc(p.destination)}</td><td>${esc(p.carrier || "-")}</td><td>${esc(p.status)}</td>
        <td><button class="s" data-id="${esc(p.id)}" data-t="${esc(p.tracking_code + " · " + p.name)}" data-c="${esc(p.carrier || "")}">Update</button>
        <button class="s" data-edit="${esc(p.id)}">Edit details</button></td></tr>`).join("") || '<tr><td colspan="7">No packages yet.</td></tr>';
    };
  } catch (err) {
    console.warn("map.js: the edit feature was not added", err);
  }
})();