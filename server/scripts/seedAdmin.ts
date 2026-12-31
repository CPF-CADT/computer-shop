import { Staff } from '../db/models';
import { StaffRole } from '../db/models/Enums';
import { Encryption } from '../service/encription';

export async function seedAdmin(): Promise<void> {
  const email = 'admin@techgear.com';
  const existing = await Staff.findOne({ where: { email } });
  if (existing) return;

  await Staff.create({
    name: 'Tech Gear Admin',
    email,
    password: Encryption.hashPassword('Admin@123'),
    phone_number: 'DEMO-ADMIN-TECHGEAR',
    role: StaffRole.ADMIN,
    is_active: true,
    position: 'Administrator',
  });
}
