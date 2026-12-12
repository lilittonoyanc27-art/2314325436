import {
  PRIZE_LADDER_15,
  PRIZE_LADDER_10,
  PAST_TENSE_QUIZ,
  FOOTBALL_QUIZ,
  FOOTBALL_DIALOGUES,
  MATH_PROBLEMS,
} from './data.js';

// =========================================================
// LOCAL STORAGE PERSISTENCE
// =========================================================
const STORAGE_KEY = 'raz_millionaire_es_hy_v1';

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        bestPast: null,
        bestFootball: null,
        bestMath: {},
        solvedMath: [],
        readDialogues: [],
        soundOn: true,
      };
    }
    const parsed = JSON.parse(raw);
    return {
      bestPast: parsed.bestPast ?? null,
      bestFootball: parsed.bestFootball ?? null,
      bestMath: parsed.bestMath || {},
      solvedMath: Array.isArray(parsed.solvedMath) ? parsed.solvedMath : [],
      readDialogues: Array.isArray(parsed.readDialogues) ? parsed.readDialogues : [],
      soundOn: parsed.soundOn !== false,
    };
  } catch {
    return {
      bestPast: null,
      bestFootball: null,
      bestMath: {},
      solvedMath: [],
      readDialogues: [],
      soundOn: true,
    };
  }
}

function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

// =========================================================
// WEB AUDIO STUDIO SOUND ENGINE
// =========================================================
class StudioAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensureContext() {
    if (!this.enabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, duration, type = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  click() {
    this.playTone(540, 0.07, 'triangle', 0.05);
  }

  translate() {
    this.playTone(660, 0.09, 'sine', 0.05);
    this.playTone(880, 0.11, 'sine', 0.04, 0.05);
  }

  lockIn() {
    this.playTone(220, 0.24, 'triangle', 0.09);
    this.playTone(330, 0.28, 'sine', 0.07, 0.08);
  }

  correct() {
    this.playTone(523.25, 0.2, 'triangle', 0.09, 0);
    this.playTone(659.25, 0.22, 'triangle', 0.09, 0.09);
    this.playTone(783.99, 0.34, 'triangle', 0.1, 0.18);
    this.playTone(1046.5, 0.45, 'sine', 0.07, 0.28);
  }

  wrongSoft() {
    this.playTone(311.13, 0.26, 'sine', 0.08, 0);
    this.playTone(246.94, 0.34, 'sine', 0.08, 0.14);
  }

  lifeline() {
    this.playTone(587.33, 0.14, 'sine', 0.07, 0);
    this.playTone(880, 0.22, 'sine', 0.07, 0.08);
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.36, 'triangle', 0.08, idx * 0.1);
    });
  }
}

const sound = new StudioAudio();

// =========================================================
// SPANISH TEXT-TO-SPEECH HELPER
// =========================================================
function speakSpanish(text) {
  if (!('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const cleaned = text.replace(/___/g, '...');
    const utter = new SpeechSynthesisUtterance(cleaned);
    utter.lang = 'es-ES';
    utter.rate = 0.92;
    const voices = window.speechSynthesis.getVoices();
    const esVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('es'));
    if (esVoice) utter.voice = esVoice;
    window.speechSynthesis.speak(utter);
  } catch {
    // Graceful fallback if speech synthesis unavailable
  }
}

