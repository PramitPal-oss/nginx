import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const APP_NAME = process.env.APP_NAME;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, 'public');

app.use(express.static(publicDir));
app.use(express.json());

app.use((req, res, next) => {
  console.log(`[${APP_NAME}] ${req.method} ${req.url}`);

  next();
});

app.post('/api/contact', (req, res) => {
  const { name, email, message } = req.body as {
    name?: string;
    email?: string;
    message?: string;
  };

  if (!name || !email || !message) {
    return res.status(400).json({ message: 'Please fill in all fields.' });
  }

  return res.json({
    message: `Thanks ${name}! Your message was received successfully.`,
  });
});

app.post('/api/contact', (req, res) => {
  const { name, email, message } = req.body as {
    name?: string;
    email?: string;
    message?: string;
  };

  if (!name || !email || !message) {
    return res.status(400).json({
      message: 'Please fill in all fields.',
    });
  }

  return res.json({
    message: `Thanks ${name}! Your message was received successfully.`,
  });
});

app.get('/*splat', (_req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT} and ${APP_NAME}`);
});
