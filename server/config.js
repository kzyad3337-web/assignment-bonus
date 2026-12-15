const required = ['MONGODB_URI'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing required environment variable(s): ${missing.join(', ')}`);
  process.exit(1);
}

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT must be an integer between 1 and 65535');
  process.exit(1);
}

export default Object.freeze({
  mongodbUri: process.env.MONGODB_URI,
  port,
  nodeEnv: process.env.NODE_ENV ?? 'development'
});
