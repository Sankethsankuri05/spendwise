#!/usr/bin/env bash
# Run once from inside this folder to publish it to your empty GitHub repo.
set -e
git init -b main
git add .
git commit -m "Initial commit: Spendwise budget tracker (Spring Boot, FastAPI, React 19)"
git remote add origin https://github.com/Sankethsankuri05/spendwise.git
git push -u origin main --force-with-lease || git push -u origin main
