#!/usr/bin/env bash
# Downloads the docs and source code the skills are based on to sources/.
# Everything (about 2.5 GB):  ./fetch-sources.sh
# Only some:                  ./fetch-sources.sh Skript SkBee
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p sources

# Repository                          State used for the skills (December 2026)
repos=(
  "FabricMC/fabric-docs 211e8fd83ac66b5a6dc759741cba979da3469ea7"
  "MicrosoftDocs/minecraft-creator 67bfd04e123e2b55213520e7e255ebde67053067"
  "PaperMC/docs 876ebdb564463c0d7f5488596582dee37e119845"
  "Roblox/creator-docs e5efd264111baeacde11e80c8dff669768361fd7"
  "ShaneBeee/SkBee 0a98451d6bd3110e4d212ab16e4256495484e20b"
  "SkriptLang/Skript 6980c79f8b17a6e919e65db98325ef865a281815"
  "luau-lang/site a7e2295add83030279627dfbc8ed7c1c2bbd1bd6"
  "mdn/content bf3ae29c839071db41d54ba917e01b5571a809fc"
  "microsoft/TypeScript-Website 0f42ac73308b35e5d595f1a6d8c593e59be05054"
  "neoforged/Documentation 903e47d9a1d128408cc6edc42dc8ae334c23344c"
  "nodejs/node fd9d202631e868b86f314655a38a8adbc8625d4e"
  "reactjs/react.dev 3d9862bce9612a3aefb110d6e1f623e907e8bce2"
  "rust-lang/async-book 840327a2e8ea30644b2a6c8940d467183a17c43d"
  "rust-lang/book 0dc9b6b273e51160f839868c1b8287a4e4221cec"
  "rust-lang/cargo 09f5d233d6a3eca7f7eeae6b6d637bf81bc3c00d"
  "rust-lang/reference e88e83147c199adbf35ebf3619278fb20d310037"
  "rust-lang/rust-by-example dcc14f912bf8790792a2df082eddc82ab2539229"
  "vercel/next.js 55373feb878d74901a7a7d3b9d8139c4c169dfe7"
  "withastro/docs 7bf229b16f0862cc0eb566ceb245371fed310fef"
)

for entry in "${repos[@]}"; do
  read -r repo commit <<<"$entry"
  name=${repo#*/}
  if (( $# )) && [[ " $* " != *" $name "* ]]; then continue; fi
  [[ -d sources/$name ]] && continue
  git clone --quiet --depth 1 "https://github.com/$repo" "sources/$name"
  echo "$name: then ${commit:0:10}, now $(git -C "sources/$name" rev-parse --short=10 HEAD)"
done

curl -fsS https://docs.skriptlang.org/docs.json -o sources/skript-docs.json
