#!/bin/sh
# Download official tiktoken BPE vocab files with pinned SHA-256 verification.
# Keeps btok's runtime 100% offline and TLS-free.
set -eu

NAME="${1:-o200k_base}"
DEST_DIR="${BTOK_VOCAB_DIR:-${XDG_CACHE_HOME:-$HOME/.cache}/btok}"
mkdir -p "$DEST_DIR"

case "$NAME" in
  o200k_base)
    URL="https://openaipublic.blob.core.windows.net/encodings/o200k_base.tiktoken"
    SHA="446a9538cb6c348e3516120d7c08b09f57c36495e2acfffe59a5bf8b0cfb1a2d"
    ;;
  cl100k_base)
    URL="https://openaipublic.blob.core.windows.net/encodings/cl100k_base.tiktoken"
    SHA="223921b76ee99bde995b7ff738513eef100fb51d18c93597a113bcffe865b2a7"
    ;;
  *)
    echo "usage: fetch-vocab.sh [o200k_base|cl100k_base]" >&2
    exit 2
    ;;
esac

OUT="$DEST_DIR/$NAME.tiktoken"
TMP="$OUT.tmp.$$"
trap 'rm -f "$TMP"' EXIT

echo "Downloading $NAME to $OUT ..."
curl -fsSL "$URL" -o "$TMP"

if command -v sha256sum >/dev/null 2>&1; then
  printf '%s  %s\n' "$SHA" "$TMP" | sha256sum -c -
else
  printf '%s  %s\n' "$SHA" "$TMP" | shasum -a 256 -c -
fi

mv "$TMP" "$OUT"
echo "Verified and saved: $OUT"
