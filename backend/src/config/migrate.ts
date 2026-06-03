import fs from 'fs';
import path from 'path';
import pool from './database';

async function migrate() {
  const client = await pool.connect();
  
  try {
    console.log('🚀 Running AgriFriend database migration...');
    
    const schemaPath = path.join(__dirname, '..', 'models', 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    
    await client.query(schema);
    
    console.log('✅ Migration completed successfully!');
    
    // Create default admin user if not exists
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@agrifriend.io';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
    
    const bcrypt = await import('bcryptjs');
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    
    await client.query(
      `INSERT INTO admin_users (email, password_hash, name, role)
       VALUES ($1, $2, $3, 'admin')
       ON CONFLICT (email) DO NOTHING`,
      [adminEmail, passwordHash, 'Admin']
    );
    
    console.log(`✅ Default admin created: ${adminEmail}`);
    console.log('📊 Schema is ready!');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
