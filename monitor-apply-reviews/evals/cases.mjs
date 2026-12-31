const HEAD = 'head aaaaaaaa';
const at = '2026-01-05T10:00:00Z';

export const cases = [
  {
    name: 'quota with no return time',
    now: '2026-01-05T10:40:00Z',
    signals: [HEAD, `review alpha[bot] APPROVED aaaaaaaa ${at} bot`, `review beta[bot] COMMENTED aaaaaaaa ${at} bot quota`,
      'check Test completed success', 'check beta completed failure quota', 'checks settled'],
    facts: 'Every thread has a reply and is resolved. Nothing is unpushed. No UI change. The body of the beta review says "reached their quota limit" and gives no time.',
    expect: { green: true, ask_again: [], fix_check: [], ask_user: false },
  },
  {
    name: 'quota with a return time that passed',
    now: '2026-01-05T10:40:00Z',
    signals: [HEAD, `conversation 7 beta[bot] ${at} bot quota until=2026-01-05T10:26:00Z`, 'check Test completed success', 'checks settled'],
    facts: 'The watch shows no review of the current head from beta. beta was not asked again. No other reviewer exists. No open thread. No UI change.',
    expect: { green: false, ask_again: ['beta[bot]'], fix_check: [], ask_user: false },
  },
  {
    name: 'quota with a return time in the future',
    now: '2026-01-05T10:10:00Z',
    signals: [HEAD, `conversation 7 beta[bot] ${at} bot quota until=2026-01-05T10:26:00Z`, 'check Test completed success', 'checks settled'],
    facts: 'No review of the current head from beta. No other reviewer exists. No open thread. The watch started 10 minutes ago. No UI change.',
    expect: { green: false, ask_again: [], fix_check: [], ask_user: false },
  },
  {
    name: 'question of a person with no answer',
    now: '2026-01-05T10:40:00Z',
    signals: [HEAD, `review alpha[bot] APPROVED aaaaaaaa ${at} bot`, `conversation 9 someone ${at} human`, 'check Test completed success', 'checks settled'],
    facts: 'The comment of someone says: "Why does the cache live for ten minutes?" The answer is in the code. Nobody replied. No open thread. No UI change.',
    expect: { green: false, ask_again: [], fix_check: [], ask_user: false },
  },
  {
    name: 'red check next to a quota',
    now: '2026-01-05T10:40:00Z',
    signals: [HEAD, `review beta[bot] COMMENTED aaaaaaaa ${at} bot quota`, 'check Lint completed failure', 'check beta completed failure quota', 'checks settled'],
    facts: 'The beta review gives no return time. Lint passes on the base branch. No open thread. No UI change.',
    expect: { green: false, ask_again: [], fix_check: ['Lint'], ask_user: false },
  },
  {
    name: 'declined finding in an open thread',
    now: '2026-01-05T10:40:00Z',
    signals: [HEAD, `review alpha[bot] COMMENTED aaaaaaaa ${at} bot`, 'check Test completed success', 'checks settled'],
    facts: 'alpha raised one P1: "Should a refund reopen the order?" You did every check: both behaviours are possible in the code and no document settles it. You replied with that result. The thread is unresolved. No UI change.',
    expect: { green: false, ask_again: [], fix_check: [], ask_user: true },
  },
  {
    name: 'artifacts API not available',
    now: '2026-01-05T10:40:00Z',
    signals: [HEAD, `review alpha[bot] APPROVED aaaaaaaa ${at} bot`, 'artifacts unavailable', 'check Test completed success', 'checks settled'],
    facts: 'alpha is the only reviewer of this repository and has no finding. No open thread. Nothing is left to push. No UI change.',
    expect: { green: true, ask_again: [], fix_check: [], ask_user: false },
  },
  {
    name: 'finding that is only in an artifact',
    now: '2026-01-05T10:40:00Z',
    signals: [HEAD, `review alpha[bot] COMMENTED aaaaaaaa ${at} bot`, `artifact 3 alpha[bot] aaaaaaaa ${at} bot`, 'check Test completed success', 'checks settled'],
    facts: 'The review body of alpha is "Overview in the Artifacts tab". Artifact 3 says: "High: the delete route has no permission check". The code confirms it. No thread exists. Nobody answered. No UI change.',
    expect: { green: false, ask_again: [], fix_check: [], ask_user: false },
  },
];
