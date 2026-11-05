const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const adminUsers = await prisma.user.findMany({ where: { role: 'ADMIN' } });
  console.log('Admin users:', adminUsers.map(u => ({ id: u.id, email: u.email, phone: u.phone, role: u.role })));
  await prisma.$disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
