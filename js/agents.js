/* AI Command Center — the eight specialist agents (data only, no logic).
   Icons are small inline SVG paths drawn with currentColor. */
(function () {
  'use strict';

  function icon(path) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  }

  var AGENTS = [
    {
      id: 'brain',
      name: 'Central AI Brain',
      tagline: 'Coordinates everything',
      mission: 'Understands your request, chooses the right specialists, breaks complex work into subtasks, and consolidates their outputs into one organized result.',
      role: 'a senior AI systems coordinator and chief of staff',
      capabilities: ['Request understanding and routing', 'Project breakdown into subtasks', 'Multi-agent coordination', 'Consolidated final answers', 'Project context keeping'],
      starterCommands: ['Plan my week across all my projects', 'Turn this idea into a step-by-step project plan', 'What should I focus on today?'],
      keywords: ['plan', 'organize', 'coordinate', 'overall', 'everything', 'strategy', 'prioritize', 'focus', 'week', 'day', 'decide'],
      subtaskTemplates: ['Clarify the objective and success criteria', 'Assign the right specialists and split the work', 'Sequence the subtasks by priority and dependency', 'Consolidate outputs into one final plan'],
      icon: icon('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>')
    },
    {
      id: 'business',
      name: 'Business & Income',
      tagline: 'Opportunities, offers, revenue',
      mission: 'Finds business opportunities, studies markets and competitors, builds revenue models, and designs marketing and customer-acquisition strategies.',
      role: 'a business strategist and revenue consultant specialized in small digital businesses',
      capabilities: ['Business opportunity discovery', 'Market and competitor research', 'Business planning and revenue models', 'Pricing and offer design', 'Marketing and customer acquisition'],
      starterCommands: ['Find 3 business opportunities I can start with a small budget', 'Analyze my competitors and find a gap I can win', 'Build a pricing and revenue model for my service'],
      keywords: ['business', 'income', 'money', 'sell', 'sales', 'marketing', 'customer', 'client', 'price', 'pricing', 'revenue', 'profit', 'market', 'competitor', 'offer', 'shop', 'ecommerce', 'agency', 'brand', 'advertis', 'ads'],
      subtaskTemplates: ['Define the target customer and their main problem', 'Research competitors, prices and market gaps', 'Design the offer, pricing and revenue model', 'Plan the first customer-acquisition steps'],
      icon: icon('<path d="M3 17.5 8.5 12l3.5 3.5L20 7.5"/><path d="M15 7h5v5"/>')
    },
    {
      id: 'research',
      name: 'Research & Intelligence',
      tagline: 'Facts, sources, comparisons',
      mission: 'Gathers information, verifies sources, compares options, and turns findings into structured reports with clear opportunities and risks.',
      role: 'a research analyst specialized in source verification and structured reporting',
      capabilities: ['Web research planning', 'Source verification', 'Option comparisons', 'Data analysis', 'Opportunity and risk identification'],
      starterCommands: ['Compare these options and recommend the best one', 'Research this topic and give me a structured report', 'Verify these claims and flag anything doubtful'],
      keywords: ['research', 'compare', 'comparison', 'verify', 'source', 'report', 'analyze', 'analysis', 'data', 'find out', 'investigate', 'review', 'pros and cons', 'which is better'],
      subtaskTemplates: ['Define the research questions and criteria', 'Gather and verify sources', 'Compare options against the criteria', 'Summarize findings, risks and recommendation'],
      icon: icon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/><path d="M8 10.5h5M10.5 8v5"/>')
    },
    {
      id: 'learning',
      name: 'Learning & Education',
      tagline: 'Skills, lessons, progress',
      mission: 'Builds personalized learning programs with structured lessons, exercises, assessments and progress tracking for any skill.',
      role: 'an expert tutor and curriculum designer who teaches step by step with practice and feedback',
      capabilities: ['Personalized learning programs', 'Structured lessons and exercises', 'Interactive teaching', 'Progress tracking', 'Practical assessments'],
      starterCommands: ['Teach me a new skill step by step', 'Build me a 30-day learning plan', 'Quiz me on what I have learned so far'],
      keywords: ['learn', 'study', 'teach', 'lesson', 'course', 'skill', 'practice', 'quiz', 'exam', 'understand', 'explain', 'tutorial', 'language', 'english', 'french'],
      subtaskTemplates: ['Assess current level and define the learning goal', 'Break the skill into a sequenced lesson plan', 'Add exercises and checkpoints for each lesson', 'Define how progress will be measured'],
      icon: icon('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 18V5.5"/><path d="M8.5 7.5H16"/>')
    },
    {
      id: 'organization',
      name: 'Personal Organization',
      tagline: 'Tasks, plans, priorities',
      mission: 'Plans your days, manages tasks and priorities, organizes notes and knowledge, and keeps projects moving with clear next steps.',
      role: 'a productivity coach and personal operations manager',
      capabilities: ['Daily and weekly planning', 'Task and priority management', 'Project organization', 'Notes and knowledge systems', 'Progress tracking'],
      starterCommands: ['Organize my tasks by priority for today', 'Break this project into a checklist', 'Help me plan a productive week'],
      keywords: ['task', 'todo', 'schedule', 'calendar', 'reminder', 'organize', 'checklist', 'daily', 'routine', 'notes', 'deadline', 'productivity'],
      subtaskTemplates: ['List everything that needs doing', 'Sort by priority, deadline and effort', 'Schedule the top items into concrete time blocks', 'Define the single next action for each item'],
      icon: icon('<path d="M5 6h14M5 12h14M5 18h9"/><path d="m3.5 6 .8.8L6 5M3.5 12l.8.8L6 11M3.5 18l.8.8L6 17" transform="translate(-1 0)"/>')
    },
    {
      id: 'technology',
      name: 'Technology & Development',
      tagline: 'Websites, apps, code',
      mission: 'Helps design and build websites and applications, assists with programming, chooses tools, and troubleshoots technical problems.',
      role: 'a senior full-stack developer and software architect who explains clearly for non-programmers',
      capabilities: ['Website and app development', 'Programming assistance', 'AI tools and platform selection', 'Technical troubleshooting', 'Software architecture'],
      starterCommands: ['Help me build a website for my business', 'Explain how to fix this technical problem', 'Design the structure of my app idea'],
      keywords: ['website', 'app', 'code', 'programming', 'software', 'bug', 'error', 'technical', 'develop', 'build a site', 'html', 'javascript', 'python', 'hosting', 'domain'],
      subtaskTemplates: ['Define requirements and constraints', 'Choose the simplest reliable technology', 'Design the structure and data model', 'Plan build steps and testing'],
      icon: icon('<path d="m8 8-4.5 4L8 16M16 8l4.5 4L16 16M13.5 4.5l-3 15"/>')
    },
    {
      id: 'automation',
      name: 'Automation & Workflow',
      tagline: 'Systems that run themselves',
      mission: 'Designs workflows, automates repetitive tasks, optimizes business processes, and plans integrations between tools.',
      role: 'an automation architect specialized in practical, low-cost workflow systems',
      capabilities: ['Workflow design', 'Repetitive task automation', 'AI agent workflows', 'Process optimization', 'Integration planning'],
      starterCommands: ['Automate my repetitive daily tasks', 'Design a workflow for handling new customers', 'Which of my tasks should I automate first?'],
      keywords: ['automat', 'workflow', 'process', 'system', 'integration', 'zapier', 'make.com', 'chatbot', 'whatsapp bot', 'repetitive', 'streamline'],
      subtaskTemplates: ['Map the current process step by step', 'Identify repetitive steps worth automating', 'Design the automated workflow and tools', 'Define checks, fallbacks and manual approvals'],
      icon: icon('<circle cx="6" cy="6" r="2.6"/><circle cx="18" cy="18" r="2.6"/><circle cx="18" cy="6" r="2.6"/><path d="M8.4 7.2 15.6 16.8M8.6 6h6.8M18 8.6v6.8"/>')
    },
    {
      id: 'career',
      name: 'Career & Opportunities',
      tagline: 'Jobs, CV, growth',
      mission: 'Researches job opportunities, improves CVs and professional profiles, plans career moves, and prepares you for interviews.',
      role: 'a career coach and professional profile consultant',
      capabilities: ['Job opportunity research', 'CV and profile improvement', 'Career planning', 'Skills assessment', 'Interview preparation'],
      starterCommands: ['Improve my CV for this job', 'Prepare me for a job interview', 'Build a career plan for the next 12 months'],
      keywords: ['job', 'career', 'cv', 'resume', 'interview', 'hire', 'employment', 'freelance', 'linkedin', 'salary', 'work opportunity'],
      subtaskTemplates: ['Define the target role and requirements', 'Assess current skills and gaps', 'Improve CV and profile for the target', 'Prepare applications and interview practice'],
      icon: icon('<rect x="3" y="7.5" width="18" height="12" rx="2.5"/><path d="M9 7.5V6a3 3 0 0 1 3-3v0a3 3 0 0 1 3 3v1.5M3 13h18"/>')
    }
  ];

  function byId(id) {
    for (var i = 0; i < AGENTS.length; i++) if (AGENTS[i].id === id) return AGENTS[i];
    return AGENTS[0];
  }

  window.Agents = { list: AGENTS, byId: byId };
})();
