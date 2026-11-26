/**
 * Test Suite per Regole Ufficiali della Dama Italiana (FID)
 */

const {
  ItalianDraughts,
  WHITE_MAN,
  WHITE_KING,
  BLACK_MAN,
  BLACK_KING,
  COLOR_WHITE,
  COLOR_BLACK,
  isDarkSquare
} = require('./engine.js');

let testsPassed = 0;
let testsFailed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ ${message}`);
    testsPassed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    testsFailed++;
  }
}

console.log("--- ESECUZIONE TEST SUITE DAMA ITALIANA ---");

// Test 1: Inizializzazione corretta
console.log("\n1. Test Setup Iniziale e Caselle Scure:");
const game1 = new ItalianDraughts();
assert(isDarkSquare(7, 7) === true, "La casella in basso a destra (7,7) deve essere scura");
assert(isDarkSquare(0, 0) === true, "La casella (0,0) deve essere scura");
const counts1 = game1.getPieceCount();
assert(counts1.white.total === 12 && counts1.white.men === 12, "Bianco inizia con 12 pedine");
assert(counts1.black.total === 12 && counts1.black.men === 12, "Nero inizia con 12 pedine");
assert(game1.turn === COLOR_WHITE, "Il primo turno è del Bianco");

// Test 2: Movimento semplice pedina
console.log("\n2. Test Movimento Semplice e Direzione Pedine:");
const movesWhite = game1.getLegalMoves();
assert(movesWhite.length === 7, `Il bianco deve avere 7 mosse di apertura disponibili (trovate: ${movesWhite.length})`);
// Nessuna pedina bianca può muoversi indietro
const anyBackwards = movesWhite.some(m => m.to.r >= m.from.r);
assert(!anyBackwards, "Nessuna pedina bianca può muovere all'indietro");

// Test 3: Pedina NON mangia Dama (Regola chiave italiana)
console.log("\n3. Test Pedina NON può catturare una Dama:");
const game3 = new ItalianDraughts();
game3.board = Array(8).fill(null).map(() => Array(8).fill(0));
game3.board[4][4] = WHITE_MAN;
game3.board[3][3] = BLACK_KING; // Dama nera
const moves3 = game3.getLegalMoves();
const canCaptureKing = moves3.some(m => m.isCapture && m.captures.some(c => c.over.r === 3 && c.over.c === 3));
assert(!canCaptureKing, "La pedina NON deve poter mangiare la Dama avversaria");

// Test 4: Pedina NON mangia all'indietro (Regola chiave italiana)
console.log("\n4. Test Pedina NON cattura all'indietro:");
const game4 = new ItalianDraughts();
game4.board = Array(8).fill(null).map(() => Array(8).fill(0));
game4.board[3][3] = WHITE_MAN;
game4.board[4][4] = BLACK_MAN; // Nero dietro al bianco
const moves4 = game4.getLegalMoves();
const canCaptureBack = moves4.some(m => m.isCapture && m.to.r > 3);
assert(!canCaptureBack, "La pedina NON deve poter mangiare all'indietro");

// Test 5: Presa obbligatoria
console.log("\n5. Test Presa Obbligatoria:");
const game5 = new ItalianDraughts();
game5.board = Array(8).fill(null).map(() => Array(8).fill(0));
game5.board[5][5] = WHITE_MAN;
game5.board[4][4] = BLACK_MAN;
game5.board[7][1] = WHITE_MAN; // Pedina che potrebbe fare mossa semplice
const moves5 = game5.getLegalMoves();
assert(moves5.length === 1 && moves5[0].isCapture, "Se c'è presa possibile, la presa è obbligatoria e le mosse semplici sono vietate");

// Test 6: Priorità Quantità (maggior numero di pezzi)
console.log("\n6. Test Priorità Quantità (Mangiare il massimo numero di pezzi):");
const game6 = new ItalianDraughts();
game6.board = Array(8).fill(null).map(() => Array(8).fill(0));
// Dama bianca in 6,2
game6.board[6][2] = WHITE_KING;
// Ramo A: cattura singola in 5,3 -> 4,4
game6.board[5][3] = BLACK_MAN;
// Ramo B: cattura doppia in 5,1 -> 4,0 poi 3,1 -> 2,2
game6.board[5][1] = BLACK_MAN;
game6.board[3][1] = BLACK_MAN;
const moves6 = game6.getLegalMoves();
assert(moves6.every(m => m.captures.length === 2), "È obbligatorio scegliere la presa che cattura 2 pezzi invece di 1");

// Test 7: Priorità Qualità Pezzo Catturante (Dama batte Pedina a parità di numero)
console.log("\n7. Test Priorità Pezzo Catturante (A parità di pezzi, Dama ha priorità su Pedina):");
const game7 = new ItalianDraughts();
game7.board = Array(8).fill(null).map(() => Array(8).fill(0));
game7.board[6][2] = WHITE_MAN;  // Pedina bianca
game7.board[5][3] = BLACK_MAN;  // Può essere presa dalla pedina
game7.board[2][6] = WHITE_KING; // Dama bianca
game7.board[3][5] = BLACK_MAN;  // Può essere presa dalla dama
const moves7 = game7.getLegalMoves();
assert(moves7.every(m => m.actorIsKing === true), "A parità di pezzi catturati (1 a 1), è OBBLIGATORIO prendere con la Dama");

// Test 8: Priorità Qualità Pezzi Catturati (Maggior numero di Dame catturate)
console.log("\n8. Test Priorità Qualità Pezzi Catturati (Maggior numero di Dame):");
const game8 = new ItalianDraughts();
game8.board = Array(8).fill(null).map(() => Array(8).fill(0));
game8.board[4][4] = WHITE_KING;
// In direzione nord-est cattura 1 Dama
game8.board[3][5] = BLACK_KING;
// In direzione nord-ovest cattura 1 Pedina
game8.board[3][3] = BLACK_MAN;
const moves8 = game8.getLegalMoves();
assert(moves8.length === 1 && moves8[0].kingCapturesCount === 1, "A parità di pezzi, è obbligatorio mangiare la Dama anziché la pedina");

// Test 9: Priorità Ordine Cattura Dama prima di Pedina
console.log("\n9. Test Priorità Ordine (Prima Dama poi Pedina):");
const game9 = new ItalianDraughts();
game9.board = Array(8).fill(null).map(() => Array(8).fill(0));
game9.board[4][4] = WHITE_KING;
// Ramo 1: Dama poi Pedina
game9.board[3][3] = BLACK_KING;
game9.board[1][1] = BLACK_MAN;
// Ramo 2: Pedina poi Dama
game9.board[3][5] = BLACK_MAN;
game9.board[1][7] = BLACK_KING;
const moves9 = game9.getLegalMoves();
assert(moves9.every(m => m.firstCapturedIsKing === true), "A parità di Dame catturate, bisogna mangiare per prima la Dama");

// Test 10: Promozione e arresto presa
console.log("\n10. Test Promozione a Dama all'ultima riga:");
const game10 = new ItalianDraughts();
game10.board = Array(8).fill(null).map(() => Array(8).fill(0));
game10.board[1][3] = WHITE_MAN;
game10.board[0][2] = 0;
const move10 = game10.getLegalMoves().find(m => m.to.r === 0 && m.to.c === 2);
assert(move10 && move10.promotes === true, "La pedina che arriva alla riga 0 deve promuoversi");
game10.makeMove(move10);
assert(game10.board[0][2] === WHITE_KING, "La pedina è diventata Dama");

console.log(`\nRISULTATO TEST: ${testsPassed} superati, ${testsFailed} falliti.`);
if (testsFailed > 0) {
  process.exit(1);
} else {
  console.log("TUTTI I TEST DELLE REGOLE UFFICIALI SONO STATI SUPERATI CON SUCCESSO!");
}
