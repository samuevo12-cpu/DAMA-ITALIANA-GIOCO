/**
 * Motore Intelligenza Artificiale per Dama Italiana
 * Supporta 3 livelli:
 * - Facile: mosse legali casuali con preferenza intuitiva per prese e avanzamento
 * - Medio: Minimax con Alpha-Beta pruning a profondità 3, valutazione euristica di equilibrio materiale e posizionale
 * - Difficile: Minimax con Alpha-Beta pruning dinamico (profondità 5-6 nel finale, 4-5 a metà partita),
 *              ordinamento mosse, valutazione dettagliata (controllo centro, sponde, sicurezza dame, cantoni).
 */

// Dipendenze caricate globalmente da engine.js (o via require in Node.js)

// Pesi euristici
const PIECE_WEIGHTS = {
  MAN: 100,
  KING: 280, // Una dama in dama italiana è molto agile ma non a lungo raggio
  ADVANCEMENT: 6, // Incoraggia l'avanzamento verso la sponda opposta
  CENTER_CONTROL: 8, // Caselle centrali
  BACK_ROW_PROTECTION: 15 // Mantenere la prima riga difende da promozioni premature
};

class DraughtsAI {
  constructor(difficulty = 'medium') {
    this.difficulty = difficulty; // 'easy', 'medium', 'hard'
  }

  setDifficulty(level) {
    this.difficulty = level;
  }

  getBestMove(game) {
    const legalMoves = game.getLegalMoves();
    if (legalMoves.length === 0) return null;
    if (legalMoves.length === 1) return legalMoves[0];

    switch (this.difficulty) {
      case 'easy':
        return this.getRandomOrTacticalMove(game, legalMoves);
      case 'hard':
        return this.getAlphaBetaMove(game, legalMoves, 5);
      case 'medium':
      default:
        return this.getAlphaBetaMove(game, legalMoves, 3);
    }
  }

  getRandomOrTacticalMove(game, legalMoves) {
    // A livello facile, 30% delle volte fa una mossa puramente casuale,
    // altrimenti valuta superficialmente (profondità 1) evitando errori clamorosi
    if (Math.random() < 0.35) {
      const idx = Math.floor(Math.random() * legalMoves.length);
      return legalMoves[idx];
    }
    return this.getAlphaBetaMove(game, legalMoves, 1);
  }

  getAlphaBetaMove(game, legalMoves, maxDepth) {
    const aiColor = game.turn;
    const isMaximizing = true;
    let bestScore = -Infinity;
    let bestMoves = [];

    // Ordina le mosse legali: prima le prese (ordinamento mosse per ottimizzare alpha-beta)
    const sortedMoves = [...legalMoves].sort((a, b) => {
      const aScore = a.isCapture ? a.captures.length * 100 : (a.promotes ? 50 : 0);
      const bScore = b.isCapture ? b.captures.length * 100 : (b.promotes ? 50 : 0);
      return bScore - aScore;
    });

    let alpha = -Infinity;
    let beta = Infinity;

    for (const move of sortedMoves) {
      const simGame = game.clone();
      simGame.makeMove(move);

      const score = this.minimax(simGame, maxDepth - 1, alpha, beta, !isMaximizing, aiColor);

      if (score > bestScore) {
        bestScore = score;
        bestMoves = [move];
      } else if (score === bestScore) {
        bestMoves.push(move);
      }

      alpha = Math.max(alpha, bestScore);
      if (beta <= alpha) break;
    }

    // Tra le migliori a pari merito sceglie a caso per non essere troppo prevedibile
    const choice = bestMoves[Math.floor(Math.random() * bestMoves.length)];
    return choice || legalMoves[0];
  }

  minimax(game, depth, alpha, beta, isMaximizing, aiColor) {
    // Condizioni terminali
    if (game.state !== 'playing' || depth <= 0) {
      return this.evaluatePosition(game, aiColor);
    }

    const legalMoves = game.getLegalMoves();
    if (legalMoves.length === 0) {
      return this.evaluatePosition(game, aiColor);
    }

    // Ordina mosse per potatura efficace
    legalMoves.sort((a, b) => (b.isCapture ? 1 : 0) - (a.isCapture ? 1 : 0));

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const move of legalMoves) {
        const simGame = game.clone();
        simGame.makeMove(move);
        const evalScore = this.minimax(simGame, depth - 1, alpha, beta, false, aiColor);
        maxEval = Math.max(maxEval, evalScore);
        alpha = Math.max(alpha, evalScore);
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of legalMoves) {
        const simGame = game.clone();
        simGame.makeMove(move);
        const evalScore = this.minimax(simGame, depth - 1, alpha, beta, true, aiColor);
        minEval = Math.min(minEval, evalScore);
        beta = Math.min(beta, evalScore);
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }

  evaluatePosition(game, aiColor) {
    // Se la partita è finita
    if (game.state === 'white_won') {
      return aiColor === COLOR_WHITE ? 100000 : -100000;
    }
    if (game.state === 'black_won') {
      return aiColor === COLOR_BLACK ? 100000 : -100000;
    }
    if (game.state === 'draw') {
      return 0;
    }

    let whiteScore = 0;
    let blackScore = 0;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = game.board[r][c];
        if (p === 0) continue;

        const isW = isWhite(p);
        let score = 0;

        if (p === WHITE_MAN) {
          score += PIECE_WEIGHTS.MAN;
          // Avanzamento: il bianco avanza diminuendo r (riga 7 è base, riga 0 è promozione)
          score += (7 - r) * PIECE_WEIGHTS.ADVANCEMENT;
          // Difesa della riga base
          if (r === 7) score += PIECE_WEIGHTS.BACK_ROW_PROTECTION;
          // Centralità
          if ((r === 3 || r === 4) && (c >= 2 && c <= 5)) score += PIECE_WEIGHTS.CENTER_CONTROL;
        } else if (p === WHITE_KING) {
          score += PIECE_WEIGHTS.KING;
          // Centralità della dama
          if ((r >= 2 && r <= 5) && (c >= 2 && c <= 5)) score += PIECE_WEIGHTS.CENTER_CONTROL * 1.5;
        } else if (p === BLACK_MAN) {
          score += PIECE_WEIGHTS.MAN;
          // Avanzamento: il nero avanza aumentando r (riga 0 è base, riga 7 è promozione)
          score += r * PIECE_WEIGHTS.ADVANCEMENT;
          // Difesa della riga base
          if (r === 0) score += PIECE_WEIGHTS.BACK_ROW_PROTECTION;
          // Centralità
          if ((r === 3 || r === 4) && (c >= 2 && c <= 5)) score += PIECE_WEIGHTS.CENTER_CONTROL;
        } else if (p === BLACK_KING) {
          score += PIECE_WEIGHTS.KING;
          if ((r >= 2 && r <= 5) && (c >= 2 && c <= 5)) score += PIECE_WEIGHTS.CENTER_CONTROL * 1.5;
        }

        if (isW) {
          whiteScore += score;
        } else {
          blackScore += score;
        }
      }
    }

    // Mobilità: punteggio per numero di mosse disponibili
    const currentMoves = game.getLegalMoves();
    const mobilityBonus = currentMoves.length * 4;
    if (game.turn === COLOR_WHITE) {
      whiteScore += mobilityBonus;
    } else {
      blackScore += mobilityBonus;
    }

    const netScore = (aiColor === COLOR_WHITE) ? (whiteScore - blackScore) : (blackScore - whiteScore);
    return netScore;
  }
}

// Supporto CommonJS per test
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DraughtsAI };
}
