import React from 'react';
import { useState } from 'react';

const initialPlayers = [
  { id: 1, name: 'Βάγγος', budget: 100, bets: [] },
  { id: 2, name: 'Παναγιώτης', budget: 100, bets: [] },
  { id: 3, name: 'Μάριος', budget: 100, bets: [] },
  { id: 4, name: 'Κλάιντι', budget: 100, bets: [] },
  { id: 5, name: 'Οριαν', budget: 100, bets: [] },
];

export default function App() {
  const [players, setPlayers] = useState(initialPlayers);
  const [showForm, setShowForm] = useState(false);
  const [playerId, setPlayerId] = useState('1');
  const [description, setDescription] = useState('');
  const [stake, setStake] = useState('');
  const [odds, setOdds] = useState('');
  const [status, setStatus] = useState('open');

  const ranked = players.map(player => {
    const wins = player.bets.filter(b => b.status === 'won').length;
    const losses = player.bets.filter(b => b.status === 'lost').length;
    const played = wins + losses;

    const profit = player.bets.reduce((total, bet) => {
      if (bet.status === 'won') return total + bet.stake * (bet.odds - 1);
      if (bet.status === 'lost') return total - bet.stake;
      return total;
    }, 0);

    const budget = player.budget + profit -
      player.bets.filter(b => b.status === 'open')
        .reduce((sum, b) => sum + b.stake, 0);

    return {
      ...player,
      wins,
      losses,
      profit,
      budget,
      winRate: played ? Math.round(wins / played * 100) : 0
    };
  }).sort((a, b) => b.budget - a.budget);

  function addBet(e) {
    e.preventDefault();

    const amount = Number(stake);
    const odd = Number(odds);

    if (!amount || !odd || amount <= 0 || odd <= 1) return;

    const player = players.find(p => p.id === Number(playerId));
    if (!player) return;

    const reserved = player.bets
      .filter(b => b.status === 'open')
      .reduce((sum, b) => sum + b.stake, 0);

    const profit = player.bets.reduce((sum, b) => {
      if (b.status === 'won') return sum + b.stake * (b.odds - 1);
      if (b.status === 'lost') return sum - b.stake;
      return sum;
    }, 0);

    if (amount > player.budget + profit - reserved) {
      alert('Δεν υπάρχει αρκετό διαθέσιμο budget!');
      return;
    }

    setPlayers(old => old.map(p => p.id === Number(playerId)
      ? {
          ...p,
          bets: [...p.bets, {
            id: Date.now(),
            description,
            stake: amount,
            odds: odd,
            status,
            date: new Date().toLocaleDateString('el-GR')
          }]
        }
      : p
    ));

    setDescription('');
    setStake('');
    setOdds('');
    setStatus('open');
    setShowForm(false);
  }

  return (
    <main className="app">
      <header className="header">
        <div className="brand">
          <div className="brand-icon">🏆</div>
          <div>
            <div className="brand-name">BETTING<span>LEAGUE</span></div>
            <div className="brand-sub">PRIVATE CHAMPIONSHIP</div>
          </div>
        </div>
        <div className="season">SEASON 01</div>
      </header>

      <section className="hero">
        <div className="eyebrow">THE COMPETITION</div>
        <h1>Η κατάταξη<span>.</span></h1>
        <p>Πέντε παίκτες. Ένας πρωταθλητής.</p>

        <div className="hero-stats">
          <div><strong>05</strong><small>PLAYERS</small></div>
          <div><strong>100€</strong><small>START BUDGET</small></div>
          <div><strong>∞</strong><small>COMPETITION</small></div>
        </div>
      </section>

      <section className="leaderboard">
        <div className="section-heading">
          <div>
            <div className="eyebrow">LIVE STANDINGS</div>
            <h2>Leaderboard</h2>
          </div>
          <span className="live"><i /> LIVE</span>
        </div>

        <div className="table-head">
          <span>ΠΑΙΚΤΗΣ</span>
          <span>Ν / Η</span>
          <span>WIN RATE</span>
          <span>BUDGET</span>
        </div>

        {ranked.map((player, index) => (
          <div
            className={`player-row ${index === 0 ? 'first' : ''}`}
            key={player.id}
          >
            <div className="player-info">
              <div className="rank">
                {index === 0 ? '👑' : `0${index + 1}`}
              </div>
              <div>
                <strong>{player.name}</strong>
                <small>{player.bets.length} στοιχήματα</small>
              </div>
            </div>

            <div className="record">
              <b>{player.wins}</b><span> / </span>{player.losses}
            </div>

            <div className="winrate">{player.winRate}%</div>
            <div className="balance">{player.budget.toFixed(2)}€</div>
          </div>
        ))}
      </section>

      <button
        className="add-button"
        onClick={() => setShowForm(true)}
      >
        <span>＋</span> ΝΕΑ ΚΑΤΑΧΩΡΗΣΗ
      </button>

      <section className="history">
        <div className="eyebrow">ACTIVITY</div>
        <h2>Τελευταίες κινήσεις</h2>

        {players.flatMap(p => p.bets.map(b => ({
          ...b,
          player: p.name
        }))).length === 0 ? (
          <div className="empty">
            <div>📊</div>
            <strong>Δεν υπάρχουν ακόμη στοιχήματα</strong>
            <p>Η πρώτη καταχώρηση ξεκινάει το πρωτάθλημα.</p>
          </div>
        ) : (
          players.flatMap(p => p.bets.map(b => ({
            ...b,
            player: p.name
          }))).sort((a, b) => b.id - a.id).map(b => (
            <div className="history-row" key={b.id}>
              <div>
                <strong>{b.player}</strong>
                <small>
                  {b.description || 'Χωρίς περιγραφή'} · {b.date}
                </small>
              </div>
              <div className="history-result">
                <strong>{b.stake}€</strong>
                <small>
                  {b.status === 'won'
                    ? 'ΝΙΚΗ'
                    : b.status === 'lost'
                      ? 'ΗΤΤΑ'
                      : 'ΑΝΟΙΧΤΟ'}
                </small>
              </div>
            </div>
          ))
        )}
      </section>

      <footer>
        BETTING LEAGUE <span>•</span> PRIVATE & FRIENDS
      </footer>

      {showForm && (
        <div
          className="modal-backdrop"
          onClick={() => setShowForm(false)}
        >
          <form
            className="modal"
            onSubmit={addBet}
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-top">
              <div>
                <div className="eyebrow">NEW ENTRY</div>
                <h2>Νέα καταχώρηση</h2>
              </div>
              <button
                type="button"
                className="close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <label>ΠΑΙΚΤΗΣ</label>
            <select
              value={playerId}
              onChange={e => setPlayerId(e.target.value)}
            >
              {players.map(p => (
                <option value={p.id} key={p.id}>{p.name}</option>
              ))}
            </select>

            <label>ΠΕΡΙΓΡΑΦΗ ΑΓΩΝΑ</label>
            <input
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="π.χ. Lakers - Celtics"
            />

            <div className="form-grid">
              <div>
                <label>ΠΟΝΤΑΡΙΣΜΑ (€)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={stake}
                  onChange={e => setStake(e.target.value)}
                  placeholder="10"
                />
              </div>

              <div>
                <label>ΑΠΟΔΟΣΗ</label>
                <input
                  type="number"
                  min="1.01"
                  step="0.01"
                  required
                  value={odds}
                  onChange={e => setOdds(e.target.value)}
                  placeholder="2.00"
                />
              </div>
            </div>

            <label>ΑΠΟΤΕΛΕΣΜΑ</label>
            <select
              value={status}
              onChange={e => setStatus(e.target.value)}
            >
              <option value="open">Ανοιχτό</option>
              <option value="won">Νίκη</option>
              <option value="lost">Ήττα</option>
            </select>

            <button className="submit-button" type="submit">
              ΑΠΟΘΗΚΕΥΣΗ
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
