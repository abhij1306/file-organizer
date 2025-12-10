import { app } from './index.js';
import { startServer } from './api/server.js';

// Start both the file organizer and API server
async function main() {
    await app.start();
    startServer();
}

main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});
