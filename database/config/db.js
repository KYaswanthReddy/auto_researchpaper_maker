import mongoose from 'mongoose';

const DEFAULT_URI = 'mongodb://127.0.0.1:27017/auto_researchpaper_maker';

let listenersAttached = false;

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('connected', () => {
    console.log(`[database] MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[database] MongoDB connection error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[database] MongoDB disconnected');
  });
}

export function getDatabaseUri() {
  return process.env.MONGODB_URI || DEFAULT_URI;
}

export function getConnectionState() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

export async function connectDatabase(uri = getDatabaseUri(), options = {}) {
  attachConnectionListeners();

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const connectOptions = {
    serverSelectionTimeoutMS: options.serverSelectionTimeoutMS ?? 4000,
    autoIndex: options.autoIndex ?? true,
    ...options,
  };

  await mongoose.connect(uri, connectOptions);
  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
