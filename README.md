# QuoteSpark

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/thewhitesardine/quotespark)

**Professional quotes in seconds.** Stop wrestling with Word docs. Create beautiful, branded quotes that win clients.

## What It Does

- Create professional quotes with line items, taxes, and notes
- Choose from 3 beautiful templates (Modern, Minimal, Bold)
- Generate PDFs ready to send to clients
- Track all your quotes in one dashboard

## Tech Stack

- Backend: Node.js + Express + SQLite
- PDF Generation: Puppeteer
- Frontend: React + Tailwind CSS (CDN)

## Deploy to Render

1. Push this repo to GitHub
2. Create a new Web Service on Render
3. Connect your GitHub repo
4. Use these settings:
   - Build Command: `npm install && npm rebuild sqlite3`
   - Start Command: `npm start`
   - Plan: Free

## Local Development

```bash
npm install
npm run dev
```

Open http://localhost:3001

## Pricing

- **Free**: 5 quotes/month, 2 templates
- **Pro**: $12/month, unlimited quotes, all templates, custom branding

## Built Overnight 🌙

Created as part of a night build challenge. Ship fast, iterate faster.