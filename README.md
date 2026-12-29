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

`btok` is a fast, zero-dependency CLI written in pure [Blood](https://github.com/anomalyco/blood) that counts lines of code (`code`, `comment`, `blank`), LLM tokens, AI prompt tax, and CI context-window budgets in a single **2.5 MB** native binary — plus a **20.5 KB gzipped** freestanding WebAssembly demo you can **[try live in your browser](https://2kabhishek.github.io/btok/)**.

```text
$ btok --model sonnet --top 3 --tree .

 Language        Files       Code    Comment      Blank  Tokens (~est)      %Ctx     $/read
 ───────────────────────────────────────────────────────────────────────────────────────────
 Blood              25       3.8k        154        338          50.4k     25.2%      $0.10
 Text                1        553          0        121           9.3k      4.6%      $0.02
 JavaScript          1        262          0         26           4.8k      2.4%    $0.0096
 Markdown            1        129          0         53           3.5k      1.8%    $0.0070
 YAML                1        202          0         21           2.6k      1.3%    $0.0053
 CSS                 1        145          0         18           1.5k      0.7%    $0.0029
 HTML                1         82          0          6           1.4k      0.7%    $0.0028
 Shell               3         94          7         17           1.2k      0.6%    $0.0024
 Lockfile            1        101          0          0           1.2k      0.6%    $0.0024
 ───────────────────────────────────────────────────────────────────────────────────────────
 Total              35       5.3k        161        600          75.9k     38.0%      $0.15
 Pricing: claude-sonnet-5.6 ($2.00/1M input, ctx 200.0k)

 Directory rollup:
   ./core/src                                 23.7k tok  (31.2%)
   ./cli/src                                  20.0k tok  (26.4%)
   .                                          16.8k tok  (22.1%)

 Top token-heavy files:
   1. ./LICENSE                                   9.3k tok  (12.2%)
   2. ./cli/src/tui.blood                         5.2k tok  (6.9%)
   3. ./cli/src/main.blood                        4.9k tok  (6.4%)
```

## ✨ Features

- **LOC + LLM Tokens Together**: Counts `code`, `comment` (nested block comments and Python docstrings included), `blank`, tokens, and `%Ctx` against a default `200k` context window across ~45 languages
- **Single Config File (`.btok.toml`)**: One strictly validated TOML file (plus global `$XDG_CONFIG_HOME/btok/config.toml`) for CLI defaults, `ignore = [...]` patterns (replaces `.btokignore`), and custom/overridden `[models.<name>]` presets — stops upward discovery at `.git`
- **Two-Tier Tokenization (TLS-Free Runtime)**: Ships a fast, O(1)-memory UTF-8 estimator (`~est`) safe on huge minified files, plus optional exact BPE (`o200k_base` / `cl100k_base`) via local `.tiktoken` vocab files
- **Prompt-Tax Auditor (`--agents`)**: Auto-scans `.cursor/`, `.github/`, `.opencode/`, and `.claude/` (plus opt-in `--global`), splits `always-loaded` vs `on-demand` instruction files, and estimates **1-turn** & **100-turn** cost
- **Offline Model Presets (`--model`)**: Built-in aliases and input rates (as of 2026-12) for Claude, GPT, and Gemini (`--list-models`), with an opt-in `$/read` column, custom `[models.*]` presets in `.btok.toml`, and explicit `--context` / `--price-per-1m` overrides
- **Interactive Explorer (`--tui`)**: `ncdu`-style terminal UI built on Blood's `pkg/tui` with drill-down (`Enter`/`l`), up (`h`/`Backspace`), sort (`t`/`c`/`n`), live filter (`/`), open in `$EDITOR` (`e`), `[lockfile]`/`[OVER]` tags, and `--agents --tui`
- **CI Guardrails & GitHub Action**: `--budget`, `--max-file-tokens`, `--diff --budget-delta`, and `--check` (silent exit `0`, 1-line summary of **all** failed gates on exit `1`) — plus a composite `uses: 2KAbhishek/btok@v0` Action with step summaries and sticky PR comments
- **Smart Discovery**: Powered by Blood's `pkg/walk` and `pkg/git` — honors `.gitignore`, `.ignore`, global ignore, and `.btok.toml` `ignore` lists, skips binaries via null-byte sniffing, tags lockfiles in `--top`, and supports `--tracked` and `--stdin`
- **4 Output Formats + Completions**: Aligned terminal table (default), `--json`, `--format md`, and spec-compliant **`--format toon`** ([toon-format/spec](https://github.com/toon-format/spec)), plus `btok --completions bash|zsh|fish`
- **Freestanding Wasm Browser Demo**: `50 KB` raw / **`20.5 KB` gzipped** `btok_core.wasm` with zero host imports — **[try it live](https://2kabhishek.github.io/btok/)**, pick a model preset for `$/read`, paste code, drag-and-drop folders, or scan public GitHub repo URLs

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
btok                                          # scan current dir (table + %Ctx vs 200k)
btok --model sonnet --top 10 --tree .         # model preset, $/read column, rollup
btok --list-models                            # built-in presets (prices as of 2026-12)
btok --agents --model sonnet .                # audit always-loaded vs on-demand prompt tax
btok --agents --global                        # also scan ~/.config/opencode & ~/.claude
btok --tui                                    # interactive ncdu-style token explorer
btok --agents --tui                           # explore agent instruction files in TUI
btok --budget 128k --max-file-tokens 8k .     # evaluate all CI gates together
btok --diff --ref main...HEAD --budget-delta 5k  # fail if net added tokens > 5k
btok --budget 128k --check .                  # silent exit 0; 1-line summary on fail
btok --format toon .                          # compact spec-compliant TOON output
btok --format md --top 5 .                    # PR-comment-ready Markdown
btok --json .                                 # machine-readable JSON
btok --tracked --tree src/                    # only git-tracked files + directory rollup
find src -name '*.ts' | btok --stdin          # explicit file list from stdin
btok --completions zsh > _btok                # shell completions (bash, zsh, fish)
```

#### ⚙️ Configuration (`.btok.toml`)

`btok` uses a **single** strictly validated TOML config file (unknown keys or bad values exit `2`) — replacing separate ignore and model files. Precedence: `$XDG_CONFIG_HOME/btok/config.toml` (or `~/.config/btok/config.toml`) → nearest `.btok.toml` (stops at `.git`) → CLI flags.

```toml
model = "sonnet"
budget = "200k"
max_file_tokens = "8k"
top = 10
tree = true

# Replaces .btokignore (still honors .gitignore & .ignore)
ignore = ["dist/**", "**/*.snap"]

# Custom or overridden model presets (shown in --list-models)
[models."my-local-model"]
alias = "local"
price_per_1m = 0.00
context = "128k"
```

#### 🤖 GitHub Action

```yaml
- uses: 2KAbhishek/btok@v0 # or pin @v0.3.0
  with:
    budget: 200k
    max-file-tokens: 8k
    budget-delta: 5k
    diff-ref: origin/${{ github.base_ref }}...HEAD
    model: sonnet
    comment: "true" # updates one sticky <!-- btok-report --> PR comment
```

Inputs: `path`, `budget`, `max-file-tokens`, `budget-delta`, `context`, `model`, `exact`, `diff-ref`, `agents`, `comment`, `fail-on-error`, `version`.
Outputs: `passed`, `total-tokens`, `net-tokens`, `report-path`.

#### ⌨️ Key Flags

| Flag | Default | Description |
| --- | --- | --- |
| `--format` | `table` | Output format: `table`, `json`, `md`, `toon` (`--json` shorthand) |
| `--config` | — | Explicit TOML config path (replaces `.btok.toml` discovery) |
| `--no-config` | `false` | Disable global and project config loading (explicit `--config` still loads) |
| `--model` / `--list-models` | — | Offline model preset (`sonnet`, `opus`, `gpt`, `gemini-pro`, etc.; prices as of 2026-12) |
| `--price-per-1m` | — | Override input USD price per 1M tokens (e.g. `2.50`) |
| `--context` | `200k` | Context window for `%Ctx` (overrides `--model` default) |
| `--agents` / `--global` | `false` | Audit AI agent instruction files (opt-in user-level `~/.config/opencode`, `~/.claude`) |
| `--tui` | `false` | Launch interactive `ncdu`-style token explorer (exits `2` on non-TTY) |
| `--budget` | — | Exit `1` if total tokens exceed limit (e.g. `128k`, `1.5m`) |
| `--max-file-tokens` | — | Exit `1` if any single file exceeds limit (e.g. `8k`) |
| `--diff` / `--ref` / `--budget-delta` | `false` | Report git diff `+/-` token deltas and fail if net added tokens exceed limit |
| `--check` / `--quiet` | `false` | Silent exit `0` on pass; 1-line summary listing every failed gate on exit `1` |
| `--top` | `0` | Show the N heaviest files by tokens (tags lockfiles) |
| `--tree` | `false` | Show directory-level token rollup |
| `--tracked` | `false` | Scan only git-tracked files via `.git/index` (`pkg/git`) |
| `--exact` / `--vocab` | `~est` | Exact BPE mode (`o200k_base` / `cl100k_base`) from local file |
| `--completions` | — | Generate shell completions for `bash`, `zsh`, or `fish` |

#### 📊 Benchmarks

Run `./scripts/bench.sh <path>` to compare `btok` against `tokei`, `scc`, `cloc`, and `repomix` on your machine.

## 🧑‍💻 Behind The Code

### 🌈 Inspiration

I wanted a single, zero-dependency replacement for `cloc` (no Perl dependencies!), and with AI coding agents now part of every workflow, counting **lines + LLM tokens + prompt tax** together in one instant binary just made sense. Building it in Blood also let me test compiler-enforced `caps: []` boundaries and freestanding Wasm sizes firsthand.

### 💡 Challenges/Learnings

- Enforcing `caps: []` on `core/` and `wasm/` in `workspace.blood` caught host-effect leaks at compile time — including `std.SecureMap.new()` requiring `std.sys.Random`, solved by passing a `std.crypto.SipKey` into `with_key()`.
- Isolating `pkg/tui`, `pkg/terminal`, and `pkg/toml` inside `cli/` kept `core/` and `wasm/` strictly pure, so exporting model presets directly to the browser demo left `web/btok_core.wasm` at **50 KB raw / 20.5 KB gzipped** with zero host imports.
- Using Blood's `pkg/walk` and `pkg/git` avoided hand-rolling `.gitignore` and `.git/index` parsers while keeping `MemFs` and `Stdio.Capture` tests fast and deterministic.
- Blood's linear type checking caught `terminal.WakeChannel` and `std.sync.Channel` cleanup right at compile time, solved cleanly with `defer`.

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
