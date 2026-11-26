# Dama Italiana - Master Edition (FID)

Videogioco completo, moderno e professionale della **Dama Italiana**, sviluppato secondo le **regole ufficiali della Federazione Italiana Dama (FID)**.

---

## 🎯 Caratteristiche Principali

### 1. Regole Ufficiali della Dama Italiana (FID)
- **Damiera 8x8**: Gioco rigorosamente sulle sole 32 caselle scure con la casella in basso a destra scura ("cantone").
- **12 pedine per giocatore**: Bianco in basso (righe 5-7), Nero in alto (righe 0-2).
- **Movimento delle Pedine**: Solo diagonalmente in avanti di 1 passo.
- **Divieto di presa all'indietro per le pedine**: A differenza della dama internazionale o anglosassone, nella dama italiana le pedine possono mangiare solo in avanti.
- **La Pedina NON mangia la Dama**: Regola cardine della dama italiana; solo una dama può catturare un'altra dama.
- **Movimento e Presa delle Dame**: La dama muove di 1 passo in avanti e all'indietro. Non ha il raggio lungo della dama internazionale.
- **Presa Obbligatoria**: Se esiste una presa legale, il giocatore non può effettuare una mossa semplice.
- **4 Criteri di Priorità di Presa (FID)**:
  1. *Quantità*: Obbligo di scegliere la linea di cattura che prende il maggior numero di pezzi.
  2. *Qualità del pezzo catturante*: A parità di pezzi, obbligo di prendere con la Dama rispetto alla pedina.
  3. *Qualità dei pezzi catturati*: A parità di pezzi catturati da una Dama, obbligo di prendere il maggior numero di Dame.
  4. *Ordine di cattura*: A parità di dame catturate, obbligo di catturare per prima una Dama rispetto a una pedina.
- **Promozione a Dama**: Quando una pedina raggiunge l'ultima sponda diventa Dama. Se vi giunge tramite una presa, il turno si conclude immediatamente senza proseguire come dama.

---

### 2. Modalità di Gioco
1. **Giocatore contro Computer (IA)**:
   - **Facile (Principiante)**: Mosse tattiche immediate con componente amatoriale.
   - **Media (Tattico)**: Algoritmo Minimax con potatura Alpha-Beta a profondità 3.
   - **Difficile (Campione FID)**: Algoritmo Minimax Alpha-Beta a profondità elevata con ordinamento delle mosse per taglio rapido, controllo del centro e difesa della riga base.
2. **Due Giocatori (PvP)**: Possibilità di giocare in 2 sullo stesso dispositivo con interfaccia intuitiva.

---

### 3. Grafica, Effetti e Audio
- **Interfaccia Moderna ed Elegante**: Palette raffinata ispirata al legno e all'ardesia, adatta a schermi desktop, tablet e smartphone (completamente responsive).
- **Tema Scuro / Chiaro**: Selezionabile in un clic con persistenza delle preferenze (`localStorage`).
- **Feedback Visivo e Animazioni**:
  - Evidenziazione in tempo reale delle caselle di destinazione e di cattura.
  - Indicatore pulsante sui pezzi soggetti a **obbligo di presa**.
  - Evidenziazione dorata dell'ultima mossa eseguita.
  - Corona reale animata per la promozione a Dama.
- **Effetti Sonori Realistici (Web Audio API)**:
  - Nessun file MP3 esterno necessario (tutti i suoni sono generati tramite sintesi acustica in tempo reale).
  - Suono mossa su legno.
  - Suono d'impatto per la cattura.
  - Fanfara arpeggiata per la promozione a Dama.
  - Jingle di vittoria.
  - Tono di mossa non valida.
  - Pulsante Mute per disattivare l'audio a piacimento.

---

### 4. Funzionalità Aggiuntive
- **Cronometro** della partita in tempo reale.
- **Contatore dei pezzi** rimanenti (pedine e dame distinte per ciascun colore).
- **Indicatore del turno corrente**.
- **Pulsante Annulla Mossa (Undo)**: Per correggere errori di distrazione.
- **Storico delle mosse** in notazione alfanumerica con auto-scroll.
- **Pausa della partita** e finestra di riepilogo / fine partita con possibilità di esaminare la scacchiera finale.

---

## 🚀 Come Giocare

Basta fare doppio clic sul file [index.html](file:///c:/Users/6-studente12/Desktop/progetto%20gioco/index.html) per aprirlo in qualsiasi browser web (Google Chrome, Microsoft Edge, Firefox, Safari) oppure avviarlo con un qualsiasi server locale.
