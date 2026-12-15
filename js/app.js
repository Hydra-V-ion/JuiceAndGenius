/**
 * Contrôleur principal de l'interface School Ninja (SPA)
 * Gère les écrans (Accueil, Jeu, Fin de partie), les réglages, le HUD et le localStorage.
 */
(function (global) {
  'use strict';

  const Audio = global.SchoolNinjaAudio;
  const Questions = global.SchoolNinjaQuestions;
  const GameEngine = global.SchoolNinjaEngine;

  const STORAGE_BEST_SCORE = 'school_ninja_best_score_v1';
  const STORAGE_BEST_COMBO = 'school_ninja_best_combo_v1';
  const STORAGE_PREFS = 'school_ninja_prefs_v1';

  const els = {
    canvas: document.getElementById('game-canvas'),
    soundToggle: document.getElementById('sound-toggle'),
    soundIcon: document.getElementById('sound-icon'),

    homeScreen: document.getElementById('home-screen'),
    homeBestScore: document.getElementById('home-best-score'),
    homeRankIcon: document.getElementById('home-rank-icon'),
    homeRankName: document.getElementById('home-rank-name'),
    homeBestCombo: document.getElementById('home-best-combo'),
    modeButtons: Array.from(document.querySelectorAll('.mode-btn')),
    subcatChips: Array.from(document.querySelectorAll('.cat-chip')),
    subcatInputs: Array.from(document.querySelectorAll('input[name="subcat"]')),
    toggleAllBtn: document.getElementById('toggle-all-cats'),
    subcatWarning: document.getElementById('subcat-warning'),

    fineSettingsPanel: document.getElementById('fine-settings-panel'),
    mathDifficultyBox: document.getElementById('math-difficulty-box'),
    diffButtons: Array.from(document.querySelectorAll('.diff-btn')),
    tablesBox: document.getElementById('tables-box'),
    tableInputs: Array.from(document.querySelectorAll('input[name="table"]')),
    toggleAllTablesBtn: document.getElementById('toggle-all-tables'),
    tensesBox: document.getElementById('tenses-box'),
    tenseInputs: Array.from(document.querySelectorAll('input[name="tense"]')),

    startBtn: document.getElementById('start-btn'),

    hud: document.getElementById('hud'),
    quitBtn: document.getElementById('quit-btn'),
    hudScore: document.getElementById('hud-score'),
    hudComboBadge: document.getElementById('hud-combo-badge'),
    hudComboText: document.getElementById('hud-combo-text'),
    hudLevel: document.getElementById('hud-level'),
    hearts: Array.from(document.querySelectorAll('#hud-hearts .heart')),
    questionBanner: document.getElementById('question-banner'),
    questionCategory: document.getElementById('question-category'),
    questionText: document.getElementById('question-text'),
    feedbackToast: document.getElementById('feedback-toast'),

    gameoverScreen: document.getElementById('gameover-screen'),
    newRecordBadge: document.getElementById('new-record-badge'),
    gameoverTitle: document.getElementById('gameover-title'),
    gameoverRank: document.getElementById('gameover-rank'),
    goScore: document.getElementById('go-score'),
    goBest: document.getElementById('go-best'),
    goCorrect: document.getElementById('go-correct'),
    goCombo: document.getElementById('go-combo'),
    mistakesList: document.getElementById('mistakes-list'),
    replayBtn: document.getElementById('replay-btn'),
    homeBtn: document.getElementById('home-btn'),
  };

  let currentMode = 'mix';
  let currentDifficulty = 'moyen';
  let toastTimeout = null;
  let lastUsedSubcats = [];
  let lastUsedOptions = {};

  function getBestScore() {
    return parseInt(localStorage.getItem(STORAGE_BEST_SCORE) || '0', 10) || 0;
  }

  function getBestCombo() {
    return parseInt(localStorage.getItem(STORAGE_BEST_COMBO) || '0', 10) || 0;
  }

  function saveRecords(score, bestCombo) {
    const prevScore = getBestScore();
    const prevCombo = getBestCombo();
    const isNewRecord = score > prevScore && score > 0;
    if (score > prevScore) {
      localStorage.setItem(STORAGE_BEST_SCORE, String(score));
    }
    if (bestCombo > prevCombo) {
      localStorage.setItem(STORAGE_BEST_COMBO, String(bestCombo));
    }
    return {
      isNewRecord,
      bestScore: Math.max(score, prevScore),
      bestCombo: Math.max(bestCombo, prevCombo),
    };
  }

  function getNinjaRankInfo(bestScore) {
    if (bestScore >= 500) {
      return { icon: '👑', name: 'Grand Génie du Dojo' };
    }
    if (bestScore >= 250) {
      return { icon: '🥋', name: 'Maître du Jus' };
    }
    if (bestScore >= 100) {
      return { icon: '⚔️', name: 'Trancheur Agile' };
    }
    return { icon: '🍋', name: 'Apprenti Presse-Citron' };
  }

  function refreshHomeRecords() {
    const bestScore = getBestScore();
    const rank = getNinjaRankInfo(bestScore);
    els.homeBestScore.textContent = `${bestScore} pts`;
    els.homeRankIcon.textContent = rank.icon;
    els.homeRankName.textContent = rank.name;
    els.homeBestCombo.textContent = `x${getBestCombo()}`;
  }

  function updateSoundButton() {
    const muted = Audio.isMuted();
    els.soundIcon.textContent = muted ? '🔇' : '🔊';
    els.soundToggle.title = muted ? 'Son coupé (cliquer pour activer)' : 'Son activé (cliquer pour couper)';
  }

  function showToast(message, variant = '', durationMs = 1500) {
    if (toastTimeout) clearTimeout(toastTimeout);
    els.feedbackToast.textContent = message;
    els.feedbackToast.className = `feedback-toast ${variant}`.trim();
    els.feedbackToast.classList.remove('hidden');

    toastTimeout = setTimeout(() => {
      els.feedbackToast.classList.add('hidden');
      toastTimeout = null;
    }, durationMs);
  }

  function hideToast() {
    if (toastTimeout) {
      clearTimeout(toastTimeout);
      toastTimeout = null;
    }
    els.feedbackToast.classList.add('hidden');
  }

  function setMode(mode) {
    currentMode = mode;
    els.modeButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });

    els.subcatChips.forEach((chip) => {
      const group = chip.dataset.group;
      const input = chip.querySelector('input');
      if (mode === 'mix') {
        input.checked = true;
        chip.classList.remove('dimmed');
      } else if (group === mode) {
        input.checked = true;
        chip.classList.remove('dimmed');
      } else {
        input.checked = false;
        chip.classList.add('dimmed');
      }
    });

    els.subcatWarning.classList.add('hidden');
    updateToggleAllLabel();
    updateFineSettingsVisibility();
  }

  function getSelectedSubcats() {
    return els.subcatInputs.filter((i) => i.checked).map((i) => i.value);
  }

  function getSelectedTables() {
    return els.tableInputs.filter((i) => i.checked).map((i) => parseInt(i.value, 10));
  }

  function getSelectedTenses() {
    return els.tenseInputs.filter((i) => i.checked).map((i) => i.value);
  }

  function getQuestionOptions() {
    return {
      mathDifficulty: currentDifficulty,
      tables: getSelectedTables(),
      tenses: getSelectedTenses(),
    };
  }

  function setDifficulty(diff) {
    currentDifficulty = diff;
    els.diffButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.difficulty === diff);
    });
    savePrefs();
  }

  function updateToggleAllTablesLabel() {
    const allChecked = els.tableInputs.every((i) => i.checked);
    els.toggleAllTablesBtn.textContent = allChecked ? 'Tout décocher' : 'Tout cocher';
  }

  function updateFineSettingsVisibility() {
    const selected = getSelectedSubcats();
    const showMathDiff = selected.includes('additions') || selected.includes('soustractions');
    const showTables = selected.includes('multiplications');
    const showTenses = selected.includes('conjugaison');

    els.mathDifficultyBox.classList.toggle('hidden', !showMathDiff);
    els.tablesBox.classList.toggle('hidden', !showTables);
    els.tensesBox.classList.toggle('hidden', !showTenses);
    els.fineSettingsPanel.classList.toggle('hidden', !showMathDiff && !showTables && !showTenses);
  }

  function savePrefs() {
    try {
      const prefs = {
        mathDifficulty: currentDifficulty,
        tables: getSelectedTables(),
        tenses: getSelectedTenses(),
      };
      localStorage.setItem(STORAGE_PREFS, JSON.stringify(prefs));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_PREFS);
      if (!raw) return;
      const prefs = JSON.parse(raw);
      if (prefs.mathDifficulty && ['facile', 'moyen', 'difficile'].includes(prefs.mathDifficulty)) {
        currentDifficulty = prefs.mathDifficulty;
        els.diffButtons.forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.difficulty === currentDifficulty);
        });
      }
      if (Array.isArray(prefs.tables) && prefs.tables.length > 0) {
        els.tableInputs.forEach((input) => {
          input.checked = prefs.tables.includes(parseInt(input.value, 10));
        });
      }
      if (Array.isArray(prefs.tenses) && prefs.tenses.length > 0) {
        els.tenseInputs.forEach((input) => {
          input.checked = prefs.tenses.includes(input.value);
        });
      }
    } catch (_) {
      // Ignore parse errors
    }
  }

  function syncModeFromCheckboxes() {
    const selected = getSelectedSubcats();
    const hasMaths = selected.some((v) => Questions.MATH_SUBCATS.includes(v));
    const hasFrench = selected.some((v) => Questions.FRENCH_SUBCATS.includes(v));

    if (hasMaths && hasFrench) {
      currentMode = 'mix';
    } else if (hasMaths) {
      currentMode = 'maths';
    } else if (hasFrench) {
      currentMode = 'francais';
    }

    els.modeButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === currentMode);
    });

    els.subcatChips.forEach((chip) => {
      const input = chip.querySelector('input');
      chip.classList.toggle('dimmed', !input.checked && currentMode !== 'mix');
    });

    if (selected.length > 0) {
      els.subcatWarning.classList.add('hidden');
    }
    updateToggleAllLabel();
    updateFineSettingsVisibility();
  }

  function updateToggleAllLabel() {
    const allChecked = els.subcatInputs.every((i) => i.checked);
    els.toggleAllBtn.textContent = allChecked ? 'Tout décocher' : 'Tout cocher';
  }

  function getNinjaRankText(bestScore) {
    const rank = getNinjaRankInfo(bestScore);
    return `${rank.icon} Grade Ninja : ${rank.name}`;
  }

  // Initialisation du moteur Canvas
  const engine = new GameEngine(els.canvas, {
    onQuestion(q) {
      els.questionCategory.textContent = q.categoryLabel;
      els.questionText.innerHTML = Questions.formatPromptHTML(q.prompt);
      els.questionBanner.classList.remove('pop');
      void els.questionBanner.offsetWidth;
      els.questionBanner.classList.add('pop');
    },

    onHudUpdate({ score, lives, combo, speedLevel, lostHeart }) {
      els.hudScore.textContent = String(score);
      els.hudLevel.textContent = String(speedLevel);

      if (combo >= 2) {
        els.hudComboText.textContent = `Combo x${combo}`;
        els.hudComboBadge.classList.remove('hidden');
      } else {
        els.hudComboBadge.classList.add('hidden');
      }

      els.hearts.forEach((heart, idx) => {
        const isLost = idx >= lives;
        heart.classList.toggle('lost', isLost);
        if (lostHeart && idx === lives) {
          heart.classList.remove('shake');
          void heart.offsetWidth;
          heart.classList.add('shake');
        }
      });
    },

    onToast(msg, variant, durationMs) {
      showToast(msg, variant, durationMs);
    },

    onGameOver({ score, correctCount, bestCombo, mistakes }) {
      hideToast();
      els.hud.classList.add('hidden');

      const { isNewRecord, bestScore } = saveRecords(score, bestCombo);
      refreshHomeRecords();

      els.newRecordBadge.classList.toggle('hidden', !isNewRecord);
      els.gameoverTitle.textContent = score >= 100 ? 'Bravo, jeune Ninja !' : 'Fin de l\'entraînement !';
      els.gameoverRank.textContent = getNinjaRankText(bestScore);

      els.goScore.textContent = String(score);
      els.goBest.textContent = String(bestScore);
      els.goCorrect.textContent = String(correctCount);
      els.goCombo.textContent = `x${bestCombo}`;

      renderMistakes(mistakes);
      els.gameoverScreen.classList.remove('hidden');
    },
  });

  function renderMistakes(mistakes) {
    els.mistakesList.innerHTML = '';

    if (!mistakes || mistakes.length === 0) {
      const perfect = document.createElement('div');
      perfect.className = 'perfect-box';
      perfect.textContent = '🎉 Aucune erreur ! Tu as fait un sans-faute au Dojo !';
      els.mistakesList.appendChild(perfect);
      return;
    }

    for (const m of mistakes) {
      const item = document.createElement('div');
      item.className = 'mistake-item';

      const top = document.createElement('div');
      top.className = 'mistake-top';

      const cat = document.createElement('span');
      cat.className = 'mistake-cat';
      cat.textContent = m.categoryLabel;

      const reason = document.createElement('span');
      reason.className = 'mistake-reason';
      reason.textContent = m.reason;

      top.appendChild(cat);
      top.appendChild(reason);

      const qEl = document.createElement('div');
      qEl.className = 'mistake-q';
      qEl.innerHTML = Questions.formatPromptHTML(m.prompt);

      const ansEl = document.createElement('div');
      ansEl.className = 'mistake-answer';
      ansEl.textContent = `✅ Bonne réponse : ${m.correctAnswer}`;

      item.appendChild(top);
      item.appendChild(qEl);
      item.appendChild(ansEl);
      els.mistakesList.appendChild(item);
    }
  }

  function startSession(subcats, options) {
    lastUsedSubcats = subcats.slice();
    lastUsedOptions = options;
    hideToast();
    els.homeScreen.classList.add('hidden');
    els.gameoverScreen.classList.add('hidden');
    els.hud.classList.remove('hidden');
    engine.startGame(subcats, options);
  }

  function returnHome() {
    engine.stopToMenu();
    hideToast();
    els.hud.classList.add('hidden');
    els.gameoverScreen.classList.add('hidden');
    refreshHomeRecords();
    els.homeScreen.classList.remove('hidden');
  }

  // Événements UI
  els.soundToggle.addEventListener('click', () => {
    Audio.toggleMute();
    updateSoundButton();
    if (!Audio.isMuted()) Audio.playClick();
  });

  els.modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      Audio.playClick();
      setMode(btn.dataset.mode);
    });
  });

  els.subcatInputs.forEach((input) => {
    input.addEventListener('change', () => {
      Audio.playClick();
      syncModeFromCheckboxes();
    });
  });

  els.toggleAllBtn.addEventListener('click', () => {
    Audio.playClick();
    const allChecked = els.subcatInputs.every((i) => i.checked);
    els.subcatInputs.forEach((i) => {
      i.checked = !allChecked;
    });
    syncModeFromCheckboxes();
  });

  els.diffButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      Audio.playClick();
      setDifficulty(btn.dataset.difficulty);
    });
  });

  els.tableInputs.forEach((input) => {
    input.addEventListener('change', () => {
      Audio.playClick();
      els.subcatWarning.classList.add('hidden');
      updateToggleAllTablesLabel();
      savePrefs();
    });
  });

  els.toggleAllTablesBtn.addEventListener('click', () => {
    Audio.playClick();
    const allChecked = els.tableInputs.every((i) => i.checked);
    els.tableInputs.forEach((i) => {
      i.checked = !allChecked;
    });
    updateToggleAllTablesLabel();
    savePrefs();
  });

  els.tenseInputs.forEach((input) => {
    input.addEventListener('change', () => {
      Audio.playClick();
      els.subcatWarning.classList.add('hidden');
      savePrefs();
    });
  });

  els.startBtn.addEventListener('click', () => {
    const selected = getSelectedSubcats();
    if (selected.length === 0) {
      els.subcatWarning.textContent = 'Choisis au moins une sous-catégorie pour commencer !';
      els.subcatWarning.classList.remove('hidden');
      return;
    }
    const options = getQuestionOptions();
    if (selected.includes('multiplications') && options.tables.length === 0) {
      els.subcatWarning.textContent = 'Choisis au moins une table de multiplication (2 à 12) !';
      els.subcatWarning.classList.remove('hidden');
      return;
    }
    if (selected.includes('conjugaison') && options.tenses.length === 0) {
      els.subcatWarning.textContent = 'Choisis au moins un temps de conjugaison !';
      els.subcatWarning.classList.remove('hidden');
      return;
    }
    Audio.playClick();
    startSession(selected, options);
  });

  els.quitBtn.addEventListener('click', () => {
    Audio.playClick();
    returnHome();
  });

  els.replayBtn.addEventListener('click', () => {
    Audio.playClick();
    const toUse = lastUsedSubcats.length > 0 ? lastUsedSubcats : getSelectedSubcats();
    const opts = Object.keys(lastUsedOptions).length > 0 ? lastUsedOptions : getQuestionOptions();
    startSession(toUse.length > 0 ? toUse : ['additions'], opts);
  });

  els.homeBtn.addEventListener('click', () => {
    Audio.playClick();
    returnHome();
  });

  // Enregistrement du Service Worker (mode PWA hors-ligne)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Initialisation au chargement
  updateSoundButton();
  refreshHomeRecords();
  loadPrefs();
  updateToggleAllTablesLabel();
  setMode('mix');
})(window);
