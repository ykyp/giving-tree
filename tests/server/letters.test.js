// Letters to Santa: one writer, and one reader chosen by the writer (specs/017-letters-to-santa).
import test from 'node:test'
import assert from 'node:assert/strict'
import { world } from './helpers.js'

const LETTER = { tree: 'global', from: 'Maria', santa: 'Tom', text: 'Dear Santa, SECRETLETTER a sledge and a quiet week by the sea.' }

test('a letter to Santa: sealed until opened, then only the first device that opened it can read it', async () => {
  const { call } = world()
  const { token } = (await call('POST', 'letter', { body: LETTER, dev: 'W' })).json; assert.equal(token.length, 24)
  // looking at it, as any device or a preview robot, shows names only and opens nothing
  const look = (await call('GET', `letter/${token}`, { dev: 'T' })).json
  assert.deepEqual(look, { from: 'Maria', santa: 'Tom', tree: { slug: 'global', name: look.tree.name }, state: 'sealed' })
  const page = await call('GET', `page/s/${token}`, { dev: 'bot', ua: 'WhatsApp/2.23 A' })
  assert.match(page.text, /<title>Maria has written to Santa<\/title>/); assert.match(page.text, /noindex/); assert.equal(/SECRETLETTER/.test(page.text), false); assert.equal(page.text.includes(token), false)
  assert.equal((await call('GET', `letter/${token}`, { dev: 'T' })).json.state, 'sealed')
  // the writer can re-read their own letter, sees it is unopened, and can never use up the opening
  const own = (await call('GET', `letter/${token}`, { dev: 'W' })).json; assert.equal(own.state, 'mine'); assert.match(own.text, /SECRETLETTER/); assert.equal(own.readAt, null)
  assert.equal((await call('POST', `letter/${token}/open`, { dev: 'W' })).json.error, 'own_letter')
  assert.equal((await call('GET', `letter/${token}`, { dev: 'T' })).json.state, 'sealed')
  // Tom opens it: it is his from now on
  const opened = (await call('POST', `letter/${token}/open`, { dev: 'T' })).json; assert.match(opened.text, /SECRETLETTER/); assert.equal(opened.santa, 'Tom')
  assert.match((await call('POST', `letter/${token}/open`, { dev: 'T' })).json.text, /SECRETLETTER/)
  assert.equal((await call('GET', `letter/${token}`, { dev: 'T' })).json.state, 'open')
  // anyone else with the same link is refused, for good, and never sees the words
  const other = await call('POST', `letter/${token}/open`, { dev: 'X' }); assert.equal(other.status, 409); assert.equal(other.json.error, 'taken'); assert.equal(JSON.stringify(other.json).includes('SECRETLETTER'), false)
  const peek = (await call('GET', `letter/${token}`, { dev: 'X' })).json; assert.equal(peek.state, 'taken'); assert.equal('text' in peek, false)
  // the writer sees that it arrived
  assert.equal(typeof (await call('GET', `letter/${token}`, { dev: 'W' })).json.readAt, 'number')
  // the postbox counts it; nothing else about it is public
  const tree = (await call('GET', 'tree/global', { dev: 'X' })).json; assert.equal(tree.counts.letters, 1); assert.equal(JSON.stringify(tree).includes('SECRETLETTER'), false)
})

test('a letter to Santa: only its reader can report it, and then nobody can read it', async () => {
  const { call } = world()
  const { token } = (await call('POST', 'letter', { body: LETTER, dev: 'W' })).json
  assert.equal((await call('POST', `letter/${token}/report`, { dev: 'X' })).status, 403)
  await call('POST', `letter/${token}/open`, { dev: 'T' })
  assert.equal((await call('POST', `letter/${token}/report`, { dev: 'W' })).status, 403)
  assert.equal((await call('POST', `letter/${token}/report`, { dev: 'T' })).json.ok, true)
  for (const dev of ['W', 'T', 'X']) assert.equal((await call('GET', `letter/${token}`, { dev })).status, 404)
  assert.equal((await call('GET', `page/s/${token}`)).status, 404)
  assert.equal((await call('GET', 'tree/global')).json.counts.letters, 0)
})

test('a letter to Santa: names and length are checked, five a day, none once the tree has closed', async () => {
  const { call } = world()
  assert.equal((await call('POST', 'letter', { body: { ...LETTER, santa: '' }, dev: 'W' })).json.error, 'bad_name')
  assert.equal((await call('POST', 'letter', { body: { ...LETTER, text: '  ' }, dev: 'W' })).json.error, 'bad_letter')
  assert.equal((await call('POST', 'letter', { body: { ...LETTER, text: 'x'.repeat(601) }, dev: 'W' })).json.error, 'bad_letter')
  assert.equal((await call('POST', 'letter', { body: { ...LETTER, text: 'x'.repeat(600) }, dev: 'W' })).status, 200)
  assert.equal((await call('POST', 'letter', { body: { ...LETTER, tree: 'no-such-tree' }, dev: 'W' })).status, 404)
  assert.equal((await call('GET', 'letter/nope')).status, 404)
  let last; for (let i = 0; i < 5; i++) last = await call('POST', 'letter', { body: LETTER, dev: 'W' }); assert.equal(last.status, 429)
  assert.equal((await call('POST', 'letter', { body: LETTER, dev: 'Z', clock: '2027-01-02T12:00:00Z' })).status, 410)
  assert.match((await call('GET', 'page/santa')).text, /<title>Write a letter to Santa/)
})

test("a letter to Santa: its reader can answer with one of three stamps, and the writer sees it", async () => {
  const { call } = world()
  const { token } = (await call('POST', 'letter', { body: LETTER, dev: 'W' })).json
  assert.equal((await call('POST', `letter/${token}/stamp`, { body: { stamp: 'nice' }, dev: 'T' })).status, 403) // not opened yet
  assert.equal((await call('POST', `letter/${token}/open`, { dev: 'T' })).json.stamp, null)
  assert.equal((await call('POST', `letter/${token}/stamp`, { body: { stamp: 'nice' }, dev: 'W' })).status, 403)
  assert.equal((await call('POST', `letter/${token}/stamp`, { body: { stamp: 'nice' }, dev: 'X' })).status, 403)
  assert.equal((await call('POST', `letter/${token}/stamp`, { body: { stamp: 'Dear Maria, free text' }, dev: 'T' })).json.error, 'bad_stamp')
  assert.equal((await call('POST', `letter/${token}/stamp`, { body: { stamp: 'nice' }, dev: 'T' })).json.stamp, 'nice')
  assert.equal((await call('GET', `letter/${token}`, { dev: 'W' })).json.stamp, 'nice')
  assert.equal((await call('GET', `letter/${token}`, { dev: 'T' })).json.stamp, 'nice')
  assert.equal('stamp' in (await call('GET', `letter/${token}`, { dev: 'X' })).json, false)
  assert.equal((await call('POST', `letter/${token}/stamp`, { body: { stamp: 'hoho' }, dev: 'T' })).json.stamp, 'hoho')
  assert.equal((await call('GET', `letter/${token}`, { dev: 'W' })).json.stamp, 'hoho')
})
