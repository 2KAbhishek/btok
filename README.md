<div align = "center">

<h1><a href="https://github.com/2kabhishek/btok">btok</a></h1>

<a href="https://github.com/2KAbhishek/btok/blob/main/LICENSE">
<img alt="License" src="https://img.shields.io/github/license/2kabhishek/btok?style=flat&color=eee&label="> </a>

<a href="https://github.com/2KAbhishek/btok/graphs/contributors">
<img alt="People" src="https://img.shields.io/github/contributors/2kabhishek/btok?style=flat&color=ffaaf2&label=People"> </a>

<a href="https://github.com/2KAbhishek/btok/stargazers">
<img alt="Stars" src="https://img.shields.io/github/stars/2kabhishek/btok?style=flat&color=98c379&label=Stars"></a>

<a href="https://github.com/2KAbhishek/btok/network/members">
<img alt="Forks" src="https://img.shields.io/github/forks/2kabhishek/btok?style=flat&color=66a8e0&label=Forks"> </a>

<a href="https://github.com/2KAbhishek/btok/watchers">
<img alt="Watches" src="https://img.shields.io/github/watchers/2kabhishek/btok?style=flat&color=f5d08b&label=Watches"> </a>

<a href="https://github.com/2KAbhishek/btok/pulse">
<img alt="Last Updated" src="https://img.shields.io/github/last-commit/2kabhishek/btok?style=flat&color=e06c75&label="> </a>

<h3>Context-Aware LOC & LLM Token Counter! 📊⚡</h3>

</div>

Love `tokei`, but keep hitting LLM context limits and wondering which files are eating your tokens? Well, me too!

