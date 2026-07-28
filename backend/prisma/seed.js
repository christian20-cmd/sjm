const prisma = require('../src/config/prisma');
const { hacherPin } = require('../src/utils/hash');

async function main() {
  const role = await prisma.role.upsert({
    where: { nom_role: 'Chef' },
    update: {},
    create: { nom_role: 'Chef' },
  });

  const pinHache = await hacherPin('1234');

  const chef = await prisma.utilisateur.upsert({
    where: { email: 'chef@test.com' },
    update: {},
    create: {
      nom: 'Test',
      prenom: 'Chef',
      email: 'chef@test.com',
      code_pin: pinHache,
      id_role: role.id_role,
    },
  });

  console.log('Chef de test créé :', chef.email, '(PIN : 1234)');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());