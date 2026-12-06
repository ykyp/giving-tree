// A letter to Santa, as the one person chosen as Santa sees it. A sealed envelope first; the words only after "Open the
// letter", which makes the letter theirs: no other phone can open it afterwards. Looking opens nothing.
//   LetterBody  the envelope and the letter, used at the postbox in the village and on the plain page
//   Letter      /s/<key> as a plain page, for phones without 3D (or /s/<key>?plain)
import { useEffect, useState } from 'react'
import { bootApi, get, post } from '../lib/api'
import { SITE, STAMPS } from '../../shared/copy.js'

/**
 * `first` is what looking at the letter returned ({ from, santa, tree, state, text?, readAt? }).
 * `onWrite` / `onLeave`, when given, replace the links (in the village they open the desk or just close this).
 * `onOpened` is called once the seal is broken, for a sound.
 */
export function LetterBody({ token, first, onWrite, onLeave, onOpened }) {
  const [d, setD] = useState(first), [state, setState] = useState(first.state), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [asking, setAsking] = useState(false)
  const open = async () => { if (busy) return; setBusy(true); setErr('')
    try { const [l] = await Promise.all([post(`letter/${token}/open`), new Promise(r => setTimeout(r, 650))]); setD(x => ({ ...x, ...l })); setState('open'); onOpened?.() }
    catch (e) { if (e.code === 'taken') setState('taken'); else if (e.code === 'no_letter') setState('missing'); else setErr("That didn't open. Check your connection and try again.") } setBusy(false) }
  // Santa's answer: one of three stamps, thumped onto the letter. The writer sees it at their desk.
  const [stamp, setStamp] = useState(first.stamp || null)
  const answer = async k => { const was = stamp; setStamp(k); setErr(''); try { await post(`letter/${token}/stamp`, { stamp: k }) } catch (e) { setStamp(was); setErr("That didn't send. Try again.") } }
  const report = async () => { setBusy(true); try { await post(`letter/${token}/report`); setState('reported') } catch (e) { setErr("That didn't work. Try again."); setBusy(false) } }
  const write = label => onWrite ? <button type="button" className="btn primary" onClick={onWrite}>{label}</button> : <a className="btn primary" href={`/santa?at=${d.tree.slug}`}>{label}</a>
  const leave = onLeave ? <button type="button" className="btn ghost" onClick={onLeave}>Walk around</button> : <a className="btn ghost" href={`/t/${d.tree.slug}`}>See {d.tree.name}</a>
  // the words arrive a few at a time, as if being read by candlelight; the whole letter is there within four seconds
  const words = String(d.text || '').split(/(\s+)/), gap = Math.min(55, 3600 / Math.max(1, words.length))
  const paper = <article className="letter" aria-label={`${d.from}'s letter to Santa`}>
    <p className="lt-hi">Dear Santa,</p>
    <p className="lt-body" aria-label={d.text}>{words.map((w, i) => /^\s+$/.test(w) ? w : <span key={i} className="lt-w" aria-hidden="true" style={{ animationDelay: `${Math.round(500 + i * gap)}ms` }}>{w}</span>)}</p>
    <p className="lt-sign">{d.from}</p>
    {stamp && <span className="stamp" key={stamp} role="img" aria-label={`Santa's answer: ${STAMPS[stamp]}`}>{STAMPS[stamp]}</span>}
  </article>

  if (state === 'missing') return <><h1>We couldn't find that letter</h1><p className="lede">It may have been removed, or the link may be incomplete.</p>{leave}</>
  if (state === 'reported') return <><h1>The letter is gone</h1><p className="lede">Nobody can read it now. Thank you for telling us.</p>{leave}</>
  if (state === 'sealed') return <>
    <button type="button" className={'env sealed big' + (busy ? ' opening' : '')} aria-label="Open the letter" onClick={open}><i /></button>
    <h1>{d.from} has written to Santa</h1>
    <p className="lede">This year Santa is you, {d.santa}. Nobody else can open this letter.</p>
    <button type="button" className="btn primary" disabled={busy} onClick={open}>{busy ? 'Breaking the seal…' : 'Open the letter'}</button>
    <p className="err" role="alert">{err}</p>
    <p className="fine">Not {d.santa}? Please leave it sealed. Whoever opens it first is the only one who ever can.</p>
  </>
  if (state === 'open') return <>
    <span className="sparks" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ '--a': `${i * 25.7}deg`, '--d': `${60 + (i % 4) * 22}px`, animationDelay: `${(i % 5) * 40}ms` }} />)}</span>
    <h1>For Santa's eyes only</h1>
    {paper}
    <div className="answer" role="group" aria-label={`Santa's answer for ${d.from}`}>
      <p className="fine">{stamp ? `${d.from} will see Santa's answer. You can change it.` : `Santa, what is your answer for ${d.from}?`}</p>
      <div className="stamps">{Object.entries(STAMPS).map(([k, label]) => <button key={k} type="button" className={'stampbtn' + (stamp === k ? ' on' : '')} aria-pressed={stamp === k} onClick={() => answer(k)}>{label}</button>)}</div>
    </div>
    <p className="fine">This letter is yours now, on this phone: nobody else can open it, even with the same link.</p>
    <div className="btnrow">{write('Write your own letter')}{leave}</div>
    {asking ? <div className="confirm" role="alertdialog" aria-label="Report this letter"><p className="fine">Report this letter? It will be destroyed and nobody will be able to read it again.</p>
        <div className="btnrow"><button type="button" className="btn ghost danger" disabled={busy} onClick={report}>Report and destroy</button><button type="button" className="btn ghost" onClick={() => setAsking(false)}>Keep it</button></div></div>
      : <p className="fine smalllinks"><button type="button" className="btn text" onClick={() => setAsking(true)}>Report this letter</button></p>}
    <p className="err" role="alert">{err}</p>
  </>
  if (state === 'taken') return <>
    <span className="env" aria-hidden="true"><i /></span>
    <h1>This letter has been opened</h1>
    <p className="lede">{d.from}'s letter to Santa was opened by its Santa on another phone, and only that phone can read it.</p>
    <div className="btnrow">{write('Write your own letter to Santa')}{onLeave && leave}</div>
  </>
  return <>
    <h1>Your letter to Santa</h1>
    <p className="lede">{d.readAt ? `${d.santa} has opened it${stamp ? ', and Santa has answered' : ''}.` : `${d.santa} has not opened it yet. Send them this page's link: only they should open it.`}</p>
    {paper}
    <div className="btnrow">{write('Back to the writing desk')}{onLeave && leave}</div>
  </>
}

export default function Letter() {
  const token = location.pathname.split('/')[2] || '', [first, setFirst] = useState(null), [state, setState] = useState('loading')
  useEffect(() => { (async () => {
    const info = await bootApi(); if (!info.ok) return setState('down')
    try { const l = await get(`letter/${token}`); setFirst(l); setState('ready'); document.title = `${l.from} has written to Santa` } catch (e) { setState(e.code === 'no_letter' ? 'missing' : 'down') }
  })() }, [])
  if (state === 'loading') return <main className="pre home sent"><h1>{SITE}</h1><p className="fine">Loading.</p></main>
  if (state === 'down') return <main className="pre home sent"><h1>{SITE}</h1><p className="err" role="alert">The postbox can't be reached just now. Please try again in a moment.</p></main>
  if (state === 'missing') return <main className="pre home sent"><h1>We couldn't find that letter</h1><p className="lede">It may have been removed, or the link may be incomplete.</p><a className="btn primary" href="/">Go to {SITE}</a></main>
  return <main className="pre home sent formpage"><LetterBody token={token} first={first} /></main>
}
