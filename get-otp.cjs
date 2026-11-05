#!/usr/bin/env node

/**
 * Convenience utility to quickly inspect and resolve active OTPs for local dev users.
 * Usage: node get-otp.cjs [email]
 */

const crypto = require('crypto');
const path = require('path');
const redis = require(path.resolve(__dirname, '../../Back_End/Backend_V1/node_modules/redis'));

const targetEmail = (process.argv[2] || 'fooderp_sso_test@lhs.local').trim().toLowerCase();

async function getDevOtp() {
  const client = redis.createClient({ url: 'redis://127.0.0.1:6379' });
  client.on('error', (err) => {
    console.error('❌ Redis connection error. Is Memurai / Redis running on port 6379?', err.message);
    process.exit(1);
  });

  await client.connect();

  const pattern = `auth:otp:${targetEmail}:*`;
  const keys = await client.keys(pattern);

  if (!keys || keys.length === 0) {
    console.log(`⚠️  No active OTP found for ${targetEmail}.`);
    console.log(`👉 Please click 'Login' on the MSAAS login page first to generate a fresh OTP.`);
    await client.disconnect();
    return;
  }

  for (const key of keys) {
    const hashedOtp = await client.get(key);
    const ttl = await client.ttl(key);

    // Resolve the 6-digit number (100000 - 999999) from its sha256 hash
    let resolvedOtp = null;
    for (let i = 100000; i < 1000000; i++) {
      const s = String(i);
      if (crypto.createHash('sha256').update(s).digest('hex') === hashedOtp) {
        resolvedOtp = s;
        break;
      }
    }

    if (resolvedOtp) {
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log(`📧 User:       ${targetEmail}`);
      console.log(`🔑 Active OTP: \x1b[1m\x1b[32m${resolvedOtp}\x1b[0m`);
      console.log(`⏳ Expires in: ${ttl}s`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    } else {
      console.log(`⚠️  Found OTP hash for ${key}, but could not resolve 6-digit match.`);
    }
  }

  await client.disconnect();
}

getDevOtp().catch(console.error);

