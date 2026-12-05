(function () {
  const SAMPLE_CSV_URL = 'sample-scores.csv';
  const SAMPLE_CSV_LABEL = 'Steve Aoki sample (Nov 2026)';
  const FALLBACK_SAMPLE_CSV = `ScoreType,Topic,Category,Range,2026-11-26,2026-11-19,2026-10-15,2026-09-01,2026-07-15,2026-05-01
Notability,,Discrete notability tier,1-4 (integer),3,3,3,,2,2
Notability,,Honors,0-5 (integer),4,4,4,,4,3
Notability,,Public reach,0-5 (integer),5,5,5,,4,4
Notability,,Event speaker,0-5 (integer),5,5,5,,4,4
Notability,,Media recognition,0-5 (integer),4,4,4,,4,3
Knowledge,Electronic Dance Music,Role and scope,1-4 (integer),4,4,4,,4,4
Knowledge,Electronic Dance Music,Tenure and experience,1-4 (integer),4,4,4,,4,4
Knowledge,Electronic Dance Music,Content and output,1-4 (integer),4,4,4,,4,4
Knowledge,Electronic Dance Music,Education and credentials,1-4 (integer),4,4,4,,4,4
Knowledge,Electronic Dance Music,Validation and influence,1-4 (integer),4,4,4,,4,4
Knowledge,EDM & Dance Music,Role and scope,1-4 (integer),4,4,,,,,
Knowledge,EDM & Dance Music,Tenure and experience,1-4 (integer),4,4,,,,,
Knowledge,EDM & Dance Music,Content and output,1-4 (integer),4,4,,,,,
Knowledge,EDM & Dance Music,Education and credentials,1-4 (integer),3,3,,,,,
Knowledge,EDM & Dance Music,Validation and influence,1-4 (integer),4,4,,,,,
Knowledge,Voice AI & Audio Tools,Role and scope,1-4 (integer),2,,,,,
Knowledge,Voice AI & Audio Tools,Tenure and experience,1-4 (integer),1,,,,,
Knowledge,Voice AI & Audio Tools,Content and output,1-4 (integer),2,,,,,
Knowledge,Voice AI & Audio Tools,Education and credentials,1-4 (integer),1,,,,,
Knowledge,Voice AI & Audio Tools,Validation and influence,1-4 (integer),2,,,,,
Knowledge,NFT & Web3 Collectibles,Role and scope,1-4 (integer),,,,,3,3
Knowledge,NFT & Web3 Collectibles,Tenure and experience,1-4 (integer),,,,,3,3
Knowledge,NFT & Web3 Collectibles,Content and output,1-4 (integer),,,,,3,3
Knowledge,NFT & Web3 Collectibles,Education and credentials,1-4 (integer),,,,,2,2
Knowledge,NFT & Web3 Collectibles,Validation and influence,1-4 (integer),,,,,3,3
Knowledge,Thought Leadership,Role and scope,1-4 (integer),2,2,1,,1,1
Knowledge,Thought Leadership,Tenure and experience,1-4 (integer),1,1,1,,1,1
Knowledge,Thought Leadership,Content and output,1-4 (integer),3,3,2,,2,2
Knowledge,Thought Leadership,Education and credentials,1-4 (integer),1,1,1,,1,1
Knowledge,Thought Leadership,Validation and influence,1-4 (integer),2,2,1,,1,1
Knowledge,Electronic Dance Music,Topic normalized score,"1-4 (continuous, 2 decimals)",3.96,3.95,3.95,,3.92,3.90
Knowledge,Creator Economy & Community,Topic normalized score,"1-4 (continuous, 2 decimals)",2.75,2.70,2.60,,2.10,1.80
Knowledge,Voice AI & Audio Tools,Topic normalized score,"1-4 (continuous, 2 decimals)",2.20,2.10,,,,,
Knowledge,NFT & Web3 Collectibles,Topic normalized score,"1-4 (continuous, 2 decimals)",,,,,2.80,2.75
Knowledge,Thought Leadership,Topic normalized score,"1-4 (continuous, 2 decimals)",2.20,2.10,1.20,,1.15,1.10
Knowledge,Music & Live Events,Topic normalized score,"1-4 (continuous, 2 decimals)",3.62,3.60,3.55,,3.40,3.30
Knowledge,Brand & Business,Topic normalized score,"1-4 (continuous, 2 decimals)",2.45,2.35,2.20,,1.90,1.75
Knowledge,Creator,Topic normalized score,"1-4 (continuous, 2 decimals)",2.65,2.55,2.40,,2.05,1.90
Knowledge,AI-Native Practice,Topic normalized score,"1-4 (continuous, 2 decimals)",1.85,1.70,,,,,`;

  const root = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  const themeToggleLabel = document.getElementById('theme-toggle-label');
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

  function readStoredTheme() {
    try { return localStorage.getItem('cm-theme'); } catch (e) { return null; }
  }

  function syncThemeToggle() {
    if (!themeToggle || !themeToggleLabel) return;
    const isDark = root.dataset.theme === 'dark';
    themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    themeToggleLabel.textContent = isDark ? 'Light mode' : 'Dark mode';
  }

  themeToggle?.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('cm-theme', next); } catch (e) { /* storage can be blocked */ }
    syncThemeToggle();
  });

  systemDark.addEventListener('change', (event) => {
    if (readStoredTheme()) return;
    root.dataset.theme = event.matches ? 'dark' : 'light';
    syncThemeToggle();
  });

  if (root.dataset.theme !== 'dark' && root.dataset.theme !== 'light') {
    root.dataset.theme = systemDark.matches ? 'dark' : 'light';
  }
  syncThemeToggle();

  const DIMENSIONS = [
    { id: 'proof', name: '1. Lived-In Proof', hint: 'Anchored in real shipped work or metrics vs. generic commentary.', defaultScore: 5 },
    { id: 'intersection', name: '2. Unfair Advantage', hint: 'Connects two or more distinct strengths into your signature angle.', defaultScore: 5 },
    { id: 'signal', name: '3. Audience Fit', hint: 'Shows the exact judgment decision-makers hire or book you for.', defaultScore: 5 },
    { id: 'energy', name: '4. 9-5 Anti-Burnout Filter', hint: 'Generates genuine excitement and ships cleanly around a day job.', defaultScore: 4 },
    { id: 'utility', name: '5. Reader Utility', hint: 'Delivers a repeatable lens, framework, or grounded takeaway.', defaultScore: 4 },
    { id: 'multiplication', name: '6. Series Leverage', hint: 'Can expand into a recurring series, workshop, or case study.', defaultScore: 4 }
  ];

  const CRED_SIGNALS = ['role_scope', 'tenure', 'content_output', 'education', 'validation'];

  const SIGNAL_LABELS = {
    role_scope: 'Role & scope',
    tenure: 'Tenure & experience',
    content_output: 'Content & output',
    education: 'Education & credentials',
    validation: 'Validation & influence',
    topic_normalized: 'Topic score (normalized)',
    topic_score: 'Topic score (raw)',
    tier: 'Notability tier',
    aggregated: 'Aggregated notability score',
    honors: 'Honors',
    event_speaker: 'Event speaker',
    media_recognition: 'Media recognition',
    institutional_credibility: 'Institutional credibility',
    academic_contributions: 'Academic contributions',
    notability: 'Notability',
    organizational_influence: 'Organizational influence',
    public_reach: 'Public reach',
    thought_leadership: 'Thought leadership',
    visibility: 'Visibility'
  };

  const SIGNAL_HINTS = {
    role_scope: 'job titles & scope in Experience',
    tenure: 'years of Experience dates',
    content_output: 'posts & receipts you publish',
    education: 'degrees, certs & Skills on profile',
    validation: 'mentions, engagement & external proof'
  };

  const TOPIC_LEVERS = {
    role_scope: (t) => `In one post on ${t.label}, name the scope you owned (team size, budget, or product surface).`,
    tenure: (t) => `Share a before -> after case study in ${t.label} from work you shipped 18+ months ago.`,
    content_output: (t) => `Publish a 1-screenshot teardown on ${t.label}: the tradeoff, your decision, and what moved.`,
    education: (t) => `Write a short breakdown of the framework or method you actually use in ${t.label} and why.`,
    validation: (t) => `Get one external receipt for ${t.label}: a guest workshop, podcast quote, or co-authored post.`
  };

  const PROFILE_LEVERS = {
    tier: 'Stack two third-party receipts this quarter to move your tier.',
    aggregated: 'Notability is a blend. Fix the weakest criterion instead of posting more.',
    honors: 'Submit one award entry you have been sitting on.',
    event_speaker: 'Pitch two meetups or one conference CFP with a specific talk title.',
    media_recognition: 'Offer a journalist a data-backed quote in your niche.',
    institutional_credibility: 'Anchor your bio to the institution people already trust, once, plainly.',
    academic_contributions: 'Turn one project into a short write-up with a citable claim.',
    notability: 'Notability follows third-party proof, not volume.',
    organizational_influence: 'Show one decision you changed, with the before and after.',
    public_reach: 'Write one post designed to be shared by someone with a bigger audience.',
    thought_leadership: 'Take a defensible position and name the tradeoff you accept.',
    visibility: 'Show up in three places your buyers already read this month.'
  };

  const CLUSTER_RULES = [
    { id: 'ai', label: 'AI-Native Practice', test: /ai native|\bai\b|artificial intelligence|machine learning|\bllm|prompt|agentic|automation|voice ai/ },
    { id: 'music', label: 'Music & Live Events', test: /music|\bedm\b|dance|touring|record label|a r|\bdj\b|concert|festival|audio/ },
    { id: 'regulated', label: 'Regulated & Compliance', test: /regulat|complian|fintech|age assurance|health|medical|pharma|govtech|digital government|legal|tax|privacy/ },
    { id: 'b2b', label: 'B2B & Platform', test: /\bb2b\b|\bsaas\b|enterprise|platform|developer|\bapi\b/ },
    { id: 'systems', label: 'Systems & Service Design', test: /service design|systems thinking|design system|end to end|journey|ecosystem/ },
    { id: 'craft', label: 'Research, A11y & Craft', test: /research|\bhci\b|accessib|wcag|neuro|inclusive|visualization|prototyp|interaction|usability/ },
    { id: 'engineering', label: 'Engineering & Web', test: /front end|frontend|web development|software|engineering|programming/ },
    { id: 'leadership', label: 'Design Leadership & Ops', test: /leadership|leader|mentor|team management|designops|design operations|manager|hiring/ },
    { id: 'teaching', label: 'Facilitation & Teaching', test: /facilitat|workshop|design thinking|teaching|pedagogy|training|storytelling/ },
    { id: 'strategy', label: 'Product & UX Strategy', test: /strategy|roadmap|growth|positioning|discovery/ },
    { id: 'product', label: 'Product & UX Craft', test: /product design|user experience|\bux\b|\bui\b|experience design/ },
    { id: 'creative', label: 'Creator, Brand & Business', test: /creative|brand|marketing|campaign|media|content strategy|creator|community|entrepreneur|nft|web3|sponsor|partnership/ },
    { id: 'other', label: 'Background Knowledge', test: null }
  ];

  const TARGET_ALIASES = {
    'artificial intelligence': ['ai'],
    'machine learning': ['ai'],
    'generative ai': ['ai'],
    'voice ai': ['voice'],
    'user experience': ['ux'],
    'ux design': ['ux'],
    'product design': ['product', 'ux'],
    'customer experience': ['cx'],
    'product management': ['product'],
    'design systems': ['system'],
    'accessibility': ['accessib'],
    'a11y': ['accessib'],
    'creative leadership': ['leadership'],
    'design leadership': ['leadership'],
    'workshop facilitation': ['facilitat'],
    'facilitation': ['workshop'],
    'community building': ['community'],
    'creator economy': ['creator'],
    'speaking': ['workshop', 'storytelling'],
    'speaker': ['workshop', 'storytelling'],
    'storytelling': ['storytelling']
  };

  const state = {
    records: [],
    model: null,
    view: null,
    pillars: [],
    manualMerges: new Map(),
    manualMergeHistory: [],
    ignoredPairs: new Set(),
    unStaled: new Set(),
    swappedPairs: new Set(),
    dupExpanded: false,
    staleExpanded: false,
    sort: 'priority',
    showAll: false
  };

  const goal = { role: '', topics: [], focus: 'pivot', level: 3.5 };
  const dimensionScores = {};
  DIMENSIONS.forEach((d) => { dimensionScores[d.id] = d.defaultScore; });

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function round2(n) { return Math.round(n * 100) / 100; }
  function mean(list) { return list.reduce((a, b) => a + b, 0) / list.length; }

  function stem(word) {
    if (word.length > 5 && /ies$/.test(word)) return word.slice(0, -3) + 'y';
    if (word.length > 5 && /(ing|tion)$/.test(word)) return word.replace(/(ing|tion)$/, '');
    if (word.length > 4 && /[^aeiou]s$/.test(word) && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
    return word;
  }

  function normLabel(label) {
    return String(label || '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[-_/]/g, ' ')
      .replace(/[^a-z0-9 ]/g, ' ')
      .replace(/\buser experience\b/g, 'ux')
      .replace(/\buser interface\b/g, 'ui')
      .replace(/\bgenerative ai\b/g, 'ai')
      .replace(/\ba11y\b/g, 'accessibility')
      .replace(/\b(and|for|the|a|an|of|in|to|with|your|my)\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function tokensOf(label) {
    return normLabel(label).split(' ').filter(Boolean).map(stem);
  }

  function clusterOf(label) {
    const text = normLabel(label);
    for (const rule of CLUSTER_RULES) {
      if (rule.test && rule.test.test(text)) return rule;
    }
    return CLUSTER_RULES[CLUSTER_RULES.length - 1];
  }

  function splitCsvLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  }

  function signalKeyFor(category, isProfile) {
    const key = normLabel(category);
    if (isProfile) {
      if (key.includes('tier')) return 'tier';
      if (key.includes('aggregat')) return 'aggregated';
      return key.replace(/ /g, '_') || 'notability';
    }
    if (key.includes('topic normalized')) return 'topic_normalized';
    if (key.includes('topic score')) return 'topic_score';
    if (key.includes('role')) return 'role_scope';
    if (key.includes('tenure') || key.includes('experience')) return 'tenure';
    if (key.includes('content') || key.includes('output')) return 'content_output';
    if (key.includes('education') || key.includes('credential')) return 'education';
    if (key.includes('validation') || key.includes('influence')) return 'validation';
    return key.replace(/ /g, '_');
  }

  function canonicalSignal(raw) {
    const key = normLabel(raw);
    if (/^role/.test(key)) return 'role_scope';
    if (/^(tenure|experience)/.test(key)) return 'tenure';
    if (/^(content|output)/.test(key)) return 'content_output';
    if (/^(education|credential)/.test(key)) return 'education';
    if (/^(validation|influence)/.test(key)) return 'validation';
    if (key.includes('topic normalized')) return 'topic_normalized';
    if (key.includes('topic score')) return 'topic_score';
    if (key.includes('tier')) return 'tier';
    if (key.includes('aggregat')) return 'aggregated';
    return key.replace(/ /g, '_');
  }

  function parseCsvToRecords(csvText) {
    const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) return null;

    const header = splitCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
    const records = [];

    const isLong = header.includes('snapshot_date') && header.includes('signal_key') && header.includes('value');
    if (isLong) {
      const iDate = header.indexOf('snapshot_date');
      const iType = header.indexOf('subject_type');
      const iId = header.indexOf('subject_id');
      const iLabel = header.indexOf('subject_label');
      const iSignal = header.indexOf('signal_key');
      const iValue = header.indexOf('value');

      for (let i = 1; i < lines.length; i++) {
        const c = splitCsvLine(lines[i]);
        const date = (c[iDate] || '').slice(0, 10);
        const value = Number(c[iValue]);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(value)) continue;

        const isProfile = (c[iType] || '').toLowerCase().includes('profile');
        const label = ((iLabel > -1 ? c[iLabel] : '') || (iId > -1 ? c[iId] : '') || '').trim();

        records.push({
          date,
          subjectType: isProfile ? 'profile' : 'topic',
          subject: isProfile ? 'self' : label,
          signal: canonicalSignal(c[iSignal]),
          value
        });
      }
      return records.length ? { records, format: 'long' } : null;
    }

    const dateCols = [];
    header.forEach((h, idx) => {
      if (idx >= 4 && /^\d{4}-\d{2}-\d{2}$/.test(h)) dateCols.push(idx);
    });
    if (!dateCols.length) return null;

    for (let i = 1; i < lines.length; i++) {
      const c = splitCsvLine(lines[i]);
      if (c.length < 5) continue;

      const scoreType = (c[0] || '').toLowerCase();
      const topic = (c[1] || '').trim();
      const category = (c[2] || '').trim();

      const isProfile = scoreType.includes('notability');
      if (!isProfile && !scoreType.includes('knowledge')) continue;
      if (!isProfile && !topic) continue;

      const signal = signalKeyFor(category, isProfile);

      for (const idx of dateCols) {
        const raw = (c[idx] || '').trim();
        if (!raw) continue;
        const value = Number(raw);
        if (!Number.isFinite(value)) continue;
        records.push({
          date: header[idx],
          subjectType: isProfile ? 'profile' : 'topic',
          subject: isProfile ? 'self' : topic,
          signal,
          value
        });
      }
    }

    return records.length ? { records, format: 'wide' } : null;
  }

  function mergeTopics(rawTopics, manualMerges) {
    rawTopics.forEach((t) => {
      t.norm = normLabel(t.label) || t.label.toLowerCase();
      t.tokens = tokensOf(t.label);
      t.cluster = clusterOf(t.label);
    });

    const df = new Map();
    for (const t of rawTopics) {
      for (const tok of new Set(t.tokens)) df.set(tok, (df.get(tok) || 0) + 1);
    }
    const total = rawTopics.length || 1;
    const weight = (tok) => Math.log((total + 1) / ((df.get(tok) || 0) + 1)) + 0.1;

    const similarity = (a, b) => {
      const A = new Set(a.tokens);
      const B = new Set(b.tokens);
      let shared = 0;
      let union = 0;
      for (const tok of new Set([...A, ...B])) {
        const w = weight(tok);
        union += w;
        if (A.has(tok) && B.has(tok)) shared += w;
      }
      return union ? shared / union : 0;
    };

    const parent = rawTopics.map((_, i) => i);
    const find = (i) => {
      while (parent[i] !== i) {
        parent[i] = parent[parent[i]];
        i = parent[i];
      }
      return i;
    };
    const unite = (i, j) => {
      const a = find(i);
      const b = find(j);
      if (a !== b) parent[b] = a;
    };

    const byNorm = new Map();
    rawTopics.forEach((t, i) => {
      if (byNorm.has(t.norm)) unite(byNorm.get(t.norm), i);
      else byNorm.set(t.norm, i);
    });

    for (const [from, to] of manualMerges) {
      if (byNorm.has(from) && byNorm.has(to)) unite(byNorm.get(from), byNorm.get(to));
    }

    const rawSuggestions = [];
    for (let i = 0; i < rawTopics.length; i++) {
      for (let j = i + 1; j < rawTopics.length; j++) {
        const sameCluster = rawTopics[i].cluster.id === rawTopics[j].cluster.id;
        const score = similarity(rawTopics[i], rawTopics[j]);
        if (sameCluster) {
          if (score >= 0.48) unite(i, j);
          else if (score >= 0.32) rawSuggestions.push({ i, j, score });
        } else if (score >= 0.65) {
          unite(i, j);
        } else if (score >= 0.45) {
          rawSuggestions.push({ i, j, score });
        }
      }
    }

    const groups = new Map();
    rawTopics.forEach((t, i) => {
      const root = find(i);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(t);
    });

    const topics = [];
    const topicByRoot = new Map();
    for (const [root, members] of groups.entries()) {
      members.sort((a, b) => b.snapshots - a.snapshots || b.label.length - a.label.length);
      const canonical = members[0];

      const byDate = new Map();
      for (const m of members) {
        for (const p of m.points) {
          if (!byDate.has(p.date)) byDate.set(p.date, []);
          byDate.get(p.date).push(p);
        }
      }

      const points = [...byDate.entries()]
        .map(([date, list]) => ({
          date,
          value: round2(mean(list.map((p) => p.value))),
          signals: list.reduce((acc, p) => Object.assign(acc, p.signals), {})
        }))
        .sort((a, b) => a.date.localeCompare(b.date));

      const first = points[0];
      const latest = points[points.length - 1];

      const topicObj = {
        id: canonical.norm,
        label: canonical.label,
        aliases: members.filter((m) => m !== canonical).map((m) => m.label),
        rawCount: members.length,
        cluster: clusterOf(canonical.label),
        points,
        latest: latest.value,
        latestDate: latest.date,
        latestSignals: latest.signals,
        first: first.value,
        firstDate: first.date,
        delta: round2(latest.value - first.value),
        snapshots: points.length,
        kind: members.some((m) => m.hasCred) ? 'profile' : 'ambient',
        tokens: canonical.tokens,
        stability: points.length >= 5 ? 'established' : points.length >= 2 ? 'emerging' : 'provisional'
      };
      topics.push(topicObj);
      topicByRoot.set(root, topicObj);
    }

    const seenPairs = new Set();
    const suggestions = [];
    for (const s of rawSuggestions) {
      const a = topicByRoot.get(find(s.i));
      const b = topicByRoot.get(find(s.j));
      if (!a || !b || a.id === b.id) continue;
      const pairKey = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);
      suggestions.push({ a, b, score: s.score });
    }

    return {
      topics,
      suggestions: suggestions.sort((x, y) => y.score - x.score)
    };
  }

  function buildProfileSignals(profileSeries) {
    return [...profileSeries.entries()].map(([signal, byDate]) => {
      const points = [...byDate.entries()]
        .map(([date, value]) => ({ date, value }))
        .sort((a, b) => a.date.localeCompare(b.date));
      const first = points[0];
      const latest = points[points.length - 1];
      return {
        signal,
        label: SIGNAL_LABELS[signal] || signal.replace(/_/g, ' '),
        latest: latest.value,
        latestDate: latest.date,
        first: first.value,
        firstDate: first.date,
        delta: round2(latest.value - first.value),
        max: signal === 'tier' ? 4 : 5
      };
    }).sort((a, b) => b.latest - a.latest || b.delta - a.delta);
  }

  function buildModel(records) {
    const topicSeries = new Map();
    const profileSeries = new Map();
    const dateSet = new Set();

    for (const rec of records) {
      dateSet.add(rec.date);

      if (rec.subjectType === 'profile') {
        if (!profileSeries.has(rec.signal)) profileSeries.set(rec.signal, new Map());
        profileSeries.get(rec.signal).set(rec.date, rec.value);
        continue;
      }

      if (!topicSeries.has(rec.subject)) topicSeries.set(rec.subject, new Map());
      const byDate = topicSeries.get(rec.subject);
      if (!byDate.has(rec.date)) byDate.set(rec.date, {});
      byDate.get(rec.date)[rec.signal] = rec.value;
    }

    const rawTopics = [];
    for (const [label, byDate] of topicSeries) {
      const points = [];
      for (const [date, signals] of byDate) {
        const cred = CRED_SIGNALS.map((k) => signals[k]).filter((v) => typeof v === 'number');
        let value = null;
        if (cred.length) value = mean(cred);
        else if (typeof signals.topic_normalized === 'number') value = signals.topic_normalized;
        if (value == null) continue;
        points.push({ date, value: round2(value), signals });
      }
      points.sort((a, b) => a.date.localeCompare(b.date));
      if (!points.length) continue;
      const hasCred = points.some((p) => CRED_SIGNALS.some((k) => typeof p.signals[k] === 'number'));
      rawTopics.push({ label, points, snapshots: points.length, hasCred });
    }

    const merged = mergeTopics(rawTopics, state.manualMerges);
    const dates = [...dateSet].sort();
    const recentDates = new Set(dates.slice(-3));
    if (dates.length >= 4) {
      for (const t of merged.topics) {
        t.stale = !recentDates.has(t.latestDate) && !state.unStaled.has(t.id);
      }
    }

    return {
      topics: merged.topics,
      suggestions: merged.suggestions,
      profile: buildProfileSignals(profileSeries),
      dates
    };
  }

  function weakestSignal(topic) {
    const present = CRED_SIGNALS
      .filter((k) => typeof topic.latestSignals[k] === 'number')
      .map((k) => ({ key: k, value: topic.latestSignals[k] }))
      .sort((a, b) => a.value - b.value);
    return present[0] || null;
  }

  function actionFor(topic) {
    if (topic.unscored) {
      return `No signal yet. Publish two posts using "${topic.label}" that name a real decision and outcome.`;
    }
    if (topic.gap <= 0 && topic.stability === 'provisional') {
      return `At ${topic.latest.toFixed(2)}/4, but only seen once — publish 1–2 concrete posts to lock this in.`;
    }
    if (topic.gap <= 0) return null;
    if (topic.weakest) {
      const lever = TOPIC_LEVERS[topic.weakest.key];
      return typeof lever === 'function' ? lever(topic) : (lever || `Publish one specific piece on ${topic.label}.`);
    }
    return 'This is a background tag. Leave it alone unless your goal touches it.';
  }

  function applyGoal(model, goalConfig) {
    const byNorm = new Map(model.topics.map((t) => [t.id, t]));
    const used = new Set();
    const targets = [];

    for (const raw of goalConfig.topics) {
      const norm = normLabel(raw);
      if (!norm) continue;

      let match = byNorm.get(norm);
      if (!match) {
        match = model.topics.find((t) => !used.has(t.id) && (t.id.includes(norm) || norm.includes(t.id)));
      }
      if (!match) {
        const aliases = TARGET_ALIASES[norm];
        if (aliases) {
          const candidates = model.topics
            .filter((t) => !used.has(t.id) && aliases.every((a) => (t.tokens || []).some((tok) => tok.includes(a))))
            .sort((a, b) => b.latest - a.latest);
          match = candidates[0];
        }
      }
      if (!match) {
        const targetToks = tokensOf(raw);
        if (targetToks.length) {
          const candidates = model.topics
            .filter((t) => !used.has(t.id) && targetToks.some((tok) => tok.length >= 4 && (t.tokens || []).includes(tok)))
            .sort((a, b) => {
              const aHits = targetToks.filter((tok) => (a.tokens || []).includes(tok)).length;
              const bHits = targetToks.filter((tok) => (b.tokens || []).includes(tok)).length;
              return bHits - aHits || b.latest - a.latest;
            });
          match = candidates[0];
        }
      }

      if (match) {
        used.add(match.id);
        targets.push(match);
      } else {
        targets.push({
          id: 'target:' + norm,
          label: raw,
          aliases: [],
          rawCount: 0,
          cluster: clusterOf(raw),
          points: [],
          latest: 1,
          latestDate: null,
          latestSignals: {},
          first: 1,
          firstDate: null,
          delta: 0,
          snapshots: 0,
          kind: 'target',
          tokens: tokensOf(raw),
          stability: 'unscored',
          unscored: true
        });
      }
    }

    const targetIds = new Set(targets.map((t) => t.id));
    const all = [...model.topics, ...targets.filter((t) => t.unscored)];

    for (const t of all) {
      const isTarget = targetIds.has(t.id);
      const gap = t.unscored ? round2(goalConfig.level - 1) : round2(Math.max(0, goalConfig.level - t.latest));

      let weight = 1;
      if (goalConfig.focus === 'pivot') {
        weight = isTarget ? 2 : (t.latest >= 3.2 ? 0.25 : 0.35);
      } else if (goalConfig.focus === 'deepen') {
        weight = isTarget ? 1.5 : (t.latest >= 3 ? 1 : 0.15);
      } else if (goalConfig.focus === 'elevate') {
        weight = isTarget ? 1.5 : (t.latest >= 2.8 ? 0.75 : 0.35);
      }

      const confidence = t.unscored ? 1.4
        : t.stability === 'provisional' ? (isTarget ? 0.6 : 0.2)
        : t.stability === 'emerging' ? 0.85
        : 1;
      const recency = t.stale ? 0.35 : 1;

      t.isTarget = isTarget;
      t.gap = gap;
      t.priority = round2(gap * weight * confidence * recency);
      t.weakest = weakestSignal(t);
      const credVals = CRED_SIGNALS.map((k) => t.latestSignals && t.latestSignals[k]).filter((v) => typeof v === 'number');
      t.nicheTotal = credVals.length === CRED_SIGNALS.length ? credVals.reduce((a, b) => a + b, 0) : null;
      t.action = actionFor(t);
    }

    return { ...model, all, targets, targetIds };
  }

  function renderKpis(view, model) {
    const el = document.getElementById('kpi-grid');
    if (!el) return;
    const tier = model.profile.find((p) => p.signal === 'tier');
    const scored = view.all.filter((t) => !t.unscored && t.kind === 'profile');
    const topTopic = [...scored].sort((a, b) => b.latest - a.latest || b.snapshots - a.snapshots)[0];
    const consistent = scored.filter((t) => t.stability === 'established').length;
    const provisional = scored.filter((t) => t.stability === 'provisional').length;
    const rawLabels = model.topics.reduce((sum, t) => sum + t.rawCount, 0);
    const ambient = view.all.filter((t) => !t.unscored && t.kind === 'ambient').length;

    const tiles = [
      {
        label: 'Notability tier',
        value: tier ? `${tier.latest} / 4` : '—',
        meta: tier
          ? (tier.delta > 0 ? `Up ${tier.delta} from ${tier.first} (${tier.firstDate})` : `Flat since ${tier.firstDate}`)
          : 'No tier row in this file'
      },
      {
        label: 'Strongest niche',
        value: topTopic ? `${topTopic.latest.toFixed(2)} / 4` : '—',
        meta: topTopic
          ? `${topTopic.label}${topTopic.nicheTotal != null ? ` (${topTopic.nicheTotal}/20)` : ''}`
          : 'No niche topics scored yet'
      },
      {
        label: 'Consistent niches',
        value: scored.length ? `${consistent} of ${scored.length}` : '—',
        meta: `Seen in 5+ snapshots · ${provisional} seen once`
      },
      {
        label: 'Topics tracked',
        value: `${scored.length} niche · ${ambient} broad`,
        meta: `${model.dates.length} snapshots · ${rawLabels - model.topics.length} duplicates merged`
      }
    ];

    el.innerHTML = tiles.map((t) => `
      <div class="kpi-tile">
        <span class="kpi-tile__label">${esc(t.label)}</span>
        <span class="kpi-tile__value">${esc(t.value)}</span>
        <span class="kpi-tile__meta">${esc(t.meta)}</span>
      </div>
    `).join('');
  }

  function renderClusters(view) {
    const el = document.getElementById('cluster-list');
    if (!el) return;
    const groups = new Map();

    for (const t of view.all) {
      if (t.unscored || t.kind !== 'profile') continue;
      if (!groups.has(t.cluster.id)) groups.set(t.cluster.id, { label: t.cluster.label, values: [] });
      groups.get(t.cluster.id).values.push(t.latest);
    }

    const rows = [...groups.values()]
      .map((g) => ({ label: g.label, avg: round2(mean(g.values)), count: g.values.length }))
      .sort((a, b) => b.avg - a.avg);

    const targetPct = Math.min(100, Math.max(0, ((goal.level - 1) / 3) * 100));

    el.innerHTML = rows.map((r) => {
      const pct = Math.min(100, Math.max(0, ((r.avg - 1) / 3) * 100));
      return `
        <div class="cluster-row">
          <span class="cluster-row__label">${esc(r.label)}</span>
          <span class="cluster-row__value">${r.avg.toFixed(2)} / 4 · ${r.count} ${r.count === 1 ? 'topic' : 'topics'}</span>
          <div class="cluster-row__track">
            <div class="progress-track" role="progressbar" aria-label="${esc(r.label)}" aria-valuemin="1" aria-valuemax="4" aria-valuenow="${r.avg}" aria-valuetext="${r.avg.toFixed(2)} out of 4 across ${r.count} topics">
              <div class="progress-fill progress-fill--aqua" style="width: ${pct}%;"></div>
            </div>
            <span class="target-tick" style="left: ${targetPct}%;" aria-hidden="true"></span>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderNotability(model) {
    const tierEl = document.getElementById('notability-tier-value');
    const tierMeta = document.getElementById('tier-delta-text');
    const list = document.getElementById('notability-list');
    if (!tierEl || !tierMeta || !list) return;
    const tier = model.profile.find((p) => p.signal === 'tier');

    if (tier) {
      tierEl.textContent = `${tier.latest} / 4`;
      tierMeta.textContent = tier.delta > 0
        ? `Up ${tier.delta} from ${tier.first} (${tier.firstDate})`
        : `Holding at ${tier.latest} since ${tier.firstDate}`;
    } else {
      tierEl.textContent = '—';
      tierMeta.textContent = 'No tier row found';
    }

    const rows = model.profile.filter((p) => p.signal !== 'tier' && p.signal !== 'aggregated');

    list.innerHTML = rows.map((p) => {
      const pct = Math.min(100, Math.max(0, (p.latest / p.max) * 100));
      const badge = p.delta > 0
        ? `<span class="delta-pill delta-pill--up">+${p.delta}</span>`
        : p.delta < 0
          ? `<span class="delta-pill">${p.delta}</span>`
          : `<span class="delta-pill">&mdash;</span>`;
      const lever = p.latest <= 3 ? PROFILE_LEVERS[p.signal] : null;

      return `
        <div class="metric-row">
          <div class="metric-row__header">
            <span class="metric-row__label">${esc(p.label)}</span>
            <span class="metric-row__meta">${badge} <strong>${p.latest}/${p.max}</strong></span>
          </div>
          <div class="progress-track" role="progressbar" aria-label="${esc(p.label)}" aria-valuemin="0" aria-valuemax="${p.max}" aria-valuenow="${p.latest}" aria-valuetext="${p.latest} out of ${p.max}">
            <div class="progress-fill" style="width: ${pct}%;"></div>
          </div>
          ${lever ? `<span class="alias-note">${esc(lever)}</span>` : ''}
        </div>
      `;
    }).join('');
  }

  function renderActions(view) {
    const el = document.getElementById('action-list');
    if (!el) return;
    const kindRank = (t) => (t.unscored ? 0 : t.kind === 'profile' ? 1 : 2);
    const scored = view.all.filter((t) => !t.unscored && (state.showAll || (t.kind === 'profile' && !t.stale)));

    if (state.sort === 'priority') {
      scored.sort((a, b) => kindRank(a) - kindRank(b) || b.priority - a.priority || a.latest - b.latest);
    } else {
      scored.sort((a, b) => kindRank(a) - kindRank(b) || b.latest - a.latest);
    }

    const unscored = state.sort === 'priority' ? view.all.filter((t) => t.unscored) : [];
    const rows = [...unscored, ...scored];
    const shown = state.showAll ? rows : rows.slice(0, 10);

    if (!shown.length) {
      el.innerHTML = '<p class="muted-copy" style="margin:0;">No active niche topics found — click “Show all topics” to inspect broad categories.</p>';
      return;
    }

    el.innerHTML = shown.map((t) => {
      const statusTag = t.unscored
        ? '<span class="delta-pill delta-pill--up">Target · start here</span>'
        : t.isTarget && t.gap > 0
          ? '<span class="delta-pill delta-pill--up">Target</span>'
          : t.gap <= 0 && t.stability === 'provisional'
            ? '<span class="delta-pill">Needs improvement · seen once</span>'
            : t.gap <= 0
              ? '<span class="delta-pill delta-pill--up">On target</span>'
              : '';

      const gapBadge = t.unscored
        ? '<span class="delta-pill">New topic</span>'
        : t.gap > 0
          ? `<span class="delta-pill">${t.gap.toFixed(2)} to goal</span>`
          : '';

      const stabilityShort = {
        established: 'Seen 5+ exports',
        emerging: 'Seen 2–4 exports',
        provisional: 'Seen once'
      };

      const current = t.unscored ? '—' : `${t.latest.toFixed(2)}/4`;

      const leftStats = [];
      if (t.weakest) {
        const sigName = SIGNAL_LABELS[t.weakest.key] || t.weakest.key;
        const sigHint = SIGNAL_HINTS[t.weakest.key];
        leftStats.push(`<span class="action-row__stat"><span class="action-row__stat-label">Improve here:</span><strong>${esc(sigName)} (${t.weakest.value}/4)</strong>${sigHint ? `<span>— ${esc(sigHint)}</span>` : ''}</span>`);
      }

      const rightStats = [
        `<span class="action-row__stat"><span class="action-row__stat-label">Now:</span><strong>${current}</strong></span>`
      ];
      if (!t.unscored) {
        rightStats.push(`<span class="action-row__stat"><span>${stabilityShort[t.stability] || t.stability}${t.stale ? ` · last seen ${esc(t.latestDate)}` : ''}</span></span>`);
      }

      const move = t.action || 'On target — keep referencing this in posts, no need to push harder.';

      return `
        <article class="action-row" role="listitem">
          <div class="action-row__head">
            <div class="action-row__title-group">
              <span class="action-row__title">${esc(t.label)}</span>
              ${statusTag}
            </div>
            ${gapBadge}
          </div>
          <p class="action-row__lever" style="margin:0;"><span class="action-row__lever-label">💡 Do this: </span>${esc(move)}</p>
          <div class="action-row__stats">
            <div class="action-row__stat-group">${leftStats.join('')}</div>
            <div class="action-row__stat-group">${rightStats.join('')}</div>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderDuplicates(model) {
    const el = document.getElementById('dup-report');
    if (!el) return;
    const merged = model.topics.filter((t) => t.aliases.length);
    const parts = [];

    const pairKeyOf = (a, b) => (a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`);
    const suggestions = model.suggestions.filter((s) => !state.ignoredPairs.has(pairKeyOf(s.a, s.b)));

    const GRID_LIMIT = 4;
    if (suggestions.length) {
      parts.push(`
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          <p class="muted-copy" style="margin:0;"><strong>Needs your review (${suggestions.length}):</strong> Are these the same topic?</p>
          <button type="button" class="btn btn--primary btn--compact merge-all-btn" data-analytics="dup_merge_all">Use your recommendations (${suggestions.length})</button>
        </div>
      `);
      const shownSug = state.dupExpanded ? suggestions : suggestions.slice(0, GRID_LIMIT);
      parts.push(`<div class="compact-grid">${shownSug.map((s) => {
        const pk = pairKeyOf(s.a, s.b);
        const naturalKeep = s.a.snapshots >= s.b.snapshots ? s.a : s.b;
        const swapped = state.swappedPairs.has(pk);
        const keep = swapped ? (naturalKeep === s.a ? s.b : s.a) : naturalKeep;
        const drop = keep === s.a ? s.b : s.a;
        const dropMeta = `${drop.latest.toFixed(2)}/4 · ${drop.snapshots}×`;
        const keepMeta = `${keep.latest.toFixed(2)}/4 · ${keep.snapshots}×`;
        return `
          <div class="dup-group compact-item">
            <span class="dup-group__title">“${esc(drop.label)}” <span class="muted-copy">(${dropMeta})</span> → “${esc(keep.label)}” <span class="muted-copy">(${keepMeta})</span></span>
            <div class="dup-group__actions" style="display:flex; flex-wrap:wrap; gap:0.5rem;">
              <button type="button" class="btn btn--primary btn--compact merge-btn" data-analytics="dup_merge_pair" data-merge="${esc(drop.id)}|${esc(keep.id)}" data-label="“${esc(drop.label)}” → “${esc(keep.label)}”">Combine</button>
              <button type="button" class="btn btn--secondary btn--compact swap-pair-btn" data-analytics="dup_swap_pair" data-pair="${esc(pk)}" title="Keep “${esc(drop.label)}” instead">Swap ⇄</button>
              <button type="button" class="btn btn--secondary btn--compact ignore-pair-btn" data-analytics="dup_keep_separate" data-pair="${esc(pk)}">Keep separate</button>
            </div>
          </div>
        `;
      }).join('')}</div>`);
      if (suggestions.length > GRID_LIMIT) {
        parts.push(`<div><button type="button" class="btn btn--secondary btn--compact toggle-more-btn" data-analytics="dup_toggle_more" data-target="dup">${state.dupExpanded ? 'Show fewer' : `Show all ${suggestions.length}`}</button></div>`);
      }
    }

    if (state.manualMergeHistory.length) {
      parts.push('<p class="muted-copy" style="margin:0;"><strong>Combined by you:</strong></p>');
      parts.push(`<div class="compact-grid">${state.manualMergeHistory.map((h, i) => `
        <div class="dup-group compact-item">
          <span class="dup-group__title">${h.bulk ? `Used all recommendations (${h.froms.length} combined)` : esc(h.label)}</span>
          <div class="dup-group__actions" style="display:flex; gap:0.5rem;">
            <button type="button" class="btn btn--secondary btn--compact undo-merge-btn" data-analytics="dup_undo_merge" data-index="${i}">${h.bulk ? 'Undo all' : 'Undo'}</button>
          </div>
        </div>
      `).join('')}</div>`);
    }

    if (merged.length) {
      const collapsed = merged.reduce((n, t) => n + t.aliases.length, 0);
      parts.push(`
        <details class="disclosure" style="margin-top:0.25rem;">
          <summary class="disclosure__summary">Already combined automatically (${collapsed} renamed label${collapsed === 1 ? '' : 's'} → ${merged.length} topic${merged.length === 1 ? '' : 's'})</summary>
          <div class="dup-list" style="margin-top:0.75rem;">
            ${merged.slice(0, 20).map((t) => `
              <div class="dup-group">
                <span class="dup-group__title">Kept “${esc(t.label)}”</span>
                <span class="dup-group__list">Also appeared as: ${t.aliases.map(esc).join(', ')}</span>
              </div>
            `).join('')}
          </div>
        </details>
      `);
    } else if (!suggestions.length && !state.manualMergeHistory.length) {
      parts.push('<p class="muted-copy" style="margin:0;">All clean — no duplicate or renamed labels need your review.</p>');
    }

    el.innerHTML = parts.join('');
  }

  function renderStaleTopics(model) {
    const disclosure = document.getElementById('stale-topics-disclosure');
    const summary = document.getElementById('stale-topics-summary');
    const report = document.getElementById('stale-topics-report');
    if (!disclosure || !summary || !report) return;

    const stale = (model.topics || [])
      .filter((t) => t.kind === 'profile' && t.stale)
      .sort((a, b) => b.latest - a.latest || (b.latestDate || '').localeCompare(a.latestDate || ''));

    if (!stale.length && !state.unStaled.size) {
      disclosure.style.display = 'none';
      report.innerHTML = '';
      return;
    }

    disclosure.style.display = '';
    summary.textContent = stale.length
      ? `Filtered out of Step 3: ${stale.length} stale topic${stale.length === 1 ? '' : 's'} (not seen in recent exports)`
      : `All stale topics marked active (${state.unStaled.size} restored)`;

    const STALE_LIMIT = 6;
    const shownStale = state.staleExpanded ? stale : stale.slice(0, STALE_LIMIT);
    const parts = [];
    if (shownStale.length) {
      parts.push(`<div class="compact-grid">${shownStale.map((t) => `
        <div class="compact-row">
          <span class="compact-row__text"><strong>${esc(t.label)}</strong><span class="muted-copy">${t.latest.toFixed(2)}/4 · last seen ${esc(t.latestDate || '?')}</span></span>
          <button type="button" class="btn btn--secondary btn--compact un-stale-btn" data-analytics="stale_mark_active" data-topic-id="${esc(t.id)}">Not stale</button>
        </div>`).join('')}</div>`);
    }
    if (stale.length > STALE_LIMIT) {
      parts.push(`<div><button type="button" class="btn btn--secondary btn--compact toggle-more-btn" data-analytics="stale_toggle_more" data-target="stale">${state.staleExpanded ? 'Show fewer' : `Show all ${stale.length}`}</button></div>`);
    }

    const restored = (model.topics || []).filter((t) => state.unStaled.has(t.id));
    if (restored.length) {
      parts.push(`<p class="muted-copy" style="margin:0.5rem 0 0;"><strong>Marked not stale (${restored.length}):</strong> now included in Step 3.</p>`);
      parts.push(`<div class="compact-grid">${restored.map((t) => `
        <div class="compact-row">
          <span class="compact-row__text"><strong>${esc(t.label)}</strong><span class="muted-copy">${t.latest.toFixed(2)}/4 · last seen ${esc(t.latestDate || '?')}</span></span>
          <button type="button" class="btn btn--secondary btn--compact reset-unstaled-btn" data-analytics="stale_reset" data-topic-id="${esc(t.id)}">Reset to stale</button>
        </div>`).join('')}</div>`);
    }

    report.innerHTML = parts.join('');
  }

  function renderPillars(view) {
    const container = document.getElementById('pillars-container');
    if (!container) return [];
    const anchors = view.all
      .filter((t) => !t.unscored && t.kind === 'profile')
      .sort((a, b) => b.latest - a.latest || b.snapshots - a.snapshots)
      .slice(0, 2);

    const growthPool = view.targets.length ? view.targets : view.all.filter((t) => t.gap > 0);
    const growth = [...growthPool].sort((a, b) => b.priority - a.priority || b.gap - a.gap);

    const a1 = anchors[0];
    const a2 = anchors[1];
    const g1 = growth[0];
    const g2 = growth[1];

    const anchor1 = a1 ? a1.label : 'Core craft';
    const anchor2 = a2 ? a2.label : 'Systems thinking';
    const growth1 = g1 ? g1.label : 'Emerging tech';
    const growth2 = g2 ? g2.label : 'Ecosystem leadership';
    const roleNote = goal.role ? ` for ${goal.role}` : '';

    const statusOf = (t) => (!t ? 'no signal yet' : t.unscored ? 'no signal yet' : `${t.latest.toFixed(2)}/4 → ${goal.level.toFixed(1)}/4`);
    const signalMove = (t) => {
      if (!t) return 'Content & output (posts & receipts you publish)';
      if (t.unscored) return 'Start from zero: publish 2+ posts naming this topic explicitly';
      if (t.weakest) {
        const name = SIGNAL_LABELS[t.weakest.key] || t.weakest.key;
        const hint = SIGNAL_HINTS[t.weakest.key];
        return `${name} (${t.weakest.value}/4)${hint ? ` — ${hint}` : ''}`;
      }
      return 'Keep referencing in posts to maintain momentum';
    };

    const pillars = [
      {
        tag: 'Pillar 01 · Bridge Anchor',
        title: `${anchor1} × ${growth1}`,
        desc: `Use your proven track record in ${anchor1} (${a1 ? `${a1.latest.toFixed(2)}/4` : 'anchor'}) as credibility to break into ${growth1} (${statusOf(g1)}).`,
        angle: g1 && g1.action ? g1.action : `Share a real workflow or before/after connecting ${anchor1} to ${growth1}${roleNote}.`,
        moves: signalMove(g1)
      },
      {
        tag: 'Pillar 02 · Close Top Gap',
        title: `${growth2} in Practice`,
        desc: `Directly targets your Step 3 gap in ${growth2} (${statusOf(g2)}) so LinkedIn stops categorizing you only on legacy work.`,
        angle: g2 && g2.action ? g2.action : `Break down one real decision, tradeoff, or teardown in ${growth2}${roleNote}.`,
        moves: signalMove(g2)
      },
      {
        tag: 'Pillar 03 · Human Edge',
        title: `${anchor2} & Craft`,
        desc: `Protects what already differentiates you (${anchor2}${a2 ? ` at ${a2.latest.toFixed(2)}/4` : ''}) with lived-in judgment generic AI posts can't copy.`,
        angle: a2 && a2.action ? a2.action : `Show how you lead, teach, or solve messy problems${roleNote} with concrete receipts.`,
        moves: signalMove(a2)
      }
    ];

    container.innerHTML = pillars.map((p) => `
      <article class="pillar-card">
        <span class="pill pill--cyan">${esc(p.tag)}</span>
        <h3 class="card-h3" style="margin: 0;">${esc(p.title)}</h3>
        <p class="muted-copy" style="margin: 0;">${esc(p.desc)}</p>
        <p class="muted-copy" style="margin: 0;"><strong>Post angle:</strong> ${esc(p.angle)}</p>
        <p class="muted-copy" style="margin: 0;"><strong>Step 3 signal this moves:</strong> ${esc(p.moves)}</p>
      </article>
    `).join('');

    return pillars;
  }

  function renderPositioningPrompt(view) {
    const out = document.getElementById('positioning-prompt-output');
    if (!out) return;
    const tier = state.model.profile.find((p) => p.signal === 'tier');
    const dates = state.model.dates || [];
    const dateSpan = dates.length > 1
      ? `${dates.length} snapshots (${dates[0]} to ${dates[dates.length - 1]})`
      : dates.length === 1
        ? `1 snapshot (${dates[0]})`
        : 'date range unavailable';

    const notabilityLines = state.model.profile
      .filter((p) => p.signal !== 'aggregated' && p.signal !== 'tier')
      .map((p) => {
        const deltaNote = p.delta < 0 ? ` [DROPPED ${p.delta}]` : p.delta > 0 ? ` [+${p.delta}]` : '';
        return `- ${p.label}: ${p.latest}/${p.max} (first seen ${p.firstDate}: ${p.first}/${p.max})${deltaNote}`;
      })
      .join('\n');

    const clusters = new Map();
    for (const t of view.all) {
      if (t.unscored || t.kind !== 'profile') continue;
      if (!clusters.has(t.cluster.label)) clusters.set(t.cluster.label, []);
      clusters.get(t.cluster.label).push(t);
    }

    const clusterLines = [...clusters.entries()]
      .map(([label, list]) => {
        const avg = mean(list.map((t) => t.latest));
        const provisional = list.filter((t) => t.stability === 'provisional').length;
        return {
          avg,
          line: `- ${label}: ${avg.toFixed(2)}/4 across ${list.length} topic${list.length === 1 ? '' : 's'}${provisional ? ` (${provisional} seen once)` : ''}`
        };
      })
      .sort((a, b) => b.avg - a.avg)
      .map((c) => c.line)
      .join('\n');

    const anchors = view.all
      .filter((t) => !t.unscored && t.kind === 'profile')
      .sort((a, b) => b.latest - a.latest || b.snapshots - a.snapshots)
      .slice(0, 6);
    const anchorLines = anchors.length
      ? anchors.map((t) => {
          const trend = t.snapshots >= 2 && t.delta !== 0 ? `, trend ${t.delta > 0 ? '+' : ''}${t.delta.toFixed(2)}` : '';
          return `- ${t.label} [${t.cluster.label}]: ${t.latest.toFixed(2)}/4 (${t.stability}${trend})`;
        }).join('\n')
      : '- None scored yet';

    const rank = (t) => (t.unscored ? 0 : t.kind === 'profile' ? 1 : 2);
    const activePool = view.all.filter((t) => t.unscored || t.isTarget || !t.stale);
    const ranked = [...activePool].sort((a, b) => rank(a) - rank(b) || b.priority - a.priority);
    const staleLegacy = view.all
      .filter((t) => !t.unscored && !t.isTarget && t.kind === 'profile' && t.stale)
      .sort((a, b) => b.latest - a.latest)
      .slice(0, 6);
    const ambientCount = view.all.filter((t) => !t.unscored && t.kind === 'ambient').length;
    const gapLines = ranked.slice(0, 12).map((t) => {
      const nichePart = t.nicheTotal != null ? ` (${t.nicheTotal}/20)` : '';
      const now = t.unscored ? 'no signal' : `${t.latest.toFixed(2)}/4${nichePart}, ${t.stability}`;
      const targetTag = t.isTarget ? ' [TARGET]' : '';
      const weakNote = t.weakest ? ` | weakest: ${SIGNAL_LABELS[t.weakest.key] || t.weakest.key} (${t.weakest.value}/4)` : '';
      const staleNote = t.stale ? ` | last seen ${t.latestDate}` : '';
      const move = t.action ? ` → ${t.action}` : '';
      return `- ${t.label}${targetTag} [${t.cluster.label}]: ${now} | gap ${t.gap.toFixed(2)}${weakNote}${staleNote}${move}`;
    }).join('\n');
    const staleLines = staleLegacy.length
      ? `\n(Filtered stale/legacy non-target topics not seen recently: ${staleLegacy.map((t) => `${t.label} ${t.latest.toFixed(2)}/4 [${t.latestDate}]`).join('; ')}.)`
      : '';

    const suggestionLines = (state.model.suggestions || []).slice(0, 10)
      .map((s) => `- "${s.a.label}" ↔ "${s.b.label}" (${Math.round(s.score * 100)}% overlap)`)
      .join('\n');

    out.value = `Act as an executive positioning and LinkedIn content strategist. Below is diagnostic telemetry extracted from my LinkedIn "Inferred Credibility Scores.csv" file (${dateSpan}), reshaped into one row per measurement and merged so that renamed topics count once. I have stated a goal, a target level, and a focus.

### 1. My Current Profile Signals
- Notability tier: ${tier ? `${tier.latest} out of 4` : 'not available'}
${notabilityLines}

### 2. How My Topics Cluster (merged, 1–4 scale)
${clusterLines}

(${ambientCount} further Broad Category tags on the 1–4 scale exist at lower signal and are excluded here.)

### 3. My Strongest Current Topics (Anchors)
${anchorLines}

### 4. My Goal
- Where I want to go: ${goal.role || 'Target leadership role'}
- Target expertise: ${goal.topics.join(', ') || 'not specified'}
- Target credibility level: ${goal.level.toFixed(1)} / 4
- Primary focus: ${goal.focus}

### 5. Largest Gaps, Ranked
${gapLines}${staleLines}
${suggestionLines ? `\n### 6. Possible Unmerged Labels to Review\n${suggestionLines}\n` : ''}
### ${suggestionLines ? '7' : '6'}. Your Task
Treat these as directional signals of how LinkedIn currently categorizes me, not as a grade. Provide:
1. Theme audit: which clusters and anchor topics are carrying my profile, and which are dead weight or legacy anchors I should stop feeding.
2. Rename and merge review: any remaining topic labels that describe the same idea and should be consolidated in my headline and About copy.
3. Signal audit: where my profile anchors me to legacy topics or declining Notability signals instead of my target positioning.
4. Profile realignment: specific rewrites for my headline and About section that reinforce my target vocabulary without buzzwords.
5. 30-day evidence plan: four concrete post angles mapped to the specific weakest signal each gap has, executable around a busy schedule.`;
  }

  function updateHeadlineCounter() {
    const input = document.getElementById('headline-draft-input');
    const counter = document.getElementById('headline-char-count');
    if (!input || !counter) return;
    const len = input.value.length;
    counter.textContent = `${len} / 220 chars${len > 220 ? ' (trim for LinkedIn)' : ''}`;
  }

  function renderProfileDraft(view) {
    const headlineEl = document.getElementById('headline-draft-input');
    const aboutEl = document.getElementById('about-draft-input');
    if (!headlineEl || !aboutEl) return;

    const role = (goal.role || 'Design & Product Leader').split('(')[0].trim();
    const topAnchors = view.all
      .filter((t) => !t.unscored && t.kind === 'profile')
      .sort((a, b) => (b.stability === 'established' ? 1 : 0) - (a.stability === 'established' ? 1 : 0) || b.latest - a.latest)
      .slice(0, 2)
      .map((t) => t.label);
    const focusTopics = goal.topics.length ? goal.topics.slice(0, 3) : topAnchors;

    const headline = `${role} | ${focusTopics.join(' · ')}`.slice(0, 220);
    const anchorLine = topAnchors.length
      ? `My strongest track record is in ${topAnchors.join(' and ')}.`
      : 'My work bridges product craft, systems thinking, and practical execution.';
    const bullets = (goal.topics.length ? goal.topics : topAnchors)
      .slice(0, 4)
      .map((t) => `* ${t}`)
      .join('\n');

    const about = [
      `I help teams turn complex problems into clear products and workflows as a ${role}.`,
      '',
      `${anchorLine} Right now I'm focused on connecting that foundation to ${focusTopics.join(', ')}—with an emphasis on real decisions, honest tradeoffs, and measurable outcomes.`,
      '',
      'Core areas I focus on:',
      bullets || '* Product & UX Leadership',
      '',
      `Open to conversations around ${role} opportunities, advisory/speaking, and collaborative projects.`
    ].join('\n');

    headlineEl.value = headline;
    aboutEl.value = about;
    updateHeadlineCounter();
  }

  function renderAll() {
    if (!state.model) return;
    state.view = applyGoal(state.model, goal);

    renderKpis(state.view, state.model);
    renderClusters(state.view);
    renderNotability(state.model);
    renderActions(state.view);
    renderDuplicates(state.model);
    renderStaleTopics(state.model);
    renderProfileDraft(state.view);
    renderPositioningPrompt(state.view);
    renderSharePreview();

    state.pillars = renderPillars(state.view);
    updateEvaluatorPrompt({ targetRole: goal.role || 'your target role', pillars: state.pillars });
  }

  function rebuild() {
    state.model = buildModel(state.records);
    renderAll();
  }

  function readGoal() {
    goal.role = document.getElementById('target-role-input')?.value.trim() || '';
    goal.topics = (document.getElementById('target-topics-input')?.value || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const focusEl = document.querySelector('input[name="primary-focus"]:checked');
    goal.focus = focusEl && focusEl.dataset.focus ? focusEl.dataset.focus : 'pivot';

    const levelEl = document.getElementById('target-level-select');
    goal.level = levelEl ? Number(levelEl.value) || 3.5 : 3.5;
  }

  function refresh() {
    readGoal();
    renderAll();
  }

  function renderScorecard() {
    const container = document.getElementById('scorecard-dimensions');
    if (!container) return;
    container.innerHTML = DIMENSIONS.map((dim) => {
      const current = dimensionScores[dim.id];
      const buttons = [1, 2, 3, 4, 5].map((val) => `
        <button
          type="button"
          class="score-btn ${current === val ? 'is-selected' : ''}"
          data-analytics="score_rate"
          data-dim="${dim.id}"
          data-val="${val}"
          aria-label="Rate ${dim.name} ${val} out of 5"
          aria-pressed="${current === val}"
        >${val}</button>
      `).join('');

      return `
        <div class="scorecard-item">
          <div class="scorecard-item__top">
            <strong class="scorecard-item__name">${dim.name}</strong>
            <div class="score-pills" role="group" aria-label="Rate ${dim.name} from 1 to 5">${buttons}</div>
          </div>
          <span class="scorecard-item__hint">${dim.hint}</span>
        </div>
      `;
    }).join('');

    const total = Object.values(dimensionScores).reduce((sum, v) => sum + v, 0);
    const verdictScoreEl = document.getElementById('verdict-score');
    const verdictBadgeEl = document.getElementById('verdict-badge');
    const verdictGuidanceEl = document.getElementById('verdict-guidance');
    if (!verdictScoreEl || !verdictBadgeEl || !verdictGuidanceEl) return;

    if (total >= 25) {
      verdictScoreEl.textContent = `${total} / 30 — SHIP NOW`;
      verdictBadgeEl.textContent = 'Cornerstone Signal';
      verdictGuidanceEl.textContent = 'High proof, a unique intersection, and strong 9–5 sustainability. Ship this next.';
    } else if (total >= 19) {
      verdictScoreEl.textContent = `${total} / 30 — SHAPE & SHARPEN`;
      verdictBadgeEl.textContent = 'Strong Core';
      verdictGuidanceEl.textContent = 'Strong core, but needs a sharper receipt or clearer takeaway before shipping.';
    } else if (total >= 13) {
      verdictScoreEl.textContent = `${total} / 30 — PARK IN IDEA BANK`;
      verdictBadgeEl.textContent = 'Raw Material';
      verdictGuidanceEl.textContent = 'Keep as raw material or a comment on someone else’s thread.';
    } else {
      verdictScoreEl.textContent = `${total} / 30 — DROP / ARCHIVE`;
      verdictBadgeEl.textContent = 'Protect Focus';
      verdictGuidanceEl.textContent = 'Too generic or off-pillar. Skip it to protect your energy.';
    }
  }

  function updateEvaluatorPrompt({ targetRole, pillars }) {
    const out = document.getElementById('evaluator-prompt-output');
    if (!out) return;
    const rawIdea = document.getElementById('raw-idea-input')?.value.trim() || '[Insert your raw idea or draft hook]';
    const total = Object.values(dimensionScores).reduce((sum, v) => sum + v, 0);
    const selfRatings = DIMENSIONS.map((d) => `- ${d.name}: ${dimensionScores[d.id]}/5`).join('\n');
    const pillarLines = (pillars || []).map((p, idx) => `${idx + 1}. ${p.title}: ${p.desc}`).join('\n');

    out.value = `### Context & Objective
You are acting as a strategic editorial coach for (${targetRole}) building authority alongside a demanding schedule.
Evaluate the raw post idea below before I invest time writing it. Filter for lived-in proof, unfair advantage, 9–5 sustainability, and real utility.

### My Content Pillars
${pillarLines}

### Raw Idea / Draft Hook
"${rawIdea}"

### My Initial Self-Rating (${total}/30)
${selfRatings}

### Instructions
1. Score the idea across the 6-Dimension Rubric (1–5 per dimension, 30 points max).
2. Give a 1–2 sentence rationale for each score.
3. Assign a Verdict: 25–30 SHIP NOW | 19–24 SHAPE & SHARPEN | 13–18 PARK | 6–12 DROP.
4. Offer one concrete sharpening move to ground it in a specific receipt or bridge two pillars.`;
  }

  function loadCsv(text, label) {
    const statusEl = document.getElementById('dataset-status');
    const parsed = parseCsvToRecords(text);
    if (!parsed) {
      if (statusEl) statusEl.textContent = 'Error: no Notability or Knowledge rows found';
      return;
    }

    state.records = parsed.records;
    state.manualMerges = new Map();
    state.manualMergeHistory = [];
    state.ignoredPairs = new Set();
    state.unStaled = new Set();
    state.swappedPairs = new Set();
    state.showAll = false;

    if (statusEl) statusEl.textContent = `Loaded: ${label} · ${parsed.format} format`;
    rebuild();
  }

  async function loadSampleDataset() {
    try {
      const res = await fetch(SAMPLE_CSV_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const csvText = await res.text();
      loadCsv(csvText, SAMPLE_CSV_LABEL);
    } catch (err) {
      loadCsv(FALLBACK_SAMPLE_CSV, SAMPLE_CSV_LABEL);
    }
  }

  const dropzone = document.getElementById('csv-dropzone');
  const fileInput = document.getElementById('csv-file-input');

  dropzone?.addEventListener('click', () => fileInput?.click());
  dropzone?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput?.click();
    }
  });
  dropzone?.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('is-dragover');
  });
  dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
  dropzone?.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('is-dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => loadCsv(ev.target.result, file.name);
      reader.readAsText(file);
    }
  });

  fileInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => loadCsv(ev.target.result, file.name);
      reader.readAsText(file);
    }
  });

  document.getElementById('load-sample-btn')?.addEventListener('click', loadSampleDataset);

  const togglePasteBtn = document.getElementById('toggle-paste-btn');
  const pasteDrawer = document.getElementById('paste-drawer');
  togglePasteBtn?.addEventListener('click', () => {
    if (!pasteDrawer) return;
    const isHidden = pasteDrawer.hasAttribute('hidden');
    if (isHidden) {
      pasteDrawer.removeAttribute('hidden');
      togglePasteBtn.setAttribute('aria-expanded', 'true');
    } else {
      pasteDrawer.setAttribute('hidden', '');
      togglePasteBtn.setAttribute('aria-expanded', 'false');
    }
  });

  document.getElementById('parse-pasted-btn')?.addEventListener('click', () => {
    const raw = document.getElementById('raw-csv-textarea')?.value || '';
    if (raw.trim()) loadCsv(raw, 'Pasted CSV Data');
  });

  const sortPriorityBtn = document.getElementById('sort-priority-btn');
  const sortScoreBtn = document.getElementById('sort-score-btn');
  const showAllBtn = document.getElementById('show-all-btn');

  function setSortMode(mode) {
    state.sort = mode;
    sortPriorityBtn?.setAttribute('aria-pressed', String(mode === 'priority'));
    sortScoreBtn?.setAttribute('aria-pressed', String(mode === 'score'));
    if (state.view) renderActions(state.view);
  }

  sortPriorityBtn?.addEventListener('click', () => setSortMode('priority'));
  sortScoreBtn?.addEventListener('click', () => setSortMode('score'));

  showAllBtn?.addEventListener('click', () => {
    state.showAll = !state.showAll;
    showAllBtn.setAttribute('aria-pressed', String(state.showAll));
    showAllBtn.textContent = state.showAll ? 'Show top 10 only' : 'Show all topics';
    if (state.view) renderActions(state.view);
  });

  document.getElementById('dup-report')?.addEventListener('click', (e) => {
    const mergeAllBtn = e.target.closest('.merge-all-btn');
    if (mergeAllBtn && state.model) {
      const pairKeyOf = (a, b) => (a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`);
      const suggestions = state.model.suggestions.filter((s) => !state.ignoredPairs.has(pairKeyOf(s.a, s.b)));
      const resolveKeep = (id) => {
        let cur = id;
        const seen = new Set();
        while (state.manualMerges.has(cur) && !seen.has(cur)) {
          seen.add(cur);
          cur = state.manualMerges.get(cur);
        }
        return cur;
      };
      const froms = [];
      for (const s of suggestions) {
        const nat = s.a.snapshots >= s.b.snapshots ? s.a : s.b;
        const keepRaw = state.swappedPairs.has(pairKeyOf(s.a, s.b)) ? (nat === s.a ? s.b : s.a) : nat;
        const dropRaw = keepRaw === s.a ? s.b : s.a;
        const keepId = resolveKeep(keepRaw.id);
        const dropId = resolveKeep(dropRaw.id);
        if (keepId !== dropId && !state.manualMerges.has(dropId)) {
          state.manualMerges.set(dropId, keepId);
          froms.push(dropId);
        }
      }
      if (froms.length) state.manualMergeHistory.push({ froms, bulk: true, label: 'all recommendations' });
      rebuild();
      return;
    }

    const swapBtn = e.target.closest('.swap-pair-btn');
    if (swapBtn && state.model) {
      const k = swapBtn.dataset.pair;
      if (state.swappedPairs.has(k)) state.swappedPairs.delete(k);
      else state.swappedPairs.add(k);
      renderDuplicates(state.model);
      return;
    }

    const moreBtn = e.target.closest('.toggle-more-btn');
    if (moreBtn && state.model) {
      if (moreBtn.dataset.target === 'dup') state.dupExpanded = !state.dupExpanded;
      renderDuplicates(state.model);
      return;
    }

    const undoBtn = e.target.closest('.undo-merge-btn');
    if (undoBtn) {
      const entry = state.manualMergeHistory.splice(Number(undoBtn.dataset.index), 1)[0];
      if (entry) {
        entry.froms.forEach((f) => state.manualMerges.delete(f));
        rebuild();
      }
      return;
    }

    const ignoreBtn = e.target.closest('.ignore-pair-btn');
    if (ignoreBtn && ignoreBtn.dataset.pair && state.model) {
      state.ignoredPairs.add(ignoreBtn.dataset.pair);
      renderDuplicates(state.model);
      return;
    }

    const btn = e.target.closest('.merge-btn');
    if (!btn) return;
    const parts = (btn.dataset.merge || '').split('|');
    if (parts.length !== 2) return;
    state.manualMerges.set(parts[0], parts[1]);
    state.manualMergeHistory.push({ froms: [parts[0]], label: btn.dataset.label || `${parts[0]} → ${parts[1]}` });
    rebuild();
  });

  document.getElementById('stale-topics-report')?.addEventListener('click', (e) => {
    if (e.target.closest('.toggle-more-btn') && state.model) {
      state.staleExpanded = !state.staleExpanded;
      renderStaleTopics(state.model);
      return;
    }
    const unStaleBtn = e.target.closest('.un-stale-btn');
    if (unStaleBtn && unStaleBtn.dataset.topicId) {
      state.unStaled.add(unStaleBtn.dataset.topicId);
      rebuild();
      return;
    }
    const resetBtn = e.target.closest('.reset-unstaled-btn');
    if (resetBtn) {
      if (resetBtn.dataset.topicId) state.unStaled.delete(resetBtn.dataset.topicId);
      else state.unStaled.clear();
      rebuild();
    }
  });

  document.getElementById('recommend-topics-btn')?.addEventListener('click', () => {
    if (!state.model) return;
    const pool = (state.model.topics || []).filter((t) => t.kind === 'profile' && !t.stale);
    const picks = [...pool]
      .sort((a, b) => b.latest - a.latest || b.snapshots - a.snapshots)
      .slice(0, 5)
      .map((t) => t.label);
    const input = document.getElementById('target-topics-input');
    if (picks.length && input) {
      input.value = picks.join(', ');
      refresh();
    }
  });

  document.getElementById('target-role-input')?.addEventListener('input', refresh);
  document.getElementById('target-topics-input')?.addEventListener('input', refresh);
  document.getElementById('target-level-select')?.addEventListener('change', refresh);
  document.querySelectorAll('input[name="primary-focus"]').forEach((r) => {
    r.addEventListener('change', refresh);
  });

  document.getElementById('scorecard-dimensions')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.score-btn');
    if (!btn) return;
    dimensionScores[btn.dataset.dim] = Number(btn.dataset.val);
    renderScorecard();
    updateEvaluatorPrompt({ targetRole: goal.role || 'your target role', pillars: state.pillars || [] });
  });

  document.getElementById('raw-idea-input')?.addEventListener('input', () => {
    updateEvaluatorPrompt({ targetRole: goal.role || 'your target role', pillars: state.pillars || [] });
  });

  function wireCopyButton(btnId, textareaId, defaultLabel, statusEl) {
    const btn = document.getElementById(btnId);
    const ta = document.getElementById(textareaId);
    if (!btn || !ta) return;

    function announceCopied() {
      btn.textContent = 'Copied!';
      if (statusEl) statusEl.textContent = `${defaultLabel.replace(/^Copy /, '')} copied to clipboard.`;
      setTimeout(() => {
        btn.textContent = defaultLabel;
        if (statusEl) statusEl.textContent = '';
      }, 2000);
    }

    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(ta.value);
        announceCopied();
      } catch (err) {
        ta.select();
        document.execCommand('copy');
        announceCopied();
      }
    });
  }

  function toScale20(topic) {
    if (topic.nicheTotal != null) return Math.round(topic.nicheTotal);
    return Math.round(5 + ((topic.latest - 1) / 3) * 15);
  }

  function renderSharePreview() {
    if (!state.model || !state.view) return;
    const canvas = document.getElementById('share-preview-canvas');
    if (!canvas) return;
    const W = 1600;
    const H = 1040;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const roundRect = (x, y, w, h, r, fill, stroke) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
    };

    const fitText = (text, maxW) => {
      if (ctx.measureText(text).width <= maxW) return text;
      let out = text;
      while (ctx.measureText(out).width > maxW && out.length > 4) {
        out = out.slice(0, -1);
      }
      return out.trimEnd() + '…';
    };

    const outerGrad = ctx.createLinearGradient(0, 0, W, H);
    outerGrad.addColorStop(0, '#2ee6d6');
    outerGrad.addColorStop(0.52, '#3b82f6');
    outerGrad.addColorStop(1, '#ff7b72');
    roundRect(0, 0, W, H, 44, outerGrad, null);

    const framePad = 26;
    const innerX = framePad;
    const innerY = framePad;
    const innerW = W - framePad * 2;
    const innerH = H - framePad * 2;
    const innerGrad = ctx.createLinearGradient(innerX, innerY, innerX + innerW, innerY + innerH);
    innerGrad.addColorStop(0, '#121b2d');
    innerGrad.addColorStop(1, '#0b101d');
    roundRect(innerX, innerY, innerW, innerH, 32, innerGrad, 'rgba(255, 255, 255, 0.14)');

    const padX = 88;
    const contentW = innerW - padX * 2;
    let y = 96;

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 22px Inter, system-ui, sans-serif';
    const dates = state.model.dates || [];
    const span = dates.length > 1 ? `${dates[0]} → ${dates[dates.length - 1]}` : (dates[0] || 'Snapshot');
    ctx.fillText(`LINKEDIN CREDIBILITY SNAPSHOT · ${span}`, padX, y);

    y += 58;
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 56px Poppins, Inter, system-ui, sans-serif';
    ctx.fillText('What LinkedIn Thinks I Know', padX, y);

    const tier = state.model.profile.find((p) => p.signal === 'tier');
    const niches = state.view.all
      .filter((t) => !t.unscored && t.kind === 'profile')
      .sort((a, b) => b.latest - a.latest || b.snapshots - a.snapshots);
    const topNiche = niches[0];
    const broad = state.view.all
      .filter((t) => !t.unscored && t.kind === 'ambient')
      .sort((a, b) => b.latest - a.latest || b.snapshots - a.snapshots);
    const topBroad = broad[0];

    const topNicheScore20 = topNiche ? toScale20(topNiche) : null;
    const kpis = [
      {
        label: 'NOTABILITY TIER',
        val: tier ? `${tier.latest} / 4` : '—',
        sub: tier && tier.delta > 0 ? `Up +${tier.delta} since ${tier.firstDate}` : '10 signals rolled up'
      },
      {
        label: 'TOP NICHE EXPERTISE',
        val: topNicheScore20 != null ? `${topNicheScore20} / 20` : '—',
        sub: topNiche ? `${topNiche.label} (${topNiche.latest.toFixed(2)}/4)` : 'No niche scored'
      },
      {
        label: 'TOP BROAD CATEGORY (1–4)',
        val: topBroad ? `${topBroad.latest.toFixed(2)} / 4` : `${niches.length} niche`,
        sub: topBroad ? topBroad.label : `${broad.length} broad tags`
      }
    ];

    y += 52;
    const kpiGap = 32;
    const kpiW = (contentW - kpiGap * 2) / 3;
    kpis.forEach((k, idx) => {
      const x = padX + idx * (kpiW + kpiGap);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 18px Inter, system-ui, sans-serif';
      ctx.fillText(k.label, x, y);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 48px Poppins, Inter, system-ui, sans-serif';
      ctx.fillText(k.val, x, y + 54);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 21px Inter, system-ui, sans-serif';
      ctx.fillText(fitText(k.sub, kpiW), x, y + 88);
    });

    y += 118;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(padX + contentW, y);
    ctx.stroke();

    y += 44;
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 28px Poppins, Inter, system-ui, sans-serif';
    ctx.fillText('Top Areas of Expertise', padX, y);

    const topFour = niches.slice(0, 4);
    const barW = 240;
    const scoreColX = padX + contentW - 110;
    const barX = scoreColX - barW - 28;
    const labelMaxW = barX - (padX + 54) - 24;

    topFour.forEach((t, i) => {
      const rowY = y + 48 + i * 56;
      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 24px ui-monospace, monospace';
      ctx.fillText(String(i + 1).padStart(2, '0'), padX, rowY);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 26px Inter, system-ui, sans-serif';
      ctx.fillText(fitText(t.label, labelMaxW), padX + 54, rowY);

      const score20 = toScale20(t);
      const ratio = Math.max(0, Math.min(1, score20 / 20));
      roundRect(barX, rowY - 19, barW, 18, 9, 'rgba(255, 255, 255, 0.14)', null);
      if (ratio > 0) {
        const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
        barGrad.addColorStop(0, '#2ee6d6');
        barGrad.addColorStop(1, '#38bdf8');
        roundRect(barX, rowY - 19, Math.max(18, barW * ratio), 18, 9, barGrad, null);
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 26px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${score20}/20`, padX + contentW, rowY);
      ctx.textAlign = 'left';
    });

    const afterExpertiseY = y + 48 + topFour.length * 56 + 10;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, afterExpertiseY);
    ctx.lineTo(padX + contentW, afterExpertiseY);
    ctx.stroke();

    const sigHeadingY = afterExpertiseY + 44;
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 28px Poppins, Inter, system-ui, sans-serif';
    ctx.fillText('Top Notability Signals', padX, sigHeadingY);

    const sigs = state.model.profile
      .filter((p) => p.signal !== 'tier' && p.signal !== 'aggregated')
      .sort((a, b) => b.latest - a.latest)
      .slice(0, 4);

    const colGap = 72;
    const sigColW = (contentW - colGap) / 2;
    sigs.forEach((s, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = padX + col * (sigColW + colGap);
      const sy = sigHeadingY + 48 + row * 50;

      ctx.fillStyle = '#f1f5f9';
      ctx.font = '600 25px Inter, system-ui, sans-serif';
      ctx.fillText(s.label, x, sy);

      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 25px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${s.latest} / ${s.max}`, x + sigColW, sy);
      ctx.textAlign = 'left';
    });

    const footerY = innerY + innerH - 38;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 22px Inter, system-ui, sans-serif';
    ctx.fillText('100% Private · Browser-Only', padX, footerY);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 22px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('linkedin.carriemdesigns.com', padX + contentW, footerY);
    ctx.textAlign = 'left';

    const topNames = broad.slice(0, 3).map((t) => t.label).join(', ');
    const shareLines = [
      '@LinkedIn is quietly scoring what you’re credible for — and you can download the receipts.',
      '',
      'I pulled my raw "Inferred Credibility Scores.csv" from my data archive and ran it through a free, 100% private browser decoder:',
      '',
      `→ Notability Tier: ${tier ? `${tier.latest} / 4` : '—'} (pulled from 10 on- & off-platform signals)`,
      `→ #1 Expertise: ${topNiche ? `${topNiche.label} (${topNicheScore20}/20)` : '—'}`,
      topNames ? `→ Known for: ${topNames}` : null,
      '',
      'See what LinkedIn thinks you know vs. what you WANT to be known for.',
      '',
      'Curious what yours says? Drop your most surprising topic below 👇',
      '',
      'Built privately in-browser (zero data leaves your device) by @Carrie Mah (https://linkedin.com/in/carriemah), founder of @Carrie M Designs (https://carriemdesigns.com?utm_source=carriemdesigns).',
      '',
      'Try yours today:',
      'https://carriemdesigns.com/projects/project-linkedin-credibility/linkedin-credibility-decoder.html?utm_source=carriemdesigns'
    ].filter((v) => v !== null);

    const previewTa = document.getElementById('share-post-preview');
    const postBtn = document.getElementById('open-linkedin-post-btn');
    if (previewTa) previewTa.value = shareLines.join('\n');
    if (postBtn && previewTa) {
      postBtn.href = `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(previewTa.value)}`;
    }
  }

  document.getElementById('share-post-preview')?.addEventListener('input', (e) => {
    const postBtn = document.getElementById('open-linkedin-post-btn');
    if (postBtn) {
      postBtn.href = `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(e.target.value)}`;
    }
  });

  document.getElementById('export-linkedin-btn')?.addEventListener('click', () => {
    const canvas = document.getElementById('share-preview-canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'linkedin-credibility-snapshot.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    const statusEl = document.getElementById('export-status');
    if (statusEl) statusEl.textContent = 'Downloaded linkedin-credibility-snapshot.png — attach it to your LinkedIn post and re-type all @tags (like @LinkedIn, @Carrie Mah and @Carrie M Designs) to trigger the live tags.';
  });

  const copyStatus = document.getElementById('copy-status');
  wireCopyButton('copy-share-post-btn', 'share-post-preview', 'Copy post text', copyStatus);
  wireCopyButton('copy-positioning-btn', 'positioning-prompt-output', 'Copy positioning prompt', copyStatus);
  wireCopyButton('copy-evaluator-btn', 'evaluator-prompt-output', 'Copy evaluator prompt', copyStatus);
  wireCopyButton('copy-headline-btn', 'headline-draft-input', 'Copy Headline', copyStatus);
  wireCopyButton('copy-about-btn', 'about-draft-input', 'Copy About', copyStatus);
  document.getElementById('headline-draft-input')?.addEventListener('input', updateHeadlineCounter);

  (function () {
    const links = [...document.querySelectorAll('.step-subnav__link')];
    const sections = links.map((l) => document.querySelector(l.getAttribute('href'))).filter(Boolean);
    const setActive = (id) => links.forEach((l) => {
      const on = l.getAttribute('href') === '#' + id;
      l.classList.toggle('is-active', on);
      if (on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
    });
    links.forEach((l) => l.addEventListener('click', () => setActive(l.getAttribute('href').slice(1))));
    const onScroll = () => {
      const y = window.scrollY + 160;
      let current = sections[0];
      for (const sec of sections) if (sec.offsetTop <= y) current = sec;
      if (current) setActive(current.id);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  })();

  renderScorecard();
  readGoal();
  loadSampleDataset();
})();