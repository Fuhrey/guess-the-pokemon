import {
  HINT_IDS, applyGuess, applyHardSetting, canChangeHard, createDailyGame, createPracticeGame, getMaxGuesses, isFinished,
  restoreDailyGame, restorePracticeGame, restoreSettings, serializeGame, shouldRollOver, useHint,
} from './game/state.js';
import { getDayNumber, getPuzzleNumber, msUntilNextDay } from './game/daily.js';
import { recordResult, restoreStats } from './game/stats.js';
import { compareGuess } from './game/compare.js';
import { getPokemonById } from './game/search.js';
import { buildShareText } from './game/share.js';
import { loadSave, writeSave } from './storage.js';
import { renderBoard, revealDuration } from './ui/board.js';
import { createSearch } from './ui/search.js';
import { openDialog, renderHelpExample, setupDialog } from './ui/dialogs.js';
import { renderStatsDialog } from './ui/stats-view.js';
import { renderResult } from './ui/result-view.js';
import { renderEndBanner, renderHints, renderMeter } from './ui/panel.js';
import { createHardToggle, createModeSwitch } from './ui/header.js';
import { showToast } from './ui/toast.js';
import { launchConfetti } from './ui/confetti.js';
import { shareText } from './ui/share.js';
import { formatCountdown } from './ui/format.js';
import { replayAnimation } from './ui/dom.js';

/* ---------- DOM ---------- */

const $ = (id) => document.getElementById(id);
const dom = {
  board: $('board'),
  form: $('guess-form'),
  input: $('guess-input'),
  meter: $('meter'),
  hints: $('hints'),
  hintReveal: $('hint-reveal'),
  endBanner: $('end-banner'),
  newPractice: $('new-practice'),
  announcer: $('announcer'),
  helpDialog: $('help-dialog'),
  statsDialog: $('stats-dialog'),
  resultDialog: $('result-dialog'),
};

/* ---------- State ---------- */

/**
 * Dev-only URL hook for screenshots and manual testing; only active on localhost and when `?debug=` is present.
 * Format: `?debug=guesses:4,25,1|target:25|mode:daily|hints:genus|hard:1|open:result`
 *   guesses  ids to pre-fill ("answer" = the target)  target  practice answer id
 *   mode     daily|practice                           hints   hints already used
 *   hard     1 = hard-mode setting on (and a hard daily when mode:daily)
 *   open     help|stats|result                        stats   "demo" fills sample statistics
 *   type     text typed into the search box (shows the suggestion list)
 * Nothing is saved while debugging.
 */
const IS_LOCAL = ['localhost', '127.0.0.1', ''].includes(location.hostname);
const debug = IS_LOCAL ? parseDebug(new URLSearchParams(location.search).get('debug')) : null;

const save = debug ? {} : loadSave() ?? {};
let today = getDayNumber();
let settings = restoreSettings(save.settings);
let daily = restoreDailyGame(save.daily, today, settings);
let practice = restorePracticeGame(save.practice);
let stats = restoreStats(save.stats);
let seenHelp = save.seenHelp === true || Boolean(debug);
let mode = 'daily';

if (debug) applyDebug(debug);
if (isFinished(daily)) stats = recordResult(stats, daily.day, daily.status === 'won', daily.guesses.length);

function currentGame() {
  return mode === 'daily' ? daily : practice;
}

function setCurrentGame(game) {
  if (mode === 'daily') daily = game;
  else practice = game;
}

function persist() {
  if (debug) return;
  writeSave({ daily: serializeGame(daily), practice: serializeGame(practice), stats, seenHelp, settings });
}

/* ---------- Rendering ---------- */

const modeSwitch = createModeSwitch($('mode-switch'), switchMode);
const hardToggle = createHardToggle($('hard-toggle'), { onToggle: setHard, onLockedClick: explainHardLock });
const HARD_LOCKED = 'Finish today\'s daily to change hard mode';

function boardRows(game) {
  const target = getPokemonById(game.targetId);
  return game.guesses.map((id) => {
    const pokemon = getPokemonById(id);
    return { pokemon, cells: compareGuess(pokemon, target), isWin: id === game.targetId };
  });
}

