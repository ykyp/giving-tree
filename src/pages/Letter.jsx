// /s/<key>: what the one person chosen as Santa sees. A sealed envelope first; the words only after "Open the letter",
// which makes the letter theirs: no other phone can open it afterwards. Loading this page opens nothing.
import { useEffect, useState } from 'react'
import { bootApi, get, post } from '../lib/api'
import { SITE } from '../../shared/copy.js'

export default function Letter() {
  const token = location.pathname.split('/')[2] || '', [d, setD] = useState(null), [state, setState] = useState('loading'), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [asking, setAsking] = useState(false)
  useEffect(() => { (async () => {
    const info = await bootApi(); if (!info.ok) return setState('down')
    try { const l = await get(`letter/${token}`); setD(l); setState(l.state); document.title = `${l.from} has written to Santa` } catch (e) { setState(e.code === 'no_letter' ? 'missing' : 'down') }
  })() }, [])
  const open = async () => { if (busy) return; setBusy(true); setErr('')
    try { const l = await post(`letter/${token}/open`); setD(x => ({ ...x, ...l })); setState('open') } catch (e) { if (e.code === 'taken') setState('taken'); else if (e.code === 'no_letter') setState('missing'); else setErr("That didn't open. Check your connection and try again.") } setBusy(false) }
  const report = async () => { setBusy(true); try { await post(`letter/${token}/report`); setState('reported') } catch (e) { setErr("That didn't work. Try again."); setBusy(false) } }

  if (state === 'loading') return <main className="pre home sent"><h1>{SITE}</h1><p className="fine">Loading.</p></main>
  if (state === 'down') return <main className="pre home sent"><h1>{SITE}</h1><p className="err" role="alert">The postbox can't be reached just now. Please try again in a moment.</p></main>
  if (state === 'missing') return <main className="pre home sent"><h1>We couldn't find that letter</h1><p className="lede">It may have been removed, or the link may be incomplete.</p><a className="btn primary" href="/">Go to {SITE}</a></main>
  if (state === 'reported') return <main className="pre home sent"><h1>The letter is gone</h1><p className="lede">Nobody can read it now. Thank you for telling us.</p><a className="btn primary" href="/">Go to {SITE}</a></main>
  const paper = <article className="letter" aria-label={`${d.from}'s letter to Santa`}><p className="lt-hi">Dear Santa,</p><p className="lt-body">{d.text}</p><p className="lt-sign">{d.from}</p></article>
  return (
    <main className="pre home sent formpage">
      {state === 'sealed' && <>
        <button type="button" className="env sealed big" aria-label="Open the letter" onClick={open}><i /></button>
        <h1>{d.from} has written to Santa</h1>
        <p className="lede">This year Santa is you, {d.santa}. Nobody else can open this letter.</p>
        <button type="button" className="btn primary" disabled={busy} onClick={open}>{busy ? 'Opening…' : 'Open the letter'}</button>
        <p className="err" role="alert">{err}</p>
        <p className="fine">Not {d.santa}? Please leave it sealed. Whoever opens it first is the only one who ever can.</p>
      </>}
      {state === 'open' && <>
        <h1>For Santa's eyes only</h1>
        {paper}
        <p className="fine">This letter is yours now, on this phone: nobody else can open it, even with the same link. {d.from} can see that you have opened it.</p>
        <div className="btnrow"><a className="btn primary" href={`/santa?at=${d.tree.slug}`}>Write your own letter</a><a className="btn ghost" href={`/t/${d.tree.slug}`}>See {d.tree.name}</a></div>
        {asking ? <div className="confirm" role="alertdialog" aria-label="Report this letter"><p className="fine">Report this letter? It will be destroyed and nobody will be able to read it again.</p>
            <div className="btnrow"><button type="button" className="btn ghost danger" disabled={busy} onClick={report}>Report and destroy</button><button type="button" className="btn ghost" onClick={() => setAsking(false)}>Keep it</button></div></div>
          : <p className="fine smalllinks"><button type="button" className="btn text" onClick={() => setAsking(true)}>Report this letter</button></p>}
        <p className="err" role="alert">{err}</p>
      </>}
      {state === 'taken' && <>
        <span className="env" aria-hidden="true"><i /></span>
        <h1>This letter has been opened</h1>
        <p className="lede">{d.from}'s letter to Santa was opened by its Santa on another phone, and only that phone can read it.</p>
        <a className="btn primary" href={`/santa?at=${d.tree.slug}`}>Write your own letter to Santa</a>
      </>}
      {state === 'mine' && <>
        <h1>Your letter to Santa</h1>
        <p className="lede">{d.readAt ? `${d.santa} has opened it.` : `${d.santa} has not opened it yet. Send them this page's link: only they should open it.`}</p>
        {paper}
        <a className="btn primary" href={`/santa?at=${d.tree.slug}`}>Back to the writing desk</a>
      </>}
    </main>
  )
}
