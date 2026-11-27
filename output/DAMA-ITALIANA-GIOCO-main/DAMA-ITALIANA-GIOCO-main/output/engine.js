/**
 * Dama Italiana - Motore Logico Ufficiale (FID)
 * 
 * Regole rigorose della Dama Italiana:
 * 1. La damiera è 8x8 (64 caselle). Si gioca solo sulle 32 caselle scure.
 * 2. Posizionamento damiera: casella in basso a destra per ciascun giocatore è NERA (scura).
 *    In Italia, convenzionalmente numerata da 1 a 32 oppure mappata con orientamento:
 *    Bianco muove verso l'alto (da riga 7..5 verso 0), Nero verso il basso (da riga 0..2 verso 7).
 *    Casella (7, 7) è scura ("cantone").
 * 3. Pezzi:
 *    - Pedina (Man): muove di 1 passo in diagonale in avanti. Cattura solo in avanti saltando una PEDINA avversaria.
 *      NON PUÒ catturare una Dama!
 *      NON PUÒ mangiare all'indietro!
 *    - Dama (King): muove di 1 passo in diagonale in tutte e 4 le direzioni.
 *      Cattura saltando di 1 casella un pezzo avversario adiacente (pedina o dama) atterrando nella casella libera immediatamente successiva.
 *      (NON ha il raggio lungo della dama internazionale!).
 * 4. Presa obbligatoria:
 *    Se c'è almeno una presa possibile, il giocatore NON può fare una mossa semplice.
 * 5. Criteri di priorità di presa (Regola del "soffio" abolita, presa obbligatoria con priorità):
 *    A. Quantità: Tra più sequenze di presa possibili, è d'obbligo scegliere quella che consente di catturare il MAGGIOR NUMERO di pezzi.
 *    B. Qualità del pezzo catturante: A parità di numero di pezzi catturati, se c'è possibilità di prendere con una dama o con una pedina, è OBBLIGATORIO prendere con la DAMA.
 *    C. Qualità dei pezzi catturati: A parità di pezzi catturati da una Dama, è d'obbligo catturare la sequenza che comprende il MAGGIOR NUMERO di DAME.
 *    D. Ordine di qualità dei pezzi catturati: A parità dei criteri precedenti (entrambe le prese catturano lo stesso numero di pezzi e lo stesso numero di dame), la Dama deve catturare per prima la DAMA rispetto alla pedina.
 * 6. Promozione a Dama:
 *    Una pedina che raggiunge la riga base avversaria diventa Dama.
 *    Se raggiunge l'ultima riga a seguito di una presa e può continuare a prendere COME DAMA, secondo il regolamento italiano la mossa termina subito all'arrivo sull'ultima sponda (diventa dama e il turno finisce, non può proseguire la cattura nello stesso turno).
 * 7. Condizioni di vittoria/fine:
 *    - Il giocatore che non può muovere alcun pezzo ha perso.
 *    - Il giocatore a cui sono stati catturati tutti i pezzi ha perso.
 *    - Pareggio per accordo, ripetizione o dopo 40 mosse senza catture né promozioni (o limite configurabile).
 */

const EMPTY = 0;
const WHITE_MAN = 1;
const WHITE_KING = 2;
const BLACK_MAN = 3;
const BLACK_KING = 4;

const COLOR_WHITE = 'white';
const COLOR_BLACK = 'black';

function isWhite(piece) {
  return piece === WHITE_MAN || piece === WHITE_KING;
}

function isBlack(piece) {
  return piece === BLACK_MAN || piece === BLACK_KING;
}

function isKing(piece) {
  return piece === WHITE_KING || piece === BLACK_KING;
}

function isMan(piece) {
  return piece === WHITE_MAN || piece === BLACK_MAN;
}

function getPieceColor(piece) {
  if (isWhite(piece)) return COLOR_WHITE;
  if (isBlack(piece)) return COLOR_BLACK;
  return null;
}

function isDarkSquare(row, col) {
  // Con orientamento italiano: casella in basso a destra (row 7, col 7) deve essere scura.
  // 7 + 7 = 14 (pari). Quindi row % 2 === col % 2 -> (row + col) % 2 === 0 è SCURA.
  return (row + col) % 2 === 0;
}