function render({ animateLatest = false } = {}) {
  const game = currentGame();
  const target = getPokemonById(game.targetId);
  const finished = isFinished(game);

  document.body.dataset.mode = mode;
  modeSwitch.update({ mode, puzzleNumber: getPuzzleNumber(daily.day), dailyPending: !isFinished(daily) });
  hardToggle.update({ checked: settings.hard, locked: !canChangeHard(daily), lockedReason: HARD_LOCKED });
  renderMeter(dom.meter, game);
  renderHints(dom.hints, dom.hintReveal, game, target, onHint);
  renderEndBanner(dom.endBanner, { game, target, onOpen: showResult, onNewPractice: newPractice });
  dom.form.hidden = finished;
  dom.newPractice.hidden = mode !== 'practice' || finished;
  renderBoard(dom.board, boardRows(game), {
    animateLatest,
    emptyText: mode === 'daily'
      ? (daily.hard
        ? 'Hard mode: 6 guesses, no hints. Type a name to make your first guess.'
        : 'A new mystery Pokémon every day. Type a name to make your first guess.')
      : 'Practice round: unlimited guesses. Take a shot!',
  });
  updateCountdowns();
}

/* ---------- Actions ---------- */

const search = createSearch({
  form: dom.form,
  input: dom.input,
  list: $('suggestions'),
  getExcludedIds: () => currentGame().guesses,
  onPick: onGuess,
  onInvalid: (text) => rejectGuess(text ? 'invalid' : 'empty'),
});

const ERRORS = {
  empty: 'Type a Pokémon name first',
  invalid: 'That is not a Gen 1 Pokémon',
  duplicate: 'You already guessed that one',
  finished: 'This round is over',
};

function rejectGuess(error) {
  replayAnimation(dom.form, 'shake');
  showToast(ERRORS[error], { tone: 'error' });
}

function onGuess(id) {
  const result = applyGuess(currentGame(), id);
  if (!result.ok) return rejectGuess(result.error);

  const game = result.game;
  setCurrentGame(game);
  if (game.mode === 'daily' && isFinished(game)) {
    stats = recordResult(stats, game.day, game.status === 'won', game.guesses.length);
  }
  persist();
  search.clear();
  render({ animateLatest: true });
  announceGuess(game, id);

  if (isFinished(game)) {
    setTimeout(() => {
      if (currentGame() !== game) return; // player switched mode or started a new round meanwhile
      if (game.status === 'won') launchConfetti();
      showResult();
    }, revealDuration() + 250);
  } else {
    search.focus();
  }
}

function announceGuess(game, id) {
  const pokemon = getPokemonById(id);
  const cells = compareGuess(pokemon, getPokemonById(game.targetId));
  const matches = cells.filter((c) => c.status === 'correct').length;
  const close = cells.filter((c) => c.status === 'partial').length;
  dom.announcer.textContent = game.status === 'won'
    ? `${pokemon.name} is correct! You caught it in ${game.guesses.length}.`
    : `${pokemon.name}: ${matches} exact, ${close} close. Details are in the newest row of the board.`;
}

function onHint(hint) {
  setCurrentGame(useHint(currentGame(), hint));
  persist();
  render();
}

function setHard(hard) {
  if (!canChangeHard(daily)) return explainHardLock();
  settings = { ...settings, hard };
  daily = applyHardSetting(daily, hard);
  persist();
  render();
  if (isFinished(daily)) showToast(`Hard mode ${hard ? 'on' : 'off'} from the next daily`);
  else if (mode === 'practice') showToast(`Hard mode ${hard ? 'on' : 'off'} for today's daily`);
  else showToast(hard ? 'Hard mode on: 6 guesses, no hints' : 'Hard mode off');
}

function explainHardLock() {
  showToast('Hard mode can only change before your first guess or after today\'s daily ends.', { tone: 'error' });
}

function newPractice() {
  const previous = practice;
  if (previous.status === 'playing' && previous.guesses.length) {
    showToast(`That one was ${getPokemonById(previous.targetId).name}`);
  }
  practice = createPracticeGame({ excludeId: previous.targetId });
  mode = 'practice';
  persist();
  dom.resultDialog.close();
  render();
  search.focus();
}

function switchMode(next) {
  if (next === mode) return;
  mode = next;
  dom.resultDialog.close();
  search.clear();
  render();
}

