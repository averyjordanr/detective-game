import 'dotenv/config';
import { createServer } from 'http';
import { app } from './app.js';
import { initializeWebSocket } from './websocket/index.js';

const PORT = process.env.PORT || 3001;

const httpServer = createServer(app);

// Initialize WebSocket for streaming AI responses
initializeWebSocket(httpServer);

httpServer.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║   🔍 Detective Game API Server                        ║
║                                                       ║
║   Running on: http://localhost:${PORT}                  ║
║   Environment: ${process.env.NODE_ENV || 'development'}                       ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  httpServer.close(() => {
    console.log('Server closed.');
    process.exit(0);
  });
});
