# gigglebitch — VS Code extension

language support for `.glitch` files in VS Code. gigglebitch is a
layered image-glitching tool (https://glitch.casuconsulto.click/),
and `.glitch` is its small language for describing a stack of
glitch effects. this extension teaches the editor that language:
highlighting, snippets, and live error checking while you type.

## what it does

- syntax highlighting for `.glitch` files: keywords (`layer`, `sub`,
  `alias`, `use`, `as`, `blend` / `fade`), all 29 effects, all 20
  blends, parameter names, enum values, numbers / percentages /
  ranges (`a..b`) / fractions, `$arg` references, `?` alias holes,
  `!` required-arg markers, brackets, and `#` comments.
- snippets: layer line, paren-form filter, sub definition, alias,
  and a cel-shading sub (the worked example from the spec).
- editor configuration: `#` line comments, bracket pairs,
  auto-closing pairs.
- live validation (optional, on by default): the document is checked
  against the gigglebitch API's `POST /dsl/validate` endpoint as you
  type, and errors show up as squiggles with the API's own
  `dsl:line:col` messages. set `gigglebitch.validateOnType` to
  `false` to turn it off, or point `gigglebitch.apiUrl` at another
  API host (default `https://api.casuconsulto.click`).

## install

from a `.vsix` file (there is no marketplace release yet):

```sh
code --install-extension gigglebitch-0.1.2.vsix
```

or in VS Code: extensions view → `...` → install from VSIX.
requires VS Code 1.85 or newer.

to build the `.vsix` yourself:

```sh
npm install -g @vscode/vsce
vsce package
```

## the language, briefly

one line = one layer, max 20 layers. the `layer` keyword is
optional — a line starting with an effect name is a layer.

```
layer channel_shift amount 0.03 blend screen 0.8
blur(radius: 8) normal 50%
mirror vertical
```

subs group filters into a named subroutine; aliases parametrize one
effect:

```
sub celshade(edge: 30%) {
  layer edges mode sobel threshold $edge
  layer invert
  layer blur mode gaussian radius 8
}
celshade blend soft_light 60%

alias softblur blur mode gaussian radius ?
softblur 12
```

values carry their meaning: `35%` is a percent, `1/2` is a fraction,
`10px` is pixels, `a..b` is a range that rolls deterministically
from the seed (default 343). `#` starts a comment to end of line.

full cheat sheet: https://glitch.casuconsulto.click/ — and the spec
is `specs/gigglebitch-dsl-v2.md` in the
[gigglebitch-core](https://github.com/casuconsulto/gigglebitch-core)
repo.

## structure

- `extension.js` — the only runtime code: live validation against
  the API. plain CommonJS, no build step.
- `syntaxes/glitch.tmLanguage.json` — the highlighting grammar
  (generated, see below).
- `snippets/glitch.json` — snippets (generated).
- `language-configuration.json` — comments/brackets.
- `package.json` — extension manifest and settings.
- `scripts/` — grammar generation and tests.

## regenerating the grammar

the grammar and snippets are generated, not hand-written: a
generator called
[bacchus-nauer](https://github.com/casuconsulto/bacchus-nauer)
derives them from the gigglebitch declaration
(`gigglebitch/declaration.json` in gigglebitch-core), so a new
effect highlights the day it is declared. do not hand-edit
`syntaxes/glitch.tmLanguage.json` or `snippets/glitch.json`.

```sh
npm run generate        # regenerate from the declaration
npm test                # token checks + drift check (regenerate, diff empty)
```

the generator is found via `$BACCHUS_BIN`, `bacchus` on PATH, or a
sibling `../bacchus-nauer` checkout built with Go; the declaration
via `$BACCHUS_DECLARATION` or the sibling gigglebitch-core
checkout. using the extension needs neither. how the generated
grammar replaced the earlier hand-written one is in
[docs/history.md](docs/history.md).

## known limits

- highlighting is positional, not semantic: a word that is both an
  effect and a parameter name (`invert`, `edges`) always highlights
  as an effect, and a defined sub/alias name highlights as a plain
  name unless it matches a known effect. the parser is the
  authority, not the colours.
- the DSL has no strings — the grammar doesn't invent any.
- `block` is highlighted as invalid: it was removed from the DSL,
  use `sub`.
- validation needs network access to the API. with no network the
  diagnostics just stay empty — no error is shown for the failed
  check itself, so silence can mean the check never ran.

## license

WTFPL — see `LICENSE`.
