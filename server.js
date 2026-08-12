const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const CONTENT_FILE = path.join(DATA_DIR, 'content.json');

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Static admin panel
app.use('/admin', express.static(path.join(__dirname, 'admin')));

// Static public website
app.use('/', express.static(path.join(__dirname, 'public')));

function readContent() {
  try {
    return JSON.parse(fs.readFileSync(CONTENT_FILE, 'utf8'));
  } catch (err) {
    console.error('Failed to read content.json', err);
    return {};
  }
}

function writeContent(data) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(CONTENT_FILE, JSON.stringify(data, null, 2));
}

// API: get website content
app.get('/api/content', (req, res) => {
  res.json(readContent());
});

// API: update website content
app.post('/api/content', (req, res) => {
  const updates = req.body;
  if (!updates || typeof updates !== 'object') {
    return res.status(400).json({ error: 'Invalid payload' });
  }
  const content = readContent();
  for (const [key, value] of Object.entries(updates)) {
    if (typeof value !== 'string') continue;
    content[key] = value;
  }
  writeContent(content);
  res.json({ success: true, content });
});

app.listen(PORT, () => {
  console.log(`AgentHealth backend running at http://localhost:${PORT}`);
  console.log(`Admin panel: http://localhost:${PORT}/admin`);
  console.log(`Website: http://localhost:${PORT}`);
});