class ItalianDraughts {
  constructor() {
    this.board = this.createInitialBoard();
    this.turn = COLOR_WHITE; // Il Bianco muove sempre per primo
    this.history = [];
    this.halfMoveClock = 0; // Per conteggio mosse senza presa / pareggio
    this.state = 'playing'; // 'playing', 'white_won', 'black_won', 'draw'
  }

  createInitialBoard() {
    const board = Array(8).fill(null).map(() => Array(8).fill(EMPTY));
    // Nero posizionato nelle righe 0, 1, 2 sulle caselle scure
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 8; c++) {
        if (isDarkSquare(r, c)) {
          board[r][c] = BLACK_MAN;
        }
      }
    }
    // Bianco posizionato nelle righe 5, 6, 7 sulle caselle scure
    for (let r = 5; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (isDarkSquare(r, c)) {
          board[r][c] = WHITE_MAN;
        }
      }
    }
    return board;
  }

  clone() {
    const copy = new ItalianDraughts();
    copy.board = this.board.map(row => [...row]);
    copy.turn = this.turn;
    copy.history = this.history.map(h => ({
      board: h.board.map(r => [...r]),
      turn: h.turn,
      move: { ...h.move },
      halfMoveClock: h.halfMoveClock,
      state: h.state
    }));
    copy.halfMoveClock = this.halfMoveClock;
    copy.state = this.state;
    return copy;
  }

  getPieceCount() {
    let whiteMen = 0, whiteKings = 0, blackMen = 0, blackKings = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (p === WHITE_MAN) whiteMen++;
        else if (p === WHITE_KING) whiteKings++;
        else if (p === BLACK_MAN) blackMen++;
        else if (p === BLACK_KING) blackKings++;
      }
    }
    return {
      white: { men: whiteMen, kings: whiteKings, total: whiteMen + whiteKings },
      black: { men: blackMen, kings: blackKings, total: blackMen + blackKings }
    };
  }

  /**
   * Genera tutte le mosse legali per il giocatore di turno rispettando
   * rigorosamente le priorità della Dama Italiana.
   */
  getLegalMoves(color = this.turn) {
    if (this.state !== 'playing') return [];

    // 1. Cerca tutte le catture possibili per tutti i pezzi del colore
    const allCaptures = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = this.board[r][c];
        if (getPieceColor(piece) === color) {
          const pieceCaptures = this.findCapturesForPiece(r, c, piece);
          allCaptures.push(...pieceCaptures);
        }
      }
    }

    // Se ci sono catture, la presa è OBBLIGATORIA e bisogna applicare i criteri FID:
    if (allCaptures.length > 0) {
      return this.filterByFIDPriority(allCaptures);
    }

    // 2. Se non ci sono catture, genera le mosse semplici (un passo in diagonale)
    const simpleMoves = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = this.board[r][c];
        if (getPieceColor(piece) === color) {
          const pieceSimple = this.findSimpleMovesForPiece(r, c, piece);
          simpleMoves.push(...pieceSimple);
        }
      }
    }

    return simpleMoves;
  }

  findSimpleMovesForPiece(r, c, piece) {
    const moves = [];
    const color = getPieceColor(piece);
    const directions = [];

    if (isKing(piece)) {
      // Dama: 4 diagonali di 1 passo
      directions.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    } else {
      // Pedina: solo in avanti
      if (color === COLOR_WHITE) {
        directions.push([-1, -1], [-1, 1]); // sale verso riga 0
      } else {
        directions.push([1, -1], [1, 1]);  // scende verso riga 7
      }
    }

    for (const [dr, dc] of directions) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        if (this.board[nr][nc] === EMPTY && isDarkSquare(nr, nc)) {
          const promotes = isMan(piece) && ((color === COLOR_WHITE && nr === 0) || (color === COLOR_BLACK && nr === 7));
          moves.push({
            from: { r, c },
            to: { r: nr, c: nc },
            isCapture: false,
            captures: [],
            path: [{ r, c }, { r: nr, c: nc }],
            promotes
          });
        }
      }
    }

    return moves;
  }

  /**
   * Cerca tutte le sequenze di cattura (anche multiple) per un pezzo.
   */
  findCapturesForPiece(startR, startC, piece) {
    const sequences = [];

    const search = (currR, currC, currentBoard, capturedPieces, path) => {
      const singleCaptures = this.getImmediateCaptures(currR, currC, piece, currentBoard);

      if (singleCaptures.length === 0) {
        if (capturedPieces.length > 0) {
          const color = getPieceColor(piece);
          const lastPos = path[path.length - 1];
          const promotes = isMan(piece) && (
            (color === COLOR_WHITE && lastPos.r === 0) ||
            (color === COLOR_BLACK && lastPos.r === 7)
          );

          sequences.push({
            from: { r: startR, c: startC },
            to: lastPos,
            isCapture: true,
            captures: [...capturedPieces],
            path: [...path],
            promotes,
            actorIsKing: isKing(piece),
            kingCapturesCount: capturedPieces.filter(cp => isKing(cp.piece)).length,
            firstCapturedIsKing: isKing(capturedPieces[0].piece)
          });
        }
        return;
      }

      for (const cap of singleCaptures) {
        // Regola Italiana FID: Se una pedina raggiunge l'ultima traversa con una presa,
        // essa viene promossa a dama e il turno CESSA immediatamente (non può continuare la presa come dama).
        const color = getPieceColor(piece);
        const reachesEnd = isMan(piece) && (
          (color === COLOR_WHITE && cap.to.r === 0) ||
          (color === COLOR_BLACK && cap.to.r === 7)
        );

        if (reachesEnd) {
          const newCaptured = [...capturedPieces, cap];
          const newPath = [...path, cap.to];
          sequences.push({
            from: { r: startR, c: startC },
            to: cap.to,
            isCapture: true,
            captures: newCaptured,
            path: newPath,
            promotes: true,
            actorIsKing: false,
            kingCapturesCount: newCaptured.filter(cp => isKing(cp.piece)).length,
            firstCapturedIsKing: isKing(newCaptured[0].piece)
          });
          continue;
        }

        // Applica mossa su copia della board temporanea
        const nextBoard = currentBoard.map(row => [...row]);
        nextBoard[currR][currC] = EMPTY;
        nextBoard[cap.over.r][cap.over.c] = EMPTY;
        nextBoard[cap.to.r][cap.to.c] = piece;

        search(cap.to.r, cap.to.c, nextBoard, [...capturedPieces, cap], [...path, cap.to]);
      }
    };

    search(startR, startC, this.board, [], [{ r: startR, c: startC }]);
    return sequences;
  }

  /**
   * Identifica le singole prese immediate a 1 salto da una posizione
   */
  getImmediateCaptures(r, c, piece, board) {
    const captures = [];
    const color = getPieceColor(piece);
    const directions = [];

    if (isKing(piece)) {
      // Dama cattura in tutte e 4 le diagonali
      directions.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    } else {
      // PEDINA: in Dama Italiana cattura SOLO in avanti!
      if (color === COLOR_WHITE) {
        directions.push([-1, -1], [-1, 1]);
      } else {
        directions.push([1, -1], [1, 1]);
      }
    }

    for (const [dr, dc] of directions) {
      const overR = r + dr;
      const overC = c + dc;
      const toR = r + 2 * dr;
      const toC = c + 2 * dc;

      if (toR >= 0 && toR < 8 && toC >= 0 && toC < 8) {
        if (!isDarkSquare(toR, toC)) continue;

        const overPiece = board[overR][overC];
        const targetSquare = board[toR][toC];

        if (targetSquare === EMPTY && overPiece !== EMPTY) {
          const overColor = getPieceColor(overPiece);
          if (overColor !== null && overColor !== color) {
            // Regola Dama Italiana: La Pedina NON può MAI catturare una Dama!
            if (isMan(piece) && isKing(overPiece)) {
              continue;
            }
            captures.push({
              over: { r: overR, c: overC },
              to: { r: toR, c: toC },
              piece: overPiece
            });
          }
        }
      }
    }

    return captures;
  }

  /**
   * Applica le 4 regole di priorità della Dama Italiana (FID):
   * 1. Massimo numero di pezzi catturati (quantità).
   * 2. A parità di numero, obbligo di catturare con la Dama anziché con la pedina.
   * 3. A parità tra Dame, la presa che cattura il maggior numero di Dame.
   * 4. A parità di numero di Dame catturate, la presa che cattura per prima una Dama anziché una pedina.
   */
  filterByFIDPriority(moves) {
    if (moves.length === 0) return [];

    // Criterio 1: Massimo numero di pezzi catturati
    let maxPieces = 0;
    for (const m of moves) {
      if (m.captures.length > maxPieces) {
        maxPieces = m.captures.length;
      }
    }
    let filtered = moves.filter(m => m.captures.length === maxPieces);
    if (filtered.length <= 1) return filtered;

    // Criterio 2: A parità di pezzi, priorità alla Dama rispetto alla pedina
    const hasKingActor = filtered.some(m => m.actorIsKing);
    if (hasKingActor) {
      filtered = filtered.filter(m => m.actorIsKing);
    }
    if (filtered.length <= 1) return filtered;

    // Se i pezzi che catturano sono Dame (Criteri 3 e 4 si applicano alle Dame):
    if (filtered[0].actorIsKing) {
      // Criterio 3: Maggior numero di Dame catturate
      let maxKingsCaptured = 0;
      for (const m of filtered) {
        if (m.kingCapturesCount > maxKingsCaptured) {
          maxKingsCaptured = m.kingCapturesCount;
        }
      }
      filtered = filtered.filter(m => m.kingCapturesCount === maxKingsCaptured);
      if (filtered.length <= 1) return filtered;

      // Criterio 4: Cattura per prima una Dama anziché una pedina
      const hasFirstKing = filtered.some(m => m.firstCapturedIsKing);
      if (hasFirstKing) {
        filtered = filtered.filter(m => m.firstCapturedIsKing);
      }
    }

    return filtered;
  }

  /**
   * Esegue una mossa. La mossa deve essere uno degli oggetti restituiti da getLegalMoves.
   */
  makeMove(move) {
    if (this.state !== 'playing') return false;

    // Salva storico
    this.history.push({
      board: this.board.map(r => [...r]),
      turn: this.turn,
      move: { ...move },
      halfMoveClock: this.halfMoveClock,
      state: this.state
    });

    const piece = this.board[move.from.r][move.from.c];
    this.board[move.from.r][move.from.c] = EMPTY;

    // Rimuove eventuali pezzi catturati
    if (move.isCapture && move.captures) {
      for (const cap of move.captures) {
        this.board[cap.over.r][cap.over.c] = EMPTY;
      }
    }

    // Promozione o posizionamento finale
    let finalPiece = piece;
    if (move.promotes) {
      finalPiece = (this.turn === COLOR_WHITE) ? WHITE_KING : BLACK_KING;
    }
    this.board[move.to.r][move.to.c] = finalPiece;

    // Orologio mosse per pareggio (reset su cattura o mossa pedina)
    if (move.isCapture || isMan(piece)) {
      this.halfMoveClock = 0;
    } else {
      this.halfMoveClock++;
    }

    // Cambio turno
    this.turn = (this.turn === COLOR_WHITE) ? COLOR_BLACK : COLOR_WHITE;

    // Controllo fine partita
    this.updateGameState();
    return true;
  }

  undoMove() {
    if (this.history.length === 0) return null;
    const last = this.history.pop();
    this.board = last.board;
    this.turn = last.turn;
    this.halfMoveClock = last.halfMoveClock;
    this.state = last.state;
    return last.move;
  }

  updateGameState() {
    const counts = this.getPieceCount();

    if (counts.white.total === 0) {
      this.state = 'black_won';
      return;
    }
    if (counts.black.total === 0) {
      this.state = 'white_won';
      return;
    }

    // Se il giocatore di turno non ha mosse legali, perde!
    const legalMoves = this.getLegalMoves(this.turn);
    if (legalMoves.length === 0) {
      this.state = (this.turn === COLOR_WHITE) ? 'black_won' : 'white_won';
      return;
    }

    // Regola 40 mosse consecutive senza catture tra sole dame (o 80 semimosse)
    if (this.halfMoveClock >= 80) {
      this.state = 'draw';
      return;
    }

    this.state = 'playing';
  }
}

// Supporto sia ESM che CommonJS per test Node.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    EMPTY,
    WHITE_MAN,
    WHITE_KING,
    BLACK_MAN,
    BLACK_KING,
    COLOR_WHITE,
    COLOR_BLACK,
    isWhite,
    isBlack,
    isKing,
    isMan,
    getPieceColor,
    isDarkSquare,
    ItalianDraughts
  };
}
