#!/bin/bash
# ============================================================
# CodeSync — GitHub Push + Railway Deploy Script
# Isko run karo: bash deploy.sh
# ============================================================

echo "🚀 CodeSync Deploy Script"
echo "=========================="

# ── Step 1: Git init ──────────────────────────────────────
cd collab-editor

git init
git add .
git commit -m "feat: initial CodeSync - real-time collaborative editor"

echo ""
echo "✅ Git commit done!"
echo ""
echo "Ab ye commands run karo:"
echo ""
echo "  git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git"
echo "  git branch -M main"
echo "  git push -u origin main"
