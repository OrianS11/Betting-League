import React, { useEffect, useState } from 'react';
import { supabase } from './supabase';
export default function App() {
const [session, setSession] = useState(null);
const [authLoading, setAuthLoading] = useState(true);
const [players, setPlayers] = useState([]);
const [showForm, setShowForm] = useState(false);
const [description, setDescription] = useState('');
const [stake, setStake] = useState('');
const [odds, setOdds] = useState('');
const [status, setStatus] = useState('open');
const [email, setEmail] = useState('');
const [password, setPassword] = useState('');
const [busy, setBusy] = useState(false);
const [error, setError] = useState('');
useEffect(() => {
supabase.auth.getSession().then(({ data }) => {
setSession(data.session);
setAuthLoading(false);
});
const { data: listener } = supabase.auth.onAuthStateChange(
(_event, newSession) => {
setSession(newSession);
}
);
return () => listener.subscription.unsubscribe();
}, []);
async function loadData() {
const { data: playerData, error: playerError } =
await supabase.from('players').select('');
if (playerError) throw playerError;
const { data: betData, error: betError } =
await supabase.from('bets').select('');
if (betError) throw betError;
setPlayers(
playerData.map(player => ({
id: player.id,
name: player.display_name,
budget: Number(player.initial_budget),
bets: betData
.filter(bet => bet.user_id === player.id)
.map(bet => ({
id: bet.id,
description: bet.match_description,
stake: Number(bet.stake),
odds: Number(bet.odds),
status: bet.status,
date: new Date(bet.created_at).toLocaleDateString('el-GR')
}))
}))
);
}
useEffect(() => {
if (!session) {
setPlayers([]);
return;
}
let active = true;
async function fetchData() {
try {
setBusy(true);
setError('');
const { data: playerData, error: playerError } =
await supabase.from('players').select('');
if (playerError) throw playerError;
const { data: betData, error: betError } =
await supabase.from('bets').select('');
if (betError) throw betError;
if (!active) return;
setPlayers(
playerData.map(player => ({
id: player.id,
name: player.display_name,
budget: Number(player.initial_budget),
bets: betData
.filter(bet => bet.user_id === player.id)
.map(bet => ({
id: bet.id,
description: bet.match_description,
stake: Number(bet.stake),
odds: Number(bet.odds),
status: bet.status,
date: new Date(bet.created_at).toLocaleDateString('el-GR')
}))
}))
);
} catch (err) {
if (active) setError(err.message);
} finally {
if (active) setBusy(false);
}
}
fetchData();
return () => {
active = false;
};
}, [session]);
async function login(e) {
e.preventDefault();
setError('');
setBusy(true);
const { error } = await supabase.auth.signInWithPassword({
email,
password
});
if (error) setError(error.message);
setBusy(false);
}
async function logout() {
await supabase.auth.signOut();
}
const currentPlayer = players.find(
player => player.id === session?.user?.id
);
const ranked = players.map(player => {
const wins = player.bets.filter(b => b.status === 'won').length;
const losses = player.bets.filter(b => b.status === 'lost').length;
const played = wins + losses;
const profit = player.bets.reduce((total, bet) => {
if (bet.status === 'won')
return total + bet.stake * (bet.odds - 1);
if (bet.status === 'lost')
return total - bet.stake;
return total;
}, 0);
const reserved = player.bets
.filter(b => b.status === 'open')
.reduce((sum, b) => sum + b.stake, 0);
return {
...player,
wins,
losses,
profit,
budget: player.budget + profit - reserved,
winRate: played ? Math.round(wins / played * 100) : 0
};
}).sort((a, b) => b.budget - a.budget);
async function addBet(e) {
e.preventDefault();
const amount = Number(stake);
const odd = Number(odds);
if (!amount || !odd || amount <= 0 || odd <= 1) return;
if (!currentPlayer) {
setError('Δεν βρέθηκε το προφίλ σου.');
return;
}
const playerRank = ranked.find(p => p.id === currentPlayer.id);
if (amount > playerRank.budget) {
setError('Δεν υπάρχει αρκετό διαθέσιμο budget!');
return;
}
setBusy(true);
setError('');
const { error } = await supabase.from('bets').insert({
user_id: session.user.id,
match_description: description,
stake: amount,
odds: odd,
status
});
if (error) {
setError(error.message);
setBusy(false);
return;
}
try {
await loadData();
setDescription('');
setStake('');
setOdds('');
setStatus('open');
setShowForm(false);
} catch (err) {
setError(err.message);
}
setBusy(false);
}
if (authLoading) {
return <main className="app">Φόρτωση...</main>;
}
if (!session) {
return (
<main className="app">
<header className="header">
<div className="brand">
<div className="brand-icon">🏆</div>
<div>
<div className="brand-name">
BETTING<span>LEAGUE</span>
</div>
<div className="brand-sub">PRIVATE CHAMPIONSHIP</div>
</div>
</div>
<div className="season">SEASON 01</div>
</header>
<section className="hero">
<div className="eyebrow">WELCOME BACK</div>
<h1>Σύνδεση<span>.</span></h1>
<p>Μπες στο πρωτάθλημα.</p>
</section>
<form className="modal" onSubmit={login}>
<label>EMAIL</label>
<input
type="email"
required
value={email}
onChange={e => setEmail(e.target.value)}
placeholder="Το email σου"
/>
<label>ΚΩΔΙΚΟΣ</label>
<input
type="password"
required
value={password}
onChange={e => setPassword(e.target.value)}
placeholder="Ο κωδικός σου"
/>
{error && <p>{error}</p>}
<button className="submit-button" disabled={busy}>
{busy ? 'ΣΥΝΔΕΣΗ...' : 'ΣΥΝΔΕΣΗ'}
</button>
</form>
</main>
);
}
const allBets = players.flatMap(p =>
p.bets.map(b => ({ ...b, player: p.name }))
);
return (
<main className="app">
<header className="header">
<div className="brand">
<div className="brand-icon">🏆</div>
<div>
<div className="brand-name">
BETTING<span>LEAGUE</span>
</div>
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
{allBets.length === 0 ? (
<div className="empty">
<div>📊</div>
<strong>Δεν υπάρχουν ακόμη στοιχήματα</strong>
<p>Η πρώτη καταχώρηση ξεκινάει το πρωτάθλημα.</p>
</div>
) : (
[...allBets]
.sort((a, b) => new Date(b.date) - new Date(a.date))
.map(b => (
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
{error && <p>{error}</p>}
<div style={{ textAlign: 'center', margin: '20px 0' }}>
<small>Συνδεδεμένος: {session.user.email}</small>
<br />
<button onClick={logout}>ΑΠΟΣΥΝΔΕΣΗ</button>
</div>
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
<input value={currentPlayer?.name || 'Φόρτωση...'} disabled />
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
{error && <p>{error}</p>}
<button
className="submit-button"
type="submit"
disabled={busy}
>
{busy ? 'ΑΠΟΘΗΚΕΥΣΗ...' : 'ΑΠΟΘΗΚΕΥΣΗ'}
</button>
</form>
</div>
)}
</main>
);
}
