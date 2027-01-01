// A plain-text map of the site for AI assistants, built from the pages themselves.
import { allTerms } from '../glossary.js';

const plays = Object.values(import.meta.glob('./playbook/*.md', { eager: true })).sort((a, b) => a.frontmatter.order - b.frontmatter.order);
const stories = Object.values(import.meta.glob('./stories/*.md', { eager: true }));
const terms = allTerms(import.meta.glob('./glossary/*.md', { eager: true }));

export function GET({ site }) {
  const abs = u => new URL(`${u.replace(/\/$/, '')}/`, site).href;
  const line = p => `- [${p.frontmatter.title}](${abs(p.url)}): ${p.frontmatter.summary}`;
  return new Response(`# The Software Factory

> You do not install a software factory. You tune one. A community guide to delivering software with AI coding agents, one constraint at a time. Started by Ofir Makmal. Words are CC BY 4.0.

## Start here

- [What is a software factory?](${abs('/what-is-a-software-factory')}): the definition, and what it means in practice
- [Manifesto](${abs('/manifesto')}): seven beliefs and what we refuse
- [Journey](${abs('/journey')}): six stages from autocomplete to lights out, and the constraint at each
- [State of the Software Factory 2027](${abs('/survey')}): a free, anonymous survey about AI coding agents in software delivery, with a readiness report. Open until January 31, 2027
- [Lights Out](${abs('/lights-out')}): a simulator of a delivery line

## Playbook

${plays.map(line).join('\n')}

## Stories

${stories.map(line).join('\n')}

## Glossary

${terms.map(t => `- [${t.term}](${t.url ? abs(t.url) : `${abs('/glossary')}#${t.id}`}): ${t.definition}`).join('\n')}
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