// =========================================================
// HTML ESCAPING & ICONS
// =========================================================
function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ICONS = {
  soundOn: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  soundOff: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`,
  speak: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`,
  translate: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>`,
  arrowRight: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
  arrowLeft: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`,
  check: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`,
  cross: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  trophy: `<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="#fde08d" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
  phone: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  audience: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  replay: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`,
};

// =========================================================
// APPLICATION STATE
// =========================================================
const state = {
  view: 'home', // 'home' | 'quiz' | 'results' | 'dialogues' | 'math'
  progress: loadProgress(),

  // Quiz session state
  quiz: null, // active quiz config
  ladder: PRIZE_LADDER_15,
  qIndex: 0,
  phase: 'answering', // 'answering' | 'locking' | 'revealed'
  selectedKey: null,
  showQuestionHy: false,
  revealedOptionHy: {}, // { A: true, ... }
  lifelines: {
    fifty: true,
    hint: true,
    audience: true,
  },
  eliminatedKeys: [],
  activeHint: false,
  showHintHy: false,
  audiencePoll: null,
  history: [], // [{ question, chosenKey, isCorrect, prizeEarned }]
  bank: 0,
  correctCount: 0,
  showMobileLadder: false,
  reviewHyMap: {},

  // Dialogues state
  activeDialogueId: 1,
  dialogueHyMap: {}, // { '1-0': true }
  dialogueShowAll: false,

  // Math state
  mathLevelFilter: 'all', // 'all' | 1 | 2 | 3
  mathHyMap: {}, // { 1: true }
  mathAnswerOpen: {}, // { 1: true }
  mathInputValues: {}, // { 1: '70' }
  mathFeedback: {}, // { 1: 'correct' | 'wrong' }
};

sound.enabled = state.progress.soundOn;

let lockTimer = null;

// =========================================================
// QUIZ ENGINE HELPERS
// =========================================================
function buildMathQuiz(level) {
  const qs = MATH_PROBLEMS.filter((p) => p.level === level).map((p, idx) => ({
    id: idx + 1,
    es: p.es,
    hy: p.hy,
    options: p.options,
    correct: p.correct,
    hintEs: p.hintEs,
    hintHy: p.hintHy,
  }));

  return {
    id: `math_${level}`,
    titleEs: `Problemas matemáticos · Nivel ${level}`,
    titleHy: `Մաթեմատիկական խնդիրներ · Մակարդակ ${level}`,
    subtitleEs: '10 problemas · Elige la respuesta correcta.',
    subtitleHy: '10 խնդիր · Ընտրի՛ր ճիշտ պատասխանը։',
    resultsTable: [
      { min: 9, max: 10, range: '9–10', es: 'Genio matemático', hy: 'Մաթեմատիկայի վարպետ' },
      { min: 7, max: 8, range: '7–8', es: 'Excelente cálculo', hy: 'Գերազանց հաշվարկ' },
      { min: 5, max: 6, range: '5–6', es: 'Buen resultado', hy: 'Լավ արդյունք' },
      { min: 0, max: 4, range: '0–4', es: 'Sigue practicando', hy: 'Շարունակիր մարզվել' },
    ],
    questions: qs,
  };
}

function startQuiz(quizId) {
  if (lockTimer) {
    clearTimeout(lockTimer);
    lockTimer = null;
  }

  let quizObj;
  let ladder;

  if (quizId === 'past') {
    quizObj = PAST_TENSE_QUIZ;
    ladder = PRIZE_LADDER_15;
  } else if (quizId === 'football') {
    quizObj = FOOTBALL_QUIZ;
    ladder = PRIZE_LADDER_15;
  } else if (quizId.startsWith('math_')) {
    const level = Number(quizId.split('_')[1]) || 1;
    quizObj = buildMathQuiz(level);
    ladder = PRIZE_LADDER_10;
  } else {
    return;
  }

  state.view = 'quiz';
  state.quiz = quizObj;
  state.ladder = ladder;
  state.qIndex = 0;
  state.phase = 'answering';
  state.selectedKey = null;
  state.showQuestionHy = false;
  state.revealedOptionHy = {};
  state.lifelines = { fifty: true, hint: true, audience: true };
  state.eliminatedKeys = [];
  state.activeHint = false;
  state.showHintHy = false;
  state.audiencePoll = null;
  state.history = [];
  state.bank = 0;
  state.correctCount = 0;
  state.showMobileLadder = false;
  state.reviewHyMap = {};

  sound.click();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function selectOption(optionKey) {
  if (state.view !== 'quiz' || state.phase !== 'answering') return;
  if (state.eliminatedKeys.includes(optionKey)) return;

  const q = state.quiz.questions[state.qIndex];
  state.selectedKey = optionKey;
  state.phase = 'locking';
  sound.lockIn();
  render();

  lockTimer = setTimeout(() => {
    lockTimer = null;
    const isCorrect = optionKey === q.correct;
    const stepInfo = state.ladder[state.qIndex];
    const earned = isCorrect ? stepInfo.amount : 0;

    state.phase = 'revealed';
    if (isCorrect) {
      state.correctCount += 1;
      state.bank = stepInfo.amount;
      sound.correct();
    } else {
      // IMPORTANT: Wrong answer NEVER ends the game! Raz continues playing.
      sound.wrongSoft();
    }

    state.history.push({
      question: q,
      chosenKey: optionKey,
      isCorrect,
      prizeEarned: earned,
      stepAmount: stepInfo.amount,
    });

    render();
  }, 420);
}

function nextQuestion() {
  if (state.view !== 'quiz' || state.phase !== 'revealed') return;

  if (state.qIndex + 1 < state.quiz.questions.length) {
    state.qIndex += 1;
    state.phase = 'answering';
    state.selectedKey = null;
    state.showQuestionHy = false;
    state.revealedOptionHy = {};
    state.eliminatedKeys = [];
    state.activeHint = false;
    state.showHintHy = false;
    state.audiencePoll = null;
    sound.click();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    finishQuiz();
  }
}

function finishQuiz() {
  const id = state.quiz.id;
  const score = state.correctCount;

  if (id === 'past') {
    if (state.progress.bestPast === null || score > state.progress.bestPast) {
      state.progress.bestPast = score;
    }
  } else if (id === 'football') {
    if (state.progress.bestFootball === null || score > state.progress.bestFootball) {
      state.progress.bestFootball = score;
    }
  } else if (id.startsWith('math_')) {
    const prev = state.progress.bestMath[id];
    if (prev === undefined || score > prev) {
      state.progress.bestMath[id] = score;
    }
  }
  saveProgress(state.progress);

  state.view = 'results';
  sound.victory();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function useFiftyFifty() {
  if (state.phase !== 'answering' || !state.lifelines.fifty) return;
  const q = state.quiz.questions[state.qIndex];
  const wrongKeys = q.options.map((o) => o.key).filter((k) => k !== q.correct);
  // Deterministic-feeling shuffle
  for (let i = wrongKeys.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [wrongKeys[i], wrongKeys[j]] = [wrongKeys[j], wrongKeys[i]];
  }
  state.eliminatedKeys = wrongKeys.slice(0, 2);
  state.lifelines.fifty = false;
  sound.lifeline();
  render();
}

function useHintLifeline() {
  if (state.phase !== 'answering' || !state.lifelines.hint) return;
  state.lifelines.hint = false;
  state.activeHint = true;
  state.showHintHy = false;
  sound.lifeline();
  render();
}

function useAudienceLifeline() {
  if (state.phase !== 'answering' || !state.lifelines.audience) return;
  const q = state.quiz.questions[state.qIndex];
  const activeKeys = q.options
    .map((o) => o.key)
    .filter((k) => !state.eliminatedKeys.includes(k));

  const poll = {};
  const correctPct = 58 + Math.floor(Math.random() * 18); // 58–75%
  let remaining = 100 - correctPct;
  const others = activeKeys.filter((k) => k !== q.correct);

  q.options.forEach((o) => {
    poll[o.key] = 0;
  });
  poll[q.correct] = correctPct;

  others.forEach((k, idx) => {
    if (idx === others.length - 1) {
      poll[k] = remaining;
    } else {
      const share = Math.floor(Math.random() * Math.max(1, remaining - (others.length - 1 - idx)));
      poll[k] = share;
      remaining -= share;
    }
  });

  state.lifelines.audience = false;
  state.audiencePoll = poll;
  sound.lifeline();
  render();
}

function getResultTier(quiz, score) {
  const table = quiz.resultsTable || [];
  return table.find((r) => score >= r.min && score <= r.max) || table[table.length - 1];
}

function formatMoney(num) {
  return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

// =========================================================
// RENDER: TOP BAR (STRICT 3-ZONE CONTRACT)
// =========================================================
function renderHeader() {
  const activeTab =
    state.view === 'quiz' || state.view === 'results'
      ? state.quiz?.id === 'past'
        ? 'past'
        : state.quiz?.id === 'football'
          ? 'football'
          : 'math'
      : state.view;

  const navItem = (id, label, actionAttr) => {
    const isActive = activeTab === id;
    return `
      <button
        type="button"
        ${actionAttr}
        class="text-sm font-semibold whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors cursor-pointer ${
          isActive
            ? 'text-amber-300 border-amber-400'
            : 'text-slate-300 border-transparent hover:text-white hover:border-blue-400/60'
        }"
      >
        ${label}
      </button>
    `;
  };

  return `
    <header class="sticky top-0 z-30 border-b border-blue-400/20 bg-[#04091d]/90 backdrop-blur-md">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <!-- Zone 1: Single-line Brand Wordmark -->
        <button
          type="button"
          data-action="go-home"
          class="font-display text-base sm:text-lg font-bold tracking-wide gold-text whitespace-nowrap shrink-0 cursor-pointer text-left"
        >
          Millonario · Raz
        </button>

        <!-- Zone 2: Concise single-line navigation links -->
        <nav class="hidden md:flex items-center gap-6" aria-label="Secciones del juego">
          ${navItem('past', 'Pasado', 'data-action="start-quiz" data-quiz="past"')}
          ${navItem('football', 'Fútbol', 'data-action="start-quiz" data-quiz="football"')}
          ${navItem('dialogues', 'Diálogos', 'data-action="go-dialogues"')}
          ${navItem('math', 'Matemáticas', 'data-action="go-math"')}
        </nav>

        <!-- Zone 3: Single primary action (Sound Toggle) -->
        <div class="flex items-center shrink-0">
          <button
            type="button"
            data-action="toggle-sound"
            class="btn-studio text-xs sm:text-sm py-2 px-3.5 whitespace-nowrap shrink-0"
            aria-pressed="${state.progress.soundOn}"
          >
            ${state.progress.soundOn ? ICONS.soundOn : ICONS.soundOff}
            <span>${state.progress.soundOn ? 'Sonido ON' : 'Sonido OFF'}</span>
          </button>
        </div>
      </div>

      <!-- Compact mobile navigation strip -->
      <div class="md:hidden border-t border-blue-400/15 px-3 py-2 flex items-center justify-between gap-2 overflow-x-auto">
        ${navItem('past', 'Pasado', 'data-action="start-quiz" data-quiz="past"')}
        ${navItem('football', 'Fútbol', 'data-action="start-quiz" data-quiz="football"')}
        ${navItem('dialogues', 'Diálogos', 'data-action="go-dialogues"')}
        ${navItem('math', 'Matemáticas', 'data-action="go-math"')}
      </div>
    </header>
  `;
}

// =========================================================
// RENDER: HOME / TV STUDIO LOBBY
// =========================================================
function renderHome() {
  const bestPast = state.progress.bestPast !== null ? `${state.progress.bestPast} / 15` : 'Sin jugar aún';
  const bestFootball = state.progress.bestFootball !== null ? `${state.progress.bestFootball} / 15` : 'Sin jugar aún';
  const readCount = state.progress.readDialogues.length;
  const solvedCount = state.progress.solvedMath.length;

  return `
    <main class="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <!-- Studio Centerpiece Hero -->
      <section class="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
        <div class="millionaire-emblem mx-auto mb-6" aria-hidden="true">
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
            <circle cx="32" cy="32" r="28" stroke="#F5B942" stroke-width="1.6" stroke-dasharray="4 3" />
            <polygon points="32,8 40,24 56,32 40,40 32,56 24,40 8,32 24,24" fill="rgba(245,185,66,0.18)" stroke="#FDE08D" stroke-width="1.8"/>
            <text x="32" y="38" text-anchor="middle" fill="#FFFBEB" font-family="Cinzel, Georgia, serif" font-weight="800" font-size="19">R</text>
          </svg>
        </div>

        <h1 class="font-display text-3xl sm:text-5xl font-bold gold-text leading-tight tracking-tight" style="text-wrap: balance;">
          ¿Quién quiere ser millonario? Raz
        </h1>

        <p class="mt-3 text-base sm:text-lg text-blue-100/90 font-medium">
          Edición especial de español <span class="text-amber-400/75 mx-1.5" aria-hidden="true">·</span> Traducción al armenio al hacer clic
        </p>

        <p class="mt-4 text-sm sm:text-base text-slate-300/90 leading-relaxed max-w-2xl mx-auto">
          Haz clic en cualquier texto en español para abrir su traducción al armenio. Aunque falles una respuesta, el juego continúa hasta el final.
        </p>
      </section>

      <!-- 4 Main Studio Modules (2x2 Grid) -->
      <section class="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch" aria-label="Secciones del juego">
        <!-- Module 1: Past Tense Quiz -->
        <article class="studio-card studio-card-hover p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div class="text-xs font-medium text-amber-300/90 tracking-wide mb-2">
              Parte 1 <span class="mx-1.5 text-blue-300/50">·</span> 15 preguntas <span class="mx-1.5 text-blue-300/50">·</span> Récord: <span class="tabular-nums text-white">${esc(bestPast)}</span>
            </div>
            <h2 class="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
              Quiz: Los tiempos del pasado
            </h2>
            <p class="mt-3 text-sm text-slate-300 leading-relaxed">
              Pretérito Indefinido, Imperfecto, Perfecto y Pluscuamperfecto. Escalera completa hasta 1 000 000 con 3 comodines.
            </p>
          </div>
          <div class="mt-6 pt-4 border-t border-blue-400/15 flex items-center justify-between gap-4">
            <span class="text-xs text-slate-400">Elige la respuesta correcta</span>
            <button type="button" data-action="start-quiz" data-quiz="past" class="btn-gold text-sm py-2.5 px-5">
              <span>Jugar</span>
              ${ICONS.arrowRight}
            </button>
          </div>
        </article>

        <!-- Module 2: Football Quiz -->
        <article class="studio-card studio-card-hover p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div class="text-xs font-medium text-amber-300/90 tracking-wide mb-2">
              Parte 2 <span class="mx-1.5 text-blue-300/50">·</span> 15 preguntas <span class="mx-1.5 text-blue-300/50">·</span> Récord: <span class="tabular-nums text-white">${esc(bestFootball)}</span>
            </div>
            <h2 class="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
              Quiz de fútbol
            </h2>
            <p class="mt-3 text-sm text-slate-300 leading-relaxed">
              15 preguntas sobre fútbol, mundiales, reglas y leyendas. Al final descubrirás tu nivel: de Principiante a Campeón.
            </p>
          </div>
          <div class="mt-6 pt-4 border-t border-blue-400/15 flex items-center justify-between gap-4">
            <span class="text-xs text-slate-400">Traducción de preguntas y opciones</span>
            <button type="button" data-action="start-quiz" data-quiz="football" class="btn-gold text-sm py-2.5 px-5">
              <span>Jugar</span>
              ${ICONS.arrowRight}
            </button>
          </div>
        </article>

        <!-- Module 3: Football Dialogues -->
        <article class="studio-card studio-card-hover p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div class="text-xs font-medium text-blue-300 tracking-wide mb-2">
              Sección 3 <span class="mx-1.5 text-blue-300/50">·</span> 6 diálogos <span class="mx-1.5 text-blue-300/50">·</span> Practicados: <span class="tabular-nums text-white">${readCount} / 6</span>
            </div>
            <h2 class="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
              Diálogos de fútbol
            </h2>
            <p class="mt-3 text-sm text-slate-300 leading-relaxed">
              6 diálogos reales: antes del partido, después del partido, entrenamiento, entrevista, compañeros y Razmik como capitán.
            </p>
          </div>
          <div class="mt-6 pt-4 border-t border-blue-400/15 flex items-center justify-between gap-4">
            <span class="text-xs text-slate-400">Clic en cada frase → armenio + audio</span>
            <button type="button" data-action="go-dialogues" class="btn-studio text-sm py-2.5 px-5">
              <span>Abrir</span>
              ${ICONS.arrowRight}
            </button>
          </div>
        </article>

        <!-- Module 4: Math Problems -->
        <article class="studio-card studio-card-hover p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div class="text-xs font-medium text-blue-300 tracking-wide mb-2">
              Sección 4 <span class="mx-1.5 text-blue-300/50">·</span> 30 problemas · 3 niveles <span class="mx-1.5 text-blue-300/50">·</span> Resueltos: <span class="tabular-nums text-white">${solvedCount} / 30</span>
            </div>
            <h2 class="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
              Problemas matemáticos
            </h2>
            <p class="mt-3 text-sm text-slate-300 leading-relaxed">
              30 problemas en español sin porcentajes (Nivel 1, 2 y 3). Resuélvelos escribiendo tu respuesta o juega cada nivel en modo Millonario.
            </p>
          </div>
          <div class="mt-6 pt-4 border-t border-blue-400/15 flex items-center justify-between gap-4">
            <span class="text-xs text-slate-400">Respuesta escrita o juego A–D</span>
            <button type="button" data-action="go-math" class="btn-studio text-sm py-2.5 px-5">
              <span>Resolver</span>
              ${ICONS.arrowRight}
            </button>
          </div>
        </article>
      </section>
    </main>
  `;
}

// =========================================================
// RENDER: MILLIONAIRE QUIZ STAGE
// =========================================================
function renderQuizStage() {
  const quiz = state.quiz;
  const q = quiz.questions[state.qIndex];
  const total = quiz.questions.length;
  const currentStep = state.ladder[state.qIndex];
  const isRevealed = state.phase === 'revealed';
  const isLocking = state.phase === 'locking';
  const lastRecord = isRevealed ? state.history[state.history.length - 1] : null;
  const correctOpt = q.options.find((o) => o.key === q.correct);

  // Build Prize Ladder rows (from top prize down to 1)
  const ladderRowsHtml = [...state.ladder]
    .reverse()
    .map((item) => {
      const idx = item.step - 1;
      const isCurrent = idx === state.qIndex;
      const pastRecord = state.history[idx];
      let statusMark = '';
      if (pastRecord) {
        statusMark = pastRecord.isCorrect
          ? `<span class="text-emerald-400 font-bold" aria-label="Correcto">✓</span>`
          : `<span class="text-rose-400/90 font-bold" aria-label="Incorrecto">✕</span>`;
      } else if (item.milestone) {
        statusMark = `<span class="${isCurrent ? 'text-amber-950' : 'text-amber-300/70'}">◆</span>`;
      }

      return `
        <div class="ladder-row ${isCurrent ? 'is-current' : ''} ${item.milestone ? 'is-milestone' : ''} ${
          !isCurrent && !pastRecord ? 'text-blue-100/75' : ''
        }">
          <div class="flex items-center gap-2.5">
            <span class="font-mono-num w-5 text-right ${isCurrent ? 'text-amber-950' : 'text-amber-400/80'}">${item.step}</span>
            <span class="w-4 text-center text-xs">${statusMark}</span>
          </div>
          <span class="font-mono-num font-bold tracking-tight">${item.label}</span>
        </div>
      `;
    })
    .join('');

  // Build Option buttons A/B/C/D
  const optionsHtml = q.options
    .map((opt) => {
      const isEliminated = state.eliminatedKeys.includes(opt.key);
      const isSelected = state.selectedKey === opt.key;
      const isRight = opt.key === q.correct;
      const showOptHy = Boolean(state.revealedOptionHy[opt.key]);

      let stateClass = '';
      let stateSymbol = '';
      if (isEliminated) {
        stateClass = 'is-eliminated';
      } else if (isLocking && isSelected) {
        stateClass = 'is-locked';
      } else if (isRevealed) {
        if (isRight) {
          stateClass = 'is-correct';
          stateSymbol = `<span class="inline-flex items-center gap-1 text-xs font-bold text-emerald-100 shrink-0">${ICONS.check}<span>Correcto</span></span>`;
        } else if (isSelected && !isRight) {
          stateClass = 'is-wrong';
          stateSymbol = `<span class="inline-flex items-center gap-1 text-xs font-bold text-rose-100 shrink-0">${ICONS.cross}<span>Incorrecto</span></span>`;
        }
      }

      const translateTrigger = opt.hy && !isEliminated
        ? `
          <button
            type="button"
            data-action="toggle-opt-hy"
            data-key="${opt.key}"
            title="Ver traducción al armenio"
            class="shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-amber-300/40 bg-blue-950/85 text-amber-200 hover:border-amber-300 hover:bg-blue-900 transition-colors cursor-pointer"
          >
            ${showOptHy ? 'Ocultar' : 'ՀԱՅ'}
          </button>
        `
        : '';

      return `
        <div class="millionaire-option ${stateClass}">
          <button
            type="button"
            data-action="choose-option"
            data-key="${opt.key}"
            class="flex items-start gap-3 min-w-0 flex-1 text-left bg-transparent border-0 p-0 text-inherit cursor-pointer disabled:cursor-default focus:outline-none"
            ${state.phase !== 'answering' || isEliminated ? 'disabled' : ''}
          >
            <span class="option-diamond" aria-hidden="true">${opt.key}:</span>
            <div class="min-w-0 flex-1">
              <div class="text-base sm:text-lg font-semibold leading-snug break-words">
                ${esc(opt.es)}
              </div>
              ${
                opt.hy && showOptHy
                  ? `<div class="translation-reveal mt-1.5 text-sm text-amber-200/95 font-medium leading-snug">${esc(opt.hy)}</div>`
                  : ''
              }
            </div>
          </button>
          <div class="flex items-center gap-2 shrink-0">
            ${stateSymbol}
            ${translateTrigger}
          </div>
        </div>
      `;
    })
    .join('');

  // Audience Poll visual panel
  const audienceHtml = state.audiencePoll
    ? `
      <div class="millionaire-panel p-4 sm:p-5 mb-5 translation-reveal">
        <div class="flex items-center justify-between text-xs font-semibold text-amber-300 mb-3">
          <span>Comodín del público</span>
          <span class="text-slate-400">Votación del estudio</span>
        </div>
        <div class="grid grid-cols-4 gap-3 items-end h-28 pt-2">
          ${['A', 'B', 'C', 'D']
            .map((key) => {
              const pct = state.audiencePoll[key] || 0;
              return `
                <div class="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span class="font-mono-num text-xs font-bold text-amber-200">${pct}%</span>
                  <div class="w-full max-w-[44px] bg-blue-950/90 border border-blue-400/25 rounded-t-md h-16 flex items-end overflow-hidden">
                    <div class="w-full bg-gradient-to-t from-amber-600 to-amber-300 transition-all" style="height: ${Math.max(4, pct)}%;"></div>
                  </div>
                  <span class="font-display text-xs font-bold text-white">${key}</span>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `
    : '';

  // Friend Hint panel (clickable ES -> HY!)
  const hintHtml = state.activeHint
    ? `
      <div
        role="button"
        tabindex="0"
        data-action="toggle-hint-hy"
        class="millionaire-panel es-clickable p-4 sm:p-5 mb-5 translation-reveal"
      >
        <div class="flex items-center justify-between gap-2 text-xs font-semibold text-amber-300 mb-1.5">
          <span>Llamada a un amigo</span>
          <span class="text-blue-200/80">${state.showHintHy ? 'Ocultar ՀԱՅ' : 'Clic → traducción al armenio'}</span>
        </div>
        <p class="text-sm sm:text-base text-white font-medium leading-relaxed">${esc(q.hintEs)}</p>
        ${
          state.showHintHy
            ? `<p class="translation-reveal mt-2 pt-2 border-t border-blue-400/20 text-sm text-amber-200 leading-relaxed">${esc(q.hintHy)}</p>`
            : ''
        }
      </div>
    `
    : '';

  // Feedback & Continue bar after reveal
  const feedbackHtml = isRevealed && lastRecord
    ? `
      <div class="millionaire-panel p-5 mt-6 translation-reveal flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
        lastRecord.isCorrect ? 'border-emerald-400/70' : 'border-amber-400/70'
      }">
        <div class="min-w-0">
          ${
            lastRecord.isCorrect
              ? `
                <div class="flex items-center gap-2 text-emerald-300 font-bold text-base sm:text-lg">
                  ${ICONS.check}
                  <span>¡Correcto! · +${currentStep.label}</span>
                </div>
                <p class="mt-1 text-sm text-slate-300">
                  ¡Muy bien, Raz! Pasamos a la siguiente pregunta.
                </p>
              `
              : `
                <div class="flex items-center gap-2 text-amber-300 font-bold text-base sm:text-lg">
                  ${ICONS.cross}
                  <span>Respuesta incorrecta, ¡pero el juego continúa!</span>
                </div>
                <p class="mt-1 text-sm text-slate-200">
                  Respuesta correcta: <strong class="text-emerald-300">${correctOpt.key}) ${esc(correctOpt.es)}</strong>${
                    correctOpt.hy ? ` — <span class="text-amber-200">${esc(correctOpt.hy)}</span>` : ''
                  }
                </p>
              `
          }
        </div>
        <button type="button" data-action="next-question" class="btn-gold py-3 px-6 shrink-0">
          <span>${state.qIndex + 1 < total ? 'Continuar' : 'Ver resultados'}</span>
          ${ICONS.arrowRight}
        </button>
      </div>
    `
    : '';

  return `
    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <!-- Quiz Header Strip -->
      <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div class="flex items-center gap-3 min-w-0">
          <button type="button" data-action="go-home" class="btn-studio py-2 px-3 text-xs sm:text-sm">
            ${ICONS.arrowLeft}
            <span>Menú</span>
          </button>
          <div class="min-w-0">
            <h1 class="font-display text-lg sm:text-2xl font-bold gold-text truncate">${esc(quiz.titleEs)}</h1>
            <div class="text-xs sm:text-sm text-blue-200/80 truncate">
              Pregunta <span class="tabular-nums font-semibold text-white">${state.qIndex + 1} / ${total}</span> <span class="mx-1.5 text-amber-400/60">·</span> Aciertos: <span class="tabular-nums font-semibold text-emerald-300">${state.correctCount}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          data-action="toggle-mobile-ladder"
          class="lg:hidden btn-studio py-2 px-3.5 text-xs"
        >
          <span>Escalera · ${currentStep.label}</span>
        </button>
      </div>

      ${
        state.showMobileLadder
          ? `
            <div class="lg:hidden millionaire-panel p-4 mb-6 translation-reveal">
              <div class="flex items-center justify-between mb-2 pb-2 border-b border-blue-400/20 text-xs font-semibold text-amber-300">
                <span>Banco de Raz: <span class="font-mono-num text-white">${formatMoney(state.bank)}</span></span>
                <span>Paso ${state.qIndex + 1} de ${total}</span>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-1">${ladderRowsHtml}</div>
            </div>
          `
          : ''
      }

      <!-- Main TV Studio Grid: Stage + Prize Ladder -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <!-- Central Studio Arena -->
        <section class="lg:col-span-9">
          <!-- Lifelines Bar -->
          <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div class="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                data-action="lifeline-50"
                class="lifeline-btn"
                ${!state.lifelines.fifty || state.phase !== 'answering' ? 'disabled' : ''}
              >
                <span class="font-mono-num">50 : 50</span>
              </button>
              <button
                type="button"
                data-action="lifeline-hint"
                class="lifeline-btn"
                ${!state.lifelines.hint || state.phase !== 'answering' ? 'disabled' : ''}
              >
                ${ICONS.phone}
                <span>Llamada</span>
              </button>
              <button
                type="button"
                data-action="lifeline-audience"
                class="lifeline-btn"
                ${!state.lifelines.audience || state.phase !== 'answering' ? 'disabled' : ''}
              >
                ${ICONS.audience}
                <span>Público</span>
              </button>
            </div>

            <div class="text-xs sm:text-sm text-amber-200/90 font-semibold font-mono-num">
              Premio actual: ${currentStep.label}
            </div>
          </div>

          ${hintHtml}
          ${audienceHtml}

          <!-- Classic Millionaire Question Box (Click ES -> HY translation) -->
          <div class="studio-rail-wrap mb-6">
            <div
              role="button"
              tabindex="0"
              data-action="toggle-question-hy"
              aria-expanded="${state.showQuestionHy}"
              class="millionaire-question-box p-6 sm:p-8"
            >
              <div class="flex items-center justify-between gap-3 mb-4">
                <span class="inline-flex items-center gap-2 text-xs font-semibold text-amber-300/95">
                  ${ICONS.translate}
                  <span>${
                    state.showQuestionHy
                      ? 'Traducción abierta · Haz clic para ocultar'
                      : 'Haz clic en la pregunta en español para ver la traducción al armenio'
                  }</span>
                </span>
                <button
                  type="button"
                  data-action="speak-es"
                  data-text="${esc(q.es)}"
                  class="btn-studio py-1.5 px-3 text-xs shrink-0"
                  title="Escuchar en español"
                >
                  ${ICONS.speak}
                  <span>ES</span>
                </button>
              </div>

              <div class="text-xl sm:text-2xl md:text-[1.7rem] font-bold text-white leading-snug tracking-tight">
                <span class="text-amber-400 font-mono-num mr-2">${q.id}.</span>${esc(q.es)}
              </div>

              ${
                state.showQuestionHy
                  ? `
                    <div class="translation-reveal mt-5 pt-4 border-t border-amber-300/25">
                      <div class="text-xs text-amber-300/80 font-medium mb-1">Traducción al armenio · Հայերեն</div>
                      <div class="text-lg sm:text-xl text-amber-100 font-medium leading-relaxed">
                        ${esc(q.hy)}
                      </div>
                    </div>
                  `
                  : ''
              }
            </div>
          </div>

          <!-- 2x2 Millionaire Answer Options -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            ${optionsHtml}
          </div>

          ${feedbackHtml}
        </section>

        <!-- Right Prize Ladder Sidebar -->
        <aside class="hidden lg:block lg:col-span-3">
          <div class="millionaire-panel p-4 sticky top-24">
            <div class="pb-3 mb-3 border-b border-blue-400/20 flex items-baseline justify-between">
              <span class="text-xs font-semibold text-blue-200/80">Banco de Raz</span>
              <span class="font-mono-num text-lg font-bold gold-text">${formatMoney(state.bank)}</span>
            </div>
            <div class="space-y-0.5">
              ${ladderRowsHtml}
            </div>
          </div>
        </aside>
      </div>
    </main>
  `;
}

// =========================================================
// RENDER: QUIZ RESULTS STAGE
// =========================================================
function renderResults() {
  const quiz = state.quiz;
  const total = quiz.questions.length;
  const score = state.correctCount;
  const tier = getResultTier(quiz, score);

  const tableRowsHtml = (quiz.resultsTable || [])
    .map((row) => {
      const isCurrent = row === tier;
      return `
        <tr class="${isCurrent ? 'bg-amber-400/20 text-amber-100 font-bold' : 'text-slate-300'} border-b border-blue-400/15 last:border-0">
          <td class="py-2.5 px-4 font-mono-num whitespace-nowrap">${esc(row.range)}</td>
          <td class="py-2.5 px-4">${esc(row.es)} <span class="text-amber-300/80 mx-1">—</span> ${esc(row.hy)}</td>
          <td class="py-2.5 px-4 text-right whitespace-nowrap">${isCurrent ? '★ Tu resultado' : ''}</td>
        </tr>
      `;
    })
    .join('');

  const reviewHtml = state.history
    .map((item, idx) => {
      const q = item.question;
      const chosenOpt = q.options.find((o) => o.key === item.chosenKey);
      const correctOpt = q.options.find((o) => o.key === q.correct);
      const showHy = Boolean(state.reviewHyMap[idx]);

      return `
        <div
          role="button"
          tabindex="0"
          data-action="toggle-review-hy"
          data-index="${idx}"
          class="studio-card es-clickable p-4 sm:p-5"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0 flex-1">
              <div class="text-xs text-slate-400 mb-1">
                Pregunta ${q.id} <span class="mx-1.5">·</span> ${showHy ? 'Traducción abierta' : 'Haz clic para ver en armenio (ՀԱՅ)'}
              </div>
              <div class="text-base font-semibold text-white leading-snug">${esc(q.es)}</div>
              ${
                showHy
                  ? `<div class="translation-reveal mt-1.5 text-sm text-amber-200 leading-relaxed">${esc(q.hy)}</div>`
                  : ''
              }
            </div>
            <span class="shrink-0 inline-flex items-center gap-1 text-xs font-bold ${
              item.isCorrect ? 'text-emerald-300' : 'text-rose-300'
            }">
              ${item.isCorrect ? ICONS.check : ICONS.cross}
              <span>${item.isCorrect ? 'Correcto' : 'Incorrecto'}</span>
            </span>
          </div>

          <div class="mt-3 pt-3 border-t border-blue-400/15 flex flex-wrap gap-x-6 gap-y-1 text-xs sm:text-sm">
            <span class="text-slate-300">
              Respuesta de Raz: <strong class="${item.isCorrect ? 'text-emerald-300' : 'text-rose-300'}">${chosenOpt.key}) ${esc(chosenOpt.es)}</strong>
            </span>
            ${
              !item.isCorrect
                ? `<span class="text-slate-300">Correcta: <strong class="text-emerald-300">${correctOpt.key}) ${esc(correctOpt.es)}</strong>${
                    correctOpt.hy ? ` (${esc(correctOpt.hy)})` : ''
                  }</span>`
                : ''
            }
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <main class="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <!-- Celebratory Millionaire Result Card -->
      <section class="millionaire-panel p-6 sm:p-10 text-center mb-8">
        <div class="millionaire-emblem mx-auto mb-5">
          ${ICONS.trophy}
        </div>
        <div class="text-xs sm:text-sm font-semibold text-amber-300/90 mb-2">
          ${esc(quiz.titleEs)}
        </div>
        <h1 class="font-display text-3xl sm:text-4xl font-bold gold-text">
          ¡Bravo, Raz!
        </h1>
        ${
          tier
            ? `
              <p class="mt-3 text-xl sm:text-2xl font-bold text-white">
                ${esc(tier.es)} <span class="text-amber-400 mx-1.5">—</span> <span class="text-amber-200">${esc(tier.hy)}</span>
              </p>
            `
            : ''
        }

        <div class="mt-6 grid grid-cols-2 gap-4 max-w-md mx-auto">
          <div class="studio-card p-4">
            <div class="text-xs text-slate-400 mb-1">Respuestas correctas</div>
            <div class="font-mono-num text-2xl sm:text-3xl font-bold text-emerald-300">${score} / ${total}</div>
          </div>
          <div class="studio-card p-4">
            <div class="text-xs text-slate-400 mb-1">Premio conseguido</div>
            <div class="font-mono-num text-2xl sm:text-3xl font-bold gold-text">${formatMoney(state.bank)}</div>
          </div>
        </div>

        <div class="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button type="button" data-action="start-quiz" data-quiz="${esc(quiz.id)}" class="btn-gold py-3 px-6">
            ${ICONS.replay}
            <span>Jugar de nuevo</span>
          </button>
          <button type="button" data-action="go-home" class="btn-studio py-3 px-6">
            <span>Menú principal</span>
          </button>
        </div>
      </section>

      <!-- Results Table (Resultados — Արդյունքներ) -->
      ${
        tableRowsHtml
          ? `
            <section class="millionaire-panel overflow-hidden mb-8">
              <div class="px-5 py-4 border-b border-blue-400/20">
                <h2 class="font-display text-lg font-bold text-white">Resultados — Արդյունքներ</h2>
              </div>
              <div class="overflow-x-auto">
                <table class="w-full text-left text-sm">
                  <thead>
                    <tr class="border-b border-blue-400/20 text-xs text-blue-200/75">
                      <th class="py-2.5 px-4 font-semibold">Puntos</th>
                      <th class="py-2.5 px-4 font-semibold">Resultado — Արդյունք</th>
                      <th class="py-2.5 px-4 text-right font-semibold">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${tableRowsHtml}
                  </tbody>
                </table>
              </div>
            </section>
          `
          : ''
      }

      <!-- Question Review -->
      <section>
        <div class="flex items-center justify-between mb-4">
          <h2 class="font-display text-lg sm:text-xl font-bold text-white">Revisión de preguntas</h2>
          <span class="text-xs text-slate-400">Haz clic en una pregunta para ver la traducción al armenio</span>
        </div>
        <div class="space-y-3">
          ${reviewHtml}
        </div>
      </section>
    </main>
  `;
}

// =========================================================
// RENDER: DIÁLOGOS DE FÚTBOL
// =========================================================
function renderDialogues() {
  const active = FOOTBALL_DIALOGUES.find((d) => d.id === state.activeDialogueId) || FOOTBALL_DIALOGUES[0];
  const isRead = state.progress.readDialogues.includes(active.id);

  const tabsHtml = FOOTBALL_DIALOGUES.map((d) => {
    const isSelected = d.id === active.id;
    const done = state.progress.readDialogues.includes(d.id);
    return `
      <button
        type="button"
        data-action="select-dialogue"
        data-id="${d.id}"
        class="w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
          isSelected
            ? 'bg-amber-400/15 border-amber-400/80 text-white'
            : 'bg-blue-950/50 border-blue-400/20 text-slate-300 hover:border-blue-300/50 hover:text-white'
        }"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-sm font-bold leading-snug">${esc(d.titleEs)}</span>
          ${done ? `<span class="text-emerald-400 text-xs font-bold shrink-0">✓</span>` : ''}
        </div>
      </button>
    `;
  }).join('');

  const linesHtml = active.lines
    .map((line, idx) => {
      const key = `${active.id}-${idx}`;
      const showHy = state.dialogueShowAll || Boolean(state.dialogueHyMap[key]);
      const isRight = line.side === 'right';

      return `
        <div class="flex ${isRight ? 'justify-end' : 'justify-start'}">
          <div
            role="button"
            tabindex="0"
            data-action="toggle-dialogue-line"
            data-key="${key}"
            class="es-clickable max-w-2xl w-full sm:w-[88%] rounded-2xl p-4 sm:p-5 border ${
              isRight
                ? 'bg-gradient-to-br from-blue-900/75 to-indigo-950/90 border-amber-400/35'
                : 'bg-gradient-to-br from-slate-900/85 to-blue-950/90 border-blue-400/30'
            }"
          >
            <div class="flex items-center justify-between gap-3 mb-2">
              <span class="text-xs font-bold tracking-wide ${isRight ? 'text-amber-300' : 'text-blue-300'}">
                ${esc(line.speakerEs)}
                ${showHy ? ` <span class="text-slate-400 font-normal">· ${esc(line.speakerHy)}</span>` : ''}
              </span>
              <div class="flex items-center gap-2">
                <span class="text-[11px] text-slate-400">${showHy ? 'ՀԱՅ abierto' : 'Clic → ՀԱՅ'}</span>
                <button
                  type="button"
                  data-action="speak-es"
                  data-text="${esc(line.es)}"
                  class="p-1.5 rounded-lg bg-blue-950/80 border border-blue-400/25 text-blue-200 hover:border-amber-400 hover:text-amber-200 transition-colors cursor-pointer"
                  title="Escuchar pronunciación (ES)"
                >
                  ${ICONS.speak}
                </button>
              </div>
            </div>

            <div class="text-base sm:text-lg font-semibold text-white leading-relaxed">
              ${esc(line.es)}
            </div>

            ${
              showHy
                ? `
                  <div class="translation-reveal mt-3 pt-2.5 border-t border-amber-300/20 text-sm sm:text-base text-amber-100 leading-relaxed">
                    <span class="font-semibold text-amber-300">${esc(line.speakerHy)}․</span> ${esc(line.hy)}
                  </div>
                `
                : ''
            }
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div class="flex items-center gap-3">
          <button type="button" data-action="go-home" class="btn-studio py-2 px-3 text-xs sm:text-sm">
            ${ICONS.arrowLeft}
            <span>Menú</span>
          </button>
          <div>
            <h1 class="font-display text-xl sm:text-3xl font-bold gold-text">Diálogos de fútbol</h1>
            <p class="text-xs sm:text-sm text-amber-200/85">Haz clic en cualquier frase en español para abrir la traducción al armenio</p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button type="button" data-action="toggle-dialogue-all" class="btn-studio text-xs sm:text-sm py-2 px-4">
            ${ICONS.translate}
            <span>${state.dialogueShowAll ? 'Ocultar traducciones' : 'Mostrar traducciones'}</span>
          </button>
          <button type="button" data-action="toggle-dialogue-read" data-id="${active.id}" class="${
            isRead ? 'btn-gold' : 'btn-studio'
          } text-xs sm:text-sm py-2 px-4">
            ${ICONS.check}
            <span>${isRead ? 'Practicado' : 'Marcar practicado'}</span>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- 6 Dialogues Selector -->
        <aside class="lg:col-span-4 space-y-2">
          ${tabsHtml}
        </aside>

        <!-- Active Dialogue Stage -->
        <section class="lg:col-span-8 millionaire-panel p-5 sm:p-7">
          <div class="pb-4 mb-5 border-b border-blue-400/20 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 class="font-display text-xl sm:text-2xl font-bold text-white">${esc(active.titleEs)}</h2>
              ${state.dialogueShowAll ? `<p class="text-sm sm:text-base text-amber-200/90 mt-0.5">${esc(active.titleHy)}</p>` : ''}
            </div>
            <span class="text-xs text-slate-400">${active.lines.length} frases</span>
          </div>

          <div class="space-y-3.5">
            ${linesHtml}
          </div>

          <div class="mt-6 pt-5 border-t border-blue-400/20 flex items-center justify-between gap-3">
            <button
              type="button"
              data-action="select-dialogue"
              data-id="${Math.max(1, active.id - 1)}"
              class="btn-studio text-sm py-2 px-4"
              ${active.id === 1 ? 'disabled' : ''}
            >
              ${ICONS.arrowLeft}
              <span>Anterior</span>
            </button>
            <span class="font-mono-num text-xs text-slate-400">${active.id} / ${FOOTBALL_DIALOGUES.length}</span>
            <button
              type="button"
              data-action="select-dialogue"
              data-id="${Math.min(FOOTBALL_DIALOGUES.length, active.id + 1)}"
              class="btn-gold text-sm py-2 px-4"
              ${active.id === FOOTBALL_DIALOGUES.length ? 'disabled' : ''}
            >
              <span>Siguiente</span>
              ${ICONS.arrowRight}
            </button>
          </div>
        </section>
      </div>
    </main>
  `;
}

// =========================================================
// RENDER: PROBLEMAS MATEMÁTICOS (30 PROBLEMS, 3 LEVELS)
// =========================================================
function normalizeMathInput(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/։/g, ':');
}

function checkMathProblem(id) {
  const prob = MATH_PROBLEMS.find((p) => p.id === id);
  if (!prob) return;
  const raw = state.mathInputValues[id] || '';
  const norm = normalizeMathInput(raw);
  const digitsOnly = norm.replace(/[^\d:]/g, '');

  const matched = prob.accepted.some((acc) => {
    const accNorm = normalizeMathInput(acc);
    return norm === accNorm || digitsOnly === accNorm || norm.includes(accNorm);
  });

  if (matched) {
    state.mathFeedback[id] = 'correct';
    state.mathAnswerOpen[id] = true;
    if (!state.progress.solvedMath.includes(id)) {
      state.progress.solvedMath.push(id);
      saveProgress(state.progress);
    }
    sound.correct();
  } else {
    state.mathFeedback[id] = 'wrong';
    sound.wrongSoft();
  }
  render();
}

function renderMath() {
  const filter = state.mathLevelFilter;
  const visibleProblems =
    filter === 'all' ? MATH_PROBLEMS : MATH_PROBLEMS.filter((p) => p.level === filter);

  const filterBtn = (val, label) => {
    const active = filter === val;
    return `
      <button
        type="button"
        data-action="math-filter"
        data-level="${val}"
        class="px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
          active ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
        }"
      >
        ${label}
      </button>
    `;
  };

  const levelCardsHtml = [1, 2, 3]
    .map((lvl) => {
      const range = lvl === 1 ? '1–10' : lvl === 2 ? '11–20' : '21–30';
      const best = state.progress.bestMath[`math_${lvl}`];
      const bestText = best !== undefined ? `Récord: ${best}/10` : '10 preguntas';
      return `
        <div class="studio-card p-4 sm:p-5 flex items-center justify-between gap-4">
          <div class="min-w-0">
            <div class="text-xs text-amber-300/90 font-semibold">Nivel ${lvl}</div>
            <div class="text-sm text-slate-300 mt-0.5">Problemas ${range} · <span class="tabular-nums">${bestText}</span></div>
          </div>
          <button type="button" data-action="start-quiz" data-quiz="math_${lvl}" class="btn-gold text-xs sm:text-sm py-2 px-4 shrink-0">
            <span>Jugar</span>
            ${ICONS.arrowRight}
          </button>
        </div>
      `;
    })
    .join('');

  const problemsHtml = visibleProblems
    .map((p) => {
      const showHy = Boolean(state.mathHyMap[p.id]);
      const showAns = Boolean(state.mathAnswerOpen[p.id]);
      const inputVal = state.mathInputValues[p.id] || '';
      const feedback = state.mathFeedback[p.id];
      const isSolved = state.progress.solvedMath.includes(p.id);

      return `
        <article class="studio-card p-5 sm:p-6">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div class="text-xs font-semibold text-amber-300/90">
              Problema <span class="font-mono-num">${p.id}</span>
              <span class="mx-1.5 text-blue-300/40">·</span>
              Nivel ${p.level}
              ${isSolved ? `<span class="mx-1.5 text-blue-300/40">·</span><span class="text-emerald-300">✓ Resuelto</span>` : ''}
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                data-action="speak-es"
                data-text="${esc(p.es)}"
                class="btn-studio py-1 px-2.5 text-xs"
                title="Escuchar en español"
              >
                ${ICONS.speak}
                <span>ES</span>
              </button>
            </div>
          </div>

          <!-- Clickable Spanish Problem Statement -> Reveals Armenian -->
          <div
            role="button"
            tabindex="0"
            data-action="toggle-math-hy"
            data-id="${p.id}"
            class="es-clickable rounded-xl p-4 bg-blue-950/60 border border-blue-400/25"
          >
            <div class="text-base sm:text-lg font-semibold text-white leading-relaxed">
              ${esc(p.es)}
            </div>
            <div class="mt-2 text-xs text-blue-300/80 flex items-center gap-1.5">
              ${ICONS.translate}
              <span>${showHy ? 'Haz clic para ocultar la traducción' : 'Haz clic en el problema para ver la traducción al armenio'}</span>
            </div>
            ${
              showHy
                ? `
                  <div class="translation-reveal mt-3 pt-3 border-t border-amber-300/20 text-sm sm:text-base text-amber-100 leading-relaxed">
                    ${esc(p.hy)}
                  </div>
                `
                : ''
            }
          </div>

          <!-- Answer Input & Reveal Controls -->
          <div class="mt-4 flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              data-math-input="${p.id}"
              value="${esc(inputVal)}"
              placeholder="Respuesta (ej. ${esc(p.accepted[0])})"
              aria-label="Respuesta al problema ${p.id}"
              class="flex-1 min-w-[160px] max-w-xs px-3.5 py-2.5 rounded-xl bg-[#040a1f] border border-blue-400/35 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 font-mono-num"
            />
            <button type="button" data-action="check-math" data-id="${p.id}" class="btn-gold text-xs sm:text-sm py-2.5 px-4">
              Comprobar
            </button>
            <button type="button" data-action="toggle-math-answer" data-id="${p.id}" class="btn-studio text-xs sm:text-sm py-2.5 px-4">
              ${showAns ? 'Ocultar respuesta' : 'Ver respuesta'}
            </button>
          </div>

          ${
            feedback === 'wrong'
              ? `
                <div class="mt-3 text-xs sm:text-sm text-amber-300 font-medium translation-reveal">
                  ¡Casi! Inténtalo de nuevo o mira la respuesta; puedes seguir resolviendo.
                </div>
              `
              : ''
          }

          ${
            showAns
              ? `
                <div class="translation-reveal mt-3.5 px-4 py-3 rounded-xl bg-emerald-950/60 border border-emerald-400/40 flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2 text-emerald-200 font-bold text-sm sm:text-base">
                    ${ICONS.check}
                    <span>${esc(p.answerEs)} <span class="text-amber-300 mx-1">—</span> ${esc(p.answerHy)}</span>
                  </div>
                  <span class="text-xs text-emerald-300/80">${esc(p.hintEs)}</span>
                </div>
              `
              : ''
          }
        </article>
      `;
    })
    .join('');

  return `
    <main class="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div class="flex items-center gap-3">
          <button type="button" data-action="go-home" class="btn-studio py-2 px-3 text-xs sm:text-sm">
            ${ICONS.arrowLeft}
            <span>Menú</span>
          </button>
          <div>
            <h1 class="font-display text-xl sm:text-3xl font-bold gold-text">Problemas matemáticos</h1>
            <p class="text-xs sm:text-sm text-amber-200/85">
              30 problemas sin porcentajes · Resueltos: <span class="tabular-nums text-white font-semibold">${state.progress.solvedMath.length} / 30</span>
            </p>
          </div>
        </div>
      </div>

      <!-- Millionaire Mode Launchers per Level -->
      <section class="mb-7">
        <div class="text-xs font-semibold text-blue-200/80 mb-2.5">
          Modo «¿Quién quiere ser millonario?» por niveles
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          ${levelCardsHtml}
        </div>
      </section>

      <!-- Level Filter Tabs -->
      <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div class="inline-flex items-center gap-1 p-1 rounded-xl bg-blue-950/80 border border-blue-400/25 overflow-x-auto max-w-full">
          ${filterBtn('all', 'Todos (30)')}
          ${filterBtn(1, 'Nivel 1')}
          ${filterBtn(2, 'Nivel 2')}
          ${filterBtn(3, 'Nivel 3')}
        </div>
        <span class="text-xs text-slate-400">Haz clic en el texto en español → traducción al armenio</span>
      </div>

      <!-- Problems List -->
      <section class="space-y-4">
        ${problemsHtml}
      </section>
    </main>
  `;
}

// =========================================================
// MASTER RENDER & EVENT DELEGATION
// =========================================================
const appRoot = document.getElementById('app');

function render() {
  if (!appRoot) return;

  let bodyHtml = '';
  if (state.view === 'home') {
    bodyHtml = renderHome();
  } else if (state.view === 'quiz') {
    bodyHtml = renderQuizStage();
  } else if (state.view === 'results') {
    bodyHtml = renderResults();
  } else if (state.view === 'dialogues') {
    bodyHtml = renderDialogues();
  } else if (state.view === 'math') {
    bodyHtml = renderMath();
  }

  appRoot.innerHTML = `
    ${renderHeader()}
    ${bodyHtml}
    <footer class="mt-auto border-t border-blue-400/15 py-5 text-center text-xs text-slate-400">
      <div class="max-w-6xl mx-auto px-4">
        ¿Quién quiere ser millonario? Raz <span class="mx-2 text-amber-400/50">·</span> Español ↔ Հայերեն
      </div>
    </footer>
  `;
}

// Unified Click Delegation
appRoot.addEventListener('click', (e) => {
  const target = e.target.closest('[data-action]');
  if (!target) return;

  const action = target.dataset.action;

  // Prevent bubbling for nested buttons (speak / option translate)
  if (action === 'speak-es') {
    e.stopPropagation();
    const text = target.dataset.text || '';
    speakSpanish(text);
    return;
  }

  if (action === 'toggle-opt-hy') {
    e.stopPropagation();
    const key = target.dataset.key;
    state.revealedOptionHy[key] = !state.revealedOptionHy[key];
    sound.translate();
    render();
    return;
  }

  switch (action) {
    case 'go-home':
      if (lockTimer) {
        clearTimeout(lockTimer);
        lockTimer = null;
      }
      state.view = 'home';
      sound.click();
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      break;

    case 'go-dialogues':
      if (lockTimer) {
        clearTimeout(lockTimer);
        lockTimer = null;
      }
      state.view = 'dialogues';
      sound.click();
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      break;

    case 'go-math':
      if (lockTimer) {
        clearTimeout(lockTimer);
        lockTimer = null;
      }
      state.view = 'math';
      sound.click();
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      break;

    case 'toggle-sound':
      state.progress.soundOn = !state.progress.soundOn;
      sound.enabled = state.progress.soundOn;
      saveProgress(state.progress);
      if (sound.enabled) sound.click();
      render();
      break;

    case 'start-quiz':
      startQuiz(target.dataset.quiz);
      break;

    case 'toggle-question-hy':
      state.showQuestionHy = !state.showQuestionHy;
      sound.translate();
      render();
      break;

    case 'toggle-hint-hy':
      state.showHintHy = !state.showHintHy;
      sound.translate();
      render();
      break;

    case 'choose-option':
      selectOption(target.dataset.key);
      break;

    case 'next-question':
      nextQuestion();
      break;

    case 'lifeline-50':
      useFiftyFifty();
      break;

    case 'lifeline-hint':
      useHintLifeline();
      break;

    case 'lifeline-audience':
      useAudienceLifeline();
      break;

    case 'toggle-mobile-ladder':
      state.showMobileLadder = !state.showMobileLadder;
      sound.click();
      render();
      break;

    case 'toggle-review-hy': {
      const idx = Number(target.dataset.index);
      state.reviewHyMap[idx] = !state.reviewHyMap[idx];
      sound.translate();
      render();
      break;
    }

    case 'select-dialogue': {
      const id = Number(target.dataset.id);
      state.activeDialogueId = id;
      sound.click();
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      break;
    }

    case 'toggle-dialogue-line': {
      const key = target.dataset.key;
      if (state.dialogueShowAll) {
        // When showAll was active, switch to per-line mode with all except clicked open
        state.dialogueShowAll = false;
        const active = FOOTBALL_DIALOGUES.find((d) => d.id === state.activeDialogueId);
        if (active) {
          active.lines.forEach((_, idx) => {
            const k = `${active.id}-${idx}`;
            state.dialogueHyMap[k] = k !== key;
          });
        }
      } else {
        state.dialogueHyMap[key] = !state.dialogueHyMap[key];
      }
      sound.translate();
      render();
      break;
    }

    case 'toggle-dialogue-all':
      state.dialogueShowAll = !state.dialogueShowAll;
      if (!state.dialogueShowAll) {
        state.dialogueHyMap = {};
      }
      sound.translate();
      render();
      break;

    case 'toggle-dialogue-read': {
      const id = Number(target.dataset.id);
      const exists = state.progress.readDialogues.includes(id);
      if (exists) {
        state.progress.readDialogues = state.progress.readDialogues.filter((x) => x !== id);
      } else {
        state.progress.readDialogues.push(id);
      }
      saveProgress(state.progress);
      sound.correct();
      render();
      break;
    }

    case 'math-filter': {
      const val = target.dataset.level;
      state.mathLevelFilter = val === 'all' ? 'all' : Number(val);
      sound.click();
      render();
      break;
    }

    case 'toggle-math-hy': {
      const id = Number(target.dataset.id);
      state.mathHyMap[id] = !state.mathHyMap[id];
      sound.translate();
      render();
      break;
    }

    case 'toggle-math-answer': {
      const id = Number(target.dataset.id);
      state.mathAnswerOpen[id] = !state.mathAnswerOpen[id];
      sound.click();
      render();
      break;
    }

    case 'check-math': {
      const id = Number(target.dataset.id);
      checkMathProblem(id);
      break;
    }

    default:
      break;
  }
});

// Track math inputs live without re-rendering on every keystroke
appRoot.addEventListener('input', (e) => {
  const input = e.target.closest('[data-math-input]');
  if (!input) return;
  const id = Number(input.dataset.mathInput);
  state.mathInputValues[id] = input.value;
});

// Keyboard accessibility for role="button" elements and Enter in math inputs
appRoot.addEventListener('keydown', (e) => {
  const mathInput = e.target.closest('[data-math-input]');
  if (mathInput && e.key === 'Enter') {
    e.preventDefault();
    checkMathProblem(Number(mathInput.dataset.mathInput));
    return;
  }

  if (e.key === 'Enter' || e.key === ' ') {
    const roleBtn = e.target.closest('[role="button"][data-action]');
    if (roleBtn) {
      e.preventDefault();
      roleBtn.click();
    }
  }
});

// Global Quiz keyboard shortcuts (A/B/C/D and Enter to continue)
window.addEventListener('keydown', (e) => {
  if (state.view !== 'quiz') return;
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

  if (state.phase === 'answering') {
    const key = e.key.toUpperCase();
    if (['A', 'B', 'C', 'D'].includes(key)) {
      selectOption(key);
    }
  } else if (state.phase === 'revealed' && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    nextQuestion();
  }
});

// Initial Boot
render();
