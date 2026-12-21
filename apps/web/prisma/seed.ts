import bcrypt from "bcryptjs";
import { rawDb, scopedDb } from "../lib/db";

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Seed não pode ser executado em produção (NODE_ENV=production).");
  }

  const superAdminEmail =
    process.env.SEED_SUPERADMIN_EMAIL?.trim().toLowerCase() || "admin@servix.com";
  const superAdminPassword = process.env.SEED_SUPERADMIN_PASSWORD;
  if (!superAdminPassword || superAdminPassword.length < 8) {
    throw new Error(
      "SEED_SUPERADMIN_PASSWORD é obrigatório (mínimo 8 caracteres) para executar o seed."
    );
  }

  const demoPasswordHash = await bcrypt.hash("123456", 10);
  const superAdminPasswordHash = await bcrypt.hash(superAdminPassword, 12);

  // Negócio A: Servix Studio (SOLO)
  const userA = await rawDb.user.upsert({
    where: { email: "ana@servix.com" },
    update: {},
    create: {
      name: "Ana Silva",
      email: "ana@servix.com",
      phone: "11999990001",
      passwordHash: demoPasswordHash,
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
  const existingServiceA = await dbA.service.findFirst({
    where: { name: "Corte Feminino" },
  });
  const serviceA =
    existingServiceA ??
    (await dbA.service.create({
      data: {
        name: "Corte Feminino",
        price: 120.0,
        durationMinutes: 60,
        isActive: true,
      } as never,
    }));

  for (let dayOfWeek = 1; dayOfWeek <= 6; dayOfWeek++) {
    await dbA.scheduleConfig.upsert({
      where: {
        businessId_memberId_dayOfWeek: {
          businessId: businessA.id,
          memberId: memberA.id,
          dayOfWeek,
        },
      },
      update: {},
      create: {
        memberId: memberA.id,
        dayOfWeek,
        isOpen: true,
        startTime: "09:00",
        endTime: "18:00",
        slotIntervalMinutes: 30,
      } as never,
    });
  }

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
      passwordHash: demoPasswordHash,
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

  const memberB = await rawDb.businessMember.upsert({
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
  const existingServiceB = await dbB.service.findFirst({
    where: { name: "Corte Masculino" },
  });
  if (!existingServiceB) {
    await dbB.service.create({
      data: {
        name: "Corte Masculino",
        price: 60.0,
        durationMinutes: 30,
        isActive: true,
      } as never,
    });
  }

  for (let dayOfWeek = 1; dayOfWeek <= 6; dayOfWeek++) {
    await dbB.scheduleConfig.upsert({
      where: {
        businessId_memberId_dayOfWeek: {
          businessId: businessB.id,
          memberId: memberB.id,
          dayOfWeek,
        },
      },
      update: {},
      create: {
        memberId: memberB.id,
        dayOfWeek,
        isOpen: true,
        startTime: "09:00",
        endTime: "18:00",
        slotIntervalMinutes: 30,
      } as never,
    });
  }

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

  await rawDb.user.upsert({
    where: { email: superAdminEmail },
    update: { isSuperAdmin: true, passwordHash: superAdminPasswordHash },
    create: {
      name: "Super Admin Servix",
      email: superAdminEmail,
      phone: "11999990000",
      passwordHash: superAdminPasswordHash,
      isSuperAdmin: true,
    },
  });

  const defaultPlans = [
    {
      code: "FREE",
      name: "Grátis",
      priceCents: 0,
      limits: {
        maxProfessionals: 1,
        maxMonthlyAppointments: 30,
        allowTeam: false,
        allowFinancial: false,
        allowCustomTheme: false,
      },
    },
    {
      code: "PRO",
      name: "Profissional",
      priceCents: 4990,
      limits: {
        maxProfessionals: 3,
        maxMonthlyAppointments: 500,
        allowTeam: true,
        allowFinancial: true,
        allowCustomTheme: true,
      },
    },
    {
      code: "TEAM",
      name: "Equipe",
      priceCents: 9990,
      limits: {
        maxProfessionals: 10,
        maxMonthlyAppointments: 2000,
        allowTeam: true,
        allowFinancial: true,
        allowCustomTheme: true,
      },
    },
  ];

  for (const plan of defaultPlans) {
    await rawDb.plan.upsert({
      where: { code: plan.code },
      update: {
        name: plan.name,
        priceCents: plan.priceCents,
        limits: plan.limits,
        isActive: true,
      },
      create: {
        code: plan.code,
        name: plan.name,
        priceCents: plan.priceCents,
        limits: plan.limits,
        isActive: true,
      },
    });
  }

  console.log("Seed concluído:", {
    superAdmin: superAdminEmail,
    businessA: businessA.slug,
    memberA: memberA.id,
    serviceA: serviceA.id,
    businessB: businessB.slug,
    plans: defaultPlans.map((p) => p.code),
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
