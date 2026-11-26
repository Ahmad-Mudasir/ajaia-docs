import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.js';
import { createApp } from './app.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const db = openDb();
const app = createApp(db, { clientDir: path.join(root, 'client', 'dist') });
const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`Ajaia Docs running on http://localhost:${port}`));
