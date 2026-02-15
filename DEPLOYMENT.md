# QuoteSpark - Deployment Guide

## Quick Start

### Option 1: Deploy to Render (Recommended - Free)
1. Click the **Deploy to Render** button in README.md
2. Connect your GitHub account
3. Render will automatically deploy from `thewhitesardine/quotespark`
4. Your app will be live at `https://quotespark-[random].onrender.com`

### Option 2: Local Development
```bash
git clone https://github.com/thewhitesardine/quotespark.git
cd quotespark
npm install
npm start
```
Open http://localhost:10000

## What Was Built

**QuoteSpark** - A professional quote/proposal generator for contractors and freelancers.

### Features
- ✨ Create quotes with line items, taxes, and notes
- 🎨 3 beautiful templates (Modern, Minimal, Bold)
- 📄 Instant PDF generation with Puppeteer
- 📊 Dashboard to track all quotes
- 🆓 Free tier: 5 quotes/month
- 💎 Pro tier: $12/month unlimited

### Tech Stack
- **Backend**: Node.js + Express + SQLite
- **PDF Engine**: Puppeteer (headless Chrome)
- **Frontend**: React 18 + Tailwind CSS (CDN)
- **Deploy**: Render (free tier)

### API Endpoints
- `POST /api/quotes` - Create quote
- `GET /api/quotes` - List all quotes
- `GET /api/quotes/:id` - Get single quote
- `GET /api/quotes/:id/pdf` - Download PDF
- `DELETE /api/quotes/:id` - Delete quote

## Demo Data

Test quote created locally:
- Company: Acme Construction
- Client: John Smith
- Project: Kitchen Renovation
- Total: $3,996.00

## Next Steps to Grow

1. **Add authentication** - Firebase Auth or Clerk for user accounts
2. **Stripe integration** - Handle Pro tier payments
3. **Email quotes** - Send PDFs directly to clients via SendGrid
4. **Quote tracking** - See when clients view quotes (pixel tracking)
5. **Templates marketplace** - Let users create/share templates
6. **Mobile app** - React Native version for field contractors

## Files Structure
```
quotespark/
├── backend/
│   ├── server.js        # Main Express server
│   └── package.json
├── frontend/
│   └── index.html       # React app (single file)
├── package.json         # Root package.json
├── render.yaml          # Render deployment config
└── README.md
```

## Built
February 16, 2026 - Overnight build challenge
Time: 2:00 AM - 2:15 AM Bangkok (15 minutes to MVP)