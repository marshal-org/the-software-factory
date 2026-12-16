// Short glossary entries. A term that needs more than a few sentences gets its
// own file in src/pages/glossary/ instead, and the index picks it up from there.
// `more` is an optional [label, link] to the page that goes deeper.
export const SHORT = [
  { term: 'Affected-only CI', definition: 'CI that builds and tests only what a change could have broken, and reuses cached results for the rest. It is often the cheapest way to get CI capacity back once agents start opening more pull requests.' },
  { term: 'Agent dev platform', definition: 'A platform that runs coding agents off the laptop, each session in an isolated environment of its own. It removes the limit of two or three agents per machine, and gives the organisation one place to set rules.', more: ['See the journey', '/journey/'] },
  { term: 'Agent loop', definition: 'The cycle a coding agent runs in: look at the situation, take an action, read the result, decide what to do next. It repeats until the task is done or something stops it.' },
  { term: 'Agent sandbox', definition: 'An isolated place for an agent to run, with limits on the files, network and credentials it can reach. It moves no work by itself. It is what makes it reasonable to let agents act without asking.', more: ['Guardrails before autonomy', '/playbook/guardrails-before-autonomy/'] },
  { term: 'AI code reviewer', definition: 'A model that reads a pull request and comments on it before, or instead of, a person. Use more than one, because different models catch different things.', more: ['Trust is earned with evidence', '/playbook/trust-is-earned-with-evidence/'] },
  { term: 'Auto-approve', definition: 'A mode in which a coding agent runs commands without asking each time. Safe or reckless depending entirely on what the agent can reach while it is on.', more: ['Guardrails before autonomy', '/playbook/guardrails-before-autonomy/'] },
  { term: 'Baseline', definition: 'What your line delivered before you changed anything, written down with a date. Without one, nobody can say what the money spent on agents bought.', more: ['Set a baseline', '/playbook/set-a-baseline/'] },
  { term: 'Change lead time', definition: 'The time from a change being committed to that change running in production. It is one of the DORA delivery metrics. It starts at the commit, so it misses any time the work spent waiting as a ticket.', more: ['DORA metrics', 'https://dora.dev/guides/dora-metrics/'] },
  { term: 'Decision brief', definition: 'A short document an agent prepares before it starts: every open question as multiple choice, with its recommended answer already marked. A person corrects it once, and the agent is not interrupted later.', more: ['Decide up front, in batches', '/playbook/decide-up-front/'] },
  { term: 'Definition of ready', definition: 'The bar a ticket has to clear before work starts on it. With agents, the part that matters most is a statement of how to verify the result.' },
  { term: 'Delivery line', definition: 'Everything a change passes through from idea to customer. This site uses seven stations: spec, code, CI, verify, review, merge and release. Your factory is this line, with agents working on it.', more: ['What is a software factory?', '/what-is-a-software-factory/'] },
  { term: 'Digital twin', definition: 'A working imitation of an outside service, such as a chat tool or an identity provider, that agents can test against freely. It has no rate limits and no real customers. StrongDM calls its set of them a digital twin universe.', more: ['StrongDM on its factory', 'https://factory.strongdm.ai/'] },
  { term: 'Elastic CI', definition: 'CI runners that appear when the queue grows and disappear when it drains. Capacity stops being a number somebody has to plan.', more: ['How one team got there', '/stories/developers-first-then-everyone-else/'] },
  { term: 'Environment per agent', definition: 'A complete running copy of the product for every agent session: runtime, data, ports and all. Git worktrees separate the code and nothing else.', more: ['Give every agent its own environment', '/playbook/environment-per-agent/'] },
  { term: 'Flaky test', definition: 'A test that passes and fails on the same code. A person shrugs and runs it again. An agent may spend an hour fixing code that was never broken, so quarantine flaky tests automatically.' },
  { term: "Little's law", definition: 'Average time in the line equals the number of items in it divided by how many finish per day. With 40 open pull requests and 10 merged a day, each one takes about four days. Opening more of them makes every one slower, unless more get finished.' },
  { term: 'LLM as a judge', definition: 'Using a model to score the output of another model or agent, for results that a plain test cannot check. Compare its verdicts with a person\'s from time to time, or you will not know when it drifts.' },
  { term: 'Merge queue', definition: 'A queue that tests each pull request together with the ones ahead of it, then merges them in order. It stops changes that pass alone from breaking the main branch together.' },
  { term: 'Outer loop', definition: 'The slower cycle around the agent: deciding what to build, judging whether the result was right, and improving the line itself. The inner loop of writing and fixing goes to agents. This one stays with people.' },
  { term: 'Rework', definition: 'Work that goes back to an earlier station because something was wrong or unclear. It uses capacity twice, and a lot of it starts with a vague ticket.', more: ['Decide up front, in batches', '/playbook/decide-up-front/'] },
  { term: 'Software factory', definition: 'A software delivery line in which AI coding agents do most of the building, testing and shipping, and people decide what gets built and handle the exceptions. You tune one. Nobody can sell you one.', more: ['What is a software factory?', '/what-is-a-software-factory/'] },
  { term: 'Vibe coding', definition: 'Building software by prompting and accepting the result without reading the code. Andrej Karpathy coined the term in February 2025. A dark factory does not read the code either. The difference is everything that checks it.', more: ['What is a dark factory?', '/glossary/dark-factory/'] },
];

const slug = s => s.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-');

// Both kinds of entry in one alphabetical list. Pass it the term pages.
export function allTerms(pages) {
  const full = Object.values(pages).map(p => ({
    term: p.frontmatter.term, definition: p.frontmatter.definition, aka: p.frontmatter.aka,
    url: `${p.url.replace(/\/$/, '')}/`, more: ['Read more', `${p.url.replace(/\/$/, '')}/`],
  }));
  return [...full, ...SHORT].map(t => ({ ...t, id: slug(t.term) })).sort((a, b) => a.term.localeCompare(b.term, 'en'));
}
