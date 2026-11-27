/**
 * Controller Principale Dama Italiana
 * Gestisce l'interfaccia utente, le viste (Homepage, Gioco, Regole),
 * il ciclo di gioco, le animazioni, il timer, i suoni e il salvataggio in LocalStorage.
 */

// Dipendenze caricate globalmente da engine.js, ai.js e sound.js

class DraughtsApp {
  constructor() {
    this.game = new ItalianDraughts();
    this.ai = new DraughtsAI('medium');
    this.online = new DraughtsOnline(this);

    // Impostazioni salvate in LocalStorage
    this.mode = localStorage.getItem('dama_mode') || 'pve'; // 'pve', 'pvp', o 'online'
    this.difficulty = localStorage.getItem('dama_difficulty') || 'medium';
    this.theme = localStorage.getItem('dama_theme') || 'dark';
    this.pieceTheme = localStorage.getItem('dama_piece_theme') || 'black'; // 'black' o 'red'
    this.soundEnabled = localStorage.getItem('dama_sound_enabled') !== 'false';
    this.animationsEnabled = localStorage.getItem('dama_animations_enabled') !== 'false';
    this.showMovesEnabled = localStorage.getItem('dama_show_moves') !== 'false';

    this.currentView = 'home'; // 'home', 'game', 'rules'
    this.selectedSquare = null; // { r, c }
    this.legalMovesForSelected = [];
    this.isAiThinking = false;
    this.isPaused = false;

    // Timer
    this.timerSeconds = 0;
    this.timerInterval = null;

    // Inizializza audio
    sounds.muted = !this.soundEnabled;
    this.ai.setDifficulty(this.difficulty);

    this.initDOM();
    this.bindEvents();
    this.applyTheme(this.theme);
    this.applySettingsToUI();
  }

  initDOM() {
    // Viste principali
    this.screenHome = document.getElementById('screen-home');
    this.screenGame = document.getElementById('screen-game');
    this.screenRules = document.getElementById('screen-rules');

    // Elementi di gioco
    this.boardEl = document.getElementById('board');
    this.turnIndicatorEl = document.getElementById('turn-indicator');
    this.turnBadgeEl = document.getElementById('turn-badge');
    this.timerEl = document.getElementById('match-timer');
    this.movesHistoryEl = document.getElementById('moves-history');
    this.movesCountBadgeEl = document.getElementById('moves-count-badge');
    this.aiStatusEl = document.getElementById('ai-status');

    // Cards e statistiche giocatori
    this.whiteCardEl = document.getElementById('player-white-card');
    this.blackCardEl = document.getElementById('player-black-card');
    this.player1AvatarEl = document.getElementById('player-1-avatar');
    this.player2AvatarEl = document.getElementById('player-2-avatar');
    this.countWhiteEl = document.getElementById('count-white');
    this.kingsWhiteEl = document.getElementById('kings-white');
    this.countBlackEl = document.getElementById('count-black');
    this.kingsBlackEl = document.getElementById('kings-black');
    this.nameWhiteEl = document.getElementById('name-white');
    this.typeWhiteEl = document.getElementById('type-white');
    this.nameBlackEl = document.getElementById('name-black');
    this.typeBlackEl = document.getElementById('type-black');
    this.gameModeBadgeEl = document.getElementById('game-mode-badge');

    // Modali
    this.modalSettingsEl = document.getElementById('modal-settings');
    this.modalGameoverEl = document.getElementById('modal-gameover');
    this.modalPauseEl = document.getElementById('modal-pause');
    this.modalOnlineEl = document.getElementById('modal-online');
    this.modalQrEl = document.getElementById('modal-qr');
    this.modalRestartRequestEl = document.getElementById('modal-restart-request');
    this.gameoverTitleEl = document.getElementById('gameover-title');
    this.gameoverMessageEl = document.getElementById('gameover-message');
    this.gameoverIconEl = document.getElementById('gameover-icon');
    this.gameoverStatsEl = document.getElementById('gameover-stats');

    // Elementi UI Online
    this.onlineViewChoice = document.getElementById('online-view-choice');
    this.onlineViewWaiting = document.getElementById('online-view-waiting');
    this.onlineViewConnecting = document.getElementById('online-view-connecting');
    this.displayOnlineRoomCode = document.getElementById('display-online-room-code');
    this.inputOnlineRoomCode = document.getElementById('input-online-room-code');

    // Campi impostazioni
    this.settingSoundEl = document.getElementById('setting-sound');
    this.settingDifficultyEl = document.getElementById('setting-difficulty');
    this.settingPieceThemeEl = document.getElementById('setting-piece-theme');
    this.settingAnimationsEl = document.getElementById('setting-animations');
    this.settingShowMovesEl = document.getElementById('setting-show-moves');
  }

