import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../store'
import { hashStr } from '../lib/util'
import { copy, money } from '../../shared/copy.js'
const words = { ...copy, money }
import { chime, ensure } from '../lib/audio'
import { api, get, post, track, addToCalendar } from '../lib/api'
import { uploadCardPreview, storyFile, PREVIEW_W, PREVIEW_H } from '../lib/preview'
import { WISH_MAX } from '../../shared/moderation.js'
import { YEAR } from '../../shared/season.js'
import { daysFromDay } from '../../shared/season.js'
import ShareRow from './ShareRow'
import { goToPoi } from '../three/Walk'
import { calendarLinks } from '../../shared/calendar.js'

const FORM_ERRORS = { bad_name: "That name can't be used. Try your first name.", already: "You've already left a wish here.", own_card: "This is your own ornament. Ask someone else to leave you a wish.", bad_wish: 'Keep it to 140 characters.', frozen: 'The tree has closed for this year.', slow_down: 'Slow down a little and try again shortly.' }
const formError = e => FORM_ERRORS[e.code] || "That didn't send. Check your connection and try again."
const HANDS = ['Caveat', 'Kalam', '"Shadows Into Light"']
const handFor = name => HANDS[hashStr(name.toLowerCase()) % HANDS.length]
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
/** The two lines on a card's picture. */
const previewWords = (s, thanks) => thanks
  ? { title: s.branchName || s.myName, line: (() => { const n = (s.me?.branch.kids || []).map(k => k.name); return n.length ? `Thank you, ${n.slice(0, 4).join(', ')}${n.length > 4 ? ' and everyone' : ''}` : 'Thank you' })() }
  : { title: s.myName, line: s.clock.phase === 'advent' ? 'hung an ornament. Open the wish inside.' : 'hung an ornament. Open the wish inside.' }
