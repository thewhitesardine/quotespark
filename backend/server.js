const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const puppeteer = require('puppeteer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 10000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));
app.use(express.static(path.join(__dirname, '../../frontend')));

// Initialize SQLite database
const db = new sqlite3.Database('./quotes.db');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS quotes (
    id TEXT PRIMARY KEY,
    company_name TEXT,
    company_email TEXT,
    company_phone TEXT,
    client_name TEXT,
    client_email TEXT,
    project_title TEXT,
    items TEXT,
    subtotal REAL,
    tax_rate REAL,
    tax_amount REAL,
    total REAL,
    notes TEXT,
    template TEXT,
    status TEXT DEFAULT 'draft',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});

// Generate PDF from quote
async function generatePDF(quote, template = 'modern') {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      '--disable-gpu'
    ],
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || null
  });
  const page = await browser.newPage();
  
  const items = JSON.parse(quote.items || '[]');
  const itemsHtml = items.map(item => `
    <tr>
      <td>${item.description}</td>
      <td style="text-align: center;">${item.quantity}</td>
      <td style="text-align: right;">$${parseFloat(item.price).toFixed(2)}</td>
      <td style="text-align: right;">$${(item.quantity * item.price).toFixed(2)}</td>
    </tr>
  `).join('');

  const templates = {
    modern: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 800px; margin: 0 auto; padding: 40px; }
          .header { border-bottom: 3px solid #6366f1; padding-bottom: 20px; margin-bottom: 30px; }
          .header h1 { color: #6366f1; font-size: 36px; }
          .quote-title { font-size: 24px; color: #1f2937; margin-top: 10px; }
          .section { margin-bottom: 25px; }
          .section-title { font-size: 14px; text-transform: uppercase; color: #6b7280; letter-spacing: 1px; margin-bottom: 8px; }
          .section-content { font-size: 16px; color: #1f2937; }
          .grid { display: flex; justify-content: space-between; }
          .grid > div { flex: 1; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th { background: #f3f4f6; padding: 12px; text-align: left; font-weight: 600; }
          td { padding: 12px; border-bottom: 1px solid #e5e7eb; }
          .totals { margin-top: 20px; text-align: right; }
          .totals-row { display: flex; justify-content: flex-end; margin: 8px 0; }
          .totals-label { width: 150px; color: #6b7280; }
          .totals-value { width: 120px; font-weight: 500; }
          .total-row { font-size: 20px; font-weight: bold; color: #6366f1; }
          .notes { background: #f9fafb; padding: 20px; border-radius: 8px; margin-top: 30px; }
          .footer { margin-top: 40px; text-align: center; color: #9ca3af; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${quote.company_name || 'Your Company'}</h1>
            <div class="quote-title">QUOTE #${quote.id.slice(0, 8).toUpperCase()}</div>
          </div>
          
          <div class="grid">
            <div class="section">
              <div class="section-title">From</div>
              <div class="section-content">
                ${quote.company_name || 'Your Company'}<br>
                ${quote.company_email || ''}<br>
                ${quote.company_phone || ''}
              </div>
            </div>
            <div class="section">
              <div class="section-title">To</div>
              <div class="section-content">
                ${quote.client_name || 'Client Name'}<br>
                ${quote.client_email || ''}
              </div>
            </div>
          </div>
          
          <div class="section">
            <div class="section-title">Project</div>
            <div class="section-content">${quote.project_title || 'Project Title'}</div>
          </div>
          
          <table>
            <thead>
              <tr>
                <th>Description</th>
                <th style="text-align: center;">Qty</th>
                <th style="text-align: right;">Price</th>
                <th style="text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>
          
          <div class="totals">
            <div class="totals-row">
              <span class="totals-label">Subtotal:</span>
              <span class="totals-value">$${parseFloat(quote.subtotal || 0).toFixed(2)}</span>
            </div>
            <div class="totals-row">
              <span class="totals-label">Tax (${quote.tax_rate || 0}%):</span>
              <span class="totals-value">$${parseFloat(quote.tax_amount || 0).toFixed(2)}</span>
            </div>
            <div class="totals-row total-row">
              <span class="totals-label">Total:</span>
              <span class="totals-value">$${parseFloat(quote.total || 0).toFixed(2)}</span>
            </div>
          </div>
          
          ${quote.notes ? `
          <div class="notes">
            <div class="section-title">Notes</div>
            <div>${quote.notes}</div>
          </div>
          ` : ''}
          
          <div class="footer">
            Thank you for your business!
          </div>
        </div>
      </body>
      </html>
    `,
    minimal: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: Georgia, serif; line-height: 1.6; color: #222; }
          .container { max-width: 800px; margin: 0 auto; padding: 50px; }
          .header { text-align: center; margin-bottom: 40px; }
          .header h1 { font-size: 14px; text-transform: uppercase; letter-spacing: 3px; margin-bottom: 10px; }
          .header .quote-title { font-size: 32px; font-weight: normal; }
          .divider { border: none; border-top: 1px solid #222; margin: 30px 0; }
          .grid { display: flex; justify-content: space-between; margin-bottom: 30px; }
          .section { margin-bottom: 20px; }
          .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #666; margin-bottom: 5px; }
          table { width: 100%; margin: 30px 0; }
          th { text-align: left; padding: 10px 0; border-bottom: 1px solid #222; font-weight: normal; text-transform: uppercase; font-size: 11px; letter-spacing: 1px; }
          td { padding: 15px 0; border-bottom: 1px solid #ddd; }
          .totals { margin-top: 30px; }
          .totals-row { display: flex; justify-content: flex-end; margin: 10px 0; }
          .totals-label { width: 150px; }
          .totals-value { width: 120px; text-align: right; }
          .total-row { font-weight: bold; font-size: 18px; margin-top: 15px; padding-top: 15px; border-top: 1px solid #222; }
          .notes { margin-top: 40px; font-style: italic; color: #555; }
          .footer { margin-top: 60px; text-align: center; font-size: 12px; color: #999; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${quote.company_name || 'Your Company'}</h1>
            <div class="quote-title">Quote</div>
          </div>
          
          <hr class="divider">
          
          <div class="grid">
            <div class="section">
              <div class="section-title">Prepared For</div>
              <div>${quote.client_name || 'Client Name'}</div>
              <div>${quote.client_email || ''}</div>
            </div>
            <div class="section" style="text-align: right;">
              <div class="section-title">Quote Number</div>
              <div>#${quote.id.slice(0, 8).toUpperCase()}</div>
              <div class="section-title" style="margin-top: 15px;">Project</div>
              <div>${quote.project_title || 'Project Title'}</div>
            </div>
          </div>
          
          <table>
            <thead>
              <tr>
                <th>Description</th>
                <th style="text-align: center;">Qty</th>
                <th style="text-align: right;">Price</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>
          
          <div class="totals">
            <div class="totals-row">
              <span class="totals-label">Subtotal</span>
              <span class="totals-value">$${parseFloat(quote.subtotal || 0).toFixed(2)}</span>
            </div>
            <div class="totals-row">
              <span class="totals-label">Tax</span>
              <span class="totals-value">$${parseFloat(quote.tax_amount || 0).toFixed(2)}</span>
            </div>
            <div class="totals-row total-row">
              <span class="totals-label">Total</span>
              <span class="totals-value">$${parseFloat(quote.total || 0).toFixed(2)}</span>
            </div>
          </div>
          
          ${quote.notes ? `
          <div class="notes">
            ${quote.notes}
          </div>
          ` : ''}
          
          <div class="footer">
            ${quote.company_email || ''} | ${quote.company_phone || ''}
          </div>
        </div>
      </body>
      </html>
    `,
    bold: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Helvetica Neue', Arial, sans-serif; line-height: 1.5; color: #000; background: #fff; }
          .container { max-width: 800px; margin: 0 auto; padding: 40px; }
          .header { background: #000; color: #fff; padding: 30px; margin: -40px -40px 30px -40px; }
          .header h1 { font-size: 28px; font-weight: 700; }
          .header .quote-title { font-size: 14px; text-transform: uppercase; letter-spacing: 2px; margin-top: 5px; opacity: 0.7; }
          .content { padding: 20px 0; }
          .grid { display: flex; justify-content: space-between; margin-bottom: 30px; }
          .section { margin-bottom: 25px; }
          .section-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; color: #666; margin-bottom: 8px; }
          .section-content { font-size: 16px; }
          table { width: 100%; margin: 30px 0; }
          th { background: #000; color: #fff; padding: 15px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; }
          td { padding: 15px; border-bottom: 2px solid #eee; }
          tr:hover { background: #f5f5f5; }
          .totals { margin-top: 30px; background: #f5f5f5; padding: 25px; }
          .totals-row { display: flex; justify-content: space-between; margin: 10px 0; }
          .total-row { font-size: 24px; font-weight: 700; margin-top: 15px; padding-top: 15px; border-top: 3px solid #000; }
          .notes { margin-top: 30px; padding: 20px; border-left: 4px solid #000; }
          .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${quote.company_name || 'YOUR COMPANY'}</h1>
            <div class="quote-title">Quote #${quote.id.slice(0, 8).toUpperCase()}</div>
          </div>
          
          <div class="content">
            <div class="grid">
              <div class="section">
                <div class="section-title">Prepared For</div>
                <div class="section-content">
                  <strong>${quote.client_name || 'Client Name'}</strong><br>
                  ${quote.client_email || ''}
                </div>
              </div>
              <div class="section">
                <div class="section-title">Project</div>
                <div class="section-content"><strong>${quote.project_title || 'Project Title'}</strong></div>
              </div>
            </div>
            
            <table>
              <thead>
                <tr>
                  <th>Description</th>
                  <th style="text-align: center;">Qty</th>
                  <th style="text-align: right;">Price</th>
                  <th style="text-align: right;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
            </table>
            
            <div class="totals">
              <div class="totals-row">
                <span>Subtotal</span>
                <span>$${parseFloat(quote.subtotal || 0).toFixed(2)}</span>
              </div>
              <div class="totals-row">
                <span>Tax (${quote.tax_rate || 0}%)</span>
                <span>$${parseFloat(quote.tax_amount || 0).toFixed(2)}</span>
              </div>
              <div class="totals-row total-row">
                <span>Total</span>
                <span>$${parseFloat(quote.total || 0).toFixed(2)}</span>
              </div>
            </div>
            
            ${quote.notes ? `
            <div class="notes">
              <div class="section-title">Notes</div>
              <div>${quote.notes}</div>
            </div>
            ` : ''}
          </div>
          
          <div class="footer">
            ${quote.company_email || ''} | ${quote.company_phone || ''}
          </div>
        </div>
      </body>
      </html>
    `
  };

  const html = templates[template] || templates.modern;
  
  await page.setContent(html, { waitUntil: 'networkidle0' });
  const pdf = await page.pdf({ 
    format: 'A4', 
    printBackground: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 }
  });
  
  await browser.close();
  return pdf;
}

// API Routes

// Create a new quote
app.post('/api/quotes', (req, res) => {
  const id = uuidv4();
  const {
    company_name, company_email, company_phone,
    client_name, client_email, project_title,
    items, subtotal, tax_rate, tax_amount, total,
    notes, template = 'modern'
  } = req.body;

  const sql = `INSERT INTO quotes (id, company_name, company_email, company_phone, client_name, client_email, 
    project_title, items, subtotal, tax_rate, tax_amount, total, notes, template, status) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')`;

  db.run(sql, [id, company_name, company_email, company_phone, client_name, client_email,
    project_title, JSON.stringify(items), subtotal, tax_rate, tax_amount, total, notes, template], 
    function(err) {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Failed to create quote' });
      }
      res.json({ id, message: 'Quote created successfully' });
    }
  );
});

// Get all quotes
app.get('/api/quotes', (req, res) => {
  db.all('SELECT * FROM quotes ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows.map(row => ({
      ...row,
      items: JSON.parse(row.items || '[]')
    })));
  });
});

// Get single quote
app.get('/api/quotes/:id', (req, res) => {
  db.get('SELECT * FROM quotes WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    res.json({
      ...row,
      items: JSON.parse(row.items || '[]')
    });
  });
});

// Generate PDF
app.get('/api/quotes/:id/pdf', async (req, res) => {
  try {
    const row = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM quotes WHERE id = ?', [req.params.id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!row) {
      return res.status(404).json({ error: 'Quote not found' });
    }

    const pdf = await generatePDF(row, row.template || 'modern');
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="quote-${row.id.slice(0, 8)}.pdf"`);
    res.send(pdf);
  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

// Preview quote (HTML)
app.get('/api/quotes/:id/preview', async (req, res) => {
  try {
    const row = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM quotes WHERE id = ?', [req.params.id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!row) {
      return res.status(404).json({ error: 'Quote not found' });
    }

    const pdf = await generatePDF(row, row.template || 'modern');
    res.setHeader('Content-Type', 'application/pdf');
    res.send(pdf);
  } catch (error) {
    console.error('Preview error:', error);
    res.status(500).json({ error: 'Failed to generate preview' });
  }
});

// Update quote
app.put('/api/quotes/:id', (req, res) => {
  const { status } = req.body;
  const sql = 'UPDATE quotes SET status = ? WHERE id = ?';
  
  db.run(sql, [status, req.params.id], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ message: 'Quote updated' });
  });
});

// Delete quote
app.delete('/api/quotes/:id', (req, res) => {
  db.run('DELETE FROM quotes WHERE id = ?', [req.params.id], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ message: 'Quote deleted' });
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 QuoteSpark API running on port ${PORT}`);
});

module.exports = app;