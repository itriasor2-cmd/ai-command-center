/* AI Command Center — Central Brain local coordinator.
   On-device logic only: keyword routing, subtask breakdowns and expert-prompt writing.
   This is NOT a connected AI model. Execution happens in ChatGPT (handoff) or via
   the user's optional API backend (see api/chat.js). */
(function () {
  'use strict';

  var STR = {
    en: {
      role: 'ROLE AND EXPERTISE', objective: 'OBJECTIVE', context: 'CONTEXT', resources: 'AVAILABLE RESOURCES',
      constraints: 'CONSTRAINTS', deliverables: 'REQUIRED DELIVERABLES', format: 'OUTPUT FORMAT', quality: 'QUALITY REQUIREMENTS',
      actAs: 'Act as', myRequest: 'My request', defaultObjective: 'Achieve the following goal completely and practically',
      defaultContext: 'I am building projects and small businesses, and I prefer clear, step-by-step guidance. I work mainly from a phone. Adapt your answer to my context and ask if anything is missing.',
      defaultResources: 'My projects, tasks and notes in my AI Command Center app. Ask me if you need anything else.',
      defaultConstraints: 'Zero or minimal budget: prefer free tools. Be honest about limits. Ask before any irreversible or paid step. No invented facts, prices or results.',
      defaultDeliverables: 'A complete, ready-to-use result for my request, plus the immediate next actions.',
      defaultFormat: 'Clear headings, short paragraphs, bullet lists and tables where useful. End with a short action checklist.',
      defaultQuality: 'Be specific and practical, not generic. Verify numbers and claims. Flag anything uncertain instead of guessing. Keep it usable from a phone.',
      stepPlan: 'STEP-BY-STEP EXECUTION PLAN', detailExtra: 'ADDITIONAL DEPTH REQUIRED',
      detailLines: ['Include realistic numbers, examples and edge cases.', 'Explain the reasoning behind each major recommendation.', 'Add a risks-and-mitigations section.', 'Finish with a prioritized action list for the next 7 days.'],
      stepLines: ['Break the work into numbered steps in execution order.', 'For each step: what to do, how to do it, how long it takes, and how to verify it worked.', 'Mark which steps I must approve before you continue.'],
      reasonMatched: 'matched your request keywords', reasonDefault: 'general coordination fits best',
      brainReason: 'coordinates the specialists and consolidates the result'
    },
    fr: {
      role: 'RÔLE ET EXPERTISE', objective: 'OBJECTIF', context: 'CONTEXTE', resources: 'RESSOURCES DISPONIBLES',
      constraints: 'CONTRAINTES', deliverables: 'LIVRABLES REQUIS', format: 'FORMAT DE SORTIE', quality: 'EXIGENCES DE QUALITÉ',
      actAs: 'Agis comme', myRequest: 'Ma demande', defaultObjective: 'Atteindre complètement et concrètement l’objectif suivant',
      defaultContext: 'Je développe des projets et de petites activités, et je préfère des instructions claires, étape par étape. Je travaille principalement depuis un téléphone. Adapte ta réponse à mon contexte et demande si quelque chose manque.',
      defaultResources: 'Mes projets, tâches et notes dans mon application AI Command Center. Demande-moi si tu as besoin d’autre chose.',
      defaultConstraints: 'Budget zéro ou minimal : privilégier les outils gratuits. Être honnête sur les limites. Demander avant toute étape irréversible ou payante. Aucun fait, prix ou résultat inventé.',
      defaultDeliverables: 'Un résultat complet et prêt à l’emploi pour ma demande, plus les prochaines actions immédiates.',
      defaultFormat: 'Titres clairs, paragraphes courts, listes et tableaux si utile. Terminer par une courte checklist d’actions.',
      defaultQuality: 'Être spécifique et pratique, pas générique. Vérifier chiffres et affirmations. Signaler toute incertitude au lieu de deviner. Rester utilisable depuis un téléphone.',
      stepPlan: 'PLAN D’EXÉCUTION ÉTAPE PAR ÉTAPE', detailExtra: 'PROFONDEUR SUPPLÉMENTAIRE REQUISE',
      detailLines: ['Inclure des chiffres réalistes, des exemples et des cas limites.', 'Expliquer le raisonnement derrière chaque recommandation majeure.', 'Ajouter une section risques et atténuations.', 'Terminer par une liste d’actions priorisée pour les 7 prochains jours.'],
      stepLines: ['Découper le travail en étapes numérotées, dans l’ordre d’exécution.', 'Pour chaque étape : quoi faire, comment, combien de temps, et comment vérifier.', 'Marquer les étapes que je dois approuver avant de continuer.'],
      reasonMatched: 'correspond aux mots-clés de votre demande', reasonDefault: 'la coordination générale convient le mieux',
      brainReason: 'coordonne les spécialistes et consolide le résultat'
    }
  };

  function strings(lang) { return STR[lang === 'fr' ? 'fr' : 'en']; }

  function scoreAgent(agent, text) {
    var lower = ' ' + text.toLowerCase() + ' ';
    var score = 0, hits = [];
    agent.keywords.forEach(function (kw) {
      if (lower.indexOf(kw.toLowerCase()) !== -1) { score += kw.length > 5 ? 2 : 1; hits.push(kw); }
    });
    return { agent: agent, score: score, hits: hits };
  }

  /* Route a request to agents. mode: 'auto' | 'single' | 'multi'.
     Returns assignments: [{agent, reason}] (brain first when multi). */
  function route(request, mode, selectedIds, lang) {
    var s = strings(lang);
    var agents = window.Agents.list;
    var specialists = agents.filter(function (a) { return a.id !== 'brain'; });

    if (mode === 'single' && selectedIds && selectedIds.length) {
      var one = window.Agents.byId(selectedIds[0]);
      return [{ agent: one, reason: one.id === 'brain' ? s.brainReason : s.reasonMatched }];
    }
    if (mode === 'multi' && selectedIds && selectedIds.length) {
      var picked = selectedIds.map(function (id) { return window.Agents.byId(id); });
      var hasBrain = picked.some(function (a) { return a.id === 'brain'; });
      var out = picked.map(function (a) { return { agent: a, reason: a.id === 'brain' ? s.brainReason : s.reasonMatched }; });
      if (!hasBrain && picked.length > 1) out.unshift({ agent: window.Agents.byId('brain'), reason: s.brainReason });
      return out;
    }
    // Auto-route
    var scored = specialists.map(function (a) { return scoreAgent(a, request || ''); })
      .sort(function (a, b) { return b.score - a.score; });
    var top = scored.filter(function (x) { return x.score > 0; }).slice(0, 3);
    if (!top.length) {
      return [{ agent: window.Agents.byId('brain'), reason: s.reasonDefault }];
    }
    var result = top.map(function (x) {
      return { agent: x.agent, reason: s.reasonMatched + ': ' + x.hits.slice(0, 3).join(', ') };
    });
    if (result.length > 1) result.unshift({ agent: window.Agents.byId('brain'), reason: s.brainReason });
    return result;
  }

  function extractObjective(request, lang) {
    var s = strings(lang);
    var text = (request || '').trim().replace(/\s+/g, ' ');
    if (!text) return s.defaultObjective + '.';
    var clean = text.charAt(0).toUpperCase() + text.slice(1);
    if (!/[.!?]$/.test(clean)) clean += '.';
    return clean;
  }

  function buildSubtasks(assignments, request) {
    var subs = [];
    assignments.forEach(function (a) {
      a.agent.subtaskTemplates.forEach(function (t) {
        subs.push({ agentId: a.agent.id, agentName: a.agent.name, text: t });
      });
    });
    return subs;
  }

  function buildPlan(assignments, objective, lang) {
    var fr = lang === 'fr';
    var steps = [];
    steps.push(fr ? 'Objectif confirmé : ' + objective : 'Objective confirmed: ' + objective);
    assignments.forEach(function (a) {
      if (a.agent.id === 'brain') return;
      steps.push((fr ? 'Lancer ' : 'Run ') + a.agent.name + (fr ? ' avec son prompt expert ci-dessous.' : ' with its expert prompt below.'));
    });
    steps.push(fr ? 'Comparer les résultats des spécialistes et garder le meilleur de chacun.' : 'Compare the specialists’ results and keep the best of each.');
    steps.push(fr ? 'Valider le résultat consolidé, puis enregistrer les prochaines actions comme tâches.' : 'Validate the consolidated result, then save the next actions as tasks.');
    return steps;
  }

  function buildPrompt(opts) {
    var s = strings(opts.language);
    var agent = opts.agent;
    var lines = [];
    lines.push(s.role + ':');
    lines.push(s.actAs + ' ' + agent.role + '.');
    lines.push('');
    lines.push(s.objective + ':');
    lines.push(opts.objective || s.defaultObjective + ': ' + (opts.request || ''));
    lines.push('');
    lines.push(s.myRequest + ':');
    lines.push(opts.request || '');
    lines.push('');
    lines.push(s.context + ':');
    lines.push(opts.context || s.defaultContext);
    lines.push('');
    lines.push(s.resources + ':');
    lines.push(opts.resources || s.defaultResources);
    lines.push('');
    lines.push(s.constraints + ':');
    lines.push(opts.constraints || s.defaultConstraints);
    lines.push('');
    lines.push(s.deliverables + ':');
    lines.push(opts.deliverable || s.defaultDeliverables);
    lines.push('');
    lines.push(s.format + ':');
    lines.push(opts.format || s.defaultFormat);
    lines.push('');
    lines.push(s.quality + ':');
    lines.push(s.defaultQuality);
    return lines.join('\n');
  }

  /* Refine transforms. kind: 'detailed' | 'concise' | 'steps' */
  function refine(promptText, kind, lang) {
    var s = strings(lang);
    if (kind === 'detailed') {
      return promptText + '\n\n' + s.detailExtra + ':\n' + s.detailLines.map(function (l) { return '- ' + l; }).join('\n');
    }
    if (kind === 'steps') {
      return promptText + '\n\n' + s.stepPlan + ':\n' + s.stepLines.map(function (l, i) { return (i + 1) + '. ' + l; }).join('\n');
    }
    if (kind === 'concise') {
      var keep = [];
      var skip = false;
      promptText.split('\n').forEach(function (line) {
        if (line.indexOf(s.resources) === 0 || line.indexOf(s.detailExtra) === 0) { skip = true; return; }
        if (/^[A-ZÀ-Þ][A-ZÀ-Þ ]+:/.test(line)) skip = false;
        if (!skip && line.trim() !== '') keep.push(line);
      });
      return keep.join('\n') + '\n\n' + (lang === 'fr' ? 'Sois bref et direct. Va à l’essentiel.' : 'Be brief and direct. Go straight to the essential result.');
    }
    return promptText;
  }

  /* Full brain analysis for a chat request. */
  function analyze(request, mode, selectedIds, lang) {
    var assignments = route(request, mode, selectedIds, lang);
    var objective = extractObjective(request, lang);
    var subtasks = buildSubtasks(assignments, request);
    var plan = buildPlan(assignments, objective, lang);
    var prompts = assignments.filter(function (a) { return a.agent.id !== 'brain'; }).map(function (a) {
      return {
        agentId: a.agent.id,
        agentName: a.agent.name,
        prompt: buildPrompt({ agent: a.agent, request: request, objective: objective, language: lang })
      };
    });
    if (!prompts.length) {
      var brain = window.Agents.byId('brain');
      prompts.push({ agentId: 'brain', agentName: brain.name, prompt: buildPrompt({ agent: brain, request: request, objective: objective, language: lang }) });
    }
    return { objective: objective, assignments: assignments, subtasks: subtasks, plan: plan, prompts: prompts };
  }

  window.Brain = {
    route: route,
    analyze: analyze,
    buildPrompt: buildPrompt,
    refine: refine,
    extractObjective: extractObjective,
    strings: strings
  };
})();
