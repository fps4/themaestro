# Build and run products with agents, under governance.

**Agents draft. People decide at gates. Delivery is proven by evidence.**

> The Maestro is a method: an operating model for products that are built and run with agents. This repository is where it is written down. As of 2026-12-07 only its structure exists; the pages are still to come, and the [list below](#what-is-still-to-come) says which.

## The thesis

When agents can write most of the code, a change costs little and changes arrive in volume. The questions that stay expensive are the old ones: why was this built, who agreed to it, and did it work once it was live? A tracker built for people assumes people do the work. An agent tool assumes nobody has to ask permission. What watches production usually stands apart from both. The three do not share a record, so nobody can follow a reason from the strategy down to the incident it caused.

The Maestro's answer is one record that runs from strategy to incident, and three rules that hold along all of it:

1. **Agents draft.** An agent may write the story, the code, the review and the analysis. It acts under an identity of its own, so the record says that an agent did it, and which one.
2. **People decide at gates.** A gate is a named point where a version of something is accepted, sent back or rejected. Only a person passes it. An agent can propose; it cannot decide.
3. **Delivery is proven by evidence.** A story is not done because someone says so. It is done when the facts say so: the change merged, the deploy ran, the check afterwards passed.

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
| Standards held in a library and adopted by product | idea |
| The run half: signals, incidents, cause analyses | idea |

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

## Licence and copyright

Text and diagrams are [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The templates and the agent definitions, all of `templates/`, are MIT. Copyright is held by the author: © 2026 Farid Gurbanov. The name "The Maestro" is not licensed. Which folder is under which, and the full MIT text, are in [LICENSE](LICENSE).

## Elsewhere

- The method's website, [themaestro.dev](https://themaestro.dev), will present the pages beside this repository, once there are pages to present.
- Field notes in the author's own voice are at [faridgurbanov.com](https://faridgurbanov.com).
