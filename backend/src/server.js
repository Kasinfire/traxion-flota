import { app } from './app.js';
import { env } from './config/env.js';

app.listen(env.port, () => {
  console.log(`MILLA backend en http://localhost:${env.port}`);
});