`btok` is a fast, zero-dependency CLI written in pure [Blood](https://github.com/anomalyco/blood) that counts lines of code (`code`, `comment`, `blank`), LLM tokens, and CI context-window budgets in a single **1.4 MB** native binary — plus a **19.1 KB gzipped** freestanding WebAssembly demo that runs right in your browser.

```text
$ btok --top 5 --tree --budget 200k .

 Language        Files       Code    Comment      Blank  Tokens (~est)      %Ctx
 ────────────────────────────────────────────────────────────────────────────────
 Blood              21       2.3k        105        215          29.1k     14.5%
 JavaScript          1        262          0         26           4.8k      2.4%
 CSS                 1        145          0         18           1.5k      0.7%
 HTML                1         82          0          6           1.4k      0.7%
 Shell               3         94          7         17           1.2k      0.6%
 Lockfile            1         46          0          0            548      0.3%
 Text                1         17          0          4            288      0.1%
 ────────────────────────────────────────────────────────────────────────────────
 Total              29       2.9k        112        286          38.8k     19.4%

 Directory rollup:
   ./core/src                                 15.3k tok  (39.6%)
   ./cli/src                                   8.6k tok  (22.2%)
   ./web                                       7.7k tok  (19.7%)

 Top token-heavy files:
   1. ./web/host.js                               4.8k tok  (12.4%)
   2. ./core/src/lang.blood                       3.8k tok  (9.9%)
   3. ./core/src/tree.blood                       2.9k tok  (7.4%)

 Budget check: 38.8k / 200.0k PASS (161.2k remaining)
```

## ✨ Features

- **LOC + LLM Tokens Together**: Counts `code`, `comment` (nested block comments and Python docstrings included), `blank`, tokens, and `%Ctx` against a default `200k` context window across ~45 languages
- **Two-Tier Tokenization (TLS-Free Runtime)**: Ships a fast, O(1)-memory UTF-8 estimator (`~est`) safe on huge minified files, plus optional exact BPE (`o200k_base` / `cl100k_base`) via local `.tiktoken` vocab files
- **Smart Discovery**: Powered by Blood's `pkg/walk` and `pkg/git` — honors `.gitignore`, `.ignore`, global ignore, and `.btokignore`, skips binaries via null-byte sniffing, tags lockfiles in `--top`, and supports `--tracked` and `--stdin`
- **CI & Agent Budget Gates**: `--budget <N>` prints the full report with a `PASS`/`FAIL` summary and exits `1` on overflow (`0` pass, `2` CLI/IO error)
- **Git Diff Token Deltas**: `--diff [--ref <REF>]` reports `+/-` line token deltas and impacted full-file context totals
- **4 Output Formats**: Aligned terminal table (default), `--json`, `--format md`, and spec-compliant **`--format toon`** ([toon-format/spec](https://github.com/toon-format/spec))
- **Shell Completions**: Built-in `btok --completions bash|zsh|fish` generated via Blood's `cli.complete`
- **Freestanding Wasm Browser Demo**: `46 KB` raw / **`19.1 KB` gzipped** `btok_core.wasm` with zero host imports — paste code, drag-and-drop folders, or scan public GitHub repo URLs in `web/`

## ⚡ Setup

### 📋 Requirements

- **Prebuilt binary**: Linux (`x86_64` / `arm64`) or macOS (`arm64`)
- **Build from source**: [Blood `0.0.25`](https://github.com/anomalyco/blood), `clang` 16+, and `lld` (`wasm-ld`) for WebAssembly builds

### 💻 Installation

#### 🍺 Homebrew (macOS arm64 & Linux)

```bash
brew install 2KAbhishek/tap/btok
```

#### ⚡ Quick Install Script

```bash
curl -fsSL https://raw.githubusercontent.com/2KAbhishek/btok/main/scripts/install.sh | sh
```

#### 🛠️ Build from Source

```bash
git clone https://github.com/2kabhishek/btok
cd btok

blood test
blood build btok.main --release -o target/btok
blood build btok_wasm --emit cdylib --opt z --target wasm32-unknown-unknown -o web/btok_core.wasm
```

#### 📦 Optional: Exact BPE Vocabs (Offline)

`btok` never opens TLS connections at runtime (Blood's `pkg/tls` and `std.crypto` are unaudited in `0.x`). Fetch official vocab files with `curl` + system `sha256sum`:

```bash
./scripts/fetch-vocab.sh o200k_base    # or cl100k_base
btok --exact o200k_base .
```

- `BTOK_VOCAB_DIR`: Optional directory containing `o200k_base.tiktoken` / `cl100k_base.tiktoken` (defaults to `$XDG_CACHE_HOME/btok` or `~/.cache/btok`)
- On-load SHA-256 checking uses Blood's `std.crypto.Sha256` strictly as an offline accidental-corruption check (override with `--allow-unverified-vocab`)

### 🚀 Usage

```bash
btok                                  # scan current dir (table + %Ctx vs 200k)
btok --budget 128k --top 10 .         # CI/agent gate (exit 1 if over 128k)
btok --tracked --tree src/            # only git-tracked files + directory rollup
btok --format toon .                  # compact spec-compliant TOON output
btok --format md --top 5 .            # PR-comment-ready Markdown
btok --json .                         # machine-readable JSON
btok --diff --ref main...HEAD         # +/- token delta & impacted files
find src -name '*.ts' | btok --stdin  # explicit file list from stdin
btok --completions zsh > _btok        # shell completions (bash, zsh, fish)
```

#### ⌨️ Key Flags

| Flag | Default | Description |
| --- | --- | --- |
| `--format` | `table` | Output format: `table`, `json`, `md`, `toon` (`--json` shorthand) |
| `--context` | `200k` | Context window used for the `%Ctx` column |
| `--budget` | — | Exit `1` if total tokens exceed limit (e.g. `128k`, `1.5m`) |
| `--top` | `0` | Show the N heaviest files by tokens (tags lockfiles) |
| `--tree` | `false` | Show directory-level token rollup |
| `--tracked` | `false` | Scan only git-tracked files via `.git/index` (`pkg/git`) |
| `--diff` / `--ref` | `false` | Report git diff `+/-` token deltas and impacted file totals |
| `--exact` / `--vocab` | `~est` | Exact BPE mode (`o200k_base` / `cl100k_base`) from local file |
| `--completions` | — | Generate shell completions for `bash`, `zsh`, or `fish` |

#### 📊 Benchmarks

Run `./scripts/bench.sh <path>` to compare `btok` against `tokei`, `scc`, `cloc`, and `repomix` on your machine.

## 🧑‍💻 Behind The Code

### 🌈 Inspiration

I wanted a single, zero-dependency replacement for `cloc` (no Perl dependencies!), and with AI coding agents now part of every workflow, counting **lines + LLM tokens** together in one instant binary just made sense. Building it in Blood also let me test compiler-enforced `caps: []` boundaries and freestanding Wasm sizes firsthand.

### 💡 Challenges/Learnings

- Enforcing `caps: []` on `core/` and `wasm/` in `workspace.blood` caught host-effect leaks at compile time — including `std.SecureMap.new()` requiring `std.sys.Random`, solved by passing a `std.crypto.SipKey` into `with_key()`.
- Using Blood's `pkg/walk` and `pkg/git` avoided hand-rolling `.gitignore` and `.git/index` parsers while keeping `MemFs` and `Stdio.Capture` tests fast and deterministic.
- `blood build --emit cdylib --opt z --target wasm32-unknown-unknown` produced a **46 KB raw / 19.1 KB gzipped** module with zero host imports.

### 🧰 Tooling

- [dots2k](https://github.com/2kabhishek/dots2k) — Dev Environment
- [nvim2k](https://github.com/2kabhishek/nvim2k) — Personalized Editor

### 🔍 More Info

- [tdo](https://github.com/2kabhishek/tdo) — Fast & simple CLI note taking
- [tmux-tea](https://github.com/2kabhishek/tmux-tea) — tmux sessions as easy as tea
- [gh-repo-man](https://github.com/2kabhishek/gh-repo-man) — Manage GitHub repositories with ease

<hr>

<div align="center">

<strong>⭐ hit the star button if you found this useful ⭐</strong><br>

<a href="https://github.com/2KAbhishek/btok">Source</a>
| <a href="https://2kabhishek.github.io/blog" target="_blank">Blog </a>
| <a href="https://twitter.com/2kabhishek" target="_blank">Twitter </a>
| <a href="https://linkedin.com/in/2kabhishek" target="_blank">LinkedIn </a>
| <a href="https://2kabhishek.github.io/links" target="_blank">More Links </a>
| <a href="https://2kabhishek.github.io/projects" target="_blank">Other Projects </a>

</div>
