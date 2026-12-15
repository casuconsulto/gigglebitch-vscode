# gigglebitch — VS Code extension

language support for `.glitch` files — the gigglebitch DSL, the layered
image-glitching language behind https://glitch.casuconsulto.click/.
the editor now knows the language it's hosting, instead of staring at
your layers like they owe it money.

## what it does

- syntax highlighting for `.glitch` files: keywords (`layer`, `sub`, `alias`,
  `use`, `as`, `blend` / `fade`), all 29 effects, all 20 blends, parameter
  names, enum values, numbers / percentages / ranges (`a..b`) / fractions,
  `$arg` references, `?` alias holes, `!` required-arg markers, parens /
  braces / brackets, `#` comments
- snippets: layer line, paren-form filter, sub definition, alias, and the
  cel-shading sub (the worked example from the spec)
- editor configuration: `#` line comments, bracket pairs, auto-closing pairs
- live validation (optional, on by default): the document is checked against
  the gigglebitch API's `POST /dsl/validate` endpoint as you type, and
  errors show up as squiggles with the API's own `dsl:line:col` messages.
  set `gigglebitch.validateOnType` to `false` to turn it off, or point
  `gigglebitch.apiUrl` at another API host. the squiggle is the API
  clearing its throat; it only speaks when spoken to, per keystroke.

## install

from a `.vsix` (no marketplace release yet — the extension travels by
hand, like a mixtape):

```sh
code --install-extension gigglebitch-0.1.0.vsix
```

or in VS Code: extensions view → `...` → install from VSIX.

to build the `.vsix` yourself:

```sh
npm install -g @vscode/vsce
vsce package
```

## the language, briefly

one line = one layer, max 20 layers. the `layer` keyword is optional — a
line starting with an effect name is a layer. brevity is not a feature
here, it's the whole personality.

```
layer channel_shift amount 0.03 blend screen 0.8
blur(radius: 8) normal 50%
mirror vertical
```

subs group filters into a named subroutine; aliases parametrize one effect:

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
`10px` is pixels, `a..b` is a range that rolls deterministically from the
seed (default 343). `#` starts a comment to end of line. no units
guessed, no numbers wearing a trench coat pretending to be other numbers.

full cheat sheet: https://glitch.casuconsulto.click/ — and the spec lives at
`specs/gigglebitch-dsl-v2.md` in the gigglebitch-core repo.

## regenerating the grammar

the effect / blend / parameter / enum lists in the grammar are derived from
the canonical registry in gigglebitch-core, not hand-typed. hand-typed
lists are where drift goes to breed. re-run the generator after the
registry changes:

```sh
python3 scripts/generate-grammar.py
python3 scripts/generate-grammar.py --check   # drift check, writes nothing
```

it reads `../gigglebitch-core/gigglebitch/primitives.json` (override
with `--primitives <path>`) and rewrites
`syntaxes/glitch.tmLanguage.json`. check the diff before committing —
a registry change should show up as exactly the names that changed,
nothing else moving in the night.

bacchus-nauer evaluation (2026-12-15, declaration hash
`3702125133efd823`): the generated grammar/snippets were compared
against this extension's and **not landed** — they are poorer.
prim and slot lists match exactly (29/51), but the generated
grammar uses scope `source.gigglebitch` (this extension is
`source.glitch` throughout), covers only blends/palettes/detectors
as enum constants (40 names; the 28 slot enum values — gaussian,
sobel, ramp, horizontal, true/false, … — are missing), and has no
definition/reference captures, no invalid-`block`, no boolean, no
`..` range operator, no `?` placeholder, no `!`, no punctuation;
it also invents a quoted-string pattern for a dsl with no strings
and drops the `preset` keyword (it does add `mode`/`parens`,
which this grammar lacks). generated snippets are static example
lines with no tabstops, against the five tabstop snippets here.
when the bacchus generator grows those, this generator retires;
until then `--check` is the guard.

## known limits

- highlighting is positional, not semantic: a word that is both an effect
  and a parameter name (`invert`, `edges`) always highlights as an effect,
  and a defined sub/alias name highlights as a plain name unless it matches
  a known effect. the parser is the authority, not the colours.
- the DSL has no strings — the grammar doesn't invent any.
- `block` is highlighted as invalid: it was removed from the DSL, use `sub`.
  the red paint is a memorial and a warning in one coat.
- validation needs network access to the API (default
  https://api.casuconsulto.click). with no network the diagnostics just stay
  empty — no error is shown for the failed check itself. silence, in this
  one case, means the phone line is down, not that everything is fine.

## license

WTFPL.
