// The writing desk for a letter to Santa (specs/017-letters-to-santa): write → choose who is Santa → posted, with the
// key to send them. Used as a plain page (/santa) and as a sheet at the postbox in the square. It talks to the server
// itself and remembers the keys of letters posted from this phone, so the writer can see whether Santa has opened them.
import { useEffect, useState } from 'react'
import { get, post, myBranches } from '../lib/api'
import { copy, STAMPS } from '../../shared/copy.js'
import { LETTER_MAX } from '../../shared/moderation.js'
import ShareRow, { phoneOf } from './ShareRow'

const KEY = 'gt3-letters'
const mine = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch (e) { return [] } }
const remember = l => { try { localStorage.setItem(KEY, JSON.stringify([l, ...mine()].slice(0, 20))) } catch (e) {} }
const signedBefore = () => { try { return localStorage.getItem('gt3-wisher') || myBranches()[0]?.name || '' } catch (e) { return '' } }
const first = v => v.replace(/[^\p{L}' -]/gu, '').replace(/\s.*/, '').slice(0, 12)
const linkOf = token => `${location.origin}/s/${token}`
const SAY = { bad_name: 'Use a first name, letters only.', bad_letter: 'Santa needs a few words, and no more than a page.', slow_down: "That's five letters today. Santa's postbox opens again tomorrow.", frozen: 'The postbox has closed for this year.', no_tree: "We couldn't find that tree's postbox." }
const say = e => SAY[e.code] || "That didn't post. Check your connection and try again."
const day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })

