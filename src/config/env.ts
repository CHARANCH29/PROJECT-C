import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 3000),
  databaseUrl: process.env.DATABASE_URL || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  adminApiKey: process.env.ADMIN_API_KEY || '',
  requireClientAuth: process.env.REQUIRE_CLIENT_AUTH === 'true',
};
