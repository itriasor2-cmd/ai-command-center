/* AI Command Center — persistence layer (localStorage).
   All data lives in this browser on this device. Export/import moves it as JSON.
   Starter data below is generic example content — edit or delete it freely.
   Personal data belongs in your own backup file (Settings > Import backup),
   never in this public source code. */
(function () {
  'use strict';

  var KEY = 'ai-command-center-v1';

  function uid() {
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }
  function nowISO() { return new Date().toISOString(); }
  function todayISO(d) {
    var x = d ? new Date(d) : new Date();
    var m = String(x.getMonth() + 1).padStart(2, '0');
    var day = String(x.getDate()).padStart(2, '0');
    return x.getFullYear() + '-' + m + '-' + day;
  }
  function addDays(iso, n) {
    var d = new Date(iso + 'T12:00:00');
    d.setDate(d.getDate() + n);
    return todayISO(d);
  }
  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  }
  function fmtTime(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  function seedPrompts() {
    var P = [
      ['Business plan builder', 'Business', 'business', 'Act as a business strategist. Build a complete business plan for [business idea] targeting [target customer] in [location] with a starting budget of [budget]. Include: problem and solution, market size estimate, competitor analysis, offer and pricing, revenue model, marketing plan for the first 90 days, costs, risks, and the first 5 actions I should take this week. Use clear headings and realistic numbers.'],
      ['Competitor gap analysis', 'Business', 'business', 'Analyze these competitors: [competitor names or websites]. Compare their offers, prices, strengths and weaknesses. Then identify 3 gaps or weaknesses I can win on with [my offer], and give me a concrete positioning statement and 5 actions to stand out.'],
      ['Offer and pricing designer', 'Business', 'business', 'Design a sellable offer for [service/product] aimed at [target customer]. Give me 3 pricing tiers with what is included in each, the reasoning behind the prices, how to present the value, and answers to the 5 most likely price objections.'],
      ['Structured research report', 'Research', 'research', 'Research [topic] and produce a structured report: executive summary, key facts with sources, comparison table if relevant, opportunities, risks, and a final recommendation with next steps. Flag any claim you could not verify.'],
      ['Compare and recommend', 'Research', 'research', 'Compare these options: [option A], [option B], [option C] for my goal of [goal] with a budget of [budget]. Score each on cost, quality, speed, risk and long-term value. End with one clear recommendation and why.'],
      ['Claim verifier', 'Research', 'research', 'Verify the following claims one by one: [claims]. For each: verdict (true / false / uncertain), the evidence, and the source. Separate facts from opinions and flag anything misleading.'],
      ['30-day learning plan', 'Learning', 'learning', 'Build me a 30-day learning plan to learn [skill] from [current level] to [target level], studying [minutes per day] per day. Structure it week by week with daily lessons, exercises, and a checkpoint test each week. Keep it practical and motivating.'],
      ['Teach me step by step', 'Learning', 'learning', 'Teach me [topic] step by step as if I am a smart beginner. Give me Lesson 1 now: simple explanation, one real example, one exercise for me to try. Wait for my answer before continuing to Lesson 2.'],
      ['Quiz and assess me', 'Learning', 'learning', 'Quiz me on [topic] at [level] level. Ask me 10 questions one at a time, grade each answer, explain mistakes kindly, and finish with my score, my weak points, and what to study next.'],
      ['Plan my week', 'Organization', 'organization', 'Here is everything on my plate: [list of projects, tasks and deadlines]. Organize it into a realistic weekly plan: top 3 priorities, day-by-day schedule, what to postpone or drop, and one clear next action per project.'],
      ['Project checklist builder', 'Organization', 'organization', 'Break this project into a complete checklist: [project description]. Organize tasks in order, mark dependencies, estimate effort (small/medium/large), and highlight the first 3 tasks to start today.'],
      ['Website builder brief', 'Technology', 'technology', 'Act as a web developer and UX designer. I want a website for [business] targeting [audience]. Goals: [goals]. Give me: site structure, page-by-page content outline, design direction, the simplest free way to build it from a phone, and a step-by-step build checklist.'],
      ['Fix my technical problem', 'Technology', 'technology', 'I have this technical problem: [describe problem, device/app, error messages]. Explain the likely causes in simple language, then give me step-by-step fixes from easiest to hardest, and how to check each fix worked.'],
      ['Automation opportunity audit', 'Automation', 'automation', 'Here are my repetitive tasks: [list tasks]. For each, tell me: can it be automated, with what free or low-cost tool, how the workflow would work, time saved, and risks. Rank them and recommend the first one to automate.'],
      ['Customer workflow designer', 'Automation', 'automation', 'Design a complete workflow for [process, e.g. handling new customer orders] for a small business. Include every step, who or what does it, message templates, what can be automated for free, and where a human must approve.'],
      ['CV improver', 'Career', 'career', 'Improve my CV for the role of [target job]. Here is my current CV: [paste CV]. Rewrite it to be clear, results-focused and keyword-rich for this role. Keep it honest — do not invent experience. Also give me 5 bullet-point improvements you made and why.'],
      ['Interview preparation coach', 'Career', 'career', 'Prepare me for an interview for [job title] at [company type]. Give me the 10 most likely questions, strong answer frameworks using my experience in [your background], questions I should ask them, and a short practice drill we can run together.'],
      ['Multi-agent master plan', 'Organization', 'brain', 'Act as a chief of staff coordinating specialists in business, research, learning, technology, automation and career. My goal: [goal]. Break it into subtasks per specialist, sequence them over [timeframe], flag dependencies and risks, and end with one consolidated action plan for this week.']
    ];
    return P.map(function (p) {
      return { id: uid(), title: p[0], category: p[1], agentId: p[2], body: p[3], favorite: false, createdAt: nowISO() };
    });
  }

  function seedState() {
    var pWeb = uid(), pShop = uid(), pLearn = uid();
    var t = nowISO();
    var today = todayISO();
    return {
      version: 1,
      settings: {
        name: 'Your Name',
        greetingName: '',
        autonomy: 'Balanced',
        personality: 'Balanced, professional, friendly and direct',
        language: 'en',
        accent: 'teal',
        tourDone: false,
        memoryApproval: true,
        provider: { name: '', model: '', endpoint: '', status: 'Not connected' }
      },
      projects: [
        { id: pWeb, title: 'Example: Website Launch', description: 'Example project — replace me with your real project. Launch a simple website for a small business.', status: 'Active', agentId: 'technology', progress: 30, nextStep: 'Example next step: write the homepage headline and first section', notes: 'Example notes: keep it simple, mobile-first, one clear call to action.', createdAt: t, updatedAt: t },
        { id: pShop, title: 'Example: Online Shop Test', description: 'Example project — test one product with a small budget before scaling.', status: 'Planning', agentId: 'business', progress: 15, nextStep: 'Example next step: compare two suppliers and check margins in Money Pilot', notes: 'Example rule: confirm every order before shipping.', createdAt: t, updatedAt: t },
        { id: pLearn, title: 'Example: Learning Sprint', description: 'Example project — learn one skill in 30 days with daily practice.', status: 'Idea', agentId: 'learning', progress: 0, nextStep: 'Example next step: generate a 30-day plan with the Learning agent', notes: '', createdAt: t, updatedAt: t }
      ],
      tasks: [
        { id: uid(), title: 'Example: review today\'s priorities', notes: 'Example task — edit or delete me. Pick your top 3 for today.', priority: 'High', status: 'To do', due: today, projectId: pWeb, agentId: 'organization', createdAt: t, updatedAt: t },
        { id: uid(), title: 'Example: draft the homepage headline', notes: 'Example task for the Website Launch project.', priority: 'Medium', status: 'To do', due: addDays(today, 1), projectId: pWeb, agentId: 'technology', createdAt: t, updatedAt: t },
        { id: uid(), title: 'Example: check product margin before buying', notes: 'Use Money Pilot: keep the buy price under your threshold % of the sell price.', priority: 'High', status: 'To do', due: addDays(today, 2), projectId: pShop, agentId: 'business', createdAt: t, updatedAt: t },
        { id: uid(), title: 'Example: compare two suppliers', notes: 'Ask for prices, delivery times, minimums and sample costs.', priority: 'Medium', status: 'To do', due: addDays(today, 3), projectId: pShop, agentId: 'research', createdAt: t, updatedAt: t },
        { id: uid(), title: 'Example: start Lesson 1 of the learning sprint', notes: 'Use the "Teach me step by step" prompt in the Library.', priority: 'Low', status: 'To do', due: addDays(today, 4), projectId: pLearn, agentId: 'learning', createdAt: t, updatedAt: t },
        { id: uid(), title: 'Example: export a backup of this app', notes: 'Settings > Export backup. Keep the file somewhere safe.', priority: 'Medium', status: 'To do', due: addDays(today, 5), projectId: '', agentId: 'organization', createdAt: t, updatedAt: t }
      ],
      prompts: seedPrompts(),
      memories: [
        { id: uid(), category: 'Personal preferences', text: 'Example preference: keep answers short, direct, and end with a checklist. Edit or delete me.', scope: 'Long-term', status: 'approved', createdAt: t },
        { id: uid(), category: 'Reusable instructions', text: 'Example: ask before saving personal information. Approve or reject me to see the approval flow work.', scope: 'Long-term', status: 'pending', createdAt: t }
      ],
      documents: [
        {
          id: uid(), type: 'Plan', title: 'Welcome — how your Command Center works', projectId: '', agentId: 'brain', createdAt: t, updatedAt: t,
          body: 'Welcome to your personal AI operating system.\n\nHOW IT WORKS\n1. Talk to the Central Brain: describe your goal in plain language. It picks the right specialists, breaks the work into subtasks, and writes an expert prompt for each one.\n2. Execute: copy a prompt into ChatGPT (or your AI assistant of choice). The Brain organizes and writes prompts on-device — it is not a connected AI model by itself.\n3. Save what matters: turn plans into projects and tasks, save good prompts to the Library, and propose memories — they only save after your approval.\n\nYOUR DAILY LOOP\n- Today view: your missions and gates for the day.\n- Approvals: decisions waiting for your word. Approving here only records your decision — nothing is sent or published by this app.\n- Money Pilot: check margins before you buy or price anything.\n\nYOUR DATA\nEverything lives in this browser on this device. Export a JSON backup from Settings regularly, and import it to restore or move to another device. App memory does not sync with ChatGPT Memory.\n\nPRIVACY\nThis public app ships with generic examples only. Your personal data belongs in your own backup file, imported on your device — never in public source code.\n\nFREE CORE\nDashboard, agents, Brain, prompts, projects, tasks, memory, documents, research, Today, Approvals and Money Pilot all work offline at zero cost. An API connection is optional and never required.'
        }
      ],
      research: [
        {
          id: uid(), title: 'Example — how research entries look', question: 'Example entry: what makes a good saved research note?',
          findings: 'This is a clearly-marked example. A good entry keeps the question, the verified findings, and the sources together so you can trust and reuse it later. Replace me with your first real research result — the Brain chat can save results here.',
          sources: 'Example only — no real sources.', agentId: 'research', date: today, createdAt: t
        }
      ],
      missions: [
        { id: uid(), date: today, title: 'Example mission: review today\'s priorities', detail: 'Example — replace with your real mission. Pick the top 3 outcomes for today and check your Approvals queue.', projectId: pWeb, status: 'Pending', gate: 'Example gate', link: '', linkLabel: '' },
        { id: uid(), date: addDays(today, 1), title: 'Example mission: plan tomorrow\'s top 3', detail: 'Example — end today by choosing tomorrow\'s three most important tasks.', projectId: '', status: 'Pending', gate: '', link: '', linkLabel: '' },
        { id: uid(), date: addDays(today, 4), title: 'Example mission: weekly review', detail: 'Example — review progress, clear stale tasks, export a backup.', projectId: '', status: 'Pending', gate: '', link: '', linkLabel: '' }
      ],
      approvals: [
        { id: uid(), title: 'Example: approve this week\'s plan', context: 'Example approval — replace with a real decision. Approving records your decision only; nothing is sent or published.', status: 'Pending', note: '', createdAt: t, decidedAt: '', link: '', linkLabel: '', gate: 'Example gate' },
        { id: uid(), title: 'Example: approve a message before sending', context: 'Example — review the exact text and recipient before approving any send.', status: 'Pending', note: '', createdAt: t, decidedAt: '', link: '', linkLabel: '', gate: 'Exact text + recipient' },
        { id: uid(), title: 'Example: approve a purchase over your set limit', context: 'Example — check the margin in Money Pilot first, then decide.', status: 'Pending', note: '', createdAt: t, decidedAt: '', link: '', linkLabel: '', gate: 'Margin checked' }
      ],
      money: {
        thresholds: { productPct: 50, equipmentPct: 65, reserve: 0 },
        product: {
          cards: [
            { id: uid(), name: 'Example product', sell: 200, targetBuyMin: 70, targetBuyMax: 95, walkAway: 100 }
          ],
          checks: []
        },
        equipment: {
          cards: [
            { id: uid(), name: 'Example equipment', buyMax: 1800, sellMin: 2800, sellMax: 3200 }
          ],
          checks: []
        }
      },
      chats: [],
      focusSessions: [],
      activity: [
        { id: uid(), ts: t, type: 'system', message: 'Command Center initialized with generic example data (editable and deletable).' }
      ]
    };
  }

  var state = null;
  var saveErrorHandler = null;

  function isValidState(s) {
    return s && typeof s === 'object' && s.settings && Array.isArray(s.projects) && Array.isArray(s.tasks);
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (isValidState(parsed)) { state = migrate(parsed); return state; }
      }
    } catch (e) { /* corrupted storage falls through to seed */ }
    state = seedState();
    save();
    return state;
  }

  function migrate(s) {
    s.prompts = s.prompts || []; s.memories = s.memories || []; s.documents = s.documents || [];
    s.research = s.research || []; s.missions = s.missions || []; s.approvals = s.approvals || [];
    s.chats = s.chats || []; s.activity = s.activity || [];
    s.money = s.money || seedState().money;
    s.money.thresholds = s.money.thresholds || { productPct: 50, equipmentPct: 65, reserve: 0 };
    s.money.product = s.money.product || { cards: [], checks: [] };
    s.money.equipment = s.money.equipment || { cards: [], checks: [] };
    s.settings.provider = s.settings.provider || { name: '', model: '', endpoint: '', status: 'Not connected' };
    /* v2 defaults — safe merge for v1 saved/imported data: only fill what is missing, never wipe. */
    if (!s.settings.accent) s.settings.accent = 'teal';
    if (typeof s.settings.tourDone !== 'boolean') s.settings.tourDone = false;
    if (!Array.isArray(s.focusSessions)) s.focusSessions = [];
    return s;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      if (saveErrorHandler) saveErrorHandler('Storage is full or unavailable. Export a backup from Settings, then remove old items.');
      return false;
    }
  }

  function log(type, message) {
    state.activity.unshift({ id: uid(), ts: nowISO(), type: type, message: message });
    if (state.activity.length > 400) state.activity.length = 400;
    save();
  }

  function exportJSON() {
    return JSON.stringify({ app: 'ai-command-center', exportedAt: nowISO(), data: state }, null, 2);
  }

  function importJSON(text) {
    var parsed;
    try { parsed = JSON.parse(text); } catch (e) { return { ok: false, error: 'That file is not valid JSON.' }; }
    var data = parsed && parsed.data ? parsed.data : parsed;
    if (!isValidState(data)) return { ok: false, error: 'That JSON does not look like a Command Center backup.' };
    state = migrate(data);
    save();
    log('data', 'Backup imported and restored.');
    return { ok: true };
  }

  function resetToStarter() {
    state = seedState();
    save();
    log('data', 'Data reset to starter data.');
  }

  function eraseAll() {
    var fresh = seedState();
    fresh.projects = []; fresh.tasks = []; fresh.prompts = []; fresh.memories = [];
    fresh.documents = []; fresh.research = []; fresh.missions = []; fresh.approvals = [];
    fresh.chats = []; fresh.focusSessions = []; fresh.money.product.cards = []; fresh.money.equipment.cards = [];
    fresh.activity = [{ id: uid(), ts: nowISO(), type: 'data', message: 'All data erased. Fresh empty Command Center.' }];
    state = fresh;
    save();
  }

  window.Store = {
    load: load,
    save: save,
    log: log,
    exportJSON: exportJSON,
    importJSON: importJSON,
    resetToStarter: resetToStarter,
    eraseAll: eraseAll,
    uid: uid,
    nowISO: nowISO,
    todayISO: todayISO,
    fmtDate: fmtDate,
    fmtTime: fmtTime,
    onSaveError: function (fn) { saveErrorHandler = fn; },
    get state() { return state; }
  };
})();
