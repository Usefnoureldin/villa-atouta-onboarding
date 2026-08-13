#!/bin/bash
# Double-click this file to sign the Vercel CLI in to your account.
# It runs in a real Terminal window, so the CLI shows its interactive prompt
# instead of falling back to non-interactive mode.
export PATH="$HOME/.local/node/bin:$PATH"

echo "Signing in to Vercel..."
echo "Pick a provider with the arrow keys, press Enter, then confirm in your browser."
echo

vercel login

echo
vercel whoami && echo "Signed in. You can close this window and go back to Claude Code."
echo
read -n 1 -s -r -p "Press any key to close..."
