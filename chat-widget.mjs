// ZQ Removals accessible, mobile-first website receptionist.
// No API keys, agent URLs or server-side identities are sent to visitors.
(function initZqReceptionist() {
  if (typeof document === "undefined" || document.getElementById("zq-chat-launcher")) return;
  const css = `
  .zq-chat-launcher{position:fixed;bottom:var(--zq-chat-launcher-bottom,24px);margin-bottom:var(--zq-chat-launcher-lift,0px);right:20px;z-index:9998;display:flex;align-items:center;gap:9px;border:2px solid #fff;border-radius:999px;padding:13px 19px;background:#14324f;color:#fff;box-shadow:0 8px 30px #08192955;cursor:pointer;font:700 14px/1.2 system-ui,-apple-system,sans-serif}
  .zq-chat-launcher:hover,.zq-chat-launcher:focus-visible{background:#20577d;outline:3px solid #ffcb57;outline-offset:2px}
  .zq-chat-window{position:fixed;right:20px;bottom:calc(var(--zq-chat-launcher-bottom,24px) + 67px);z-index:10030;width:min(390px,calc(100vw - 24px));height:min(580px,calc(100dvh - var(--zq-chat-launcher-bottom,24px) - 96px));display:flex;flex-direction:column;overflow:hidden;border:1px solid #b4c9d4;border-radius:18px;background:#fff;color:#152839;box-shadow:0 16px 55px #071b2d66;font:400 14px/1.55 system-ui,-apple-system,sans-serif}
  .zq-chat-window[hidden]{display:none!important}
  .zq-chat-head{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 16px;background:#12314d;color:white}
  .zq-chat-head strong{display:block;font-size:16px;color:white}
  .zq-chat-head small{display:block;font-size:12px;color:#d7e9f3}
  .zq-chat-actions{display:flex;align-items:center;gap:4px}
  .zq-chat-iconbtn{display:grid;place-items:center;width:44px;height:44px;border:1px solid #87a0b3;border-radius:8px;background:transparent;color:white;cursor:pointer;font-size:20px}
  .zq-chat-iconbtn:hover,.zq-chat-iconbtn:focus-visible{background:#245373;outline:2px solid #ffcb57}
  .zq-chat-messages{min-height:0;flex:1;overflow-y:auto;overscroll-behavior:contain;padding:16px;background:#f6fafc}
  .zq-chat-bubble{max-width:94%;width:fit-content;margin:0 0 12px;padding:11px 13px;border-radius:13px;background:#fff;border:1px solid #dae4ea;color:#102d43;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55}
  .zq-chat-bubble[data-role="user"]{margin-left:auto;background:#17466a;border-color:#17466a;color:#fff}
  .zq-chat-bubble[data-role="system"]{color:#4b5c6e;background:#eef3f7;font-size:13px}
  .zq-chat-foot{padding:12px;border-top:1px solid #d7e2e9;background:#fff}
  .zq-chat-form{display:flex;align-items:end;gap:8px}
  .zq-chat-input{flex:1;min-width:0;min-height:42px;max-height:130px;resize:vertical;border:1.5px solid #829aae;border-radius:10px;background:#fff;color:#122e46;padding:9px 11px;font:400 14px/1.4 system-ui}
  .zq-chat-input::placeholder{color:#526477;opacity:1}
  .zq-chat-input:focus-visible{outline:3px solid #fbbf24;outline-offset:1px}
  .zq-chat-send{min-height:42px;border:0;border-radius:10px;padding:9px 13px;background:#9d4306;color:#fff;font-weight:800;cursor:pointer}
  .zq-chat-send:disabled{background:#8e959b;cursor:not-allowed}
  .zq-chat-links{display:flex;justify-content:space-between;gap:8px;margin-top:9px}
  .zq-chat-links a{color:#114e81;font-weight:700;font-size:12px;text-decoration:underline;text-underline-offset:2px}
  .zq-chat-privacy{display:block;margin-top:7px;color:#4b6074;font-size:11px;line-height:1.35}
  .zq-chat-status{margin-top:5px;color:#243f52;font-size:12px;min-height:17px}
  .zq-chat-enquiry{position:absolute;inset:60px 0 0;z-index:2;overflow:auto;background:#fff;padding:16px}
  .zq-chat-action-row{align-self:flex-start;margin:2px 0 6px}
  .zq-chat-action{min-height:44px;font-size:14px}
  .zq-chat-enquiry[hidden],.zq-chat-review[hidden],.zq-chat-fields[hidden]{display:none!important}
  .zq-chat-enquiry-bar{position:sticky;top:-16px;z-index:3;display:flex;align-items:center;margin:-16px -16px 12px;padding:10px 16px;background:#fff;border-bottom:1px solid #cadde9}
  .zq-chat-enquiry-bar button{border:1px solid #7896ab;border-radius:9px;background:#ecf3f7;color:#143954;font:700 14px/1.25 system-ui;padding:11px 14px;cursor:pointer}
  .zq-chat-enquiry-bar button:focus-visible{outline:3px solid #fbbf24;outline-offset:2px}
  .zq-chat-enquiry h3{margin:4px 0 8px;font-size:19px;color:#142f45}
  .zq-chat-enquiry p{margin:4px 0 14px;font-size:13px;color:#3a5064}
  .zq-chat-fields{display:grid;gap:10px}
  .zq-chat-field{display:grid;gap:4px;font-size:13px;font-weight:700;color:#243d53}
  .zq-chat-field input,.zq-chat-field select,.zq-chat-field textarea{display:block;width:100%;min-width:0;padding:9px 10px;border:1.5px solid #738da1;border-radius:8px;background:white;color:#102b41;font:400 16px/1.3 system-ui;box-sizing:border-box}
  .zq-chat-field input:focus-visible,.zq-chat-field select:focus-visible,.zq-chat-field textarea:focus-visible{outline:3px solid #ffcb57;outline-offset:1px}
  .zq-chat-enquiry-controls[hidden]{display:none!important}
  .zq-chat-enquiry-controls{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
  .zq-chat-enquiry-controls button,.zq-chat-enquiry-open{border:0;border-radius:9px;padding:10px 12px;background:#123f63;color:#fff;font-weight:700;cursor:pointer}
  .zq-chat-enquiry-controls button:focus-visible,.zq-chat-enquiry-open:focus-visible{outline:3px solid #ffcb57;outline-offset:2px}
  .zq-chat-enquiry-controls [data-chat-enquiry-close],.zq-chat-enquiry-controls [data-chat-enquiry-back]{background:#e5eef4;color:#163a54}
  .zq-chat-enquiry-controls button:disabled{opacity:.55;cursor:wait}
  .zq-chat-review-summary{padding:10px;background:#f2f6f9;border:1px solid #cbdbe5;border-radius:9px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px}
  .zq-chat-consent{display:flex;gap:9px;align-items:start;padding:10px 0;font-size:13px;color:#263f55}
  .zq-chat-consent input{flex:none;width:18px;height:18px}
  .zq-chat-enquiry-feedback{margin-top:8px;font-size:13px;color:#2c465b}
  .zq-chat-honey{position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden}
  .zq-chat-window{position:fixed}
  @media(max-width:680px){
    body.zq-chat-is-open{overflow:hidden!important}
    .zq-chat-launcher{bottom:max(var(--zq-chat-launcher-bottom,24px),calc(16px + env(safe-area-inset-bottom)));right:12px;padding:12px 15px}
    body.zq-chat-is-open .zq-chat-launcher{visibility:hidden;pointer-events:none}
    .zq-chat-window{inset:var(--zq-chat-view-top,0px) 0 auto 0;right:0;bottom:auto;left:0;top:var(--zq-chat-view-top,0px);width:100vw;max-width:100vw;height:var(--zq-chat-view-height,100dvh);max-height:none;border:0;border-radius:0;box-shadow:none}
    .zq-chat-head{flex-shrink:0;padding:calc(12px + env(safe-area-inset-top,0px)) 14px 11px;min-height:68px}
    .zq-chat-head strong{font-size:16px}
    .zq-chat-messages{flex:1 1 auto;min-height:40px;padding:12px}
    .zq-chat-foot{position:relative;z-index:1;flex:0 0 auto;padding:10px 12px max(12px,env(safe-area-inset-bottom,12px));background:#fff;box-shadow:0 -5px 16px #142f451a}
    .zq-chat-form{align-items:stretch;gap:8px}
    .zq-chat-input{font-size:16px!important;line-height:1.35;min-height:52px;height:52px;max-height:104px;resize:none;outline-offset:2px;border:2px solid #466c87;border-radius:12px;box-sizing:border-box;-webkit-appearance:none;appearance:none;opacity:1}
    .zq-chat-send{flex:0 0 72px;min-height:52px;font-size:15px;border-radius:12px}
    .zq-chat-links{align-items:center;gap:8px;flex-wrap:wrap}
    .zq-chat-links a{font-size:12px}
    .zq-chat-enquiry-open{font-size:13px;min-height:38px;padding:8px 11px}
    .zq-chat-privacy{font-size:10px;line-height:1.35}
    .zq-chat-window.zq-chat-keyboard-open .zq-chat-links,.zq-chat-window.zq-chat-keyboard-open .zq-chat-privacy{display:none}
    .zq-chat-window.zq-chat-keyboard-open .zq-chat-foot{padding-bottom:8px}
    .zq-chat-enquiry{inset:var(--zq-chat-header-height,68px) 0 0}
  }
  @media(max-width:680px) and (max-height:560px){
    .zq-chat-privacy{display:none}
    .zq-chat-links{margin-top:6px}
  }
  @media(prefers-reduced-motion:reduce){.zq-chat-launcher,.zq-chat-window{transition:none!important}}
  `;
  const style = document.createElement("style");
  style.id = "zq-chat-style";
  style.textContent = css;
  document.head.appendChild(style);

  const launcher = document.createElement("button");
  launcher.id = "zq-chat-launcher";
  launcher.className = "zq-chat-launcher";
  launcher.type = "button";
  launcher.setAttribute("aria-controls", "zq-chat-window");
  launcher.setAttribute("aria-expanded", "false");
  launcher.innerHTML = '<span aria-hidden="true">✦</span><span>Ask ZQ AI</span>';

  const panel = document.createElement("section");
  panel.id = "zq-chat-window";
  panel.className = "zq-chat-window";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Chat with ZQ Removals receptionist");
  panel.hidden = true;
  panel.innerHTML = `
    <div class="zq-chat-head">
      <div><strong>ZQ AI Receptionist</strong><small>Moving questions &amp; estimated prices</small></div>
      <div class="zq-chat-actions">
        <button type="button" class="zq-chat-iconbtn" data-chat-reset aria-label="Start a new conversation" title="New conversation">↻</button>
        <button type="button" class="zq-chat-iconbtn" data-chat-close aria-label="Close chat">×</button>
      </div>
    </div>
    <div class="zq-chat-messages" role="log" aria-live="polite" aria-relevant="additions text" aria-label="Conversation"></div>
    <div class="zq-chat-enquiry" data-chat-enquiry hidden>
      <div class="zq-chat-enquiry-bar"><button type="button" data-chat-enquiry-top-back>← Back to chat</button></div>
      <h3>Send a moving enquiry</h3>
      <p>Enter your moving details. You'll review everything and give explicit consent before we send your enquiry to ZQ Removals. This does not confirm a booking.</p>
      <form data-chat-enquiry-form>
        <div class="zq-chat-fields" data-chat-fields></div>
        <div class="zq-chat-enquiry-controls" data-chat-fields-actions>
          <button type="submit">Review my details</button>
          <button type="button" data-chat-enquiry-close>Back to chat</button>
        </div>
        <div class="zq-chat-review" data-chat-review hidden>
          <h4>Review your enquiry</h4>
          <div class="zq-chat-review-summary" data-chat-review-summary></div>
          <label class="zq-chat-consent"><input type="checkbox" data-chat-consent><span>I confirm that these details are correct and consent to ZQ Removals receiving my enquiry and contacting me about my move. I understand this is not a booking.</span></label>
          <div class="zq-chat-enquiry-controls">
            <button type="button" data-chat-enquiry-back>Edit details</button>
            <button type="button" data-chat-enquiry-confirm>Confirm &amp; send enquiry</button>
          </div>
        </div>
        <div class="zq-chat-enquiry-feedback" data-chat-enquiry-feedback role="status" aria-live="polite"></div>
      </form>
    </div>
    <div class="zq-chat-foot">
      <form class="zq-chat-form"><label for="zq-chat-message" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Your message</label><textarea id="zq-chat-message" class="zq-chat-input" rows="2" maxlength="1200" required placeholder="Ask about moving, pricing, or packing..."></textarea><button type="submit" class="zq-chat-send">Send</button></form>
      <div class="zq-chat-status" role="status" aria-live="polite"></div>
      <div class="zq-chat-links"><button type="button" class="zq-chat-enquiry-open" data-chat-enquiry-open>Send enquiry</button><a href="/contact-us/#quote-form">Quote form</a><a href="tel:+61433819989">Call us</a></div>
      <small class="zq-chat-privacy">AI estimates aren't bookings. Chat history is retained for up to 24 hours to continue this conversation. Don't enter payment details.</small>
    </div>`;
  document.body.append(launcher, panel);

  // Follow the actual CTA height, including wrapped text and safe-area insets.
  // A fixed phone offset misses the CTA on tablets and at larger text sizes.
  const stickyCta = document.querySelector(".sticky-mobile-cta");
  const consentBanner = document.querySelector("[data-consent-banner]");
  const syncLauncherClearance = () => {
    const rect = stickyCta?.getBoundingClientRect();
    const style = stickyCta ? getComputedStyle(stickyCta) : null;
    const visible = stickyCta?.classList.contains("is-visible") && rect?.height > 0
      && style?.display !== "none";
    // Ignore its entrance transform: class mutations arrive before it finishes.
    const stickyClearance = visible ? Math.max(24, rect.height + (parseFloat(style.bottom) || 0) + 12) : 24;
    // Only the explicitly opened, floating privacy settings need launcher clearance.
    const bannerRect = consentBanner && !consentBanner.hidden && getComputedStyle(consentBanner).position === "fixed"
      ? consentBanner.getBoundingClientRect() : null;
    const bannerClearance = bannerRect?.height > 0 ? window.innerHeight - bannerRect.top + 12 : 24;
    const clearance = Math.max(stickyClearance, bannerClearance);
    document.documentElement.style.setProperty("--zq-chat-launcher-bottom", `${clearance}px`);
  };
  if (stickyCta) {
    new ResizeObserver(syncLauncherClearance).observe(stickyCta);
    new MutationObserver(syncLauncherClearance).observe(stickyCta, { attributes: true, attributeFilter: ["class", "hidden"] });
  }
  if (consentBanner) {
    new ResizeObserver(syncLauncherClearance).observe(consentBanner);
    new MutationObserver(syncLauncherClearance).observe(consentBanner, { attributes: true, attributeFilter: ["hidden"] });
  }
  window.addEventListener("resize", syncLauncherClearance, { passive: true });
  window.addEventListener("pageshow", syncLauncherClearance);
  syncLauncherClearance();

  // Lift the launcher above any quote, call or submit control it would cover. It stays visible and clickable.
  const protectedControls = document.querySelectorAll('main .zqh-actions a, main .zq-v2-button, main a.button, main a.btn, main button[type="submit"]');
  let liftFrame = 0;
  const syncLauncherLift = () => {
    liftFrame = 0;
    const lift = parseFloat(document.documentElement.style.getPropertyValue("--zq-chat-launcher-lift")) || 0;
    const own = launcher.getBoundingClientRect();
    if (!own.height) return;
    // Work from the resting position, so an existing lift does not feed back into the next measurement.
    const restingBottom = window.innerHeight - (parseFloat(getComputedStyle(launcher).bottom) || 0);
    const boxes = [...protectedControls].map((control) => control.getBoundingClientRect())
      .filter((box) => box.height > 0 && box.right > own.left && box.left < own.right)
      .sort((a, b) => b.top - a.top);
    let bottomEdge = restingBottom;
    for (const box of boxes) {
      if (box.bottom > bottomEdge - own.height - 8 && box.top < bottomEdge + 8) bottomEdge = box.top - 10;
    }
    // Never push it off the top of a short screen; rest in place if there is no clear slot.
    const next = bottomEdge - own.height > 96 ? Math.round(restingBottom - bottomEdge) : 0;
    if (next !== lift) document.documentElement.style.setProperty("--zq-chat-launcher-lift", `${next}px`);
  };
  const queueLauncherLift = () => { if (!liftFrame) liftFrame = requestAnimationFrame(syncLauncherLift); };
  window.addEventListener("scroll", queueLauncherLift, { passive: true });
  window.addEventListener("resize", queueLauncherLift, { passive: true });
  window.addEventListener("load", queueLauncherLift);
  // The launcher and the controls both move with transitions, so measure again once they settle.
  document.addEventListener("transitionend", queueLauncherLift, { passive: true });
  document.addEventListener("click", queueLauncherLift, { passive: true });
  new ResizeObserver(queueLauncherLift).observe(document.body);
  queueLauncherLift();
  const messages = panel.querySelector(".zq-chat-messages");
  const input = panel.querySelector(".zq-chat-input");
  const form = panel.querySelector(".zq-chat-form");
  const sendButton = panel.querySelector(".zq-chat-send");
  const status = panel.querySelector(".zq-chat-status");
  const close = panel.querySelector("[data-chat-close]");
  const reset = panel.querySelector("[data-chat-reset]");
  const leadPanel = panel.querySelector("[data-chat-enquiry]");
  const leadForm = panel.querySelector("[data-chat-enquiry-form]");
  const leadFieldsArea = panel.querySelector("[data-chat-fields]");
  const reviewArea = panel.querySelector("[data-chat-review]");
  const reviewSummary = panel.querySelector("[data-chat-review-summary]");
  const leadConsent = panel.querySelector("[data-chat-consent]");
  const leadFeedback = panel.querySelector("[data-chat-enquiry-feedback]");
  const confirmLead = panel.querySelector("[data-chat-enquiry-confirm]");
  const leadFieldsActions = panel.querySelector("[data-chat-fields-actions]");
  let currentLead = null;
  let submissionId = null;
  let leadFinalised = false;
  const leadFields = [
    ["full_name", "Full name", "text", 120],
    ["phone", "Phone number", "tel", 30],
    ["email", "Email address (optional)", "email", 254],
    ["pickup_suburb", "Pickup suburb", "text", 120],
    ["dropoff_suburb", "Delivery suburb", "text", 120],
    ["move_date", "Preferred move date (optional)", "date", 10],
    ["crew_package", "Preferred crew", ["Small truck", "2 men + truck", "3 men + truck", "Not sure"], 120],
    ["move_scope", "Move type", ["Local move", "Interstate move", "Office move", "Other", "Not sure"], 120],
    ["property_type", "Property type", ["House", "Apartment", "Office", "Other"], 120],
    ["move_size", "Move size", ["Studio", "1 bedroom", "2 bedrooms", "3 bedrooms", "4+ bedrooms", "Office", "Not sure"], 120],
    ["pickup_access", "Pickup access, stairs, lifts or parking", "text", 500],
    ["dropoff_access", "Delivery access, stairs, lifts or parking", "text", 500],
    ["packing_required", "Packing assistance", ["Yes", "No", "Not sure"], 120],
    ["move_details", "Furniture, special items and moving details", "textarea", 4000]
  ];
  for (const [key, labelText, type, max] of leadFields) {
    const label = document.createElement("label");
    label.className = "zq-chat-field";
    const caption = document.createElement("span");
    caption.textContent = labelText;
    let control;
    if (Array.isArray(type)) {
      control = document.createElement("select");
      const empty = document.createElement("option");
      empty.value = "";
      empty.textContent = "Please select";
      control.appendChild(empty);
      for (const value of type) {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        control.appendChild(option);
      }
    } else {
      control = document.createElement(type === "textarea" ? "textarea" : "input");
      if (type !== "textarea") control.type = type;
      control.maxLength = max;
      if (type === "textarea") control.rows = 3;
    }
    control.name = key;
    control.required = key !== "move_date" && key !== "email";
    label.append(caption, control);
    leadFieldsArea.appendChild(label);
  }
  leadForm.addEventListener("input", event => {
    if (event.isTrusted && event.target?.name) event.target.dataset.dirty = "1";
  });
  const trap = document.createElement("input");
  trap.name = "botcheck";
  trap.autocomplete = "off";
  trap.tabIndex = -1;
  trap.setAttribute("aria-hidden", "true");
  trap.className = "zq-chat-honey";
  leadFieldsArea.appendChild(trap);
  const openEnquiry = panel.querySelector("[data-chat-enquiry-open]");
  const closeEnquiry = panel.querySelector("[data-chat-enquiry-close]");
  const backEnquiry = panel.querySelector("[data-chat-enquiry-back]");
  const topBackEnquiry = panel.querySelector("[data-chat-enquiry-top-back]");
  const header = panel.querySelector(".zq-chat-head");
  function showLeadPanel(open) {
    leadPanel.hidden = !open;
    messages.inert = open;
    form.closest(".zq-chat-foot").inert = open;
    if (open) {
      leadPanel.scrollTop = 0;
      const first = leadForm.querySelector('input[name="full_name"]');
      first?.focus();
    } else openEnquiry.focus();
  }
  let draftedFor = -1;
  let drafting = false;
  function userTurnCount() {
    return messages.querySelectorAll('.zq-chat-bubble[data-role="user"]').length;
  }
  // The model only suggests values; the customer reviews, edits and consents before anything is sent.
  async function prefillFromChat() {
    const count = userTurnCount();
    if (!count || drafting || draftedFor === count || leadFinalised || !reviewArea.hidden) return;
    drafting = true;
    leadFeedback.textContent = "Preparing your details from the chat…";
    try {
      const response = await fetch("/api/ai-chat/", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "draft" })
      });
      const data = await response.json();
      if (!response.ok || !data.lead || typeof data.lead !== "object") throw new Error("No draft");
      let filled = 0;
      for (const [key] of leadFields) {
        const control = leadForm.elements[key];
        const value = typeof data.lead[key] === "string" ? data.lead[key] : "";
        if (control && value && control.dataset.dirty !== "1") { control.value = value; filled += 1; }
      }
      draftedFor = count;
      leadFeedback.textContent = filled
        ? "We pre-filled " + filled + " detail" + (filled === 1 ? "" : "s") + " from your chat. Please check every field and complete anything missing."
        : "Please enter your moving details below.";
    } catch {
      leadFeedback.textContent = "We couldn't pre-fill your details. Please enter them below.";
    } finally { drafting = false; }
  }
  async function openFromChat() {
    await loadHistory();
    showLeadPanel(true);
    prefillFromChat();
  }
  function showEnquiryPrompt() {
    messages.querySelector("[data-chat-enquiry-prompt]")?.remove();
    if (leadFinalised) return;
    const row = document.createElement("div");
    row.className = "zq-chat-action-row";
    row.dataset.chatEnquiryPrompt = "";
    const action = document.createElement("button");
    action.type = "button";
    action.className = "zq-chat-enquiry-open zq-chat-action";
    action.textContent = "Review & send my enquiry";
    action.addEventListener("click", openFromChat);
    row.appendChild(action);
    messages.appendChild(row);
    messages.scrollTop = messages.scrollHeight;
  }
  openEnquiry.addEventListener("click", openFromChat);
  closeEnquiry.addEventListener("click", () => showLeadPanel(false));
  topBackEnquiry.addEventListener("click", () => showLeadPanel(false));
  backEnquiry.addEventListener("click", () => {
    if (leadFinalised) return;
    reviewArea.hidden = true;
    leadFieldsArea.hidden = false;
    leadFieldsActions.hidden = false;
    leadConsent.checked = false;
    leadFeedback.textContent = "";
    leadPanel.scrollTop = 0;
  });
  leadForm.addEventListener("submit", event => {
    event.preventDefault();
    if (leadFinalised || !leadForm.reportValidity()) return;
    const form = new FormData(leadForm);
    const lead = {};
    for (const [key] of leadFields) {
      const value = String(form.get(key) || "").trim();
      if (value || (key !== "move_date" && key !== "email")) lead[key] = value;
    }
    currentLead = lead;
    if (!submissionId) submissionId = crypto.randomUUID();
    reviewSummary.textContent = leadFields.map(([key,label]) =>
      label + ": " + (lead[key] || "Not specified")).join("\n");
    leadFieldsArea.hidden = true;
    leadFieldsActions.hidden = true;
    reviewArea.hidden = false;
    leadConsent.checked = false;
    leadFeedback.textContent = "Check the details above before approving submission.";
    leadPanel.scrollTop = 0;
    leadConsent.focus();
  });
  confirmLead.addEventListener("click", async () => {
    if (leadFinalised || confirmLead.disabled) return;
    if (!leadConsent.checked || !currentLead || !submissionId) {
      leadFeedback.textContent = "Please tick the consent box to approve sending these exact details.";
      leadConsent.focus();
      return;
    }
    confirmLead.disabled = true;
    backEnquiry.disabled = true;
    leadFeedback.textContent = "Submitting your enquiry securely…";
    try {
      const response = await fetch("/api/ai-chat-submit/", {
        method:"POST",credentials:"same-origin",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({submission_id:submissionId,consent:true,lead:currentLead,botcheck:String(new FormData(leadForm).get("botcheck") || "")})
      });
      const result = await response.json();
      if (response.status === 200 && result.status === "accepted" && result.success === true) {
        leadFinalised = true;
        messages.querySelector("[data-chat-enquiry-prompt]")?.remove();
        if (!result.replayed) {
          import("/analytics.mjs").then(module => module.trackFormSuccess("ai_chat_enquiry", result.submission_id)).catch(() => {});
        }
        const note = result.message + (result.submission_id ? "\nReference: " + result.submission_id : "");
        leadFeedback.textContent = note;
        append("assistant", note);
        showLeadPanel(false);
        return;
      }
      if (result.status === "pending" || result.status === "unknown") {
        leadFinalised = true;
        leadFeedback.textContent = result.message + " Do not submit again.";
        return;
      }
      leadFeedback.textContent = result.message || "Unable to submit. Please use the existing quote form or call 0433 819 989.";
      backEnquiry.disabled = false;
      confirmLead.disabled = false;
    } catch {
      // An unknown network result may mean the provider accepted the enquiry.
      // Do not automatically retry with a new identifier.
      leadFinalised = true;
      leadFeedback.textContent = "Delivery could not be confirmed. Please call 0433 819 989 before attempting another submission.";
    }
  });

  let loaded = false;
  let sending = false;

  function append(role, text) {
    const bubble = document.createElement("div");
    bubble.className = "zq-chat-bubble";
    bubble.dataset.role = role;
    bubble.textContent = text;
    messages.appendChild(bubble);
    messages.scrollTop = messages.scrollHeight;
  }
  function greet() {
    append("assistant", "Hi! I'm the ZQ Removals AI receptionist. I can help with moving questions, packing advice and transparent estimates, and I can gather your details so you can review and send an enquiry to the team. Where are you moving from and to?");
  }
  function setSending(flag) {
    sending = flag;
    input.disabled = flag;
    sendButton.disabled = flag;
    status.textContent = flag ? "ZQ is typing…" : "";
  }
  async function loadHistory() {
    if (loaded) return;
    loaded = true;
    try {
      const response = await fetch("/api/ai-chat/", { credentials: "same-origin", cache: "no-store" });
      if (!response.ok) throw new Error("Chat unavailable");
      const data = await response.json();
      const turns = Array.isArray(data.turns) ? data.turns : [];
      if (!turns.length) greet();
      for (const turn of turns) {
        if ((turn.role === "assistant" || turn.role === "user") && typeof turn.text === "string") append(turn.role, turn.text);
      }
    } catch {
      greet();
      append("system", "Live chat is currently unavailable. You can still request a free quote or call us using the links below.");
    }
  }
  let normalMobileHeight = 0;
  function syncMobileViewport() {
    if (panel.hidden || !window.matchMedia("(max-width:680px)").matches) {
      panel.style.removeProperty("--zq-chat-view-height");
      panel.style.removeProperty("--zq-chat-view-top");
      panel.style.removeProperty("--zq-chat-header-height");
      panel.classList.remove("zq-chat-keyboard-open");
      return;
    }
    const viewport = window.visualViewport;
    const height = Math.max(180, Math.round(viewport?.height || window.innerHeight));
    const top = Math.round(viewport?.offsetTop || 0);
    if (!normalMobileHeight || height > normalMobileHeight) normalMobileHeight = height;
    const keyboardOpen = height < normalMobileHeight - 120;
    panel.style.setProperty("--zq-chat-view-height", height + "px");
    panel.style.setProperty("--zq-chat-view-top", top + "px");
    panel.style.setProperty("--zq-chat-header-height", Math.ceil(header.getBoundingClientRect().height) + "px");
    panel.classList.toggle("zq-chat-keyboard-open", keyboardOpen);
    if (keyboardOpen) messages.scrollTop = messages.scrollHeight;
  }
  window.visualViewport?.addEventListener("resize", syncMobileViewport);
  window.visualViewport?.addEventListener("scroll", syncMobileViewport);
  window.addEventListener("resize", syncMobileViewport);
  input.addEventListener("focus", () => requestAnimationFrame(syncMobileViewport));
  input.addEventListener("blur", () => requestAnimationFrame(syncMobileViewport));
  function toggle(open) {
    panel.hidden = !open;
    document.body.classList.toggle("zq-chat-is-open", open);
    launcher.setAttribute("aria-expanded", String(open));
    launcher.setAttribute("aria-label", open ? "Close ZQ AI chat" : "Open ZQ AI chat");
    if (open) {
      normalMobileHeight = 0;
      syncMobileViewport();
      loadHistory();
      if (window.matchMedia("(max-width:680px)").matches) close.focus();
      else input.focus();
    } else {
      leadPanel.hidden = true;
      messages.inert = false;
      form.closest(".zq-chat-foot").inert = false;
      panel.classList.remove("zq-chat-keyboard-open");
      input.blur();
      syncMobileViewport();
      launcher.focus();
    }
  }
  launcher.addEventListener("click", () => toggle(panel.hidden));
  close.addEventListener("click", () => toggle(false));
  if (typeof window !== "undefined") {
    window.toggleZqChat = (force) => toggle(typeof force === "boolean" ? force : panel.hidden);
  }
  document.addEventListener("keydown", event => {
    if (panel.hidden) return;
    if (event.key === "Escape") toggle(false);
    if (event.key !== "Tab") return;
    const controls = [...panel.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')]
      .filter(element => !element.disabled && element.tabIndex >= 0 && !element.closest('[inert]') && element.getClientRects().length);
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
      event.preventDefault();
      first?.focus();
    }
  });
  reset.addEventListener("click", async () => {
    if (sending) return;
    try {
      const response = await fetch("/api/ai-chat/", { method: "DELETE", credentials: "same-origin" });
      if (!response.ok) throw new Error("Reset failed");
      messages.replaceChildren();
      leadForm.reset();
      leadPanel.hidden = true;
      messages.inert = false;
      form.closest(".zq-chat-foot").inert = false;
      leadFieldsArea.hidden = false;
      leadFieldsActions.hidden = false;
      reviewArea.hidden = true;
      leadConsent.checked = false;
      leadFeedback.textContent = "";
      currentLead = null;
      submissionId = null;
      draftedFor = -1;
      leadForm.querySelectorAll("[data-dirty]").forEach(control => { delete control.dataset.dirty; });
      leadFinalised = false;
      confirmLead.disabled = false;
      backEnquiry.disabled = false;
      greet();
      input.focus();
    } catch { append("system", "Could not start a new conversation. Try again shortly."); }
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (sending) return;
    const message = input.value.trim();
    if (!message) return;
    append("user", message);
    input.value = "";
    setSending(true);
    try {
      const response = await fetch("/api/ai-chat/", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message })
      });
      const data = await response.json();
      if (!response.ok || !data.reply) throw new Error(data.error || "Unable to contact the receptionist");
      append("assistant", data.reply);
      if (data.enquiry_ready === true) showEnquiryPrompt();
    } catch (error) {
      append("system", error.message || "AI chat unavailable. Please use our quote form or call us.");
    } finally { setSending(false); input.focus(); }
  });
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); form.requestSubmit(); }
  });
})();