/** One posted letter: who Santa is, whether it has been opened, and the key again. */
function Posted({ l }) {
  const [info, setInfo] = useState(null), [again, setAgain] = useState(false)
  useEffect(() => { get(`letter/${l.token}`).then(setInfo, e => setInfo({ gone: e.code === 'no_letter' })) }, [l.token])
  return (
    <li className="ld-item">
      <div><b>To Santa ({l.santa})</b><span>{!info ? 'Checking…' : info.gone ? 'No longer in the postbox' : info.readAt ? `${l.santa} opened it on ${day(info.readAt)}${info.stamp ? ` · Santa's answer: “${STAMPS[info.stamp]}”` : ''}` : `Posted ${day(l.at)} · not opened yet`}</span></div>
      {info && !info.gone && !info.readAt && <button type="button" className="btn text" aria-expanded={again} onClick={() => setAgain(a => !a)}>{again ? 'Hide' : 'Send the key again'}</button>}
      {again && <div className="ld-again"><ShareRow text={copy.santaKey({ santa: l.santa })} link={linkOf(l.token)} subject="A letter to Santa" /></div>}
    </li>
  )
}

export default function LetterDesk({ tree = 'global', treeName, onDone, onPosted }) {
  const [step, setStep] = useState('write'), [text, setText] = useState(''), [from, setFrom] = useState(signedBefore), [santa, setSanta] = useState('')
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [sent, setSent] = useState(null), [letters, setLetters] = useState(mine)
  const left = LETTER_MAX - text.length
  const next = e => { e.preventDefault(); if (!text.trim() || !from.trim()) return; setErr(''); setStep('santa') }
  const postIt = async e => { e.preventDefault(); if (busy || !santa.trim()) return; setBusy(true); setErr('')
    try { const r = await post('letter', { tree, from, santa, text }); const l = { token: r.token, santa: first(santa), tree, at: Date.now() }; remember(l); setSent(l); setLetters(mine()); setStep('posting'); onPosted?.(); setTimeout(() => setStep('posted'), matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 2100) } // the letter is folded, sealed and dropped in the postbox first
    catch (x) { setErr(say(x)); if (x.code === 'bad_letter') setStep('write') } setBusy(false) }
  const [num, setNum] = useState(''), to = phoneOf(num)
  const another = () => { setText(''); setSanta(''); setSent(null); setNum(''); setStep('write') }

  if (step === 'posting') return (
    <div className="card-form letterdesk postfx" role="status" aria-label="Posting your letter">
      <div className="pf-stage" aria-hidden="true"><span className="pf-paper" /><span className="env sealed pf-env"><i /></span><span className="pf-box"><i /></span><span className="pf-puff" /></div>
      <p className="sub">Folding it, sealing it, and into the postbox it goes…</p>
    </div>
  )
  if (step === 'posted') return (
    <div className="card-form letterdesk" role="status">
      <span className="env sealed" aria-hidden="true"><i /></span>
      <h2>Posted. Now give {sent.santa} the key.</h2>
      <p className="sub">Your letter is in the postbox{treeName ? ` on ${treeName}` : ''}. Send {sent.santa} this link: it is the only way in.</p>
      <p className="linkbox">{linkOf(sent.token)}</p>
      <label htmlFor="ldNum">{sent.santa}'s mobile number <small>(optional)</small></label>
      <input id="ldNum" className="field" type="tel" inputMode="tel" autoComplete="off" value={num} maxLength={22} placeholder="+357 99 123456" onChange={e => setNum(e.target.value)} />
      <p className="fine ld-num" aria-live="polite">{!num.trim() ? `Type it and the buttons below go straight to ${sent.santa}. The number stays on your phone: it is never sent to us.` : !to ? 'That does not look like a mobile number yet.' : to.intl ? `WhatsApp and Text now open a chat with ${sent.santa}, with the message written. You just press send.` : `Text now goes straight to ${sent.santa}. For WhatsApp, add the country code (for example +357).`}</p>
      <ShareRow text={copy.santaKey({ santa: sent.santa })} link={linkOf(sent.token)} subject="A letter to Santa" to={to} toName={sent.santa} />
      <p className="fine">Send it to {sent.santa} and nobody else. The first person to open the letter is the only one who ever can.</p>
      <div className="btnrow"><button type="button" className="btn ghost" onClick={another}>Write another</button>{onDone && <button type="button" className="btn ghost" onClick={onDone}>Back to the square</button>}</div>
    </div>
  )
  return (<>
    {step === 'write' ? (
      <form className="card-form letterdesk" onSubmit={next}>
        <h2>Dear Santa,</h2>
        <label htmlFor="ldText" className="vh">Your letter to Santa</label>
        <textarea id="ldText" className="field paper" rows={7} autoFocus={!text} value={text} maxLength={LETTER_MAX} placeholder="This year I have been… and what I would love most is…" onChange={e => { setErr(''); setText(e.target.value) }} />
        <div className="wf-meta"><p className="err" role="alert">{err}</p><span className="fine" aria-live="polite">{left <= 80 ? `${left} left` : ''}</span></div>
        <label htmlFor="ldFrom">Signed,</label>
        <input id="ldFrom" className="field" value={from} maxLength={12} placeholder="Your first name" autoComplete="given-name" onChange={e => setFrom(first(e.target.value))} />
        <button type="submit" className="btn primary" disabled={!text.trim() || !from.trim()}>Next: choose your Santa</button>
        <p className="fine">Only one person will ever read this. You choose who, next.</p>
      </form>
    ) : (
      <form className="card-form letterdesk" onSubmit={postIt}>
        <h2>Who is Santa this year?</h2>
        <p className="sub">Santa needs a helper. Choose one person: a parent, a partner, a friend. Only they will be able to open your letter.</p>
        <label htmlFor="ldSanta">Their first name</label>
        <input id="ldSanta" className="field" autoFocus value={santa} maxLength={12} placeholder="Tom" autoComplete="off" onChange={e => { setErr(''); setSanta(first(e.target.value)) }} />
        <p className="err" role="alert">{err}</p>
        <div className="btnrow"><button type="button" className="btn ghost" onClick={() => setStep('write')}>Back</button><button type="submit" className="btn primary" disabled={!santa.trim() || busy}>{busy ? 'Posting…' : 'Post my letter'}</button></div>
        <p className="fine">After posting you get a private link, the key, to send them yourself. Nobody else can open the letter, and it is deleted on 1 February 2027.</p>
      </form>
    )}
    {step === 'write' && letters.length > 0 && <section className="card-form letterdesk ld-list" aria-label="Your letters"><h2>Your letters</h2><ul>{letters.map(l => <Posted key={l.token} l={l} />)}</ul></section>}
  </>)
}
