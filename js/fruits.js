/**
 * Rendu vectoriel HTML5 Canvas des fruits (pré-rendus en sprites offscreen pour un 60 FPS fluide sur mobile)
 * et du décor Dojo japonais (bois texturé pré-rendu, lanternes en sprite, pétales de sakura).
 */
(function (global) {
  'use strict';

  const FRUIT_TYPES = [
    {
      id: 'watermelon',
      name: 'Pastèque',
      juiceColor: '#ff3b5c',
      juiceHighlight: '#ff8da1',
      rindColor: '#1e7e34',
      draw(ctx, r) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = '#1b6e2d';
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.strokeStyle = '#38a14c';
        ctx.lineWidth = r * 0.16;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.arc(i * r * 0.45, 0, r * 1.15, -Math.PI * 0.6, Math.PI * 0.6);
          ctx.stroke();
        }
        ctx.restore();

        ctx.beginPath();
        ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
        ctx.fillStyle = '#e8f5e9';
        ctx.fill();

        const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 0.82);
        grad.addColorStop(0, '#ff6b81');
        grad.addColorStop(1, '#e62947');
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.79, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.fillStyle = '#2d1a14';
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2 + 0.2;
          const dist = r * 0.48;
          ctx.save();
          ctx.translate(Math.cos(ang) * dist, Math.sin(ang) * dist);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.08, r * 0.045, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.beginPath();
        ctx.ellipse(-r * 0.28, -r * 0.3, r * 0.24, r * 0.12, -0.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
        ctx.fill();
      },
    },
    {
      id: 'orange',
      name: 'Orange',
      juiceColor: '#ff8c1a',
      juiceHighlight: '#ffd27d',
      rindColor: '#e66e00',
      draw(ctx, r) {
        const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
        grad.addColorStop(0, '#ffb833');
        grad.addColorStop(0.7, '#ff851b');
        grad.addColorStop(1, '#d95c00');
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
        ctx.fillStyle = '#fff3d6';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
        ctx.fillStyle = '#ff991f';
        ctx.fill();

        ctx.strokeStyle = '#fff3d6';
        ctx.lineWidth = r * 0.06;
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ang) * r * 0.8, Math.sin(ang) * r * 0.8);
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
        ctx.fillStyle = '#fff7e6';
        ctx.fill();

        ctx.save();
        ctx.translate(r * 0.2, -r * 0.92);
        ctx.rotate(0.35);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.26, r * 0.12, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#2ecc71';
        ctx.fill();
        ctx.restore();
      },
    },
    {
      id: 'apple',
      name: 'Pomme',
      juiceColor: '#ff4757',
      juiceHighlight: '#ffeaa7',
      rindColor: '#c0392b',
      draw(ctx, r) {
        const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.25, r * 0.1, 0, 0, r);
        grad.addColorStop(0, '#ff6b6b');
        grad.addColorStop(0.65, '#e02424');
        grad.addColorStop(1, '#9b111e');

        ctx.beginPath();
        ctx.moveTo(0, -r * 0.76);
        ctx.bezierCurveTo(r * 0.65, -r * 1.12, r * 1.15, -r * 0.2, r * 0.85, r * 0.55);
        ctx.bezierCurveTo(r * 0.6, r * 1.05, r * 0.18, r * 0.96, 0, r * 0.82);
        ctx.bezierCurveTo(-r * 0.18, r * 0.96, -r * 0.6, r * 1.05, -r * 0.85, r * 0.55);
        ctx.bezierCurveTo(-r * 1.15, -r * 0.2, -r * 0.65, -r * 1.12, 0, -r * 0.76);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.strokeStyle = '#5c3317';
        ctx.lineWidth = r * 0.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.75);
        ctx.quadraticCurveTo(r * 0.08, -r * 1.05, r * 0.18, -r * 1.12);
        ctx.stroke();

        ctx.save();
        ctx.translate(-r * 0.24, -r * 0.95);
        ctx.rotate(-0.45);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.28, r * 0.13, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#27ae60';
        ctx.fill();
        ctx.restore();

        ctx.beginPath();
        ctx.ellipse(-r * 0.36, -r * 0.22, r * 0.16, r * 0.3, -0.35, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.fill();
      },
    },
    {
      id: 'pineapple',
      name: 'Ananas',
      juiceColor: '#f5c518',
      juiceHighlight: '#fff3a1',
      rindColor: '#d48806',
      draw(ctx, r) {
        ctx.fillStyle = '#219653';
        const leaves = [
          [-0.45, -1.22],
          [-0.18, -1.35],
          [0, -1.42],
          [0.18, -1.35],
          [0.45, -1.22],
        ];
        for (const [lx, ly] of leaves) {
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.72);
          ctx.lineTo(lx * r, ly * r);
          ctx.lineTo(lx * r * 0.45, -r * 0.68);
          ctx.closePath();
          ctx.fill();
        }

        const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
        grad.addColorStop(0, '#ffe066');
        grad.addColorStop(0.7, '#f5b700');
        grad.addColorStop(1, '#c97a00');

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, r * 0.06, r * 0.84, r * 0.94, 0, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.clip();

        ctx.strokeStyle = 'rgba(163, 88, 0, 0.45)';
        ctx.lineWidth = r * 0.06;
        for (let i = -3; i <= 3; i++) {
          ctx.beginPath();
          ctx.moveTo(i * r * 0.45 - r, -r);
          ctx.lineTo(i * r * 0.45 + r, r);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(i * r * 0.45 + r, -r);
          ctx.lineTo(i * r * 0.45 - r, r);
          ctx.stroke();
        }
        ctx.restore();

        ctx.beginPath();
        ctx.ellipse(-r * 0.3, -r * 0.2, r * 0.16, r * 0.28, -0.25, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.fill();
      },
    },
    {
      id: 'kiwi',
      name: 'Kiwi',
      juiceColor: '#7bed2f',
      juiceHighlight: '#d4ff9c',
      rindColor: '#7f5539',
      draw(ctx, r) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = '#8b5e3c';
        ctx.fill();

        const grad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.88);
        grad.addColorStop(0, '#c7f984');
        grad.addColorStop(0.5, '#76c820');
        grad.addColorStop(1, '#4c9a12');
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.87, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.26, r * 0.22, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#ecffd1';
        ctx.fill();

        ctx.fillStyle = '#1f1610';
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2;
          const dist = r * 0.44;
          ctx.save();
          ctx.translate(Math.cos(ang) * dist, Math.sin(ang) * dist);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.06, r * 0.032, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      },
    },
  ];

  /* =====================================================================
   * CACHE DE SPRITES OFFSCREEN (zéro shadowBlur / gradients par frame)
   * ===================================================================== */
  const spriteCache = new Map();

  function getFruitSprites(fruitType, radius) {
    const r = Math.round(radius);
    const key = `${fruitType.id}_${r}`;
    if (spriteCache.has(key)) return spriteCache.get(key);

    const pad = Math.ceil(r * 1.65);
    const size = pad * 2;

    // 1. Sprite entier (avec ombre douce pré-rendue une seule fois)
    const whole = document.createElement('canvas');
    whole.width = size;
    whole.height = size;
    const wCtx = whole.getContext('2d');
    wCtx.translate(pad, pad);
    wCtx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    wCtx.beginPath();
    wCtx.arc(2, 6, r * 0.98, 0, Math.PI * 2);
    wCtx.fill();
    fruitType.draw(wCtx, r);

    // 2. Moitié supérieure (side = -1)
    const topHalf = document.createElement('canvas');
    topHalf.width = size;
    topHalf.height = size;
    const tCtx = topHalf.getContext('2d');
    tCtx.translate(pad, pad);
    tCtx.beginPath();
    tCtx.rect(-pad, -pad, size, pad);
    tCtx.clip();
    fruitType.draw(tCtx, r);
    tCtx.strokeStyle = fruitType.juiceHighlight;
    tCtx.lineWidth = 3;
    tCtx.beginPath();
    tCtx.moveTo(-r, 0);
    tCtx.lineTo(r, 0);
    tCtx.stroke();

    // 3. Moitié inférieure (side = +1)
    const bottomHalf = document.createElement('canvas');
    bottomHalf.width = size;
    bottomHalf.height = size;
    const bCtx = bottomHalf.getContext('2d');
    bCtx.translate(pad, pad);
    bCtx.beginPath();
    bCtx.rect(-pad, 0, size, pad);
    bCtx.clip();
    fruitType.draw(bCtx, r);
    bCtx.strokeStyle = fruitType.juiceHighlight;
    bCtx.lineWidth = 3;
    bCtx.beginPath();
    bCtx.moveTo(-r, 0);
    bCtx.lineTo(r, 0);
    bCtx.stroke();

    const entry = { whole, topHalf, bottomHalf, halfSize: pad };
    spriteCache.set(key, entry);
    return entry;
  }

  function drawFruitWhole(ctx, fruitType, radius) {
    const { whole, halfSize } = getFruitSprites(fruitType, radius);
    ctx.drawImage(whole, -halfSize, -halfSize);
  }

  function drawFruitHalf(ctx, fruitType, radius, side) {
    const { topHalf, bottomHalf, halfSize } = getFruitSprites(fruitType, radius);
    ctx.drawImage(side < 0 ? topHalf : bottomHalf, -halfSize, -halfSize);
  }

  /**
   * Décor Dojo Japonais pré-rendu + éléments animés légers
   */
  class DojoBackdrop {
    constructor() {
      this.offscreen = document.createElement('canvas');
      this.lanternSprite = this._createLanternSprite();
      this.width = 0;
      this.height = 0;
      this.petals = [];
      this.splats = [];
    }

    _createLanternSprite() {
      const c = document.createElement('canvas');
      c.width = 140;
      c.height = 160;
      const ctx = c.getContext('2d');
      ctx.translate(70, 0);

      // Corde
      ctx.strokeStyle = '#2d1407';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 58);
      ctx.stroke();

      // Halo lumineux pré-rendu
      const glow = ctx.createRadialGradient(0, 90, 8, 0, 90, 66);
      glow.addColorStop(0, 'rgba(255, 174, 66, 0.34)');
      glow.addColorStop(1, 'rgba(255, 120, 30, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 90, 66, 0, Math.PI * 2);
      ctx.fill();

      // Corps de la lanterne
      const bodyGrad = ctx.createRadialGradient(-4, 86, 4, 0, 90, 34);
      bodyGrad.addColorStop(0, '#ffdf7e');
      bodyGrad.addColorStop(0.45, '#f04a32');
      bodyGrad.addColorStop(1, '#a61c1a');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 90, 23, 30, 0, 0, Math.PI * 2);
      ctx.fill();

      // Nervures
      ctx.strokeStyle = 'rgba(70, 12, 8, 0.4)';
      ctx.lineWidth = 1.5;
      for (const dy of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.moveTo(-21, 90 + dy);
        ctx.quadraticCurveTo(0, 95 + dy, 21, 90 + dy);
        ctx.stroke();
      }

      // Capuchons + pompon
      ctx.fillStyle = '#2a1206';
      ctx.fillRect(-11, 56, 22, 7);
      ctx.fillRect(-10, 117, 20, 6);
      ctx.strokeStyle = '#f5b700';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 123);
      ctx.lineTo(0, 138);
      ctx.stroke();

      return c;
    }

    resize(w, h) {
      this.width = w;
      this.height = h;
      this.offscreen.width = Math.max(1, Math.floor(w));
      this.offscreen.height = Math.max(1, Math.floor(h));
      this._renderStaticWood();

      const targetPetals = w < 640 ? 7 : 14;
      if (this.petals.length !== targetPetals) {
        this.petals = [];
        for (let i = 0; i < targetPetals; i++) {
          this.petals.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: -18 - Math.random() * 20,
            vy: 14 + Math.random() * 18,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 1.4,
            size: 5 + Math.random() * 5,
          });
        }
      }
    }

    _renderStaticWood() {
      const ctx = this.offscreen.getContext('2d');
      const w = this.offscreen.width;
      const h = this.offscreen.height;

      const plankCount = Math.max(7, Math.round(h / 95));
      const plankH = h / plankCount;

      for (let i = 0; i < plankCount; i++) {
        const y = i * plankH;
        const shade = (i % 2 === 0 ? 0 : 8) + ((i * 17) % 10);
        const grad = ctx.createLinearGradient(0, y, 0, y + plankH);
        grad.addColorStop(0, `rgb(${102 + shade}, ${57 + Math.floor(shade * 0.5)}, ${30 + Math.floor(shade * 0.3)})`);
        grad.addColorStop(0.5, `rgb(${118 + shade}, ${67 + Math.floor(shade * 0.5)}, ${35 + Math.floor(shade * 0.3)})`);
        grad.addColorStop(1, `rgb(${84 + shade}, ${45 + Math.floor(shade * 0.5)}, ${23 + Math.floor(shade * 0.3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, y, w, plankH + 1);

        ctx.strokeStyle = 'rgba(42, 18, 6, 0.14)';
        ctx.lineWidth = 1.5;
        for (let g = 0; g < 3; g++) {
          const gy = y + ((g + 0.5) / 3) * plankH;
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(w * 0.33, gy + Math.sin(i + g) * 6, w * 0.66, gy - Math.cos(i + g) * 6, w, gy);
          ctx.stroke();
        }

        ctx.fillStyle = 'rgba(30, 12, 4, 0.55)';
        ctx.fillRect(0, y + plankH - 2, w, 2.5);
      }

      const frameW = Math.min(36, w * 0.035);
      ctx.fillStyle = 'rgba(44, 21, 9, 0.55)';
      ctx.fillRect(0, 0, frameW, h);
      ctx.fillRect(w - frameW, 0, frameW, h);

      ctx.save();
      ctx.translate(w * 0.5, h * 0.56);
      ctx.strokeStyle = 'rgba(255, 224, 150, 0.08)';
      ctx.lineWidth = Math.min(w, h) * 0.025;
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w, h) * 0.24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const vignette = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.15, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      vignette.addColorStop(0, 'rgba(255, 200, 120, 0.14)');
      vignette.addColorStop(0.65, 'rgba(40, 18, 6, 0.08)');
      vignette.addColorStop(1, 'rgba(18, 7, 2, 0.58)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, w, h);
    }

    addSplat(x, y, color) {
      const drops = [];
      const count = this.width < 640 ? 4 : 7;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 10 + Math.random() * 30;
        drops.push({
          dx: Math.cos(ang) * dist,
          dy: Math.sin(ang) * dist,
          r: 4 + Math.random() * 9,
        });
      }
      this.splats.push({ x, y, color, alpha: 0.38, radius: 18 + Math.random() * 14, drops });
      const maxSplats = this.width < 640 ? 8 : 14;
      if (this.splats.length > maxSplats) this.splats.shift();
    }

    update(dt) {
      for (const p of this.petals) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        if (p.x < -20) p.x = this.width + 20;
        if (p.y > this.height + 20) {
          p.y = -20;
          p.x = Math.random() * this.width;
        }
      }

      for (let i = this.splats.length - 1; i >= 0; i--) {
        this.splats[i].alpha -= dt * 0.055;
        if (this.splats[i].alpha <= 0) {
          this.splats.splice(i, 1);
        }
      }
    }

    draw(ctx, timeSec) {
      // 1. Bois pré-rendu
      ctx.drawImage(this.offscreen, 0, 0);

      // 2. Taches de jus
      for (const s of this.splats) {
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        for (const d of s.drops) {
          ctx.moveTo(s.x + d.dx + d.r, s.y + d.dy);
          ctx.arc(s.x + d.dx, s.y + d.dy, d.r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 3. Lanternes pré-rendues (grands écrans)
      if (this.width >= 580) {
        this._drawLantern(ctx, 56, Math.sin(timeSec * 1.4) * 0.06);
        this._drawLantern(ctx, this.width - 56, Math.sin(timeSec * 1.4 + 1.4) * 0.06);
      }

      // 4. Pétales de cerisier
      ctx.fillStyle = 'rgba(255, 198, 214, 0.3)';
      for (const p of this.petals) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawLantern(ctx, x, swayAngle) {
      ctx.save();
      ctx.translate(x, 0);
      ctx.rotate(swayAngle);
      ctx.drawImage(this.lanternSprite, -70, 0);
      ctx.restore();
    }
  }

  global.SchoolNinjaFruits = {
    FRUIT_TYPES,
    drawFruitWhole,
    drawFruitHalf,
    DojoBackdrop,
  };
})(window);
