# From idea to live. Compliant by design. Yours to keep.

**People decide. Agents build. One record shows both.**

> The Maestro is one place where a product owner decides what is built, an expert answers for how, and agents build and run it under the standards in force. This repository is where its method is written down. It says where The Maestro is going: what runs today and what is still an idea is in [the table below](#how-much-to-trust-each-part). As of 2026-12-15 only the method's structure exists here; the pages are still to come, and the [list below](#what-is-still-to-come) says which.

## The thesis

Nobody has to understand an engine to drive a car. To have software of its own, an organisation still has to understand how software is made: it hires engineers before it knows what the product is worth, or it takes a tool that builds quickly and answers for nothing.

Agents change the cost of a change, not the questions around it. When agents can write most of the code, changes arrive in volume, and the questions that stay expensive are the old ones: why was this built, who agreed to it, was it held to the rules it is under, and did it work once it was live?

The Maestro's answer is four roles, each answering for one thing, and one record that holds what they did.

| Role | What it does | Answers for |
|---|---|---|
| **The owner** | Knows the work the product is for. Says what is wanted, and approves each requirement in plain language before anything is built. | What is built |
| **The expert** | An architect or engineer who knows the field. Reviews the design and the choices that are hard to undo. The organisation's own, or one from outside. | How it is built |
| **Agents** | Write the stories, the code, the reviews and the analyses, each under an identity of its own, and only inside what a person approved. | Nothing: they are held to the approved story and the rules |
| **The platform** | Keeps the controls a change must pass, and one record of who approved what, which rule it was held to and what went live. | The controls and the record |

Three rules hold along all of the record:

1. **Agents draft.** An agent may write the story, the code, the review and the analysis. It acts under an identity of its own, so the record says that an agent did it, and which one.
2. **People decide at gates.** A gate is a named point where a version of something is accepted, sent back or rejected. Only a person passes it. An agent can propose; it cannot decide.
3. **Delivery is proven by evidence.** A story is not done because someone says so. It is done when the facts say so: the change merged, the deploy ran, the check afterwards passed.

### Who answers for what

- **The platform answers for the build:** every change that goes live has passed the controls for the standards in force, and the record shows it.
- **The organisation answers for the use:** which standards apply to its product, and what it asks for.

That is the promise it is built towards. Today the record shows who approved each change and which story it traces to. A control that checks a standard on every change is still an idea: the library lists rules and does not enforce them. What the method says about a law or a standard is a reading, not legal advice.

### Who it is for, and where it starts

Organisations that need software of their own and have little engineering capacity: a product owner who knows the work, with an expert beside them. It also fits a team of engineers that already builds with agents and has to account for every change.

It starts in care. Care organisations are short of people, their software handles some of the most sensitive data there is, and the rules they are under keep growing. That is where speed and control pull hardest against each other. Nobody in care has been asked yet: care is a choice of where to look first, not a market that has answered.

### Yours to keep

What is built belongs to the organisation that asked for it: the repository, the code and the record of every decision, written in ordinary, widely used technology. It can start with one product and one owner, and it can stop and keep all three. Parts that experts publish for others to build on are an idea; what a licence for such a part says, and who answers when one fails, is still to be set.

The method has two halves, building a product and running it, held in the same record. Governance is not a third half beside them. It is what runs through both.

## The picture

How the things the method records relate. Arrows read "leads to" unless they are labelled.

```mermaid
flowchart TD
  S["Strategy<br/>why, as statements that rest on assumptions"]
  G["Goals<br/>what the product is for"]
  U["Use cases<br/>an actor reaching a goal"]
  T["Stories<br/>one change, one pull request, with acceptance criteria"]
  D["Decisions<br/>what was chosen, and why"]
  E["Evidence<br/>merge, deploy, checks after the deploy"]
  A["Acceptance<br/>a person accepts, or sends back"]
  I["Incidents and their causes<br/>the run half of the record"]
  ST["Stages<br/>how mature the product is"]

  S --> G
  G --> U
  U --> T
  S -. "a decision is taken under a strategy" .-> D
  D -. "stories follow a decision" .-> T
  T --> E
  E --> A
  A -- "accepted use cases carry a goal towards its next stage" --> ST
  ST -. "what a stage means is written in the strategy" .-> S
  E --> I
  I -- "a cause leads to new stories" --> T
  I -. "a broken assumption starts a new version of the strategy" .-> S
```

## Building and running

| | Build | Run |
|---|---|---|
| What happens | Strategy, goal, use case, story, pull request, deploy. Specialist agents do the work between the gates. | A signal, an incident, an analysis of its cause, and the stories that follow from the analysis. |
| How governance holds | Only a person passes a gate. Agents and people act under separate identities. A decision is versioned and never edited after it is accepted. | How serious something is decides who must act. A fix is traced back to its cause. Standards are checked, not assumed. |

"Running a product with agents" is the phrase this method uses. A reader who arrives looking for anomaly detection over telemetry will not find it here, and is told so plainly.

## How much to trust each part

Nothing here is claimed as proven. Each named part carries one label, and where there was doubt the weaker label was taken.

| Label | Means |
|---|---|
| **in use** | It has run on a real product since a date the page states. Even then it is the author's experience, not a measured result. |
| **in trial** | It is being run now and has not yet been judged. |
| **idea** | It is a position the author holds and has not yet run. |

| Part | Label |
|---|---|
| One record from strategy to story, with decisions that stories follow | in trial |
| Gates that only a person passes | in trial |
| Specialist agents, each with its own identity and limits | in trial |
| Delivery proven by merge and deploy | in trial |
| A change merged by rule when it traces to a story a person approved | in trial |
| Standards held in a library and adopted by product | idea |
| The run half: signals, incidents, cause analyses | idea |
| A seat for a product owner who has never worked with code | idea |
| Experts from outside the organisation | idea |
| Controls that check a standard on every change | idea |
| Parts that experts publish and others build on | idea |
| Leaving with the product, its repository and its record | idea |

As of 2026-12-15 the author uses it every day on products of the author's own, as the only owner and the only expert. There is no customer and no second organisation.

The run half and the standards are the youngest parts and, for now, rank as ideas however much they have been used. When a page shows what ran and what came of it, its label is raised on that page and here.

## How to read this repository

Start here, then the folders in this order. Every folder has one page that says what will be in it. None is written yet.

| Folder | Will hold | Written | Licence |
|---|---|---|---|
| [`model/`](model/README.md) | The artifact types, how they relate, the gates, the lifecycle | not yet | CC BY-SA 4.0 |
| [`principles/`](principles/README.md) | The author's position, in a small set of principles, one page each | not yet | CC BY-SA 4.0 |
| [`practices/`](practices/README.md) | Strategy, architecture, agentic workflow, governance, operations | not yet | CC BY-SA 4.0 |
| [`templates/`](templates/README.md) | Files to copy into your own repository, and the specialists' definitions | not yet | MIT |
| [`example/`](example/README.md) | One goal on a made-up company, carried from strategy to deploy | not yet | CC BY-SA 4.0 |
| [`site/`](site/README.md) | The source of the method's website | first page, its signup and a privacy page | pages CC BY-SA 4.0 |
| [`list/`](list/README.md) | The code behind the website's email list: one small function, its tests and its infrastructure | yes | MIT |

Other files: [CONTRIBUTING.md](CONTRIBUTING.md) says what is welcome and what is not, [LICENSE](LICENSE) says what you may do with the content, and [CLAUDE.md](CLAUDE.md) holds the rules for an agent that works in this repository.

## What is still to come

- The model: the artifact types and their lifecycle, then the gates.
- A first set of principles, with at least one each for building, governing and running.
- The templates for a story, a use case, a decision, a strategy and a cause analysis, and the definitions of five specialists: scout, clerk, planner, builder and critic.
- One worked example on the made-up company `aannemer-x`, following a single goal from its strategy to its deploy and beyond.
- The practices, last, since they lean on the others.

Pages arrive one at a time. Each is meant to be cited from a field note and to cite it back, and each carries its label.

## What is not here

The software that implements the method is not published here, and neither is any real company's record. This repository holds text, diagrams (written as Mermaid, so GitHub draws them), templates, one example on a fictional company and, in `site/`, the source of the website.

## Where this repository lives, and what was done by hand

This repository lives at [github.com/themaestro-dev/themaestro](https://github.com/themaestro-dev/themaestro), in the GitHub organisation The Maestro's public repositories are kept in. It was at `fps4/themaestro` until 2026-12-19. The old address redirects, with the history, the pull requests and their numbers kept. **No repository named `fps4/themaestro` is to be made again**: it would take over the redirect, and every link that follows it would lead to the wrong place.

What the author did by hand, and when:

| Date | What | Done |
|---|---|---|
| 2026-12-19 | Transferred the repository from `fps4` to `themaestro-dev`. | yes |
| 2026-12-19 | Ran the organisation's rules over it, and checked them: 25 hold, 0 fail, 0 cannot be told. For this repository that set secret scanning with push protection, the ruleset on `main` (changes only by pull request) and approval for an outside contributor's fork; the rest held already. | yes |
| still to do | Gave Cloudflare's GitHub connection this repository in the new organisation, and pointed the site's project at it. Until then the site may not build from the new address; [`site/README.md`](site/README.md) says what to check. | not yet |
| still to do | Once the list's deploy role exists in the cloud account, set its trust policy's subject to the one in [`list/README.md`](list/README.md#deploy-role-trust-policy). Nothing running depends on it before then. | not yet |

## Licence and copyright

Text and diagrams are [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The templates and the agent definitions, all of `templates/`, are MIT. Copyright is held by the author: © 2026 Farid Gurbanov. The name "The Maestro" is not licensed. Which folder is under which, and the full MIT text, are in [LICENSE](LICENSE).

## Elsewhere

- The method's website, [themaestro.dev](https://themaestro.dev), will present the pages beside this repository, once there are pages to present.
- Field notes in the author's own voice are at [faridgurbanov.com](https://faridgurbanov.com).
