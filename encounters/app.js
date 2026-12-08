(() => {
  "use strict";

  const STORAGE_KEY = "draw-steel-encounter-ledger-v1";
  const THEME_STORAGE_KEY = "draw-steel-encounter-theme";
  const PRESETS_BASE_DIR = "presets/";
  const PRESETS_MANIFEST = "presets/index.json";
  const CAMPAIGNS_STORAGE_KEY = "draw-steel-campaigns-v1";
  const ALL_TOOL_STORAGE_KEYS = [
    "draw-steel-encounter-ledger-v1",
    "draw-steel-negotiation-ledger-v1",
    "draw-steel-respite-clocks-v1"
  ];
  const DEFAULT_CAMPAIGN_ID = "default";
  const DEFAULT_CAMPAIGN_NAME = "Default Campaign";

  const CONDITIONS = [
    "Bleeding",
    "Dazed",
    "Frightened",
    "Grabbed",
    "Prone",
    "Restrained",
    "Slowed",
    "Taunted",
    "Weakened"
  ];

  const BASIC_MALICE_MOVES = [
    {
      id: "basic-brutal-effectiveness",
      name: "Brutal Effectiveness",
      cost: "3",
      effect: "At the start of any monster's turn: the next ability the monster uses with a potency has that potency increased by 1."
    },
    {
      id: "basic-malicious-strike",
      name: "Malicious Strike",
      cost: "5+",
      noConsecutiveRounds: true,
      effect: "At the start of any monster's turn: next strike deals extra damage to one target equal to the monster's highest characteristic (+1 per extra Malice spent, max 3× highest characteristic). Cannot be used two rounds in a row."
    }
  ];

  const DELIAN_TOMB_PREGENS = [
    {
      name: "Dwarf Fury",
      ancestry: "Dwarf",
      heroClass: "Fury (Berserker)",
      stats: { M: 2, A: 2, R: -1, I: 1, P: 1 },
      stability: 3,
      maxStamina: 33,
      speed: 6,
      starter: true,
      notes: "Size 1M · Recoveries 10 (11) · Resource: Ferocity · Panther Kit · Grounded (+1 stab), Spark Off Your Skin (+6 Stamina)."
    },
    {
      name: "High Elf Tactician",
      ancestry: "High Elf",
      heroClass: "Tactician (Vanguard)",
      stats: { M: 2, A: 1, R: 2, I: -1, P: 1 },
      stability: 1,
      maxStamina: 33,
      speed: 6,
      starter: true,
      notes: "Size 1M · Recoveries 10 (11) · Resource: Focus · Mark grants edge to allies in line of effect."
    },
    {
      name: "Orc Conduit",
      ancestry: "Orc",
      heroClass: "Conduit (Life & Sun)",
      stats: { M: 1, A: -1, R: 1, I: 2, P: 2 },
      stability: 1,
      maxStamina: 18,
      speed: 5,
      starter: true,
      notes: "Size 1M · Recoveries 8 (6) · Resource: Piety · Healing Grace (R12 maneuver: spend Recovery; +1 Piety for extra target / end condition / stand up)."
    },
    {
      name: "Polder Elementalist",
      ancestry: "Polder",
      heroClass: "Elementalist (Fire)",
      stats: { M: -1, A: 1, R: 2, I: 2, P: 1 },
      stability: 0,
      maxStamina: 18,
      speed: 5,
      starter: true,
      notes: "Size 1S · Recoveries 8 (6) · Resource: Essence · Acolyte of Fire (+1 rolled fire/magic dmg) · Viscous Fire (R10: 6/9/11 fire + push 2/3/4)."
    },
    {
      name: "Polder Shadow",
      ancestry: "Polder",
      heroClass: "Shadow (Black Ash)",
      stats: { M: -1, A: 2, R: 2, I: 1, P: 1 },
      stability: 0,
      maxStamina: 21,
      speed: 7,
      starter: true,
      notes: "Size 1S · Recoveries 8 (7) · Disengage 3 · Resource: Insight · Heroic abilities cost 1 less Insight with an edge."
    },
    {
      name: "Human Censor",
      ancestry: "Human",
      heroClass: "Censor (Paragon)",
      stats: { M: 2, A: -1, R: 1, I: 1, P: 2 },
      stability: 1,
      maxStamina: 30,
      speed: 5,
      starter: false,
      notes: "Size 1M · Recoveries 14 (10) · Resource: Wrath · Judgment free triggered actions (stop shift, impose bane, -1 potency, taunt)."
    },
    {
      name: "Human Null",
      ancestry: "Human",
      heroClass: "Null (Metakinetic)",
      stats: { M: 1, A: 2, R: 0, I: 2, P: 0 },
      stability: 1,
      maxStamina: 27,
      speed: 7,
      starter: false,
      notes: "Size 1M · Recoveries 10 (9) · Disengage 3 · Resource: Discipline · Gains +1 Discipline first time Director spends Malice each round."
    },
    {
      name: "Human Talent",
      ancestry: "Human",
      heroClass: "Talent (Telepath)",
      stats: { M: -1, A: 1, R: 2, I: 1, P: 2 },
      stability: 0,
      maxStamina: 18,
      speed: 5,
      starter: false,
      notes: "Size 1M · Recoveries 10 (6) · Resource: Clarity (can go down to -3 Strained) · Kinetic Grip (R12 slide 4/6/8)."
    },
    {
      name: "Wode Elf Troubadour",
      ancestry: "Wode Elf",
      heroClass: "Troubadour (Virtuoso)",
      stats: { M: 1, A: 2, R: 1, I: -1, P: 2 },
      stability: 0,
      maxStamina: 21,
      speed: 9,
      starter: false,
      notes: "Size 1M · Recoveries 8 (7) · Disengage 2 · Resource: Drama · Swashbuckler Kit."
    }
  ];

  // =========================================================================
  // Utilities
  // =========================================================================

  function uid(prefix = "id") {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return `${prefix}-${window.crypto.randomUUID()}`;
    }
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function clamp(n, min, max) {
    const num = Number(n);
    if (Number.isNaN(num)) return min;
    return Math.max(min, Math.min(max, num));
  }

  function intOr(val, fallback = 0) {
    const n = parseInt(val, 10);
    return Number.isNaN(n) ? fallback : n;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatMod(n) {
    const num = intOr(n, 0);
    return num > 0 ? `+${num}` : String(num);
  }

  function parseMaliceCost(costRaw) {
    const str = String(costRaw == null ? "1" : costRaw).trim();
    const rangeMatch = str.match(/(\d+)\s*[-–]\s*(\d+)(\+?)/);
    if (rangeMatch) {
      const min = Math.max(1, parseInt(rangeMatch[1], 10));
      const high = Math.max(min, parseInt(rangeMatch[2], 10));
      const openEnded = Boolean(rangeMatch[3]);
      return {
        min,
        max: openEnded ? null : high,
        suggestedMax: high,
        variable: true,
        label: str
      };
    }
    const plusMatch = str.match(/(\d+)\s*\+/);
    if (plusMatch) {
      const min = Math.max(1, parseInt(plusMatch[1], 10));
      return {
        min,
        max: null,
        suggestedMax: min + 4,
        variable: true,
        label: str
      };
    }
    const numMatch = str.match(/(\d+)/);
    const fixed = numMatch ? Math.max(1, parseInt(numMatch[1], 10)) : 1;
    return {
      min: fixed,
      max: fixed,
      suggestedMax: fixed,
      variable: false,
      label: String(fixed)
    };
  }

  function titleFromFilename(filename) {
    const base = String(filename || "Presets")
      .split("/")
      .pop()
      .replace(/\.json$/i, "");
    return (
      base
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
        .trim() || "Presets"
    );
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // =========================================================================
  // Data Factories & Normalization
  // =========================================================================

  function createPc(template = {}) {
    const stats = template.stats || {};
    return {
      id: template.id || uid("pc"),
      name: String(template.name || "Unnamed Hero").trim(),
      ancestry: String(template.ancestry || "").trim(),
      heroClass: String(template.heroClass || "").trim(),
      stats: {
        M: clamp(intOr(stats.M ?? template.M, 0), -5, 10),
        A: clamp(intOr(stats.A ?? template.A, 0), -5, 10),
        R: clamp(intOr(stats.R ?? template.R, 0), -5, 10),
        I: clamp(intOr(stats.I ?? template.I, 0), -5, 10),
        P: clamp(intOr(stats.P ?? template.P, 0), -5, 10)
      },
      stability: clamp(intOr(template.stability, 0), 0, 20),
      maxStamina: clamp(intOr(template.maxStamina, 21), 1, 999),
      speed: clamp(intOr(template.speed, 5), 0, 30),
      notes: String(template.notes || "")
    };
  }

  function normalizeMaliceMove(m = {}) {
    return {
      id: m.id || uid("mm"),
      name: String(m.name || "").trim(),
      cost: String(m.cost == null ? "3" : m.cost).trim() || "3",
      effect: String(m.effect || "").trim()
    };
  }

  function normalizeReaction(r = {}) {
    return {
      id: r.id || uid("rx"),
      name: String(r.name || "").trim(),
      trigger: String(r.trigger || "").trim(),
      effect: String(r.effect || "").trim()
    };
  }

  function normalizeVillainAction(va = {}, idx = 0) {
    return {
      id: va.id || uid("va"),
      order: clamp(intOr(va.order, idx + 1), 1, 9),
      name: String(va.name || "").trim(),
      effect: String(va.effect || "").trim()
    };
  }

  function normalizeGroupBlueprint(raw = {}) {
    const kind =
      raw.kind === "single" || raw.kind === "normal" || raw.kind === "minion"
        ? raw.kind
        : "normal";

    const base = {
      id: raw.id || uid("grp"),
      kind,
      name: String(raw.name || (kind === "single" ? "Named Foe" : kind === "minion" ? "Minion Squad" : "Enemy Group")).trim(),
      minHeroes: clamp(intOr(raw.minHeroes, 0), 0, 20),
      isReinforcement: Boolean(raw.isReinforcement),
      reinforcementNote: String(raw.reinforcementNote || "").trim(),
      notes: String(raw.notes || "")
    };

    if (kind === "single") {
      return {
        ...base,
        role: String(raw.role || "").trim(),
        stamina: clamp(intOr(raw.stamina, 40), 1, 9999),
        isSolo: Boolean(raw.isSolo),
        isCaptain: Boolean(raw.isCaptain),
        endEffectDamage: clamp(intOr(raw.endEffectDamage, 0), 0, 999),
        attachedToGroupId: String(raw.attachedToGroupId || ""),
        reactions: Array.isArray(raw.reactions) ? raw.reactions.map(normalizeReaction) : [],
        maliceMoves: Array.isArray(raw.maliceMoves) ? raw.maliceMoves.map(normalizeMaliceMove) : [],
        villainActions: Array.isArray(raw.villainActions)
          ? raw.villainActions.map((va, i) => normalizeVillainAction(va, i))
          : []
      };
    }

    if (kind === "minion") {
      return {
        ...base,
        count: clamp(intOr(raw.count, 4), 1, 32),
        perMinionStamina: clamp(intOr(raw.perMinionStamina, 4), 1, 999),
        withCaptain: String(raw.withCaptain || "").trim()
      };
    }

    return {
      ...base,
      count: clamp(intOr(raw.count, 2), 1, 20),
      stamina: clamp(intOr(raw.stamina, 15), 1, 9999)
    };
  }

  function createEncounter(template = {}, preserveIds = false) {
    const rawGroups = Array.isArray(template.groups) ? template.groups : [];
    const idMap = new Map();

    const groups = rawGroups.map((g) => {
      const normalized = normalizeGroupBlueprint(g);
      const newId = preserveIds && g.id ? g.id : uid("grp");
      if (g.id) idMap.set(g.id, newId);
      normalized.id = newId;
      return normalized;
    });

    // Remap captain -> minion attachments safely
    const minionIds = new Set(groups.filter((g) => g.kind === "minion").map((g) => g.id));
    groups.forEach((g) => {
      if (g.kind === "single" && g.attachedToGroupId) {
        const mapped = idMap.get(g.attachedToGroupId) || g.attachedToGroupId;
        g.attachedToGroupId = minionIds.has(mapped) ? mapped : "";
        if (g.attachedToGroupId) g.isCaptain = true;
      }
    });

    return {
      id: preserveIds && template.id ? template.id : uid("enc"),
      name: String(template.name || "Untitled Encounter").trim(),
      folder: String(template.folder ?? template.group ?? "").trim(),
      subtitle: String(template.subtitle || "").trim(),
      notes: String(template.notes || ""),
      maliceMoves: Array.isArray(template.maliceMoves)
        ? template.maliceMoves.map((m) => normalizeMaliceMove(preserveIds ? m : { ...m, id: undefined }))
        : [],
      groups,
      run: preserveIds && template.run ? normalizeRunState(template.run) : null
    };
  }

  function normalizeRunState(raw) {
    if (!raw || typeof raw !== "object") return null;
    const round = clamp(intOr(raw.round, 1), 1, 999);
    const startingSide = raw.startingSide === "enemies" ? "enemies" : "party";
    const advisorySide = raw.advisorySide === "enemies" ? "enemies" : "party";
    return {
      round,
      startingSide,
      advisorySide,
      startingVictories: clamp(intOr(raw.startingVictories, 0), 0, 99),
      malice: clamp(intOr(raw.malice, 0), 0, 999),
      maliciousStrikeLastRound: intOr(raw.maliciousStrikeLastRound, 0),
      villainActionUsedThisRound: Boolean(raw.villainActionUsedThisRound),
      pcs: Array.isArray(raw.pcs)
        ? raw.pcs.map((p) => ({
            ...createPc({ ...p, id: p.pcId || p.id }),
            pcId: p.pcId || p.id || uid("pc"),
            acted: Boolean(p.acted),
            reactionUsed: Boolean(p.reactionUsed),
            isOut: Boolean(p.isOut)
          }))
        : [],
      groups: Array.isArray(raw.groups) ? raw.groups.map(normalizeRunGroup) : [],
      log: Array.isArray(raw.log) ? raw.log.slice(0, 80) : [],
      undoStack: Array.isArray(raw.undoStack) ? raw.undoStack.slice(-30) : []
    };
  }

  function normalizeRunGroup(g = {}) {
    const kind =
      g.kind === "single" || g.kind === "normal" || g.kind === "minion"
        ? g.kind
        : "normal";
    const isSolo = kind === "single" && Boolean(g.isSolo);
    const defaultTurns = isSolo ? [false, false] : [false];
    const turnsTaken = Array.isArray(g.turnsTaken)
      ? defaultTurns.map((_, i) => Boolean(g.turnsTaken[i]))
      : defaultTurns;

    const base = {
      id: g.id || uid("grp"),
      kind,
      name: String(g.name || "Enemy"),
      notes: String(g.notes || ""),
      minHeroes: clamp(intOr(g.minHeroes, 0), 0, 20),
      isReinforcement: Boolean(g.isReinforcement),
      deployed: g.deployed !== undefined ? Boolean(g.deployed) : !g.isReinforcement,
      reinforcementNote: String(g.reinforcementNote || ""),
      turnsTaken,
      reactionUsed: Boolean(g.reactionUsed)
    };

    if (kind === "single") {
      const maxStamina = clamp(intOr(g.maxStamina ?? g.stamina, 40), 1, 9999);
      return {
        ...base,
        role: String(g.role || ""),
        maxStamina,
        currentStamina: clamp(intOr(g.currentStamina ?? maxStamina, maxStamina), 0, maxStamina),
        isSolo,
        isCaptain: Boolean(g.isCaptain),
        endEffectDamage: clamp(intOr(g.endEffectDamage, 0), 0, 999),
        attachedToGroupId: String(g.attachedToGroupId || ""),
        reactions: Array.isArray(g.reactions) ? g.reactions.map(normalizeReaction) : [],
        maliceMoves: Array.isArray(g.maliceMoves) ? g.maliceMoves.map(normalizeMaliceMove) : [],
        villainActions: Array.isArray(g.villainActions)
          ? g.villainActions.map((va, i) => ({
              ...normalizeVillainAction(va, i),
              used: Boolean(va.used)
            }))
          : [],
        conditions: Array.isArray(g.conditions) ? g.conditions.filter((c) => CONDITIONS.includes(c)) : []
      };
    }

    if (kind === "minion") {
      const count = clamp(intOr(g.count, 4), 1, 32);
      const perMinionStamina = clamp(intOr(g.perMinionStamina, 4), 1, 999);
      const maxPool = clamp(intOr(g.maxPool, count * perMinionStamina), 1, 99999);
      return {
        ...base,
        count,
        perMinionStamina,
        maxPool,
        currentPool: clamp(intOr(g.currentPool ?? maxPool, maxPool), 0, maxPool),
        withCaptain: String(g.withCaptain || ""),
        conditions: Array.isArray(g.conditions) ? g.conditions.filter((c) => CONDITIONS.includes(c)) : []
      };
    }

    // normal
    const count = clamp(intOr(g.count, 2), 1, 20);
    const maxStamina = clamp(intOr(g.maxStamina ?? g.stamina, 15), 1, 9999);
    const members = Array.isArray(g.members) && g.members.length
      ? g.members.map((m, idx) => {
          const mMax = clamp(intOr(m.maxStamina, maxStamina), 1, 9999);
          return {
            idx: idx + 1,
            label: String(m.label || `#${idx + 1}`),
            maxStamina: mMax,
            currentStamina: clamp(intOr(m.currentStamina ?? mMax, mMax), 0, mMax),
            conditions: Array.isArray(m.conditions) ? m.conditions.filter((c) => CONDITIONS.includes(c)) : []
          };
        })
      : Array.from({ length: count }, (_, idx) => ({
          idx: idx + 1,
          label: `#${idx + 1}`,
          maxStamina,
          currentStamina: maxStamina,
          conditions: []
        }));

    return {
      ...base,
      count: members.length,
      maxStamina,
      members
    };
  }

  function createRunFromEncounter(enc, selectedPcIds, startingSide, victories) {
    const selectedSet = new Set(selectedPcIds);
    const pcs = state.party
      .filter((p) => selectedSet.has(p.id))
      .map((p) => ({
        ...deepClone(p),
        pcId: p.id,
        acted: false,
        reactionUsed: false,
        isOut: false
      }));

    const heroCount = pcs.length;
    const scaledOffBoard = [];

    const groups = enc.groups.map((g) => {
      const belowMin = g.minHeroes > 0 && heroCount < g.minHeroes;
      if (belowMin && !g.isReinforcement) {
        scaledOffBoard.push(`${g.name} (${g.minHeroes}+)`);
      }
      const deployed = !g.isReinforcement && !belowMin;
      if (g.kind === "single") {
        return normalizeRunGroup({
          ...deepClone(g),
          maxStamina: g.stamina,
          currentStamina: g.stamina,
          deployed,
          turnsTaken: g.isSolo ? [false, false] : [false],
          reactionUsed: false,
          conditions: [],
          villainActions: (g.villainActions || []).map((va) => ({ ...va, used: false }))
        });
      }
      if (g.kind === "minion") {
        const maxPool = g.count * g.perMinionStamina;
        return normalizeRunGroup({
          ...deepClone(g),
          maxPool,
          currentPool: maxPool,
          deployed,
          turnsTaken: [false],
          reactionUsed: false,
          conditions: []
        });
      }
      return normalizeRunGroup({
        ...deepClone(g),
        maxStamina: g.stamina,
        deployed,
        turnsTaken: [false],
        reactionUsed: false,
        members: Array.from({ length: g.count }, (_, idx) => ({
          idx: idx + 1,
          label: `#${idx + 1}`,
          maxStamina: g.stamina,
          currentStamina: g.stamina,
          conditions: []
        }))
      });
    });

    const vic = clamp(intOr(victories, 0), 0, 99);
    const startMalice = vic + pcs.length + 1;

    return {
      round: 1,
      startingSide,
      advisorySide: startingSide,
      startingVictories: vic,
      malice: startMalice,
      maliciousStrikeLastRound: 0,
      villainActionUsedThisRound: false,
      pcs,
      groups,
      log: [
        ...(scaledOffBoard.length
          ? [
              {
                round: 1,
                text: `Moved to Reinforcements for ${heroCount}-hero party: ${scaledOffBoard.join(", ")}.`
              }
            ]
          : []),
        {
          round: 1,
          text: `Encounter launched (${pcs.length} hero${pcs.length === 1 ? "" : "es"}, ${startingSide === "party" ? "Party" : "Enemies"} first, ${startMalice} starting Malice = ${vic} Victories + ${pcs.length} heroes + Rd 1).`
        }
      ],
      undoStack: []
    };
  }

  // =========================================================================
  // Shared Campaign Registry & Persistence
  // =========================================================================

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
      showToast("Could not save campaigns to localStorage");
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

  function loadState(campaignId = campaignRegistry.activeId) {
    try {
      const raw = localStorage.getItem(storageKeyForCampaign(STORAGE_KEY, campaignId));
      if (raw) {
        const parsed = JSON.parse(raw);
        const party = Array.isArray(parsed.party) ? parsed.party.map(createPc) : [];
        const encounters = Array.isArray(parsed.encounters)
          ? parsed.encounters.map((e) => createEncounter(e, true))
          : [];
        const activeEncounterId =
          encounters.some((e) => e.id === parsed.activeEncounterId)
            ? parsed.activeEncounterId
            : encounters[0]?.id || null;
        const activeView =
          parsed.activeView === "party" || parsed.activeView === "encounter"
            ? parsed.activeView
            : "encounter";
        return {
          party,
          encounters,
          activeView,
          activeEncounterId,
          lastVictories: clamp(intOr(parsed.lastVictories, 0), 0, 99),
          openSavedGroups: Array.isArray(parsed.openSavedGroups)
            ? parsed.openSavedGroups.filter((g) => typeof g === "string" && g.trim())
            : []
        };
      }
    } catch (err) {
      // ignore corrupt storage
    }
    return {
      party: [],
      encounters: [],
      activeView: "encounter",
      activeEncounterId: null,
      lastVictories: 0,
      openSavedGroups: []
    };
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(
        storageKeyForCampaign(STORAGE_KEY, campaignRegistry.activeId),
        JSON.stringify(state)
      );
    } catch (err) {
      showToast("Could not save to localStorage");
    }
  }

  // Transient UI state (not persisted)
  const ui = {
    editingEncounterId: null,     // null or encounter id (or "__new__")
    encounterDraft: null,         // working draft during encounter setup
    editingPcId: null,            // null, pc id, or "__new__"
    pcDraft: null,
    launchDraft: null,            // { encounterId, selectedPcIds: Set, initMode, chosenSide, rollResult, victories }
    activeEnemyDialogGroupId: null,
    minionDamageMode: "direct",   // "direct" | "area"
    minionAreaDmg: 5,
    minionAreaTargets: 2,
    minionAreaMod: 0,
    activePcDialogId: null,
    activeMaliceModal: null,      // { move, sourceLabel, isBasic, min, max, suggestedMax, chosenCost }
    mergeDraft: null,             // { baseEncounterId, mode: "saved"|"live", selectedIds: Set, filter, newName, customNameTouched, saveMode: "new"|"into", deleteSources, asReinforcements }
    lastMalicePreview: null,      // { title, cost, effect, source }
    notesOpen: false,
    renamingCampaignId: null
  };

  function resetUiForCampaignSwitch() {
    ui.editingEncounterId = null;
    ui.encounterDraft = null;
    ui.editingPcId = null;
    ui.pcDraft = null;
    ui.launchDraft = null;
    ui.activeEnemyDialogGroupId = null;
    ui.activePcDialogId = null;
    ui.activeMaliceModal = null;
    ui.mergeDraft = null;
    ui.lastMalicePreview = null;
    ui.notesOpen = false;
    ["enemy-dialog", "pc-dialog", "malice-dialog", "merge-dialog"].forEach(closeDialog);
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
    renderSidebar();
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
      renderSidebar();
    }
    refreshCampaignDialog();
    showToast(`Deleted campaign "${target.name}"`);
  }

  let presetState = {
    status: "loading",
    isFileProtocolError: false,
    warnings: [],
    packs: [] // [{ id, file, title, presets: [...], party: [...] }]
  };

  // =========================================================================
  // Presets Discovery (presets/index.json + local file picker)
  // =========================================================================

  function parseManifestEntries(data) {
    const rawList = Array.isArray(data)
      ? data
      : Array.isArray(data?.files)
      ? data.files
      : Array.isArray(data?.presets)
      ? data.presets
      : null;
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
    let presets = [];
    let party = [];
    let title = fallbackTitle;

    if (Array.isArray(data)) {
      presets = data;
    } else if (data && typeof data === "object") {
      if (typeof data.title === "string" && data.title.trim()) {
        title = data.title.trim();
      }
      if (Array.isArray(data.presets)) presets = data.presets;
      else if (Array.isArray(data.encounters)) presets = data.encounters;
      else if (typeof data.name === "string" && Array.isArray(data.groups)) presets = [data];

      if (Array.isArray(data.party)) party = data.party;
      else if (Array.isArray(data.pregens)) party = data.pregens;
    }

    if (!presets.length && !party.length) {
      throw new Error(`No encounters or party found in ${file}`);
    }

    return {
      id: file,
      file,
      title,
      presets: presets.filter((x) => x && typeof x === "object"),
      party: party.filter((x) => x && typeof x === "object")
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
      if (typeof fetch !== "function") throw new Error("fetch unavailable");
      const manifestResp = await fetch(PRESETS_MANIFEST, { cache: "no-store" });
      if (!manifestResp.ok) throw new Error(`HTTP ${manifestResp.status}`);
      const manifestData = await manifestResp.json();
      const entries = parseManifestEntries(manifestData);

      const results = await Promise.allSettled(
        entries.map(async (entry) => {
          const url = resolvePresetUrl(entry.file);
          const resp = await fetch(url, { cache: "no-store" });
          if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${url}`);
          const json = await resp.json();
          const pack = parsePresetPack(json, entry.titleOverride || titleFromFilename(entry.file), entry.file);
          if (entry.titleOverride) pack.title = entry.titleOverride;
          return pack;
        })
      );

      const loadedPacks = [];
      const warnings = [];
      results.forEach((res, idx) => {
        if (res.status === "fulfilled") loadedPacks.push(res.value);
        else warnings.push(`Could not load ${entries[idx].file}`);
      });

      presetState.packs = loadedPacks;
      presetState.warnings = warnings;
      presetState.status = "ready";
      render();
      if (showFeedback) {
        const total = loadedPacks.reduce((acc, p) => acc + p.presets.length, 0);
        showToast(`Scanned ${loadedPacks.length} preset file(s) (${total} encounters)`);
      }
    } catch (err) {
      presetState.status = "error";
      presetState.isFileProtocolError = window.location?.protocol === "file:";
      presetState.warnings = [];
      render();
      if (showFeedback) showToast("Could not scan presets/index.json");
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
          if (file.name.toLowerCase() === "index.json" && Array.isArray(json) && json.every((x) => typeof x === "string")) {
            return;
          }
          const pack = parsePresetPack(json, titleFromFilename(file.name), file.name);
          const idx = presetState.packs.findIndex((p) => p.file === pack.file);
          if (idx >= 0) presetState.packs[idx] = pack;
          else presetState.packs.push(pack);
          presetState.status = "ready";
          loadedCount += 1;
        } catch (err) {
          presetState.warnings.push(`Invalid JSON: ${file.name}`);
        } finally {
          remaining -= 1;
          if (remaining === 0) {
            render();
            showToast(loadedCount > 0 ? `Loaded ${loadedCount} preset pack(s)` : "No valid preset JSON files found");
          }
        }
      };
      reader.readAsText(file);
    });
  }

  // =========================================================================
  // Combat Logic & Draw Steel Rule Helpers
  // =========================================================================

  function getActiveEncounter() {
    return state.encounters.find((e) => e.id === state.activeEncounterId) || null;
  }

  function isGroupDefeated(g) {
    if (g.kind === "single") return g.currentStamina <= 0;
    if (g.kind === "minion") return g.currentPool <= 0;
    return g.members.every((m) => m.currentStamina <= 0);
  }

  function getMinionAliveCount(g) {
    if (g.kind !== "minion" || g.currentPool <= 0) return 0;
    return Math.ceil(g.currentPool / g.perMinionStamina);
  }

  function isWinded(current, max) {
    return current > 0 && current <= Math.floor(max / 2);
  }

  function getAttachedCaptain(run, minionGroupId) {
    return (
      run.groups.find(
        (g) =>
          g.kind === "single" &&
          g.deployed &&
          !isGroupDefeated(g) &&
          g.attachedToGroupId === minionGroupId
      ) || null
    );
  }

  function getCaptainSquad(run, captainGroup) {
    if (!captainGroup || captainGroup.kind !== "single" || !captainGroup.attachedToGroupId) return null;
    const sq = run.groups.find((g) => g.id === captainGroup.attachedToGroupId);
    if (!sq || sq.kind !== "minion" || !sq.deployed || isGroupDefeated(sq)) return null;
    return sq;
  }

  function cleanupCaptainLinks(run, logEntries = []) {
    run.groups.forEach((g) => {
      if (g.kind === "single" && g.attachedToGroupId) {
        const sq = run.groups.find((x) => x.id === g.attachedToGroupId);
        if (!sq || sq.kind !== "minion" || isGroupDefeated(sq) || !sq.deployed) {
          if (sq && !isGroupDefeated(g) && g.deployed) {
            logEntries.push(`${g.name} detached from fallen squad ${sq.name} and now acts independently.`);
          }
          g.attachedToGroupId = "";
        }
      }
    });
  }

  function getInitiativeEnemyUnits(run) {
    // Deployed, non-defeated groups; Captains attached to living deployed Minion squads share that squad's turn!
    const units = [];
    run.groups.forEach((g) => {
      if (!g.deployed || isGroupDefeated(g)) return;
      if (g.kind === "single" && getCaptainSquad(run, g)) {
        // Represented on their minion squad's shared turn chip
        return;
      }
      const attachedCaptain = g.kind === "minion" ? getAttachedCaptain(run, g.id) : null;
      units.push({
        group: g,
        attachedCaptain
      });
    });
    return units;
  }

  function getRoundTurnSummary(run) {
    const livingPcs = run.pcs.filter((p) => !p.isOut);
    const pcsUnacted = livingPcs.filter((p) => !p.acted).length;

    const enemyUnits = getInitiativeEnemyUnits(run);
    let enemyTurnsTotal = 0;
    let enemyTurnsLeft = 0;
    enemyUnits.forEach(({ group }) => {
      enemyTurnsTotal += group.turnsTaken.length;
      enemyTurnsLeft += group.turnsTaken.filter((t) => !t).length;
    });

    const roundComplete = pcsUnacted === 0 && enemyTurnsLeft === 0 && (livingPcs.length > 0 || enemyTurnsTotal > 0);
    return {
      livingPcCount: livingPcs.length,
      pcsUnacted,
      enemyTurnsTotal,
      enemyTurnsLeft,
      roundComplete
    };
  }

  function pushUndo(run) {
    const snapshot = deepClone({ ...run, undoStack: undefined });
    run.undoStack.push(JSON.stringify(snapshot));
    if (run.undoStack.length > 30) run.undoStack.shift();
  }

  function addLog(run, text) {
    run.log.unshift({ round: run.round, text });
    if (run.log.length > 80) run.log.length = 80;
  }

  function undoRunAction() {
    const enc = getActiveEncounter();
    if (!enc || !enc.run || !enc.run.undoStack.length) return;
    const prevJson = enc.run.undoStack.pop();
    const stackCopy = enc.run.undoStack.slice();
    try {
      const restored = normalizeRunState(JSON.parse(prevJson));
      restored.undoStack = stackCopy;
      enc.run = restored;
      saveState();
      render();
      refreshOpenDialogs();
      showToast("Undid last action");
    } catch (err) {
      showToast("Could not undo");
    }
  }

  function advanceRound() {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    pushUndo(run);

    run.round += 1;
    const livingHeroes = run.pcs.filter((p) => !p.isOut).length;
    const maliceGain = livingHeroes + run.round;
    run.malice += maliceGain;
    run.advisorySide = run.startingSide;
    run.villainActionUsedThisRound = false;

    run.pcs.forEach((p) => {
      p.acted = false;
      p.reactionUsed = false;
    });

    run.groups.forEach((g) => {
      g.turnsTaken = g.kind === "single" && g.isSolo ? [false, false] : [false];
      g.reactionUsed = false;
    });

    addLog(
      run,
      `Round ${run.round} begins — +${maliceGain} Malice (${livingHeroes} living hero${livingHeroes === 1 ? "" : "es"} + Rd ${run.round}). Total Malice: ${run.malice}.`
    );
    saveState();
    render();
    refreshOpenDialogs();
    showToast(`Round ${run.round} · +${maliceGain} Malice (Total: ${run.malice})`);
  }

  function togglePcTurn(pcId) {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const pc = run.pcs.find((p) => p.pcId === pcId);
    if (!pc || pc.isOut) return;

    pushUndo(run);
    pc.acted = !pc.acted;
    if (pc.acted) {
      const summary = getRoundTurnSummary(run);
      if (summary.enemyTurnsLeft > 0) run.advisorySide = "enemies";
      else if (summary.pcsUnacted > 0) run.advisorySide = "party";
      addLog(run, `${pc.name} took their turn.`);
    }
    saveState();
    render();
    refreshOpenDialogs();
  }

  function togglePcReaction(pcId) {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const pc = run.pcs.find((p) => p.pcId === pcId);
    if (!pc) return;
    pushUndo(run);
    pc.reactionUsed = !pc.reactionUsed;
    saveState();
    render();
    refreshOpenDialogs();
  }

  function togglePcOut(pcId) {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const pc = run.pcs.find((p) => p.pcId === pcId);
    if (!pc) return;
    pushUndo(run);
    pc.isOut = !pc.isOut;
    addLog(
      run,
      pc.isOut
        ? `${pc.name} marked Out/Dead (no longer generates round Malice).`
        : `${pc.name} returned to battle (resumes generating round Malice).`
    );
    saveState();
    render();
    refreshOpenDialogs();
  }

  function toggleEnemyTurn(groupId, turnIndex = 0) {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const g = run.groups.find((x) => x.id === groupId);
    if (!g || !g.deployed || isGroupDefeated(g)) return;

    pushUndo(run);
    const idx = clamp(turnIndex, 0, g.turnsTaken.length - 1);
    const nextVal = !g.turnsTaken[idx];
    g.turnsTaken[idx] = nextVal;

    // If minion squad has an attached captain, mirror turn acted state on captain
    if (g.kind === "minion") {
      const cap = getAttachedCaptain(run, g.id);
      if (cap) cap.turnsTaken[0] = nextVal;
    }

    if (nextVal) {
      const summary = getRoundTurnSummary(run);
      if (summary.pcsUnacted > 0) run.advisorySide = "party";
      else if (summary.enemyTurnsLeft > 0) run.advisorySide = "enemies";
      const suffix = g.kind === "single" && g.isSolo ? ` (Turn ${idx + 1})` : "";
      const cap = g.kind === "minion" ? getAttachedCaptain(run, g.id) : null;
      addLog(run, `${g.name}${cap ? ` + ${cap.name}` : ""}${suffix} acted.`);
    }
    saveState();
    render();
    refreshOpenDialogs();
  }

  function toggleEnemyReaction(groupId) {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const g = run.groups.find((x) => x.id === groupId);
    if (!g) return;
    pushUndo(run);
    g.reactionUsed = !g.reactionUsed;
    saveState();
    render();
    refreshOpenDialogs();
  }

  function adjustMalice(delta) {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const next = clamp(run.malice + delta, 0, 999);
    if (next === run.malice) return;
    pushUndo(run);
    run.malice = next;
    addLog(run, `Malice adjusted by ${delta > 0 ? "+" : ""}${delta} (now ${run.malice}).`);
    saveState();
    render();
    refreshOpenDialogs();
  }

  function spendMaliceMove(move, sourceLabel, exactCost = null, isBasic = false) {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const parsed = parseMaliceCost(move.cost);
    const cost = exactCost != null ? intOr(exactCost, parsed.min) : parsed.min;

    if (exactCost == null && parsed.variable) {
      ui.activeMaliceModal = {
        move,
        sourceLabel,
        isBasic,
        min: parsed.min,
        max: parsed.max,
        suggestedMax: parsed.suggestedMax,
        chosenCost: parsed.min
      };
      openMaliceDialog();
      return;
    }

    if (cost <= 0 || run.malice < cost) {
      showToast(`Need ${cost} Malice (currently ${run.malice})`);
      return;
    }

    pushUndo(run);
    run.malice = Math.max(0, run.malice - cost);
    if (move.noConsecutiveRounds || move.id === "basic-malicious-strike") {
      run.maliciousStrikeLastRound = run.round;
    }
    ui.lastMalicePreview = {
      title: move.name,
      cost,
      effect: move.effect,
      source: sourceLabel
    };
    addLog(run, `Spent ${cost} Malice on ${move.name}${sourceLabel ? ` (${sourceLabel})` : ""}. Malice left: ${run.malice}.`);
    saveState();
    render();
    refreshOpenDialogs();
    showToast(`Spent ${cost} Malice — ${move.name}`);
  }

  function applySingleDamage(groupId, amount, isHeal = false, customReason = "") {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const g = run.groups.find((x) => x.id === groupId && x.kind === "single");
    if (!g) return;
    const amt = Math.max(0, intOr(amount, 0));
    if (amt === 0) return;

    pushUndo(run);
    const prev = g.currentStamina;
    g.currentStamina = isHeal
      ? clamp(prev + amt, 0, g.maxStamina)
      : clamp(prev - amt, 0, g.maxStamina);

    const extraLogs = [];
    if (g.currentStamina === 0) {
      if (g.attachedToGroupId) {
        const sq = run.groups.find((x) => x.id === g.attachedToGroupId);
        if (sq) extraLogs.push(`${sq.name} lost their Captain (${g.name})!`);
        g.attachedToGroupId = "";
      }
      addLog(run, `${g.name} took ${amt} damage${customReason ? ` (${customReason})` : ""} and dropped to 0 Stamina (Defeated)!`);
    } else if (isHeal) {
      addLog(run, `${g.name} regained ${g.currentStamina - prev} Stamina (${g.currentStamina}/${g.maxStamina}).`);
    } else {
      const becameWinded = !isWinded(prev, g.maxStamina) && isWinded(g.currentStamina, g.maxStamina);
      addLog(
        run,
        `${g.name} took ${amt} damage${customReason ? ` (${customReason})` : ""} (${g.currentStamina}/${g.maxStamina})${becameWinded ? " — Winded!" : ""}.`
      );
    }
    extraLogs.forEach((txt) => addLog(run, txt));

    saveState();
    render();
    if (g.currentStamina === 0 && ui.activeEnemyDialogGroupId === groupId) {
      closeDialog("enemy-dialog");
      ui.activeEnemyDialogGroupId = null;
      showToast(`${g.name} defeated — moved to Defeated section`);
    } else {
      refreshOpenDialogs();
    }
  }

  function applySingleEndEffect(groupId, conditionToRemove = "") {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const g = run.groups.find((x) => x.id === groupId && x.kind === "single");
    if (!g || g.endEffectDamage <= 0) return;

    const amt = g.endEffectDamage;
    pushUndo(run);

    let clearedCond = "";
    if (conditionToRemove) {
      const idx = g.conditions.indexOf(conditionToRemove);
      if (idx >= 0) {
        g.conditions.splice(idx, 1);
        clearedCond = conditionToRemove;
      }
    }

    const prev = g.currentStamina;
    g.currentStamina = clamp(prev - amt, 0, g.maxStamina);

    const extraLogs = [];
    if (g.currentStamina === 0) {
      if (g.attachedToGroupId) {
        const sq = run.groups.find((x) => x.id === g.attachedToGroupId);
        if (sq) extraLogs.push(`${sq.name} lost their Captain (${g.name})!`);
        g.attachedToGroupId = "";
      }
      addLog(
        run,
        `${g.name} used End Effect (−${amt} dmg${clearedCond ? `, cleared ${clearedCond}` : ""}) and dropped to 0 Stamina (Defeated)!`
      );
    } else {
      const becameWinded = !isWinded(prev, g.maxStamina) && isWinded(g.currentStamina, g.maxStamina);
      addLog(
        run,
        `${g.name} used End Effect (−${amt} dmg)${clearedCond ? ` to clear ${clearedCond}` : ""} (${g.currentStamina}/${g.maxStamina})${becameWinded ? " — Winded!" : ""}.`
      );
    }
    extraLogs.forEach((txt) => addLog(run, txt));

    saveState();
    render();
    if (g.currentStamina === 0 && ui.activeEnemyDialogGroupId === groupId) {
      closeDialog("enemy-dialog");
      ui.activeEnemyDialogGroupId = null;
      showToast(`${g.name} defeated — moved to Defeated section`);
    } else {
      refreshOpenDialogs();
      showToast(clearedCond ? `End Effect: cleared ${clearedCond} (−${amt} dmg)` : `End Effect (−${amt} dmg)`);
    }
  }

  function applyNormalMemberDamage(groupId, memberIdx, amount, isHeal = false) {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const g = run.groups.find((x) => x.id === groupId && x.kind === "normal");
    if (!g) return;
    const m = g.members[memberIdx];
    if (!m) return;
    const amt = Math.max(0, intOr(amount, 0));
    if (amt === 0) return;

    pushUndo(run);
    const prev = m.currentStamina;
    m.currentStamina = isHeal
      ? clamp(prev + amt, 0, m.maxStamina)
      : clamp(prev - amt, 0, m.maxStamina);

    const groupDefeated = isGroupDefeated(g);
    if (isHeal) {
      addLog(run, `${g.name} ${m.label} healed +${m.currentStamina - prev} (${m.currentStamina}/${m.maxStamina}).`);
    } else {
      const becameWinded = !isWinded(prev, m.maxStamina) && isWinded(m.currentStamina, m.maxStamina);
      addLog(
        run,
        `${g.name} ${m.label} took ${amt} dmg (${m.currentStamina}/${m.maxStamina})${m.currentStamina === 0 ? " — KO!" : becameWinded ? " — Winded!" : ""}.`
      );
    }

    saveState();
    render();
    if (groupDefeated && ui.activeEnemyDialogGroupId === groupId) {
      closeDialog("enemy-dialog");
      ui.activeEnemyDialogGroupId = null;
      showToast(`${g.name} group defeated!`);
    } else {
      refreshOpenDialogs();
    }
  }

  function calcMinionAreaDamage(g, dmgPerTarget, targetsHit, mod = 0) {
    const alive = getMinionAliveCount(g);
    const S = g.perMinionStamina;
    const K = clamp(intOr(targetsHit, 1), 1, Math.max(1, alive));
    const D = Math.max(0, intOr(dmgPerTarget, 0));
    const rawTotal = D * K;
    const perTargetCapped = Math.min(D, S);
    const baseCapped = perTargetCapped * K;
    const overkillCapped = Math.max(0, rawTotal - baseCapped);
    const finalPoolDmg = Math.max(0, baseCapped + intOr(mod, 0));
    const newPool = clamp(g.currentPool - finalPoolDmg, 0, g.maxPool);
    const newAlive = newPool > 0 ? Math.ceil(newPool / S) : 0;
    const dropped = Math.max(0, alive - newAlive);
    return { alive, K, D, S, rawTotal, baseCapped, overkillCapped, mod: intOr(mod, 0), finalPoolDmg, newPool, newAlive, dropped };
  }

  function applyMinionPoolChange(groupId, amount, isRestore = false, areaMeta = null) {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const g = run.groups.find((x) => x.id === groupId && x.kind === "minion");
    if (!g) return;
    const amt = Math.max(0, intOr(amount, 0));
    if (amt === 0) return;

    pushUndo(run);
    const prevPool = g.currentPool;
    const prevAlive = getMinionAliveCount(g);
    g.currentPool = isRestore
      ? clamp(prevPool + amt, 0, g.maxPool)
      : clamp(prevPool - amt, 0, g.maxPool);
    const newAlive = getMinionAliveCount(g);
    const dropped = Math.max(0, prevAlive - newAlive);

    if (isRestore) {
      addLog(run, `${g.name} squad pool adjusted +${g.currentPool - prevPool} (${g.currentPool}/${g.maxPool}, ${newAlive} alive).`);
    } else if (areaMeta) {
      addLog(
        run,
        `${g.name} squad took ${amt} Area dmg (${areaMeta.K} hit × ${areaMeta.D}${areaMeta.overkillCapped ? `, ${areaMeta.overkillCapped} overkill capped` : ""}) — ${dropped} fell (${g.currentPool}/${g.maxPool}, ${newAlive} left).`
      );
    } else {
      addLog(
        run,
        `${g.name} squad took ${amt} dmg — ${dropped} minion${dropped === 1 ? "" : "s"} fell (${g.currentPool}/${g.maxPool}, ${newAlive} left).`
      );
    }

    const extraLogs = [];
    cleanupCaptainLinks(run, extraLogs);
    extraLogs.forEach((txt) => addLog(run, txt));

    saveState();
    render();
    if (g.currentPool === 0 && ui.activeEnemyDialogGroupId === groupId) {
      closeDialog("enemy-dialog");
      ui.activeEnemyDialogGroupId = null;
      showToast(`${g.name} squad wiped out!`);
    } else {
      refreshOpenDialogs();
    }
  }

  function toggleCondition(groupId, condition, memberIdx = null) {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const g = run.groups.find((x) => x.id === groupId);
    if (!g) return;

    pushUndo(run);
    const target = g.kind === "normal" && memberIdx != null ? g.members[memberIdx] : g;
    if (!target || !Array.isArray(target.conditions)) return;
    const i = target.conditions.indexOf(condition);
    if (i >= 0) target.conditions.splice(i, 1);
    else target.conditions.push(condition);

    saveState();
    render();
    refreshOpenDialogs();
  }

  function toggleVillainAction(groupId, vaId) {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const g = run.groups.find((x) => x.id === groupId && x.kind === "single");
    if (!g) return;
    const va = (g.villainActions || []).find((v) => v.id === vaId);
    if (!va) return;

    pushUndo(run);
    va.used = !va.used;
    if (va.used) {
      run.villainActionUsedThisRound = true;
      addLog(run, `${g.name} used Villain Action ${va.order}: ${va.name}.`);
    } else {
      addLog(run, `Reset Villain Action ${va.order} (${va.name}) on ${g.name}.`);
    }
    saveState();
    render();
    refreshOpenDialogs();
  }

  function setCaptainAttachment(captainId, targetMinionGroupId) {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const cap = run.groups.find((x) => x.id === captainId && x.kind === "single");
    if (!cap) return;

    pushUndo(run);
    if (!targetMinionGroupId) {
      const oldSq = run.groups.find((x) => x.id === cap.attachedToGroupId);
      cap.attachedToGroupId = "";
      addLog(run, `${cap.name} detached from ${oldSq ? oldSq.name : "squad"} and acts independently.`);
    } else {
      const sq = run.groups.find((x) => x.id === targetMinionGroupId && x.kind === "minion");
      if (!sq || isGroupDefeated(sq) || !sq.deployed) return;
      // Strict RAW: a minion squad can have only one captain -> detach any previous captain of that squad
      run.groups.forEach((other) => {
        if (other.kind === "single" && other.id !== cap.id && other.attachedToGroupId === sq.id) {
          other.attachedToGroupId = "";
          addLog(run, `${other.name} replaced as Captain of ${sq.name}.`);
        }
      });
      cap.isCaptain = true;
      cap.attachedToGroupId = sq.id;
      // Align acted state to the squad's current turn state
      cap.turnsTaken[0] = Boolean(sq.turnsTaken[0]);
      addLog(run, `${cap.name} attached as Captain to ${sq.name} (shares initiative turn).`);
    }
    saveState();
    render();
    refreshOpenDialogs();
  }

  function deployReinforcement(groupId) {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const g = run.groups.find((x) => x.id === groupId);
    if (!g || g.deployed) return;

    pushUndo(run);
    g.deployed = true;
    // Also deploy any captain pre-attached to this minion squad (or vice versa) if marked reinforcement together
    const alsoDeployed = [];
    if (g.kind === "minion") {
      run.groups.forEach((other) => {
        if (other.kind === "single" && !other.deployed && other.attachedToGroupId === g.id) {
          other.deployed = true;
          alsoDeployed.push(other.name);
        }
      });
    } else if (g.kind === "single" && g.attachedToGroupId) {
      const sq = run.groups.find((x) => x.id === g.attachedToGroupId);
      if (sq && !sq.deployed) {
        sq.deployed = true;
        alsoDeployed.push(sq.name);
      }
    }
    addLog(
      run,
      `Reinforcements arrived: ${g.name}${alsoDeployed.length ? ` + ${alsoDeployed.join(", ")}` : ""} entered the battle!`
    );
    saveState();
    render();
    showToast(`${g.name} deployed to battle!`);
  }

  function reviveGroup(groupId) {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const g = run.groups.find((x) => x.id === groupId);
    if (!g) return;

    pushUndo(run);
    if (g.kind === "single") {
      g.currentStamina = g.maxStamina;
    } else if (g.kind === "minion") {
      g.currentPool = g.maxPool;
    } else {
      g.members.forEach((m) => {
        m.currentStamina = m.maxStamina;
      });
    }
    g.deployed = true;
    addLog(run, `Revived ${g.name} back to active combat.`);
    saveState();
    render();
    refreshOpenDialogs();
    showToast(`${g.name} revived`);
  }

  function splitNormalMember(groupId, memberIdx, attachToMinionId = "") {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const gIdx = run.groups.findIndex((x) => x.id === groupId && x.kind === "normal");
    if (gIdx < 0) return;
    const g = run.groups[gIdx];
    const m = g.members[memberIdx];
    if (!m) return;

    pushUndo(run);
    const singleName = `${g.name} ${m.label}`.trim();
    const newSingle = normalizeRunGroup({
      id: uid("grp"),
      kind: "single",
      name: singleName,
      role: "",
      maxStamina: m.maxStamina,
      currentStamina: m.currentStamina,
      isSolo: false,
      isCaptain: true,
      attachedToGroupId: "",
      minHeroes: g.minHeroes || 0,
      isReinforcement: g.isReinforcement,
      deployed: g.deployed,
      reinforcementNote: g.reinforcementNote,
      turnsTaken: [Boolean(g.turnsTaken[0])],
      reactionUsed: false,
      reactions: [],
      maliceMoves: [],
      villainActions: [],
      conditions: Array.isArray(m.conditions) ? m.conditions.slice() : [],
      notes: g.notes
    });

    g.members.splice(memberIdx, 1);
    g.count = g.members.length;

    let attachedSquadName = "";
    if (attachToMinionId && newSingle.currentStamina > 0) {
      const sq = run.groups.find(
        (x) => x.id === attachToMinionId && x.kind === "minion" && x.deployed && !isGroupDefeated(x)
      );
      if (sq) {
        run.groups.forEach((other) => {
          if (other.kind === "single" && other.attachedToGroupId === sq.id) {
            other.attachedToGroupId = "";
            addLog(run, `${other.name} replaced as Captain of ${sq.name}.`);
          }
        });
        newSingle.attachedToGroupId = sq.id;
        newSingle.turnsTaken[0] = Boolean(sq.turnsTaken[0]);
        attachedSquadName = sq.name;
      }
    }

    if (g.members.length === 0) {
      run.groups.splice(gIdx, 1, newSingle);
    } else {
      run.groups.splice(gIdx + 1, 0, newSingle);
    }

    addLog(
      run,
      attachedSquadName
        ? `Split ${singleName} out of ${g.name} and attached as Captain of ${attachedSquadName}.`
        : `Split ${singleName} out of ${g.name} as a separate entry.`
    );

    saveState();
    render();

    if (g.members.length === 0) {
      if (attachedSquadName) {
        closeDialog("enemy-dialog");
        ui.activeEnemyDialogGroupId = null;
      } else {
        ui.activeEnemyDialogGroupId = newSingle.id;
        refreshOpenDialogs();
      }
    } else {
      refreshOpenDialogs();
    }

    showToast(
      attachedSquadName
        ? `${singleName} split out → Captain of ${attachedSquadName}`
        : `Split ${singleName} into separate entry`
    );
  }

  function splitNormalGroupAll(groupId) {
    const enc = getActiveEncounter();
    if (!enc || !enc.run) return;
    const run = enc.run;
    const gIdx = run.groups.findIndex((x) => x.id === groupId && x.kind === "normal");
    if (gIdx < 0) return;
    const g = run.groups[gIdx];
    if (!g.members.length) return;

    pushUndo(run);
    const singles = g.members.map((m) =>
      normalizeRunGroup({
        id: uid("grp"),
        kind: "single",
        name: `${g.name} ${m.label}`.trim(),
        role: "",
        maxStamina: m.maxStamina,
        currentStamina: m.currentStamina,
        isSolo: false,
        isCaptain: true,
        attachedToGroupId: "",
        minHeroes: g.minHeroes || 0,
        isReinforcement: g.isReinforcement,
        deployed: g.deployed,
        reinforcementNote: g.reinforcementNote,
        turnsTaken: [Boolean(g.turnsTaken[0])],
        reactionUsed: false,
        reactions: [],
        maliceMoves: [],
        villainActions: [],
        conditions: Array.isArray(m.conditions) ? m.conditions.slice() : [],
        notes: g.notes
      })
    );

    run.groups.splice(gIdx, 1, ...singles);
    addLog(run, `Split ${g.name} into ${singles.length} separate entries (${singles.map((s) => s.name).join(", ")}).`);

    if (ui.activeEnemyDialogGroupId === groupId) {
      closeDialog("enemy-dialog");
      ui.activeEnemyDialogGroupId = null;
    }

    saveState();
    render();
    showToast(`Split ${g.name} into ${singles.length} individual entries`);
  }

  // =========================================================================
  // Rendering — Sidebar
  // =========================================================================

  function getAllSavedFolders() {
    const seen = new Set();
    const out = [];
    state.encounters.forEach((enc) => {
      const f = (enc.folder || "").trim();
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

  function setEncounterFolder(encId, folderName) {
    const enc = state.encounters.find((e) => e.id === encId);
    if (!enc) return;
    const clean = String(folderName || "").trim();
    if ((enc.folder || "") === clean) return;
    enc.folder = clean;
    if (clean) ensureSavedGroupOpen(clean);
    saveState();
    render();
    showToast(clean ? `Moved "${enc.name}" to "${clean}"` : `Removed "${enc.name}" from group`);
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
    const partyBadge = document.getElementById("party-count-badge");
    const partyBtn = document.getElementById("btn-open-party");
    if (partyBadge) partyBadge.textContent = String(state.party.length);
    if (partyBtn) {
      partyBtn.classList.toggle("is-active", state.activeView === "party");
    }

    function renderRunningItem(enc) {
      const isActive = state.activeView === "encounter" && enc.id === state.activeEncounterId;
      const run = enc.run;
      const activeEnemies = run.groups.filter((g) => g.deployed && !isGroupDefeated(g)).length;
      const pendingReinf = run.groups.filter((g) => !g.deployed).length;
      const dotClass = activeEnemies === 0 && pendingReinf === 0 ? "victory" : "running";
      const statusText =
        activeEnemies === 0 && pendingReinf === 0
          ? `Rd ${run.round} · All defeated`
          : `Rd ${run.round} · ${activeEnemies} active`;
      const metaText = `M:${run.malice}`;

      return `
        <li>
          <button type="button" class="encounter-item is-running ${isActive ? "is-active" : ""}" data-select-enc="${escapeHtml(enc.id)}">
            <div class="encounter-item-top">
              <span class="encounter-item-name">${escapeHtml(enc.name)}</span>
              <span class="encounter-item-meta">${escapeHtml(metaText)}</span>
            </div>
            <div class="encounter-item-sub">
              <span><span class="status-dot ${dotClass}"></span>${escapeHtml(statusText)}</span>
              ${enc.subtitle || enc.folder ? `<span>${escapeHtml(enc.subtitle || enc.folder)}</span>` : ""}
            </div>
          </button>
        </li>`;
    }

    function renderCompactSavedItem(enc) {
      const isActive = state.activeView === "encounter" && enc.id === state.activeEncounterId;
      return `
        <button type="button" class="encounter-item-compact ${isActive ? "is-active" : ""}" data-select-enc="${escapeHtml(enc.id)}" title="${escapeHtml(enc.name)}${enc.subtitle ? ` — ${enc.subtitle}` : ""}">
          <span class="encounter-item-compact-name">${escapeHtml(enc.name)}</span>
          <span class="encounter-item-compact-meta">${enc.groups.length}g</span>
        </button>`;
    }

    const runningEncs = state.encounters.filter((e) => Boolean(e.run));
    const savedEncs = state.encounters.filter((e) => !e.run);

    const runningSection = document.getElementById("running-encounters-section");
    const runningListEl = document.getElementById("running-encounter-list");
    const runningCountEl = document.getElementById("running-encounter-count");
    if (runningSection && runningListEl && runningCountEl) {
      runningCountEl.textContent = String(runningEncs.length);
      runningSection.hidden = runningEncs.length === 0;
      runningListEl.innerHTML = runningEncs.map(renderRunningItem).join("");
    }

    const listEl = document.getElementById("encounter-list");
    const countEl = document.getElementById("encounter-count");
    countEl.textContent = String(savedEncs.length);

    if (savedEncs.length === 0) {
      listEl.innerHTML =
        runningEncs.length > 0
          ? `<p class="empty-roster">All encounters are currently running above.</p>`
          : `<p class="empty-roster">No saved encounters yet. Create one or load a Delian Tomb preset below.</p>`;
    } else {
      const ungrouped = [];
      const folderOrder = [];
      const folderMap = new Map();

      savedEncs.forEach((enc) => {
        const folder = (enc.folder || "").trim();
        if (!folder) {
          ungrouped.push(enc);
        } else {
          if (!folderMap.has(folder)) {
            folderMap.set(folder, []);
            folderOrder.push(folder);
          }
          folderMap.get(folder).push(enc);
        }
      });

      const openSet = new Set(Array.isArray(state.openSavedGroups) ? state.openSavedGroups : []);
      const parts = [];

      if (ungrouped.length) {
        parts.push(
          ungrouped
            .map((enc) => {
              if (folderOrder.length > 0) return renderCompactSavedItem(enc);
              const isActive = state.activeView === "encounter" && enc.id === state.activeEncounterId;
              const statusText = `${enc.groups.length} group${enc.groups.length === 1 ? "" : "s"}`;
              const metaText = enc.maliceMoves.length ? `${enc.maliceMoves.length} Malice` : "Setup";
              return `
                <button type="button" class="encounter-item ${isActive ? "is-active" : ""}" data-select-enc="${escapeHtml(enc.id)}">
                  <div class="encounter-item-top">
                    <span class="encounter-item-name">${escapeHtml(enc.name)}</span>
                    <span class="encounter-item-meta">${escapeHtml(metaText)}</span>
                  </div>
                  <div class="encounter-item-sub">
                    <span><span class="status-dot ready"></span>${escapeHtml(statusText)}</span>
                    ${enc.subtitle ? `<span>${escapeHtml(enc.subtitle)}</span>` : ""}
                  </div>
                </button>`;
            })
            .join("")
        );
      }

      folderOrder.forEach((folder) => {
        const items = folderMap.get(folder);
        const hasActive =
          state.activeView === "encounter" && items.some((e) => e.id === state.activeEncounterId);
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

    // Presets
    const totalEncPresets = presetState.packs.reduce((sum, pk) => sum + pk.presets.length, 0);
    const packCountEl = document.getElementById("preset-pack-count");
    if (packCountEl) {
      packCountEl.textContent = totalEncPresets ? `(${totalEncPresets})` : "";
    }

    const presetEl = document.getElementById("preset-list");
    const blocks = [];

    if (presetState.status === "loading") {
      blocks.push(`<div class="preset-status">Scanning <code>${escapeHtml(PRESETS_MANIFEST)}</code>…</div>`);
    } else if (presetState.packs.length > 0) {
      presetState.packs.forEach((pack, pIdx) => {
        const hasParty = pack.party && pack.party.length > 0;
        const hasEncs = pack.presets && pack.presets.length > 0;
        const itemsHtml = [];

        if (hasParty) {
          const partyLabel = `Pregen Heroes (${pack.party.length})`;
          itemsHtml.push(`
            <button type="button" class="preset-btn" data-load-preset-party="${pIdx}" title="${escapeHtml(formatPresetTooltip(partyLabel, pack.file))}">
              <span>${escapeHtml(partyLabel)}</span>
              <span>+ Load</span>
            </button>`);
        }
        if (hasEncs) {
          pack.presets.forEach((p, idx) => {
            const name = p.name || "Untitled";
            itemsHtml.push(`
              <button type="button" class="preset-btn" data-load-preset="${pIdx}:${idx}" title="${escapeHtml(formatPresetTooltip(name, pack.file))}">
                <span>${escapeHtml(name)}</span>
                <span>+ Add</span>
              </button>`);
          });
        }

        const isOpen = pIdx === 0 ? "open" : "";
        const packTooltip = formatPresetTooltip(pack.title, pack.file);
        blocks.push(`
          <details class="preset-pack-group" ${isOpen}>
            <summary title="${escapeHtml(packTooltip)}">
              <span class="preset-pack-title">${escapeHtml(pack.title)}</span>
              ${hasEncs && pack.presets.length > 1 ? `<button type="button" class="preset-load-all" data-load-pack="${pIdx}" title="${escapeHtml(`Load all (${pack.presets.length}) from ${presetRelativePath(pack.file)}`)}">All (${pack.presets.length})</button>` : ""}
            </summary>
            <div class="preset-pack-items">${itemsHtml.join("")}</div>
          </details>`);
      });
    } else if (presetState.status === "error") {
      if (presetState.isFileProtocolError) {
        blocks.push(
          `<div class="preset-status">Auto-scanning <code>${escapeHtml(PRESETS_MANIFEST)}</code> requires a local server (browsers block <code>fetch()</code> over <code>file://</code>). Run <code>python3 -m http.server</code> here, or click <strong>+ Load JSON</strong> below.</div>`
        );
      } else {
        blocks.push(
          `<div class="preset-status">Could not load <code>${escapeHtml(PRESETS_MANIFEST)}</code>. Add preset JSON files there or click <strong>+ Load JSON</strong> below.</div>`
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
  // Rendering — Party Roster View
  // =========================================================================

  function renderPartyView() {
    const editing = ui.editingPcId && ui.pcDraft;
    const draft = ui.pcDraft;

    const formHtml = editing
      ? `
        <section class="card">
          <div class="card-head">
            <h2 class="card-title">${ui.editingPcId === "__new__" ? "Add Hero to Party" : `Edit ${escapeHtml(draft.name || "Hero")}`}</h2>
            <button type="button" class="btn btn-sm btn-ghost" data-cancel-pc-edit>Cancel</button>
          </div>
          <form id="pc-form" class="setup-form">
            <div class="form-grid-3">
              <div class="field">
                <label for="pc-name">Hero Name</label>
                <input type="text" id="pc-name" name="name" required value="${escapeHtml(draft.name)}" placeholder="e.g., Bram Ironfoot">
              </div>
              <div class="field">
                <label for="pc-ancestry">Ancestry / Race</label>
                <input type="text" id="pc-ancestry" name="ancestry" value="${escapeHtml(draft.ancestry)}" placeholder="e.g., Dwarf">
              </div>
              <div class="field">
                <label for="pc-class">Class</label>
                <input type="text" id="pc-class" name="heroClass" value="${escapeHtml(draft.heroClass)}" placeholder="e.g., Fury (Berserker)">
              </div>
            </div>

            <div>
              <p class="section-eyebrow">Characteristics (Base Stats)</p>
              <div class="form-grid-5">
                ${["M", "A", "R", "I", "P"]
                  .map(
                    (k) => `
                  <div class="field">
                    <label for="pc-stat-${k}">${k === "M" ? "Might (M)" : k === "A" ? "Agility (A)" : k === "R" ? "Reason (R)" : k === "I" ? "Intuition (I)" : "Presence (P)"}</label>
                    <input type="number" id="pc-stat-${k}" name="stat_${k}" min="-5" max="10" value="${escapeHtml(draft.stats[k])}">
                  </div>`
                  )
                  .join("")}
              </div>
            </div>

            <div class="form-grid-3">
              <div class="field">
                <label for="pc-max-stamina">Max Stamina</label>
                <input type="number" id="pc-max-stamina" name="maxStamina" min="1" max="999" required value="${escapeHtml(draft.maxStamina)}">
              </div>
              <div class="field">
                <label for="pc-stability">Base Stability</label>
                <input type="number" id="pc-stability" name="stability" min="0" max="20" required value="${escapeHtml(draft.stability)}">
              </div>
              <div class="field">
                <label for="pc-speed">Speed (Optional)</label>
                <input type="number" id="pc-speed" name="speed" min="0" max="30" value="${escapeHtml(draft.speed)}">
              </div>
            </div>

            <div class="field">
              <label for="pc-notes">Quick Notes (Kit, Triggered Actions, Heroic Resource)</label>
              <textarea id="pc-notes" name="notes" rows="2" placeholder="Optional Director reminders (e.g., Recoveries, triggers, immunities)…">${escapeHtml(draft.notes)}</textarea>
            </div>

            <div class="setup-actions">
              <div class="setup-actions-left">
                ${
                  ui.editingPcId !== "__new__"
                    ? `<button type="button" class="btn btn-danger btn-sm" data-delete-pc="${escapeHtml(ui.editingPcId)}">Remove Hero</button>`
                    : ""
                }
              </div>
              <div class="setup-actions-right">
                <button type="button" class="btn" data-cancel-pc-edit>Cancel</button>
                <button type="submit" class="btn btn-primary">Save Hero</button>
              </div>
            </div>
          </form>
        </section>`
      : "";

    const cardsHtml =
      state.party.length === 0
        ? `<div class="card"><p class="empty-roster">No heroes in your party yet. Add your PCs manually or load the official Delian Tomb pregenerated heroes below.</p></div>`
        : `<div class="party-grid">
            ${state.party
              .map((pc) => {
                const windedAt = Math.floor(pc.maxStamina / 2);
                return `
                  <article class="pc-card">
                    <div class="pc-card-head">
                      <div>
                        <h3 class="pc-name">${escapeHtml(pc.name)}</h3>
                        <p class="pc-identity">${escapeHtml([pc.ancestry, pc.heroClass].filter(Boolean).join(" · ") || "Hero")}</p>
                      </div>
                      <div class="group-editor-controls">
                        <button type="button" class="btn btn-xs" data-edit-pc="${escapeHtml(pc.id)}">Edit</button>
                        <button type="button" class="btn btn-xs btn-danger" data-delete-pc="${escapeHtml(pc.id)}" title="Remove hero">×</button>
                      </div>
                    </div>

                    <div class="stat-strip">
                      ${["M", "A", "R", "I", "P"]
                        .map(
                          (k) => `
                        <div class="stat-box">
                          <span class="stat-box-label">${k}</span>
                          <span class="stat-box-val">${formatMod(pc.stats[k])}</span>
                        </div>`
                        )
                        .join("")}
                    </div>

                    <div class="pc-vitals">
                      <span class="pc-vital">Max Stamina <strong>${pc.maxStamina}</strong></span>
                      <span class="pc-vital">Winded <strong>≤${windedAt}</strong></span>
                      <span class="pc-vital">Stability <strong>${pc.stability}</strong></span>
                      <span class="pc-vital">Speed <strong>${pc.speed}</strong></span>
                    </div>

                    ${pc.notes ? `<p class="pc-notes-preview">${escapeHtml(pc.notes)}</p>` : ""}
                  </article>`;
              })
              .join("")}
          </div>`;

    const pregenHtml = `
      <details class="card" ${state.party.length === 0 ? "open" : ""}>
        <summary style="cursor:pointer;font-family:var(--font-display);font-size:16px;font-weight:700;display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <span>Delian Tomb Pregenerated Heroes (Level 1)</span>
          <button type="button" class="btn btn-sm btn-accent" data-add-starter-party>Add Starter 5</button>
        </summary>
        <div class="pregen-grid">
          ${DELIAN_TOMB_PREGENS.map(
            (pg, idx) => `
            <div class="pregen-tile">
              <div class="pregen-tile-info">
                <div class="pregen-tile-name">${escapeHtml(pg.name)}</div>
                <div class="pregen-tile-meta">Stam ${pg.maxStamina} · Stab ${pg.stability} · Spd ${pg.speed}</div>
              </div>
              <button type="button" class="btn btn-xs" data-add-pregen="${idx}">+ Add</button>
            </div>`
          ).join("")}
        </div>
      </details>`;

    return `
      <header class="ws-header">
        <div class="ws-identity">
          <div class="ws-title-row">
            <h2 class="ws-title">Adventuring Party</h2>
            <span class="badge badge-bronze">${state.party.length} hero${state.party.length === 1 ? "" : "es"}</span>
          </div>
          <p class="ws-subtitle">Reused across all encounters. Click any hero in combat for quick-reference stats or to mark them out of the fight.</p>
        </div>
        <div class="ws-actions">
          <button type="button" class="btn btn-primary" data-new-pc>+ Add Hero</button>
          ${
            state.activeEncounterId
              ? `<button type="button" class="btn" data-back-to-encounter>Back to Encounter</button>`
              : ""
          }
        </div>
      </header>
      ${formHtml}
      ${cardsHtml}
      ${pregenHtml}
    `;
  }

  // =========================================================================
  // Rendering — Encounter Setup Editor
  // =========================================================================

  function renderEncounterSetupView() {
    const draft = ui.encounterDraft;
    if (!draft) return "";
    const isNew = ui.editingEncounterId === "__new__";
    const existingEnc = !isNew ? state.encounters.find((e) => e.id === ui.editingEncounterId) : null;
    const minionSquads = draft.groups.filter((g) => g.kind === "minion");

    const maliceRows = draft.maliceMoves
      .map(
        (m, idx) => `
        <div class="repeater-row">
          <input type="text" data-draft-mm="${idx}:cost" value="${escapeHtml(m.cost)}" placeholder="3 / 5+" aria-label="Malice cost">
          <input type="text" data-draft-mm="${idx}:name" value="${escapeHtml(m.name)}" placeholder="Move name" aria-label="Malice move name">
          <input type="text" data-draft-mm="${idx}:effect" value="${escapeHtml(m.effect)}" placeholder="Effect summary" aria-label="Malice move effect">
          <button type="button" class="btn btn-xs btn-danger" data-remove-mm="${idx}" title="Remove Malice move">×</button>
        </div>`
      )
      .join("");

    const groupCards = draft.groups
      .map((g, gIdx) => {
        const kindLabel = g.kind === "single" ? "Single Enemy" : g.kind === "minion" ? "Minion Squad" : "Normal Group";
        const kindBadge = g.kind === "single" ? "badge-crimson" : g.kind === "minion" ? "badge-slate" : "badge-bronze";

        let bodyFields = "";
        if (g.kind === "single") {
          const rxRows = (g.reactions || [])
            .map(
              (r, rIdx) => `
              <div class="repeater-row is-reaction">
                <input type="text" data-draft-grp-rx="${gIdx}:${rIdx}:name" value="${escapeHtml(r.name)}" placeholder="Reaction name">
                <input type="text" data-draft-grp-rx="${gIdx}:${rIdx}:trigger" value="${escapeHtml(r.trigger)}" placeholder="Trigger">
                <input type="text" data-draft-grp-rx="${gIdx}:${rIdx}:effect" value="${escapeHtml(r.effect)}" placeholder="Effect">
                <button type="button" class="btn btn-xs btn-danger" data-remove-grp-rx="${gIdx}:${rIdx}">×</button>
              </div>`
            )
            .join("");

          const emmRows = (g.maliceMoves || [])
            .map(
              (m, mIdx) => `
              <div class="repeater-row">
                <input type="text" data-draft-grp-mm="${gIdx}:${mIdx}:cost" value="${escapeHtml(m.cost)}" placeholder="Cost">
                <input type="text" data-draft-grp-mm="${gIdx}:${mIdx}:name" value="${escapeHtml(m.name)}" placeholder="Ability name">
                <input type="text" data-draft-grp-mm="${gIdx}:${mIdx}:effect" value="${escapeHtml(m.effect)}" placeholder="Effect">
                <button type="button" class="btn btn-xs btn-danger" data-remove-grp-mm="${gIdx}:${mIdx}">×</button>
              </div>`
            )
            .join("");

          const vaRows = (g.villainActions || [])
            .map(
              (va, vIdx) => `
              <div class="repeater-row is-va">
                <input type="number" min="1" max="9" data-draft-grp-va="${gIdx}:${vIdx}:order" value="${escapeHtml(va.order)}" aria-label="Villain Action number">
                <input type="text" data-draft-grp-va="${gIdx}:${vIdx}:name" value="${escapeHtml(va.name)}" placeholder="Villain Action name">
                <input type="text" data-draft-grp-va="${gIdx}:${vIdx}:effect" value="${escapeHtml(va.effect)}" placeholder="Effect">
                <button type="button" class="btn btn-xs btn-danger" data-remove-grp-va="${gIdx}:${vIdx}">×</button>
              </div>`
            )
            .join("");

          const attachOptions = minionSquads
            .map(
              (sq, sIdx) =>
                `<option value="${escapeHtml(sq.id)}" ${g.attachedToGroupId === sq.id ? "selected" : ""}>${escapeHtml(sq.name || `Minion Squad #${sIdx + 1}`)} (×${sq.count})</option>`
            )
            .join("");

          bodyFields = `
            <div class="form-grid-3">
              <div class="field">
                <label>Name</label>
                <input type="text" data-draft-grp="${gIdx}:name" value="${escapeHtml(g.name)}" placeholder="e.g., Dame Cornelia">
              </div>
              <div class="field">
                <label>Role / Tag (Optional)</label>
                <input type="text" data-draft-grp="${gIdx}:role" value="${escapeHtml(g.role || "")}" placeholder="e.g., Level 1 Leader · Undead">
              </div>
              <div class="field">
                <label>Max Stamina</label>
                <input type="number" min="1" max="9999" data-draft-grp="${gIdx}:stamina" value="${escapeHtml(g.stamina)}">
              </div>
            </div>

            <div class="checkbox-row">
              <label class="check-label">
                <input type="checkbox" data-draft-grp-chk="${gIdx}:isSolo" ${g.isSolo ? "checked" : ""}>
                Solo Monster (2 turns / round)
              </label>
              <label class="check-label">
                <input type="checkbox" data-draft-grp-chk="${gIdx}:isCaptain" ${g.isCaptain ? "checked" : ""}>
                Captain / Commander (can lead a Minion squad)
              </label>
              <label class="check-label">
                <input type="checkbox" data-draft-grp-chk="${gIdx}:hasEndEffect" ${g.endEffectDamage > 0 ? "checked" : ""}>
                End Effect
              </label>
              ${
                g.endEffectDamage > 0
                  ? `<label class="check-label" style="gap:5px;">
                      <span class="field-hint">Dmg:</span>
                      <input type="number" min="1" max="999" data-draft-grp="${gIdx}:endEffectDamage" value="${escapeHtml(g.endEffectDamage)}" style="width:66px;padding:3px 6px;font-family:var(--font-mono);text-align:center;" aria-label="End Effect damage cost">
                    </label>`
                  : ""
              }
              <label class="check-label">
                <input type="checkbox" data-draft-grp-chk="${gIdx}:isReinforcement" ${g.isReinforcement ? "checked" : ""}>
                Starts Off-Board (Reinforcements)
              </label>
            </div>

            ${
              g.isCaptain
                ? `
              <div class="form-grid">
                <div class="field">
                  <label>Pre-Attach to Minion Squad (Draw Steel RAW)</label>
                  <select data-draft-grp="${gIdx}:attachedToGroupId">
                    <option value="">Unattached (acts on own turn)</option>
                    ${attachOptions}
                  </select>
                  <span class="field-hint">${minionSquads.length === 0 ? "Add a Minion Squad below to pre-attach this Captain." : "Shares initiative turn with the attached Minion Squad while tracking Stamina separately."}</span>
                </div>
                ${
                  g.isReinforcement
                    ? `<div class="field">
                        <label>Reinforcement Trigger Note</label>
                        <input type="text" data-draft-grp="${gIdx}:reinforcementNote" value="${escapeHtml(g.reinforcementNote)}" placeholder="e.g., Start of Round 2">
                      </div>`
                    : ""
                }
              </div>`
                : g.isReinforcement
                ? `<div class="field">
                    <label>Reinforcement Trigger Note</label>
                    <input type="text" data-draft-grp="${gIdx}:reinforcementNote" value="${escapeHtml(g.reinforcementNote)}" placeholder="e.g., Start of Round 2">
                  </div>`
                : ""
            }

            <div class="sub-editor-block">
              <div class="sub-editor-head">
                <span class="rail-label">Important Reactions / Triggered Actions</span>
                <button type="button" class="btn btn-xs" data-add-grp-rx="${gIdx}">+ Reaction</button>
              </div>
              <div class="repeater-list">${rxRows || `<span class="field-hint">None listed.</span>`}</div>
            </div>

            <div class="sub-editor-block">
              <div class="sub-editor-head">
                <span class="rail-label">Important Enemy Malice Moves</span>
                <button type="button" class="btn btn-xs" data-add-grp-mm="${gIdx}">+ Enemy Malice</button>
              </div>
              <div class="repeater-list">${emmRows || `<span class="field-hint">None listed.</span>`}</div>
            </div>

            <div class="sub-editor-block">
              <div class="sub-editor-head">
                <span class="rail-label">Villain Actions (1–3 one-shot abilities)</span>
                <button type="button" class="btn btn-xs" data-add-grp-va="${gIdx}">+ Villain Action</button>
              </div>
              <div class="repeater-list">${vaRows || `<span class="field-hint">None listed.</span>`}</div>
            </div>
          `;
        } else if (g.kind === "minion") {
          const pool = clamp(intOr(g.count, 4), 1, 32) * clamp(intOr(g.perMinionStamina, 4), 1, 999);
          bodyFields = `
            <div class="form-grid-3">
              <div class="field">
                <label>Minion Type</label>
                <input type="text" data-draft-grp="${gIdx}:name" value="${escapeHtml(g.name)}" placeholder="e.g., Goblin Snipers">
              </div>
              <div class="field">
                <label>Count</label>
                <input type="number" min="1" max="32" data-draft-grp="${gIdx}:count" value="${escapeHtml(g.count)}">
              </div>
              <div class="field">
                <label>Per-Minion Stamina (Pool: ${pool})</label>
                <input type="number" min="1" max="999" data-draft-grp="${gIdx}:perMinionStamina" value="${escapeHtml(g.perMinionStamina)}">
              </div>
            </div>

            <div class="form-grid">
              <div class="field">
                <label>With Captain Bonus (Optional)</label>
                <input type="text" data-draft-grp="${gIdx}:withCaptain" value="${escapeHtml(g.withCaptain || "")}" placeholder="e.g., Gain an edge on strikes">
              </div>
              <div class="field" style="justify-content:flex-end;">
                <label class="check-label" style="margin-top:16px;">
                  <input type="checkbox" data-draft-grp-chk="${gIdx}:isReinforcement" ${g.isReinforcement ? "checked" : ""}>
                  Starts Off-Board (Reinforcements)
                </label>
              </div>
            </div>

            ${
              g.isReinforcement
                ? `<div class="field">
                    <label>Reinforcement Trigger Note</label>
                    <input type="text" data-draft-grp="${gIdx}:reinforcementNote" value="${escapeHtml(g.reinforcementNote)}" placeholder="e.g., Start of Round 2">
                  </div>`
                : ""
            }
          `;
        } else {
          bodyFields = `
            <div class="form-grid-3">
              <div class="field">
                <label>Enemy Type</label>
                <input type="text" data-draft-grp="${gIdx}:name" value="${escapeHtml(g.name)}" placeholder="e.g., Goblin Berserker">
              </div>
              <div class="field">
                <label>Count</label>
                <input type="number" min="1" max="20" data-draft-grp="${gIdx}:count" value="${escapeHtml(g.count)}">
              </div>
              <div class="field">
                <label>Stamina (Each)</label>
                <input type="number" min="1" max="9999" data-draft-grp="${gIdx}:stamina" value="${escapeHtml(g.stamina)}">
              </div>
            </div>

            <div class="checkbox-row">
              <label class="check-label">
                <input type="checkbox" data-draft-grp-chk="${gIdx}:isReinforcement" ${g.isReinforcement ? "checked" : ""}>
                Starts Off-Board (Reinforcements)
              </label>
            </div>

            ${
              g.isReinforcement
                ? `<div class="field">
                    <label>Reinforcement Trigger Note</label>
                    <input type="text" data-draft-grp="${gIdx}:reinforcementNote" value="${escapeHtml(g.reinforcementNote)}" placeholder="e.g., Start of Round 2">
                  </div>`
                : ""
            }
          `;
        }

        const minHeroesOpts = [0, 2, 3, 4, 5, 6, 7, 8]
          .map(
            (n) =>
              `<option value="${n}" ${(g.minHeroes || 0) === n ? "selected" : ""}>${
                n === 0 ? "Any party size" : `${n}+ heroes`
              }</option>`
          )
          .join("");

        return `
          <div class="group-editor-card is-${g.kind}">
            <div class="group-editor-head">
              <div class="ws-title-row">
                <span class="badge ${kindBadge}">${kindLabel}</span>
                <strong>${escapeHtml(g.name || `Group ${gIdx + 1}`)}</strong>
                ${g.minHeroes > 0 ? `<span class="badge badge-amber">${g.minHeroes}+ Heroes</span>` : ""}
              </div>
              <div class="group-editor-controls">
                ${
                  g.kind === "normal"
                    ? g.count > 1
                      ? `<button type="button" class="btn btn-xs" data-split-draft-grp="${gIdx}:one" title="Break 1 enemy out into a separate Single Enemy entry">Split 1</button>
                         <button type="button" class="btn btn-xs" data-split-draft-grp="${gIdx}:all" title="Split all members into separate Single Enemy entries">Split All</button>`
                      : `<button type="button" class="btn btn-xs" data-split-draft-grp="${gIdx}:all" title="Convert into a Single Enemy entry (enables Captain, Reactions, Malice)">To Single</button>`
                    : ""
                }
                <button type="button" class="btn btn-xs" data-move-grp="${gIdx}:-1" ${gIdx === 0 ? "disabled" : ""} title="Move up">↑</button>
                <button type="button" class="btn btn-xs" data-move-grp="${gIdx}:1" ${gIdx === draft.groups.length - 1 ? "disabled" : ""} title="Move down">↓</button>
                <button type="button" class="btn btn-xs" data-dup-grp="${gIdx}" title="Duplicate group">Copy</button>
                <button type="button" class="btn btn-xs btn-danger" data-remove-grp="${gIdx}" title="Delete group">×</button>
              </div>
            </div>
            ${bodyFields}
            <div class="form-grid">
              <div class="field">
                <label>Party Size Threshold</label>
                <select data-draft-grp="${gIdx}:minHeroes">${minHeroesOpts}</select>
                <span class="field-hint">Moves automatically to Reinforcements if fewer heroes participate.</span>
              </div>
              <div class="field">
                <label>Misc Notes (Stats, Signature Ability, Traits)</label>
                <textarea rows="2" data-draft-grp="${gIdx}:notes" placeholder="Speed, Stability, Free Strike, Immunities/Weaknesses, Signature Ability, Traits…">${escapeHtml(g.notes)}</textarea>
              </div>
            </div>
          </div>`;
      })
      .join("");

    return `
      <header class="ws-header">
        <div class="ws-identity">
          <div class="ws-title-row">
            <h2 class="ws-title">${isNew ? "New Encounter" : `Edit: ${escapeHtml(draft.name || "Encounter")}`}</h2>
          </div>
          <p class="ws-subtitle">Configure encounter notes, Malice features, and enemy groups (Single, Normal, or Minion Squads).</p>
        </div>
        <div class="ws-actions">
          <button type="button" class="btn btn-ghost" data-cancel-enc-edit>Cancel</button>
        </div>
      </header>

      <form id="encounter-setup-form" class="setup-form">
        <section class="card">
          <div class="card-head">
            <h3 class="card-title">Encounter Overview</h3>
          </div>
          <div class="form-grid-3">
            <div class="field">
              <label for="enc-name">Encounter Name</label>
              <input type="text" id="enc-name" data-draft-enc="name" required value="${escapeHtml(draft.name)}" placeholder="e.g., Encounter D14.1 — Cup of Iulius">
            </div>
            <div class="field">
              <label for="enc-folder">Sidebar Group (Optional)</label>
              <input type="text" id="enc-folder" list="saved-group-datalist" data-draft-enc="folder" value="${escapeHtml(draft.folder || "")}" placeholder="e.g., Part 1: Into the Tomb">
            </div>
            <div class="field">
              <label for="enc-subtitle">Location / Act (Optional)</label>
              <input type="text" id="enc-subtitle" data-draft-enc="subtitle" value="${escapeHtml(draft.subtitle)}" placeholder="e.g., Delian Tomb · Level 3">
            </div>
          </div>
          <datalist id="saved-group-datalist">
            ${getAllSavedFolders()
              .map((f) => `<option value="${escapeHtml(f)}"></option>`)
              .join("")}
          </datalist>
          <div class="field" style="margin-top:12px;">
            <label for="enc-notes">Encounter Notes (Terrain, Hazards, Tactics, Adjustments, Ending)</label>
            <textarea id="enc-notes" rows="4" data-draft-enc="notes" placeholder="Map hazards, victory conditions, tactics, party-size adjustments…">${escapeHtml(draft.notes)}</textarea>
          </div>
        </section>

        <section class="card">
          <div class="card-head">
            <div>
              <h3 class="card-title">Encounter Malice Moves</h3>
              <span class="field-hint">Basic Malice moves (Brutal Effectiveness 3, Malicious Strike 5+) are built into every encounter automatically.</span>
            </div>
            <button type="button" class="btn btn-sm" data-add-mm>+ Add Malice Move</button>
          </div>
          <div class="repeater-list">
            ${maliceRows || `<p class="empty-roster">No encounter-specific Malice moves yet. Add faction/environment Malice features here.</p>`}
          </div>
        </section>

        <section class="card">
          <div class="card-head">
            <h3 class="card-title">Enemy Groups (${draft.groups.length})</h3>
            <div class="ws-actions">
              <button type="button" class="btn btn-sm" data-add-grp="single">+ Single Enemy</button>
              <button type="button" class="btn btn-sm" data-add-grp="normal">+ Normal Group</button>
              <button type="button" class="btn btn-sm" data-add-grp="minion">+ Minion Squad</button>
            </div>
          </div>
          <div class="setup-form" style="gap:12px;">
            ${groupCards || `<p class="empty-roster">Add at least one Single Enemy, Normal Group, or Minion Squad.</p>`}
          </div>
          ${
            draft.groups.length > 0
              ? `
            <div class="ws-actions" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--rule-hairline);justify-content:flex-end;">
              <button type="button" class="btn btn-sm" data-add-grp="single">+ Single Enemy</button>
              <button type="button" class="btn btn-sm" data-add-grp="normal">+ Normal Group</button>
              <button type="button" class="btn btn-sm" data-add-grp="minion">+ Minion Squad</button>
            </div>`
              : ""
          }
        </section>

        ${
          existingEnc && existingEnc.run
            ? `<div class="inline-warning">This encounter currently has a live battle in progress. Saving updates the blueprint immediately (and syncs Name, Notes & Malice moves live); use "Re-Launch" in the runner if you want group edits to reset the active battle.</div>`
            : ""
        }

        <div class="setup-actions">
          <div class="setup-actions-left">
            ${
              !isNew
                ? `<button type="button" class="btn btn-danger" data-delete-enc="${escapeHtml(ui.editingEncounterId)}">Delete Encounter</button>`
                : ""
            }
          </div>
          <div class="setup-actions-right">
            <button type="button" class="btn" data-cancel-enc-edit>Cancel</button>
            <button type="submit" class="btn btn-primary">Save Encounter</button>
          </div>
        </div>
      </form>
    `;
  }

  // =========================================================================
  // Rendering — Pre-Run Launch Screen
  // =========================================================================

  function ensureLaunchDraft(enc) {
    if (!ui.launchDraft || ui.launchDraft.encounterId !== enc.id) {
      ui.launchDraft = {
        encounterId: enc.id,
        selectedPcIds: new Set(state.party.map((p) => p.id)),
        initMode: "party", // "party" | "enemies" | "roll"
        chosenSide: "party",
        rollResult: null,
        victories: state.lastVictories || 0
      };
    } else {
      // Keep valid party IDs only
      const validIds = new Set(state.party.map((p) => p.id));
      for (const id of Array.from(ui.launchDraft.selectedPcIds)) {
        if (!validIds.has(id)) ui.launchDraft.selectedPcIds.delete(id);
      }
    }
    return ui.launchDraft;
  }

  function renderLaunchView(enc) {
    const ld = ensureLaunchDraft(enc);
    const heroCount = ld.selectedPcIds.size;
    const startMalice = clamp(intOr(ld.victories, 0), 0, 99) + heroCount + 1;

    const partyHtml =
      state.party.length === 0
        ? `
          <div class="inline-warning" style="margin-bottom:10px;">
            No party members configured yet. You can still launch with 0 heroes, or add heroes right now:
          </div>
          <div class="ws-actions">
            <button type="button" class="btn btn-sm btn-accent" data-add-starter-party-and-select>Add Starter 5 Delian Pregens</button>
            <button type="button" class="btn btn-sm" data-goto-party>Open Party Roster</button>
          </div>`
        : `
          <div class="launch-pc-list">
            ${state.party
              .map((pc) => {
                const checked = ld.selectedPcIds.has(pc.id);
                return `
                  <label class="launch-pc-option ${checked ? "is-checked" : ""}">
                    <input type="checkbox" data-launch-pc="${escapeHtml(pc.id)}" ${checked ? "checked" : ""}>
                    <div class="launch-pc-info">
                      <div class="launch-pc-name">${escapeHtml(pc.name)}</div>
                      <div class="launch-pc-meta">${escapeHtml([pc.ancestry, pc.heroClass].filter(Boolean).join(" · "))} · Stamina ${pc.maxStamina} · Stab ${pc.stability}</div>
                    </div>
                  </label>`;
              })
              .join("")}
          </div>`;

    const groupsPreview = enc.groups
      .map((g) => {
        const scaledOut = g.minHeroes > 0 && heroCount < g.minHeroes;
        let meta = "";
        if (g.kind === "single") {
          const tags = [
            `Stam ${g.stamina}`,
            g.isSolo ? "Solo (2T)" : "",
            g.isCaptain ? "Captain" : "",
            g.isReinforcement ? `Reinf${g.reinforcementNote ? `: ${g.reinforcementNote}` : ""}` : ""
          ].filter(Boolean);
          meta = tags.join(" · ");
        } else if (g.kind === "minion") {
          meta = `×${g.count} · Pool ${g.count * g.perMinionStamina} (${g.perMinionStamina}/ea)${g.isReinforcement ? " · Reinf" : ""}`;
        } else {
          meta = `×${g.count} · ${g.stamina} Stam ea${g.isReinforcement ? " · Reinf" : ""}`;
        }
        const sizeBadge = scaledOut
          ? ` <span class="badge badge-amber" title="Only ${heroCount} hero${heroCount === 1 ? "" : "es"} selected — will start in Reinforcements">${g.minHeroes}+ → Reinf</span>`
          : g.minHeroes > 0
          ? ` <span class="badge badge-sage">${g.minHeroes}+</span>`
          : "";
        return `
          <li style="${scaledOut ? "opacity:0.72;border-style:dashed;" : ""}">
            <span><strong>${escapeHtml(g.name)}</strong>${sizeBadge}</span>
            <span class="stamina-sub">${escapeHtml(meta)}</span>
          </li>`;
      })
      .join("");

    const rollBanner =
      ld.initMode === "roll"
        ? `
          <div class="roll-result-banner">
            <div>
              ${
                ld.rollResult != null
                  ? `Rolled <span class="roll-die">${ld.rollResult}</span> — <strong>${ld.rollResult >= 6 ? "Party goes first!" : "Enemies go first!"}</strong> <span class="field-hint">(1d10: 6+ Party, 1–5 Enemies)</span>`
                  : `Roll <strong>1d10</strong> (6+ Party first, 1–5 Enemies first) or roll automatically on Launch.`
              }
            </div>
            <button type="button" class="btn btn-sm btn-accent" data-launch-roll>🎲 Roll 1d10</button>
          </div>`
        : "";

    return `
      <header class="ws-header">
        <div class="ws-identity">
          <div class="ws-title-row">
            <h2 class="ws-title">${escapeHtml(enc.name)}</h2>
            <span class="badge badge-bronze">Prepare to Run</span>
          </div>
          ${enc.subtitle ? `<p class="ws-subtitle">${escapeHtml(enc.subtitle)}</p>` : ""}
          <div class="group-inline-bar">
            <label class="group-inline-label" for="launch-enc-folder">Group:</label>
            <input type="text" id="launch-enc-folder" class="group-inline-input" list="launch-group-datalist" data-quick-folder="${escapeHtml(enc.id)}" value="${escapeHtml(enc.folder || "")}" placeholder="Ungrouped — type or pick…">
            ${
              enc.folder
                ? `<button type="button" class="btn btn-xs btn-ghost" data-clear-folder="${escapeHtml(enc.id)}" title="Remove from group">×</button>`
                : ""
            }
            <datalist id="launch-group-datalist">
              ${getAllSavedFolders()
                .map((f) => `<option value="${escapeHtml(f)}"></option>`)
                .join("")}
            </datalist>
          </div>
        </div>
        <div class="ws-actions">
          <button type="button" class="btn" data-edit-enc="${escapeHtml(enc.id)}">Edit Setup</button>
          <button type="button" class="btn" data-open-merge="saved" ${state.encounters.length < 2 ? "disabled" : ""} title="${state.encounters.length < 2 ? "Save at least two encounters to merge" : "Combine with one or more other saved encounters"}">Merge…</button>
          <button type="button" class="btn btn-ghost" data-dup-enc="${escapeHtml(enc.id)}">Duplicate</button>
          <button type="button" class="btn btn-danger btn-sm" data-delete-enc="${escapeHtml(enc.id)}">Delete</button>
        </div>
      </header>

      <div class="launch-grid">
        <section class="card">
          <div class="card-head">
            <h3 class="card-title">1. Participating Heroes</h3>
            ${
              state.party.length > 0
                ? `<div class="group-editor-controls">
                    <button type="button" class="btn btn-xs" data-launch-select-all="1">All</button>
                    <button type="button" class="btn btn-xs" data-launch-select-all="0">None</button>
                  </div>`
                : ""
            }
          </div>
          ${partyHtml}

          <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--rule-hairline);">
            <h3 class="card-title" style="margin-bottom:10px;">2. Initiative — Who Goes First?</h3>
            <div class="init-choice-group">
              <button type="button" class="init-choice-btn is-party ${ld.initMode === "party" ? "is-selected" : ""}" data-launch-init="party">
                Party First
                <span>Heroes act first</span>
              </button>
              <button type="button" class="init-choice-btn is-enemies ${ld.initMode === "enemies" ? "is-selected" : ""}" data-launch-init="enemies">
                Enemies First
                <span>Director acts first</span>
              </button>
              <button type="button" class="init-choice-btn ${ld.initMode === "roll" ? "is-selected" : ""}" data-launch-init="roll">
                🎲 Roll 1d10
                <span>6+ Party · 1–5 Foes</span>
              </button>
            </div>
            ${rollBanner}
          </div>

          <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--rule-hairline);">
            <h3 class="card-title" style="margin-bottom:10px;">3. Party's Current Victories</h3>
            <div class="field" style="max-width:220px;">
              <label for="launch-victories">Average Victories per Hero</label>
              <input type="number" id="launch-victories" min="0" max="99" value="${escapeHtml(ld.victories)}">
            </div>
            <div class="malice-preview-box">
              <div>
                <div style="font-weight:700;font-size:13px;color:var(--crimson);">Starting Round 1 Malice</div>
                <div class="malice-preview-formula">${ld.victories} Victories + ${heroCount} hero${heroCount === 1 ? "" : "es"} + 1 (Round 1)</div>
              </div>
              <div class="malice-preview-total">${startMalice}</div>
            </div>
          </div>

          <div style="margin-top:18px;display:flex;justify-content:flex-end;gap:10px;">
            <button type="button" class="btn btn-primary" data-launch-start style="padding:10px 20px;font-size:14.5px;">Launch Encounter →</button>
          </div>
        </section>

        <aside class="card">
          <div class="card-head">
            <h3 class="card-title">Encounter Roster (${enc.groups.length})</h3>
          </div>
          <ul class="launch-roster-summary">
            ${groupsPreview || `<li class="empty-roster">No enemy groups configured yet.</li>`}
          </ul>

          ${
            enc.maliceMoves.length
              ? `
            <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--rule-hairline);">
              <p class="section-eyebrow">Encounter Malice Moves</p>
              <ul class="launch-roster-summary">
                ${enc.maliceMoves
                  .map(
                    (m) => `
                  <li>
                    <strong>${escapeHtml(m.name)}</strong>
                    <span class="badge badge-crimson">${escapeHtml(m.cost)} Malice</span>
                  </li>`
                  )
                  .join("")}
              </ul>
            </div>`
              : ""
          }

          ${
            enc.notes
              ? `
            <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--rule-hairline);">
              <p class="section-eyebrow">Director Notes</p>
              <p class="notes-pre">${escapeHtml(enc.notes)}</p>
            </div>`
              : ""
          }
        </aside>
      </div>
    `;
  }

  // =========================================================================
  // Rendering — Encounter Runner Screen
  // =========================================================================

  function renderRunnerView(enc) {
    const run = enc.run;
    const summary = getRoundTurnSummary(run);
    const enemyUnits = getInitiativeEnemyUnits(run);
    const nextMaliceGain = summary.livingPcCount + (run.round + 1);

    // Advisory turn pill
    let advisoryClass = "is-party";
    let advisoryText = "Party's Turn";
    if (summary.roundComplete) {
      advisoryClass = "is-done";
      advisoryText = "All Turns Taken — Ready for Next Round";
    } else if (run.advisorySide === "enemies") {
      advisoryClass = "is-enemies";
      advisoryText = summary.pcsUnacted === 0 && summary.livingPcCount > 0 ? "Enemies' Turn (All heroes acted)" : "Enemies' Turn";
    } else {
      advisoryClass = "is-party";
      advisoryText = summary.enemyTurnsLeft === 0 && summary.enemyTurnsTotal > 0 ? "Party's Turn (All enemies acted)" : "Party's Turn";
    }

    // Party Initiative Chips
    const partyChips =
      run.pcs.length === 0
        ? `<span class="field-hint">No participating PCs selected.</span>`
        : run.pcs
            .map((pc) => {
              const actedCls = pc.acted ? "is-acted" : "";
              const outCls = pc.isOut ? "is-out" : "";
              return `
                <div class="init-chip is-party-chip ${actedCls} ${outCls}">
                  <button type="button" class="init-turn-btn ${pc.acted ? "is-done" : ""}" data-pc-turn="${escapeHtml(pc.pcId)}" ${pc.isOut ? "disabled" : ""} title="${pc.isOut ? "Hero is Out/Dead" : "Toggle turn taken"}">
                    ${pc.isOut ? "✕" : pc.acted ? "✓" : "○"}
                  </button>
                  <button type="button" class="init-name-btn" data-open-pc="${escapeHtml(pc.pcId)}" title="View hero stats & status">
                    <span class="init-name-text">${escapeHtml(pc.name)}</span>
                    ${pc.isOut ? `<span class="init-sub-tag">OUT</span>` : ""}
                  </button>
                  <button type="button" class="init-rx-btn ${pc.reactionUsed ? "is-used" : ""}" data-pc-rx="${escapeHtml(pc.pcId)}" title="Toggle reaction / triggered action used this round">
                    Rx
                  </button>
                </div>`;
            })
            .join("");

    // Enemy Initiative Chips
    const enemyChips =
      enemyUnits.length === 0
        ? `<span class="field-hint">No active enemies on board.</span>`
        : enemyUnits
            .map(({ group: g, attachedCaptain: cap }) => {
              const allActed = g.turnsTaken.every(Boolean);
              const turnBtns =
                g.kind === "single" && g.isSolo
                  ? g.turnsTaken
                      .map(
                        (done, i) => `
                      <button type="button" class="init-turn-btn ${done ? "is-done" : ""}" data-enemy-turn="${escapeHtml(g.id)}:${i}" title="Toggle Solo Turn ${i + 1}">
                        ${done ? "✓" : `T${i + 1}`}
                      </button>`
                      )
                      .join("")
                  : `
                    <button type="button" class="init-turn-btn ${g.turnsTaken[0] ? "is-done" : ""}" data-enemy-turn="${escapeHtml(g.id)}:0" title="Toggle group turn taken">
                      ${g.turnsTaken[0] ? "✓" : "○"}
                    </button>`;

              const rxTargetId = cap ? cap.id : g.id;
              const rxUsed = cap ? cap.reactionUsed : g.reactionUsed;
              const rxTitle = cap
                ? `Toggle ${cap.name} (Captain) reaction used`
                : `Toggle ${g.name} reaction used`;

              const countTag =
                g.kind === "minion"
                  ? `×${getMinionAliveCount(g)}`
                  : g.kind === "normal"
                  ? `×${g.members.filter((m) => m.currentStamina > 0).length}`
                  : "";

              return `
                <div class="init-chip is-enemy-chip ${allActed ? "is-acted" : ""}">
                  ${turnBtns}
                  <button type="button" class="init-name-btn" data-open-enemy="${escapeHtml(g.id)}" title="Inspect ${escapeHtml(g.name)}">
                    <span class="init-name-text">${escapeHtml(g.name)}${countTag ? ` ${countTag}` : ""}</span>
                    ${cap ? `<span class="init-sub-tag" data-open-enemy="${escapeHtml(cap.id)}" title="Inspect Captain ${escapeHtml(cap.name)}">+ ${escapeHtml(cap.name)}</span>` : ""}
                  </button>
                  <button type="button" class="init-rx-btn ${rxUsed ? "is-used" : ""}" data-enemy-rx="${escapeHtml(rxTargetId)}" title="${escapeHtml(rxTitle)}">
                    Rx
                  </button>
                </div>`;
            })
            .join("");

    // Malice Spend Buttons: Encounter + Basic + Living Per-Enemy Reminders
    const activePreviewKey = ui.lastMalicePreview?.previewOnly ? ui.lastMalicePreview.key : "";

    const encounterMaliceBtns = enc.maliceMoves
      .map((m, idx) => {
        const parsed = parseMaliceCost(m.cost);
        const disabled = run.malice < parsed.min;
        const pKey = `enc:${idx}`;
        return `
          <div class="malice-pill is-encounter-move ${activePreviewKey === pKey ? "is-previewing" : ""}">
            <button type="button" class="malice-spend-btn" data-spend-enc-mm="${idx}" ${disabled ? "disabled" : ""} title="${disabled ? `Needs ${parsed.min} Malice` : `Spend ${parsed.label} Malice to activate ${m.name}`}">
              <span class="malice-cost-tag">${escapeHtml(parsed.label)}</span>
              <span>${escapeHtml(m.name)}</span>
            </button>
            <button type="button" class="malice-info-btn" data-preview-enc-mm="${idx}" title="Show full details without spending Malice" aria-label="Details for ${escapeHtml(m.name)}">?</button>
          </div>`;
      })
      .join("");

    const basicMaliceBtns = BASIC_MALICE_MOVES.map((m, idx) => {
      const parsed = parseMaliceCost(m.cost);
      const disabled = run.malice < parsed.min;
      const onCooldown = m.noConsecutiveRounds && run.maliciousStrikeLastRound === run.round - 1;
      const pKey = `basic:${idx}`;
      return `
        <div class="malice-pill is-basic-move ${onCooldown ? "is-cooldown" : ""} ${activePreviewKey === pKey ? "is-previewing" : ""}">
          <button type="button" class="malice-spend-btn" data-spend-basic-mm="${idx}" ${disabled ? "disabled" : ""} title="${disabled ? `Needs ${parsed.min} Malice` : `Spend ${parsed.label} Malice`}${onCooldown ? " — Used last round (RAW: cannot use two rounds in a row)." : ""}">
            <span class="malice-cost-tag">${escapeHtml(parsed.label)}</span>
            <span>${escapeHtml(m.name)}${onCooldown ? " (cd)" : ""}</span>
          </button>
          <button type="button" class="malice-info-btn" data-preview-basic-mm="${idx}" title="Show full details without spending Malice" aria-label="Details for ${escapeHtml(m.name)}">?</button>
        </div>`;
    }).join("");

    const enemyMaliceReminders = [];
    run.groups.forEach((g) => {
      if (g.kind !== "single" || !g.deployed || isGroupDefeated(g)) return;
      (g.maliceMoves || []).forEach((m, mIdx) => {
        const parsed = parseMaliceCost(m.cost);
        const disabled = run.malice < parsed.min;
        const pKey = `enemy:${g.id}:${mIdx}`;
        enemyMaliceReminders.push(`
          <div class="malice-pill is-enemy-move ${activePreviewKey === pKey ? "is-previewing" : ""}">
            <button type="button" class="malice-spend-btn" data-spend-enemy-mm="${escapeHtml(g.id)}:${mIdx}" ${disabled ? "disabled" : ""} title="${disabled ? `Needs ${parsed.min} Malice` : `Spend ${parsed.label} Malice (${g.name})`}">
              <span class="malice-cost-tag">${escapeHtml(parsed.label)}</span>
              <span>${escapeHtml(g.name)}: ${escapeHtml(m.name)}</span>
            </button>
            <button type="button" class="malice-info-btn" data-preview-enemy-mm="${escapeHtml(g.id)}:${mIdx}" title="Show full details without spending Malice" aria-label="Details for ${escapeHtml(g.name)} ${escapeHtml(m.name)}">?</button>
          </div>`);
      });
    });

    const malicePreviewHtml = ui.lastMalicePreview
      ? (() => {
          const pv = ui.lastMalicePreview;
          const canSpend = pv.previewOnly && pv.spendAttr && run.malice >= (pv.minCost || 1);
          return `
            <div class="malice-effect-preview ${pv.previewOnly ? "is-preview-only" : ""}">
              <div>
                ${pv.previewOnly ? `<span class="badge badge-bronze" style="margin-right:5px;">Info</span>` : ""}
                <strong>${escapeHtml(pv.title)} (${escapeHtml(String(pv.cost))} Malice)</strong>
                ${pv.source ? `<span class="field-hint"> · ${escapeHtml(pv.source)}</span>` : ""}:
                ${escapeHtml(pv.effect || (pv.previewOnly ? "No effect description entered." : "Activated."))}
              </div>
              <div class="malice-preview-actions">
                ${
                  pv.previewOnly && pv.spendAttr
                    ? `<button type="button" class="btn btn-xs btn-crimson" ${pv.spendAttr}="${escapeHtml(pv.spendVal)}" ${canSpend ? "" : "disabled"}>Spend</button>`
                    : ""
                }
                <button type="button" class="btn btn-xs btn-ghost" data-dismiss-malice-preview title="Dismiss">×</button>
              </div>
            </div>`;
        })()
      : "";

    // Active, Reinforcement, and Defeated Groups
    const activeGroups = run.groups.filter((g) => g.deployed && !isGroupDefeated(g));
    const reinforcementGroups = run.groups.filter((g) => !g.deployed);
    const defeatedGroups = run.groups.filter((g) => g.deployed && isGroupDefeated(g));

    const activeCardsHtml = activeGroups.map((g) => renderAbbreviatedEnemyCard(run, g)).join("");

    const victoryBannerHtml =
      activeGroups.length === 0 && reinforcementGroups.length === 0 && run.groups.length > 0
        ? `
          <div class="victory-banner">
            <span>All enemies have been defeated! (Round ${run.round})</span>
            <div class="ws-actions">
              <button type="button" class="btn btn-sm" data-relaunch-enc>End / Re-Launch Encounter</button>
              <button type="button" class="btn btn-sm btn-danger" data-delete-enc="${escapeHtml(enc.id)}">Delete Encounter</button>
            </div>
          </div>`
        : "";

    const reinforcementsHtml = reinforcementGroups.length
      ? `
        <section>
          <div class="enemy-section-head">
            <h3 class="enemy-section-title">Reinforcements (Off-Board · ${reinforcementGroups.length})</h3>
          </div>
          <div class="reinforcements-grid">
            ${reinforcementGroups
              .map((g) => {
                const detail =
                  g.kind === "minion"
                    ? `Minions ×${g.count} (${g.perMinionStamina}/ea · Pool ${g.maxPool})`
                    : g.kind === "normal"
                    ? `Normal ×${g.count} (${g.maxStamina} Stam ea)`
                    : `Single (${g.maxStamina} Stam${g.isSolo ? " · Solo" : ""}${g.isCaptain ? " · Captain" : ""})`;
                const scaledReason =
                  g.minHeroes > 0 && run.pcs.length < g.minHeroes
                    ? `For ${g.minHeroes}+ heroes (party has ${run.pcs.length})`
                    : "";
                const extraNote = [scaledReason, g.reinforcementNote].filter(Boolean).join(" · ");
                return `
                  <div class="reinforcement-card">
                    <div class="reinforcement-info">
                      <div class="ws-title-row" style="gap:6px;">
                        <div class="reinforcement-name">${escapeHtml(g.name)}</div>
                        ${g.minHeroes > 0 ? `<span class="badge badge-amber">${g.minHeroes}+</span>` : ""}
                      </div>
                      <div class="reinforcement-meta">${escapeHtml(detail)}${extraNote ? ` · ${escapeHtml(extraNote)}` : ""}</div>
                    </div>
                    <button type="button" class="btn btn-sm btn-accent" data-deploy-reinf="${escapeHtml(g.id)}">Deploy</button>
                  </div>`;
              })
              .join("")}
          </div>
        </section>`
      : "";

    const defeatedHtml = defeatedGroups.length
      ? `
        <details class="defeated-box">
          <summary>Defeated Enemies (${defeatedGroups.length})</summary>
          <div class="defeated-list">
            ${defeatedGroups
              .map((g) => {
                const info =
                  g.kind === "minion"
                    ? `Minion Squad (0 / ${g.count})`
                    : g.kind === "normal"
                    ? `Normal Group (0 / ${g.members.length})`
                    : `Single Enemy (0 / ${g.maxStamina})`;
                return `
                  <div class="defeated-row">
                    <div>
                      <span class="defeated-row-name">${escapeHtml(g.name)}</span>
                      <span class="stamina-sub" style="margin-left:8px;">${escapeHtml(info)}</span>
                    </div>
                    <div class="group-editor-controls">
                      <button type="button" class="btn btn-xs" data-open-enemy="${escapeHtml(g.id)}">Inspect</button>
                      <button type="button" class="btn btn-xs btn-sage" data-revive-group="${escapeHtml(g.id)}">Revive</button>
                    </div>
                  </div>`;
              })
              .join("")}
          </div>
        </details>`
      : "";

    const logHtml = `
      <details class="log-box">
        <summary>Combat Log (${run.log.length})</summary>
        <ul class="log-list">
          ${run.log
            .map(
              (entry) => `
            <li class="log-entry">
              <span>${escapeHtml(entry.text)}</span>
              <span class="log-entry-round">Rd ${entry.round}</span>
            </li>`
            )
            .join("")}
        </ul>
      </details>`;

    return `
      <section class="runner-top-deck" aria-label="Encounter initiative and Malice tracker">
        <div class="deck-header">
          <div class="deck-title-cluster">
            <h2 class="deck-title">${escapeHtml(enc.name)}</h2>
            <span class="round-pill">Round ${run.round}</span>
            <span class="turn-advisory ${advisoryClass}" title="Advisory indicator based on who acted last; does not lock out consecutive turns">${escapeHtml(advisoryText)}</span>
          </div>
          <div class="deck-controls">
            <button type="button" class="btn btn-sm" data-undo-run ${run.undoStack.length === 0 ? "disabled" : ""} title="Undo last combat action">↶ Undo</button>
            <button type="button" class="btn btn-sm btn-primary" data-next-round>Next Round →</button>
            <button type="button" class="btn btn-sm" data-edit-enc="${escapeHtml(enc.id)}">Setup</button>
            <button type="button" class="btn btn-sm" data-open-merge="live" ${state.encounters.length < 2 ? "disabled" : ""} title="Pull another saved encounter into this live battle">+ Merge</button>
            <button type="button" class="btn btn-sm btn-ghost" data-relaunch-enc title="Reset and return to Launch screen">Re-Launch</button>
            <button type="button" class="btn btn-sm btn-danger" data-delete-enc="${escapeHtml(enc.id)}" title="Delete this encounter">Delete</button>
          </div>
        </div>

        <div class="initiative-lanes">
          <div class="init-lane ${!summary.roundComplete && run.advisorySide === "party" ? "is-suggested-party" : ""}">
            <div class="init-lane-head">
              <h3 class="init-lane-title">Party</h3>
              <span class="init-lane-count">${summary.livingPcCount - summary.pcsUnacted} / ${summary.livingPcCount} acted</span>
            </div>
            <div class="init-chips">${partyChips}</div>
          </div>

          <div class="init-lane ${!summary.roundComplete && run.advisorySide === "enemies" ? "is-suggested-enemies" : ""}">
            <div class="init-lane-head">
              <h3 class="init-lane-title">Enemies</h3>
              <span class="init-lane-count">${summary.enemyTurnsTotal - summary.enemyTurnsLeft} / ${summary.enemyTurnsTotal} turns</span>
            </div>
            <div class="init-chips">${enemyChips}</div>
          </div>
        </div>

        <div class="malice-deck">
          <div class="malice-counter-block">
            <div class="malice-label-col">
              <span class="malice-label">Malice</span>
              <span class="malice-next-hint">Next rd: +${nextMaliceGain}</span>
            </div>
            <div class="malice-stepper">
              <button type="button" class="malice-step-btn" data-malice-delta="-1" aria-label="Decrease Malice">−</button>
              <span class="malice-value">${run.malice}</span>
              <button type="button" class="malice-step-btn" data-malice-delta="1" aria-label="Increase Malice">+</button>
            </div>
          </div>

          <div class="malice-moves-area">
            ${
              enc.maliceMoves.length
                ? `<div class="malice-row"><span class="malice-row-label">Encounter:</span>${encounterMaliceBtns}</div>`
                : ""
            }
            <div class="malice-row">
              <span class="malice-row-label">Basic:</span>
              ${basicMaliceBtns}
            </div>
            ${
              enemyMaliceReminders.length
                ? `<div class="malice-row"><span class="malice-row-label">Enemy Moves:</span>${enemyMaliceReminders.join("")}</div>`
                : ""
            }
            ${malicePreviewHtml}
          </div>
        </div>
      </section>

      <details class="notes-drawer" ${ui.notesOpen ? "open" : ""} id="runner-notes-drawer">
        <summary>Encounter Notes, Terrain &amp; Tactics${enc.notes ? "" : " (empty)"}</summary>
        <div class="notes-drawer-body">
          <textarea id="runner-live-notes" rows="3" placeholder="Jot down live combat notes, terrain effects, or reminders…">${escapeHtml(enc.notes)}</textarea>
        </div>
      </details>

      ${victoryBannerHtml}

      <section>
        <div class="enemy-section-head">
          <h3 class="enemy-section-title">Active Enemies (${activeGroups.length})</h3>
          <span class="field-hint">Click any enemy card to inspect notes, apply damage/healing, or manage conditions &amp; captains.</span>
        </div>
        ${
          activeGroups.length
            ? `<div class="enemy-grid">${activeCardsHtml}</div>`
            : `<div class="card"><p class="empty-roster">No active enemies currently on the board.</p></div>`
        }
      </section>

      ${reinforcementsHtml}
      ${defeatedHtml}
      ${logHtml}
    `;
  }

  function renderAbbreviatedEnemyCard(run, g) {
    if (g.kind === "single") {
      const pct = Math.round((g.currentStamina / g.maxStamina) * 100);
      const winded = isWinded(g.currentStamina, g.maxStamina);
      const fillCls = pct <= 25 ? "is-critical" : winded ? "is-winded" : "";
      const leadingSquad = getCaptainSquad(run, g);
      const vaList = g.villainActions || [];

      return `
        <button type="button" class="enemy-card is-single ${winded ? "is-winded" : ""}" data-open-enemy="${escapeHtml(g.id)}">
          <div class="enemy-card-top">
            <div>
              <h4 class="enemy-card-name">${escapeHtml(g.name)}</h4>
              ${g.role ? `<div class="enemy-card-sub">${escapeHtml(g.role)}</div>` : ""}
            </div>
            <div class="enemy-card-badges">
              ${g.isSolo ? `<span class="badge badge-crimson">Solo · 2T</span>` : ""}
              ${g.isCaptain ? `<span class="badge badge-bronze">Captain</span>` : ""}
              ${winded ? `<span class="badge badge-amber">Winded</span>` : ""}
            </div>
          </div>

          <div>
            <div class="stamina-row">
              <span class="stamina-readout">${g.currentStamina} / ${g.maxStamina} Stamina</span>
              <span class="stamina-sub">Winded ≤${Math.floor(g.maxStamina / 2)}</span>
            </div>
            <div class="stamina-bar-track">
              <div class="stamina-bar-fill ${fillCls}" style="width:${pct}%"></div>
              <div class="stamina-winded-mark" title="Winded threshold (50%)"></div>
            </div>
          </div>

          ${
            leadingSquad
              ? `<div class="captain-ribbon"><span>Leading: <strong>${escapeHtml(leadingSquad.name)}</strong> (shared turn)</span></div>`
              : ""
          }

          ${
            g.conditions.length
              ? `<div class="condition-strip">${g.conditions.map((c) => `<span class="cond-pill">${escapeHtml(c)}</span>`).join("")}</div>`
              : ""
          }

          <div class="enemy-card-footer">
            <span>
              ${g.reactions.length ? `${g.reactions.length} Rx` : ""}
              ${g.reactions.length && g.maliceMoves.length ? " · " : ""}
              ${g.maliceMoves.length ? `${g.maliceMoves.length} Malice` : ""}
              ${!g.reactions.length && !g.maliceMoves.length ? "Click to damage / inspect" : ""}
            </span>
            ${
              vaList.length
                ? `<span class="va-pips" title="Villain Actions remaining">VA ${vaList
                    .map((va) => `<span class="va-pip ${va.used ? "is-used" : ""}">${va.order}</span>`)
                    .join("")}</span>`
                : ""
            }
          </div>
        </button>`;
    }

    if (g.kind === "minion") {
      const alive = getMinionAliveCount(g);
      const cap = getAttachedCaptain(run, g.id);
      const segs = Array.from({ length: g.count }, (_, idx) => {
        const segStart = idx * g.perMinionStamina;
        const fillAmt = clamp(g.currentPool - segStart, 0, g.perMinionStamina);
        const segPct = Math.round((fillAmt / g.perMinionStamina) * 100);
        return `<div class="minion-seg"><div class="minion-seg-fill" style="width:${segPct}%"></div></div>`;
      }).join("");

      const remToDrop = g.currentPool % g.perMinionStamina || g.perMinionStamina;

      return `
        <button type="button" class="enemy-card is-minion" data-open-enemy="${escapeHtml(g.id)}">
          <div class="enemy-card-top">
            <div>
              <h4 class="enemy-card-name">${escapeHtml(g.name)}</h4>
              <div class="enemy-card-sub">Per-minion: <strong>${g.perMinionStamina} Stamina</strong> · ${remToDrop} dmg drops next</div>
            </div>
            <div class="enemy-card-badges">
              <span class="badge badge-slate">Minions</span>
              <span class="badge badge-bronze">${alive} / ${g.count} left</span>
            </div>
          </div>

          <div>
            <div class="stamina-row">
              <span class="stamina-readout">${g.currentPool} / ${g.maxPool} Pool</span>
              <span class="stamina-sub">${Array.from({ length: g.count }, (_, i) => (i + 1) * g.perMinionStamina).join("/")}</span>
            </div>
            <div class="minion-threshold-track">${segs}</div>
          </div>

          ${
            cap
              ? `<div class="captain-ribbon"><span><strong>Capt: ${escapeHtml(cap.name)}</strong>${g.withCaptain ? ` — ${escapeHtml(g.withCaptain)}` : ""}</span></div>`
              : g.withCaptain
              ? `<div class="enemy-card-sub">No Captain (With Captain: ${escapeHtml(g.withCaptain)})</div>`
              : ""
          }

          ${
            g.conditions.length
              ? `<div class="condition-strip">${g.conditions.map((c) => `<span class="cond-pill">${escapeHtml(c)}</span>`).join("")}</div>`
              : ""
          }

          <div class="enemy-card-footer">
            <span>Click for Direct / Area damage &amp; notes</span>
          </div>
        </button>`;
    }

    // Normal group
    const aliveCount = g.members.filter((m) => m.currentStamina > 0).length;
    const totalCur = g.members.reduce((sum, m) => sum + m.currentStamina, 0);
    const totalMax = g.members.reduce((sum, m) => sum + m.maxStamina, 0);

    const miniPills = g.members
      .map((m) => {
        const dead = m.currentStamina <= 0;
        const winded = isWinded(m.currentStamina, m.maxStamina);
        const pct = Math.round((m.currentStamina / m.maxStamina) * 100);
        return `
          <div class="member-mini-pill ${dead ? "is-dead" : winded ? "is-winded" : ""}">
            <div class="member-mini-top">
              <span>${escapeHtml(m.label)}</span>
              <span>${m.currentStamina}/${m.maxStamina}</span>
            </div>
            <div class="member-mini-bar"><div style="width:${pct}%"></div></div>
          </div>`;
      })
      .join("");

    const allConds = Array.from(new Set(g.members.flatMap((m) => m.conditions || [])));

    return `
      <button type="button" class="enemy-card is-normal" data-open-enemy="${escapeHtml(g.id)}">
        <div class="enemy-card-top">
          <div>
            <h4 class="enemy-card-name">${escapeHtml(g.name)}</h4>
            <div class="enemy-card-sub">${g.maxStamina} Stamina each · Total ${totalCur}/${totalMax}</div>
          </div>
          <div class="enemy-card-badges">
            <span class="badge badge-bronze">${aliveCount} / ${g.members.length} alive</span>
          </div>
        </div>

        <div class="normal-members-mini">${miniPills}</div>

        ${
          allConds.length
            ? `<div class="condition-strip">${allConds.map((c) => `<span class="cond-pill">${escapeHtml(c)}</span>`).join("")}</div>`
            : ""
        }

        <div class="enemy-card-footer">
          <span>Click to apply damage/healing per creature</span>
        </div>
      </button>`;
  }

  // =========================================================================
  // Rendering — Workspace Root
  // =========================================================================

  function renderWorkspace() {
    const ws = document.getElementById("workspace");

    if (state.activeView === "party") {
      ws.innerHTML = renderPartyView();
      return;
    }

    if (ui.editingEncounterId && ui.encounterDraft) {
      ws.innerHTML = renderEncounterSetupView();
      return;
    }

    const enc = getActiveEncounter();
    if (!enc) {
      ws.innerHTML = `
        <div class="welcome-empty">
          <h2>Encounter Ledger</h2>
          <p>Set up your adventuring party once, build or load Draw Steel encounters from the Delian Tomb presets, and track alternating turns, Malice, Minion squads, Captains, Solos, and Villain Actions at the table.</p>
          <div class="welcome-actions">
            <button type="button" class="btn btn-primary" data-welcome-new>+ New Encounter</button>
            <button type="button" class="btn btn-accent" data-goto-party>Set Up Party (${state.party.length})</button>
          </div>
        </div>`;
      return;
    }

    if (enc.run) {
      ws.innerHTML = renderRunnerView(enc);
    } else {
      ws.innerHTML = renderLaunchView(enc);
    }
  }

  function render() {
    renderSidebar();
    renderWorkspace();
  }

  // =========================================================================
  // Rendering — Native <dialog> Modals
  // =========================================================================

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

  function refreshOpenDialogs() {
    const enemyDlg = document.getElementById("enemy-dialog");
    if (enemyDlg && enemyDlg.open && ui.activeEnemyDialogGroupId) {
      renderEnemyDialogContent();
    }
    const pcDlg = document.getElementById("pc-dialog");
    if (pcDlg && pcDlg.open && ui.activePcDialogId) {
      renderPcDialogContent();
    }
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
          <input type="text" id="campaign-new-name" placeholder="New campaign name (e.g. Delian Tomb, Tuesday Group)…" required>
          <button type="submit" class="btn btn-primary btn-sm">+ Create</button>
        </form>
        <div class="campaign-list">${rowsHtml}</div>
      </div>`;
  }

  function openEnemyDialog(groupId) {
    ui.activeEnemyDialogGroupId = groupId;
    ui.minionDamageMode = "direct";
    const enc = getActiveEncounter();
    const g = enc?.run?.groups.find((x) => x.id === groupId);
    if (!g) return;
    if (g.kind === "minion") {
      ui.minionAreaDmg = g.perMinionStamina;
      ui.minionAreaTargets = Math.min(2, Math.max(1, getMinionAliveCount(g)));
      ui.minionAreaMod = 0;
    }
    renderEnemyDialogContent();
    openDialog("enemy-dialog");
  }

  function renderEnemyDialogContent() {
    const enc = getActiveEncounter();
    const run = enc?.run;
    const g = run?.groups.find((x) => x.id === ui.activeEnemyDialogGroupId);
    const container = document.getElementById("enemy-dialog-content");
    if (!run || !g || !container) return;

    let bodyHtml = "";

    if (g.kind === "single") {
      const pct = Math.round((g.currentStamina / g.maxStamina) * 100);
      const winded = isWinded(g.currentStamina, g.maxStamina);
      const fillCls = pct <= 25 ? "is-critical" : winded ? "is-winded" : "";
      const activeMinionSquads = run.groups.filter((x) => x.kind === "minion" && x.deployed && !isGroupDefeated(x));

      const captainSection =
        activeMinionSquads.length > 0 || g.isCaptain
          ? `
          <div class="dialog-section">
            <p class="section-eyebrow">Captain Attachment (Draw Steel RAW — Minion Squads)</p>
            <div class="form-grid">
              <div class="field">
                <select id="dlg-captain-select" data-captain-attach="${escapeHtml(g.id)}">
                  <option value="">Unattached (acts on own turn)</option>
                  ${activeMinionSquads
                    .map((sq) => {
                      const otherCap = getAttachedCaptain(run, sq.id);
                      const occ = otherCap && otherCap.id !== g.id ? ` (replaces ${otherCap.name})` : "";
                      return `<option value="${escapeHtml(sq.id)}" ${g.attachedToGroupId === sq.id ? "selected" : ""}>${escapeHtml(sq.name)} ×${getMinionAliveCount(sq)}${escapeHtml(occ)}</option>`;
                    })
                    .join("")}
                </select>
              </div>
              <div class="field" style="justify-content:center;">
                <span class="field-hint">${
                  g.attachedToGroupId
                    ? "Shares initiative turn with attached squad; Stamina tracked separately."
                    : "Attach to any active minion squad to grant its With Captain bonus and share its turn."
                }</span>
              </div>
            </div>
          </div>`
          : "";

      const reactionsHtml = g.reactions.length
        ? `
          <div class="dialog-section">
            <div class="sub-editor-head">
              <p class="section-eyebrow" style="margin:0;">Reactions / Triggered Actions</p>
              <button type="button" class="btn btn-xs ${g.reactionUsed ? "btn-accent" : ""}" data-enemy-rx="${escapeHtml(g.id)}">
                ${g.reactionUsed ? "Reaction Used (Reset)" : "Mark Reaction Used"}
              </button>
            </div>
            ${g.reactions
              .map(
                (r) => `
              <div class="feature-card ${g.reactionUsed ? "is-used" : ""}">
                <div class="feature-card-head">
                  <span class="feature-card-title">${escapeHtml(r.name || "Triggered Action")}</span>
                  ${r.trigger ? `<span class="badge badge-amber">Trigger: ${escapeHtml(r.trigger)}</span>` : ""}
                </div>
                ${r.effect ? `<p class="feature-card-body">${escapeHtml(r.effect)}</p>` : ""}
              </div>`
              )
              .join("")}
          </div>`
        : "";

      const maliceHtml = g.maliceMoves.length
        ? `
          <div class="dialog-section">
            <p class="section-eyebrow">Enemy Malice Options (Current Malice: ${run.malice})</p>
            ${g.maliceMoves
              .map((m, idx) => {
                const parsed = parseMaliceCost(m.cost);
                const disabled = run.malice < parsed.min;
                return `
                  <div class="feature-card">
                    <div class="feature-card-head">
                      <span class="feature-card-title">${escapeHtml(m.name)}</span>
                      <button type="button" class="btn btn-xs btn-crimson" data-spend-enemy-mm="${escapeHtml(g.id)}:${idx}" ${disabled ? "disabled" : ""}>
                        Spend ${escapeHtml(parsed.label)} Malice
                      </button>
                    </div>
                    ${m.effect ? `<p class="feature-card-body">${escapeHtml(m.effect)}</p>` : ""}
                  </div>`;
              })
              .join("")}
          </div>`
        : "";

      const vaHtml =
        g.villainActions && g.villainActions.length
          ? `
          <div class="dialog-section">
            <p class="section-eyebrow">Villain Actions (Once per encounter · Max 1/round)</p>
            ${
              run.villainActionUsedThisRound
                ? `<div class="inline-warning">Reminder: A Villain Action was already used in Round ${run.round} (Draw Steel RAW allows 1 Villain Action per round across the encounter).</div>`
                : ""
            }
            ${g.villainActions
              .map(
                (va) => `
              <div class="feature-card ${va.used ? "is-used" : ""}">
                <div class="feature-card-head">
                  <span class="feature-card-title">VA ${va.order}: ${escapeHtml(va.name)}</span>
                  <button type="button" class="btn btn-xs ${va.used ? "" : "btn-crimson"}" data-toggle-va="${escapeHtml(g.id)}:${escapeHtml(va.id)}">
                    ${va.used ? "Used (Undo)" : "Use Villain Action"}
                  </button>
                </div>
                ${va.effect ? `<p class="feature-card-body">${escapeHtml(va.effect)}</p>` : ""}
              </div>`
              )
              .join("")}
          </div>`
          : "";

      bodyHtml = `
        <div class="dmg-panel">
          <div class="stamina-row">
            <span class="stamina-readout" style="font-size:18px;">${g.currentStamina} / ${g.maxStamina} Stamina</span>
            <span class="stamina-sub">${g.currentStamina <= 0 ? "DEFEATED" : winded ? "WINDED" : `Winded ≤${Math.floor(g.maxStamina / 2)}`}</span>
          </div>
          <div class="stamina-bar-track" style="height:12px;">
            <div class="stamina-bar-fill ${fillCls}" style="width:${pct}%"></div>
            <div class="stamina-winded-mark"></div>
          </div>

          <div class="dmg-controls-row">
            <button type="button" class="btn btn-sm btn-danger" data-single-dmg="${escapeHtml(g.id)}:1">−1</button>
            <button type="button" class="btn btn-sm btn-danger" data-single-dmg="${escapeHtml(g.id)}:5">−5</button>
            <button type="button" class="btn btn-sm btn-danger" data-single-dmg="${escapeHtml(g.id)}:10">−10</button>
            <button type="button" class="btn btn-sm" data-single-heal="${escapeHtml(g.id)}:5">+5</button>
            <div class="dmg-input-wrap">
              <input type="number" id="dlg-single-amt" min="1" max="999" value="5" aria-label="Custom Stamina amount">
              <button type="button" class="btn btn-sm btn-crimson" data-single-custom="${escapeHtml(g.id)}:dmg">Damage</button>
              <button type="button" class="btn btn-sm btn-sage" data-single-custom="${escapeHtml(g.id)}:heal">Heal</button>
            </div>
          </div>

          ${
            g.endEffectDamage > 0
              ? g.conditions.length === 0
                ? `<div class="end-effect-bar">
                    <button type="button" class="btn btn-xs" data-single-end-effect="${escapeHtml(g.id)}:" title="Take ${g.endEffectDamage} irreducible damage at the end of turn to end one save-ends effect">End Effect (−${g.endEffectDamage} dmg)</button>
                  </div>`
                : g.conditions.length === 1
                ? `<div class="end-effect-bar has-conditions">
                    <button type="button" class="btn btn-xs btn-accent" data-single-end-effect="${escapeHtml(g.id)}:${escapeHtml(g.conditions[0])}" title="Take ${g.endEffectDamage} irreducible damage and clear ${escapeHtml(g.conditions[0])}">End Effect: Clear ${escapeHtml(g.conditions[0])} (−${g.endEffectDamage} dmg)</button>
                    <button type="button" class="btn btn-xs" data-single-end-effect="${escapeHtml(g.id)}:" title="Take ${g.endEffectDamage} irreducible damage to end an untracked save-ends effect">Other (−${g.endEffectDamage})</button>
                  </div>`
                : `<div class="end-effect-bar has-conditions">
                    <span class="end-effect-label">End Effect (−${g.endEffectDamage} dmg):</span>
                    ${g.conditions
                      .map(
                        (c) =>
                          `<button type="button" class="btn btn-xs btn-accent" data-single-end-effect="${escapeHtml(g.id)}:${escapeHtml(c)}" title="Take ${g.endEffectDamage} irreducible damage and clear ${escapeHtml(c)}">Clear ${escapeHtml(c)} ×</button>`
                      )
                      .join("")}
                    <button type="button" class="btn btn-xs" data-single-end-effect="${escapeHtml(g.id)}:" title="Take ${g.endEffectDamage} irreducible damage to end an untracked save-ends effect">Other</button>
                  </div>`
              : ""
          }
        </div>

        <div class="dialog-section">
          <p class="section-eyebrow">Conditions</p>
          <div class="cond-picker">
            ${CONDITIONS.map(
              (c) => `
              <button type="button" class="cond-toggle-btn ${g.conditions.includes(c) ? "is-active" : ""}" data-toggle-cond="${escapeHtml(g.id)}:${escapeHtml(c)}">
                ${escapeHtml(c)}
              </button>`
            ).join("")}
          </div>
        </div>

        ${captainSection}
        ${reactionsHtml}
        ${maliceHtml}
        ${vaHtml}
      `;
    } else if (g.kind === "minion") {
      const alive = getMinionAliveCount(g);
      const cap = getAttachedCaptain(run, g.id);
      const eligibleCaptains = run.groups.filter((x) => x.kind === "single" && x.deployed && !isGroupDefeated(x));
      const thresholds = Array.from({ length: g.count }, (_, i) => (i + 1) * g.perMinionStamina);
      const remToDrop = g.currentPool > 0 ? g.currentPool % g.perMinionStamina || g.perMinionStamina : 0;
      const areaCalc = calcMinionAreaDamage(g, ui.minionAreaDmg, ui.minionAreaTargets, ui.minionAreaMod);

      const segs = Array.from({ length: g.count }, (_, idx) => {
        const segStart = idx * g.perMinionStamina;
        const fillAmt = clamp(g.currentPool - segStart, 0, g.perMinionStamina);
        const segPct = Math.round((fillAmt / g.perMinionStamina) * 100);
        return `<div class="minion-seg"><div class="minion-seg-fill" style="width:${segPct}%"></div></div>`;
      }).join("");

      const damageModeHtml =
        ui.minionDamageMode === "direct"
          ? `
            <div class="dmg-controls-row">
              <button type="button" class="btn btn-sm btn-danger" data-minion-dmg="${escapeHtml(g.id)}:${g.perMinionStamina}">−${g.perMinionStamina} (1 Minion)</button>
              <button type="button" class="btn btn-sm btn-danger" data-minion-dmg="${escapeHtml(g.id)}:${g.perMinionStamina * 2}">−${g.perMinionStamina * 2} (2)</button>
              <div class="dmg-input-wrap">
                <input type="number" id="dlg-minion-amt" min="1" max="999" value="${g.perMinionStamina}" aria-label="Direct pool damage">
                <button type="button" class="btn btn-sm btn-crimson" data-minion-custom="${escapeHtml(g.id)}:dmg">Damage Pool</button>
                <button type="button" class="btn btn-sm" data-minion-custom="${escapeHtml(g.id)}:restore" title="Correct/restore pool (note: RAW minions cannot heal)">+ Restore</button>
              </div>
            </div>
            <span class="field-hint">Single-target overkill carries across the squad pool, dropping additional adjacent minions automatically.</span>`
          : `
            <div class="form-grid-3">
              <div class="field">
                <label for="dlg-area-dmg">Damage per Target</label>
                <input type="number" id="dlg-area-dmg" min="0" max="999" value="${escapeHtml(ui.minionAreaDmg)}">
              </div>
              <div class="field">
                <label for="dlg-area-targets">Minions in Area (1–${Math.max(1, alive)})</label>
                <input type="number" id="dlg-area-targets" min="1" max="${Math.max(1, alive)}" value="${escapeHtml(areaCalc.K)}">
              </div>
              <div class="field">
                <label for="dlg-area-mod">Weakness(+) / Imm(−)</label>
                <input type="number" id="dlg-area-mod" min="-99" max="99" value="${escapeHtml(ui.minionAreaMod)}">
              </div>
            </div>
            <div class="area-preview-box">
              ${areaCalc.K} hit × min(${areaCalc.D}, ${areaCalc.S} per-minion) = <strong>${areaCalc.baseCapped}</strong>
              ${areaCalc.overkillCapped > 0 ? ` <em>(${areaCalc.overkillCapped} overkill capped — area attacks only kill minions in the area)</em>` : ""}
              ${areaCalc.mod !== 0 ? ` ${areaCalc.mod > 0 ? `+ ${areaCalc.mod} weakness` : `− ${Math.abs(areaCalc.mod)} immunity`} (applied once per squad)` : ""}
              → <strong>${areaCalc.finalPoolDmg} pool dmg</strong> (${areaCalc.dropped} fall, ${areaCalc.newAlive} left, pool ${areaCalc.newPool}/${g.maxPool}).
            </div>
            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn btn-sm btn-crimson" data-minion-area-apply="${escapeHtml(g.id)}" ${areaCalc.finalPoolDmg <= 0 || alive === 0 ? "disabled" : ""}>
                Apply ${areaCalc.finalPoolDmg} Area Damage
              </button>
            </div>`;

      bodyHtml = `
        <div class="dmg-panel">
          <div class="stamina-row">
            <span class="stamina-readout" style="font-size:18px;">${g.currentPool} / ${g.maxPool} Pool · ${alive} / ${g.count} Alive</span>
            <span class="badge badge-slate">Per-Minion: ${g.perMinionStamina} Stamina</span>
          </div>
          <div class="minion-threshold-track" style="height:14px;">${segs}</div>
          <div class="stamina-row">
            <span class="stamina-sub">Thresholds: ${thresholds.join(" / ")}</span>
            <span class="stamina-sub">${alive > 0 ? `${remToDrop} dmg drops next minion` : "Squad defeated"}</span>
          </div>

          <div class="mode-tabs" role="tablist">
            <button type="button" class="mode-tab ${ui.minionDamageMode === "direct" ? "is-active" : ""}" data-minion-mode="direct">Direct Damage</button>
            <button type="button" class="mode-tab ${ui.minionDamageMode === "area" ? "is-active" : ""}" data-minion-mode="area">Area Attack Helper</button>
          </div>
          ${damageModeHtml}
        </div>

        <div class="dialog-section">
          <p class="section-eyebrow">Attached Squad Captain</p>
          ${g.withCaptain ? `<div class="captain-ribbon" style="margin-bottom:4px;"><span><strong>With Captain Bonus:</strong> ${escapeHtml(g.withCaptain)}</span></div>` : ""}
          <div class="form-grid">
            <div class="field">
              <select data-minion-set-captain="${escapeHtml(g.id)}">
                <option value="">No Captain</option>
                ${eligibleCaptains
                  .map(
                    (c) =>
                      `<option value="${escapeHtml(c.id)}" ${cap && cap.id === c.id ? "selected" : ""}>${escapeHtml(c.name)} (${c.currentStamina}/${c.maxStamina} Stam)${c.isCaptain ? " ★" : ""}</option>`
                  )
                  .join("")}
              </select>
            </div>
            <div class="field" style="justify-content:center;">
              <span class="field-hint">${cap ? `${cap.name} shares this squad's turn.` : "Any non-minion ally can step in as Captain at the start of a round."}</span>
            </div>
          </div>
        </div>

        <div class="dialog-section">
          <p class="section-eyebrow">Squad Conditions</p>
          <div class="cond-picker">
            ${CONDITIONS.map(
              (c) => `
              <button type="button" class="cond-toggle-btn ${g.conditions.includes(c) ? "is-active" : ""}" data-toggle-cond="${escapeHtml(g.id)}:${escapeHtml(c)}">
                ${escapeHtml(c)}
              </button>`
            ).join("")}
          </div>
        </div>
      `;
    } else {
      // Normal Group
      const activeMinionSquads = run.groups.filter((x) => x.kind === "minion" && x.deployed && !isGroupDefeated(x));
      const memberRows = g.members
        .map((m, idx) => {
          const dead = m.currentStamina <= 0;
          const winded = isWinded(m.currentStamina, m.maxStamina);
          const pct = Math.round((m.currentStamina / m.maxStamina) * 100);
          const fillCls = pct <= 25 ? "is-critical" : winded ? "is-winded" : "";

          const captainSelectHtml =
            !dead && activeMinionSquads.length > 0
              ? `
                <select class="member-captain-select" data-split-as-captain="${escapeHtml(g.id)}:${idx}" aria-label="Split ${escapeHtml(g.name)} ${escapeHtml(m.label)} out as Captain of a minion squad">
                  <option value="">Split &amp; Captain squad…</option>
                  ${activeMinionSquads
                    .map((sq) => {
                      const curCap = getAttachedCaptain(run, sq.id);
                      const suffix = curCap ? ` (replaces ${curCap.name})` : "";
                      return `<option value="${escapeHtml(sq.id)}">${escapeHtml(sq.name)} ×${getMinionAliveCount(sq)}${escapeHtml(suffix)}</option>`;
                    })
                    .join("")}
                </select>`
              : "";

          return `
            <div class="member-combat-row ${dead ? "is-dead" : ""}">
              <div class="member-combat-top">
                <div class="ws-title-row">
                  <strong>${escapeHtml(g.name)} ${escapeHtml(m.label)}</strong>
                  <span class="stamina-readout">${m.currentStamina} / ${m.maxStamina}</span>
                  ${dead ? `<span class="badge badge-crimson">KO</span>` : winded ? `<span class="badge badge-amber">Winded</span>` : ""}
                </div>
                <div class="dmg-controls-row">
                  <button type="button" class="btn btn-xs btn-danger" data-normal-dmg="${escapeHtml(g.id)}:${idx}:1">−1</button>
                  <button type="button" class="btn btn-xs btn-danger" data-normal-dmg="${escapeHtml(g.id)}:${idx}:5">−5</button>
                  <input type="number" id="dlg-norm-amt-${idx}" min="1" max="999" value="5" style="width:62px;padding:3px 6px;font-family:var(--font-mono);text-align:center;" aria-label="Amount for ${escapeHtml(m.label)}">
                  <button type="button" class="btn btn-xs btn-crimson" data-normal-custom="${escapeHtml(g.id)}:${idx}:dmg">Dmg</button>
                  <button type="button" class="btn btn-xs btn-sage" data-normal-custom="${escapeHtml(g.id)}:${idx}:heal">Heal</button>
                </div>
              </div>
              <div class="stamina-bar-track">
                <div class="stamina-bar-fill ${fillCls}" style="width:${pct}%"></div>
                <div class="stamina-winded-mark"></div>
              </div>
              <div class="cond-picker">
                ${CONDITIONS.map(
                  (c) => `
                  <button type="button" class="cond-toggle-btn ${(m.conditions || []).includes(c) ? "is-active" : ""}" data-toggle-member-cond="${escapeHtml(g.id)}:${idx}:${escapeHtml(c)}">
                    ${escapeHtml(c)}
                  </button>`
                ).join("")}
              </div>
              <div class="member-split-row">
                <button type="button" class="btn btn-xs" data-split-member="${escapeHtml(g.id)}:${idx}" title="Break this creature out into its own independent entry (can act separately or captain a minion squad)">
                  Split Out
                </button>
                ${captainSelectHtml}
              </div>
            </div>`;
        })
        .join("");

      bodyHtml = `
        <div class="dialog-section">
          <div class="sub-editor-head">
            <p class="section-eyebrow" style="margin:0;">Individual Creatures (${g.members.filter((m) => m.currentStamina > 0).length} / ${g.members.length} alive · Winded ≤${Math.floor(g.maxStamina / 2)})</p>
            ${
              g.members.length > 1
                ? `<button type="button" class="btn btn-xs" data-split-all="${escapeHtml(g.id)}" title="Break every member into its own separate Single Enemy entry">Split All Into Singles</button>`
                : ""
            }
          </div>
          <div class="member-combat-list">${memberRows}</div>
        </div>
      `;
    }

    const subtitleText =
      g.kind === "single"
        ? [g.role, g.isSolo ? "Solo (2 turns/round)" : "", g.isCaptain ? "Captain" : ""].filter(Boolean).join(" · ") || "Single Enemy"
        : g.kind === "minion"
        ? `Minion Squad · ${g.perMinionStamina} Stamina per minion`
        : `Normal Enemy Group · ${g.maxStamina} Stamina each`;

    container.innerHTML = `
      <div class="dialog-header">
        <div>
          <h3 id="enemy-dialog-title" class="dialog-title">${escapeHtml(g.name)}</h3>
          <p class="dialog-sub">${escapeHtml(subtitleText)}</p>
        </div>
        <button type="button" class="btn btn-sm btn-ghost" data-close-dialog="enemy-dialog" aria-label="Close">✕</button>
      </div>
      <div class="dialog-body">
        ${bodyHtml}
        ${
          g.notes
            ? `
          <div class="dialog-section">
            <p class="section-eyebrow">Stats, Abilities &amp; Notes</p>
            <p class="notes-pre">${escapeHtml(g.notes)}</p>
          </div>`
            : ""
        }
      </div>
    `;
  }

  function openPcDialog(pcId) {
    ui.activePcDialogId = pcId;
    renderPcDialogContent();
    openDialog("pc-dialog");
  }

  function renderPcDialogContent() {
    const enc = getActiveEncounter();
    const run = enc?.run;
    const pc = run?.pcs.find((p) => p.pcId === ui.activePcDialogId);
    const container = document.getElementById("pc-dialog-content");
    if (!run || !pc || !container) return;

    const windedAt = Math.floor(pc.maxStamina / 2);

    container.innerHTML = `
      <div class="dialog-header">
        <div>
          <h3 id="pc-dialog-title" class="dialog-title">${escapeHtml(pc.name)}</h3>
          <p class="dialog-sub">${escapeHtml([pc.ancestry, pc.heroClass].filter(Boolean).join(" · ") || "Hero")}</p>
        </div>
        <button type="button" class="btn btn-sm btn-ghost" data-close-dialog="pc-dialog" aria-label="Close">✕</button>
      </div>
      <div class="dialog-body">
        <div class="stat-strip">
          ${["M", "A", "R", "I", "P"]
            .map(
              (k) => `
            <div class="stat-box">
              <span class="stat-box-label">${k === "M" ? "Might" : k === "A" ? "Agility" : k === "R" ? "Reason" : k === "I" ? "Intuition" : "Presence"}</span>
              <span class="stat-box-val">${formatMod(pc.stats[k])}</span>
            </div>`
            )
            .join("")}
        </div>

        <div class="dmg-panel">
          <div class="pc-vitals" style="border-top:none;padding-top:0;">
            <span class="pc-vital">Max Stamina <strong>${pc.maxStamina}</strong></span>
            <span class="pc-vital">Winded <strong>≤${windedAt}</strong></span>
            <span class="pc-vital">Dying <strong>0 to −${windedAt}</strong></span>
            <span class="pc-vital">Stability <strong>${pc.stability}</strong></span>
            <span class="pc-vital">Speed <strong>${pc.speed}</strong></span>
          </div>
          <span class="field-hint">Players track their own current Stamina at the table.</span>
        </div>

        <div class="dialog-section">
          <p class="section-eyebrow">Round Status</p>
          <div class="ws-actions">
            <button type="button" class="btn btn-sm ${pc.acted ? "btn-sage" : ""}" data-pc-turn="${escapeHtml(pc.pcId)}" ${pc.isOut ? "disabled" : ""}>
              ${pc.acted ? "✓ Turn Taken" : "Mark Turn Taken"}
            </button>
            <button type="button" class="btn btn-sm ${pc.reactionUsed ? "btn-accent" : ""}" data-pc-rx="${escapeHtml(pc.pcId)}">
              ${pc.reactionUsed ? "Reaction Used" : "Mark Reaction Used"}
            </button>
            <button type="button" class="btn btn-sm ${pc.isOut ? "btn-sage" : "btn-danger"}" data-pc-out="${escapeHtml(pc.pcId)}">
              ${pc.isOut ? "Restore to Fight" : "Mark Out / Dead"}
            </button>
          </div>
          <span class="field-hint">Draw Steel rule: if a hero dies, they stop generating Malice at the start of future rounds.</span>
        </div>

        ${
          pc.notes
            ? `
          <div class="dialog-section">
            <p class="section-eyebrow">Notes</p>
            <p class="notes-pre">${escapeHtml(pc.notes)}</p>
          </div>`
            : ""
        }
      </div>
    `;
  }

  function openMaliceDialog() {
    const enc = getActiveEncounter();
    const run = enc?.run;
    const modal = ui.activeMaliceModal;
    const container = document.getElementById("malice-dialog-content");
    if (!run || !modal || !container) return;

    const maxAllowed = modal.max != null ? Math.min(modal.max, run.malice) : run.malice;
    const quickMax = Math.min(maxAllowed, Math.max(modal.suggestedMax || modal.min + 3, modal.min));
    const quickChoices = [];
    for (let c = modal.min; c <= quickMax && quickChoices.length < 7; c += 1) {
      quickChoices.push(c);
    }

    container.innerHTML = `
      <div class="dialog-header">
        <div>
          <h3 id="malice-dialog-title" class="dialog-title">${escapeHtml(modal.move.name)}</h3>
          <p class="dialog-sub">Variable Malice Cost (${escapeHtml(modal.move.cost)}) · Available: ${run.malice}</p>
        </div>
        <button type="button" class="btn btn-sm btn-ghost" data-close-dialog="malice-dialog" aria-label="Close">✕</button>
      </div>
      <div class="dialog-body">
        <p class="notes-pre">${escapeHtml(modal.move.effect || "")}</p>
        ${
          modal.move.noConsecutiveRounds && run.maliciousStrikeLastRound === run.round - 1
            ? `<div class="inline-warning">Note: Malicious Strike was used last round (Round ${run.round - 1}). By RAW it can't be used two rounds in a row.</div>`
            : ""
        }
        <div class="dialog-section">
          <p class="section-eyebrow">Choose Malice to Spend</p>
          <div class="ws-actions">
            ${quickChoices
              .map(
                (c) => `<button type="button" class="btn btn-sm btn-crimson" data-confirm-malice-spend="${c}">Spend ${c}</button>`
              )
              .join("")}
          </div>
          <div class="dmg-input-wrap" style="margin-top:6px;">
            <input type="number" id="dlg-malice-custom" min="${modal.min}" max="${maxAllowed}" value="${clamp(modal.chosenCost, modal.min, maxAllowed)}">
            <button type="button" class="btn btn-sm btn-primary" data-confirm-malice-custom>Spend Custom</button>
          </div>
        </div>
      </div>
    `;
    openDialog("malice-dialog");
  }

  // =========================================================================
  // Merge Encounters (Pre-Battle & Live Combat)
  // =========================================================================

  function cloneGroupsWithFreshIds(rawGroups, forceReinforcement = false, reinforcementSource = "") {
    const idMap = new Map();
    const cloned = (rawGroups || []).map((g) => {
      const copy = normalizeGroupBlueprint(deepClone(g));
      const newId = uid("grp");
      if (g.id) idMap.set(g.id, newId);
      copy.id = newId;
      if (forceReinforcement) {
        copy.isReinforcement = true;
        if (!copy.reinforcementNote && reinforcementSource) {
          copy.reinforcementNote = `From ${reinforcementSource}`;
        }
      }
      return copy;
    });

    const minionIds = new Set(cloned.filter((g) => g.kind === "minion").map((g) => g.id));
    cloned.forEach((g) => {
      if (g.kind === "single" && g.attachedToGroupId) {
        const mapped = idMap.get(g.attachedToGroupId) || "";
        g.attachedToGroupId = minionIds.has(mapped) ? mapped : "";
        if (g.attachedToGroupId) g.isCaptain = true;
      }
    });

    return cloned;
  }

  function mergeMaliceMovesDedup(moveLists) {
    const seen = new Set();
    const out = [];
    moveLists.forEach((list) => {
      (list || []).forEach((m) => {
        const key = `${String(m.name || "").trim().toLowerCase()}|${String(m.cost || "").trim().toLowerCase()}`;
        if (!key || key === "|" || seen.has(key)) return;
        seen.add(key);
        out.push(normalizeMaliceMove({ ...m, id: undefined }));
      });
    });
    return out;
  }

  function mergeEncounterNotes(entries) {
    const nonEmpty = entries.filter((e) => e.notes && e.notes.trim());
    if (nonEmpty.length === 0) return "";
    if (nonEmpty.length === 1) return nonEmpty[0].notes.trim();
    return nonEmpty
      .map((e) => `=== ${e.name} ===\n${e.notes.trim()}`)
      .join("\n\n");
  }

  function buildSuggestedMergedName(baseEnc, selectedEncs) {
    const names = [baseEnc.name, ...selectedEncs.map((e) => e.name)];
    return names.join(" + ");
  }

  function getMergeCandidates(baseEnc) {
    const baseFolder = (baseEnc.folder || "").trim().toLowerCase();
    return state.encounters
      .filter((e) => e.id !== baseEnc.id)
      .slice()
      .sort((a, b) => {
        // Same folder first, then non-running saved encounters before running ones
        const aSame = baseFolder && (a.folder || "").trim().toLowerCase() === baseFolder ? 0 : 1;
        const bSame = baseFolder && (b.folder || "").trim().toLowerCase() === baseFolder ? 0 : 1;
        if (aSame !== bSame) return aSame - bSame;
        const aRun = a.run ? 1 : 0;
        const bRun = b.run ? 1 : 0;
        return aRun - bRun;
      });
  }

  function openMergeDialog(mode) {
    const baseEnc = getActiveEncounter();
    if (!baseEnc) return;
    ui.mergeDraft = {
      baseEncounterId: baseEnc.id,
      mode: mode === "live" && baseEnc.run ? "live" : "saved",
      selectedIds: new Set(),
      filter: "",
      newName: baseEnc.name,
      customNameTouched: false,
      saveMode: "new", // "new" | "into"
      deleteSources: false,
      asReinforcements: false
    };
    renderMergeDialogContent();
    openDialog("merge-dialog");
  }

  function renderMergeDialogContent() {
    const md = ui.mergeDraft;
    const container = document.getElementById("merge-dialog-content");
    if (!md || !container) return;
    const baseEnc = state.encounters.find((e) => e.id === md.baseEncounterId);
    if (!baseEnc) return;

    const allCandidates = getMergeCandidates(baseEnc);
    const filterTerm = (md.filter || "").trim().toLowerCase();
    const visibleCandidates = filterTerm
      ? allCandidates.filter(
          (e) =>
            e.name.toLowerCase().includes(filterTerm) ||
            (e.folder || "").toLowerCase().includes(filterTerm) ||
            (e.subtitle || "").toLowerCase().includes(filterTerm)
        )
      : allCandidates;

    const selectedEncs = allCandidates.filter((e) => md.selectedIds.has(e.id));
    if (!md.customNameTouched && md.mode === "saved") {
      md.newName = selectedEncs.length
        ? buildSuggestedMergedName(baseEnc, selectedEncs)
        : baseEnc.name;
    }

    const totalAddedGroups = selectedEncs.reduce((sum, e) => sum + e.groups.length, 0);
    const combinedMalice = mergeMaliceMovesDedup([
      baseEnc.maliceMoves,
      ...selectedEncs.map((e) => e.maliceMoves)
    ]);

    const baseFolder = (baseEnc.folder || "").trim().toLowerCase();
    const pickItemsHtml =
      visibleCandidates.length === 0
        ? `<p class="empty-roster">No matching saved encounters found.</p>`
        : visibleCandidates
            .map((e) => {
              const checked = md.selectedIds.has(e.id);
              const sameGroup = baseFolder && (e.folder || "").trim().toLowerCase() === baseFolder;
              const metaParts = [
                `${e.groups.length} group${e.groups.length === 1 ? "" : "s"}`,
                e.folder || e.subtitle || ""
              ].filter(Boolean);
              return `
                <label class="merge-pick-item ${checked ? "is-checked" : ""}">
                  <input type="checkbox" data-merge-pick="${escapeHtml(e.id)}" ${checked ? "checked" : ""}>
                  <div class="merge-pick-info">
                    <div class="merge-pick-name">${escapeHtml(e.name)}</div>
                    <div class="merge-pick-meta">${escapeHtml(metaParts.join(" · "))}</div>
                  </div>
                  ${sameGroup ? `<span class="badge badge-bronze">Same group</span>` : ""}
                  ${e.run ? `<span class="badge badge-crimson">Running</span>` : ""}
                </label>`;
            })
            .join("");

    const isLive = md.mode === "live";

    const optionsHtml = isLive
      ? `
        <div class="dialog-section">
          <label class="check-label">
            <input type="checkbox" id="dlg-merge-reinf" ${md.asReinforcements ? "checked" : ""}>
            Add merged enemies off-board as Reinforcements (deploy on cue)
          </label>
          <span class="field-hint">Otherwise, active enemies join the live battle immediately while each encounter's own reinforcement waves stay off-board. Encounter Malice moves are deduplicated automatically; original saved encounters are left untouched.</span>
        </div>`
      : `
        <div class="dialog-section">
          <p class="section-eyebrow">Merge Output</p>
          <div class="radio-row">
            <label class="radio-label">
              <input type="radio" name="merge-save-mode" value="new" ${md.saveMode === "new" ? "checked" : ""}>
              Create new combined encounter (keeps originals)
            </label>
            <label class="radio-label">
              <input type="radio" name="merge-save-mode" value="into" ${md.saveMode === "into" ? "checked" : ""}>
              Merge directly into "${escapeHtml(baseEnc.name)}"
            </label>
          </div>

          <div class="field" style="margin-top:6px;">
            <label for="dlg-merge-name">Merged Encounter Name</label>
            <input type="text" id="dlg-merge-name" value="${escapeHtml(md.newName)}" placeholder="Combined encounter name">
          </div>

          <div class="checkbox-row" style="margin-top:4px;">
            <label class="check-label">
              <input type="checkbox" id="dlg-merge-reinf" ${md.asReinforcements ? "checked" : ""}>
              Mark absorbed encounters as Reinforcements (off-board)
            </label>
            ${
              md.saveMode === "into"
                ? `<label class="check-label">
                    <input type="checkbox" id="dlg-merge-del-sources" ${md.deleteSources ? "checked" : ""}>
                    Delete absorbed saved encounters after merging
                  </label>`
                : ""
            }
          </div>
        </div>`;

    container.innerHTML = `
      <div class="dialog-header">
        <div>
          <h3 id="merge-dialog-title" class="dialog-title">${isLive ? "Merge Into Live Battle" : "Merge Encounters"}</h3>
          <p class="dialog-sub">Base: <strong>${escapeHtml(baseEnc.name)}</strong> (${baseEnc.groups.length} group${baseEnc.groups.length === 1 ? "" : "s"})</p>
        </div>
        <button type="button" class="btn btn-sm btn-ghost" data-close-dialog="merge-dialog" aria-label="Close">✕</button>
      </div>
      <div class="dialog-body">
        <div class="dialog-section">
          <p class="section-eyebrow">Select One or More Encounters to Combine</p>
          ${
            allCandidates.length > 6
              ? `<input type="text" id="dlg-merge-filter" value="${escapeHtml(md.filter)}" placeholder="Filter encounters by name or group…">`
              : ""
          }
          <div class="merge-pick-list">${pickItemsHtml}</div>
        </div>

        ${optionsHtml}

        <div class="merge-summary-box">
          ${
            selectedEncs.length === 0
              ? `Pick at least one encounter above to combine with <strong>${escapeHtml(baseEnc.name)}</strong>.`
              : `Will combine <strong>${selectedEncs.length + 1} encounters</strong> → <strong>+${totalAddedGroups} enemy group${totalAddedGroups === 1 ? "" : "s"}</strong> (${baseEnc.groups.length + totalAddedGroups} total) · <strong>${combinedMalice.length} unique Malice move${combinedMalice.length === 1 ? "" : "s"}</strong> (duplicates auto-removed).`
          }
        </div>

        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="btn" data-close-dialog="merge-dialog">Cancel</button>
          <button type="button" class="btn btn-primary" data-confirm-merge ${selectedEncs.length === 0 ? "disabled" : ""}>
            ${isLive ? `Merge ${selectedEncs.length || ""} Into Live Battle` : md.saveMode === "new" ? "Create Merged Encounter" : "Merge Into Encounter"}
          </button>
        </div>
      </div>
    `;
  }

  function executeMerge() {
    const md = ui.mergeDraft;
    if (!md) return;
    const baseEnc = state.encounters.find((e) => e.id === md.baseEncounterId);
    if (!baseEnc) return;

    const selectedEncs = state.encounters.filter((e) => md.selectedIds.has(e.id) && e.id !== baseEnc.id);
    if (!selectedEncs.length) {
      showToast("Select at least one encounter to merge");
      return;
    }

    if (md.mode === "live" && baseEnc.run) {
      const run = baseEnc.run;
      pushUndo(run);

      const heroCount = run.pcs.length;
      let addedGroupCount = 0;
      selectedEncs.forEach((src) => {
        const clonedBlueprints = cloneGroupsWithFreshIds(src.groups, md.asReinforcements, src.name);
        clonedBlueprints.forEach((bp) => {
          const belowMin = bp.minHeroes > 0 && heroCount < bp.minHeroes;
          const deployed = !bp.isReinforcement && !belowMin;
          let liveGrp;
          if (bp.kind === "single") {
            liveGrp = normalizeRunGroup({
              ...deepClone(bp),
              maxStamina: bp.stamina,
              currentStamina: bp.stamina,
              deployed,
              turnsTaken: bp.isSolo ? [false, false] : [false],
              reactionUsed: false,
              conditions: [],
              villainActions: (bp.villainActions || []).map((va) => ({ ...va, used: false }))
            });
          } else if (bp.kind === "minion") {
            const maxPool = bp.count * bp.perMinionStamina;
            liveGrp = normalizeRunGroup({
              ...deepClone(bp),
              maxPool,
              currentPool: maxPool,
              deployed,
              turnsTaken: [false],
              reactionUsed: false,
              conditions: []
            });
          } else {
            liveGrp = normalizeRunGroup({
              ...deepClone(bp),
              maxStamina: bp.stamina,
              deployed,
              turnsTaken: [false],
              reactionUsed: false,
              members: Array.from({ length: bp.count }, (_, idx) => ({
                idx: idx + 1,
                label: `#${idx + 1}`,
                maxStamina: bp.stamina,
                currentStamina: bp.stamina,
                conditions: []
              }))
            });
          }
          run.groups.push(liveGrp);
          addedGroupCount += 1;
        });
      });

      baseEnc.maliceMoves = mergeMaliceMovesDedup([
        baseEnc.maliceMoves,
        ...selectedEncs.map((e) => e.maliceMoves)
      ]);
      baseEnc.notes = mergeEncounterNotes([
        { name: baseEnc.name, notes: baseEnc.notes },
        ...selectedEncs.map((e) => ({ name: e.name, notes: e.notes }))
      ]);

      const names = selectedEncs.map((e) => e.name).join(", ");
      addLog(
        run,
        `Merged ${names} (+${addedGroupCount} enemy group${addedGroupCount === 1 ? "" : "s"}${md.asReinforcements ? " as Reinforcements" : ""}) into live combat!`
      );

      ui.mergeDraft = null;
      closeDialog("merge-dialog");
      saveState();
      render();
      showToast(`Merged ${names} into live battle (+${addedGroupCount} groups)`);
      return;
    }

    // Pre-battle Saved Merge
    const mergedGroups = [
      ...cloneGroupsWithFreshIds(baseEnc.groups, false),
      ...selectedEncs.flatMap((src) =>
        cloneGroupsWithFreshIds(src.groups, md.asReinforcements, src.name)
      )
    ];
    const mergedMalice = mergeMaliceMovesDedup([
      baseEnc.maliceMoves,
      ...selectedEncs.map((e) => e.maliceMoves)
    ]);
    const mergedNotes = mergeEncounterNotes([
      { name: baseEnc.name, notes: baseEnc.notes },
      ...selectedEncs.map((e) => ({ name: e.name, notes: e.notes }))
    ]);
    const mergedName =
      String(md.newName || "").trim() || buildSuggestedMergedName(baseEnc, selectedEncs);

    if (md.saveMode === "new") {
      const created = createEncounter(
        {
          name: mergedName,
          folder: baseEnc.folder || selectedEncs.find((e) => e.folder)?.folder || "",
          subtitle: baseEnc.subtitle || "",
          notes: mergedNotes,
          maliceMoves: mergedMalice,
          groups: mergedGroups,
          run: null
        },
        true
      );
      created.id = uid("enc");
      state.encounters.unshift(created);
      state.activeEncounterId = created.id;
      if (created.folder) ensureSavedGroupOpen(created.folder);
      ui.launchDraft = null;
      ui.mergeDraft = null;
      closeDialog("merge-dialog");
      saveState();
      render();
      showToast(`Created merged encounter "${created.name}"`);
    } else {
      baseEnc.name = mergedName;
      baseEnc.notes = mergedNotes;
      baseEnc.maliceMoves = mergedMalice;
      baseEnc.groups = mergedGroups;
      if (md.deleteSources) {
        const removeIds = new Set(selectedEncs.filter((e) => !e.run).map((e) => e.id));
        state.encounters = state.encounters.filter((e) => !removeIds.has(e.id));
      }
      ui.launchDraft = null;
      ui.mergeDraft = null;
      closeDialog("merge-dialog");
      saveState();
      render();
      showToast(`Merged ${selectedEncs.length} encounter${selectedEncs.length === 1 ? "" : "s"} into "${baseEnc.name}"`);
    }
  }

  // =========================================================================
  // Party & Encounter CRUD Helpers
  // =========================================================================

  function startNewPc() {
    ui.editingPcId = "__new__";
    ui.pcDraft = createPc({ name: "", ancestry: "", heroClass: "", maxStamina: 21, stability: 0, speed: 5 });
    state.activeView = "party";
    render();
  }

  function startEditPc(pcId) {
    const pc = state.party.find((p) => p.id === pcId);
    if (!pc) return;
    ui.editingPcId = pc.id;
    ui.pcDraft = deepClone(pc);
    state.activeView = "party";
    render();
  }

  function addPregenPc(pregenObj, quiet = false) {
    const exists = state.party.some((p) => p.name.toLowerCase() === pregenObj.name.toLowerCase());
    const name = exists ? `${pregenObj.name} (${state.party.length + 1})` : pregenObj.name;
    const pc = createPc({ ...pregenObj, id: undefined, name });
    state.party.push(pc);
    saveState();
    if (!quiet) {
      render();
      showToast(`Added ${pc.name} to party`);
    }
    return pc;
  }

  function addStarterParty(selectInLaunch = false) {
    const starters = DELIAN_TOMB_PREGENS.filter((p) => p.starter);
    let added = 0;
    starters.forEach((pg) => {
      if (!state.party.some((p) => p.name.toLowerCase() === pg.name.toLowerCase())) {
        const pc = addPregenPc(pg, true);
        if (selectInLaunch && ui.launchDraft) ui.launchDraft.selectedPcIds.add(pc.id);
        added += 1;
      }
    });
    saveState();
    render();
    showToast(added > 0 ? `Added ${added} Delian Tomb starter heroes` : "Starter heroes are already in your party");
  }

  function startNewEncounter() {
    ui.editingEncounterId = "__new__";
    ui.encounterDraft = createEncounter({
      name: "",
      subtitle: "",
      notes: "",
      maliceMoves: [],
      groups: [
        { kind: "normal", name: "Goblin Warrior", count: 2, stamina: 15, notes: "" }
      ]
    });
    state.activeView = "encounter";
    render();
  }

  function startEditEncounter(encId) {
    const enc = state.encounters.find((e) => e.id === encId);
    if (!enc) return;
    ui.editingEncounterId = enc.id;
    ui.encounterDraft = deepClone(enc);
    delete ui.encounterDraft.run;
    state.activeView = "encounter";
    render();
  }

  function commitEncounterDraft() {
    const draft = ui.encounterDraft;
    if (!draft) return;
    if (!draft.name.trim()) {
      showToast("Please enter an encounter name");
      return;
    }

    // Filter out blank sub-rows
    const cleaned = createEncounter(
      {
        ...draft,
        maliceMoves: (draft.maliceMoves || []).filter((m) => m.name.trim() || m.effect.trim()),
        groups: (draft.groups || []).map((g) => {
          if (g.kind !== "single") return g;
          return {
            ...g,
            reactions: (g.reactions || []).filter((r) => r.name.trim() || r.effect.trim()),
            maliceMoves: (g.maliceMoves || []).filter((m) => m.name.trim() || m.effect.trim()),
            villainActions: (g.villainActions || []).filter((va) => va.name.trim() || va.effect.trim())
          };
        })
      },
      true
    );

    if (ui.editingEncounterId === "__new__") {
      state.encounters.unshift(cleaned);
      state.activeEncounterId = cleaned.id;
      if (cleaned.folder) ensureSavedGroupOpen(cleaned.folder);
      ui.launchDraft = null;
      showToast(`Created "${cleaned.name}"`);
    } else {
      const idx = state.encounters.findIndex((e) => e.id === ui.editingEncounterId);
      if (idx >= 0) {
        const existingRun = state.encounters[idx].run;
        if (existingRun && Array.isArray(existingRun.groups)) {
          const bpById = new Map(cleaned.groups.map((g) => [g.id, g]));
          existingRun.groups.forEach((rg) => {
            const bp = bpById.get(rg.id);
            if (!bp) return;
            rg.notes = bp.notes;
            if (rg.kind === "single" && bp.kind === "single") {
              rg.endEffectDamage = bp.endEffectDamage;
              rg.reactions = deepClone(bp.reactions);
              rg.maliceMoves = deepClone(bp.maliceMoves);
            }
          });
        }
        cleaned.id = state.encounters[idx].id;
        cleaned.run = existingRun;
        state.encounters[idx] = cleaned;
        state.activeEncounterId = cleaned.id;
        if (cleaned.folder) ensureSavedGroupOpen(cleaned.folder);
        showToast(`Saved "${cleaned.name}"`);
      }
    }

    ui.editingEncounterId = null;
    ui.encounterDraft = null;
    saveState();
    render();
  }

  function loadEncounterPreset(presetObj, selectAfter = true, defaultFolder = "") {
    const withFolder =
      defaultFolder && !presetObj.folder && !presetObj.group
        ? { ...presetObj, folder: defaultFolder }
        : presetObj;
    const enc = createEncounter(withFolder, false);
    state.encounters.unshift(enc);
    if (enc.folder) ensureSavedGroupOpen(enc.folder);
    if (selectAfter) {
      state.activeEncounterId = enc.id;
      state.activeView = "encounter";
      ui.editingEncounterId = null;
      ui.encounterDraft = null;
      ui.launchDraft = null;
      ui.lastMalicePreview = null;
    }
    saveState();
    render();
    return enc;
  }

  // =========================================================================
  // Export / Import JSON
  // =========================================================================

  function exportAllJson() {
    const activeCampaign = getActiveCampaign();
    const slug = slugifyFilename(activeCampaign?.name);
    const payload = {
      exportedAt: new Date().toISOString(),
      tool: "Draw Steel Encounter Ledger",
      campaign: activeCampaign?.name || DEFAULT_CAMPAIGN_NAME,
      version: 1,
      party: state.party,
      encounters: state.encounters
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `draw-steel-encounters${slug ? `-${slug}` : ""}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Exported party & encounters JSON");
  }

  function importJsonFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        let addedPcs = 0;
        let addedEncs = 0;

        if (Array.isArray(data.party)) {
          data.party.forEach((p) => {
            if (!state.party.some((existing) => existing.id === p.id)) {
              state.party.push(createPc(p));
              addedPcs += 1;
            }
          });
        }
        const rawEncs = Array.isArray(data.encounters)
          ? data.encounters
          : Array.isArray(data.presets)
          ? data.presets
          : Array.isArray(data)
          ? data
          : [];
        rawEncs.forEach((e) => {
          if (e && typeof e === "object") {
            const enc = createEncounter(e, false);
            state.encounters.unshift(enc);
            addedEncs += 1;
          }
        });

        if (addedEncs > 0 && !state.activeEncounterId) {
          state.activeEncounterId = state.encounters[0].id;
        }
        saveState();
        render();
        showToast(`Imported ${addedPcs} hero(es) & ${addedEncs} encounter(s)`);
      } catch (err) {
        showToast("Invalid JSON file");
      }
    };
    reader.readAsText(file);
  }

  // =========================================================================
  // Toast Helper
  // =========================================================================

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove("is-visible");
    }, 2600);
  }

  // =========================================================================
  // Event Wiring
  // =========================================================================

  // Sidebar fixed controls
  document.getElementById("campaign-select")?.addEventListener("change", (e) => {
    switchCampaign(e.target.value);
  });
  document.getElementById("btn-campaign-new")?.addEventListener("click", () => openCampaignDialog(true));
  document.getElementById("btn-campaign-manage")?.addEventListener("click", () => openCampaignDialog(false));
  document.getElementById("btn-new-encounter")?.addEventListener("click", startNewEncounter);
  document.getElementById("btn-open-party")?.addEventListener("click", () => {
    state.activeView = "party";
    ui.editingEncounterId = null;
    ui.encounterDraft = null;
    saveState();
    render();
  });
  document.getElementById("btn-export-json")?.addEventListener("click", exportAllJson);
  document.getElementById("btn-import-json")?.addEventListener("click", () => {
    document.getElementById("import-file-input")?.click();
  });
  document.getElementById("import-file-input")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) importJsonFile(file);
    e.target.value = "";
  });
  document.getElementById("preset-file-input")?.addEventListener("change", (e) => {
    loadPresetFilesFromPicker(e.target.files);
    e.target.value = "";
  });

  // Sidebar dynamic delegation
  document.querySelector(".sidebar")?.addEventListener("click", (e) => {
    const selEnc = e.target.closest("[data-select-enc]");
    if (selEnc) {
      const id = selEnc.getAttribute("data-select-enc");
      state.activeEncounterId = id;
      state.activeView = "encounter";
      ui.editingEncounterId = null;
      ui.encounterDraft = null;
      ui.lastMalicePreview = null;
      saveState();
      render();
      return;
    }

    const loadPreset = e.target.closest("[data-load-preset]");
    if (loadPreset) {
      const [pIdxStr, idxStr] = loadPreset.getAttribute("data-load-preset").split(":");
      const pack = presetState.packs[Number(pIdxStr)];
      const item = pack?.presets?.[Number(idxStr)];
      if (item) {
        const enc = loadEncounterPreset(item, true, pack.title || "");
        showToast(`Added "${enc.name}"`);
      }
      return;
    }

    const loadPack = e.target.closest("[data-load-pack]");
    if (loadPack) {
      e.preventDefault();
      e.stopPropagation();
      const pack = presetState.packs[Number(loadPack.getAttribute("data-load-pack"))];
      if (pack && pack.presets.length) {
        let lastEnc = null;
        for (let i = pack.presets.length - 1; i >= 0; i -= 1) {
          lastEnc = loadEncounterPreset(pack.presets[i], false, pack.title || "");
        }
        if (lastEnc) {
          state.activeEncounterId = lastEnc.id;
          state.activeView = "encounter";
          ui.editingEncounterId = null;
          ui.encounterDraft = null;
          saveState();
          render();
          showToast(`Loaded ${pack.presets.length} encounters from "${pack.title}"`);
        }
      }
      return;
    }

    const loadPartyPack = e.target.closest("[data-load-preset-party]");
    if (loadPartyPack) {
      const pack = presetState.packs[Number(loadPartyPack.getAttribute("data-load-preset-party"))];
      if (pack && pack.party.length) {
        let added = 0;
        pack.party.forEach((p) => {
          if (!state.party.some((x) => x.name.toLowerCase() === String(p.name || "").toLowerCase())) {
            addPregenPc(p, true);
            added += 1;
          }
        });
        state.activeView = "party";
        saveState();
        render();
        showToast(added > 0 ? `Added ${added} heroes to Party Roster` : "Those heroes are already in your party");
      }
      return;
    }

    if (e.target.closest("#btn-reload-presets")) {
      loadPresetsFromDirectory(true);
      return;
    }
    if (e.target.closest("#btn-load-preset-files")) {
      document.getElementById("preset-file-input")?.click();
      return;
    }
  });

  // Persist expand/collapse state for Saved Encounter groups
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

  // Main Workspace & Dialogs shared click delegation
  function handleAppClick(e) {
    const closeDlg = e.target.closest("[data-close-dialog]");
    if (closeDlg) {
      const id = closeDlg.getAttribute("data-close-dialog");
      closeDialog(id);
      if (id === "enemy-dialog") ui.activeEnemyDialogGroupId = null;
      if (id === "pc-dialog") ui.activePcDialogId = null;
      if (id === "malice-dialog") ui.activeMaliceModal = null;
      if (id === "merge-dialog") ui.mergeDraft = null;
      return;
    }

    // Welcome & navigation
    if (e.target.closest("[data-welcome-new]")) {
      startNewEncounter();
      return;
    }
    if (e.target.closest("[data-goto-party]")) {
      state.activeView = "party";
      ui.editingEncounterId = null;
      ui.encounterDraft = null;
      saveState();
      render();
      return;
    }
    if (e.target.closest("[data-back-to-encounter]")) {
      state.activeView = "encounter";
      saveState();
      render();
      return;
    }

    // Party view actions
    if (e.target.closest("[data-new-pc]")) {
      startNewPc();
      return;
    }
    if (e.target.closest("[data-cancel-pc-edit]")) {
      ui.editingPcId = null;
      ui.pcDraft = null;
      render();
      return;
    }
    const editPc = e.target.closest("[data-edit-pc]");
    if (editPc) {
      startEditPc(editPc.getAttribute("data-edit-pc"));
      return;
    }
    const delPc = e.target.closest("[data-delete-pc]");
    if (delPc) {
      const id = delPc.getAttribute("data-delete-pc");
      state.party = state.party.filter((p) => p.id !== id);
      if (ui.editingPcId === id) {
        ui.editingPcId = null;
        ui.pcDraft = null;
      }
      saveState();
      render();
      showToast("Removed hero from party");
      return;
    }
    const addPregen = e.target.closest("[data-add-pregen]");
    if (addPregen) {
      const pg = DELIAN_TOMB_PREGENS[Number(addPregen.getAttribute("data-add-pregen"))];
      if (pg) addPregenPc(pg, false);
      return;
    }
    if (e.target.closest("[data-add-starter-party]")) {
      e.preventDefault();
      e.stopPropagation();
      addStarterParty(false);
      return;
    }
    if (e.target.closest("[data-add-starter-party-and-select]")) {
      addStarterParty(true);
      return;
    }

    // Encounter Setup actions
    const openMerge = e.target.closest("[data-open-merge]");
    if (openMerge) {
      openMergeDialog(openMerge.getAttribute("data-open-merge"));
      return;
    }
    if (e.target.closest("[data-confirm-merge]")) {
      executeMerge();
      return;
    }

    const editEnc = e.target.closest("[data-edit-enc]");
    if (editEnc) {
      startEditEncounter(editEnc.getAttribute("data-edit-enc"));
      return;
    }
    const dupEnc = e.target.closest("[data-dup-enc]");
    if (dupEnc) {
      const orig = state.encounters.find((x) => x.id === dupEnc.getAttribute("data-dup-enc"));
      if (orig) {
        const copy = createEncounter({ ...deepClone(orig), name: `${orig.name} (Copy)`, run: null }, false);
        state.encounters.unshift(copy);
        state.activeEncounterId = copy.id;
        ui.launchDraft = null;
        saveState();
        render();
        showToast(`Duplicated "${orig.name}"`);
      }
      return;
    }
    const delEnc = e.target.closest("[data-delete-enc]");
    if (delEnc) {
      const id = delEnc.getAttribute("data-delete-enc");
      const target = state.encounters.find((x) => x.id === id);
      if (!target) return;
      if (!window.confirm(`Delete "${target.name}"?`)) return;
      state.encounters = state.encounters.filter((x) => x.id !== id);
      if (state.activeEncounterId === id) {
        state.activeEncounterId = state.encounters[0]?.id || null;
      }
      ui.editingEncounterId = null;
      ui.encounterDraft = null;
      ui.launchDraft = null;
      ui.lastMalicePreview = null;
      saveState();
      render();
      showToast(`Deleted "${target.name}"`);
      return;
    }
    if (e.target.closest("[data-cancel-enc-edit]")) {
      ui.editingEncounterId = null;
      ui.encounterDraft = null;
      render();
      return;
    }

    // Draft Encounter repeaters
    if (ui.encounterDraft) {
      if (e.target.closest("[data-add-mm]")) {
        ui.encounterDraft.maliceMoves.push(normalizeMaliceMove({ cost: "3", name: "", effect: "" }));
        renderWorkspace();
        return;
      }
      const remMm = e.target.closest("[data-remove-mm]");
      if (remMm) {
        ui.encounterDraft.maliceMoves.splice(Number(remMm.getAttribute("data-remove-mm")), 1);
        renderWorkspace();
        return;
      }
      const addGrp = e.target.closest("[data-add-grp]");
      if (addGrp) {
        const kind = addGrp.getAttribute("data-add-grp");
        const defaults =
          kind === "single"
            ? { kind: "single", name: "", stamina: 40 }
            : kind === "minion"
            ? { kind: "minion", name: "", count: 4, perMinionStamina: 4 }
            : { kind: "normal", name: "", count: 2, stamina: 15 };
        ui.encounterDraft.groups.push(normalizeGroupBlueprint(defaults));
        renderWorkspace();
        return;
      }
      const splitDraftGrp = e.target.closest("[data-split-draft-grp]");
      if (splitDraftGrp) {
        const [idxStr, mode] = splitDraftGrp.getAttribute("data-split-draft-grp").split(":");
        const idx = Number(idxStr);
        const orig = ui.encounterDraft.groups[idx];
        if (orig && orig.kind === "normal") {
          const count = Math.max(1, intOr(orig.count, 1));
          const makeSingle = (suffix) =>
            normalizeGroupBlueprint({
              id: uid("grp"),
              kind: "single",
              name: suffix ? `${orig.name || "Enemy"} ${suffix}` : orig.name || "Enemy",
              role: "",
              stamina: orig.stamina,
              isSolo: false,
              isCaptain: true,
              attachedToGroupId: "",
              minHeroes: orig.minHeroes || 0,
              isReinforcement: orig.isReinforcement,
              reinforcementNote: orig.reinforcementNote,
              reactions: [],
              maliceMoves: [],
              villainActions: [],
              notes: orig.notes
            });

          if (mode === "all" || count <= 1) {
            const singles = Array.from({ length: count }, (_, i) =>
              makeSingle(count > 1 ? `#${i + 1}` : "")
            );
            ui.encounterDraft.groups.splice(idx, 1, ...singles);
          } else {
            orig.count = count - 1;
            ui.encounterDraft.groups.splice(idx + 1, 0, makeSingle(`#${count}`));
          }
          renderWorkspace();
        }
        return;
      }
      const moveGrp = e.target.closest("[data-move-grp]");
      if (moveGrp) {
        const [idxStr, dirStr] = moveGrp.getAttribute("data-move-grp").split(":");
        const idx = Number(idxStr);
        const target = idx + Number(dirStr);
        const list = ui.encounterDraft.groups;
        if (target >= 0 && target < list.length) {
          const [item] = list.splice(idx, 1);
          list.splice(target, 0, item);
          renderWorkspace();
        }
        return;
      }
      const dupGrp = e.target.closest("[data-dup-grp]");
      if (dupGrp) {
        const idx = Number(dupGrp.getAttribute("data-dup-grp"));
        const orig = ui.encounterDraft.groups[idx];
        if (orig) {
          const copy = deepClone(orig);
          copy.id = uid("grp");
          if (copy.kind === "single") copy.attachedToGroupId = "";
          ui.encounterDraft.groups.splice(idx + 1, 0, copy);
          renderWorkspace();
        }
        return;
      }
      const remGrp = e.target.closest("[data-remove-grp]");
      if (remGrp) {
        const idx = Number(remGrp.getAttribute("data-remove-grp"));
        const [removed] = ui.encounterDraft.groups.splice(idx, 1);
        if (removed && removed.kind === "minion") {
          ui.encounterDraft.groups.forEach((g) => {
            if (g.kind === "single" && g.attachedToGroupId === removed.id) g.attachedToGroupId = "";
          });
        }
        renderWorkspace();
        return;
      }
      const addRx = e.target.closest("[data-add-grp-rx]");
      if (addRx) {
        const g = ui.encounterDraft.groups[Number(addRx.getAttribute("data-add-grp-rx"))];
        if (g && g.kind === "single") {
          g.reactions.push(normalizeReaction({}));
          renderWorkspace();
        }
        return;
      }
      const remRx = e.target.closest("[data-remove-grp-rx]");
      if (remRx) {
        const [gIdx, rIdx] = remRx.getAttribute("data-remove-grp-rx").split(":").map(Number);
        ui.encounterDraft.groups[gIdx]?.reactions?.splice(rIdx, 1);
        renderWorkspace();
        return;
      }
      const addEmm = e.target.closest("[data-add-grp-mm]");
      if (addEmm) {
        const g = ui.encounterDraft.groups[Number(addEmm.getAttribute("data-add-grp-mm"))];
        if (g && g.kind === "single") {
          g.maliceMoves.push(normalizeMaliceMove({ cost: "2" }));
          renderWorkspace();
        }
        return;
      }
      const remEmm = e.target.closest("[data-remove-grp-mm]");
      if (remEmm) {
        const [gIdx, mIdx] = remEmm.getAttribute("data-remove-grp-mm").split(":").map(Number);
        ui.encounterDraft.groups[gIdx]?.maliceMoves?.splice(mIdx, 1);
        renderWorkspace();
        return;
      }
      const addVa = e.target.closest("[data-add-grp-va]");
      if (addVa) {
        const g = ui.encounterDraft.groups[Number(addVa.getAttribute("data-add-grp-va"))];
        if (g && g.kind === "single") {
          g.villainActions.push(normalizeVillainAction({ order: g.villainActions.length + 1 }, g.villainActions.length));
          renderWorkspace();
        }
        return;
      }
      const remVa = e.target.closest("[data-remove-grp-va]");
      if (remVa) {
        const [gIdx, vIdx] = remVa.getAttribute("data-remove-grp-va").split(":").map(Number);
        ui.encounterDraft.groups[gIdx]?.villainActions?.splice(vIdx, 1);
        renderWorkspace();
        return;
      }
    }

    // Launch Screen actions
    const selAllPcs = e.target.closest("[data-launch-select-all]");
    if (selAllPcs && ui.launchDraft) {
      if (selAllPcs.getAttribute("data-launch-select-all") === "1") {
        ui.launchDraft.selectedPcIds = new Set(state.party.map((p) => p.id));
      } else {
        ui.launchDraft.selectedPcIds.clear();
      }
      renderWorkspace();
      return;
    }
    const initBtn = e.target.closest("[data-launch-init]");
    if (initBtn && ui.launchDraft) {
      const mode = initBtn.getAttribute("data-launch-init");
      ui.launchDraft.initMode = mode;
      if (mode === "party" || mode === "enemies") {
        ui.launchDraft.chosenSide = mode;
      }
      renderWorkspace();
      return;
    }
    if (e.target.closest("[data-launch-roll]") && ui.launchDraft) {
      const roll = Math.floor(Math.random() * 10) + 1;
      ui.launchDraft.rollResult = roll;
      ui.launchDraft.chosenSide = roll >= 6 ? "party" : "enemies";
      renderWorkspace();
      return;
    }
    if (e.target.closest("[data-launch-start]")) {
      const enc = getActiveEncounter();
      if (!enc) return;
      const ld = ensureLaunchDraft(enc);
      let side = ld.chosenSide;
      if (ld.initMode === "roll" && ld.rollResult == null) {
        const roll = Math.floor(Math.random() * 10) + 1;
        side = roll >= 6 ? "party" : "enemies";
        showToast(`Initiative 1d10 rolled ${roll} — ${side === "party" ? "Party" : "Enemies"} first!`);
      }
      state.lastVictories = clamp(intOr(ld.victories, 0), 0, 99);
      enc.run = createRunFromEncounter(enc, Array.from(ld.selectedPcIds), side, state.lastVictories);
      ui.lastMalicePreview = null;
      saveState();
      render();
      return;
    }

    // Runner Top Bar actions
    if (e.target.closest("[data-undo-run]")) {
      undoRunAction();
      return;
    }
    if (e.target.closest("[data-next-round]")) {
      advanceRound();
      return;
    }
    if (e.target.closest("[data-relaunch-enc]")) {
      const enc = getActiveEncounter();
      if (!enc) return;
      if (enc.run && !window.confirm("Reset current combat progress and return to the Launch screen?")) return;
      enc.run = null;
      if (enc.folder) ensureSavedGroupOpen(enc.folder);
      ui.launchDraft = null;
      ui.lastMalicePreview = null;
      saveState();
      render();
      return;
    }

    const clearFolder = e.target.closest("[data-clear-folder]");
    if (clearFolder) {
      setEncounterFolder(clearFolder.getAttribute("data-clear-folder"), "");
      return;
    }

    // Initiative clicks
    const pcTurn = e.target.closest("[data-pc-turn]");
    if (pcTurn) {
      togglePcTurn(pcTurn.getAttribute("data-pc-turn"));
      return;
    }
    const pcRx = e.target.closest("[data-pc-rx]");
    if (pcRx) {
      togglePcReaction(pcRx.getAttribute("data-pc-rx"));
      return;
    }
    const pcOut = e.target.closest("[data-pc-out]");
    if (pcOut) {
      togglePcOut(pcOut.getAttribute("data-pc-out"));
      return;
    }
    const openPc = e.target.closest("[data-open-pc]");
    if (openPc) {
      openPcDialog(openPc.getAttribute("data-open-pc"));
      return;
    }

    const enemyTurn = e.target.closest("[data-enemy-turn]");
    if (enemyTurn) {
      const [gId, idxStr] = enemyTurn.getAttribute("data-enemy-turn").split(":");
      toggleEnemyTurn(gId, Number(idxStr));
      return;
    }
    const enemyRx = e.target.closest("[data-enemy-rx]");
    if (enemyRx) {
      toggleEnemyReaction(enemyRx.getAttribute("data-enemy-rx"));
      return;
    }
    const openEnemy = e.target.closest("[data-open-enemy]");
    if (openEnemy) {
      e.stopPropagation();
      openEnemyDialog(openEnemy.getAttribute("data-open-enemy"));
      return;
    }

    // Malice controls
    const maliceDelta = e.target.closest("[data-malice-delta]");
    if (maliceDelta) {
      adjustMalice(Number(maliceDelta.getAttribute("data-malice-delta")));
      return;
    }
    const spendEncMm = e.target.closest("[data-spend-enc-mm]");
    if (spendEncMm) {
      const enc = getActiveEncounter();
      const move = enc?.maliceMoves?.[Number(spendEncMm.getAttribute("data-spend-enc-mm"))];
      if (move) spendMaliceMove(move, "Encounter", null, false);
      return;
    }
    const spendBasicMm = e.target.closest("[data-spend-basic-mm]");
    if (spendBasicMm) {
      const move = BASIC_MALICE_MOVES[Number(spendBasicMm.getAttribute("data-spend-basic-mm"))];
      if (move) spendMaliceMove(move, "Basic Malice", null, true);
      return;
    }
    const spendEnemyMm = e.target.closest("[data-spend-enemy-mm]");
    if (spendEnemyMm) {
      const enc = getActiveEncounter();
      const [gId, mIdxStr] = spendEnemyMm.getAttribute("data-spend-enemy-mm").split(":");
      const g = enc?.run?.groups.find((x) => x.id === gId);
      const move = g?.maliceMoves?.[Number(mIdxStr)];
      if (g && move) spendMaliceMove(move, g.name, null, false);
      return;
    }
    const previewEncMm = e.target.closest("[data-preview-enc-mm]");
    if (previewEncMm) {
      const idx = previewEncMm.getAttribute("data-preview-enc-mm");
      const key = `enc:${idx}`;
      if (ui.lastMalicePreview?.previewOnly && ui.lastMalicePreview.key === key) {
        ui.lastMalicePreview = null;
      } else {
        const enc = getActiveEncounter();
        const move = enc?.maliceMoves?.[Number(idx)];
        if (move) {
          const parsed = parseMaliceCost(move.cost);
          ui.lastMalicePreview = {
            key,
            previewOnly: true,
            title: move.name,
            cost: parsed.label,
            minCost: parsed.min,
            effect: move.effect,
            source: "Encounter",
            spendAttr: "data-spend-enc-mm",
            spendVal: idx
          };
        }
      }
      renderWorkspace();
      return;
    }
    const previewBasicMm = e.target.closest("[data-preview-basic-mm]");
    if (previewBasicMm) {
      const idx = previewBasicMm.getAttribute("data-preview-basic-mm");
      const key = `basic:${idx}`;
      if (ui.lastMalicePreview?.previewOnly && ui.lastMalicePreview.key === key) {
        ui.lastMalicePreview = null;
      } else {
        const move = BASIC_MALICE_MOVES[Number(idx)];
        if (move) {
          const parsed = parseMaliceCost(move.cost);
          ui.lastMalicePreview = {
            key,
            previewOnly: true,
            title: move.name,
            cost: parsed.label,
            minCost: parsed.min,
            effect: move.effect,
            source: "Basic Malice",
            spendAttr: "data-spend-basic-mm",
            spendVal: idx
          };
        }
      }
      renderWorkspace();
      return;
    }
    const previewEnemyMm = e.target.closest("[data-preview-enemy-mm]");
    if (previewEnemyMm) {
      const val = previewEnemyMm.getAttribute("data-preview-enemy-mm");
      const key = `enemy:${val}`;
      if (ui.lastMalicePreview?.previewOnly && ui.lastMalicePreview.key === key) {
        ui.lastMalicePreview = null;
      } else {
        const enc = getActiveEncounter();
        const [gId, mIdxStr] = val.split(":");
        const g = enc?.run?.groups.find((x) => x.id === gId);
        const move = g?.maliceMoves?.[Number(mIdxStr)];
        if (g && move) {
          const parsed = parseMaliceCost(move.cost);
          ui.lastMalicePreview = {
            key,
            previewOnly: true,
            title: move.name,
            cost: parsed.label,
            minCost: parsed.min,
            effect: move.effect,
            source: g.name,
            spendAttr: "data-spend-enemy-mm",
            spendVal: val
          };
        }
      }
      renderWorkspace();
      return;
    }
    if (e.target.closest("[data-dismiss-malice-preview]")) {
      ui.lastMalicePreview = null;
      renderWorkspace();
      return;
    }
    const confirmMalice = e.target.closest("[data-confirm-malice-spend]");
    if (confirmMalice && ui.activeMaliceModal) {
      const cost = Number(confirmMalice.getAttribute("data-confirm-malice-spend"));
      const m = ui.activeMaliceModal;
      ui.activeMaliceModal = null;
      closeDialog("malice-dialog");
      spendMaliceMove(m.move, m.sourceLabel, cost, m.isBasic);
      return;
    }
    if (e.target.closest("[data-confirm-malice-custom]") && ui.activeMaliceModal) {
      const input = document.getElementById("dlg-malice-custom");
      const cost = intOr(input?.value, ui.activeMaliceModal.min);
      const m = ui.activeMaliceModal;
      ui.activeMaliceModal = null;
      closeDialog("malice-dialog");
      spendMaliceMove(m.move, m.sourceLabel, cost, m.isBasic);
      return;
    }

    // Reinforcements & Revive
    const deployBtn = e.target.closest("[data-deploy-reinf]");
    if (deployBtn) {
      deployReinforcement(deployBtn.getAttribute("data-deploy-reinf"));
      return;
    }
    const reviveBtn = e.target.closest("[data-revive-group]");
    if (reviveBtn) {
      reviveGroup(reviveBtn.getAttribute("data-revive-group"));
      return;
    }

    // Enemy Dialog combat actions
    const sDmg = e.target.closest("[data-single-dmg]");
    if (sDmg) {
      const [gId, amt] = sDmg.getAttribute("data-single-dmg").split(":");
      applySingleDamage(gId, Number(amt), false);
      return;
    }
    const sHeal = e.target.closest("[data-single-heal]");
    if (sHeal) {
      const [gId, amt] = sHeal.getAttribute("data-single-heal").split(":");
      applySingleDamage(gId, Number(amt), true);
      return;
    }
    const sCustom = e.target.closest("[data-single-custom]");
    if (sCustom) {
      const [gId, mode] = sCustom.getAttribute("data-single-custom").split(":");
      const amt = intOr(document.getElementById("dlg-single-amt")?.value, 0);
      applySingleDamage(gId, amt, mode === "heal");
      return;
    }
    const sEndEff = e.target.closest("[data-single-end-effect]");
    if (sEndEff) {
      const rawVal = sEndEff.getAttribute("data-single-end-effect") || "";
      const sep = rawVal.indexOf(":");
      const gId = sep >= 0 ? rawVal.slice(0, sep) : rawVal;
      const cond = sep >= 0 ? rawVal.slice(sep + 1) : "";
      applySingleEndEffect(gId, cond);
      return;
    }

    const mMode = e.target.closest("[data-minion-mode]");
    if (mMode) {
      ui.minionDamageMode = mMode.getAttribute("data-minion-mode");
      renderEnemyDialogContent();
      return;
    }
    const mDmg = e.target.closest("[data-minion-dmg]");
    if (mDmg) {
      const [gId, amt] = mDmg.getAttribute("data-minion-dmg").split(":");
      applyMinionPoolChange(gId, Number(amt), false);
      return;
    }
    const mCustom = e.target.closest("[data-minion-custom]");
    if (mCustom) {
      const [gId, mode] = mCustom.getAttribute("data-minion-custom").split(":");
      const amt = intOr(document.getElementById("dlg-minion-amt")?.value, 0);
      applyMinionPoolChange(gId, amt, mode === "restore");
      return;
    }
    const mAreaApply = e.target.closest("[data-minion-area-apply]");
    if (mAreaApply) {
      const gId = mAreaApply.getAttribute("data-minion-area-apply");
      const enc = getActiveEncounter();
      const g = enc?.run?.groups.find((x) => x.id === gId && x.kind === "minion");
      if (g) {
        const calc = calcMinionAreaDamage(g, ui.minionAreaDmg, ui.minionAreaTargets, ui.minionAreaMod);
        applyMinionPoolChange(gId, calc.finalPoolDmg, false, calc);
      }
      return;
    }

    const nDmg = e.target.closest("[data-normal-dmg]");
    if (nDmg) {
      const [gId, mIdx, amt] = nDmg.getAttribute("data-normal-dmg").split(":");
      applyNormalMemberDamage(gId, Number(mIdx), Number(amt), false);
      return;
    }
    const nCustom = e.target.closest("[data-normal-custom]");
    if (nCustom) {
      const [gId, mIdx, mode] = nCustom.getAttribute("data-normal-custom").split(":");
      const amt = intOr(document.getElementById(`dlg-norm-amt-${mIdx}`)?.value, 0);
      applyNormalMemberDamage(gId, Number(mIdx), amt, mode === "heal");
      return;
    }
    const splitMem = e.target.closest("[data-split-member]");
    if (splitMem) {
      const [gId, mIdx] = splitMem.getAttribute("data-split-member").split(":");
      splitNormalMember(gId, Number(mIdx), "");
      return;
    }
    const splitAll = e.target.closest("[data-split-all]");
    if (splitAll) {
      splitNormalGroupAll(splitAll.getAttribute("data-split-all"));
      return;
    }

    const toggleCond = e.target.closest("[data-toggle-cond]");
    if (toggleCond) {
      const [gId, cond] = toggleCond.getAttribute("data-toggle-cond").split(":");
      toggleCondition(gId, cond, null);
      return;
    }
    const toggleMemberCond = e.target.closest("[data-toggle-member-cond]");
    if (toggleMemberCond) {
      const [gId, mIdx, cond] = toggleMemberCond.getAttribute("data-toggle-member-cond").split(":");
      toggleCondition(gId, cond, Number(mIdx));
      return;
    }
    const toggleVa = e.target.closest("[data-toggle-va]");
    if (toggleVa) {
      const [gId, vaId] = toggleVa.getAttribute("data-toggle-va").split(":");
      toggleVillainAction(gId, vaId);
      return;
    }
  }

  const wsEl = document.getElementById("workspace");
  wsEl?.addEventListener("click", handleAppClick);
  document.getElementById("enemy-dialog")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) {
      closeDialog("enemy-dialog");
      ui.activeEnemyDialogGroupId = null;
      return;
    }
    handleAppClick(e);
  });
  document.getElementById("pc-dialog")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) {
      closeDialog("pc-dialog");
      ui.activePcDialogId = null;
      return;
    }
    handleAppClick(e);
  });
  document.getElementById("malice-dialog")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) {
      closeDialog("malice-dialog");
      ui.activeMaliceModal = null;
      return;
    }
    handleAppClick(e);
  });
  document.getElementById("merge-dialog")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) {
      closeDialog("merge-dialog");
      ui.mergeDraft = null;
      return;
    }
    handleAppClick(e);
  });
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
  document.getElementById("merge-dialog")?.addEventListener("change", (e) => {
    if (!ui.mergeDraft) return;
    const pickId = e.target.getAttribute("data-merge-pick");
    if (pickId) {
      if (e.target.checked) ui.mergeDraft.selectedIds.add(pickId);
      else ui.mergeDraft.selectedIds.delete(pickId);
      renderMergeDialogContent();
      return;
    }
    if (e.target.name === "merge-save-mode") {
      ui.mergeDraft.saveMode = e.target.value === "into" ? "into" : "new";
      renderMergeDialogContent();
      return;
    }
    if (e.target.id === "dlg-merge-reinf") {
      ui.mergeDraft.asReinforcements = e.target.checked;
      return;
    }
    if (e.target.id === "dlg-merge-del-sources") {
      ui.mergeDraft.deleteSources = e.target.checked;
      return;
    }
  });
  document.getElementById("merge-dialog")?.addEventListener("input", (e) => {
    if (!ui.mergeDraft) return;
    if (e.target.id === "dlg-merge-name") {
      ui.mergeDraft.newName = e.target.value;
      ui.mergeDraft.customNameTouched = true;
      return;
    }
    if (e.target.id === "dlg-merge-filter") {
      ui.mergeDraft.filter = e.target.value;
      renderMergeDialogContent();
      const inp = document.getElementById("dlg-merge-filter");
      if (inp && typeof inp.focus === "function") {
        inp.focus();
        if (typeof inp.setSelectionRange === "function") {
          inp.setSelectionRange(inp.value.length, inp.value.length);
        }
      }
    }
  });

  // Live input/change listeners in workspace
  wsEl?.addEventListener("input", (e) => {
    if (e.target.id === "launch-victories" && ui.launchDraft) {
      ui.launchDraft.victories = clamp(intOr(e.target.value, 0), 0, 99);
      const previewTotal = wsEl.querySelector(".malice-preview-total");
      const previewFormula = wsEl.querySelector(".malice-preview-formula");
      const heroCount = ui.launchDraft.selectedPcIds.size;
      if (previewTotal) previewTotal.textContent = String(ui.launchDraft.victories + heroCount + 1);
      if (previewFormula) {
        previewFormula.textContent = `${ui.launchDraft.victories} Victories + ${heroCount} hero${heroCount === 1 ? "" : "es"} + 1 (Round 1)`;
      }
      return;
    }

    if (e.target.id === "runner-live-notes") {
      const enc = getActiveEncounter();
      if (enc) {
        enc.notes = e.target.value;
        saveState();
      }
      return;
    }

    if (!ui.encounterDraft) return;
    const encField = e.target.getAttribute("data-draft-enc");
    if (encField) {
      ui.encounterDraft[encField] = e.target.value;
      return;
    }

    const mmField = e.target.getAttribute("data-draft-mm");
    if (mmField) {
      const [idx, key] = mmField.split(":");
      if (ui.encounterDraft.maliceMoves[Number(idx)]) {
        ui.encounterDraft.maliceMoves[Number(idx)][key] = e.target.value;
      }
      return;
    }

    const grpField = e.target.getAttribute("data-draft-grp");
    if (grpField) {
      const [idx, key] = grpField.split(":");
      const g = ui.encounterDraft.groups[Number(idx)];
      if (g) {
        g[key] =
          key === "stamina" || key === "count" || key === "perMinionStamina"
            ? intOr(e.target.value, 1)
            : key === "endEffectDamage"
            ? clamp(intOr(e.target.value, 1), 1, 999)
            : key === "minHeroes"
            ? clamp(intOr(e.target.value, 0), 0, 20)
            : e.target.value;
      }
      return;
    }

    const rxField = e.target.getAttribute("data-draft-grp-rx");
    if (rxField) {
      const [gIdx, rIdx, key] = rxField.split(":");
      const r = ui.encounterDraft.groups[Number(gIdx)]?.reactions?.[Number(rIdx)];
      if (r) r[key] = e.target.value;
      return;
    }

    const emmField = e.target.getAttribute("data-draft-grp-mm");
    if (emmField) {
      const [gIdx, mIdx, key] = emmField.split(":");
      const m = ui.encounterDraft.groups[Number(gIdx)]?.maliceMoves?.[Number(mIdx)];
      if (m) m[key] = e.target.value;
      return;
    }

    const vaField = e.target.getAttribute("data-draft-grp-va");
    if (vaField) {
      const [gIdx, vIdx, key] = vaField.split(":");
      const va = ui.encounterDraft.groups[Number(gIdx)]?.villainActions?.[Number(vIdx)];
      if (va) va[key] = key === "order" ? intOr(e.target.value, 1) : e.target.value;
      return;
    }
  });

  wsEl?.addEventListener("change", (e) => {
    const quickFolder = e.target.getAttribute("data-quick-folder");
    if (quickFolder) {
      setEncounterFolder(quickFolder, e.target.value);
      return;
    }

    const launchPc = e.target.getAttribute("data-launch-pc");
    if (launchPc && ui.launchDraft) {
      if (e.target.checked) ui.launchDraft.selectedPcIds.add(launchPc);
      else ui.launchDraft.selectedPcIds.delete(launchPc);
      renderWorkspace();
      return;
    }

    const grpChk = e.target.getAttribute("data-draft-grp-chk");
    if (grpChk && ui.encounterDraft) {
      const [idx, key] = grpChk.split(":");
      const g = ui.encounterDraft.groups[Number(idx)];
      if (g) {
        if (key === "hasEndEffect") {
          g.endEffectDamage = e.target.checked ? (g.endEffectDamage > 0 ? g.endEffectDamage : 5) : 0;
        } else {
          g[key] = e.target.checked;
          if (key === "isCaptain" && !g.isCaptain) g.attachedToGroupId = "";
        }
        renderWorkspace();
      }
      return;
    }

    // Re-render setup card on pool-affecting or select changes
    const grpField = e.target.getAttribute("data-draft-grp");
    if (grpField && ui.encounterDraft) {
      const [idx, key] = grpField.split(":");
      if (key === "minHeroes" && ui.encounterDraft.groups[Number(idx)]) {
        ui.encounterDraft.groups[Number(idx)].minHeroes = clamp(intOr(e.target.value, 0), 0, 20);
        renderWorkspace();
      } else if (key === "count" || key === "perMinionStamina" || key === "attachedToGroupId") {
        renderWorkspace();
      }
    }
  });

  wsEl?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.hasAttribute?.("data-quick-folder")) {
      e.preventDefault();
      setEncounterFolder(e.target.getAttribute("data-quick-folder"), e.target.value);
    }
  });

  wsEl?.addEventListener("toggle", (e) => {
    if (e.target.id === "runner-notes-drawer") {
      ui.notesOpen = e.target.open;
    }
  }, true);

  // Dialog live inputs & selects
  document.getElementById("enemy-dialog")?.addEventListener("input", (e) => {
    if (e.target.id === "dlg-area-dmg" || e.target.id === "dlg-area-targets" || e.target.id === "dlg-area-mod") {
      if (e.target.id === "dlg-area-dmg") ui.minionAreaDmg = intOr(e.target.value, 0);
      if (e.target.id === "dlg-area-targets") ui.minionAreaTargets = intOr(e.target.value, 1);
      if (e.target.id === "dlg-area-mod") ui.minionAreaMod = intOr(e.target.value, 0);

      const enc = getActiveEncounter();
      const g = enc?.run?.groups.find((x) => x.id === ui.activeEnemyDialogGroupId && x.kind === "minion");
      if (g) {
        const calc = calcMinionAreaDamage(g, ui.minionAreaDmg, ui.minionAreaTargets, ui.minionAreaMod);
        const box = document.querySelector("#enemy-dialog .area-preview-box");
        const applyBtn = document.querySelector("#enemy-dialog [data-minion-area-apply]");
        if (box) {
          box.innerHTML = `${calc.K} hit × min(${calc.D}, ${calc.S} per-minion) = <strong>${calc.baseCapped}</strong>${
            calc.overkillCapped > 0
              ? ` <em>(${calc.overkillCapped} overkill capped — area attacks only kill minions in the area)</em>`
              : ""
          }${
            calc.mod !== 0
              ? ` ${calc.mod > 0 ? `+ ${calc.mod} weakness` : `− ${Math.abs(calc.mod)} immunity`} (applied once per squad)`
              : ""
          } → <strong>${calc.finalPoolDmg} pool dmg</strong> (${calc.dropped} fall, ${calc.newAlive} left, pool ${calc.newPool}/${g.maxPool}).`;
        }
        if (applyBtn) {
          applyBtn.textContent = `Apply ${calc.finalPoolDmg} Area Damage`;
          applyBtn.disabled = calc.finalPoolDmg <= 0 || calc.alive === 0;
        }
      }
    }
  });

  document.getElementById("enemy-dialog")?.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    if (e.target.id === "dlg-single-amt") {
      e.preventDefault();
      document.querySelector('#enemy-dialog [data-single-custom$=":dmg"]')?.click();
    } else if (e.target.id === "dlg-minion-amt") {
      e.preventDefault();
      document.querySelector('#enemy-dialog [data-minion-custom$=":dmg"]')?.click();
    } else if (e.target.id && e.target.id.startsWith("dlg-norm-amt-")) {
      e.preventDefault();
      const idx = e.target.id.replace("dlg-norm-amt-", "");
      document.querySelector(`#enemy-dialog [data-normal-custom$=":${idx}:dmg"]`)?.click();
    }
  });

  document.getElementById("malice-dialog")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.id === "dlg-malice-custom") {
      e.preventDefault();
      document.querySelector("#malice-dialog [data-confirm-malice-custom]")?.click();
    }
  });

  document.getElementById("enemy-dialog")?.addEventListener("change", (e) => {
    const splitCap = e.target.getAttribute("data-split-as-captain");
    if (splitCap) {
      const targetSquadId = e.target.value;
      if (!targetSquadId) return;
      const [gId, mIdx] = splitCap.split(":");
      splitNormalMember(gId, Number(mIdx), targetSquadId);
      return;
    }
    const capAttach = e.target.getAttribute("data-captain-attach");
    if (capAttach) {
      setCaptainAttachment(capAttach, e.target.value);
      return;
    }
    const minSetCap = e.target.getAttribute("data-minion-set-captain");
    if (minSetCap) {
      const enc = getActiveEncounter();
      const run = enc?.run;
      if (!run) return;
      const chosenCapId = e.target.value;
      if (!chosenCapId) {
        const existing = getAttachedCaptain(run, minSetCap);
        if (existing) setCaptainAttachment(existing.id, "");
      } else {
        setCaptainAttachment(chosenCapId, minSetCap);
      }
    }
  });

  // Form submissions (Party PC form & Encounter Setup form)
  wsEl?.addEventListener("submit", (e) => {
    if (e.target.id === "pc-form") {
      e.preventDefault();
      const fd = new FormData(e.target);
      const pcObj = createPc({
        id: ui.editingPcId !== "__new__" ? ui.editingPcId : undefined,
        name: fd.get("name"),
        ancestry: fd.get("ancestry"),
        heroClass: fd.get("heroClass"),
        stats: {
          M: fd.get("stat_M"),
          A: fd.get("stat_A"),
          R: fd.get("stat_R"),
          I: fd.get("stat_I"),
          P: fd.get("stat_P")
        },
        stability: fd.get("stability"),
        maxStamina: fd.get("maxStamina"),
        speed: fd.get("speed"),
        notes: fd.get("notes")
      });

      if (!pcObj.name) {
        showToast("Please enter a hero name");
        return;
      }

      if (ui.editingPcId === "__new__") {
        state.party.push(pcObj);
        showToast(`Added ${pcObj.name} to party`);
      } else {
        const idx = state.party.findIndex((p) => p.id === ui.editingPcId);
        if (idx >= 0) state.party[idx] = pcObj;
        showToast(`Saved ${pcObj.name}`);
      }
      ui.editingPcId = null;
      ui.pcDraft = null;
      saveState();
      render();
      return;
    }

    if (e.target.id === "encounter-setup-form") {
      e.preventDefault();
      commitEncounterDraft();
    }
  });

  // =========================================================================
  // Theme Switcher (light-dark() + :root color-scheme; NO OS change listener)
  // =========================================================================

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

  // Initial boot
  applyTheme(getStoredTheme());
  render();
  loadPresetsFromDirectory(false);
})();
