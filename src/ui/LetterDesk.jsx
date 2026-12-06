// The writing desk at Santa's postbox. Two desks behind one switch:
//   to Santa   (specs/017)  write → choose who is Santa → posted, with the key to send them
//   from Santa (specs/020)  who is it for → what should Santa say → secret or not → Santa signs → the key to deliver
// Used as a plain page (/santa) and as a sheet at the postbox in the square. It talks to the server itself and
// remembers the keys of letters posted from this phone, so the writer can see what became of them.
import { useEffect, useState } from 'react'
import { get, post, myBranches } from '../lib/api'
import { copy, STAMPS, THANKS } from '../../shared/copy.js'
import { LETTER_MAX } from '../../shared/moderation.js'
import ShareRow, { phoneOf } from './ShareRow'

const KEY = 'gt3-letters'
const mine = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch (e) { return [] } }
const remember = l => { try { localStorage.setItem(KEY, JSON.stringify([l, ...mine()].slice(0, 20))) } catch (e) {} }
const signedBefore = () => { try { return localStorage.getItem('gt3-wisher') || myBranches()[0]?.name || '' } catch (e) { return '' } }
const first = v => v.replace(/[^\p{L}' -]/gu, '').replace(/\s.*/, '').slice(0, 12)
const linkOf = token => `${location.origin}/s/${token}`
const SAY = { bad_name: 'Use a first name, letters only.', bad_letter: 'It needs a few words, and no more than a page.', not_santa: "Santa wouldn't say that. No phone numbers or links, and kind words only.", slow_down: "That's five letters today. Santa's postbox opens again tomorrow.", frozen: 'The postbox has closed for this year.', no_tree: "We couldn't find that tree's postbox." }
const say = e => SAY[e.code] || "That didn't post. Check your connection and try again."
const day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })
const quick = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** "the 6th of December", as Santa dates his letters. */
export const santaDate = (d = new Date()) => { const n = d.getDate(), s = n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'; return `the ${n}${s} of ${d.toLocaleDateString('en-GB', { month: 'long' })}` }

/** Santa's own paper: letterhead, the words, his signature and seal. Shown as the letter is written, and when it is read. */
export function SantaPaper({ to, children, sign = true, after = null }) {
  return (
    <article className="letter santa" aria-label={`A letter from Santa for ${to || 'someone'}`}>
      <header className="sp-head"><span className="sp-crest" aria-hidden="true">🎅</span><b>From the desk of Santa Claus</b><small>North Pole · {santaDate()}</small></header>
      <p className="lt-hi">Dear {to || '…'},</p>
      {children}
      {sign && <p className="lt-sign">Santa Claus</p>}
      {after}
      <span className="sp-seal" aria-hidden="true">S</span>
    </article>
  )
}

/** One posted letter: who it was for, what became of it, and the key again. */
function Posted({ l }) {
  const [info, setInfo] = useState(null), [again, setAgain] = useState(false), fromSanta = l.kind === 'from'
  useEffect(() => { get(`letter/${l.token}`).then(setInfo, e => setInfo({ gone: e.code === 'no_letter' })) }, [l.token])
  const answer = info?.stamp && (fromSanta ? `${l.santa}'s answer: “${THANKS[info.stamp]}”` : `Santa's answer: “${STAMPS[info.stamp]}”`)
  return (
    <li className="ld-item">
      <div><b>{fromSanta ? `From Santa, to ${l.santa}` : `To Santa (${l.santa})`}</b><span>{!info ? 'Checking…' : info.gone ? 'No longer in the postbox' : info.readAt ? `${l.santa} opened it on ${day(info.readAt)}${answer ? ` · ${answer}` : ''}` : `Posted ${day(l.at)} · not opened yet`}</span></div>
      {info && !info.gone && !info.readAt && <button type="button" className="btn text" aria-expanded={again} onClick={() => setAgain(a => !a)}>{again ? 'Hide' : 'Send the key again'}</button>}
      {again && <div className="ld-again"><ShareRow text={fromSanta ? copy.fromSantaKey({ to: l.santa }) : copy.santaKey({ santa: l.santa })} link={linkOf(l.token)} subject={fromSanta ? 'A letter from Santa' : 'A letter to Santa'} /></div>}
    </li>
  )
}

/** The key, and the ways to hand it over. `to` is who gets it. */
function Deliver({ sent, text, subject, children }) {
  const [num, setNum] = useState(''), phone = phoneOf(num)
  return (<>
    <p className="linkbox">{linkOf(sent.token)}</p>
    <label htmlFor="ldNum">{sent.santa}'s mobile number <small>(optional)</small></label>
    <input id="ldNum" className="field" type="tel" inputMode="tel" autoComplete="off" value={num} maxLength={22} placeholder="+357 99 123456" onChange={e => setNum(e.target.value)} />
    <p className="fine ld-num" aria-live="polite">{!num.trim() ? `Type it and the buttons below go straight to ${sent.santa}. The number stays on your phone: it is never sent to us.` : !phone ? 'That does not look like a mobile number yet.' : phone.intl ? `WhatsApp and Text now open a chat with ${sent.santa}, with the message written. You just press send.` : `Text now goes straight to ${sent.santa}. For WhatsApp, add the country code (for example +357).`}</p>
    <ShareRow text={text} link={linkOf(sent.token)} subject={subject} to={phone} toName={sent.santa} />
    {children}
  </>)
}
const PostFx = ({ words }) => (
  <div className="card-form letterdesk postfx" role="status" aria-label="Posting your letter">
    <div className="pf-stage" aria-hidden="true"><span className="pf-paper" /><span className="env sealed pf-env"><i /></span><span className="pf-box"><i /></span><span className="pf-puff" /></div>
    <p className="sub">{words}</p>
  </div>
)

/** Writing to Santa: the letter, then the one person who will read it. */
function ToSanta({ tree, treeName, onDone, onPosted, onList, onFree }) {
  const [step, setStep] = useState('write'), [text, setText] = useState(''), [from, setFrom] = useState(signedBefore), [santa, setSanta] = useState('')
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [sent, setSent] = useState(null)
  const left = LETTER_MAX - text.length
  const next = e => { e.preventDefault(); if (!text.trim() || !from.trim()) return; setErr(''); setStep('santa') }
  const postIt = async e => { e.preventDefault(); if (busy || !santa.trim()) return; setBusy(true); setErr('')
    try { const r = await post('letter', { tree, from, santa, text }); const l = { token: r.token, santa: first(santa), tree, at: Date.now(), kind: 'to' }; remember(l); setSent(l); onList(); setStep('posting'); onPosted?.(); setTimeout(() => setStep('posted'), quick() ? 300 : 2100) } // folded, sealed and dropped in the postbox first
    catch (x) { setErr(say(x)); if (x.code === 'bad_letter') setStep('write') } setBusy(false) }
  const another = () => { setText(''); setSanta(''); setSent(null); setStep('write'); onFree() }
  if (step === 'posting') return <PostFx words="Folding it, sealing it, and into the postbox it goes…" />
  if (step === 'posted') return (
    <div className="card-form letterdesk" role="status">
      <span className="env sealed" aria-hidden="true"><i /></span>
      <h2>Posted. Now give {sent.santa} the key.</h2>
      <p className="sub">Your letter is in the postbox{treeName ? ` on ${treeName}` : ''}. Send {sent.santa} this link: it is the only way in.</p>
      <Deliver sent={sent} text={copy.santaKey({ santa: sent.santa })} subject="A letter to Santa">
        <p className="fine">Send it to {sent.santa} and nobody else. The first person to open the letter is the only one who ever can.</p>
      </Deliver>
      <div className="btnrow"><button type="button" className="btn ghost" onClick={another}>Write another</button>{onDone && <button type="button" className="btn ghost" onClick={onDone}>Back to the square</button>}</div>
    </div>
  )
  return step === 'write' ? (
    <form className="card-form letterdesk" onSubmit={next}>
      <h2>Dear Santa,</h2>
      <label htmlFor="ldText" className="vh">Your letter to Santa</label>
      <textarea id="ldText" className="field paper" rows={7} value={text} maxLength={LETTER_MAX} placeholder="This year I have been… and what I would love most is…" onChange={e => { setErr(''); setText(e.target.value) }} />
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
  )
}

const STARTERS = ['I have been watching, and I saw how kind you were this year.', 'You worked so hard, even when nobody was looking.', 'Something good is coming your way. Keep an eye on the chimney.']

/** Asking Santa to write to someone: who, what he should say, whether you stay his secret. */
function FromSanta({ tree, onDone, onPosted, onList, onFree }) {
  const [step, setStep] = useState('who'), [to, setTo] = useState(''), [text, setText] = useState(''), [from, setFrom] = useState(signedBefore), [reveal, setReveal] = useState(false)
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [sent, setSent] = useState(null)
  const left = LETTER_MAX - text.length, add = s => setText(t => (t.trim() ? t.trimEnd() + ' ' : '') + s)
  const postIt = async e => { e.preventDefault(); if (busy || !from.trim()) return; setBusy(true); setErr('')
    try { const r = await post('letter', { kind: 'from', tree, from, to, text, reveal }); const l = { token: r.token, santa: first(to), tree, at: Date.now(), kind: 'from' }; remember(l); setSent(l); onList(); setStep('posting'); onPosted?.(); setTimeout(() => setStep('posted'), quick() ? 300 : 2100) }
    catch (x) { setErr(say(x)); if (x.code === 'bad_letter' || x.code === 'not_santa') setStep('write') } setBusy(false) }
  const another = () => { setTo(''); setText(''); setSent(null); setReveal(false); setStep('who'); onFree() }
  if (step === 'posting') return <PostFx words="Off to the North Pole. Santa is reading it over and signing his name…" />
  if (step === 'posted') return (
    <div className="card-form letterdesk" role="status">
      <span className="env sealed santa" aria-hidden="true"><i /></span>
      <h2>Santa has signed it.</h2>
      <p className="sub">Now deliver it for him. This link is {sent.santa}'s letter: when they open it they will find it waiting at Santa's postbox, with no sign of you{reveal ? ' until Christmas morning' : ''}.</p>
      <Deliver sent={sent} text={copy.fromSantaKey({ to: sent.santa })} subject="A letter from Santa">
        <p className="fine">A message from your own phone shows who passed it on. To keep the secret, leave the link where {sent.santa} will find it, or ask someone else to send it. Only the first person to open it can ever read it.</p>
      </Deliver>
      <div className="btnrow"><button type="button" className="btn ghost" onClick={another}>Ask Santa again</button>{onDone && <button type="button" className="btn ghost" onClick={onDone}>Back to the square</button>}</div>
    </div>
  )
  if (step === 'who') return (
    <form className="card-form letterdesk" onSubmit={e => { e.preventDefault(); if (to.trim()) setStep('write') }}>
      <h2>A letter from Santa</h2>
      <p className="sub">Tell Santa what to say to someone. He signs it, and it arrives from the North Pole, not from you.</p>
      <label htmlFor="ldTo">Who should Santa write to?</label>
      <input id="ldTo" className="field" value={to} maxLength={12} placeholder="Their first name" autoComplete="off" onChange={e => setTo(first(e.target.value))} />
      <button type="submit" className="btn primary" disabled={!to.trim()}>Next: what Santa should say</button>
      <p className="fine">A child, a friend, a colleague, someone who needs cheering up. Only they will be able to open it.</p>
    </form>
  )
  if (step === 'write') return (
    <form className="card-form letterdesk" onSubmit={e => { e.preventDefault(); if (text.trim()) { setErr(''); setStep('secret') } }}>
      <h2>What should Santa say?</h2>
      <SantaPaper to={to}>
        <label htmlFor="ldSays" className="vh">What Santa should say to {to}</label>
        <textarea id="ldSays" className="sp-write" rows={6} autoFocus value={text} maxLength={LETTER_MAX} placeholder={`I have been watching, ${to}, and…`} onChange={e => { setErr(''); setText(e.target.value) }} />
      </SantaPaper>
      <div className="starters" role="group" aria-label="Ways to start">{STARTERS.map(s => <button key={s} type="button" className="chip" onClick={() => add(s)}>+ {s.split(/[,.]/)[0]}…</button>)}</div>
      <div className="wf-meta"><p className="err" role="alert">{err}</p><span className="fine" aria-live="polite">{left <= 80 ? `${left} left` : ''}</span></div>
      <div className="btnrow"><button type="button" className="btn ghost" onClick={() => setStep('who')}>Back</button><button type="submit" className="btn primary" disabled={!text.trim()}>Next</button></div>
      <p className="fine">Write it as Santa would: he signs it, not you.</p>
    </form>
  )
  return (
    <form className="card-form letterdesk" onSubmit={postIt}>
      <h2>Santa's helper</h2>
      <p className="sub">Should {to} ever know it was you?</p>
      <div className="choices" role="radiogroup" aria-label={`Should ${to} know it was you?`}>
        <label className={'choice' + (!reveal ? ' on' : '')}><input type="radio" name="reveal" checked={!reveal} onChange={() => setReveal(false)} /><b>Keep it Santa's secret</b><span>{to} never learns who asked.</span></label>
        <label className={'choice' + (reveal ? ' on' : '')}><input type="radio" name="reveal" checked={reveal} onChange={() => setReveal(true)} /><b>Tell {to} on Christmas morning</b><span>Until then the letter only says Santa had a helper.</span></label>
      </div>
      <label htmlFor="ldHelper">Your first name {reveal ? '' : <small>(only you will see it)</small>}</label>
      <input id="ldHelper" className="field" value={from} maxLength={12} placeholder="Your first name" autoComplete="given-name" onChange={e => { setErr(''); setFrom(first(e.target.value)) }} />
      <p className="err" role="alert">{err}</p>
      <div className="btnrow"><button type="button" className="btn ghost" onClick={() => setStep('write')}>Back</button><button type="submit" className="btn primary" disabled={!from.trim() || busy}>{busy ? 'Sending…' : 'Send it to the North Pole'}</button></div>
      <p className="fine">Santa signs it, and you get a private link to deliver for him. It is deleted on 1 February 2027.</p>
    </form>
  )
}

export default function LetterDesk({ tree = 'global', treeName, onDone, onPosted, mode: start = 'to' }) {
  const [mode, setMode] = useState(start === 'from' ? 'from' : 'to'), [letters, setLetters] = useState(mine), [busy, setBusy] = useState(false)
  const props = { tree, treeName, onDone, onList: () => { setLetters(mine()); setBusy(true) }, onFree: () => setBusy(false), onPosted }
  return (<>
    {!busy && <div className="desks" role="tablist" aria-label="Which letter">
      <button type="button" role="tab" aria-selected={mode === 'to'} className={mode === 'to' ? 'on' : ''} onClick={() => setMode('to')}>✉️ Write to Santa</button>
      <button type="button" role="tab" aria-selected={mode === 'from'} className={mode === 'from' ? 'on' : ''} onClick={() => setMode('from')}>🎅 A letter from Santa</button>
    </div>}
    {mode === 'to' ? <ToSanta key="to" {...props} /> : <FromSanta key="from" {...props} />}
    {!busy && letters.length > 0 && <section className="card-form letterdesk ld-list" aria-label="Your letters"><h2>Your letters</h2><ul>{letters.map(l => <Posted key={l.token} l={l} />)}</ul></section>}
  </>)
}
