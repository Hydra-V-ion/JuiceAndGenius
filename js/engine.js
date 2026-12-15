/**
 * Moteur de jeu HTML5 Canvas 60 FPS — School Ninja
 * Physique parabolique, collisions segment-cercle sans faille, découpe en deux moitiés,
 * particules de jus, traînée lumineuse de katana et tremblement d'écran.
 */
(function (global) {
  'use strict';

  const { FRUIT_TYPES, drawFruitWhole, drawFruitHalf, DojoBackdrop } = global.SchoolNinjaFruits;
  const Audio = global.SchoolNinjaAudio;

  /** Collision précise entre un segment (x1,y1)-(x2,y2) et un cercle (cx,cy,r) */
  function segmentIntersectsCircle(x1, y1, x2, y2, cx, cy, r) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;

    if (lenSq < 0.0001) {
      const distSq = (cx - x1) * (cx - x1) + (cy - y1) * (cy - y1);
      return distSq <= r * r;
    }

    let t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const closestX = x1 + t * dx;
    const closestY = y1 + t * dy;
    const distSq = (cx - closestX) * (cx - closestX) + (cy - closestY) * (cy - closestY);
    return distSq <= r * r;
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  class GameEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks || {};

      this.backdrop = new DojoBackdrop();
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;

      this.running = false;
      this.playing = false;
      this.lastFrameTime = 0;
      this.elapsedTime = 0;

      // État de la partie
      this.score = 0;
      this.lives = 3;
      this.combo = 0;
      this.bestCombo = 0;
      this.correctCount = 0;
      this.speedLevel = 1;
      this.mistakes = [];
      this.enabledSubcats = [];
      this.questionOptions = {};

      // État de la manche courante
      this.currentQuestion = null;
      this.waveResolved = false;
      this.pendingTimers = [];

      // Entités visuelles et physiques
      this.fruits = [];
      this.halves = [];
      this.particles = [];
      this.floatingTexts = [];
      this.slashPoints = [];

      // Effets globaux ("Juice")
      this.shakeTime = 0;
      this.shakeIntensity = 0;
      this.redFlashAlpha = 0;
      this.whiteFlashAlpha = 0;

      // Saisie souris / tactile
      this.isPointerDown = false;
      this.activePointerId = null;
      this.lastPointer = null;

      this._bindEvents();
      this.resize();
      this._startLoop();
    }

    _bindEvents() {
      window.addEventListener('resize', () => this.resize());

      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.playing) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        this.isPointerDown = true;
        this.activePointerId = e.pointerId;
        this.canvas.setPointerCapture(e.pointerId);

        const pt = this._getCanvasPoint(e);
        this.lastPointer = pt;
        this._pushSlashPoint(pt.x, pt.y);
        Audio.ensureContext();
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.playing || !this.isPointerDown) return;
        if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;

        const pt = this._getCanvasPoint(e);
        if (this.lastPointer) {
          const dx = pt.x - this.lastPointer.x;
          const dy = pt.y - this.lastPointer.y;
          const dist = Math.hypot(dx, dy);

          if (dist > 2) {
            this._pushSlashPoint(pt.x, pt.y);
            if (dist > 18) {
              Audio.playSwish(dist / 24);
            }
            this._checkSliceCollisions(this.lastPointer.x, this.lastPointer.y, pt.x, pt.y);
            this.lastPointer = pt;
          }
        } else {
          this.lastPointer = pt;
          this._pushSlashPoint(pt.x, pt.y);
        }
      });

      const endPointer = (e) => {
        if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
        this.isPointerDown = false;
        this.activePointerId = null;
        this.lastPointer = null;
      };

      this.canvas.addEventListener('pointerup', endPointer);
      this.canvas.addEventListener('pointercancel', endPointer);
    }

    _getCanvasPoint(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }

    _pushSlashPoint(x, y) {
      this.slashPoints.push({ x, y, life: 0.16, maxLife: 0.16 });
      if (this.slashPoints.length > 26) {
        this.slashPoints.shift();
      }
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.backdrop.resize(this.width, this.height);
    }

    _startLoop() {
      if (this.running) return;
      this.running = true;
      this.lastFrameTime = performance.now();

      const tick = (now) => {
        if (!this.running) return;
        const rawDt = (now - this.lastFrameTime) / 1000;
        this.lastFrameTime = now;
        // Clamp dt pour éviter tout saut physique lors d'un changement d'onglet
        const dt = Math.min(rawDt, 0.05);
        this.elapsedTime += dt;

        this._update(dt);
        this._render();
        requestAnimationFrame(tick);
      };

      requestAnimationFrame(tick);
    }

    _schedule(delayMs, fn) {
      const id = setTimeout(() => {
        this.pendingTimers = this.pendingTimers.filter((t) => t !== id);
        fn();
      }, delayMs);
      this.pendingTimers.push(id);
      return id;
    }

    _clearTimers() {
      for (const id of this.pendingTimers) {
        clearTimeout(id);
      }
      this.pendingTimers = [];
    }

    startGame(enabledSubcats, questionOptions = {}) {
      this._clearTimers();
      this.enabledSubcats = enabledSubcats.slice();
      this.questionOptions = questionOptions;
      this.score = 0;
      this.lives = 3;
      this.combo = 0;
      this.bestCombo = 0;
      this.correctCount = 0;
      this.speedLevel = 1;
      this.mistakes = [];

      this.fruits = [];
      this.halves = [];
      this.particles = [];
      this.floatingTexts = [];
      this.slashPoints = [];
      this.backdrop.splats = [];
      this.shakeTime = 0;
      this.redFlashAlpha = 0;
      this.whiteFlashAlpha = 0;
      this.playing = true;
      this.waveResolved = false;

      global.SchoolNinjaQuestions.provider.reset();
      this._notifyHud();
      this._nextRound();
    }

    stopToMenu() {
      this._clearTimers();
      this.playing = false;
      this.isPointerDown = false;
      this.fruits = [];
      this.slashPoints = [];
    }

    _getSpeedMultiplier() {
      // Vitesse de lancer augmente légèrement tous les 50 points
      return 1 + (this.speedLevel - 1) * 0.09;
    }

    _nextRound() {
      if (!this.playing) return;
      this.waveResolved = false;
      this.fruits = [];

      const q = global.SchoolNinjaQuestions.provider.nextQuestion(
        this.enabledSubcats,
        this.questionOptions
      );
      this.currentQuestion = q;

      if (this.callbacks.onQuestion) {
        this.callbacks.onQuestion(q);
      }

      // Délai de 0,8s pour laisser le temps de lire la question avant le lancer
      this._schedule(800, () => {
        if (!this.playing || this.currentQuestion !== q) return;
        this._launchFruitWave(q);
      });
    }

    _launchFruitWave(question) {
      const choices = question.choices;
      const count = choices.length;
      const fruitTypes = shuffle(FRUIT_TYPES).slice(0, count);

      const speedMult = this._getSpeedMultiplier();
      // Gravité calibrée sur la hauteur d'écran pour une parabole agréable et lisible
      const gravity = Math.max(460, this.height * 0.66) * speedMult;
      const radius = Math.max(40, Math.min(55, Math.min(this.width, this.height) * 0.068));

      // Répartition horizontale bien espacée pour éviter le chevauchement des étiquettes
      const marginX = Math.max(radius + 42, this.width * 0.14);
      const usableW = Math.max(120, this.width - marginX * 2);
      const laneIndices = shuffle(Array.from({ length: count }, (_, i) => i));

      // Hauteur de départ juste sous le bas de l'écran
      const startY = this.height + radius + 16;

      // Zone du sommet des paraboles (sous le bandeau de question)
      const topSafeY = Math.min(this.height * 0.34, Math.max(195, this.height * 0.27));
      const bottomPeakY = Math.max(topSafeY + 55, this.height * 0.44);

      choices.forEach((choice, i) => {
        const lane = laneIndices[i];
        const laneRatio = count === 1 ? 0.5 : lane / (count - 1);
        const jitterX = (Math.random() - 0.5) * Math.min(36, usableW / (count * 3));
        const x = marginX + laneRatio * usableW + jitterX;

        const peakY = topSafeY + Math.random() * (bottomPeakY - topSafeY);
        const rise = Math.max(220, startY - peakY);
        const vy = -Math.sqrt(2 * gravity * rise);

        // Légère dérive horizontale vers le centre pour rester toujours dans l'écran
        const centerBias = (this.width * 0.5 - x) * (0.08 + Math.random() * 0.08);
        const vx = centerBias + (Math.random() - 0.5) * 35;

        const delay = i * (0.07 + Math.random() * 0.06);

        this.fruits.push({
          x,
          y: startY,
          vx,
          vy,
          gravity,
          radius,
          rotation: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 2.4,
          fruitType: fruitTypes[i],
          label: choice.label,
          isCorrect: choice.isCorrect,
          spawnDelay: delay,
          active: true,
          sliced: false,
          hasEnteredScreen: false,
        });
      });
    }

    _checkSliceCollisions(x1, y1, x2, y2) {
      if (this.waveResolved) return;

      const sliceAngle = Math.atan2(y2 - y1, x2 - x1);

      for (const fruit of this.fruits) {
        if (!fruit.active || fruit.sliced || fruit.spawnDelay > 0) continue;

        // Rayon de collision légèrement généreux pour un ressenti arcade impeccable
        const hitRadius = fruit.radius * 1.12;
        if (segmentIntersectsCircle(x1, y1, x2, y2, fruit.x, fruit.y, hitRadius)) {
          this._handleFruitSliced(fruit, sliceAngle);
          return;
        }
      }
    }

    /** Fait disparaître proprement les autres fruits de la vague avec une petite gerbe de particules */
    _clearRemainingWaveFruits(exceptFruit) {
      for (const other of this.fruits) {
        if (other !== exceptFruit && !other.sliced && other.spawnDelay <= 0) {
          this._spawnJuiceParticles(
            other.x,
            other.y,
            other.fruitType.juiceHighlight,
            '#fffaf0',
            10
          );
        }
        other.active = false;
        other.sliced = true;
      }
      this.fruits = [];
    }

    _handleFruitSliced(fruit, sliceAngle) {
      fruit.sliced = true;
      fruit.active = false;
      this.waveResolved = true;

      // Retirer immédiatement le fruit tranché ET faire disparaître les autres fruits de la vague
      this._clearRemainingWaveFruits(fruit);

      if (fruit.isCorrect) {
        // BONNE RÉPONSE TRANCHÉE !
        this.combo += 1;
        if (this.combo > this.bestCombo) this.bestCombo = this.combo;
        this.correctCount += 1;

        const bonus = this.combo >= 2 ? (this.combo - 1) * 5 : 0;
        const pointsEarned = 10 + bonus;
        this.score += pointsEarned;

        // Difficulté progressive tous les 50 points
        const newLevel = Math.floor(this.score / 50) + 1;
        if (newLevel > this.speedLevel) {
          this.speedLevel = newLevel;
          Audio.playLevelUp();
          if (this.callbacks.onToast) {
            this.callbacks.onToast(`⚡ Vitesse niveau ${this.speedLevel} !`, 'levelup', 1600);
          }
        }

        Audio.playSliceSuccess(this.combo);
        this._spawnSlicedHalves(fruit, sliceAngle);
        this._spawnJuiceParticles(fruit.x, fruit.y, fruit.fruitType.juiceColor, fruit.fruitType.juiceHighlight, 28);
        this.backdrop.addSplat(fruit.x, fruit.y, fruit.fruitType.juiceColor);
        this._triggerShake(0.16, 7);
        this.whiteFlashAlpha = 0.16;

        this._addFloatingText(`+${pointsEarned}`, fruit.x, fruit.y - 16, '#ffe066', 34);
        if (this.combo >= 2) {
          this._addFloatingText(`Combo x${this.combo} !`, fruit.x, fruit.y - 54, '#ff9f1c', 26);
        }

        this._notifyHud();
        this._schedule(650, () => this._nextRound());
      } else {
        // MAUVAISE RÉPONSE TRANCHÉE -> EFFET BOMBE !
        this.combo = 0;
        this.lives = Math.max(0, this.lives - 1);

        Audio.playBombError();
        this._spawnBombExplosion(fruit.x, fruit.y);
        this._triggerShake(0.32, 16);
        this.redFlashAlpha = 0.52;

        this._addFloatingText('Raté !', fruit.x, fruit.y - 18, '#ff5c5c', 36);

        this.mistakes.push({
          categoryLabel: this.currentQuestion.categoryLabel,
          prompt: this.currentQuestion.prompt,
          correctAnswer: this.currentQuestion.answer,
          givenAnswer: fruit.label,
          reason: `Tu as tranché « ${fruit.label} »`,
        });

        this._notifyHud(true);

        if (this.callbacks.onToast) {
          this.callbacks.onToast(
            `💥 Oups ! La bonne réponse était : ${this.currentQuestion.answer}`,
            'error',
            1500
          );
        }

        if (this.lives <= 0) {
          this._schedule(1000, () => this._endGame());
        } else {
          this._schedule(1400, () => this._nextRound());
        }
      }
    }

    _handleCorrectMissed(fruit) {
      if (this.waveResolved) return;
      this.waveResolved = true;
      fruit.active = false;
      fruit.sliced = true;

      this._clearRemainingWaveFruits(fruit);

      this.combo = 0;
      this.lives = Math.max(0, this.lives - 1);
      Audio.playMiss();
      this._triggerShake(0.2, 8);
      this.redFlashAlpha = 0.28;

      const textX = Math.max(90, Math.min(this.width - 90, fruit.x));
      this._addFloatingText('Manqué !', textX, this.height - 80, '#ff8787', 32);

      this.mistakes.push({
        categoryLabel: this.currentQuestion.categoryLabel,
        prompt: this.currentQuestion.prompt,
        correctAnswer: this.currentQuestion.answer,
        givenAnswer: null,
        reason: 'Bonne réponse manquée',
      });

      this._notifyHud(true);

      if (this.callbacks.onToast) {
        this.callbacks.onToast(
          `⏳ Manqué ! La bonne réponse était : ${this.currentQuestion.answer}`,
          'error',
          1600
        );
      }

      if (this.lives <= 0) {
        this._schedule(1050, () => this._endGame());
      } else {
        this._schedule(1500, () => this._nextRound());
      }
    }

    _endGame() {
      this._clearTimers();
      this.playing = false;
      this.isPointerDown = false;
      Audio.playGameOver(this.score >= 80);

      if (this.callbacks.onGameOver) {
        this.callbacks.onGameOver({
          score: this.score,
          correctCount: this.correctCount,
          bestCombo: this.bestCombo,
          mistakes: this.mistakes.slice(),
        });
      }
    }

    _notifyHud(lostHeart = false) {
      if (this.callbacks.onHudUpdate) {
        this.callbacks.onHudUpdate({
          score: this.score,
          lives: this.lives,
          combo: this.combo,
          speedLevel: this.speedLevel,
          lostHeart,
        });
      }
    }

    _spawnSlicedHalves(fruit, sliceAngle) {
      const nx = -Math.sin(sliceAngle);
      const ny = Math.cos(sliceAngle);
      const splitSpeed = 125;

      for (const side of [-1, 1]) {
        this.halves.push({
          x: fruit.x + nx * side * 6,
          y: fruit.y + ny * side * 6,
          vx: fruit.vx + nx * side * splitSpeed + (Math.random() - 0.5) * 35,
          vy: fruit.vy * 0.55 + ny * side * splitSpeed - 55,
          gravity: fruit.gravity * 1.15,
          rotation: sliceAngle,
          vrot: side * (3.2 + Math.random() * 2.2),
          radius: fruit.radius,
          fruitType: fruit.fruitType,
          side,
          alpha: 1,
        });
      }
    }

    _spawnJuiceParticles(x, y, color, highlight, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const speed = 90 + Math.random() * 320;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 60,
          gravity: 560,
          radius: 3.5 + Math.random() * 6.5,
          color: i % 3 === 0 ? highlight : color,
          life: 0.5 + Math.random() * 0.45,
          maxLife: 0.95,
        });
      }
    }

    _spawnBombExplosion(x, y) {
      const colors = ['#ff3b30', '#ff9500', '#ffd60a', '#2c2c2c', '#555555'];
      for (let i = 0; i < 36; i++) {
        const ang = Math.random() * Math.PI * 2;
        const speed = 110 + Math.random() * 380;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          gravity: 240,
          radius: 5 + Math.random() * 9,
          color: colors[i % colors.length],
          life: 0.45 + Math.random() * 0.4,
          maxLife: 0.85,
        });
      }
    }

    _addFloatingText(text, x, y, color, size = 30) {
      this.floatingTexts.push({
        text,
        x,
        y,
        vy: -78,
        color,
        size,
        life: 0.95,
        maxLife: 0.95,
      });
    }

    _triggerShake(duration, intensity) {
      this.shakeTime = Math.max(this.shakeTime, duration);
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    }

    _update(dt) {
      this.backdrop.update(dt);

      // Tremblement d'écran & flashs
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        if (this.shakeTime === 0) this.shakeIntensity = 0;
      }
      if (this.redFlashAlpha > 0) {
        this.redFlashAlpha = Math.max(0, this.redFlashAlpha - dt * 1.4);
      }
      if (this.whiteFlashAlpha > 0) {
        this.whiteFlashAlpha = Math.max(0, this.whiteFlashAlpha - dt * 1.2);
      }

      // Traînée de lame
      for (let i = this.slashPoints.length - 1; i >= 0; i--) {
        this.slashPoints[i].life -= dt;
        if (this.slashPoints[i].life <= 0) {
          this.slashPoints.splice(i, 1);
        }
      }

      // Fruits entiers
      for (let i = this.fruits.length - 1; i >= 0; i--) {
        const f = this.fruits[i];
        if (f.sliced) {
          this.fruits.splice(i, 1);
          continue;
        }
        if (f.spawnDelay > 0) {
          f.spawnDelay -= dt;
          continue;
        }

        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vy += f.gravity * dt;
        f.rotation += f.vrot * dt;

        // Empêcher les fruits de sortir latéralement de l'écran
        const pad = f.radius + 14;
        if (f.x < pad && f.vx < 0) {
          f.x = pad;
          f.vx = -f.vx * 0.65;
        } else if (f.x > this.width - pad && f.vx > 0) {
          f.x = this.width - pad;
          f.vx = -f.vx * 0.65;
        }

        if (f.y < this.height - 10) {
          f.hasEnteredScreen = true;
        }

        // Fruit retombé hors écran
        if (f.hasEnteredScreen && f.y > this.height + f.radius + 60) {
          if (f.active && f.isCorrect && !this.waveResolved && this.playing) {
            this._handleCorrectMissed(f);
            break;
          } else {
            this.fruits.splice(i, 1);
          }
        }
      }

      // Moitiés de fruits tranchés
      for (let i = this.halves.length - 1; i >= 0; i--) {
        const h = this.halves[i];
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        h.vy += h.gravity * dt;
        h.rotation += h.vrot * dt;
        if (h.y > this.height + h.radius * 2) {
          this.halves.splice(i, 1);
        }
      }

      // Particules de jus / explosion
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }

      // Textes flottants
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const t = this.floatingTexts[i];
        t.y += t.vy * dt;
        t.vy *= 0.96;
        t.life -= dt;
        if (t.life <= 0) {
          this.floatingTexts.splice(i, 1);
        }
      }
    }

    _render() {
      const ctx = this.ctx;
      ctx.save();

      // Tremblement d'écran
      if (this.shakeTime > 0 && this.shakeIntensity > 0) {
        const sx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
        const sy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
        ctx.translate(sx, sy);
      }

      // 1. Décor Dojo japonais
      this.backdrop.draw(ctx, this.elapsedTime);

      // 2. Moitiés de fruits tranchés
      for (const h of this.halves) {
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.rotation);
        drawFruitHalf(ctx, h.fruitType, h.radius, h.side);
        ctx.restore();
      }

      // 3. Fruits entiers + étiquette de réponse bien lisible
      for (const f of this.fruits) {
        if (f.sliced || f.spawnDelay > 0) continue;

        ctx.save();

        // Fruit rotatif
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rotation);
        drawFruitWhole(ctx, f.fruitType, f.radius);
        ctx.restore();

        // Étiquette de réponse toujours horizontale et très lisible
        this._drawAnswerLabel(ctx, f.x, f.y, f.label, f.radius);
        ctx.restore();
      }

      // 4. Particules de jus / explosion
      for (const p of this.particles) {
        const ratio = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = ratio;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * (0.45 + ratio * 0.55), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 5. Traînée lumineuse du katana ("slash")
      this._drawSlashTrail(ctx);

      // 6. Textes flottants ("+10", "Combo x3 !", "Raté !")
      for (const t of this.floatingTexts) {
        const progress = 1 - t.life / t.maxLife;
        const scale = progress < 0.18 ? 0.7 + (progress / 0.18) * 0.45 : 1.15 - progress * 0.15;
        ctx.save();
        ctx.globalAlpha = Math.min(1, (t.life / t.maxLife) * 1.6);
        ctx.translate(t.x, t.y);
        ctx.scale(scale, scale);
        ctx.font = `700 ${t.size}px 'Fredoka', 'Nunito', sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(38, 16, 6, 0.9)';
        ctx.strokeText(t.text, 0, 0);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, 0, 0);
        ctx.restore();
      }

      ctx.restore();

      // 7. Flashs d'impact (rouge erreur / blanc coupe)
      if (this.redFlashAlpha > 0) {
        ctx.fillStyle = `rgba(220, 32, 32, ${this.redFlashAlpha})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      if (this.whiteFlashAlpha > 0) {
        ctx.fillStyle = `rgba(255, 250, 220, ${this.whiteFlashAlpha})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }
    }

    _drawAnswerLabel(ctx, x, y, text, fruitRadius) {
      const fontSize = text.length > 12 ? 16 : text.length > 8 ? 18 : 21;
      ctx.font = `800 ${fontSize}px 'Nunito', system-ui, sans-serif`;
      const metrics = ctx.measureText(text);
      const padX = 14;
      const boxW = Math.max(fruitRadius * 1.45, metrics.width + padX * 2);
      const boxH = fontSize + 15;
      const bx = x - boxW / 2;
      const by = y - boxH / 2 + fruitRadius * 0.12;

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;

      drawRoundedRect(ctx, bx, by, boxW, boxH, 12);
      ctx.fillStyle = '#fffaf0';
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#3a1f10';
      ctx.stroke();

      ctx.fillStyle = '#241208';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, by + boxH / 2 + 1);
      ctx.restore();
    }

    _drawSlashTrail(ctx) {
      if (this.slashPoints.length < 2) return;

      const glowColor = this.combo >= 4 ? '#ff6b00' : this.combo >= 2 ? '#ffd447' : '#38bdf8';

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 1; i < this.slashPoints.length; i++) {
        const p0 = this.slashPoints[i - 1];
        const p1 = this.slashPoints[i];
        const ratio = Math.max(0, p1.life / p1.maxLife);

        // Halo externe coloré
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.strokeStyle = glowColor;
        ctx.globalAlpha = ratio * 0.65;
        ctx.lineWidth = 14 * ratio;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 16;
        ctx.stroke();

        // Lame centrale blanche brillante
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = ratio * 0.95;
        ctx.lineWidth = 5.5 * ratio;
        ctx.shadowBlur = 0;
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  global.SchoolNinjaEngine = GameEngine;
})(window);
