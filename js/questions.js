/**
 * Banque pédagogique CM2 (10-11 ans) — Programme français
 * - Mathématiques : génération procédurale intelligente avec réglage de difficulté (facile/moyen/difficile)
 *   et choix individuel des tables de multiplication (2 à 12)
 * - Français : questions variées par sous-catégorie avec filtre des temps de conjugaison
 */
(function (global) {
  'use strict';

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function formatNumber(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
  }

  /** Génère des pièges numériques plausibles et uniques autour de la bonne réponse */
  function buildNumericChoices(answer, candidateOffsets, count = 4) {
    const set = new Set([answer]);
    const shuffledOffsets = shuffle(candidateOffsets);

    for (const delta of shuffledOffsets) {
      if (set.size >= count) break;
      const val = answer + delta;
      if (val > 0 && val !== answer) {
        set.add(val);
      }
    }

    let fallback = 1;
    while (set.size < count) {
      const candidate = answer + (fallback % 2 === 0 ? fallback : -fallback);
      if (candidate > 0) set.add(candidate);
      fallback++;
    }

    return shuffle(Array.from(set)).map((num) => ({
      label: formatNumber(num),
      isCorrect: num === answer,
    }));
  }

  /* =====================================================================
   * MATHÉMATIQUES — GÉNÉRATION PROCÉDURALE CM2 AVEC NIVEAUX & TABLES
   * ===================================================================== */

  function generateAddition(difficulty = 'moyen') {
    let a, b, offsets;

    if (difficulty === 'facile') {
      // Calcul mental rapide : nombres à 1 ou 2 chiffres (ex: 24 + 18, 37 + 9)
      const variant = randInt(0, 2);
      if (variant === 0) {
        a = randInt(12, 65);
        b = randInt(6, 29);
      } else if (variant === 1) {
        a = randInt(15, 75);
        b = randInt(11, 24);
      } else {
        // Dizaines + unités / complément proche de 100
        a = randInt(2, 8) * 10 + randInt(1, 9);
        b = pick([9, 10, 11, 15, 19, 20, 25]);
      }
      offsets = [1, -1, 2, -2, 10, -10, 5, -5, 3, -3];
    } else if (difficulty === 'moyen') {
      // CM2 standard : nombres jusqu'à 100-500 avec retenues simples (ex: 145 + 38)
      const variant = randInt(0, 2);
      if (variant === 0) {
        a = randInt(105, 395);
        b = randInt(15, 95);
      } else if (variant === 1) {
        a = randInt(12, 38) * 10 + pick([0, 5]);
        b = randInt(3, 18) * 10 + pick([0, 5]);
      } else {
        a = randInt(120, 420);
        b = pick([19, 29, 39, 49, 99, 50, 75]);
      }
      offsets = [10, -10, 1, -1, 2, -2, 20, -20, 100, -100, 5, -5];
    } else {
      // Difficile : grands nombres à 3-4 chiffres (ex: 458 + 275, 1250 + 890)
      const variant = randInt(0, 3);
      if (variant === 0) {
        a = randInt(145, 789);
        b = randInt(126, 689);
      } else if (variant === 1) {
        a = randInt(11, 35) * 50;
        b = randInt(5, 22) * 40 + pick([0, 10, 20, 30]);
      } else if (variant === 2) {
        a = randInt(1050, 2850);
        b = randInt(155, 795);
      } else {
        a = randInt(235, 845);
        b = pick([199, 299, 198, 298, 399]);
      }
      offsets = [10, -10, 100, -100, 1, -1, 20, -20, 2, -2, 11, -9];
    }

    const ans = a + b;
    const choices = buildNumericChoices(ans, offsets, 4);

    return {
      subcat: 'additions',
      categoryLabel: 'Maths • Addition',
      prompt: `Calcule : ${formatNumber(a)} + ${formatNumber(b)}`,
      answer: formatNumber(ans),
      choices,
    };
  }

  function generateSubtraction(difficulty = 'moyen') {
    let a, b, offsets;

    if (difficulty === 'facile') {
      // Calcul mental rapide : 1-2 chiffres et compléments à 100 (ex: 45 - 12, 100 - 35)
      const variant = randInt(0, 2);
      if (variant === 0) {
        a = randInt(22, 89);
        b = randInt(5, Math.min(35, a - 6));
      } else if (variant === 1) {
        // Complément à 100
        a = 100;
        b = randInt(12, 88);
      } else {
        a = randInt(30, 95);
        b = pick([9, 10, 11, 15, 19, 20, 25]);
      }
      offsets = [1, -1, 2, -2, 10, -10, 5, -5, 9, -9];
    } else if (difficulty === 'moyen') {
      // CM2 standard : nombres jusqu'à 100-500 avec retenues simples (ex: 250 - 75)
      const variant = randInt(0, 2);
      if (variant === 0) {
        a = randInt(120, 460);
        b = randInt(18, 95);
      } else if (variant === 1) {
        a = pick([200, 250, 300, 400, 500]);
        b = pick([25, 35, 45, 55, 65, 75, 85, 125, 150, 175]);
      } else {
        a = randInt(15, 48) * 10;
        b = randInt(4, Math.min(18, Math.floor(a / 10) - 3)) * 10;
      }
      offsets = [10, -10, 5, -5, 1, -1, 20, -20, 100, -100, 2, -2];
    } else {
      // Difficile : grands nombres à 3-4 chiffres et compléments à 1000
      const variant = randInt(0, 3);
      if (variant === 0) {
        a = 1000;
        b = randInt(115, 885);
      } else if (variant === 1) {
        a = randInt(412, 954);
        b = randInt(128, a - 85);
      } else if (variant === 2) {
        a = randInt(110, 250) * 10;
        b = randInt(25, 95) * 10;
      } else {
        a = randInt(500, 1500);
        b = randInt(145, 489);
      }
      offsets = [10, -10, 100, -100, 1, -1, 2, -2, 9, -9, 20, -20];
    }

    const ans = a - b;
    const choices = buildNumericChoices(ans, offsets, 4);

    return {
      subcat: 'soustractions',
      categoryLabel: 'Maths • Soustraction',
      prompt: `Calcule : ${formatNumber(a)} − ${formatNumber(b)}`,
      answer: formatNumber(ans),
      choices,
    };
  }

  function generateMultiplication(selectedTables) {
    const validTables = Array.isArray(selectedTables)
      ? selectedTables.filter((n) => Number.isInteger(n) && n >= 2 && n <= 12)
      : [];
    const tables = validTables.length > 0 ? validTables : [2, 3, 4, 5, 6, 7, 8, 9, 10];

    // Un facteur appartient obligatoirement aux tables sélectionnées,
    // l'autre est toujours un entier aléatoire entre 2 et 10 inclus.
    const table = pick(tables);
    const factor = randInt(2, 10);
    const swap = Math.random() < 0.45;
    const a = swap ? factor : table;
    const b = swap ? table : factor;
    const ans = a * b;
    const offsets = [table, -table, factor, -factor, 10, -10, 2, -2, 1, -1];

    return {
      subcat: 'multiplications',
      categoryLabel: `Maths • Table de ${table}`,
      prompt: `Calcule : ${a} × ${b}`,
      answer: formatNumber(ans),
      choices: buildNumericChoices(ans, offsets, 4),
    };
  }

  /* =====================================================================
   * FRANÇAIS — BANQUE RICHE CM2 (FILTRABLE PAR TEMPS DE CONJUGAISON)
   * ===================================================================== */

  const CONJUGAISON_BANK = [
    // Présent (9 questions)
    { tense: 'present', q: 'Ils (aller) — Présent', a: 'vont', w: ['allent', 'allons', 'iront'] },
    { tense: 'present', q: 'Tu (prendre) — Présent', a: 'prends', w: ['prend', 'prenais', 'prendras'] },
    { tense: 'present', q: 'Vous (faire) — Présent', a: 'faites', w: ['faisez', 'faisiez', 'ferez'] },
    { tense: 'present', q: 'Vous (dire) — Présent', a: 'dites', w: ['disez', 'disiez', 'direz'] },
    { tense: 'present', q: 'Elle (vouloir) — Présent', a: 'veut', w: ['veus', 'voulait', 'voudra'] },
    { tense: 'present', q: 'Nous (lancer) — Présent', a: 'lançons', w: ['lancons', 'lancions', 'lancerons'] },
    { tense: 'present', q: 'Ils (pouvoir) — Présent', a: 'peuvent', w: ['pouvent', 'pouvaient', 'pourront'] },
    { tense: 'present', q: 'Elle (finir) — Présent', a: 'finit', w: ['finis', 'finie', 'finissait'] },
    { tense: 'present', q: 'Nous (manger) — Présent', a: 'mangeons', w: ['mangons', 'mangions', 'mangerons'] },

    // Imparfait (9 questions)
    { tense: 'imparfait', q: 'Nous (finir) — Imparfait', a: 'finissions', w: ['finissons', 'finissaient', 'finirons'] },
    { tense: 'imparfait', q: 'Nous (être) — Imparfait', a: 'étions', w: ['sommes', 'serons', 'étaient'] },
    { tense: 'imparfait', q: 'Ils (voir) — Imparfait', a: 'voyaient', w: ['voient', 'verront', 'voyions'] },
    { tense: 'imparfait', q: 'Nous (manger) — Imparfait', a: 'mangions', w: ['mangeons', 'mangeions', 'mangerons'] },
    { tense: 'imparfait', q: 'Il (faire) — Imparfait', a: 'faisait', w: ['fesait', 'fait', 'fera'] },
    { tense: 'imparfait', q: 'Ils (vouloir) — Imparfait', a: 'voulaient', w: ['veulent', 'voudront', 'voulions'] },
    { tense: 'imparfait', q: 'Tu (prendre) — Imparfait', a: 'prenais', w: ['prends', 'prenait', 'prendras'] },
    { tense: 'imparfait', q: 'Vous (avoir) — Imparfait', a: 'aviez', w: ['avez', 'aurez', 'avaient'] },
    { tense: 'imparfait', q: 'Je (pouvoir) — Imparfait', a: 'pouvais', w: ['peux', 'pourrai', 'pouvait'] },

    // Futur (9 questions)
    { tense: 'futur', q: 'Ils (avoir) — Futur', a: 'auront', w: ['ont', 'avaient', 'averont'] },
    { tense: 'futur', q: 'Je (pouvoir) — Futur', a: 'pourrai', w: ['pourrais', 'pouvais', 'peux'] },
    { tense: 'futur', q: 'Nous (venir) — Futur', a: 'viendrons', w: ['venirons', 'venions', 'venons'] },
    { tense: 'futur', q: 'Vous (prendre) — Futur', a: 'prendrez', w: ['prenez', 'preniez', 'prenderez'] },
    { tense: 'futur', q: 'Nous (voir) — Futur', a: 'verrons', w: ['voirons', 'voyons', 'voyions'] },
    { tense: 'futur', q: 'Vous (être) — Futur', a: 'serez', w: ['êtes', 'étiez', 'seriez'] },
    { tense: 'futur', q: 'Tu (aller) — Futur', a: 'iras', w: ['alleras', 'vas', 'irais'] },
    { tense: 'futur', q: 'Elle (faire) — Futur', a: 'fera', w: ['faira', 'fait', 'faisait'] },
    { tense: 'futur', q: 'Ils (vouloir) — Futur', a: 'voudront', w: ['vouleront', 'veulent', 'voulaient'] },

    // Passé composé (9 questions)
    { tense: 'passe_compose', q: 'Tu (choisir) — Passé composé', a: 'as choisi', w: ['a choisi', 'es choisi', 'as choisit'] },
    { tense: 'passe_compose', q: 'Elles (aller) — Passé composé', a: 'sont allées', w: ['ont allé', 'sont allés', 'sont allé'] },
    { tense: 'passe_compose', q: 'J\'(avoir) — Passé composé', a: 'ai eu', w: ['ai avait', 'suis eu', 'ai eus'] },
    { tense: 'passe_compose', q: 'Tu (venir) — Passé composé', a: 'es venu', w: ['as venu', 'est venu', 'es venis'] },
    { tense: 'passe_compose', q: 'Nous (faire) — Passé composé', a: 'avons fait', w: ['sommes fait', 'avons fais', 'avons faient'] },
    { tense: 'passe_compose', q: 'Ils (prendre) — Passé composé', a: 'ont pris', w: ['sont pris', 'ont prendu', 'ont prit'] },
    { tense: 'passe_compose', q: 'Elle (voir) — Passé composé', a: 'a vu', w: ['est vue', 'a voit', 'a vue'] },
    { tense: 'passe_compose', q: 'Vous (dire) — Passé composé', a: 'avez dit', w: ['êtes dit', 'avez dis', 'avez dites'] },
    { tense: 'passe_compose', q: 'Nous (finir) — Passé composé', a: 'avons fini', w: ['sommes fini', 'avons finit', 'avons finis'] },
  ];

  const ORTHOGRAPHE_BANK = [
    { q: 'Il ... mangé une pomme rouge.', a: 'a', w: ['à', 'as', 'ont'] },
    { q: 'Nous allons ... la piscine demain.', a: 'à', w: ['a', 'as', 'au'] },
    { q: 'Le chien ... le chat jouent ensemble.', a: 'et', w: ['est', 'es', 'ai'] },
    { q: 'Cette histoire ... vraiment passionnante.', a: 'est', w: ['et', 'es', 'sont'] },
    { q: 'Léo a oublié ... cartable.', a: 'son', w: ['sont', 'ses', 'ont'] },
    { q: 'Les élèves ... prêts pour le départ.', a: 'sont', w: ['son', 'est', 'ont'] },
    { q: 'Tu préfères les pommes ... les poires ?', a: 'ou', w: ['où', 'ont', 'et'] },
    { q: '... as-tu caché ton cahier ?', a: 'Où', w: ['Ou', 'On', 'Ont'] },
    { q: 'Regarde ... magnifique château !', a: 'ce', w: ['se', 'ces', 'ses'] },
    { q: 'Le chat ... lave sur le tapis.', a: 'se', w: ['ce', 'ces', 's\'est'] },
    { q: 'Elle range ... affaires dans son sac.', a: 'ses', w: ['ces', 'c\'est', 's\'est'] },
    { q: 'Regarde ... oiseaux dans le ciel !', a: 'ces', w: ['ses', 'c\'est', 'ce'] },
    { q: '... a gagné le match de basket !', a: 'On', w: ['Ont', 'Son', 'Sont'] },
    { q: 'Mes amis ... un nouveau vélo.', a: 'ont', w: ['on', 'sont', 'est'] },
    { q: 'Accorde : Des chevaux (blanc)', a: 'blancs', w: ['blanc', 'blanches', 'blanche'] },
    { q: 'Accorde : Une (beau) journée d\'été', a: 'belle', w: ['beau', 'bel', 'belles'] },
    { q: 'Accorde : Des (animal) sauvages', a: 'animaux', w: ['animals', 'animal', 'animaus'] },
    { q: 'Accorde : Des fleurs (parfumé)', a: 'parfumées', w: ['parfumés', 'parfumée', 'parfumé'] },
    { q: 'Accorde : De (vieux) châteaux forts', a: 'vieux', w: ['vieils', 'vieilles', 'vieuxs'] },
    { q: 'Accorde : Des histoires (passionnant)', a: 'passionnantes', w: ['passionnants', 'passionnante', 'passionnant'] },
    { q: 'Accorde : Les (journal) du matin', a: 'journaux', w: ['journals', 'journales', 'journau'] },
    { q: 'Accorde : Une boisson (frais)', a: 'fraîche', w: ['frais', 'fraîches', 'fraichement'] },
    { q: 'Accorde : Des gâteaux (délicieux)', a: 'délicieux', w: ['délicieuse', 'délicieuses', 'délicieus'] },
    { q: 'Accorde : Des robes (bleu)', a: 'bleues', w: ['bleus', 'bleu', 'bleue'] },
  ];

  const GRAMMAIRE_BANK = [
    { q: 'Nature du mot en gras : Le petit chat **dort**.', a: 'Verbe', w: ['Nom', 'Adjectif', 'Adverbe'] },
    { q: 'Nature du mot en gras : Un **grand** arbre pousse.', a: 'Adjectif', w: ['Nom', 'Verbe', 'Déterminant'] },
    { q: 'Nature du mot en gras : **Les** enfants courent vite.', a: 'Déterminant', w: ['Pronom', 'Nom', 'Adjectif'] },
    { q: 'Nature du mot en gras : **Nous** révisons nos leçons.', a: 'Pronom', w: ['Déterminant', 'Nom', 'Adverbe'] },
    { q: 'Nature du mot en gras : La tortue avance **lentement**.', a: 'Adverbe', w: ['Adjectif', 'Verbe', 'Nom'] },
    { q: 'Nature du mot en gras : Le **soleil** brille fort.', a: 'Nom', w: ['Adjectif', 'Verbe', 'Pronom'] },
    { q: 'Nature du mot en gras : Elle chante **joyeusement**.', a: 'Adverbe', w: ['Adjectif', 'Nom', 'Verbe'] },
    { q: 'Nature du mot en gras : **Cette** maison est ancienne.', a: 'Déterminant', w: ['Pronom', 'Adjectif', 'Nom'] },
    { q: 'Nature du mot en gras : **Ils** préparent un gâteau.', a: 'Pronom', w: ['Déterminant', 'Nom', 'Verbe'] },
    { q: 'Nature du mot en gras : Une rivière **calme** coule.', a: 'Adjectif', w: ['Nom', 'Adverbe', 'Verbe'] },
    { q: 'Nature du mot en gras : Mon frère **lit** une BD.', a: 'Verbe', w: ['Nom', 'Adjectif', 'Pronom'] },
    { q: 'Nature du mot en gras : Le **renard** traverse le bois.', a: 'Nom', w: ['Verbe', 'Adjectif', 'Déterminant'] },
    { q: 'Nature du mot en gras : Tu arriveras **demain** matin.', a: 'Adverbe', w: ['Nom', 'Adjectif', 'Déterminant'] },
    { q: 'Nature du mot en gras : **Mes** cousins habitent à Lyon.', a: 'Déterminant', w: ['Pronom', 'Adjectif', 'Adverbe'] },
    { q: 'Fonction du groupe en gras : **Le boulanger** pétrit la pâte.', a: 'Sujet', w: ['COD', 'Verbe', 'COI'] },
    { q: 'Fonction du groupe en gras : Clara lit **un roman**.', a: 'COD', w: ['Sujet', 'COI', 'Adjectif'] },
    { q: 'Fonction du groupe en gras : **Les oiseaux** chantent tôt.', a: 'Sujet', w: ['COD', 'COI', 'Adverbe'] },
    { q: 'Fonction du groupe en gras : Léo mange **une pomme**.', a: 'COD', w: ['Sujet', 'Verbe', 'COI'] },
    { q: 'Fonction du groupe en gras : Le chien obéit **à son maître**.', a: 'COI', w: ['Sujet', 'COD', 'Verbe'] },
    { q: 'Fonction du groupe en gras : Paul téléphone **à sa mamie**.', a: 'COI', w: ['COD', 'Sujet', 'Adjectif'] },
    { q: 'Fonction du groupe en gras : Nous regardons **les étoiles**.', a: 'COD', w: ['Sujet', 'COI', 'Verbe'] },
    { q: 'Fonction du groupe en gras : **Ma petite sœur** dessine bien.', a: 'Sujet', w: ['COD', 'COI', 'Verbe'] },
    { q: 'Nature du mot en gras : Le ninja saute **très** haut.', a: 'Adverbe', w: ['Adjectif', 'Déterminant', 'Pronom'] },
    { q: 'Nature du mot en gras : Une **magnifique** lanterne brille.', a: 'Adjectif', w: ['Adverbe', 'Nom', 'Verbe'] },
  ];

  const FRENCH_BANKS = {
    conjugaison: { label: 'Français • Conjugaison', items: CONJUGAISON_BANK },
    orthographe: { label: 'Français • Orthographe', items: ORTHOGRAPHE_BANK },
    grammaire: { label: 'Français • Grammaire', items: GRAMMAIRE_BANK },
  };

  class QuestionProvider {
    constructor() {
      this.decks = {};
    }

    reset() {
      this.decks = {};
    }

    _nextFromFrenchBank(subcat, options = {}) {
      const bank = FRENCH_BANKS[subcat];
      let pool = bank.items;
      let deckKey = subcat;

      if (subcat === 'conjugaison' && Array.isArray(options.tenses) && options.tenses.length > 0) {
        const filtered = bank.items.filter((item) => options.tenses.includes(item.tense));
        if (filtered.length > 0) {
          pool = filtered;
          deckKey = `${subcat}:${options.tenses.slice().sort().join(',')}`;
        }
      }

      if (!this.decks[deckKey] || this.decks[deckKey].length === 0) {
        this.decks[deckKey] = shuffle(pool);
      }
      const item = this.decks[deckKey].pop();
      const distractors = shuffle(item.w).slice(0, 3);
      const choices = shuffle([
        { label: item.a, isCorrect: true },
        ...distractors.map((label) => ({ label, isCorrect: false })),
      ]);

      return {
        subcat,
        categoryLabel: bank.label,
        prompt: item.q,
        answer: item.a,
        choices,
      };
    }

    nextQuestion(enabledSubcats, options = {}) {
      const list = enabledSubcats && enabledSubcats.length > 0 ? enabledSubcats : ['additions'];
      const chosen = pick(list);

      switch (chosen) {
        case 'additions':
          return generateAddition(options.mathDifficulty || 'moyen');
        case 'soustractions':
          return generateSubtraction(options.mathDifficulty || 'moyen');
        case 'multiplications':
          return generateMultiplication(options.tables);
        case 'conjugaison':
        case 'orthographe':
        case 'grammaire':
          return this._nextFromFrenchBank(chosen, options);
        default:
          return generateAddition(options.mathDifficulty || 'moyen');
      }
    }
  }

  /** Transforme le texte contenant **mot** en HTML sécurisé */
  function formatPromptHTML(text) {
    const escaped = String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }

  global.SchoolNinjaQuestions = {
    provider: new QuestionProvider(),
    formatPromptHTML,
    MATH_SUBCATS: ['additions', 'soustractions', 'multiplications'],
    FRENCH_SUBCATS: ['conjugaison', 'orthographe', 'grammaire'],
    ALL_TABLES: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    ALL_TENSES: ['present', 'futur', 'imparfait', 'passe_compose'],
  };
})(window);
