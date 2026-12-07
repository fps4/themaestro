# Working in this repository

This repository is public, from its first commit. Everything written here is published. Read [README.md](README.md) first, then [CONTRIBUTING.md](CONTRIBUTING.md) and [LICENSE](LICENSE).

## Rules

- **Written fresh.** Write each page for a public reader. Copy no sentence from any private repository, record or document, and do not split anything out of one. Take the ideas, not the wording.
- **Nothing that identifies anyone.** No company's, client's or tenant's name, no account number, no host or internal link, no identifier from any private system, no person's address. The one place the author's organisation appears is this repository's own GitHub address.
- **The fictional tenant only.** Examples use `aannemer-x`, a made-up building contractor. Invent nothing that resembles a real company.
- **Nothing is claimed as proven.** Each part the method names carries a label: **in use** (with the date it began), **in trial** or **idea**. When unsure, take the weaker label. Never write "proven", "battle-tested" or a number for an effect that was not measured.
- **Vocabulary.** Use the method's own words as `model/` defines them. Until `model/` is written, use the words of the README, and define a new term on the page that first uses it. Add no synonym for a term that already has a name.
- **Diagrams are Mermaid fences** in Markdown. No image files.
- **Licences by folder.** Text and diagrams are CC BY-SA 4.0. `templates/`, which holds the agent definitions too, is MIT. Do not put a file in a folder whose licence does not fit it, and keep copyright "© 2026 Farid Gurbanov".
- **No model call, no secret.** Nothing here calls any AI service, and no workflow needs a secret. Workflows run on GitHub's own runners (`ubuntu-latest`), never a self-hosted one, with the least permissions they need.
- **Principles are the author's.** Do not add, remove or reword a principle unless the author asked for that change by name.
- **Links are relative** between pages, and are checked by hand before a push.

## Pull requests

- One story per pull request, ready for review (not a draft), with a line `Implements: <the story's id>` in its description. The title and commits may lead with the story's number.
- Squash-merge on the author's word only. No auto-merge.
- Commit messages end with the attribution line the session provides.
- Before pushing, read your own diff for anything the rules above forbid. The secrets check runs on every pull request and on `main`.
