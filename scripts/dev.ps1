# Kill any running node.exe processes
taskkill /IM node.exe /F 2>$null

# Remove .next folder to clear locks
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue

# Start Next.js dev server on port 3000
npm run dev
