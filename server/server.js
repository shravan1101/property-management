import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { loadConfig } from './config/env.js';
import { prepareUploads } from './lib/media.js';

function stop(message) {
  console.error(message);
  process.exit(1);
}

let config;
try {
  config = loadConfig();
} catch (error) {
  stop(error.message);
}

try {
  await connectDatabase(config.mongoUri);
} catch (error) {
  stop(`Could not connect to MongoDB. Is the MongoDB service running?\n  ${error.message}`);
}

await prepareUploads(config);

const server = createApp(config).listen(config.port, config.host, (error) => {
  if (error) {
    stop(error.code === 'EADDRINUSE' ? `Port ${config.port} is already in use.` : error.message);
  }
  console.log(`API ready on http://localhost:${config.port}/api`);
});

// A large video over Wi-Fi can take longer than Node's 5 minute default.
server.requestTimeout = 60 * 60 * 1000;

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close();
    disconnectDatabase().finally(() => process.exit(0));
  });
}