  bindEvents() {
    // 1. Navigazione Homepage
    document.getElementById('btn-home-play-ai').addEventListener('click', () => {
      this.mode = 'pve';
      localStorage.setItem('dama_mode', 'pve');
      this.switchView('game');
      this.restartGame();
    });

    document.getElementById('btn-home-play-pvp').addEventListener('click', () => {
      this.mode = 'pvp';
      localStorage.setItem('dama_mode', 'pvp');
      this.online.disconnect();
      this.switchView('game');
      this.restartGame();
    });

    // 1b. Modalità Online
    document.getElementById('btn-home-play-online').addEventListener('click', () => {
      this.openOnlineModal();
    });

    document.getElementById('btn-close-online-modal').addEventListener('click', () => {
      this.modalOnlineEl.classList.remove('active');
      this.online.disconnect();
    });

    document.getElementById('btn-online-create-room').addEventListener('click', () => {
      this.startHostOnlineRoom();
    });

    document.getElementById('btn-online-join-room').addEventListener('click', () => {
      this.joinOnlineRoom();
    });

    document.getElementById('btn-copy-room-code').addEventListener('click', () => {
      const code = this.displayOnlineRoomCode.textContent.trim();
      navigator.clipboard.writeText(code).then(() => {
        this.showToast("Codice copiato negli appunti!");
      }).catch(() => {
        this.showToast("Codice: " + code);
      });
    });

    // 1c. Modale QR Code Mobile
    document.getElementById('btn-home-qr').addEventListener('click', () => {
      this.modalQrEl.classList.add('active');
    });

    document.getElementById('btn-close-qr-modal').addEventListener('click', () => {
      this.modalQrEl.classList.remove('active');
    });

    document.getElementById('btn-home-rules').addEventListener('click', () => {
      this.switchView('rules');
    });

    document.getElementById('btn-home-settings').addEventListener('click', () => {
      this.openSettings();
    });

    // 2. Navigazione Sezione Regole
    document.getElementById('btn-rules-back').addEventListener('click', () => {
      this.switchView(this.previousView || 'home');
    });

    // 3. Header Gioco
    document.getElementById('btn-game-to-home').addEventListener('click', () => {
      if (this.game.state === 'playing' && this.game.history.length > 0) {
        if (confirm("Vuoi davvero tornare al menu principale? La partita in corso andrà persa.")) {
          this.switchView('home');
          this.stopTimer();
        }
      } else {
        this.switchView('home');
        this.stopTimer();
      }
    });

    document.getElementById('btn-theme').addEventListener('click', () => this.toggleTheme());

    document.getElementById('btn-sound').addEventListener('click', (e) => {
      const isMuted = sounds.toggleMute();
      this.soundEnabled = !isMuted;
      localStorage.setItem('dama_sound_enabled', this.soundEnabled);
      this.settingSoundEl.checked = this.soundEnabled;
      e.currentTarget.textContent = isMuted ? '🔇' : '🔊';
      this.showToast(isMuted ? 'Audio disattivato' : 'Audio attivato');
    });

    document.getElementById('btn-game-rules').addEventListener('click', () => {
      this.switchView('rules');
    });

    document.getElementById('btn-game-settings').addEventListener('click', () => {
      this.openSettings();
    });

    document.getElementById('btn-pause').addEventListener('click', () => this.togglePause());

    // 4. Barra Controlli Gioco
    document.getElementById('btn-undo').addEventListener('click', () => this.handleUndo());
    document.getElementById('btn-restart').addEventListener('click', () => {
      if (this.mode === 'online') {
        this.online.sendRestartRequest();
        this.showToast("Richiesta di riavvio inviata all'avversario...");
      } else {
        this.restartGame();
      }
    });
    document.getElementById('btn-abandon').addEventListener('click', () => this.handleAbandon());
    document.getElementById('btn-new-game').addEventListener('click', () => {
      if (this.mode === 'online') {
        this.online.sendRestartRequest();
        this.showToast("Richiesta di nuova partita inviata all'avversario...");
      } else {
        this.openSettings();
      }
    });

    // 5. Modale Impostazioni
    document.getElementById('btn-save-settings').addEventListener('click', () => this.saveSettings());
    document.getElementById('btn-close-settings').addEventListener('click', () => {
      this.modalSettingsEl.classList.remove('active');
    });

    // 6. Modale Fine Partita
    document.getElementById('btn-gameover-rematch').addEventListener('click', () => {
      this.modalGameoverEl.classList.remove('active');
      if (this.mode === 'online') {
        this.online.sendRestartRequest();
        this.showToast("Richiesta di rivincita inviata all'avversario...");
      } else {
        this.restartGame();
      }
    });
    document.getElementById('btn-gameover-review').addEventListener('click', () => {
      this.modalGameoverEl.classList.remove('active');
    });
    document.getElementById('btn-gameover-home').addEventListener('click', () => {
      this.modalGameoverEl.classList.remove('active');
      this.switchView('home');
    });

    // 8. Modale Richiesta Riavvio / Nuova Partita Online
    document.getElementById('btn-accept-restart').addEventListener('click', () => {
      this.modalRestartRequestEl.classList.remove('active');
      this.online.sendRestartConfirm();
      this.restartGame();
      this.showToast("Partita riavviata!");
    });
    document.getElementById('btn-decline-restart').addEventListener('click', () => {
      this.modalRestartRequestEl.classList.remove('active');
      this.online.sendRestartDecline();
      this.showToast("Richiesta rifiutata.");
    });

    // 7. Modale Pausa
    document.getElementById('btn-resume').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-pause-to-home').addEventListener('click', () => {
      this.modalPauseEl.classList.remove('active');
      this.isPaused = false;
      this.switchView('home');
    });
  }

  switchView(viewName) {
    this.previousView = this.currentView;
    this.currentView = viewName;

    this.screenHome.classList.remove('active');
    this.screenGame.classList.remove('active');
    this.screenRules.classList.remove('active');

    if (viewName === 'home') {
      this.screenHome.classList.add('active');
    } else if (viewName === 'game') {
      this.screenGame.classList.add('active');
      this.render();
    } else if (viewName === 'rules') {
      this.screenRules.classList.add('active');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  applyTheme(theme) {
    this.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    document.getElementById('btn-theme').textContent = theme === 'dark' ? '☀️' : '🌙';
    localStorage.setItem('dama_theme', theme);
  }

  toggleTheme() {
    const newTheme = this.theme === 'dark' ? 'light' : 'dark';
    this.applyTheme(newTheme);
  }

  applySettingsToUI() {
    this.settingSoundEl.checked = this.soundEnabled;
    this.settingDifficultyEl.value = this.difficulty;
    this.settingPieceThemeEl.value = this.pieceTheme;
    this.settingAnimationsEl.checked = this.animationsEnabled;
    this.settingShowMovesEl.checked = this.showMovesEnabled;
    document.getElementById('btn-sound').textContent = this.soundEnabled ? '🔊' : '🔇';
  }

  openSettings() {
    this.applySettingsToUI();
    this.modalSettingsEl.classList.add('active');
  }

  saveSettings() {
    this.soundEnabled = this.settingSoundEl.checked;
    this.difficulty = this.settingDifficultyEl.value;
    this.pieceTheme = this.settingPieceThemeEl.value;
    this.animationsEnabled = this.settingAnimationsEl.checked;
    this.showMovesEnabled = this.settingShowMovesEl.checked;

    sounds.muted = !this.soundEnabled;
    this.ai.setDifficulty(this.difficulty);

    localStorage.setItem('dama_sound_enabled', this.soundEnabled);
    localStorage.setItem('dama_difficulty', this.difficulty);
    localStorage.setItem('dama_piece_theme', this.pieceTheme);
    localStorage.setItem('dama_animations_enabled', this.animationsEnabled);
    localStorage.setItem('dama_show_moves', this.showMovesEnabled);

    this.modalSettingsEl.classList.remove('active');
    if (this.mode === 'online') {
      this.online.sendRestartRequest();
      this.showToast("Richiesta di nuova partita inviata all'avversario...");
    } else {
      // Avvia sempre una nuova partita dopo aver salvato le impostazioni
      this.restartGame();
    }
  }

  togglePause() {
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      this.modalPauseEl.classList.add('active');
      this.stopTimer();
    } else {
      this.modalPauseEl.classList.remove('active');
      this.startTimer();
    }
  }

  startTimer() {
    this.stopTimer();
    this.timerInterval = setInterval(() => {
      if (!this.isPaused && this.game.state === 'playing') {
        this.timerSeconds++;
        const mins = String(Math.floor(this.timerSeconds / 60)).padStart(2, '0');
        const secs = String(this.timerSeconds % 60).padStart(2, '0');
        this.timerEl.textContent = `${mins}:${secs}`;
      }
    }, 1000);
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  restartGame() {
    // Chiude qualsiasi modale aperta prima di ripartire
    this.modalSettingsEl.classList.remove('active');
    this.modalGameoverEl.classList.remove('active');
    this.modalPauseEl.classList.remove('active');

    this.game = new ItalianDraughts();
    this.selectedSquare = null;
    this.legalMovesForSelected = [];
    this.isAiThinking = false;
    this.isPaused = false;
    this.timerSeconds = 0;
    this.timerEl.textContent = "00:00";
    this.startTimer();
    this.render();
    this.showToast("Nuova partita avviata!");
  }

  handleAbandon() {
    // Abbandona senza confirm (evita blocchi su file://)
    if (this.game.state !== 'playing' || this.game.history.length === 0) return;
    
    if (this.mode === 'online') {
      this.online.sendAbandon();
      if (this.online.myColor === COLOR_WHITE) {
        this.game.state = 'black_won';
      } else {
        this.game.state = 'white_won';
      }
      this.showToast("Hai abbandonato la partita.");
      this.render();
      return;
    }

    // Chi abbandona assegna la vittoria all'avversario
    if (this.game.turn === COLOR_WHITE) {
      this.game.state = 'black_won';
    } else {
      this.game.state = 'white_won';
    }
    this.render();
  }

  handleUndo() {
    if (this.mode === 'online') {
      this.showToast("L'annullamento non è consentito nelle partite online.");
      return;
    }
    if (this.isAiThinking || this.game.history.length === 0) return;

    if (this.mode === 'pve') {
      if (this.game.history.length >= 2) {
        this.game.undoMove();
        this.game.undoMove();
      } else {
        this.game.undoMove();
      }
    } else {
      this.game.undoMove();
    }

    this.selectedSquare = null;
    this.legalMovesForSelected = [];
    sounds.playMove();
    this.render();
    this.showToast("Mossa annullata");
  }

  render() {
    this.renderBoard();
    this.renderSidebar();
    this.checkGameStatus();
  }

  renderBoard() {
    this.boardEl.innerHTML = '';
    const allLegalMoves = this.game.getLegalMoves();
    const mustCapture = allLegalMoves.length > 0 && allLegalMoves[0].isCapture;

    // Ultima mossa per evidenziazione e rilevamento promozione
    const lastHistory = this.game.history[this.game.history.length - 1];
    const lastMove = lastHistory ? lastHistory.move : null;

    // La casella di promozione: solo la pedina appena promossa riceve l'animazione corona
    const justPromotedR = lastMove && lastMove.promotes ? lastMove.to.r : -1;
    const justPromotedC = lastMove && lastMove.promotes ? lastMove.to.c : -1;

    const pieceColor2Class = this.pieceTheme === 'red' ? 'red' : 'black';

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const squareEl = document.createElement('div');
        const dark = isDarkSquare(r, c);
        squareEl.className = `square ${dark ? 'dark' : 'light'}`;
        squareEl.dataset.r = r;
        squareEl.dataset.c = c;
        squareEl.setAttribute('role', 'gridcell');

        // Evidenziazione ultima mossa
        if (this.showMovesEnabled && lastMove) {
          if ((lastMove.from.r === r && lastMove.from.c === c) ||
              (lastMove.to.r === r && lastMove.to.c === c)) {
            squareEl.classList.add('highlight-last-move');
          }
        }

        // Casella selezionata
        if (this.selectedSquare && this.selectedSquare.r === r && this.selectedSquare.c === c) {
          squareEl.classList.add('highlight-selected');
        }

        // Destinazioni consentite
        if (this.showMovesEnabled && this.legalMovesForSelected.length > 0) {
          const targetMove = this.legalMovesForSelected.find(m => m.to.r === r && m.to.c === c);
          if (targetMove) {
            if (targetMove.isCapture) {
              squareEl.classList.add('highlight-capture');
            } else {
              squareEl.classList.add('highlight-move');
            }
          }
        }

        // Pezzo se presente
        const piece = this.game.board[r][c];
        if (piece !== EMPTY) {
          const pieceEl = document.createElement('div');
          const color = getPieceColor(piece);
          const king = isKing(piece);
          const visualClass = color === COLOR_WHITE ? 'white' : pieceColor2Class;

          // Aggiunge 'just-promoted' solo alla pedina appena diventata dama
          const isJustPromoted = king && r === justPromotedR && c === justPromotedC;
          pieceEl.className = `piece ${visualClass} ${king ? 'king' : ''} ${isJustPromoted ? 'just-promoted' : ''}`.trim();

          // Obbligo di presa
          if (this.showMovesEnabled && mustCapture && color === this.game.turn) {
            const hasCapture = allLegalMoves.some(m => m.from.r === r && m.from.c === c);
            if (hasCapture) {
              pieceEl.classList.add('must-capture');
              pieceEl.title = "Presa obbligatoria!";
            }
          }

          squareEl.appendChild(pieceEl);
        }

        squareEl.addEventListener('click', () => this.handleSquareClick(r, c));
        this.boardEl.appendChild(squareEl);
      }
    }
  }

  renderSidebar() {
    const counts = this.game.getPieceCount();
    this.countWhiteEl.textContent = counts.white.total;
    this.kingsWhiteEl.textContent = `${counts.white.kings} ${counts.white.kings === 1 ? 'dama' : 'dame'}`;
    this.countBlackEl.textContent = counts.black.total;
    this.kingsBlackEl.textContent = `${counts.black.kings} ${counts.black.kings === 1 ? 'dama' : 'dame'}`;

    const color2Name = this.pieceTheme === 'red' ? 'Rosso' : 'Nero';
    this.player2AvatarEl.className = `player-avatar ${this.pieceTheme === 'red' ? 'red' : 'black'}`;

    // Aggiornamento turno e classi attive
    if (this.game.turn === COLOR_WHITE) {
      this.whiteCardEl.classList.add('active-turn');
      this.blackCardEl.classList.remove('active-turn');
      this.turnIndicatorEl.textContent = "Tocca al Bianco";
      this.turnIndicatorEl.style.background = "#ffffff";
      this.turnIndicatorEl.style.color = "#0f172a";
      this.turnBadgeEl.textContent = "Turno: Bianco";
      this.turnBadgeEl.className = "turn-badge white";
    } else {
      this.blackCardEl.classList.add('active-turn');
      this.whiteCardEl.classList.remove('active-turn');
      this.turnIndicatorEl.textContent = `Tocca al ${color2Name}`;
      this.turnIndicatorEl.style.background = "var(--accent-gold)";
      this.turnIndicatorEl.style.color = "#0f172a";
      this.turnBadgeEl.textContent = `Turno: ${color2Name}`;
      this.turnBadgeEl.className = "turn-badge black";
    }

    // Modalità e tipo avversario
    if (this.mode === 'online') {
      const isMyTurn = this.game.turn === this.online.myColor;
      this.gameModeBadgeEl.textContent = `ONLINE (${this.online.roomCode || 'LOBBY'})`;
      const isHost = this.online.isHost;
      this.nameWhiteEl.textContent = isHost ? "Bianco (Tu)" : "Bianco (Avversario)";
      this.typeWhiteEl.textContent = isHost ? "Online (Locale)" : "Online (Remoto)";
      this.nameBlackEl.textContent = !isHost ? `${color2Name} (Tu)` : `${color2Name} (Avversario)`;
      this.typeBlackEl.textContent = !isHost ? "Online (Locale)" : "Online (Remoto)";
      this.aiStatusEl.textContent = isMyTurn ? "Tocca a te muovere!" : "In attesa della mossa dell'avversario...";
    } else if (this.mode === 'pvp') {
      this.gameModeBadgeEl.textContent = "DUE GIOCATORI";
      this.nameWhiteEl.textContent = "Bianco (Giocatore 1)";
      this.typeWhiteEl.textContent = "Umano";
      this.nameBlackEl.textContent = `${color2Name} (Giocatore 2)`;
      this.typeBlackEl.textContent = "Umano";
    } else {
      this.gameModeBadgeEl.textContent = "VS COMPUTER";
      this.nameWhiteEl.textContent = "Bianco (Tu)";
      this.typeWhiteEl.textContent = "Giocatore Umano";
      this.nameBlackEl.textContent = `${color2Name} (Computer)`;
      const diffMap = { easy: 'Principiante', medium: 'Tattico', hard: 'Campione FID' };
      this.typeBlackEl.textContent = `Difficoltà: ${diffMap[this.difficulty] || 'Media'}`;
    }

    // Cronologia mosse
    this.renderMovesHistory();

    // Stato pulsante annulla
    const btnUndo = document.getElementById('btn-undo');
    btnUndo.disabled = this.game.history.length === 0 || this.isAiThinking;
  }

  renderMovesHistory() {
    this.movesCountBadgeEl.textContent = `${this.game.history.length} mosse`;
    if (this.game.history.length === 0) {
      this.movesHistoryEl.innerHTML = `<div class="empty-moves-text">Nessuna mossa registrata</div>`;
      return;
    }

    this.movesHistoryEl.innerHTML = '';
    const color2Icon = this.pieceTheme === 'red' ? '🔴' : '⚫';

    for (let i = 0; i < this.game.history.length; i += 2) {
      const moveNum = Math.floor(i / 2) + 1;
      const whiteHist = this.game.history[i];
      const blackHist = this.game.history[i + 1];

      const row = document.createElement('div');
      row.className = 'move-entry';

      const whiteNotation = this.formatMoveNotation(whiteHist.move);
      const blackNotation = blackHist ? this.formatMoveNotation(blackHist.move) : '';

      row.innerHTML = `
        <span style="color: var(--text-secondary);">${moveNum}.</span>
        <span style="font-weight: 600;">⚪ ${whiteNotation}</span>
        <span style="font-weight: 600;">${blackNotation ? color2Icon + ' ' + blackNotation : ''}</span>
      `;
      this.movesHistoryEl.appendChild(row);
    }

    this.movesHistoryEl.scrollTop = this.movesHistoryEl.scrollHeight;
  }

  formatMoveNotation(move) {
    if (!move) return '';
    const fromStr = `${String.fromCharCode(65 + move.from.c)}${8 - move.from.r}`;
    const toStr = `${String.fromCharCode(65 + move.to.c)}${8 - move.to.r}`;
    const sym = move.isCapture ? 'x' : '-';
    const kingSym = move.promotes ? '👑' : '';
    return `${fromStr}${sym}${toStr}${kingSym}`;
  }

  handleSquareClick(r, c) {
    if (this.isAiThinking || this.isPaused || this.game.state !== 'playing') {
      return;
    }

    // Se giochiamo contro l'IA e tocca all'IA (Nero), blocca click
    if (this.mode === 'pve' && this.game.turn === COLOR_BLACK) {
      return;
    }

    // Se giochiamo online e non è il nostro colore/turno, blocca click
    if (this.mode === 'online') {
      if (!this.online.isConnected || this.game.turn !== this.online.myColor) {
        return;
      }
    }

    const clickedPiece = this.game.board[r][c];
    const pieceColor = getPieceColor(clickedPiece);

    // 1. Destinazione valida del pezzo già selezionato
    if (this.selectedSquare) {
      const chosenMove = this.legalMovesForSelected.find(m => m.to.r === r && m.to.c === c);
      if (chosenMove) {
        this.executeMove(chosenMove);
        return;
      }
    }

    // 2. Selezione di un proprio pezzo
    if (pieceColor === this.game.turn) {
      const allLegalMoves = this.game.getLegalMoves();
      const pieceMoves = allLegalMoves.filter(m => m.from.r === r && m.from.c === c);

      if (pieceMoves.length > 0) {
        this.selectedSquare = { r, c };
        this.legalMovesForSelected = pieceMoves;
        sounds.playMove();
        this.render();
      } else {
        const hasCaptures = allLegalMoves.some(m => m.isCapture);
        if (hasCaptures) {
          this.showToast("Presa obbligatoria! Devi muovere un pezzo soggetto a cattura.");
        } else {
          this.showToast("Questo pezzo non ha mosse legali consentite.");
        }
        sounds.playInvalid();
      }
    } else {
      this.selectedSquare = null;
      this.legalMovesForSelected = [];
      this.render();
    }
  }

  executeMove(move, isRemote = false) {
    const wasPromoted = move.promotes;
    const isCap = move.isCapture;

    this.game.makeMove(move);
    this.selectedSquare = null;
    this.legalMovesForSelected = [];

    // Se mossa locale in modalità online, inviala all'avversario
    if (this.mode === 'online' && !isRemote) {
      this.online.sendMove(move);
    }

    // Suoni ed effetti visivi
    if (wasPromoted) {
      sounds.playKingPromotion();
      this.showToast("👑 Promozione a DAMA!");
    } else if (isCap) {
      sounds.playCapture();
    } else {
      sounds.playMove();
    }

    this.render();

    // Turno IA
    if (this.game.state === 'playing' && this.mode === 'pve' && this.game.turn === COLOR_BLACK) {
      this.triggerAIMove();
    }
  }

  triggerAIMove() {
    this.isAiThinking = true;
    this.aiStatusEl.textContent = "L'IA sta valutando le mosse migliori...";

    const delay = this.animationsEnabled ? 450 : 100;
    setTimeout(() => {
      const bestMove = this.ai.getBestMove(this.game);
      if (bestMove) {
        this.executeMove(bestMove);
        this.aiStatusEl.textContent = `Ultima mossa IA: ${this.formatMoveNotation(bestMove)}`;
      }
      this.isAiThinking = false;
      this.render();
    }, delay);
  }

  checkGameStatus() {
    if (this.game.state === 'playing') return;

    this.stopTimer();
    const color2Name = this.pieceTheme === 'red' ? 'ROSSO' : 'NERO';
    const totalMoves = this.game.history.length;
    const timeFormatted = this.timerEl.textContent;

    this.gameoverStatsEl.innerHTML = `
      <div><strong>Mosse Totali:</strong> ${totalMoves}</div>
      <div><strong>Tempo di Gioco:</strong> ${timeFormatted}</div>
      <div><strong>Modalità:</strong> ${this.mode === 'pve' ? 'Vs Computer' : 'Due Giocatori'}</div>
    `;

    if (this.game.state === 'white_won') {
      const isOnlineLoss = this.mode === 'online' && this.online.myColor !== COLOR_WHITE;
      if (isOnlineLoss) {
        sounds.playDefeat();
        this.gameoverIconEl.textContent = "😔";
        this.gameoverTitleEl.textContent = "HAI PERSO! (VITTORIA DEL BIANCO)";
        this.gameoverMessageEl.textContent = "L'avversario (Bianco) ha vinto questa partita.";
      } else {
        sounds.playVictory();
        this.gameoverIconEl.textContent = "🏆";
        this.gameoverTitleEl.textContent = "VITTORIA DEL BIANCO!";
        this.gameoverMessageEl.textContent = this.mode === 'pve'
          ? "Congratulazioni, hai sconfitto il computer!"
          : (this.mode === 'online'
            ? "Congratulazioni, hai vinto la partita online!"
            : "Il Giocatore 1 (Bianco) ha trionfato sulla damiera!");
      }
      this.modalGameoverEl.classList.add('active');
    } else if (this.game.state === 'black_won') {
      const isLoss = this.mode === 'pve' || (this.mode === 'online' && this.online.myColor !== COLOR_BLACK);
      if (isLoss) {
        sounds.playDefeat();
        this.gameoverIconEl.textContent = this.mode === 'pve' ? "🤖" : "😔";
        this.gameoverTitleEl.textContent = this.mode === 'pve'
          ? `VITTORIA DEL ${color2Name}!`
          : `HAI PERSO! (VITTORIA DEL ${color2Name})`;
        this.gameoverMessageEl.textContent = this.mode === 'pve'
          ? "Il computer ha vinto questa partita. Ritenta con una nuova strategia!"
          : `L'avversario (${color2Name}) ha vinto questa partita.`;
      } else {
        sounds.playVictory();
        this.gameoverIconEl.textContent = "🏆";
        this.gameoverTitleEl.textContent = `VITTORIA DEL ${color2Name}!`;
        this.gameoverMessageEl.textContent = this.mode === 'online'
          ? "Congratulazioni, hai vinto la partita online!"
          : `Il Giocatore 2 (${color2Name}) ha trionfato sulla damiera!`;
      }
      this.modalGameoverEl.classList.add('active');
    } else if (this.game.state === 'draw') {
      this.gameoverIconEl.textContent = "🤝";
      this.gameoverTitleEl.textContent = "PARTITA PATTA (PAREGGIO)";
      this.gameoverMessageEl.textContent = "Nessun giocatore può prevalere. Raggiunto il limite regolamentare di mosse.";
      this.modalGameoverEl.classList.add('active');
    }
  }

  // ==========================================
  // METODI MULTIPLAYER ONLINE
  // ==========================================
  openOnlineModal() {
    this.onlineViewChoice.style.display = 'block';
    this.onlineViewWaiting.style.display = 'none';
    this.onlineViewConnecting.style.display = 'none';
    this.inputOnlineRoomCode.value = '';
    this.modalOnlineEl.classList.add('active');
  }

  startHostOnlineRoom() {
    this.onlineViewChoice.style.display = 'none';
    this.onlineViewWaiting.style.display = 'block';
    this.displayOnlineRoomCode.textContent = "ATTENDI...";

    this.online.createRoom((roomCode) => {
      this.displayOnlineRoomCode.textContent = roomCode;
      this.showToast(`Stanza creata! Codice: ${roomCode}`);
    }, (err) => {
      this.showToast("Errore creazione stanza: " + err);
      this.openOnlineModal();
    });
  }

  joinOnlineRoom() {
    const code = this.inputOnlineRoomCode.value.trim().toUpperCase();
    if (!code) {
      this.showToast("Inserisci prima il codice stanza!");
      return;
    }

    this.onlineViewChoice.style.display = 'none';
    this.onlineViewConnecting.style.display = 'block';

    this.online.joinRoom(code, () => {
      this.showToast("Connesso alla stanza " + code + "!");
    }, (err) => {
      this.showToast("Impossibile connettersi alla stanza.");
      this.openOnlineModal();
    });
  }

  onOnlineConnected(myColor) {
    this.modalOnlineEl.classList.remove('active');
    this.mode = 'online';
    this.switchView('game');
    this.restartGame();
    if (myColor === COLOR_WHITE) {
      this.showToast("Sei il BIANCO! Fai la prima mossa.");
    } else {
      this.showToast("Sei il NERO/ROSSO! In attesa della prima mossa del Bianco...");
    }
  }

  onOnlineDisconnected() {
    this.showToast("L'avversario si è disconnesso!");
    if (this.game.state === 'playing') {
      this.game.state = this.online.myColor === COLOR_WHITE ? 'white_won' : 'black_won';
      this.render();
    }
  }

  onOnlineMoveReceived(move) {
    sounds.playMove();
    this.executeMove(move, true);
  }

  onOnlineAbandonReceived() {
    this.showToast("L'avversario ha abbandonato la partita!");
    if (this.online.myColor === COLOR_WHITE) {
      this.game.state = 'white_won';
    } else {
      this.game.state = 'black_won';
    }
    this.render();
  }

  onOnlineRestartRequested() {
    document.getElementById('modal-restart-request').classList.add('active');
  }

  onOnlineRestartConfirmed() {
    this.modalGameoverEl.classList.remove('active');
    this.restartGame();
    this.showToast("L'avversario ha accettato! Buona partita.");
  }

  onOnlineRestartDeclined() {
    this.showToast("L'avversario ha rifiutato la richiesta.");
  }

  onOnlineRestartDeclined() {
    this.showToast("L'avversario ha rifiutato la richiesta.");
  }

  showToast(message) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      if (toast.parentElement) toast.remove();
    }, 3000);
  }
}

// Avvio applicazione
window.addEventListener('DOMContentLoaded', () => {
  new DraughtsApp();
});