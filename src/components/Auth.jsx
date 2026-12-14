import { useState } from 'react';
import { supabase } from '../lib/supabase.js';

export default function Auth() {
  const [mode, setMode] = useState('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    const { error } = mode === 'in'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (error) setMsg(error.message.includes('Invalid login') ? 'Email sau parolă greșite.' : error.message);
    else if (mode === 'up') setMsg('Cont creat. Dacă ți-a venit un email de confirmare, apasă pe link, apoi intră aici.');
  };

  return (
    <div className="scroll" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <div className="eyebrow">Progres zilnic</div>
      <h1 className="h1">{mode === 'in' ? 'Bine ai revenit' : 'Cont nou'}</h1>
      <p className="quote">Contul ține bifele la fel pe telefon și pe laptop.</p>
      <form onSubmit={submit}>
        <label className="field"><span>Email</span><input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="field"><span>Parolă</span><input className="input" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button type="submit" className="primary" style={{ marginTop: 20, width: '100%' }} disabled={busy}>{mode === 'in' ? 'Intră' : 'Creează contul'}</button>
      </form>
      {msg ? <p className="banner" style={{ marginTop: 14 }}>{msg}</p> : null}
      <button type="button" className="linkBtn" style={{ marginTop: 10, alignSelf: 'flex-start' }} onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(''); }}>
        {mode === 'in' ? 'Nu ai cont? Creează unul' : 'Ai deja cont? Intră'}
      </button>
    </div>
  );
}
