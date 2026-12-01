// /santa: the writing desk for a letter to Santa, on its own page. `?at=<tree>` posts it in that tree's postbox.
import { useEffect, useState } from 'react'
import { bootApi, get } from '../lib/api'
import { SITE } from '../../shared/copy.js'
import LetterDesk from '../ui/LetterDesk'

export default function Santa() {
  const slug = new URLSearchParams(location.search).get('at') || 'global', [tree, setTree] = useState(null), [state, setState] = useState('loading')
  useEffect(() => { document.title = `Write a letter to Santa · ${SITE}`; (async () => {
    const info = await bootApi(); if (!info.ok) return setState('down')
    try { setTree((await get(`tree/${slug}`)).tree) } catch (e) { try { setTree((await get('tree/global')).tree) } catch (x) { return setState('down') } }
    setState('ready')
  })() }, [])
  return (
    <main className="pre home formpage santa">
      <p className="fine"><a href="/">{SITE}</a></p>
      <h1>A letter to Santa</h1>
      {state === 'loading' && <p className="fine">The writing desk is loading.</p>}
      {state === 'down' && <p className="err" role="alert">The postbox can't be reached just now. Please try again in a moment.</p>}
      {state === 'ready' && <>
        <p className="lede">Write it, sign it, and choose the one person who is Santa this year. Only they can open it.</p>
        <LetterDesk tree={tree.slug} treeName={tree.name} />
        <p className="fine"><a href={`/t/${tree.slug}?at=post`}>Or walk to the postbox in the square →</a></p>
      </>}
    </main>
  )
}
