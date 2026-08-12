const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');
const ADMIN_SECRET = process.env.ADMIN_SECRET || 'admin';

app.use(cors());
app.use(express.json({ limit: '2mb' }));

function loadData() {
  if (!fs.existsSync(DATA_FILE)) return getDefaultData();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading data.json:', err.message);
    return getDefaultData();
  }
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function getDefaultData() {
  return {
    site: {},
    agents: {},
    patients: [],
    aiResponses: {}
  };
}

// Public API: get all content
app.get('/api/content', (req, res) => {
  res.json(loadData());
});

// Admin API: update all or partial content
app.put('/api/content', (req, res) => {
  const token = req.headers.authorization;
  if (!token || token !== ADMIN_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const incoming = req.body;
  if (!incoming || typeof incoming !== 'object') {
    return res.status(400).json({ error: 'Invalid body' });
  }

  const current = loadData();
  const updated = { ...current };

  if ('site' in incoming) updated.site = { ...current.site, ...incoming.site };
  if ('agents' in incoming) updated.agents = incoming.agents;
  if ('patients' in incoming) updated.patients = incoming.patients;
  if ('aiResponses' in incoming) updated.aiResponses = incoming.aiResponses;

  saveData(updated);
  res.json({ ok: true });
});

// Admin reset
app.post('/api/reset', (req, res) => {
  const token = req.headers.authorization;
  if (!token || token !== ADMIN_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const defaults = JSON.parse(fs.readFileSync(path.join(__dirname, 'data.default.json'), 'utf8'));
  saveData(defaults);
  res.json({ ok: true });
});

// Serve pages
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin.html'));
});

app.listen(PORT, () => {
  console.log(`AgentHealth backend running on http://localhost:${PORT}`);
  console.log(`Admin panel: http://localhost:${PORT}/admin`);
  if (ADMIN_SECRET === 'admin') {
    console.log('Warning: Using default admin secret. Set ADMIN_SECRET env var in production.');
  }
});
