import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {

  const adminRole = await prisma.role.upsert({
    where: { name: "Admin" },
    update: {},
    create: {
      name: "Admin",
      description: "System administrator"
    }
  });

  const analystRole = await prisma.role.upsert({
    where: { name: "Analyst" },
    update: {},
    create: {
      name: "Analyst",
      description: "Medical analyst role"
    }
  });

  const users = [
    { email: "admin@medscope.local", name: "System Admin", password: "Admin@123", roleId: adminRole.id },
    { email: "analyst@medscope.local", name: "Primary Analyst", password: "Analyst@123", roleId: analystRole.id }
  ];

  for (const user of users) {
    const passwordHash = await bcrypt.hash(user.password, 10);

    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        passwordHash,
        roleId: user.roleId
      },
      create: {
        email: user.email,
        name: user.name,
        passwordHash,
        roleId: user.roleId
      }
    });
  }

  const procedureTemplates = [
    {
      code: "EXTR-001",
      name: "Simple Tooth Extraction",
      description: "Removal of a tooth under local anesthesia with standard surgical technique.",
      baseBenefits: ["Pain relief", "Removal of infection source", "Improved oral health"],
      baseRisks: ["Bleeding", "Infection", "Dry socket", "Post-operative discomfort"]
    },
    {
      code: "RCT-001",
      name: "Root Canal Treatment",
      description: "Cleaning and sealing of infected root canals to preserve the tooth structure.",
      baseBenefits: ["Tooth preservation", "Pain reduction", "Infection control"],
      baseRisks: ["Instrument fracture", "Need for retreatment", "Post-operative sensitivity"]
    }
  ];

  for (const procedure of procedureTemplates) {
    await prisma.procedureTemplate.upsert({
      where: { code: procedure.code },
      update: procedure,
      create: procedure
    });
  }

  const historyRisks = [
    {
      key: "diabetes",
      label: "Diabetes",
      riskStatement: "Healing may be delayed and infection risk may be increased.",
      promptHint: "Mention glycemic control and delayed tissue healing."
    },
    {
      key: "smoker",
      label: "Smoking",
      riskStatement: "Smoking may increase dry socket risk and delay healing.",
      promptHint: "Advise temporary smoking cessation for healing support."
    },
    {
      key: "anticoagulant",
      label: "Blood Thinner Medication",
      riskStatement: "There is an increased chance of prolonged bleeding after treatment.",
      promptHint: "Reference bleeding precautions and medication review."
    }
  ];

  for (const risk of historyRisks) {
    await prisma.historyRisk.upsert({
      where: { key: risk.key },
      update: risk,
      create: risk
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
