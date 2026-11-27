/**
 * Gestore Connessione Peer-to-Peer per Dama Online (WebRTC via PeerJS)
 * Consente di giocare online tra due browser senza server di gioco dedicato.
 */

class DraughtsOnline {
  constructor(app) {
    this.app = app;
    this.peer = null;
    this.conn = null;
    this.myPeerId = null;
    this.roomCode = null;
    this.isHost = false;
    this.isConnected = false;
    this.myColor = null; // COLOR_WHITE o COLOR_BLACK
  }

  initPeer(customCode = null, onReady = null, onError = null) {
    if (this.peer && !this.peer.destroyed) {
      this.peer.destroy();
    }

    // Se fornito customCode, prova a registrare quell'ID su PeerJS Cloud (con prefisso univoco)
    const peerId = customCode ? `dama-it-${customCode}` : `dama-it-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    try {
      this.peer = new Peer(peerId, {
        debug: 1,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' },
            { urls: 'stun:stun.cloudflare.com:3478' }
          ]
        }
      });
    } catch (e) {
      if (onError) onError(e);
      return;
    }

    this.peer.on('open', (id) => {
      this.myPeerId = id;
      // Estrae il codice stanza per comodità (senza prefisso)
      this.roomCode = id.replace('dama-it-', '');
      if (onReady) onReady(this.roomCode);
    });

    this.peer.on('connection', (connection) => {
      // Se siamo già connessi a un avversario, rifiuta altre connessioni
      if (this.conn && this.conn.open) {
        connection.close();
        return;
      }
      this.setupConnection(connection);
    });

    this.peer.on('error', (err) => {
      console.warn('PeerJS error:', err);
      if (onError) onError(err);
      this.app.showToast("Errore di connessione online: " + (err.type || err.message));
    });

    this.peer.on('disconnected', () => {
      if (this.peer && !this.peer.destroyed) {
        this.peer.reconnect();
      }
    });
  }

  createRoom(onRoomCreated, onError) {
    this.isHost = true;
    this.myColor = COLOR_WHITE; // L'host parte col Bianco
    this.initPeer(null, (code) => {
      if (onRoomCreated) onRoomCreated(code);
    }, onError);
  }

  joinRoom(roomCode, onConnected, onError) {
    this.isHost = false;
    this.myColor = COLOR_BLACK; // Chi si unisce gioca col Nero
    const formattedCode = roomCode.trim().toUpperCase();
    const targetPeerId = `dama-it-${formattedCode}`;

    this.initPeer(null, () => {
      const connection = this.peer.connect(targetPeerId, { reliable: true });
      let settled = false;

      const timeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          try { connection.close(); } catch (_) {}
          const err = new Error("Connessione scaduta. Verifica che il codice stanza sia corretto e che entrambi i dispositivi siano connessi.");
          if (onError) onError(err);
          this.app.showToast("Impossibile connettersi alla stanza (timeout).");
        }
      }, 15000);

      this.setupConnection(connection);

      connection.on('open', () => {
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          if (onConnected) onConnected();
        }
      });

      connection.on('error', (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          if (onError) onError(err);
        }
      });
    }, onError);
  }

  setupConnection(connection) {
    this.conn = connection;

    this.conn.on('open', () => {
      this.isConnected = true;
      this.app.onOnlineConnected(this.isHost ? COLOR_WHITE : COLOR_BLACK);
      
      // Invia handshake iniziale
      this.send({
        type: 'handshake',
        color: this.isHost ? COLOR_BLACK : COLOR_WHITE
      });
    });

    this.conn.on('data', (data) => {
      this.handleIncomingData(data);
    });

    this.conn.on('close', () => {
      this.isConnected = false;
      this.app.onOnlineDisconnected();
    });

    this.conn.on('error', (err) => {
      console.error('Connection error:', err);
      this.app.showToast("Errore nella connessione con l'avversario.");
    });
  }

  send(message) {
    if (this.conn && this.conn.open) {
      this.conn.send(message);
    }
  }

  sendMove(move) {
    this.send({
      type: 'move',
      move: move
    });
  }

  sendRestartRequest() {
    this.send({
      type: 'restart_request'
    });
  }

  sendRestartConfirm() {
    this.send({
      type: 'restart_confirm'
    });
  }

  sendRestartDecline() {
    this.send({
      type: 'restart_decline'
    });
  }

  sendRestartDecline() {
    this.send({
      type: 'restart_decline'
    });
  }

  sendAbandon() {
    this.send({
      type: 'abandon'
    });
  }

  handleIncomingData(data) {
    if (!data || !data.type) return;

    switch (data.type) {
      case 'handshake':
        this.app.showToast("Avversario connesso! Buona partita.");
        break;

      case 'move':
        this.app.onOnlineMoveReceived(data.move);
        break;

      case 'abandon':
        this.app.onOnlineAbandonReceived();
        break;

      case 'restart_request':
        this.app.onOnlineRestartRequested();
        break;

      case 'restart_confirm':
        this.app.onOnlineRestartConfirmed();
        break;

      case 'restart_decline':
        this.app.onOnlineRestartDeclined();
        break;

      case 'restart_decline':
        this.app.onOnlineRestartDeclined();
        break;

      default:
        console.log('Ricevuto messaggio online:', data);
    }
  }

  disconnect() {
    if (this.conn) {
      this.conn.close();
      this.conn = null;
    }
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
    this.isConnected = false;
    this.myPeerId = null;
    this.roomCode = null;
  }
}
