// Every sentence that changes with giving. `giving` is null for a wishes-only tree (the default), so nothing here may
// mention money, a charity or a sponsor unless a giving object is passed. Used by the page, the link previews and the
// calendar file, and checked by tests/server/wishes-first.test.js.
export const SITE = 'The Giving Tree'
export const money = p => '£' + (p / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const amt = p => p < 100 ? p + 'p' : money(p)
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
const shortCharity = g => g.charity.name.replace(/^a UK /, 'a ')

/** Santa's answer to a letter: the one who opened it picks a stamp, and the writer sees it. */
export const STAMPS = { nice: 'On the nice list', see: "I'll see what I can do", hoho: 'Ho ho ho!' }
/** The answers someone can give back to a letter from Santa. */
export const THANKS = { thanks: 'Thank you, Santa!', believe: 'I knew you were real', cookies: "I'll leave cookies out" }
export const copy = {
  /** The message someone sends to ask people for a wish. */
  invite: () => 'I hung an ornament on the Giving Tree, with my wish inside. Open it, then hang yours next to mine 🎄',
  /** The thank-you message on and after 25 December. */
  thanks: ({ giving, given, nye }) => {
    const gave = giving && given > 0 ? ` ${nye ? 'We' : 'Our branch'} gave ${money(given)} to ${shortCharity(giving)}.` : ''
    return nye ? `Happy New Year!${gave} Open yours →` : `Opened your wish, thank you!${gave} Open yours →`
  },
  /** Link preview for a card. */
  previewTitle: ({ name, branchName, thanks }) => thanks ? `Thank you from ${branchName || name}` : `${name} hung an ornament on the Giving Tree`,
  previewText: ({ giving, thanks, waiting, given, late }) => {
    if (thanks) return giving && given > 0 ? `Our branch gave ${money(given)} to ${giving.charity.name}. Open yours.` : 'Open the wishes waiting for you.'
    const wishes = 'Open the wish inside.'
    return giving ? `${wishes} Open it and ${giving.sponsor} gives ${amt(giving.perGift)} to ${giving.charity.name}.` : `${wishes} Then hang yours next to theirs.`
  },
  /** Link preview for a tree. */
  treeTitle: ({ name }) => name,
  treeText: ({ ornaments }) => ornaments > 0 ? `${plural(ornaments, 'ornament')} so far. Hang yours, and send wishes to the people you love.` : 'Hang an ornament, and send wishes to the people you love.',
  /** Shown under the greeting once your ornament is on the tree. */
  greetingNote: ({ giving, own }) => giving ? `${giving.sponsor} gives ${amt(giving.perGift)} to ${giving.charity.name} each time someone new opens your card, up to ${money(giving.cap)} in total.`
    : own ? 'Everyone on this tree can open each other\'s wishes and leave one back, wrapped until Christmas morning.' : 'Share your ornament. Friends open your wish, hang their own, and can leave you one back for Christmas morning.',
  /** What an invited person is told about the open. Null means say nothing. */
  openLine: ({ giving, result, from }) => {
    if (!giving || !result) return null
    if (result.counted) return { given: true, text: `Opening ${from}'s card just gave ${amt(giving.perGift)} to ${giving.charity.name}, from ${giving.sponsor}.` }
    const why = { own: "This is your own card, so opening it here doesn't give. It gives when someone else opens it.", again: 'This card has already given from this phone.', cap: 'The pot is complete: thank you.', paused: 'Giving is paused just now.', closed: 'Giving on this tree has ended.' }[result.reason]
    return why ? { given: false, text: why } : null
  },
  /** The Christmas summary under "Your branch". */
  summary: ({ giving, stats }) => giving
    ? { figures: [[stats.ornaments, plural(stats.ornaments, 'ORNAMENT').split(' ')[1]], [stats.gifts, 'CARDS OPENED'], [money(stats.given), 'GIVEN']], line: `to ${giving.charity.name}. The whole tree has given ${money(giving.given)}${giving.given >= giving.cap ? '. The pot is complete: thank you.' : '.'}` }
    : { figures: [[stats.ornaments, stats.ornaments === 1 ? 'ORNAMENT' : 'ORNAMENTS'], [stats.wishes, stats.wishes === 1 ? 'WISH SHARED' : 'WISHES SHARED']], line: stats.ornaments > 1 ? 'Yours, and one for everyone who hung theirs next to you.' : 'Share your ornament and watch it grow.' },
  /** The tree's details and the keepsake. */
  treeLine: ({ giving, counts }) => giving ? `${money(giving.given)} given · ${plural(counts.ornaments, 'ornament')}` : `${plural(counts.ornaments, 'ornament')} · ${plural(counts.wishes, 'wish', 'wishes')}`,
  disclosure: ({ giving }) => giving ? `${giving.sponsor} gives ${amt(giving.perGift)} to ${giving.charity.name} (reg. ${giving.charity.reg}) for every card opened, up to ${money(giving.cap)}${giving.starts ? `, ${giving.starts} to ${giving.ends}` : ''}.${giving.payout ? ` ${giving.payout}.` : ''}` : null,
  keepsake: ({ giving, counts }) => giving ? `${money(giving.given)} given to ${giving.charity.name} by ${giving.sponsor}.` : `${plural(counts.ornaments, 'ornament')} hung and ${plural(counts.wishes, 'wish', 'wishes')} shared.`,
  /** The message that goes with an ornament made for a friend. */
  sentMessage: ({ to, late }) => `${to}, I made you an ornament on the Giving Tree, with a wish under it. Hang it to keep the wish${late ? '' : ' and open it on Christmas morning'} 🎁`,
  /** The message that goes with the link of a tree made for a group. */
  /** Letters to Santa: what the writer sends to the one person who will read it. */
  santaKey: ({ santa }) => `${santa}, I've written my letter to Santa, and this year Santa is you. Only you can open it, so keep it to yourself 🎅✉️`,
  /** What goes with the key to a letter from Santa: written in Santa's voice, and never naming who asked him. */
  fromSantaKey: ({ to }) => `Ho ho ho, ${to}! A letter has come for you from the North Pole. It is waiting at my postbox, and only you can open it 🎅✉️`,
  treeInvite: ({ name }) => `Hang your ornament on ${name}, our tree on the Giving Tree. Add your wish, and open everyone else's 🎄`,
  /** What the square says before Christmas, instead of a greeting that would be early. */
  countdown: ({ days }) => days > 1 ? `${days} days to Christmas` : days === 1 ? 'Christmas is tomorrow' : 'Merry Christmas',
  /** When the wishes open, in the visitor's own days. */
  opens: ({ days }) => days > 1 ? `opens in ${days} days` : days === 1 ? 'opens tomorrow' : 'open now',
  calendar: ({ url }) => ({ summary: 'Open your Christmas wishes 🎁', description: `Your wishes are waiting under your ornament on the Giving Tree. This is your key: ${url}` }),
  reminderEmail: ({ url }) => ({ subject: 'Open your Christmas wishes 🎁', text: `Your wishes are ready on the Giving Tree: ${url}\n\nThis is the one email we said we'd send.` }),
}
/** Words that must never reach a visitor of a wishes-only tree. */
export const MONEY_WORDS = /£|\bpence\b|\dp\b|\bgives?\b|\bgave\b|\bpot\b|charit|donat|sponsor|mosaicads/i