const firstWord = v => v.replace(/[^\p{L}' -]/gu, '').replace(/\s.*/, '').slice(0, 12)
/** Days to Christmas by the page's clock (which the test panel can move). */
const daysLeft = s => daysFromDay(s.clock.day)
const Share = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" /><path d="m16 6-4-4-4 4" /><path d="M12 2v13" /></svg>

/** A wrapped parcel in the page. `open` unties the ribbon and lifts the lid. */
function Pk({ open, small }) { return <span className={'pk' + (open ? ' open' : '') + (small ? ' small' : '')} aria-hidden="true"><i className="pk-box" /><i className="pk-rv" /><i className="pk-lid"><i className="pk-rl" /><i className="pk-bow" /></i></span> }

/* ---------- writing a wish ---------- */
/** `askName`: this phone has no ornament here, so the wish is signed with a first name typed in the form. */
function WishForm({ title, sub, placeholder, skip, onSkip, submit, to, from, askName, sealedLine, onDone, action = 'Seal it' }) {
  const [text, setText] = useState(''), [name, setName] = useState(() => useStore.getState().wisher), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [sent, setSent] = useState(false), ref = useRef(), nameRef = useRef()
  useEffect(() => { const t = setTimeout(() => (askName && !name ? nameRef : ref).current?.focus(), 700); return () => clearTimeout(t) }, [])
  const signed = askName ? name.trim() : from
  const go = async e => { e.preventDefault(); const t = text.trim(); if (!t || busy || !signed) return; ensure(); setBusy(true); setErr('')
    try { await submit(t, signed); ref.current?.blur(); setSent(true); chime([784, 988, 1318.5], .12); setTimeout(onDone, 2600) } catch (x) { setErr(formError(x)); setBusy(false) } }
  if (sent) return <div className="sealed" role="status"><Pk /><div className="tag"><small>To</small> {to}{signed && <><br /><small>from</small> {signed}</>}</div><p>{sealedLine}</p></div>
  return (
    <form className="wishform" onSubmit={go}>
      <h3>{title}</h3><p className="sub">{sub}</p>
      {askName && <div className="wf-name"><label htmlFor="wishName">Your first name</label><input id="wishName" ref={nameRef} className="field" value={name} maxLength={12} autoComplete="given-name" autoCapitalize="words" onChange={e => { setErr(''); setName(firstWord(e.target.value)) }} /></div>}
      <label className="vh" htmlFor="wishIn">{title}</label>
      <textarea id="wishIn" ref={ref} rows={3} value={text} maxLength={WISH_MAX} placeholder={placeholder} onChange={e => { setErr(''); setText(e.target.value) }} />
      <div className="wf-meta"><span className="err" role="alert">{err}</span><span className="count">{text.length}/{WISH_MAX}</span></div>
      <div className="btnrow"><button type="button" className="btn ghost" onClick={onSkip}>{skip}</button><button type="submit" className="btn primary" disabled={!text.trim() || !signed || busy}>{action}</button></div>
    </form>
  )
}

export function SealSelf() {
  // straight after hanging, or later from your own ornament's page
  const s = useStore(), next = () => { const st = useStore.getState(); if (st.view === 'me') st.setPhase(st.myHome()); else st.setPhase(st.afterOrnament()) }
  return <WishForm title="Add your wish" sub="It goes in the box under your ornament. Everyone who visits the tree can open it." placeholder="What do you wish for this Christmas?" skip={s.view === 'me' ? 'Back' : 'Skip'} onSkip={next} submit={t => s.sealSelf(t)} to="everyone" from={s.myName} sealedLine="It's in the box under your ornament." onDone={next} action="Add my wish" />
}
export function WishFor() {
  // signed with this phone's ornament if it has one (or the one being hung right now); otherwise the form asks
  const s = useStore(), late = s.clock.phase !== 'advent', me = s.mine?.name || (s.view === 'send' ? s.myName : '')
  // wished before hanging: back to the friend's ornament, which now offers to hang yours
  const next = () => { const st = useStore.getState(); if (st.view !== 'open') st.setPhase(st.afterOrnament()); else if (st.mine) st.openMe(st.mine.token); else st.setPhase('meet') }
  return <WishForm title={`A wish back for ${s.from}`} sub={late ? `Private: only ${s.from} can read it.` : `Private: only ${s.from} can read it, on Christmas morning.`} placeholder={`What do you wish for ${s.from}?`} skip="Not now" onSkip={next} submit={s.sealFriend} to={s.from} from={me} askName={!me}
    sealedLine={late ? "It's on its way to them." : `Sealed. Only ${s.from} can read it, on 25 December.`} onDone={next} />
}

/* ---------- the invited person's first moment ---------- */
export function Meet({ brand }) {
  const s = useStore(), r = s.openResult, p = s.parent
  // a line about giving appears only on a tree that has giving switched on
  const line = words.openLine({ giving: s.tree.giving, result: r, from: s.from })
  const late = s.clock.phase !== 'advent' // from 25 December wishes open at once, so nothing is "waiting"
  const waitingLine = !late && p.waiting > 0 ? ` ${plural(p.waiting, 'wish', 'wishes')} waiting for them already.` : ''
  const mine = s.mine && <button type="button" className="btn primary" onClick={() => s.openMe(s.mine.token)}>Go to my ornament</button>
  return (
    <div className="finale on">
      <div className="greet"><div className="hc small">{s.thanksFrom ? `Thank you from ${s.from}` : `${s.from}'s ornament`}</div></div>
      <div className="foot">
        {line && <div className={'gift' + (line.given ? '' : ' muted')}><span className="tile" /><p>{line.text}</p></div>}
        {p.wish && <blockquote className="quote" style={{ fontFamily: handFor(s.from) }}>{p.wish}<cite>{s.from}</cite></blockquote>}
        {p.own ? <><p className="note">This is what your friends will see.</p>{mine}</>
          : <>{!p.wish && <p className="note">{s.from} hasn't added a wish yet.</p>}
            {/* first their own ornament and wish; a wish back is the smaller choice, and stays wrapped */}
            {mine || <button type="button" className="btn primary" onClick={s.beginOwn}>Hang my ornament</button>}
            {p.left ? <p className="note">{late ? `You've left ${s.from} a wish back.` : `Your wish back for ${s.from} is wrapped until Christmas morning.`}</p>
              : <button type="button" className="btn ghost" onClick={() => s.setPhase('wishfor')}>Leave {s.from} a wish back</button>}</>}
      </div>
    </div>
  )
}

/* ---------- once your ornament is on the tree ---------- */
/** What to do next. On the shared tree: ask friends for a wish. On a tree for your people: bring them in, and wish each other. */
function NextSteps({ onAsk, onKey, onWalk }) {
  const s = useStore(), own = s.tree.kind === 'community', others = s.ornaments.some(o => o.id !== s.mine?.id), [people, setPeople] = useState(false)
  return (<>
    {own ? <><button type="button" className="btn primary" onClick={() => useStore.setState({ treeShare: true })}><Share />Invite people to this tree</button>
      {others && <button type="button" className="btn ghost" onClick={() => setPeople(true)}>Wish someone on this tree</button>}</>
      : <button type="button" className="btn primary" onClick={onAsk}><Share />Share my ornament</button>}
    <div className="btnrow"><button type="button" className="btn ghost" onClick={onWalk}>Walk around</button><button type="button" className="btn ghost" onClick={onKey}>Keep my key</button></div>
    {s.clock.phase !== 'keepsake' && <button type="button" className="btn text" onClick={() => goToPoi('post')}>✉️ Write a letter to Santa</button>}
    {people && <People onClose={() => setPeople(false)} />}
  </>)
}

/** End of visit 1: what to do next, then keeping your key. */
export function Greeting({ brand }) {
  // The ornament is saved a moment after it is hung. If that fails, say so and offer to try again (and try again by
  // itself when the phone comes back online): nobody should walk away thinking an unsaved ornament is on the tree.
  const [unsaved, setUnsaved] = useState(false)
  const saveNow = () => useStore.getState().createCard().then(c => { setUnsaved(false); uploadCardPreview(c.token, 'invite', previewWords(useStore.getState(), false)); return c }, e => { setUnsaved(true); throw e })
  useEffect(() => { const t = setTimeout(() => saveNow().catch(() => {}), 1200), on = () => saveNow().catch(() => {}); window.addEventListener('online', on); return () => { clearTimeout(t); window.removeEventListener('online', on) } }, [])
  const s = useStore(), [share, setShare] = useState(false), [save, setSave] = useState(false), asked = useRef(false), walkAfter = useRef(false)
  const withCard = async fn => { try { await saveNow(); fn() } catch (e) { s.toastMsg("We couldn't save your ornament. Check your connection.") } }
  const closeSave = () => { setSave(false); if (walkAfter.current) s.setPhase('explore') }
  const walk = () => { if (asked.current) return s.setPhase('explore'); asked.current = true; walkAfter.current = true; withCard(() => setSave(true)) }
  const closeShare = () => { setShare(false); if (!asked.current) { asked.current = true; setSave(true) } }
  return (<>
    <div className="finale on">
      {/* before the 25th the square counts down; the greeting waits for the day */}
      <div className="greet"><div className="hc">{s.clock.phase === 'nye' ? 'Happy New Year' : s.clock.phase === 'advent' ? words.countdown({ days: daysLeft(s) }) : 'Happy Christmas'}</div><div className="nm">{s.clock.phase === 'advent' ? `${s.myName}'s ornament is up` : `from ${s.myName}`}</div></div>
      <div className="foot">
        {unsaved ? <p className="note warn" role="alert">Your ornament didn’t save. Check your connection. <button type="button" className="btn text" onClick={() => saveNow().catch(() => {})}>Try again</button></p>
          : <p className="note">{words.greetingNote({ giving: s.tree.giving, own: s.tree.kind === 'community' })}</p>}
        <NextSteps onAsk={() => withCard(() => setShare(true))} onWalk={walk} onKey={() => { asked.current = true; withCard(() => setSave(true)) }} />
      </div>
    </div>
    {share && <ShareSheet kind="invite" brand={brand} onClose={closeShare} />}
    {save && <SaveLink brand={brand} onClose={closeSave} />}
  </>)
}

export function ShareSheet({ kind, brand, onClose }) {
  const s = useStore(), cv = useRef(), thanks = kind === 'thanks', c = s.mine, stats = s.me?.stats, nye = s.clock.phase === 'nye'
  const link = s.cardLink(c.id, thanks), waiting = s.parcels.filter(p => p.kind === 'friend').length
  const giving = s.tree.giving, late = s.clock.phase !== 'advent', given = stats?.given || 0
  const text = thanks ? words.thanks({ giving, given, nye }) : words.invite({ late })
  // the picture a chat app will show for this link: drawn here so they see it, and sent to the server
  useEffect(() => { if (cv.current) uploadCardPreview(c.token, kind, previewWords(s, thanks), cv.current) }, [])
  // the 9:16 picture for a story, made as the sheet opens so it is ready the moment the button is tapped
  const story = useMemo(() => storyFile({ name: thanks ? (s.branchName || s.myName) : s.myName, wish: thanks ? '' : s.parcels.find(p => p.kind === 'self')?.text || '', tree: s.tree.name,
    top: late ? '' : words.countdown({ days: daysLeft(s) }), ask: thanks ? 'Thank you for your wishes' : 'Open my wish and hang yours next to mine', host: link.replace(/^https?:\/\//, '') }), [])
  return (
    <div className="sheetmodal" role="dialog" aria-label={thanks ? 'Send your thank-you card' : 'Share your ornament'}>
      <div className="sm-in">
        <button type="button" className="x" aria-label="Close" onClick={onClose}>×</button>
        <h3>{thanks ? (nye ? 'Happy New Year' : 'Your thank-you card') : 'Share your ornament'}</h3>
        <p className="sub">{thanks ? 'One card for everyone who left you a wish, or send it to the group.' : 'This is what your friends will see. They open your wish, hang their own, and can leave you one back.'}</p>
        <div className="chat"><div className="bubble">
          <div className="prev"><canvas ref={cv} width={PREVIEW_W} height={PREVIEW_H} /><div className="pt"><b>{words.previewTitle({ name: s.myName, branchName: s.branchName, thanks })}</b><span>{words.previewText({ giving, thanks, waiting, given, late })}</span><em>{location.host}</em></div></div>
          <div className="msg">{text} <span className="u">{link}</span></div><div className="time">✓✓</div>
        </div></div>
        <ShareRow text={text} link={link} story={story} onShare={() => track(thanks ? 'share_v2' : 'share_v1', s.tree.slug)} />
        {!thanks && <button type="button" className="btn text" onClick={() => s.openCard(c.id, { preview: true })}>See what they'll see →</button>}
      </div>
    </div>
  )
}

/** The link of a tree made for a group: anyone who has it can hang an ornament there. */
export function TreeSheet({ onClose }) {
  const s = useStore(), link = `${location.origin}/t/${s.tree.slug}`
  return (
    <div className="sheetmodal" role="dialog" aria-label={`Invite people to ${s.tree.name}`}>
      <div className="sm-in">
        <button type="button" className="x" aria-label="Close" onClick={onClose}>×</button>
        <h3>Invite people</h3>
        <p className="sub">Anyone with this link can hang an ornament on {s.tree.name}, and everyone on the tree can leave each other a wish.</p>
        <p className="linkbox">{link}</p>
        <ShareRow text={words.treeInvite({ name: s.tree.name })} link={link} />
        <p className="fine smalllinks"><a href="/about" target="_blank" rel="noopener">About and privacy</a></p>
      </div>
    </div>
  )
}

/** Everyone else on a tree made for a group, each with one wish to leave. The same as tapping their ornament. */
export function People({ onClose }) {
  const s = useStore(), list = s.ornaments.filter(o => o.id !== s.mine?.id), late = s.clock.phase !== 'advent'
  return (
    <div className="sheetmodal" role="dialog" aria-label="Wish someone on this tree">
      <div className="sm-in">
        <button type="button" className="x" aria-label="Close" onClick={onClose}>×</button>
        <h3>Wish someone</h3>
        <p className="sub">{list.length ? (late ? 'Open their wish, or leave them one.' : 'Open their wish, or leave them one back. Yours stays wrapped until Christmas morning.') : 'Nobody else has hung an ornament here yet.'}</p>
        <ul className="people">{list.map(o => <li key={o.id}><span>{o.name}</span>
          {o.wish && <button type="button" className="btn text" aria-label={`Open ${o.name}'s wish`} onClick={() => useStore.setState({ reading: { id: o.id, name: o.name, text: o.wish } })}>Open wish</button>}
          {s.wished.includes(o.id) ? <em>Wished ✓</em> : <button type="button" className="btn ghost" aria-label={`Leave ${o.name} a wish back`} onClick={() => useStore.setState({ wishTo: { id: o.id, name: o.name } })}>Wish back</button>}</li>)}</ul>
      </div>
    </div>
  )
}

/** The wish form for one person on the tree, from the list or from their ornament. */
export function WishTo() {
  const s = useStore(), w = s.wishTo, late = s.clock.phase !== 'advent', me = s.mine?.name, close = () => useStore.setState({ wishTo: null })
  return (
    <div className="sheetmodal" role="dialog" aria-label={`Leave ${w.name} a wish`}>
      <div className="sm-in">
        <WishForm title={`A wish back for ${w.name}`} sub={late ? `Private: only ${w.name} can read it.` : `Private: only ${w.name} can read it, on Christmas morning.`} placeholder={`What do you wish for ${w.name}?`} skip="Cancel" onSkip={close}
          submit={(text, from) => s.sealTo(w.id, text, from)} to={w.name} from={me} askName={!me} sealedLine={late ? "It's on its way to them." : `Sealed. Only ${w.name} can read it, on 25 December.`} onDone={close} />
      </div>
    </div>
  )
}

/** Your key: the private link that finds your ornament and its wishes again. None of the ways to keep it needs an account. */
export function SaveLink({ brand, onClose }) {
  const s = useStore(), c = s.mine, url = `${location.origin}/me/${c.token}`, [email, setEmail] = useState(''), [news, setNews] = useState(false), [err, setErr] = useState(''), [saved, setSaved] = useState(!!s.me?.reminded), [cal, setCal] = useState(false), links = calendarLinks(url)
  const added = () => track('saved_calendar', s.tree.slug)
  const self = async () => { track('saved_selfsend', s.tree.slug); const text = `My key to the Giving Tree. My wishes open on Christmas morning 🎁 ${url}`
    try { if (navigator.share) { await navigator.share({ title: 'My key to the Giving Tree', text }); return } } catch (e) { return } window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener') }
  const remind = async e => { e.preventDefault(); try { await post(`me/${c.token}/reminder`, { email, news }); setSaved(true) } catch (x) { setErr(x.code === 'bad_email' ? "That doesn't look like an email address." : "That didn't save. Try again.") } }
  return (
    <div className="sheetmodal" role="dialog" aria-label="Keep your key">
      <div className="sm-in">
        <button type="button" className="x" aria-label="Close" onClick={onClose}>×</button>
        <h3>Keep your key</h3>
        <p className="sub">Your key is a private link to your ornament. It is how you come back on 25 December to open your wishes.</p>
        {cal ? <div className="cals" role="group" aria-label="Which calendar?">
            <a className="btn ghost" href={links.google} target="_blank" rel="noopener noreferrer" onClick={added}>Google Calendar</a>
            <button type="button" className="btn ghost" onClick={() => { added(); addToCalendar(c.token) }}>Apple Calendar</button>
            <a className="btn ghost" href={links.outlook} target="_blank" rel="noopener noreferrer" onClick={added}>Outlook</a>
            <p className="fine">It adds 25 December, 9 in the morning, with your key in the notes.</p>
          </div>
          : <button type="button" className="btn primary" onClick={() => setCal(true)}>Add to my calendar</button>}
        <button type="button" className="btn ghost" onClick={self}>Send it to myself</button>
        {api.info.email && (saved ? <p className="note">We'll email you once, on 25 December, with your key.</p> :
          <form className="remind" onSubmit={remind}>
            <label htmlFor="remIn">We'll email you once, on 25 December, with your key. Nothing else.</label>
            <div className="btnrow"><input id="remIn" className="field" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => { setErr(''); setEmail(e.target.value) }} /><button type="submit" className="btn ghost" disabled={!email}>Remind me</button></div>
            {s.tree.giving && <label className="tick"><input type="checkbox" checked={news} onChange={e => setNews(e.target.checked)} /> Also send me news from {s.tree.giving.sponsor}</label>}
            <p className="err" role="alert">{err}</p>
          </form>)}
        <p className="fine">This phone remembers your ornament, so coming back here works too. If you change phones without your key, your wishes can't be recovered. {api.info.email ? 'Emails are deleted on 1 February.' : ''}</p>
      </div>
    </div>
  )
}

const Tags = ({ list }) => <div className="tags">{list.map(p => <span key={p.id} className="tagchip"><Pk small />{p.kind === 'self' ? 'You' : p.from}</span>)}</div>

/** Coming back before Christmas: the parcels pile up, but nothing opens. */
export function Home({ brand }) {
  const s = useStore(), [share, setShare] = useState(false), [save, setSave] = useState(false), friends = s.parcels.filter(p => p.kind === 'friend'), beside = s.me.branch.kids.length, own = s.parcels.find(p => p.kind === 'self')
  const [asking, setAsking] = useState(false), [busy, setBusy] = useState(false)
  const remove = async () => { setBusy(true); try { await s.removeMine() } catch (e) { setBusy(false); s.toastMsg("That didn't work. Check your connection and try again.") } }
  return (<>
    <div className="finale on">
      <div className="greet"><div className="hc small">{s.myName}'s ornament</div></div>
      <div className="foot">
        {own ? <blockquote className="quote" style={{ fontFamily: handFor(s.myName) }}>{own.text}<cite>your wish, in the box under your ornament</cite></blockquote>
          : s.clock.phase !== 'keepsake' && <button type="button" className="btn text" onClick={() => s.setPhase('seal')}>Add your wish to your ornament</button>}
        {friends.length > 0 && <Tags list={friends} />}
        <p className="waiting">{friends.length ? `${plural(friends.length, 'wish', 'wishes')} for you` : 'No wishes for you yet'} · {words.opens({ days: daysLeft(s) })}</p>
        {beside > 0 && <p className="note">{beside === 1 ? `${s.me.branch.kids[0].name} hung theirs next to yours.` : `${beside} people hung theirs next to yours.`}</p>}
        <NextSteps onAsk={() => setShare(true)} onWalk={() => s.setPhase('explore')} onKey={() => setSave(true)} />
        {asking ? <div className="confirm" role="alertdialog" aria-label="Remove my ornament"><p className="fine">Remove your ornament and delete its wishes{friends.length ? `, including the ${plural(friends.length, 'wish', 'wishes')} left for you` : ''}? This cannot be undone.</p>
            <div className="btnrow"><button type="button" className="btn ghost danger" disabled={busy} onClick={remove}>{busy ? 'Removing…' : 'Remove it'}</button><button type="button" className="btn ghost" disabled={busy} onClick={() => setAsking(false)}>Keep it</button></div></div>
          : <p className="fine smalllinks"><button type="button" className="btn text" onClick={() => setAsking(true)}>Remove my ornament</button> · <a href="/about" target="_blank" rel="noopener">About and privacy</a></p>}
      </div>
    </div>
    {share && <ShareSheet kind="invite" brand={brand} onClose={() => setShare(false)} />}
    {save && <SaveLink brand={brand} onClose={() => setSave(false)} />}
  </>)
}

/** The wish on someone's ornament, out of its box. Anyone can read it; anyone can report it. */
export function ReadWish() {
  const s = useStore(), r = s.reading, mine = r.id === s.mine?.id, [confirm, setConfirm] = useState(false), close = () => useStore.setState({ reading: null })
  useEffect(() => { chime([1046.5, 1318.5, 1568], .1, .09) }, [r.id])
  const canBack = !mine && s.tree.kind === 'community' && !s.wished.includes(r.id) && s.clock.phase !== 'keepsake'
  return (
    <div className="wishmodal" role="dialog" aria-label={mine ? 'Your wish' : `${r.name}'s wish`}>
      <Pk open />
      <div className="paper">
        <p className="w-text" style={{ fontFamily: handFor(r.name) }}>{r.text}</p>
        <p className="w-from" style={{ fontFamily: handFor(r.name) }}>{r.name}</p>
      </div>
      <div className="w-actions">
        <button type="button" className="btn primary" onClick={close}>Close</button>
        {canBack && <button type="button" className="btn ghost" onClick={() => useStore.setState({ reading: null, wishTo: { id: r.id, name: r.name } })}>Leave {r.name} a wish back</button>}
        {!mine && (confirm ? <button type="button" className="btn text" onClick={() => s.reportOpenWish(r.id)}>Yes, report this wish</button> : <button type="button" className="btn text" onClick={() => setConfirm(true)}>Report</button>)}
      </div>
    </div>
  )
}

/* ---------- Christmas morning ---------- */
function WishCard({ p, closeLabel, onClose, canReport }) {
  const s = useStore(), self = p.kind === 'self', [confirm, setConfirm] = useState(false)
  useEffect(() => { chime([1046.5, 1318.5, 1568], .1, .09) }, [p.id])
  return (
    <div className="wishmodal" role="dialog" aria-label={self ? 'The wish you sealed' : `Wish from ${p.from}`}>
      <Pk open />
      <div className="paper">
        <p className="w-text" style={{ fontFamily: handFor(p.from) }}>{p.text}</p>
        <p className="w-from" style={{ fontFamily: handFor(p.from) }}>{self ? 'You, in December' : p.from}</p>
      </div>
      <div className="w-actions">
        <button type="button" className="btn primary" onClick={onClose}>{closeLabel}</button>
        {canReport && (confirm ? <button type="button" className="btn text" onClick={() => s.reportWish(p.id)}>Yes, report this wish</button> : <button type="button" className="btn text" onClick={() => setConfirm(true)}>Report</button>)}
      </div>
    </div>
  )
}

export function Parcels() {
  const s = useStore(), friends = s.parcels.filter(p => p.kind === 'friend'), left = friends.filter(p => !p.opened), open = s.parcels.find(p => p.id === s.wishOpen)
  return (<>
    <div className="finale on">
      <div className="greet"><div className="hc small">{s.clock.phase === 'nye' ? 'Happy New Year' : 'Happy Christmas'}, {s.myName}</div></div>
      <div className="foot">
        <p className="waiting">{left.length ? `${plural(left.length, 'wish', 'wishes')} to open` : 'All your wishes are open'}</p>
        <div className="rail">{friends.map(p => <button key={p.id} type="button" className={'ptag' + (p.opened ? ' done' : '')} aria-label={`${p.opened ? 'Read again' : 'Open'} the wish from ${p.from}`} onClick={() => { ensure(); s.openParcel(p.id) }}><Pk small open={p.opened} /><span>{p.from}</span></button>)}</div>
        {left.length ? <button type="button" className="btn text" onClick={() => s.setPhase('gave')}>Save the rest for later</button>
          : <button type="button" className="btn primary" onClick={() => s.setPhase('gave')}>See your Christmas</button>}
      </div>
    </div>
    {open && <WishCard p={open} canReport closeLabel={left.length ? 'Next wish' : 'Close'} onClose={() => useStore.setState({ wishOpen: null })} />}
  </>)
}

export function Gave() {
  const s = useStore(), sum = words.summary({ giving: s.tree.giving, stats: s.me.stats })
  return (
    <div className="finale on">
      <div className="greet" />
      <div className="foot">
        <div className="gavecard">
          <h3>Your Christmas</h3>
          <div className={'stats ' + (sum.figures.length === 3 ? 'three' : '')}>{sum.figures.map(([n, label]) => <div className="stat" key={label}><b>{n}</b><span>{label}</span></div>)}</div>
          <p>{sum.line}</p>
        </div>
        <button type="button" className="btn primary" onClick={() => s.setPhase('thanks')}>Say thank you</button>
      </div>
    </div>
  )
}

export function Thanks({ brand }) {
  useEffect(() => { const st = useStore.getState(); if (st.mine) uploadCardPreview(st.mine.token, 'thanks', previewWords(st, true)) }, [])
  const s = useStore(), [share, setShare] = useState(false), names = s.me.branch.kids.map(k => k.name), nye = s.clock.phase === 'nye'
  return (<>
    <div className="finale on">
      <div className="greet" />
      <div className="foot">
        <div className="tycard">
          <div className="hc small">{nye ? 'Happy New Year' : 'Thank you'}</div>
          <div className="nm small">from {s.branchName || s.myName}</div>
          {names.length > 0 && <p className="ty-names">{[s.myName, ...names].join(' · ')}</p>}
        </div>
        <button type="button" className="btn primary" onClick={() => setShare(true)}><Share />Send a thank-you card</button>
        <button type="button" className="btn ghost" onClick={s.nextAfterThanks}>Not now</button>
      </div>
    </div>
    {share && <ShareSheet kind="thanks" brand={brand} onClose={() => { setShare(false); s.nextAfterThanks() }} />}
  </>)
}

export function SelfCoda() {
  const s = useStore(), p = s.parcels.find(x => x.kind === 'self'), open = s.wishOpen === p?.id
  if (!p) return null
  return (<>
    <div className="finale on"><div className="greet" /><div className="foot">
      <p className="waiting">One more. You sealed this in December.</p>
      <div className="rail"><button type="button" className="ptag" aria-label="Open the wish you wrote yourself" onClick={() => s.openParcel(p.id)}><Pk small /><span>You</span></button></div>
    </div></div>
    {open && <WishCard p={p} closeLabel="Close" onClose={() => { useStore.setState({ wishOpen: null }); useStore.getState().setPhase('explore') }} />}
  </>)
}

/* ---------- after New Year ---------- */
export function Keepsake() {
  const s = useStore(), [d, setD] = useState(null), slug = s.tree.slug
  useEffect(() => { let on = true; get(`keepsake/${slug}`).then(r => on && setD(r)).catch(() => on && setD({ tree: s.tree, counts: s.counts, names: [] })); return () => { on = false } }, [slug])
  return (
    <div className="keepsake">
      <div className="ks-in">
        <h2>{d && d.tree.kind !== 'global' ? `${d.tree.name}, ${YEAR}` : `The ${YEAR} Giving Tree`}</h2>
        {d && <><p className="ks-total">{d.tree.giving ? words.money(d.tree.giving.given) : d.counts.ornaments.toLocaleString('en-GB')}</p><p className="sub">{words.keepsake({ giving: d.tree.giving, counts: d.counts })}</p>
          {s.mine && <button type="button" className="btn primary" onClick={() => s.openMe(s.mine.token)}>See my ornament</button>}
          {d.names.length > 0 && <p className="ks-names">{d.names.join(' · ')}</p>}</>}
      </div>
    </div>
  )
}