function showResult() {
  const game = currentGame();
  renderResult($('result-body'), {
    game,
    target: getPokemonById(game.targetId),
    puzzleNumber: game.day === null ? null : getPuzzleNumber(game.day),
    stats,
    today,
    dailyFinished: isFinished(daily),
    actions: {
      share: shareDaily,
      practice: () => { dom.resultDialog.close(); switchMode('practice'); },
      newPractice,
      daily: () => { dom.resultDialog.close(); switchMode('daily'); },
    },
  });
  updateCountdowns();
  openDialog(dom.resultDialog);
}

function shareDaily() {
  const target = getPokemonById(daily.targetId);
  shareText(buildShareText({
    puzzleNumber: getPuzzleNumber(daily.day),
    rows: daily.guesses.map((id) => compareGuess(getPokemonById(id), target)),
    won: daily.status === 'won',
    hintsUsed: daily.hintsUsed.length > 0,
    hard: daily.hard,
    maxGuesses: getMaxGuesses(daily),
    url: location.origin + location.pathname,
  }));
}

function showStats() {
  const wonToday = daily.day === today && daily.status === 'won';
  renderStatsDialog($('stats-body'), {
    stats,
    today,
    highlightIndex: wonToday ? daily.guesses.length - 1 : -1,
    countdown: isFinished(daily),
  });
  updateCountdowns();
  openDialog(dom.statsDialog);
}

/* ---------- Clock: countdowns + day rollover ---------- */

function updateCountdowns() {
  const text = formatCountdown(msUntilNextDay());
  for (const node of document.querySelectorAll('[data-countdown]')) node.textContent = text;
}

/**
 * Switch to the new daily once the date changes. A daily still in progress is kept
 * until it finishes; while its result is on screen we wait until the dialog closes.
 */
function checkRollover() {
  const now = getDayNumber();
  if (now === today && daily.day === today) return;
  today = now;
  if (!shouldRollOver(daily, today) || dom.resultDialog.open) return;
  daily = createDailyGame(today, settings);
  persist();
  render();
  showToast('A new daily Pokémon has appeared!');
}

setInterval(() => {
  updateCountdowns();
  checkRollover();
}, 1000);
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && checkRollover());
window.addEventListener('focus', checkRollover);

/* ---------- Debug hook ---------- */

function parseDebug(raw) {
  if (raw === null) return null;
  const options = {};
  for (const part of raw.split('|')) {
    const [key, value = ''] = part.split(':');
    options[key] = value;
  }
  return options;
}

function applyDebug(options) {
  mode = options.mode === 'daily' ? 'daily' : 'practice';
  settings = { hard: options.hard === '1' };
  daily = createDailyGame(today, settings);
  let game = mode === 'daily'
    ? daily
    : { ...createPracticeGame(), targetId: Number(options.target) || createPracticeGame().targetId };
  // "answer" in the guess list stands for the target id, e.g. guesses:4,7,answer
  const ids = (options.guesses ?? '').split(',').filter(Boolean)
    .map((token) => (token === 'answer' ? game.targetId : Number(token)));
  const hints = (options.hints ?? '').split(',').filter((h) => HINT_IDS.includes(h));
  for (const id of ids) game = applyGuess(game, id).game;
  for (const hint of hints) game = useHint(game, hint);
  setCurrentGame(game);
  if (options.stats === 'demo') {
    stats = restoreStats({ played: 23, wins: 20, currentStreak: 6, maxStreak: 9, dist: [0, 1, 3, 6, 5, 3, 1, 1], lastWonDay: today - 1 });
  }
}

/* ---------- Boot ---------- */

setupDialog(dom.helpDialog, {
  onClose: () => {
    seenHelp = true;
    persist();
  },
});
setupDialog(dom.statsDialog);
setupDialog(dom.resultDialog, { onClose: () => setTimeout(checkRollover, 0) });
renderHelpExample($('help-example'));

$('help-btn').addEventListener('click', () => openDialog(dom.helpDialog));
$('stats-btn').addEventListener('click', showStats);
dom.newPractice.addEventListener('click', newPractice);

render();
persist();

const opener = { help: () => openDialog(dom.helpDialog), stats: showStats, result: showResult };
if (debug?.type) {
  dom.input.value = debug.type;
  dom.input.focus();
  dom.input.dispatchEvent(new Event('input'));
}
if (debug?.open) opener[debug.open]?.();
else if (!seenHelp) openDialog(dom.helpDialog);
