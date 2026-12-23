# Agent-ready design systems: what the evidence says

Checked 2026-12-22. Recheck when WCAG 3 picks a contrast method, DTCG publishes after 2025.10, or a release changes the agent guide.

## Findings that shaped Kurofoam

| Finding | Source | What Kurofoam does |
| --- | --- | --- |
| One large `DESIGN.md` gave about 30% of the design system context, against about 80% for a skill or MCP server, and used about 92% more tokens on a sign-in screen. Atlassian says the numbers are not conclusive. | [Atlassian, 2026-06-15](https://www.atlassian.com/blog/ai-at-work/atlassians-design-md-is-here-what-we-learned-testing-portable-design-context-in-practice) | Keeps `DESIGN.md` short and human. Agents get a small skill that opens one reference at a time. |
| A skill, MCP server, and CLI generated from one source avoid drift. Skill plus CLI was 8% faster and used 8% fewer tokens than skill plus MCP. | [Atlassian, 2026-09-16](https://www.atlassian.com/blog/ai-at-work/giving-ai-agents-design-system-context-from-the-terminal-what-we-learned-building-a-cli) | Generates the skill from the shipped code and adds one command. No MCP server. |
| A guide, a stylesheet with a bounded class list, and deterministic checks cut known failures from 91 to 39 over six pages. That is a small test of failures the team already knew. | [Vercel, 2026-08-31](https://vercel.com/blog/how-our-agents-build-on-brand-pages-with-design-md) | Publishes the whole class list, and fails unknown classes. |
| Clear rules belong in linters. Judgment belongs in prose, next to the code. | [Vercel, 2026](https://vercel.com/blog/teaching-agents-product-design-at-vercel) | `kurofoam check` covers what source can prove. The skill covers hierarchy, states, and copy. |
| Agents never opened an available skill in 56% of runs. An explicit instruction raised use above 95%. | [Vercel, 2026-01-27](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals) | The README gives apps a short `AGENTS.md` snippet that names the file and the command. |

## Standards

| Standard | Status | Choice |
| --- | --- | --- |
| [DESIGN.md format](https://github.com/google-labs-code/design.md) | Alpha | Uses its section order. Skips its YAML tokens, which would copy `tokens/source.json`. |
| [DTCG 2025.10](https://www.designtokens.org/technical-reports) | Latest stable version | Already emitted. |
| [WCAG 3.0 draft, 2026-09-10](https://www.w3.org/TR/2026/WD-wcag-3.0-20260910/) | Contrast algorithm "yet to be determined" | WCAG 2.2 stays the gate. APCA stays advisory. |
| CSS | `light-dark()`, container queries, `:has()`, and `text-wrap: balance` are widely available. `contrast-color()`, `field-sizing`, and anchor positioning became newly available in 2026. | Uses only widely available features. The app positions menus until anchor positioning settles. |

## Limits

These are vendor reports, mostly from small internal tests on other design systems. They support the shape of the guide, not a promised gain. [ADR 0007](../adr/0007-agent-guide-and-source-check.md) records the one test run on Kurofoam itself.
