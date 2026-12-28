# btok

> Context-aware `tokei` in pure Blood — lines of code, LLM tokens, and `--budget` CI/agent gates in a single **1.4 MB** zero-dependency native binary + **19.1 KB gzipped** freestanding WebAssembly browser demo.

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

 Budget check: 38.8k / 200.0k PASS (161.2k remaining)
```

## Features

- **LOC + LLM tokens together:** counts `code`, `comment` (incl. nested block comments & Python docstrings), `blank`, tokens, and `%Ctx` (default `--context 200k`).
- **Two-tier tokenization (TLS-free runtime):**
  - Default **`~est`**: O(1)-memory UTF-8-aware estimator weighting identifiers, punctuation/operators, indent runs, numbers, and multi-byte UTF-8 (CJK, Indic, Emoji). Safe on huge single-line minified files.
  - Optional **`--exact o200k_base | cl100k_base`**: loads a local `.tiktoken` vocab file from `--vocab <path>` or `$BTOK_VOCAB_DIR`, verified offline via SHA-256 (`std.crypto.Sha256` corruption check; override with `--allow-unverified-vocab`).
- **Discovery powered by Blood's `pkg/walk` & `pkg/git`:** honors `.gitignore`, `.ignore`, global ignore, and `.btokignore`; binary null-byte sniff (first 8 KiB); no symlink following by default; tags lockfiles in `--top`; plus `--tracked` (reads `.git/index`), explicit paths, and `--stdin`.
- **CI & agent gates:** `--budget <N>` prints the full report + `PASS`/`FAIL` line and exits `1` on overflow (`0` pass, `2` CLI/IO error).
- **Git diff token deltas:** `--diff [--ref <REF>]` reports `+/-` line token deltas and impacted full-file context totals.
- **4 output formats:** aligned terminal table (default), `--json`, `--format md`, and spec-compliant **`--format toon`** ([toon-format/spec](https://github.com/toon-format/spec)).
- **Shell completions:** `btok --completions bash|zsh|fish` via Blood's built-in `cli.complete`.
- **Freestanding Wasm demo (`web/`):** `46 KB` raw / **`19.1 KB` gzipped** `btok_core.wasm` with zero host imports. Paste code, drag-and-drop folders, or scan public GitHub repo URLs straight in your browser.

## Install

### Prebuilt binary (Linux x86-64/arm64, macOS arm64)

```sh
curl -fsSL https://raw.githubusercontent.com/2KAbhishek/btok/main/scripts/install.sh | sh
```

### Build from source (Blood `0.0.25`)

```sh
# Install Blood 0.0.25 + clang (+ lld for Wasm)
git clone https://github.com/2KAbhishek/btok && cd btok
blood test
blood build btok.main --release -o target/btok
blood build btok_wasm --emit cdylib --opt z --target wasm32-unknown-unknown -o web/btok_core.wasm
```

## Exact BPE Vocab Setup (Optional, Offline)

`btok` never makes TLS connections at runtime (Blood's `pkg/tls` and `std.crypto` are unaudited in `0.x`). Fetch official vocab files with system `curl` + `sha256sum`:

```sh
./scripts/fetch-vocab.sh o200k_base    # or cl100k_base
btok --exact o200k_base .
```

> **Note:** On-load SHA-256 checking uses Blood's `std.crypto.Sha256` strictly as an offline accidental-corruption check, not a cryptographic security boundary. Download verification in `scripts/fetch-vocab.sh` uses your system `sha256sum`/`shasum`.

## Usage

```sh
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

## Architecture

Compiler-enforced Blood workspace (`workspace.blood`, `toolchain: "0.0.25"`):

- `core/` (`caps: []`) — zero host access; compiles cleanly to native and freestanding `wasm32-unknown-unknown`.
- `wasm/` (`caps: []`) — exports `btok_estimate` and `btok_analyze_file` (46 KB raw / 19.1 KB gzipped).
- `cli/` (`caps: [.Fs, .Env, .Stdio, .Process, .Random]`) — wraps `pkg/walk`, `pkg/git`, `std.sys.Process`, `std.crypto.Sha256`, and `@derive(cli.Command)`.
- `web/` — zero-bundler static HTML/CSS/JS demo deployed to GitHub Pages.

## Benchmarks

Run `./scripts/bench.sh <path>` to compare `btok` against `tokei`, `scc`, `cloc`, and `repomix` on your machine (covering both small repos and large monorepos).

## License

MIT — see [LICENSE](LICENSE).
