import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { connectDB } from '../config/db.js';

dotenv.config();

const createAdmin = async () => {
  // Read from CLI arguments or environment variables
  const args = process.argv.slice(2);
  const name = args[0] || process.env.ADMIN_NAME || 'System Administrator';
  const email = (args[1] || process.env.ADMIN_EMAIL || 'admin@placemate.edu').toLowerCase().trim();
  const password = args[2] || process.env.ADMIN_PASSWORD;

  if (!password) {
    console.error('❌ Error: Password is required to create an admin account.');
    console.log('Usage: node src/scripts/createAdmin.js <name> <email> <password>');
    console.log('Or provide ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD environment variables.');
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('❌ Error: Admin password must be at least 8 characters long.');
    process.exit(1);
  }

  try {
    await connectDB();

    // Check if admin already exists
    const existing = await User.findOne({ email });
    if (existing) {
      if (existing.role === 'admin') {
        console.log(`ℹ️ An admin account with email "${email}" already exists.`);
        process.exit(0);
      } else {
        console.log(`⚠️ User "${email}" exists but has role "${existing.role}". Promoting to admin...`);
        existing.role = 'admin';
        existing.isActive = true;
        await existing.save();
        console.log(`✅ Successfully promoted user to Admin.`);
        process.exit(0);
      }
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create Admin user
    const adminUser = await User.create({
      name,
      email,
      passwordHash,
      role: 'admin',
      isActive: true
    });

    console.log('==============================================');
    console.log('✅ Initial Admin Account Created Successfully');
    console.log('==============================================');
    console.log(`  Name:  ${adminUser.name}`);
    console.log(`  Email: ${adminUser.email}`);
    console.log(`  Role:  ${adminUser.role}`);
    console.log(`  ID:    ${adminUser._id}`);
    console.log('==============================================');

    process.exit(0);
  } catch (error) {
    console.error(`❌ Failed to create admin: ${error.message}`);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
  }
};

createAdmin();
