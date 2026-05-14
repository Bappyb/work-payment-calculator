import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import os from 'os';


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(cors());
app.use(express.json());

// Initialize data file if it doesn't exist
if (!fs.existsSync(DATA_FILE)) {
  const initialData = {
    users: [{ id: 'default', name: 'My Profile' }],
    entries: []
  };
  fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
}

const readData = () => {
  const data = fs.readFileSync(DATA_FILE, 'utf-8');
  return JSON.parse(data);
};

const writeData = (data) => {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
};

// Users API
app.get('/api/users', (req, res) => {
  const data = readData();
  res.json(data.users);
});

app.post('/api/users', (req, res) => {
  const data = readData();
  const newUser = req.body;
  data.users.push(newUser);
  writeData(data);
  res.status(201).json(newUser);
});

app.delete('/api/users/:id', (req, res) => {
  const data = readData();
  data.users = data.users.filter(u => u.id !== req.params.id);
  data.entries = data.entries.filter(e => e.userId !== req.params.id);
  writeData(data);
  res.status(200).send();
});

// Entries API
app.get('/api/entries', (req, res) => {
  const data = readData();
  res.json(data.entries);
});

app.post('/api/entries', (req, res) => {
  const data = readData();
  const newEntry = req.body;
  // Prepend so newest is first, or append and let frontend sort. We append here.
  data.entries.unshift(newEntry);
  writeData(data);
  res.status(201).json(newEntry);
});

app.patch('/api/entries/:id', (req, res) => {
  const data = readData();
  const index = data.entries.findIndex(e => e.id === req.params.id);
  if (index !== -1) {
    data.entries[index] = { ...data.entries[index], ...req.body };
    writeData(data);
    res.json(data.entries[index]);
  } else {
    res.status(404).send('Entry not found');
  }
});

app.delete('/api/entries/:id', (req, res) => {
  const data = readData();
  data.entries = data.entries.filter(e => e.id !== req.params.id);
  writeData(data);
  res.status(200).send();
});

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

// Serve static files from the Vite build directory
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  
  // Handle SPA routing: serve index.html for all non-API routes
  app.get(/.*/, (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  const ip = getLocalIP();
  console.log(`✓ Backend server running`);
  console.log(`  Local:   http://localhost:${PORT}`);
  console.log(`  Network: http://${ip}:${PORT}`);
});
