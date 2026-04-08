import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...");

  // Create Super Admin
  const superAdminHash = await bcrypt.hash("admin123", 12);
  const superAdmin = await prisma.user.upsert({
    where: { email_clinicId: { email: "admin@crmengage.com", clinicId: "" } },
    update: {},
    create: {
      email: "admin@crmengage.com",
      name: "Super Admin",
      passwordHash: superAdminHash,
      role: "SUPER_ADMIN",
      clinicId: null,
    },
  }).catch(async () => {
    // Handle unique constraint with null clinicId differently
    return prisma.user.findFirst({ where: { email: "admin@crmengage.com", clinicId: null } })
      ?? await prisma.user.create({
        data: {
          email: "admin@crmengage.com",
          name: "Super Admin",
          passwordHash: superAdminHash,
          role: "SUPER_ADMIN",
          clinicId: null,
        },
      });
  });

  console.log("✅ Super Admin criado:", superAdmin.email);

  // Create demo clinic
  const existingClinic = await prisma.clinic.findUnique({ where: { slug: "clinica-demo" } });

  if (!existingClinic) {
    const clinic = await prisma.clinic.create({
      data: {
        name: "Clínica Demo",
        slug: "clinica-demo",
        email: "demo@clinica.com",
        phone: "(11) 99999-9999",
        plan: "PREMIUM",
        aiConfig: {
          create: {
            systemPrompt:
              "Você é um assistente virtual da Clínica Demo. Responda de forma cordial, profissional e em português. Ajude os pacientes a agendar consultas e tire dúvidas sobre os serviços.",
          },
        },
        funnelStages: {
          create: [
            { name: "Novo Lead", color: "#6366f1", position: 0 },
            { name: "Em Contato", color: "#f59e0b", position: 1 },
            { name: "Aguardando Agendamento", color: "#8b5cf6", position: 2 },
            { name: "Agendado", color: "#10b981", position: 3 },
            { name: "Fechado", color: "#3b82f6", position: 4 },
          ],
        },
        labels: {
          create: [
            { name: "Urgente", color: "#ef4444" },
            { name: "Retorno", color: "#f59e0b" },
            { name: "Particular", color: "#10b981" },
            { name: "Convênio", color: "#6366f1" },
          ],
        },
      },
    });

    const clinicAdminHash = await bcrypt.hash("demo123", 12);
    await prisma.user.create({
      data: {
        clinicId: clinic.id,
        name: "Admin da Clínica",
        email: "admin@clinica-demo.com",
        passwordHash: clinicAdminHash,
        role: "CLINIC_ADMIN",
      },
    });

    const doctorHash = await bcrypt.hash("demo123", 12);
    await prisma.user.create({
      data: {
        clinicId: clinic.id,
        name: "Dr. João Silva",
        email: "joao@clinica-demo.com",
        passwordHash: doctorHash,
        role: "DOCTOR",
      },
    });

    const attendantHash = await bcrypt.hash("demo123", 12);
    await prisma.user.create({
      data: {
        clinicId: clinic.id,
        name: "Maria Atendente",
        email: "maria@clinica-demo.com",
        passwordHash: attendantHash,
        role: "ATTENDANT",
      },
    });

    console.log("✅ Clínica Demo criada:", clinic.slug);
    console.log("   Admin: admin@clinica-demo.com / demo123");
    console.log("   Médico: joao@clinica-demo.com / demo123");
    console.log("   Atendente: maria@clinica-demo.com / demo123");
  } else {
    console.log("ℹ️  Clínica Demo já existe, pulando...");
  }

  console.log("\n🎉 Seed concluído!");
  console.log("   Super Admin: admin@crmengage.com / admin123");
  console.log("   Acesso admin: /admin");
  console.log("   Acesso clínica: /clinica/clinica-demo");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
