(() => {
  "use strict";

  const STORAGE_KEY = "draw-steel-negotiation-ledger-v1";
  const THEME_STORAGE_KEY = "draw-steel-negotiation-theme";
  const CAMPAIGNS_STORAGE_KEY = "draw-steel-campaigns-v1";
  const ALL_TOOL_STORAGE_KEYS = [
    "draw-steel-encounter-ledger-v1",
    "draw-steel-negotiation-ledger-v1",
    "draw-steel-respite-clocks-v1"
  ];
  const DEFAULT_CAMPAIGN_ID = "default";
  const DEFAULT_CAMPAIGN_NAME = "Default Campaign";

  const CONCEPTS = [
    { id: "benevolence", name: "Benevolence", hint: "Sharing or helping people they care about" },
    { id: "discovery", name: "Discovery", hint: "New lore, places, experiments, or artifacts" },
    { id: "freedom", name: "Freedom", hint: "Independence from authority or control" },
    { id: "greed", name: "Greed", hint: "Wealth, coin, resources, or material gain" },
    { id: "higher_authority", name: "Higher Authority", hint: "Loyalty to a ruler, god, org, or mentor" },
    { id: "justice", name: "Justice", hint: "Rewarding the righteous, punishing the wicked" },
    { id: "legacy", name: "Legacy", hint: "Fame, reputation, and lasting acclaim" },
    { id: "peace", name: "Peace", hint: "Calm, stability, and being left alone" },
    { id: "power", name: "Power", hint: "Increasing or protecting authority and influence" },
    { id: "protection", name: "Protection", hint: "Keeping specific people, land, or charges safe" },
    { id: "revelry", name: "Revelry", hint: "Fun, socializing, thrills, or pleasure" },
    { id: "vengeance", name: "Vengeance", hint: "Payback against someone who wronged them" }
  ];

  const CONCEPT_BY_ID = Object.fromEntries(CONCEPTS.map((c) => [c.id, c]));

  const ATTITUDES = [
    { name: "Hostile", interest: 1, patience: 2 },
    { name: "Suspicious", interest: 2, patience: 2 },
    { name: "Neutral", interest: 2, patience: 3 },
    { name: "Open", interest: 3, patience: 3 },
    { name: "Friendly", interest: 3, patience: 4 },
    { name: "Trusting", interest: 3, patience: 5 }
  ];

  const DEFAULT_OFFERS = {
    5: {
      tag: 'Interest 5 — "Yes, and…"',
      text: "The NPC gives everything asked for and sweetens the deal (waiving payments/services or adding a bonus). Final offer — negotiation ends."
    },
    4: {
      tag: 'Interest 4 — "Yes."',
      text: "The NPC gives everything asked for on the exact terms the heroes offered, with no extra sweetener."
    },
    3: {
      tag: 'Interest 3 — "Yes, but…"',
      text: "The NPC agrees to what the heroes want in exchange for what they offered, then asks for a little extra (a favor or payment)."
    },
    2: {
      tag: 'Interest 2 — "No, but…"',
      text: "The NPC can't give the heroes what they want, but offers smaller, less impactful goods, info, or services instead."
    },
    1: {
      tag: 'Interest 1 — "No."',
      text: "Outright rejection with no counteroffer. If Patience remains, the NPC presses the heroes for a better argument."
    },
    0: {
      tag: 'Interest 0 — "No, and…"',
      text: "The NPC refuses to deal, ends the negotiation immediately, and seeks to harm or hinder the heroes."
    }
  };

  const PRESETS_BASE_DIR = "presets/";
  const PRESETS_MANIFEST = "presets/index.json";

  let presetState = {
    status: "loading", // "loading" | "ready" | "error"
    isFileProtocolError: false,
    warnings: [],
    packs: [] // [{ id, title, file, presets: [...] }]
  };

  function titleFromFilename(filename) {
    const base = String(filename || "Presets")
      .split("/")
      .pop()
      .replace(/\.json$/i, "");
    return base
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
      .trim() || "Presets";
  }

  function parseManifestEntries(data) {
    const rawList = Array.isArray(data)
      ? data
      : (Array.isArray(data?.files) ? data.files : (Array.isArray(data?.presets) ? data.presets : null));
    if (!rawList) return [];
    return rawList
      .map((entry) => {
        if (typeof entry === "string") {
          const file = entry.trim();
          return file ? { file, titleOverride: "" } : null;
        }
        if (entry && typeof entry === "object" && typeof entry.file === "string" && entry.file.trim()) {
          return {
            file: entry.file.trim(),
            titleOverride: typeof entry.title === "string" ? entry.title.trim() : ""
          };
        }
        return null;
      })
      .filter(Boolean);
  }

  function parsePresetPack(data, fallbackTitle, file) {
    let presets = null;
    let title = fallbackTitle;
    if (Array.isArray(data)) {
      presets = data;
    } else if (data && typeof data === "object") {
      if (typeof data.title === "string" && data.title.trim()) {
        title = data.title.trim();
      }
      if (Array.isArray(data.presets)) {
        presets = data.presets;
      } else if (Array.isArray(data.negotiations)) {
        presets = data.negotiations;
      } else if (typeof data.name === "string") {
        presets = [data];
      }
    }
    if (!presets) {
      throw new Error(`Invalid preset format in ${file}`);
    }
    return {
      id: file,
      file,
      title,
      presets: presets.filter((item) => item && typeof item === "object")
    };
  }

  function resolvePresetUrl(file) {
    if (/^(https?:\/\/|\/|\.\.?\/)/i.test(file)) return file;
    if (file.startsWith(PRESETS_BASE_DIR)) return file;
    return PRESETS_BASE_DIR + file;
  }

  function presetRelativePath(file) {
    let p = String(file || "").trim().replace(/^\.\//, "");
    if (p.startsWith(PRESETS_BASE_DIR)) p = p.slice(PRESETS_BASE_DIR.length);
    return p;
  }

  function formatPresetTooltip(name, file) {
    const rel = presetRelativePath(file);
    return rel ? `${name}\n${rel}` : name;
  }

  async function loadPresetsFromDirectory(showFeedback = false) {
    presetState.status = "loading";
    presetState.isFileProtocolError = false;
    presetState.warnings = [];
    renderSidebar();

    try {
      if (typeof fetch !== "function") {
        throw new Error("fetch unavailable");
      }
      const manifestResp = await fetch(PRESETS_MANIFEST, { cache: "no-store" });
      if (!manifestResp.ok) {
        throw new Error(`HTTP ${manifestResp.status} loading ${PRESETS_MANIFEST}`);
      }
      const manifestData = await manifestResp.json();
      const entries = parseManifestEntries(manifestData);

      const results = await Promise.allSettled(
        entries.map(async (entry) => {
          const url = resolvePresetUrl(entry.file);
          const resp = await fetch(url, { cache: "no-store" });
          if (!resp.ok) {
            throw new Error(`HTTP ${resp.status} loading ${url}`);
          }
          const json = await resp.json();
          const pack = parsePresetPack(json, entry.titleOverride || titleFromFilename(entry.file), entry.file);
          if (entry.titleOverride) pack.title = entry.titleOverride;
          return pack;
        })
      );

      const loadedPacks = [];
      const warnings = [];
      results.forEach((res, idx) => {
        if (res.status === "fulfilled") {
          loadedPacks.push(res.value);
        } else {
          warnings.push(`Could not load ${entries[idx].file}`);
        }
      });

      presetState.packs = loadedPacks;
      presetState.warnings = warnings;
      presetState.status = "ready";
      render();
      if (showFeedback) {
        const total = loadedPacks.reduce((acc, p) => acc + p.presets.length, 0);
        showToast(`Scanned ${loadedPacks.length} preset file(s) (${total} NPCs)`);
      }
    } catch (err) {
      presetState.status = "error";
      presetState.isFileProtocolError = window.location?.protocol === "file:";
      presetState.warnings = [];
      render();
      if (showFeedback) {
        showToast("Could not scan presets/index.json");
      }
    }
  }

  function loadPresetFilesFromPicker(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    let loadedCount = 0;
    let remaining = files.length;

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const json = JSON.parse(String(reader.result));
          // Ignore if user selected index.json alongside preset files
          if (file.name.toLowerCase() === "index.json" && Array.isArray(json) && json.every((x) => typeof x === "string")) {
            return;
          }
          const pack = parsePresetPack(json, titleFromFilename(file.name), file.name);
          const existingIdx = presetState.packs.findIndex((p) => p.file === pack.file);
          if (existingIdx >= 0) presetState.packs[existingIdx] = pack;
          else presetState.packs.push(pack);
          presetState.status = "ready";
          loadedCount += 1;
        } catch (err) {
          presetState.warnings.push(`Invalid JSON: ${file.name}`);
        } finally {
          remaining -= 1;
          if (remaining === 0) {
            render();
            if (loadedCount > 0) {
              showToast(`Loaded ${loadedCount} preset pack(s)`);
            } else {
              showToast("No valid preset JSON files found");
            }
          }
        }
      };
      reader.readAsText(file);
    });
  }

  // =========================================================================
  // Utilities & State Management
  // =========================================================================

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "neg-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function createFreshRun(initialInterest, initialPatience, languageBonus = 0) {
    return {
      interest: clamp(Number(initialInterest) || 2, 0, 5),
      patience: clamp((Number(initialPatience) || 3) + languageBonus, 0, 5),
      languageBonus,
      usedMotivations: [],
      revealedTraits: [],
      canReadNpc: true,
      log: [],
      undoStack: []
    };
  }

  function createNegotiation(template = {}) {
    const initInt = clamp(Number(template.initialInterest ?? 2), 1, 5);
    const initPat = clamp(Number(template.initialPatience ?? 3), 1, 5);
    return {
      id: uid(),
      name: template.name || "Untitled NPC",
      folder: String(template.folder || template.group || "").trim(),
      subtitle: template.subtitle || "",
      nativeLanguage: template.nativeLanguage || "",
      impression: clamp(Number(template.impression ?? 2), 1, 12),
      initialInterest: initInt,
      initialPatience: initPat,
      motivations: (template.motivations || []).map((m) => ({ id: m.id, note: m.note || "" })),
      pitfalls: (template.pitfalls || []).map((p) => ({ id: p.id, note: p.note || "" })),
      notes: template.notes || "",
      customOffers: {
        5: template.customOffers?.[5] || "",
        4: template.customOffers?.[4] || "",
        3: template.customOffers?.[3] || "",
        2: template.customOffers?.[2] || "",
        1: template.customOffers?.[1] || "",
        0: template.customOffers?.[0] || ""
      },
      run: createFreshRun(initInt, initPat, 0)
    };
  }

  function normalizeNegotiation(raw) {
    const neg = createNegotiation(raw);
    neg.id = raw.id || neg.id;
    if (raw.run) {
      neg.run = {
        interest: clamp(Number(raw.run.interest ?? neg.initialInterest), 0, 5),
        patience: clamp(Number(raw.run.patience ?? neg.initialPatience), 0, 5),
        languageBonus: clamp(Number(raw.run.languageBonus ?? 0), 0, 2),
        usedMotivations: Array.isArray(raw.run.usedMotivations) ? raw.run.usedMotivations : [],
        revealedTraits: Array.isArray(raw.run.revealedTraits) ? raw.run.revealedTraits : [],
        canReadNpc: raw.run.canReadNpc !== false,
        log: Array.isArray(raw.run.log) ? raw.run.log : [],
        undoStack: Array.isArray(raw.run.undoStack) ? raw.run.undoStack.slice(-25) : []
      };
    }
    return neg;
  }

  function storageKeyForCampaign(baseKey, campaignId) {
    return !campaignId || campaignId === DEFAULT_CAMPAIGN_ID
      ? baseKey
      : `${baseKey}::${campaignId}`;
  }

  function newCampaignId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return `cmp-${window.crypto.randomUUID()}`;
    }
    return `cmp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function slugifyFilename(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40);
  }

  function loadCampaignRegistry() {
    try {
      const raw = localStorage.getItem(CAMPAIGNS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.campaigns) && parsed.campaigns.length > 0) {
          const seen = new Set();
          const campaigns = [];
          parsed.campaigns.forEach((c) => {
            if (!c || typeof c !== "object") return;
            const id = String(c.id || "").trim();
            const name = String(c.name || "").trim() || "Untitled Campaign";
            if (id && !seen.has(id)) {
              seen.add(id);
              campaigns.push({ id, name });
            }
          });
          if (campaigns.length > 0) {
            const activeId = campaigns.some((c) => c.id === parsed.activeId)
              ? parsed.activeId
              : campaigns[0].id;
            return { activeId, campaigns };
          }
        }
      }
    } catch (err) {}
    const initial = {
      activeId: DEFAULT_CAMPAIGN_ID,
      campaigns: [{ id: DEFAULT_CAMPAIGN_ID, name: DEFAULT_CAMPAIGN_NAME }]
    };
    try {
      localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(initial));
    } catch (err) {}
    return initial;
  }

  let campaignRegistry = loadCampaignRegistry();

  function saveCampaignRegistry() {
    try {
      localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(campaignRegistry));
    } catch (err) {
      showToast("Warning: localStorage save failed.");
    }
  }

  function getActiveCampaign() {
    return (
      campaignRegistry.campaigns.find((c) => c.id === campaignRegistry.activeId) ||
      campaignRegistry.campaigns[0]
    );
  }

  function summarizeCampaignData(campaignId) {
    const parts = [];
    try {
      const rawEnc = localStorage.getItem(storageKeyForCampaign(ALL_TOOL_STORAGE_KEYS[0], campaignId));
      if (rawEnc) {
        const d = JSON.parse(rawEnc);
        const eCount = Array.isArray(d?.encounters) ? d.encounters.length : 0;
        const pCount = Array.isArray(d?.party) ? d.party.length : 0;
        if (eCount) parts.push(`${eCount} encounter${eCount === 1 ? "" : "s"}`);
        if (pCount) parts.push(`${pCount} hero${pCount === 1 ? "" : "es"}`);
      }
    } catch (err) {}
    try {
      const rawNeg = localStorage.getItem(storageKeyForCampaign(ALL_TOOL_STORAGE_KEYS[1], campaignId));
      if (rawNeg) {
        const d = JSON.parse(rawNeg);
        const nCount = Array.isArray(d?.negotiations) ? d.negotiations.length : 0;
        if (nCount) parts.push(`${nCount} negotiation${nCount === 1 ? "" : "s"}`);
      }
    } catch (err) {}
    try {
      const rawClk = localStorage.getItem(storageKeyForCampaign(ALL_TOOL_STORAGE_KEYS[2], campaignId));
      if (rawClk) {
        const d = JSON.parse(rawClk);
        const cCount = Array.isArray(d?.clocks) ? d.clocks.length : 0;
        if (cCount) parts.push(`${cCount} clock${cCount === 1 ? "" : "s"}`);
      }
    } catch (err) {}
    return parts.length ? parts.join(" · ") : "Empty";
  }

  let state = loadState();
  // Ephemeral UI state (not persisted)
  let ui = {
    selectedTarget: null, // conceptId | "__generic__" | "__read__"
    caughtInLie: false,
    isRepeatGeneric: false,
    pendingRevealRead: false, // after applying Read 17+, let DM pick which trait to mark revealed
    editDraft: null,
    renamingCampaignId: null
  };

  function loadState(campaignId = campaignRegistry.activeId) {
    try {
      const raw = localStorage.getItem(storageKeyForCampaign(STORAGE_KEY, campaignId));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.negotiations)) {
          const list = parsed.negotiations.map(normalizeNegotiation);
          const activeId = list.some((n) => n.id === parsed.activeId)
            ? parsed.activeId
            : (list[0]?.id || null);
          return {
            activeId,
            mode: parsed.mode === "edit" ? "edit" : "run",
            openSavedGroups: Array.isArray(parsed.openSavedGroups)
              ? parsed.openSavedGroups.filter((x) => typeof x === "string")
              : [],
            negotiations: list
          };
        }
      }
    } catch (err) {
      console.warn("Could not read saved negotiations:", err);
    }
    return {
      activeId: null,
      mode: "run",
      openSavedGroups: [],
      negotiations: []
    };
  }

  function saveState() {
    try {
      localStorage.setItem(
        storageKeyForCampaign(STORAGE_KEY, campaignRegistry.activeId),
        JSON.stringify(state)
      );
    } catch (err) {
      console.warn("Could not save to localStorage:", err);
      showToast("Warning: localStorage save failed.");
    }
  }

  function resetUiForCampaignSwitch() {
    ui.selectedTarget = null;
    ui.caughtInLie = false;
    ui.isRepeatGeneric = false;
    ui.pendingRevealRead = false;
    ui.editDraft = null;
  }

  function openDialog(id) {
    const dlg = document.getElementById(id);
    if (!dlg) return;
    if (typeof dlg.showModal === "function") {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute("open", "open");
    }
  }

  function closeDialog(id) {
    const dlg = document.getElementById(id);
    if (!dlg) return;
    if (typeof dlg.close === "function" && dlg.open) dlg.close();
    else dlg.removeAttribute("open");
  }

  function switchCampaign(targetId, silent = false) {
    const target = campaignRegistry.campaigns.find((c) => c.id === targetId);
    if (!target || target.id === campaignRegistry.activeId) return;
    saveState();
    campaignRegistry.activeId = target.id;
    saveCampaignRegistry();
    resetUiForCampaignSwitch();
    state = loadState(target.id);
    render();
    refreshCampaignDialog();
    if (!silent) showToast(`Switched to "${target.name}"`);
  }

  function createCampaign(rawName) {
    const name = String(rawName || "").trim();
    if (!name) {
      showToast("Enter a campaign name");
      return null;
    }
    saveState();
    const id = newCampaignId();
    campaignRegistry.campaigns.push({ id, name });
    campaignRegistry.activeId = id;
    saveCampaignRegistry();
    resetUiForCampaignSwitch();
    state = loadState(id);
    saveState();
    render();
    refreshCampaignDialog();
    showToast(`Created campaign "${name}"`);
    return id;
  }

  function renameCampaign(targetId, rawName) {
    const target = campaignRegistry.campaigns.find((c) => c.id === targetId);
    const name = String(rawName || "").trim();
    if (!target || !name) return;
    target.name = name;
    ui.renamingCampaignId = null;
    saveCampaignRegistry();
    renderCampaignSwitcher();
    refreshCampaignDialog();
    showToast(`Renamed campaign to "${name}"`);
  }

  function duplicateCampaign(sourceId) {
    const src = campaignRegistry.campaigns.find((c) => c.id === sourceId);
    if (!src) return;
    if (sourceId === campaignRegistry.activeId) saveState();
    const existingNames = new Set(campaignRegistry.campaigns.map((c) => c.name.toLowerCase()));
    let copyName = `${src.name} (Copy)`;
    let n = 2;
    while (existingNames.has(copyName.toLowerCase())) {
      copyName = `${src.name} (Copy ${n})`;
      n += 1;
    }
    const newId = newCampaignId();
    ALL_TOOL_STORAGE_KEYS.forEach((baseKey) => {
      try {
        const raw = localStorage.getItem(storageKeyForCampaign(baseKey, sourceId));
        if (raw != null) {
          localStorage.setItem(storageKeyForCampaign(baseKey, newId), raw);
        }
      } catch (err) {}
    });
    const srcIdx = campaignRegistry.campaigns.findIndex((c) => c.id === sourceId);
    campaignRegistry.campaigns.splice(srcIdx + 1, 0, { id: newId, name: copyName });
    campaignRegistry.activeId = newId;
    ui.renamingCampaignId = null;
    saveCampaignRegistry();
    resetUiForCampaignSwitch();
    state = loadState(newId);
    render();
    refreshCampaignDialog();
    showToast(`Duplicated "${src.name}" as "${copyName}"`);
  }

  function deleteCampaign(targetId) {
    if (campaignRegistry.campaigns.length <= 1) {
      showToast("Cannot delete the only campaign");
      return;
    }
    const idx = campaignRegistry.campaigns.findIndex((c) => c.id === targetId);
    if (idx < 0) return;
    const target = campaignRegistry.campaigns[idx];
    const summary = summarizeCampaignData(targetId);
    if (
      !window.confirm(
        `Delete campaign "${target.name}" (${summary})? This removes its saved data across Encounters, Negotiations, and Clocks and cannot be undone.`
      )
    ) {
      return;
    }
    ALL_TOOL_STORAGE_KEYS.forEach((baseKey) => {
      try {
        localStorage.removeItem(storageKeyForCampaign(baseKey, targetId));
      } catch (err) {}
    });
    campaignRegistry.campaigns.splice(idx, 1);
    if (ui.renamingCampaignId === targetId) ui.renamingCampaignId = null;
    const deletedActive = campaignRegistry.activeId === targetId;
    if (deletedActive) {
      const next = campaignRegistry.campaigns[Math.max(0, idx - 1)] || campaignRegistry.campaigns[0];
      campaignRegistry.activeId = next.id;
      saveCampaignRegistry();
      resetUiForCampaignSwitch();
      state = loadState(next.id);
      render();
    } else {
      saveCampaignRegistry();
      renderCampaignSwitcher();
    }
    refreshCampaignDialog();
    showToast(`Deleted campaign "${target.name}"`);
  }

  function openCampaignDialog(focusNew = false) {
    ui.renamingCampaignId = null;
    saveState();
    renderCampaignDialogContent();
    openDialog("campaign-dialog");
    if (focusNew) {
      const inp = document.getElementById("campaign-new-name");
      if (inp && typeof inp.focus === "function") inp.focus();
    }
  }

  function refreshCampaignDialog() {
    const dlg = document.getElementById("campaign-dialog");
    if (dlg && dlg.open) {
      renderCampaignDialogContent();
    }
  }

  function renderCampaignDialogContent() {
    const el = document.getElementById("campaign-dialog-content");
    if (!el) return;
    const canDelete = campaignRegistry.campaigns.length > 1;
    const rowsHtml = campaignRegistry.campaigns
      .map((c) => {
        const isActive = c.id === campaignRegistry.activeId;
        const isRenaming = ui.renamingCampaignId === c.id;
        const summary = summarizeCampaignData(c.id);
        if (isRenaming) {
          return `
            <div class="campaign-row ${isActive ? "is-active" : ""}">
              <form class="campaign-rename-form" data-campaign-rename-form="${escapeHtml(c.id)}">
                <input type="text" data-campaign-rename-input value="${escapeHtml(c.name)}" required aria-label="Campaign name">
                <button type="submit" class="btn btn-primary btn-xs">Save</button>
                <button type="button" class="btn btn-xs" data-campaign-rename-cancel>Cancel</button>
              </form>
            </div>`;
        }
        return `
          <div class="campaign-row ${isActive ? "is-active" : ""}">
            <div class="campaign-row-main">
              <div class="campaign-row-title-line">
                <span class="campaign-row-name" title="${escapeHtml(c.name)}">${escapeHtml(c.name)}</span>
                ${isActive ? `<span class="campaign-active-pill">Active</span>` : ""}
              </div>
              <span class="campaign-row-meta">${escapeHtml(summary)}</span>
            </div>
            <div class="campaign-row-actions">
              ${!isActive ? `<button type="button" class="btn btn-primary btn-xs" data-campaign-switch="${escapeHtml(c.id)}">Switch</button>` : ""}
              <button type="button" class="btn btn-xs" data-campaign-rename="${escapeHtml(c.id)}">Rename</button>
              <button type="button" class="btn btn-xs" data-campaign-dup="${escapeHtml(c.id)}" title="Clone all saved data for this campaign across all tools">Duplicate</button>
              <button type="button" class="btn btn-xs btn-danger" data-campaign-delete="${escapeHtml(c.id)}" ${canDelete ? "" : `disabled title="Cannot delete the only campaign"`}>Delete</button>
            </div>
          </div>`;
      })
      .join("");

    el.innerHTML = `
      <div class="dialog-header">
        <div>
          <h2 id="campaign-dialog-title" class="dialog-title">Campaigns</h2>
          <p class="dialog-sub">Switch, create, or organize campaigns. Shared across Encounters, Negotiations, and Clocks.</p>
        </div>
        <button type="button" class="btn btn-sm btn-ghost" data-close-dialog="campaign-dialog" aria-label="Close">✕</button>
      </div>
      <div class="dialog-body">
        <form id="campaign-create-form" class="campaign-create-form">
          <input type="text" id="campaign-new-name" placeholder="New campaign name (e.g. Friday Group, Homebrew Arc)…" required>
          <button type="submit" class="btn btn-primary btn-sm">+ Create</button>
        </form>
        <div class="campaign-list">${rowsHtml}</div>
      </div>`;
  }

  function getActive() {
    return state.negotiations.find((n) => n.id === state.activeId) || null;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2200);
  }

  // =========================================================================
  // Draw Steel Negotiation Rules Engine
  // =========================================================================

  function getStatus(run) {
    if (run.interest <= 0) {
      return { code: "hostile", label: "Hostile Breakdown (I: 0)", ended: true };
    }
    if (run.interest >= 5) {
      return { code: "won", label: "Final Offer — Max Interest (I: 5)", ended: true };
    }
    if (run.patience <= 0) {
      return { code: "ended", label: "Final Offer — Out of Patience (P: 0)", ended: true };
    }
    return { code: "active", label: "Negotiating", ended: false };
  }

  function getOfferForInterest(neg, level) {
    const lvl = clamp(level, 0, 5);
    const custom = (neg.customOffers && neg.customOffers[lvl] || "").trim();
    const def = DEFAULT_OFFERS[lvl];
    return {
      tag: def.tag,
      text: custom || def.text,
      isCustom: Boolean(custom),
      defaultText: def.text
    };
  }

  function classifyTarget(neg, targetId) {
    if (targetId === "__read__") {
      return { kind: "read", label: "Read the NPC (Uncover Motivation / Pitfall)", note: "" };
    }
    if (targetId === "__generic__") {
      return { kind: "generic", label: "Generic Argument (No Motivation / Pitfall)", note: "" };
    }
    const mot = neg.motivations.find((m) => m.id === targetId);
    if (mot) {
      const used = neg.run.usedMotivations.includes(targetId);
      return {
        kind: used ? "used_motivation" : "motivation",
        label: CONCEPT_BY_ID[targetId].name,
        conceptId: targetId,
        note: mot.note
      };
    }
    const pit = neg.pitfalls.find((p) => p.id === targetId);
    if (pit) {
      return {
        kind: "pitfall",
        label: CONCEPT_BY_ID[targetId].name,
        conceptId: targetId,
        note: pit.note
      };
    }
    const concept = CONCEPT_BY_ID[targetId];
    return {
      kind: "neutral",
      label: concept ? `${concept.name} (Not a Motivation or Pitfall)` : "Generic Argument",
      conceptId: targetId,
      note: concept ? concept.hint : ""
    };
  }

  function projectState(run, dInterest, dPatience, markUsedId) {
    const nextI = clamp(run.interest + dInterest, 0, 5);
    const nextP = clamp(run.patience + dPatience, 0, 5);
    let flag = "";
    let flagClass = "";
    if (nextI === 0) {
      flag = "Ends in Hostility!";
    } else if (nextI === 5) {
      flag = "Final Offer (Best)!";
      flagClass = "is-win";
    } else if (nextP === 0) {
      flag = "Triggers Final Offer";
    }
    return {
      nextI,
      nextP,
      dInterest,
      dPatience,
      markUsedId: markUsedId || null,
      flag,
      flagClass
    };
  }

  function formatDeltaSummary(dI, dP, extraNotes = []) {
    const parts = [];
    if (dI > 0) parts.push(`Interest +${dI}`);
    else if (dI < 0) parts.push(`Interest ${dI}`);
    if (dP > 0) parts.push(`Patience +${dP}`);
    else if (dP < 0) parts.push(`Patience ${dP}`);
    if (parts.length === 0) parts.push("No change to Interest or Patience");
    return [...parts, ...extraNotes].join(" · ");
  }

  function buildOutcomes(neg, targetInfo, caughtInLie, isRepeatGeneric) {
    const run = neg.run;
    const liePenalty = caughtInLie ? -1 : 0;

    if (targetInfo.kind === "read") {
      return {
        bannerClass: "",
        instruction: `<strong>Read the NPC Test:</strong> Roll <code>2d10 + Reason, Intuition, or Presence</code> (+ applicable skill). ` +
          (run.canReadNpc
            ? "May only be attempted once before making another argument."
            : "<strong>Reminder:</strong> Already attempted since the last argument (rules limit this to once per argument)."),
        allowLie: false,
        allowRepeat: false,
        rows: [
          {
            id: "read-t1",
            badge: "≤11",
            badgeClass: "t1",
            rowClass: "is-bad",
            actionType: "read",
            summary: formatDeltaSummary(0, -1, ["Learn nothing (NPC annoyed)"]),
            proj: projectState(run, 0, -1),
            logTitle: "Read NPC (≤11)"
          },
          {
            id: "read-t2",
            badge: "12–16",
            badgeClass: "t2",
            rowClass: "",
            actionType: "read",
            summary: "No change · Learn nothing",
            proj: projectState(run, 0, 0),
            logTitle: "Read NPC (12–16)"
          },
          {
            id: "read-t3",
            badge: "17+",
            badgeClass: "t3",
            rowClass: "is-good",
            actionType: "read-reveal",
            summary: "No Patience cost · Reveal 1 Motivation or Pitfall (player's choice)",
            proj: projectState(run, 0, 0),
            logTitle: "Read NPC (17+)"
          }
        ]
      };
    }

    if (targetInfo.kind === "motivation") {
      const lieNote = caughtInLie ? ["Caught in a lie (−1 extra Interest)"] : [];
      return {
        bannerClass: "is-motivation",
        instruction: `<strong>Unused Motivation — Medium Test:</strong> Roll <code>2d10 + Reason, Intuition, or Presence</code> (+ applicable skill). Especially compelling roleplay can count as <strong>17+</strong> without rolling.`,
        allowLie: true,
        allowRepeat: false,
        rows: [
          {
            id: "mot-t1",
            badge: "≤11",
            badgeClass: "t1",
            rowClass: "is-bad",
            actionType: "arg",
            summary: formatDeltaSummary(liePenalty, -1, [...lieNote, "Impatient response"]),
            proj: projectState(run, liePenalty, -1),
            logTitle: `${targetInfo.label} (Motivation, ≤11)`
          },
          {
            id: "mot-t2",
            badge: "12–16",
            badgeClass: "t2",
            rowClass: "is-good",
            actionType: "arg",
            summary: formatDeltaSummary(1, -1, ["Marks Motivation as Used", "Positive response"]),
            proj: projectState(run, 1, -1, targetInfo.conceptId),
            logTitle: `${targetInfo.label} (Motivation, 12–16)`
          },
          {
            id: "mot-t3",
            badge: "17+ / RP",
            badgeClass: "t3",
            rowClass: "is-good",
            actionType: "arg",
            summary: formatDeltaSummary(1, 0, ["Patience unchanged", "Marks Motivation as Used", "Positive response"]),
            proj: projectState(run, 1, 0, targetInfo.conceptId),
            logTitle: `${targetInfo.label} (Motivation, 17+)`
          }
        ]
      };
    }

    if (targetInfo.kind === "used_motivation") {
      const lieNote = caughtInLie ? ["Caught in a lie (−1 extra Interest)"] : [];
      return {
        bannerClass: "is-warning",
        instruction: `<strong>Motivation Already Appealed To — Automatic Outcome (No Roll):</strong> Each motivation can only be successfully appealed to once per negotiation. Interest does not change, and Patience drops by 1.`,
        allowLie: true,
        allowRepeat: false,
        rows: [
          {
            id: "used-auto",
            badge: "Auto",
            badgeClass: "t1",
            rowClass: "is-bad",
            actionType: "arg",
            summary: formatDeltaSummary(liePenalty, -1, [...lieNote, "Impatient response"]),
            proj: projectState(run, liePenalty, -1),
            logTitle: `${targetInfo.label} (Already Used)`
          }
        ]
      };
    }

    if (targetInfo.kind === "pitfall") {
      const lieNote = caughtInLie ? ["Caught in a lie (−1 extra Interest)"] : [];
      return {
        bannerClass: "is-pitfall",
        instruction: `<strong>Pitfall Triggered — Automatic Failure (No Roll):</strong> Invoking a pitfall immediately offends the NPC, reducing both Interest and Patience by 1. The NPC may warn the heroes not to push that angle again.`,
        allowLie: true,
        allowRepeat: false,
        rows: [
          {
            id: "pit-auto",
            badge: "Auto-Fail",
            badgeClass: "t1",
            rowClass: "is-bad",
            actionType: "arg",
            summary: formatDeltaSummary(-1 + liePenalty, -1, [...lieNote, "Negative response"]),
            proj: projectState(run, -1 + liePenalty, -1),
            logTitle: `${targetInfo.label} (Pitfall!)`
          }
        ]
      };
    }

    // Generic or Neutral (neither Motivation nor Pitfall)
    const lieNote = caughtInLie ? ["Caught in a lie (−1 extra Interest)"] : [];
    if (isRepeatGeneric) {
      return {
        bannerClass: "is-warning",
        instruction: `<strong>Repeated Generic Argument — Automatic Tier 1 (No Roll):</strong> Repeating the same argument without a motivation or pitfall automatically produces a Tier 1 outcome.`,
        allowLie: true,
        allowRepeat: true,
        rows: [
          {
            id: "gen-repeat",
            badge: "Auto ≤11",
            badgeClass: "t1",
            rowClass: "is-bad",
            actionType: "arg",
            summary: formatDeltaSummary(-1 + liePenalty, -1, [...lieNote, "Negative response"]),
            proj: projectState(run, -1 + liePenalty, -1),
            logTitle: `${targetInfo.label} (Repeated)`
          }
        ]
      };
    }

    return {
      bannerClass: "",
      instruction: `<strong>No Motivation or Pitfall — Harder Test:</strong> Roll <code>2d10 + Reason, Intuition, or Presence</code> (+ applicable skill). Only a 17+ increases Interest, and only a natural 19–20 preserves Patience.`,
      allowLie: true,
      allowRepeat: true,
      rows: [
        {
          id: "gen-t1",
          badge: "≤11",
          badgeClass: "t1",
          rowClass: "is-bad",
          actionType: "arg",
          summary: formatDeltaSummary(-1 + liePenalty, -1, [...lieNote, "Negative response"]),
          proj: projectState(run, -1 + liePenalty, -1),
          logTitle: `${targetInfo.label} (≤11)`
        },
        {
          id: "gen-t2",
          badge: "12–16",
          badgeClass: "t2",
          rowClass: "",
          actionType: "arg",
          summary: formatDeltaSummary(liePenalty, -1, [...lieNote, "Impatient response"]),
          proj: projectState(run, liePenalty, -1),
          logTitle: `${targetInfo.label} (12–16)`
        },
        {
          id: "gen-t3",
          badge: "17+",
          badgeClass: "t3",
          rowClass: "is-good",
          actionType: "arg",
          summary: formatDeltaSummary(1, -1, ["Positive response"]),
          proj: projectState(run, 1, -1),
          logTitle: `${targetInfo.label} (17+)`
        },
        {
          id: "gen-nat",
          badge: "Nat 19–20",
          badgeClass: "t3",
          rowClass: "is-good",
          actionType: "arg",
          summary: formatDeltaSummary(1, 0, ["Patience preserved!", "Positive response"]),
          proj: projectState(run, 1, 0),
          logTitle: `${targetInfo.label} (Nat 19–20)`
        }
      ]
    };
  }

  function pushUndo(neg) {
    const snap = {
      interest: neg.run.interest,
      patience: neg.run.patience,
      languageBonus: neg.run.languageBonus,
      usedMotivations: [...neg.run.usedMotivations],
      revealedTraits: [...neg.run.revealedTraits],
      canReadNpc: neg.run.canReadNpc,
      log: neg.run.log.map((l) => ({ ...l }))
    };
    neg.run.undoStack.push(snap);
    if (neg.run.undoStack.length > 30) {
      neg.run.undoStack.shift();
    }
  }

  function applyOutcomeRow(neg, row) {
    pushUndo(neg);
    const before = `I:${neg.run.interest} P:${neg.run.patience}`;
    neg.run.interest = row.proj.nextI;
    neg.run.patience = row.proj.nextP;

    if (row.proj.markUsedId && !neg.run.usedMotivations.includes(row.proj.markUsedId)) {
      neg.run.usedMotivations.push(row.proj.markUsedId);
    }

    if (row.actionType === "read" || row.actionType === "read-reveal") {
      neg.run.canReadNpc = false;
    } else {
      neg.run.canReadNpc = true;
    }

    const lieApplied = ui.caughtInLie && row.actionType === "arg" && row.proj.dInterest <= 0;
    const after = `I:${neg.run.interest} P:${neg.run.patience}`;
    neg.run.log.unshift({
      id: uid(),
      title: row.logTitle + (lieApplied ? " [Lie Caught]" : ""),
      detail: `${before} → ${after}${row.proj.flag ? " · " + row.proj.flag : ""}`
    });

    ui.caughtInLie = false;
    ui.isRepeatGeneric = false;
    ui.pendingRevealRead = row.actionType === "read-reveal";

    saveState();
    render();
    showToast(`Applied: ${row.logTitle} (${after})`);
  }

  function undoLast(neg) {
    if (!neg.run.undoStack.length) return;
    const prev = neg.run.undoStack.pop();
    neg.run.interest = prev.interest;
    neg.run.patience = prev.patience;
    neg.run.languageBonus = prev.languageBonus;
    neg.run.usedMotivations = prev.usedMotivations;
    neg.run.revealedTraits = prev.revealedTraits;
    neg.run.canReadNpc = prev.canReadNpc;
    neg.run.log = prev.log;
    ui.pendingRevealRead = false;
    saveState();
    render();
    showToast("Undid last action");
  }

  function ensureSelection(neg) {
    if (!neg) {
      ui.selectedTarget = null;
      return;
    }
    const valid =
      ui.selectedTarget === "__generic__" ||
      ui.selectedTarget === "__read__" ||
      Boolean(CONCEPT_BY_ID[ui.selectedTarget]);
    if (!valid) {
      const firstUnused = neg.motivations.find((m) => !neg.run.usedMotivations.includes(m.id));
      ui.selectedTarget = firstUnused ? firstUnused.id : (neg.motivations[0]?.id || "__generic__");
    }
  }

  // =========================================================================
  // Rendering — Sidebar
  // =========================================================================

  function getAllSavedFolders() {
    const seen = new Set();
    const out = [];
    state.negotiations.forEach((neg) => {
      const f = (neg.folder || "").trim();
      if (f && !seen.has(f)) {
        seen.add(f);
        out.push(f);
      }
    });
    return out;
  }

  function ensureSavedGroupOpen(folder) {
    const name = String(folder || "").trim();
    if (!name) return;
    if (!Array.isArray(state.openSavedGroups)) state.openSavedGroups = [];
    if (!state.openSavedGroups.includes(name)) {
      state.openSavedGroups.push(name);
    }
  }

  function setNegotiationFolder(negId, folderName) {
    const neg = state.negotiations.find((n) => n.id === negId);
    if (!neg) return;
    const clean = String(folderName || "").trim();
    if ((neg.folder || "") === clean) return;
    neg.folder = clean;
    if (clean) ensureSavedGroupOpen(clean);
    saveState();
    render();
    showToast(clean ? `Moved "${neg.name}" to "${clean}"` : `Removed "${neg.name}" from group`);
  }

  function renderCampaignSwitcher() {
    const sel = document.getElementById("campaign-select");
    if (!sel) return;
    sel.innerHTML = campaignRegistry.campaigns
      .map(
        (c) =>
          `<option value="${escapeHtml(c.id)}" ${c.id === campaignRegistry.activeId ? "selected" : ""}>${escapeHtml(c.name)}</option>`
      )
      .join("");
    sel.value = campaignRegistry.activeId;
  }

  function renderSidebar() {
    renderCampaignSwitcher();
    const listEl = document.getElementById("npc-list");
    const countEl = document.getElementById("roster-count");
    countEl.textContent = String(state.negotiations.length);

    function renderCompactSavedItem(neg) {
      const st = getStatus(neg.run);
      const activeClass = neg.id === state.activeId ? "is-active" : "";
      const tip = `${neg.name}${neg.subtitle ? ` — ${neg.subtitle}` : ""}`;
      return `
        <button type="button" class="npc-item-compact ${activeClass}" data-select-neg="${escapeHtml(neg.id)}" title="${escapeHtml(tip)}">
          <span class="npc-item-compact-main">
            <span class="status-dot ${st.code}"></span>
            <span class="npc-item-compact-name">${escapeHtml(neg.name)}</span>
          </span>
          <span class="npc-item-compact-meta">I:${neg.run.interest}·P:${neg.run.patience}</span>
        </button>`;
    }

    if (state.negotiations.length === 0) {
      listEl.innerHTML = `<p class="empty-roster">No saved negotiations yet. Create one or add a preset below.</p>`;
    } else {
      const ungrouped = [];
      const folderOrder = [];
      const folderMap = new Map();

      state.negotiations.forEach((neg) => {
        const folder = (neg.folder || "").trim();
        if (!folder) {
          ungrouped.push(neg);
        } else {
          if (!folderMap.has(folder)) {
            folderMap.set(folder, []);
            folderOrder.push(folder);
          }
          folderMap.get(folder).push(neg);
        }
      });

      const openSet = new Set(Array.isArray(state.openSavedGroups) ? state.openSavedGroups : []);
      const parts = [];

      if (ungrouped.length) {
        parts.push(
          ungrouped
            .map((neg) => {
              if (folderOrder.length > 0) return renderCompactSavedItem(neg);
              const st = getStatus(neg.run);
              const activeClass = neg.id === state.activeId ? "is-active" : "";
              return `
                <button type="button" class="npc-item ${activeClass}" data-select-neg="${escapeHtml(neg.id)}">
                  <div class="npc-item-top">
                    <span class="npc-item-name">${escapeHtml(neg.name)}</span>
                    <span class="npc-item-stats">I:${neg.run.interest} · P:${neg.run.patience}</span>
                  </div>
                  <div class="npc-item-sub">
                    <span><span class="status-dot ${st.code}"></span>${escapeHtml(neg.subtitle || st.label)}</span>
                  </div>
                </button>`;
            })
            .join("")
        );
      }

      folderOrder.forEach((folder) => {
        const items = folderMap.get(folder);
        const hasActive = items.some((n) => n.id === state.activeId);
        const isOpen = openSet.has(folder);
        parts.push(`
          <details class="saved-group-box ${hasActive ? "has-active" : ""}" data-saved-group="${escapeHtml(folder)}" ${isOpen ? "open" : ""}>
            <summary>
              <span class="saved-group-title" title="${escapeHtml(folder)}">${escapeHtml(folder)}</span>
              <span class="saved-group-count">(${items.length})</span>
            </summary>
            <div class="saved-group-items">
              ${items.map(renderCompactSavedItem).join("")}
            </div>
          </details>`);
      });

      listEl.innerHTML = parts.join("");
    }

    const totalPresets = presetState.packs.reduce((sum, pk) => sum + pk.presets.length, 0);
    const packCountEl = document.getElementById("preset-pack-count");
    if (packCountEl) {
      packCountEl.textContent = totalPresets ? `(${totalPresets})` : "";
    }

    const presetEl = document.getElementById("preset-list");
    const blocks = [];

    if (presetState.status === "loading") {
      blocks.push(`<div class="preset-status">Scanning <code>${escapeHtml(PRESETS_MANIFEST)}</code>…</div>`);
    } else if (presetState.packs.length > 0) {
      presetState.packs.forEach((pack, pIdx) => {
        const itemsHtml = pack.presets
          .map((p, idx) => {
            const name = p.name || "Untitled";
            return `
              <button type="button" class="preset-btn" data-load-preset="${pIdx}:${idx}" title="${escapeHtml(formatPresetTooltip(name, pack.file))}">
                <span>${escapeHtml(name)}</span>
                <span>+ Add</span>
              </button>`;
          })
          .join("");
        const isOpen = pIdx === 0 ? "open" : "";
        const packTooltip = formatPresetTooltip(pack.title, pack.file);
        blocks.push(`
          <details class="preset-pack-group" ${isOpen}>
            <summary title="${escapeHtml(packTooltip)}">
              <span class="preset-pack-title">${escapeHtml(pack.title)}</span>
              ${pack.presets.length > 1 ? `<button type="button" class="preset-load-all" data-load-pack="${pIdx}" title="${escapeHtml(`Load all (${pack.presets.length}) from ${presetRelativePath(pack.file)}`)}">All (${pack.presets.length})</button>` : ""}
            </summary>
            <div class="preset-pack-items">${itemsHtml}</div>
          </details>`);
      });
    } else if (presetState.status === "error") {
      if (presetState.isFileProtocolError) {
        blocks.push(
          `<div class="preset-status">Auto-scanning <code>${escapeHtml(PRESETS_MANIFEST)}</code> requires a local server (browsers block <code>fetch()</code> over <code>file://</code>). Run <code>python3 -m http.server</code> here, or click <strong>+ Load JSON</strong> below.</div>`
        );
      } else {
        blocks.push(
          `<div class="preset-status">Could not load <code>${escapeHtml(PRESETS_MANIFEST)}</code>. Add preset filenames there or load a JSON file below.</div>`
        );
      }
    } else {
      blocks.push(`<div class="preset-status">No presets listed in <code>${escapeHtml(PRESETS_MANIFEST)}</code>.</div>`);
    }

    if (presetState.warnings.length) {
      blocks.push(`<div class="preset-status">${presetState.warnings.map(escapeHtml).join("<br>")}</div>`);
    }

    blocks.push(`
      <div class="preset-actions">
        <button type="button" class="btn btn-sm" id="btn-reload-presets" title="Re-scan presets/index.json">Rescan</button>
        <button type="button" class="btn btn-sm" id="btn-load-preset-files" title="Load one or more preset .json files from disk">+ Load JSON</button>
      </div>`);

    presetEl.innerHTML = blocks.join("");
  }

  // =========================================================================
  // Rendering — Main Workspace
  // =========================================================================

  function renderWorkspace() {
    const ws = document.getElementById("workspace");
    const neg = getActive();

    if (!neg) {
      const totalPresets = presetState.packs.reduce((sum, pk) => sum + pk.presets.length, 0);
      let presetCta = "";
      if (presetState.packs.length === 1 && totalPresets > 0) {
        presetCta = `<button type="button" class="btn btn-accent" id="btn-welcome-presets">Load "${escapeHtml(presetState.packs[0].title)}" (${totalPresets} NPCs)</button>`;
      } else if (totalPresets > 0) {
        presetCta = `<button type="button" class="btn btn-accent" id="btn-welcome-presets">Load All Presets (${totalPresets} NPCs)</button>`;
      } else if (presetState.status === "error") {
        presetCta = `<button type="button" class="btn btn-accent" id="btn-welcome-load-preset-files">Load Preset JSON…</button>`;
      }
      ws.innerHTML = `
        <section class="welcome-empty">
          <h2>Ready to Parley</h2>
          <p>Create a custom NPC negotiation or load presets from <code>presets/</code>. Everything saves automatically to your browser's localStorage.</p>
          <div class="welcome-actions">
            <button type="button" class="btn btn-primary" id="btn-welcome-new">+ New Negotiation</button>
            ${presetCta}
          </div>
        </section>`;
      return;
    }

    ensureSelection(neg);

    if (state.mode === "edit") {
      if (!ui.editDraft || ui.editDraft.id !== neg.id) {
        ui.editDraft = cloneForDraft(neg);
      }
      ws.innerHTML = renderWorkspaceHeader(neg) + renderEditView(ui.editDraft);
    } else {
      ui.editDraft = null;
      ws.innerHTML = renderWorkspaceHeader(neg) + renderRunView(neg);
    }
  }

  function renderWorkspaceHeader(neg) {
    const st = getStatus(neg.run);
    const metaBits = [];
    if (neg.subtitle) metaBits.push(`<span class="meta-chip">${escapeHtml(neg.subtitle)}</span>`);
    if (neg.nativeLanguage) {
      metaBits.push(`<span class="meta-chip">Language: <strong>${escapeHtml(neg.nativeLanguage)}</strong></span>`);
    }
    metaBits.push(`<span class="meta-chip">Impression: <strong>${neg.impression}</strong></span>`);

    const groupBarHtml = state.mode === "run"
      ? `
          <div class="group-inline-bar">
            <label class="group-inline-label" for="neg-quick-folder">Group:</label>
            <input type="text" id="neg-quick-folder" class="group-inline-input" list="neg-group-datalist" data-quick-folder="${escapeHtml(neg.id)}" value="${escapeHtml(neg.folder || "")}" placeholder="Ungrouped — type or pick…">
            ${
              neg.folder
                ? `<button type="button" class="btn btn-xs btn-ghost" data-clear-folder="${escapeHtml(neg.id)}" title="Remove from group">×</button>`
                : ""
            }
            <datalist id="neg-group-datalist">
              ${getAllSavedFolders()
                .map((f) => `<option value="${escapeHtml(f)}"></option>`)
                .join("")}
            </datalist>
          </div>`
      : "";

    return `
      <header class="ws-header">
        <div class="ws-identity">
          <div class="ws-title-row">
            <h2 class="ws-title">${escapeHtml(neg.name)}</h2>
            <span class="status-badge ${st.code}">${escapeHtml(st.label)}</span>
          </div>
          <div class="ws-meta">${metaBits.join("")}</div>
          ${groupBarHtml}
        </div>
        <div class="ws-controls">
          ${state.mode === "run" ? `
            <button type="button" class="btn btn-sm" id="btn-undo" ${neg.run.undoStack.length ? "" : "disabled"}>Undo</button>
            <button type="button" class="btn btn-sm" id="btn-reset-run" title="Reset Interest, Patience, Used Motivations, and Log">Reset Run</button>
          ` : ""}
          <div class="mode-switch" role="tablist" aria-label="Workspace mode">
            <button type="button" role="tab" aria-selected="${state.mode === "run"}" class="mode-btn ${state.mode === "run" ? "is-active" : ""}" data-set-mode="run">Run</button>
            <button type="button" role="tab" aria-selected="${state.mode === "edit"}" class="mode-btn ${state.mode === "edit" ? "is-active" : ""}" data-set-mode="edit">Edit Setup</button>
          </div>
          ${state.mode === "run" ? `
            <button type="button" class="btn btn-danger btn-sm" id="btn-delete-neg" title="Delete this negotiation">Delete</button>
          ` : ""}
        </div>
      </header>`;
  }

  function renderPips(kind, value) {
    const nums = [0, 1, 2, 3, 4, 5];
    return nums
      .map((n) => {
        let cls = "";
        if (n === 0 && value === 0) {
          cls = "is-zero-active";
        } else if (n > 0 && n <= value) {
          cls = kind === "interest"
            ? (value === 5 ? "is-filled-interest is-max" : "is-filled-interest")
            : "is-filled-patience";
        }
        return `<button type="button" class="pip-btn ${cls}" data-set-${kind}="${n}" aria-label="Set ${kind} to ${n}">${n}</button>`;
      })
      .join("");
  }

  function renderRunView(neg) {
    const run = neg.run;
    const st = getStatus(run);
    const activeOffer = getOfferForInterest(neg, run.interest);
    const targetInfo = classifyTarget(neg, ui.selectedTarget);
    const outcomeData = buildOutcomes(neg, targetInfo, ui.caughtInLie, ui.isRepeatGeneric);

    const offerTagClass = run.interest === 0 ? "is-hostile" : (run.interest === 5 ? "is-best" : "");
    const allOffersRows = [5, 4, 3, 2, 1, 0]
      .map((lvl) => {
        const o = getOfferForInterest(neg, lvl);
        return `
          <tr class="${lvl === run.interest ? "is-current" : ""}">
            <td>${escapeHtml(o.tag.replace(/^Interest /, "I:"))}</td>
            <td>${escapeHtml(o.text)}</td>
          </tr>`;
      })
      .join("");

    // Motivations list
    const motHtml = neg.motivations.length
      ? neg.motivations
          .map((m) => {
            const c = CONCEPT_BY_ID[m.id];
            const used = run.usedMotivations.includes(m.id);
            const known = run.revealedTraits.includes(m.id);
            const sel = ui.selectedTarget === m.id ? "is-selected" : "";
            return `
              <div class="trait-row">
                <button type="button" class="trait-select-btn kind-motivation ${used ? "is-used" : ""} ${sel}" data-select-target="${m.id}">
                  <div class="trait-row-top">
                    <span class="trait-name">${escapeHtml(c.name)}</span>
                    <span class="trait-pill ${used ? "used" : "unused"}">${used ? "Used" : "Unused"}</span>
                  </div>
                  ${m.note ? `<span class="trait-note-preview">${escapeHtml(m.note)}</span>` : ""}
                </button>
                <div class="trait-mini-actions">
                  <button type="button" class="icon-toggle ${used ? "is-on" : ""}" data-toggle-used="${m.id}" title="Toggle Used / Unused">${used ? "Restore" : "Used"}</button>
                  <button type="button" class="icon-toggle ${known ? "is-on" : ""}" data-toggle-known="${m.id}" title="Mark whether PCs know this trait">${known ? "Known" : "Hidden"}</button>
                </div>
              </div>`;
          })
          .join("")
      : `<p class="log-empty">No Motivations configured. Add them in Edit Setup.</p>`;

    // Pitfalls list
    const pitHtml = neg.pitfalls.length
      ? neg.pitfalls
          .map((p) => {
            const c = CONCEPT_BY_ID[p.id];
            const known = run.revealedTraits.includes(p.id);
            const sel = ui.selectedTarget === p.id ? "is-selected" : "";
            return `
              <div class="trait-row">
                <button type="button" class="trait-select-btn kind-pitfall ${sel}" data-select-target="${p.id}">
                  <div class="trait-row-top">
                    <span class="trait-name">${escapeHtml(c.name)}</span>
                    <span class="trait-pill pitfall">Pitfall</span>
                  </div>
                  ${p.note ? `<span class="trait-note-preview">${escapeHtml(p.note)}</span>` : ""}
                </button>
                <div class="trait-mini-actions">
                  <button type="button" class="icon-toggle ${known ? "is-on" : ""}" data-toggle-known="${p.id}" title="Mark whether PCs know this pitfall">${known ? "Known" : "Hidden"}</button>
                </div>
              </div>`;
          })
          .join("")
      : `<p class="log-empty">No Pitfalls configured.</p>`;

    // Neutral concepts (neither motivation nor pitfall)
    const assigned = new Set([
      ...neg.motivations.map((m) => m.id),
      ...neg.pitfalls.map((p) => p.id)
    ]);
    const neutralChips = CONCEPTS.filter((c) => !assigned.has(c.id))
      .map(
        (c) =>
          `<button type="button" class="neutral-chip ${ui.selectedTarget === c.id ? "is-selected" : ""}" data-select-target="${c.id}">${escapeHtml(c.name)}</button>`
      )
      .join("");

    // Pending reveal chooser after Read NPC 17+
    let revealHelperHtml = "";
    if (ui.pendingRevealRead) {
      const hiddenTraits = [
        ...neg.motivations.map((m) => ({ id: m.id, role: "Motivation" })),
        ...neg.pitfalls.map((p) => ({ id: p.id, role: "Pitfall" }))
      ].filter((t) => !run.revealedTraits.includes(t.id));

      if (hiddenTraits.length) {
        revealHelperHtml = `
          <div class="test-instruction is-motivation" style="margin-bottom:12px;">
            <strong>Mark Revealed to PCs:</strong> Click the trait they chose to uncover:
            <div class="neutral-chip-grid" style="margin-top:8px;">
              ${hiddenTraits
                .map(
                  (t) =>
                    `<button type="button" class="btn btn-sm" data-reveal-now="${t.id}">${escapeHtml(CONCEPT_BY_ID[t.id].name)} (${t.role})</button>`
                )
                .join("")}
              <button type="button" class="btn btn-sm btn-ghost" id="btn-dismiss-reveal">Dismiss</button>
            </div>
          </div>`;
      }
    }

    const rowsHtml = outcomeData.rows
      .map((row) => {
        const projText = `Interest ${run.interest} → ${row.proj.nextI} · Patience ${run.patience} → ${row.proj.nextP}`;
        const flagHtml = row.proj.flag
          ? `<span class="outcome-flag ${row.proj.flagClass}">[${escapeHtml(row.proj.flag)}]</span>`
          : "";
        return `
          <div class="outcome-row ${row.rowClass}">
            <span class="tier-badge ${row.badgeClass}">${escapeHtml(row.badge)}</span>
            <div class="outcome-desc">
              <div class="outcome-deltas">${escapeHtml(row.summary)}</div>
              <div class="outcome-projection">${escapeHtml(projText)} ${flagHtml}</div>
            </div>
            <button type="button" class="btn btn-sm btn-primary" data-apply-row="${escapeHtml(row.id)}">Apply</button>
          </div>`;
      })
      .join("");

    const logHtml = run.log.length
      ? `<ul class="log-list">${run.log
          .map(
            (entry, i) => `
              <li class="log-entry">
                <div class="log-entry-head">
                  <span>#${run.log.length - i} · ${escapeHtml(entry.title)}</span>
                  <span class="log-entry-meta">${escapeHtml(entry.detail)}</span>
                </div>
              </li>`
          )
          .join("")}</ul>`
      : `<p class="log-empty">No arguments logged yet. Select a Motivation or action above and click Apply after the PCs roll.</p>`;

    return `
      <section class="meters-panel" aria-label="Interest and Patience trackers">
        <div class="meters-grid">
          <div class="meter">
            <div class="meter-head">
              <h3 class="meter-name">Interest</h3>
              <span class="meter-value">${run.interest} / 5</span>
            </div>
            <div class="meter-bar-row">
              <button type="button" class="pip-stepper" data-step-interest="-1" ${run.interest <= 0 ? "disabled" : ""} aria-label="Decrease Interest">−</button>
              <div class="pip-track">${renderPips("interest", run.interest)}</div>
              <button type="button" class="pip-stepper" data-step-interest="1" ${run.interest >= 5 ? "disabled" : ""} aria-label="Increase Interest">+</button>
            </div>
            <div class="meter-subrow">
              <span>Starts at ${neg.initialInterest}</span>
              <span>0 = Hostile · 5 = Best Final Offer</span>
            </div>
          </div>

          <div class="meter">
            <div class="meter-head">
              <h3 class="meter-name">Patience</h3>
              <span class="meter-value">${run.patience} / 5</span>
            </div>
            <div class="meter-bar-row">
              <button type="button" class="pip-stepper" data-step-patience="-1" ${run.patience <= 0 ? "disabled" : ""} aria-label="Decrease Patience">−</button>
              <div class="pip-track">${renderPips("patience", run.patience)}</div>
              <button type="button" class="pip-stepper" data-step-patience="1" ${run.patience >= 5 ? "disabled" : ""} aria-label="Increase Patience">+</button>
            </div>
            <div class="meter-subrow">
              <span>Base ${neg.initialPatience}</span>
              <span class="lang-bonus-group" title="Native language (excluding Caelian): +1 for 1–2 speakers, +2 for 3+ speakers">
                <span>Native lang:</span>
                ${[0, 1, 2]
                  .map(
                    (b) =>
                      `<button type="button" class="lang-pill ${run.languageBonus === b ? "is-active" : ""}" data-lang-bonus="${b}">${b === 0 ? "+0" : "+" + b}</button>`
                  )
                  .join("")}
              </span>
            </div>
          </div>
        </div>

        <div class="offer-callout">
          <div class="offer-callout-head">
            <span class="offer-tag ${offerTagClass}">${escapeHtml(activeOffer.tag)}</span>
            ${activeOffer.isCustom ? `<span class="trait-pill neutral">Custom NPC Offer</span>` : ""}
          </div>
          <p class="offer-text">${escapeHtml(activeOffer.text)}</p>
          <details class="all-offers-details">
            <summary>View all Interest 0–5 offers</summary>
            <table class="all-offers-table"><tbody>${allOffersRows}</tbody></table>
          </details>
        </div>
      </section>

      <section class="resolver-grid" aria-label="Argument resolver">
        <div class="panel">
          <h3 class="panel-heading">1. Select Argument / Action</h3>
          <p class="panel-sub">Choose what the PCs are appealing to so you can see the exact test and outcomes before they roll.</p>

          <div class="trait-group">
            <p class="trait-group-label">Motivations (${neg.motivations.filter((m) => !run.usedMotivations.includes(m.id)).length} unused)</p>
            <div class="trait-list">${motHtml}</div>
          </div>

          <div class="trait-group">
            <p class="trait-group-label">Pitfalls</p>
            <div class="trait-list">${pitHtml}</div>
          </div>

          <div class="trait-group">
            <p class="trait-group-label">Other Approaches</p>
            <div class="trait-list" style="margin-bottom:8px;">
              <button type="button" class="trait-select-btn ${ui.selectedTarget === "__generic__" ? "is-selected" : ""}" data-select-target="__generic__">
                <div class="trait-row-top">
                  <span class="trait-name">Generic Argument</span>
                  <span class="trait-pill neutral">No Motivation</span>
                </div>
              </button>
              <button type="button" class="trait-select-btn ${ui.selectedTarget === "__read__" ? "is-selected" : ""}" data-select-target="__read__">
                <div class="trait-row-top">
                  <span class="trait-name">Read the NPC</span>
                  <span class="trait-pill neutral">Uncover Trait</span>
                </div>
              </button>
            </div>
            <p class="trait-group-label">Neutral Concepts (Treated as No Motivation)</p>
            <div class="neutral-chip-grid">${neutralChips}</div>
          </div>
        </div>

        <div class="panel">
          <div class="outcome-header">
            <h3 class="outcome-title">2. ${escapeHtml(targetInfo.label)}</h3>
          </div>

          ${st.ended ? `
            <div class="ended-notice ${st.code === "hostile" ? "is-hostile" : ""}">
              <span><strong>${escapeHtml(st.label)}:</strong> Negotiation has reached an endpoint. You can still Undo or Reset Run.</span>
            </div>
          ` : ""}

          ${revealHelperHtml}

          <div class="test-instruction ${outcomeData.bannerClass}">${outcomeData.instruction}</div>

          ${targetInfo.note ? `<p class="npc-trait-note-box"><strong>NPC Note:</strong> ${escapeHtml(targetInfo.note)}</p>` : ""}

          ${(outcomeData.allowLie || outcomeData.allowRepeat) ? `
            <div class="modifier-bar">
              ${outcomeData.allowLie ? `
                <label class="checkbox-label">
                  <input type="checkbox" id="chk-caught-lie" ${ui.caughtInLie ? "checked" : ""}>
                  Caught in a lie (−1 extra Interest if Interest doesn't rise)
                </label>` : ""}
              ${outcomeData.allowRepeat ? `
                <label class="checkbox-label">
                  <input type="checkbox" id="chk-repeat-generic" ${ui.isRepeatGeneric ? "checked" : ""}>
                  Repeated same generic argument (Auto Tier 1)
                </label>` : ""}
            </div>` : ""}

          <div class="outcome-rows">${rowsHtml}</div>

          <div class="renown-strip">
            <strong>Renown Edge (Impression ${neg.impression}):</strong> If the NPC knows of the hero and <em>Hero Renown ≥ ${neg.impression}</em>, they gain an <strong>edge</strong> (even without the skill) — <em>Famous:</em> Flirt, Lead, Persuade · <em>Infamous:</em> Brag, Interrogate, Intimidate.
          </div>
        </div>
      </section>

      <section class="bottom-grid">
        <div class="panel">
          <h3 class="panel-heading">Misc Notes <span class="rail-label">Auto-saved</span></h3>
          <textarea id="live-notes" class="live-notes-area" placeholder="Roleplay cues, special triggers, Victory awards, reminders...">${escapeHtml(neg.notes)}</textarea>
        </div>

        <div class="panel">
          <h3 class="panel-heading">Negotiation Log</h3>
          ${logHtml}
        </div>
      </section>`;
  }

  // =========================================================================
  // Rendering — Edit Setup View
  // =========================================================================

  function cloneForDraft(neg) {
    return {
      id: neg.id,
      name: neg.name,
      folder: neg.folder || "",
      subtitle: neg.subtitle,
      nativeLanguage: neg.nativeLanguage,
      impression: neg.impression,
      initialInterest: neg.initialInterest,
      initialPatience: neg.initialPatience,
      roles: Object.fromEntries(
        CONCEPTS.map((c) => {
          const m = neg.motivations.find((x) => x.id === c.id);
          if (m) return [c.id, { role: "motivation", note: m.note }];
          const p = neg.pitfalls.find((x) => x.id === c.id);
          if (p) return [c.id, { role: "pitfall", note: p.note }];
          return [c.id, { role: "none", note: "" }];
        })
      ),
      notes: neg.notes,
      customOffers: { ...neg.customOffers },
      resetRunOnSave: false
    };
  }

  function renderEditView(draft) {
    const attitudeBtns = ATTITUDES.map((a) => {
      const match = draft.initialInterest === a.interest && draft.initialPatience === a.patience;
      return `<button type="button" class="attitude-btn ${match ? "is-match" : ""}" data-attitude="${a.interest},${a.patience}">${escapeHtml(a.name)} (${a.interest}/${a.patience})</button>`;
    }).join("");

    const motCount = Object.values(draft.roles).filter((r) => r.role === "motivation").length;
    const pitCount = Object.values(draft.roles).filter((r) => r.role === "pitfall").length;

    const matrixCards = CONCEPTS.map((c) => {
      const entry = draft.roles[c.id];
      const cardCls = entry.role === "motivation" ? "is-motivation" : (entry.role === "pitfall" ? "is-pitfall" : "");
      return `
        <div class="matrix-card ${cardCls}">
          <div class="matrix-card-top">
            <div>
              <div class="matrix-concept-name">${escapeHtml(c.name)}</div>
              <div class="matrix-concept-hint">${escapeHtml(c.hint)}</div>
            </div>
            <div class="role-toggle" role="group" aria-label="${escapeHtml(c.name)} role">
              <button type="button" class="role-opt is-none ${entry.role === "none" ? "is-active" : ""}" data-concept-role="${c.id}:none">None</button>
              <button type="button" class="role-opt is-mot ${entry.role === "motivation" ? "is-active" : ""}" data-concept-role="${c.id}:motivation">Mot</button>
              <button type="button" class="role-opt is-pit ${entry.role === "pitfall" ? "is-active" : ""}" data-concept-role="${c.id}:pitfall">Pitfall</button>
            </div>
          </div>
          ${entry.role !== "none" ? `
            <input type="text" class="matrix-note-input" data-concept-note="${c.id}" value="${escapeHtml(entry.note)}" placeholder="Optional NPC-specific trigger or clue for ${escapeHtml(c.name)}...">
          ` : ""}
        </div>`;
    }).join("");

    const offersInputs = [5, 4, 3, 2, 1, 0]
      .map(
        (lvl) => `
          <div class="offer-edit-row">
            <label class="offer-edit-label" for="offer-input-${lvl}">${escapeHtml(DEFAULT_OFFERS[lvl].tag.replace(/^Interest /, "I:"))}</label>
            <textarea id="offer-input-${lvl}" rows="2" data-offer-lvl="${lvl}" placeholder="${escapeHtml(DEFAULT_OFFERS[lvl].text)}">${escapeHtml(draft.customOffers[lvl] || "")}</textarea>
          </div>`
      )
      .join("");

    return `
      <form id="setup-form" class="setup-form">
        <section class="panel">
          <h3 class="panel-heading">NPC Identity & Starting Stats</h3>
          <p class="panel-sub">Set the NPC's name, starting Interest & Patience, native language, and Impression score.</p>

          <div class="form-grid-3" style="margin-bottom:14px;">
            <div class="field">
              <label for="inp-name">NPC Name</label>
              <input type="text" id="inp-name" required value="${escapeHtml(draft.name)}" placeholder="e.g. Zola Honeycut">
            </div>
            <div class="field">
              <label for="inp-folder">Sidebar Group (optional)</label>
              <input type="text" id="inp-folder" list="saved-group-datalist" value="${escapeHtml(draft.folder || "")}" placeholder="e.g. Brass Bell Foundry">
            </div>
            <div class="field">
              <label for="inp-subtitle">Role / Faction (optional)</label>
              <input type="text" id="inp-subtitle" value="${escapeHtml(draft.subtitle)}" placeholder="e.g. Guildmaster of the Clock">
            </div>
          </div>
          <datalist id="saved-group-datalist">
            ${getAllSavedFolders()
              .map((f) => `<option value="${escapeHtml(f)}"></option>`)
              .join("")}
          </datalist>

          <div class="field" style="margin-bottom:10px;">
            <label>Quick Starting Attitude (Interest / Patience)</label>
            <div class="attitude-bar">${attitudeBtns}</div>
          </div>

          <div class="form-grid-4">
            <div class="field">
              <label for="inp-interest">Initial Interest (1–4)</label>
              <input type="number" id="inp-interest" min="1" max="5" value="${draft.initialInterest}">
            </div>
            <div class="field">
              <label for="inp-patience">Initial Patience (1–5)</label>
              <input type="number" id="inp-patience" min="1" max="5" value="${draft.initialPatience}">
            </div>
            <div class="field">
              <label for="inp-impression">Impression (1–12)</label>
              <input type="number" id="inp-impression" min="1" max="12" value="${draft.impression}">
            </div>
            <div class="field">
              <label for="inp-language">Native Language</label>
              <input type="text" id="inp-language" value="${escapeHtml(draft.nativeLanguage)}" placeholder="e.g. Yllric, Szetch">
            </div>
          </div>
        </section>

        <section class="panel">
          <h3 class="panel-heading">
            <span>Motivations & Pitfalls</span>
            <span class="rail-label">${motCount} Motivations · ${pitCount} Pitfalls</span>
          </h3>
          <p class="panel-sub">Standard NPCs have at least 2 Motivations and 1–2 Pitfalls. Add optional notes for specific triggers.</p>
          <div class="matrix-grid">${matrixCards}</div>
        </section>

        <section class="panel">
          <h3 class="panel-heading">Misc Notes & Custom Offers</h3>
          <div class="field" style="margin-bottom:14px;">
            <label for="inp-notes">Misc Notes (Roleplay cues, rewards, special conditions)</label>
            <textarea id="inp-notes" rows="4" placeholder="Roleplay tips, Victory conditions, special bonuses...">${escapeHtml(draft.notes)}</textarea>
          </div>
          <details class="all-offers-details">
            <summary>Customize Interest 0–5 Offers (optional — defaults to standard Draw Steel text)</summary>
            <div class="offers-editor-grid">${offersInputs}</div>
          </details>
        </section>

        <div class="setup-actions">
          <div class="setup-actions-left">
            <button type="button" class="btn btn-sm" id="btn-duplicate-neg">Duplicate</button>
            <button type="button" class="btn btn-sm btn-danger" id="btn-delete-neg">Delete Negotiation</button>
          </div>
          <div class="setup-actions-right">
            <label class="checkbox-label" style="margin-right:6px;">
              <input type="checkbox" id="chk-reset-on-save" ${draft.resetRunOnSave ? "checked" : ""}>
              Reset active Interest/Patience to new starting values
            </label>
            <button type="button" class="btn" id="btn-cancel-edit">Cancel</button>
            <button type="submit" class="btn btn-primary" id="btn-save-edit">Save &amp; Run</button>
          </div>
        </div>
      </form>`;
  }

  function render() {
    renderSidebar();
    renderWorkspace();
  }

  // =========================================================================
  // Event Handling (Delegated)
  // =========================================================================

  function createAndEditNew() {
    const neg = createNegotiation({
      name: "New NPC",
      initialInterest: 2,
      initialPatience: 3,
      impression: 2
    });
    state.negotiations.unshift(neg);
    state.activeId = neg.id;
    state.mode = "edit";
    ui.selectedTarget = null;
    ui.editDraft = cloneForDraft(neg);
    ui.editDraft.resetRunOnSave = true;
    saveState();
    render();
    const nameInput = document.getElementById("inp-name");
    if (nameInput) {
      nameInput.focus();
      nameInput.select();
    }
  }

  function addPreset(packIndex, presetIndex, silent = false) {
    const pack = presetState.packs[packIndex];
    const tpl = pack?.presets?.[presetIndex];
    if (!tpl) return;
    const withFolder =
      pack.title && !tpl.folder && !tpl.group
        ? { ...tpl, folder: pack.title }
        : tpl;
    const neg = createNegotiation(withFolder);
    state.negotiations.unshift(neg);
    if (neg.folder) ensureSavedGroupOpen(neg.folder);
    state.activeId = neg.id;
    state.mode = "run";
    ui.selectedTarget = null;
    ui.caughtInLie = false;
    ui.isRepeatGeneric = false;
    ui.pendingRevealRead = false;
    saveState();
    if (!silent) {
      render();
      showToast(`Added preset: ${neg.name}`);
    }
  }

  function addPresetPack(packIndex) {
    const pack = presetState.packs[packIndex];
    if (!pack || !pack.presets.length) return;
    for (let i = pack.presets.length - 1; i >= 0; i--) {
      addPreset(packIndex, i, true);
    }
    render();
    showToast(`Loaded "${pack.title}" (${pack.presets.length} NPCs)`);
  }

  function syncDraftFromDom() {
    if (!ui.editDraft) return;
    const g = (id) => document.getElementById(id);
    if (g("inp-name")) ui.editDraft.name = g("inp-name").value;
    if (g("inp-folder")) ui.editDraft.folder = g("inp-folder").value;
    if (g("inp-subtitle")) ui.editDraft.subtitle = g("inp-subtitle").value;
    if (g("inp-language")) ui.editDraft.nativeLanguage = g("inp-language").value;
    if (g("inp-interest")) ui.editDraft.initialInterest = clamp(parseInt(g("inp-interest").value, 10) || 2, 1, 5);
    if (g("inp-patience")) ui.editDraft.initialPatience = clamp(parseInt(g("inp-patience").value, 10) || 3, 1, 5);
    if (g("inp-impression")) ui.editDraft.impression = clamp(parseInt(g("inp-impression").value, 10) || 1, 1, 12);
    if (g("inp-notes")) ui.editDraft.notes = g("inp-notes").value;
    if (g("chk-reset-on-save")) ui.editDraft.resetRunOnSave = g("chk-reset-on-save").checked;
    document.querySelectorAll("[data-concept-note]").forEach((inp) => {
      const cid = inp.getAttribute("data-concept-note");
      if (ui.editDraft.roles[cid]) ui.editDraft.roles[cid].note = inp.value;
    });
    document.querySelectorAll("[data-offer-lvl]").forEach((ta) => {
      const lvl = ta.getAttribute("data-offer-lvl");
      ui.editDraft.customOffers[lvl] = ta.value;
    });
  }

  function commitDraft() {
    const neg = getActive();
    if (!neg || !ui.editDraft) return;
    syncDraftFromDom();
    const d = ui.editDraft;
    const initChanged =
      neg.initialInterest !== d.initialInterest || neg.initialPatience !== d.initialPatience;

    neg.name = d.name.trim() || "Untitled NPC";
    neg.folder = (d.folder || "").trim();
    if (neg.folder) ensureSavedGroupOpen(neg.folder);
    neg.subtitle = d.subtitle.trim();
    neg.nativeLanguage = d.nativeLanguage.trim();
    neg.impression = d.impression;
    neg.initialInterest = d.initialInterest;
    neg.initialPatience = d.initialPatience;
    neg.notes = d.notes;
    neg.customOffers = { ...d.customOffers };

    neg.motivations = [];
    neg.pitfalls = [];
    CONCEPTS.forEach((c) => {
      const r = d.roles[c.id];
      if (r.role === "motivation") neg.motivations.push({ id: c.id, note: r.note.trim() });
      else if (r.role === "pitfall") neg.pitfalls.push({ id: c.id, note: r.note.trim() });
    });

    // Clean up usedMotivations for any removed motivations
    const motSet = new Set(neg.motivations.map((m) => m.id));
    neg.run.usedMotivations = neg.run.usedMotivations.filter((id) => motSet.has(id));

    if (d.resetRunOnSave || (initChanged && neg.run.log.length === 0)) {
      neg.run = createFreshRun(neg.initialInterest, neg.initialPatience, neg.run.languageBonus);
    }

    ui.editDraft = null;
    ui.selectedTarget = null;
    state.mode = "run";
    saveState();
    render();
    showToast(`Saved ${neg.name}`);
  }

  // Sidebar click events
  document.getElementById("campaign-select")?.addEventListener("change", (e) => {
    switchCampaign(e.target.value);
  });
  document.getElementById("btn-campaign-new")?.addEventListener("click", () => openCampaignDialog(true));
  document.getElementById("btn-campaign-manage")?.addEventListener("click", () => openCampaignDialog(false));

  document.getElementById("campaign-dialog")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) {
      ui.renamingCampaignId = null;
      closeDialog("campaign-dialog");
      return;
    }
    if (e.target.closest("[data-close-dialog]")) {
      ui.renamingCampaignId = null;
      closeDialog("campaign-dialog");
      return;
    }
    const sw = e.target.closest("[data-campaign-switch]");
    if (sw) {
      switchCampaign(sw.getAttribute("data-campaign-switch"));
      closeDialog("campaign-dialog");
      return;
    }
    const ren = e.target.closest("[data-campaign-rename]");
    if (ren) {
      ui.renamingCampaignId = ren.getAttribute("data-campaign-rename");
      renderCampaignDialogContent();
      const inp = document.querySelector("#campaign-dialog [data-campaign-rename-input]");
      if (inp && typeof inp.focus === "function") {
        inp.focus();
        if (typeof inp.select === "function") inp.select();
      }
      return;
    }
    if (e.target.closest("[data-campaign-rename-cancel]")) {
      ui.renamingCampaignId = null;
      renderCampaignDialogContent();
      return;
    }
    const dup = e.target.closest("[data-campaign-dup]");
    if (dup) {
      duplicateCampaign(dup.getAttribute("data-campaign-dup"));
      return;
    }
    const del = e.target.closest("[data-campaign-delete]");
    if (del) {
      deleteCampaign(del.getAttribute("data-campaign-delete"));
    }
  });
  document.getElementById("campaign-dialog")?.addEventListener("submit", (e) => {
    if (e.target.id === "campaign-create-form") {
      e.preventDefault();
      const inp = document.getElementById("campaign-new-name");
      if (inp && createCampaign(inp.value)) {
        closeDialog("campaign-dialog");
      }
      return;
    }
    const renameId = e.target.getAttribute("data-campaign-rename-form");
    if (renameId) {
      e.preventDefault();
      const inp = e.target.querySelector("[data-campaign-rename-input]");
      if (inp) renameCampaign(renameId, inp.value);
    }
  });

  window.addEventListener("storage", (e) => {
    if (e.key !== CAMPAIGNS_STORAGE_KEY) return;
    const prevActiveId = campaignRegistry.activeId;
    campaignRegistry = loadCampaignRegistry();
    if (campaignRegistry.activeId !== prevActiveId) {
      resetUiForCampaignSwitch();
      state = loadState(campaignRegistry.activeId);
      render();
      refreshCampaignDialog();
      const active = getActiveCampaign();
      if (active) showToast(`Switched to "${active.name}"`);
    } else {
      renderCampaignSwitcher();
      refreshCampaignDialog();
    }
  });

  document.getElementById("btn-new-negotiation").addEventListener("click", createAndEditNew);

  document.getElementById("npc-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-select-neg]");
    if (!btn) return;
    const id = btn.getAttribute("data-select-neg");
    if (id === state.activeId) return;
    state.activeId = id;
    state.mode = "run";
    ui.selectedTarget = null;
    ui.caughtInLie = false;
    ui.isRepeatGeneric = false;
    ui.pendingRevealRead = false;
    ui.editDraft = null;
    saveState();
    render();
  });

  const presetFileInput = document.getElementById("preset-file-input");
  presetFileInput.addEventListener("change", () => {
    loadPresetFilesFromPicker(presetFileInput.files);
    presetFileInput.value = "";
  });

  document.getElementById("preset-list").addEventListener("click", (e) => {
    const presetBtn = e.target.closest("[data-load-preset]");
    if (presetBtn) {
      const [pIdx, idx] = presetBtn.getAttribute("data-load-preset").split(":").map(Number);
      addPreset(pIdx, idx);
      return;
    }
    const packBtn = e.target.closest("[data-load-pack]");
    if (packBtn) {
      e.preventDefault();
      e.stopPropagation();
      addPresetPack(Number(packBtn.getAttribute("data-load-pack")));
      return;
    }
    if (e.target.closest("#btn-reload-presets")) {
      loadPresetsFromDirectory(true);
      return;
    }
    if (e.target.closest("#btn-load-preset-files")) {
      presetFileInput.click();
    }
  });

  // Persist expand/collapse state for Saved Negotiation groups
  document.querySelector(".sidebar")?.addEventListener(
    "toggle",
    (e) => {
      const folder = e.target?.getAttribute?.("data-saved-group");
      if (!folder) return;
      if (!Array.isArray(state.openSavedGroups)) state.openSavedGroups = [];
      const idx = state.openSavedGroups.indexOf(folder);
      if (e.target.open && idx === -1) {
        state.openSavedGroups.push(folder);
        saveState();
      } else if (!e.target.open && idx >= 0) {
        state.openSavedGroups.splice(idx, 1);
        saveState();
      }
    },
    true
  );

  // Export / Import JSON
  document.getElementById("btn-export-json").addEventListener("click", () => {
    const slug = slugifyFilename(getActiveCampaign()?.name);
    const blob = new Blob([JSON.stringify(state.negotiations, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `draw-steel-negotiations${slug ? `-${slug}` : ""}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported negotiations JSON");
  });

  const fileInput = document.getElementById("import-file-input");
  document.getElementById("btn-import-json").addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const items = Array.isArray(parsed)
          ? parsed
          : (Array.isArray(parsed.negotiations)
              ? parsed.negotiations
              : (Array.isArray(parsed.presets) ? parsed.presets : null));
        if (!items) throw new Error("Invalid JSON shape");
        const imported = items.map((item) => {
          const n = normalizeNegotiation(item);
          n.id = uid();
          if (n.folder) ensureSavedGroupOpen(n.folder);
          return n;
        });
        state.negotiations = [...imported, ...state.negotiations];
        if (imported[0]) state.activeId = imported[0].id;
        state.mode = "run";
        saveState();
        render();
        showToast(`Imported ${imported.length} negotiation(s)`);
      } catch (err) {
        showToast("Import failed: invalid JSON file");
      }
      fileInput.value = "";
    };
    reader.readAsText(file);
  });

  // Workspace click delegation
  const wsEl = document.getElementById("workspace");

  wsEl.addEventListener("click", (e) => {
    if (e.target.closest("#btn-welcome-new")) {
      createAndEditNew();
      return;
    }
    if (e.target.closest("#btn-welcome-load-preset-files")) {
      presetFileInput.click();
      return;
    }
    if (e.target.closest("#btn-welcome-presets")) {
      let total = 0;
      for (let pIdx = presetState.packs.length - 1; pIdx >= 0; pIdx--) {
        const pack = presetState.packs[pIdx];
        for (let i = pack.presets.length - 1; i >= 0; i--) {
          addPreset(pIdx, i, true);
          total += 1;
        }
      }
      render();
      showToast(`Loaded ${total} preset NPC(s)`);
      return;
    }

    const neg = getActive();
    if (!neg) return;

    const clearFolder = e.target.closest("[data-clear-folder]");
    if (clearFolder) {
      setNegotiationFolder(clearFolder.getAttribute("data-clear-folder"), "");
      return;
    }

    // Mode switching
    const modeBtn = e.target.closest("[data-set-mode]");
    if (modeBtn) {
      const nextMode = modeBtn.getAttribute("data-set-mode");
      if (nextMode !== state.mode) {
        state.mode = nextMode;
        if (nextMode === "edit") ui.editDraft = cloneForDraft(neg);
        else ui.editDraft = null;
        saveState();
        render();
      }
      return;
    }

    // Undo / Reset Run
    if (e.target.closest("#btn-undo")) {
      undoLast(neg);
      return;
    }
    if (e.target.closest("#btn-reset-run")) {
      pushUndo(neg);
      const keepUndo = neg.run.undoStack;
      neg.run = createFreshRun(neg.initialInterest, neg.initialPatience, 0);
      neg.run.undoStack = keepUndo;
      ui.caughtInLie = false;
      ui.isRepeatGeneric = false;
      ui.pendingRevealRead = false;
      saveState();
      render();
      showToast(`Reset run for ${neg.name}`);
      return;
    }

    // Manual Interest / Patience pips & steppers
    const setInt = e.target.closest("[data-set-interest]");
    if (setInt) {
      const v = clamp(Number(setInt.getAttribute("data-set-interest")), 0, 5);
      if (v !== neg.run.interest) {
        pushUndo(neg);
        const before = neg.run.interest;
        neg.run.interest = v;
        neg.run.log.unshift({ id: uid(), title: "Manual Adjustment", detail: `Interest ${before} → ${v}` });
        saveState();
        render();
      }
      return;
    }
    const stepInt = e.target.closest("[data-step-interest]");
    if (stepInt) {
      const d = Number(stepInt.getAttribute("data-step-interest"));
      const v = clamp(neg.run.interest + d, 0, 5);
      if (v !== neg.run.interest) {
        pushUndo(neg);
        const before = neg.run.interest;
        neg.run.interest = v;
        neg.run.log.unshift({ id: uid(), title: "Manual Adjustment", detail: `Interest ${before} → ${v}` });
        saveState();
        render();
      }
      return;
    }
    const setPat = e.target.closest("[data-set-patience]");
    if (setPat) {
      const v = clamp(Number(setPat.getAttribute("data-set-patience")), 0, 5);
      if (v !== neg.run.patience) {
        pushUndo(neg);
        const before = neg.run.patience;
        neg.run.patience = v;
        neg.run.log.unshift({ id: uid(), title: "Manual Adjustment", detail: `Patience ${before} → ${v}` });
        saveState();
        render();
      }
      return;
    }
    const stepPat = e.target.closest("[data-step-patience]");
    if (stepPat) {
      const d = Number(stepPat.getAttribute("data-step-patience"));
      const v = clamp(neg.run.patience + d, 0, 5);
      if (v !== neg.run.patience) {
        pushUndo(neg);
        const before = neg.run.patience;
        neg.run.patience = v;
        neg.run.log.unshift({ id: uid(), title: "Manual Adjustment", detail: `Patience ${before} → ${v}` });
        saveState();
        render();
      }
      return;
    }

    // Native language patience bonus toggle
    const langBtn = e.target.closest("[data-lang-bonus]");
    if (langBtn) {
      const bonus = clamp(Number(langBtn.getAttribute("data-lang-bonus")), 0, 2);
      if (bonus !== neg.run.languageBonus) {
        pushUndo(neg);
        const diff = bonus - neg.run.languageBonus;
        neg.run.languageBonus = bonus;
        neg.run.patience = clamp(neg.run.patience + diff, 0, 5);
        neg.run.log.unshift({
          id: uid(),
          title: `Native Language Bonus (+${bonus})`,
          detail: `Patience now ${neg.run.patience}`
        });
        saveState();
        render();
      }
      return;
    }

    // Select argument target
    const selTarget = e.target.closest("[data-select-target]");
    if (selTarget) {
      ui.selectedTarget = selTarget.getAttribute("data-select-target");
      ui.caughtInLie = false;
      ui.isRepeatGeneric = false;
      ui.pendingRevealRead = false;
      renderWorkspace();
      return;
    }

    // Toggle motivation Used / Unused
    const togUsed = e.target.closest("[data-toggle-used]");
    if (togUsed) {
      const cid = togUsed.getAttribute("data-toggle-used");
      pushUndo(neg);
      if (neg.run.usedMotivations.includes(cid)) {
        neg.run.usedMotivations = neg.run.usedMotivations.filter((x) => x !== cid);
      } else {
        neg.run.usedMotivations.push(cid);
      }
      saveState();
      renderWorkspace();
      return;
    }

    // Toggle trait Known / Hidden to PCs
    const togKnown = e.target.closest("[data-toggle-known]");
    if (togKnown) {
      const cid = togKnown.getAttribute("data-toggle-known");
      if (neg.run.revealedTraits.includes(cid)) {
        neg.run.revealedTraits = neg.run.revealedTraits.filter((x) => x !== cid);
      } else {
        neg.run.revealedTraits.push(cid);
      }
      saveState();
      renderWorkspace();
      return;
    }

    // Quick reveal after Read NPC 17+
    const revealNow = e.target.closest("[data-reveal-now]");
    if (revealNow) {
      const cid = revealNow.getAttribute("data-reveal-now");
      if (!neg.run.revealedTraits.includes(cid)) {
        neg.run.revealedTraits.push(cid);
      }
      neg.run.log.unshift({
        id: uid(),
        title: `Revealed ${CONCEPT_BY_ID[cid].name}`,
        detail: "Marked Known to PCs"
      });
      ui.pendingRevealRead = false;
      saveState();
      renderWorkspace();
      showToast(`Marked ${CONCEPT_BY_ID[cid].name} as Known`);
      return;
    }
    if (e.target.closest("#btn-dismiss-reveal")) {
      ui.pendingRevealRead = false;
      renderWorkspace();
      return;
    }

    // Apply an Outcome Row
    const applyBtn = e.target.closest("[data-apply-row]");
    if (applyBtn) {
      const rowId = applyBtn.getAttribute("data-apply-row");
      const targetInfo = classifyTarget(neg, ui.selectedTarget);
      const outcomeData = buildOutcomes(neg, targetInfo, ui.caughtInLie, ui.isRepeatGeneric);
      const row = outcomeData.rows.find((r) => r.id === rowId);
      if (row) applyOutcomeRow(neg, row);
      return;
    }

    // Edit Mode buttons
    const attBtn = e.target.closest("[data-attitude]");
    if (attBtn && ui.editDraft) {
      syncDraftFromDom();
      const [iVal, pVal] = attBtn.getAttribute("data-attitude").split(",").map(Number);
      ui.editDraft.initialInterest = iVal;
      ui.editDraft.initialPatience = pVal;
      renderWorkspace();
      return;
    }

    const roleBtn = e.target.closest("[data-concept-role]");
    if (roleBtn && ui.editDraft) {
      syncDraftFromDom();
      const [cid, role] = roleBtn.getAttribute("data-concept-role").split(":");
      ui.editDraft.roles[cid].role = role;
      renderWorkspace();
      return;
    }

    if (e.target.closest("#btn-cancel-edit")) {
      ui.editDraft = null;
      state.mode = "run";
      saveState();
      render();
      return;
    }

    if (e.target.closest("#btn-duplicate-neg")) {
      syncDraftFromDom();
      const copy = createNegotiation({
        ...neg,
        name: `${neg.name} (Copy)`
      });
      state.negotiations.unshift(copy);
      state.activeId = copy.id;
      ui.editDraft = cloneForDraft(copy);
      saveState();
      render();
      showToast(`Duplicated as ${copy.name}`);
      return;
    }

    if (e.target.closest("#btn-delete-neg")) {
      if (!window.confirm(`Delete negotiation "${neg.name}"? This cannot be undone.`)) return;
      state.negotiations = state.negotiations.filter((n) => n.id !== neg.id);
      state.activeId = state.negotiations[0]?.id || null;
      state.mode = "run";
      ui.editDraft = null;
      ui.selectedTarget = null;
      ui.caughtInLie = false;
      ui.isRepeatGeneric = false;
      ui.pendingRevealRead = false;
      saveState();
      render();
      showToast(`Deleted ${neg.name}`);
      return;
    }
  });

  // Checkbox & live notes inputs
  wsEl.addEventListener("change", (e) => {
    const quickFolder = e.target.getAttribute("data-quick-folder");
    if (quickFolder) {
      setNegotiationFolder(quickFolder, e.target.value);
      return;
    }
    if (e.target.id === "chk-caught-lie") {
      ui.caughtInLie = e.target.checked;
      renderWorkspace();
      return;
    }
    if (e.target.id === "chk-repeat-generic") {
      ui.isRepeatGeneric = e.target.checked;
      renderWorkspace();
      return;
    }
  });

  wsEl.addEventListener("input", (e) => {
    if (e.target.id === "live-notes") {
      const neg = getActive();
      if (neg) {
        neg.notes = e.target.value;
        saveState();
      }
    }
  });

  wsEl.addEventListener("submit", (e) => {
    if (e.target.id === "setup-form") {
      e.preventDefault();
      commitDraft();
    }
  });

  // Theme toggle — always flips to the opposite scheme, returning to auto
  // (no root class) whenever that matches the OS preference.
  function getOsTheme() {
    return typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function getStoredTheme() {
    try {
      const t = localStorage.getItem(THEME_STORAGE_KEY);
      if (t === "light" || t === "dark") return t;
    } catch (err) {}
    return "auto";
  }

  function applyTheme(mode) {
    const clean = mode === "light" || mode === "dark" ? mode : "auto";
    if (document.documentElement) {
      document.documentElement.classList.remove("theme-light", "theme-dark");
      if (clean !== "auto") {
        document.documentElement.classList.add(`theme-${clean}`);
      }
    }
    try {
      if (clean === "auto") localStorage.removeItem(THEME_STORAGE_KEY);
      else localStorage.setItem(THEME_STORAGE_KEY, clean);
    } catch (err) {}
  }

  document.getElementById("btn-theme-toggle")?.addEventListener("click", () => {
    const osTheme = getOsTheme();
    const stored = getStoredTheme();
    const current = stored === "auto" ? osTheme : stored;
    const target = current === "dark" ? "light" : "dark";
    applyTheme(target === osTheme ? "auto" : target);
  });

  // Initial theme, render & scan presets/index.json
  applyTheme(getStoredTheme());
  render();
  loadPresetsFromDirectory(false);
})();
