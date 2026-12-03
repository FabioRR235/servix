import bcrypt from "bcryptjs";
import { rawDb, scopedDb } from "../lib/db";

async function main() {
  const passwordHash = await bcrypt.hash("123456", 10);

  // Negócio A: Servix Studio (SOLO)
  const userA = await rawDb.user.upsert({
    where: { email: "ana@servix.com" },
    update: {},
    create: {
      name: "Ana Silva",
      email: "ana@servix.com",
      phone: "11999990001",
      passwordHash,
    },
  });

  const businessA = await rawDb.business.upsert({
    where: { slug: "servix-studio" },
    update: {},
    create: {
      name: "Servix Studio",
      slug: "servix-studio",
      timezone: "America/Sao_Paulo",
      primaryColor: "#850E35",
      secondaryColor: "#EE6983",
      accentColor: "#FFC4C4",
      mode: "SOLO",
    },
  });

  const memberA = await rawDb.businessMember.upsert({
    where: {
      userId_businessId: {
        userId: userA.id,
        businessId: businessA.id,
      },
    },
    update: {},
    create: {
      userId: userA.id,
      businessId: businessA.id,
      role: "ADMIN",
      isActive: true,
      canAcceptAppointments: true,
    },
  });

  const dbA = scopedDb(businessA.id);
  const serviceA = await dbA.service.create({
    data: {
      name: "Corte Feminino",
      price: 120.0,
      durationMinutes: 60,
      isActive: true,
    } as never,
  });

  await dbA.client.upsert({
    where: {
      businessId_phone: {
        businessId: businessA.id,
        phone: "11988880001",
      },
    },
    update: {},
    create: {
      name: "Mariana Costa",
      phone: "11988880001",
      email: "mariana@example.com",
    } as never,
  });

  // Negócio B: Barbearia Alfa (TEAM)
  const userB = await rawDb.user.upsert({
    where: { email: "carlos@alfa.com" },
    update: {},
    create: {
      name: "Carlos Souza",
      email: "carlos@alfa.com",
      phone: "11999990002",
      passwordHash,
    },
  });

  const businessB = await rawDb.business.upsert({
    where: { slug: "barbearia-alfa" },
    update: {},
    create: {
      name: "Barbearia Alfa",
      slug: "barbearia-alfa",
      timezone: "America/Sao_Paulo",
      primaryColor: "#1E3A8A",
      secondaryColor: "#3B82F6",
      accentColor: "#DBEAFE",
      mode: "TEAM",
    },
  });

  await rawDb.businessMember.upsert({
    where: {
      userId_businessId: {
        userId: userB.id,
        businessId: businessB.id,
      },
    },
    update: {},
    create: {
      userId: userB.id,
      businessId: businessB.id,
      role: "ADMIN",
      isActive: true,
      canAcceptAppointments: true,
    },
  });

  const dbB = scopedDb(businessB.id);
  await dbB.service.create({
    data: {
      name: "Corte Masculino",
      price: 60.0,
      durationMinutes: 30,
      isActive: true,
    } as never,
  });

  await dbB.client.upsert({
    where: {
      businessId_phone: {
        businessId: businessB.id,
        phone: "11988880002",
      },
    },
    update: {},
    create: {
      name: "João Pereira",
      phone: "11988880002",
      email: "joao@example.com",
    } as never,
  });

  console.log("Seed concluído:", {
    businessA: businessA.slug,
    memberA: memberA.id,
    serviceA: serviceA.id,
    businessB: businessB.slug,
  });
}

main()
  .catch((error) => {
    console.error("Erro no seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await rawDb.$disconnect();
  });
