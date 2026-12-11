#!/usr/bin/env bash
# A landing é só informativa: o index.html commitado não pode ter formulário, Web3Forms nem Google Forms.
set -euo pipefail
raiz="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
if grep -qiE '<form|web3forms|docs\.google\.com/forms' "$raiz/index.html"; then
  echo "FALHA: a landing voltou a coletar cadastro" >&2
  exit 1
fi
