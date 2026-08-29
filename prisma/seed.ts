import "dotenv/config";
import { PrismaClient, Prisma } from "../lib/generated/prisma/client";
import { hashPassword } from "better-auth/crypto";
import { ROLE_PERMISSIONS, PERMISSIONS } from "../lib/permissions";
import type { PermissionKey } from "../lib/permissions";
import { ensureDefaultChartOfAccounts } from "../lib/accounting";
import type { OrgRole } from "../constants";

const prisma = new PrismaClient();

const DEMO_ORG_SLUG = "ethioerp-demo";

async function seedPermissions() {
  for (const [module, perms] of Object.entries(PERMISSIONS)) {
    for (const p of perms) {
      await prisma.permission.upsert({
        where: { key: p.key },
        update: { module, description: p.label },
        create: { id: p.key, key: p.key, module, description: p.label },
      });
    }
  }
}

async function main() {
  console.log("Seeding EthioERP Pro demo data...");

  await seedPermissions();

  // Reset the demo org so the seed is idempotent.
  const existing = await prisma.organization.findUnique({ where: { slug: DEMO_ORG_SLUG } });
  if (existing) {
    await prisma.organization.delete({ where: { id: existing.id } });
    console.log(`Removed previous demo org (${existing.id})`);
  }

  const org = await prisma.organization.create({
    data: {
      name: "EthioERP Demo PLC",
      slug: DEMO_ORG_SLUG,
      email: "hello@demo.ethioerp.com",
      phone: "+251 11 000 0000",
      city: "Addis Ababa",
      country: "Ethiopia",
      currency: "ETB",
      taxId: "1000123456",
    },
  });

  // Default chart of accounts.
  await ensureDefaultChartOfAccounts(org.id);

  // Roles + role permissions.
  const roles: Record<OrgRole, string> = {} as Record<OrgRole, string>;
  for (const roleName of Object.keys(ROLE_PERMISSIONS) as OrgRole[]) {
    const role = await prisma.role.create({
      data: {
        organizationId: org.id,
        name: roleName,
        description: `Default ${roleName} role`,
        isSystem: true,
        permissions: {
          create: (ROLE_PERMISSIONS[roleName] as PermissionKey[]).map((key) => ({
            permission: { connect: { key } },
          })),
        },
      },
    });
    roles[roleName] = role.id;
  }

  // Users.
  const adminPassword = await hashPassword("Admin123!");
  const staffPassword = await hashPassword("Password123!");

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@ethioerp.com" },
    update: { name: "Selam Tesfaye", emailVerified: true },
    create: {
      id: "demo-user-admin",
      name: "Selam Tesfaye",
      email: "admin@ethioerp.com",
      emailVerified: true,
      role: "SUPER_ADMIN",
    },
  });

  const managerUser = await prisma.user.upsert({
    where: { email: "manager@ethioerp.com" },
    update: { name: "Bereket Alemu", emailVerified: true },
    create: {
      id: "demo-user-manager",
      name: "Bereket Alemu",
      email: "manager@ethioerp.com",
      emailVerified: true,
      role: "MANAGER",
    },
  });

  const accountantUser = await prisma.user.upsert({
    where: { email: "accountant@ethioerp.com" },
    update: { name: "Hana Girma", emailVerified: true },
    create: {
      id: "demo-user-accountant",
      name: "Hana Girma",
      email: "accountant@ethioerp.com",
      emailVerified: true,
      role: "ACCOUNTANT",
    },
  });

  const employeeUser = await prisma.user.upsert({
    where: { email: "staff@ethioerp.com" },
    update: { name: "Dawit Kebede", emailVerified: true },
    create: {
      id: "demo-user-staff",
      name: "Dawit Kebede",
      email: "staff@ethioerp.com",
      emailVerified: true,
      role: "EMPLOYEE",
    },
  });

  const passwords: Array<[string, string]> = [
    [adminUser.id, adminPassword],
    [managerUser.id, staffPassword],
    [accountantUser.id, staffPassword],
    [employeeUser.id, staffPassword],
  ];
  for (const [userId, password] of passwords) {
    await prisma.account.upsert({
      where: { id: `credential-${userId}` },
      update: { password },
      create: {
        id: `credential-${userId}`,
        userId,
        accountId: userId,
        providerId: "credential",
        password,
      },
    });
  }

  const memberData: Array<[string, OrgRole]> = [
    [adminUser.id, "SUPER_ADMIN"],
    [managerUser.id, "MANAGER"],
    [accountantUser.id, "ACCOUNTANT"],
    [employeeUser.id, "EMPLOYEE"],
  ];
  for (const [userId, roleName] of memberData) {
    await prisma.organizationMember.create({
      data: { organizationId: org.id, userId, roleId: roles[roleName], status: "ACTIVE" },
    });
  }

  // Branch, departments, positions, leave types.
  const branch = await prisma.branch.create({
    data: { organizationId: org.id, name: "Head Office", code: "HO", city: "Addis Ababa", isMain: true },
  });

  const departments = await Promise.all(
    ["Sales", "Finance", "Operations", "Human Resources"].map((name, i) =>
      prisma.department.create({
        data: { organizationId: org.id, branchId: branch.id, name, code: `DEPT-${i + 1}` },
      })
    )
  );

  const [salesDept, financeDept, opsDept, hrDept] = departments;

  const positions = await Promise.all(
    [
      { title: "General Manager", departmentId: null },
      { title: "Sales Manager", departmentId: salesDept.id },
      { title: "Accountant", departmentId: financeDept.id },
      { title: "Operations Officer", departmentId: opsDept.id },
      { title: "HR Officer", departmentId: hrDept.id },
    ].map((p) => prisma.position.create({ data: { organizationId: org.id, ...p } }))
  );

  const leaveTypes = await Promise.all(
    [
      { name: "Annual Leave", kind: "ANNUAL" as const, daysPerYear: 20, color: "#0ea5e9" },
      { name: "Sick Leave", kind: "SICK" as const, daysPerYear: 10, color: "#ef4444" },
      { name: "Maternity Leave", kind: "MATERNITY" as const, daysPerYear: 90, color: "#f472b6" },
      { name: "Unpaid Leave", kind: "UNPAID" as const, daysPerYear: null, color: "#64748b" },
    ].map((t) => prisma.leaveType.create({ data: { organizationId: org.id, ...t } }))
  );

  // Salary structures.
  const salaryStructures = await Promise.all(
    [
      {
        name: "Executive",
        basicSalary: 60000,
        allowances: JSON.stringify([{ name: "Transport", amount: 4000 }]),
        deductions: JSON.stringify([{ name: "Pension 7%", amount: 4200 }]),
      },
      {
        name: "Manager",
        basicSalary: 40000,
        allowances: JSON.stringify([{ name: "Transport", amount: 3000 }]),
        deductions: JSON.stringify([{ name: "Pension 7%", amount: 2800 }]),
      },
      {
        name: "Staff",
        basicSalary: 15000,
        allowances: JSON.stringify([{ name: "Transport", amount: 1500 }]),
        deductions: JSON.stringify([{ name: "Pension 7%", amount: 1050 }]),
      },
    ].map((s) =>
      prisma.salaryStructure.create({
        data: {
          organizationId: org.id,
          name: s.name,
          basicSalary: s.basicSalary,
          allowances: JSON.parse(s.allowances) as Prisma.InputJsonValue,
          deductions: JSON.parse(s.deductions) as Prisma.InputJsonValue,
          taxBracketJson: [
            { from: 0, to: 600, rate: 0 },
            { from: 600, to: 1650, rate: 10 },
            { from: 1650, to: 3200, rate: 15 },
            { from: 3200, to: 5250, rate: 20 },
            { from: 5250, to: 7800, rate: 25 },
            { from: 7800, to: 10900, rate: 30 },
            { from: 10900, to: null, rate: 35 },
          ],
        },
      })
    )
  );

  // Employees.
  const employees = await Promise.all([
    prisma.employee.create({
      data: {
        organizationId: org.id,
        employeeId: "EMP-001",
        userId: adminUser.id,
        firstName: "Selam",
        lastName: "Tesfaye",
        email: "admin@ethioerp.com",
        gender: "Female",
        hireDate: new Date("2022-01-10"),
        status: "ACTIVE",
        employmentType: "FULL_TIME",
        departmentId: null,
        positionId: positions[0].id,
        branchId: branch.id,
        salaryStructureId: salaryStructures[0].id,
      },
    }),
    prisma.employee.create({
      data: {
        organizationId: org.id,
        employeeId: "EMP-002",
        userId: managerUser.id,
        firstName: "Bereket",
        lastName: "Alemu",
        email: "manager@ethioerp.com",
        gender: "Male",
        hireDate: new Date("2022-03-01"),
        status: "ACTIVE",
        employmentType: "FULL_TIME",
        departmentId: salesDept.id,
        positionId: positions[1].id,
        managerId: null,
        branchId: branch.id,
        salaryStructureId: salaryStructures[1].id,
      },
    }),
    prisma.employee.create({
      data: {
        organizationId: org.id,
        employeeId: "EMP-003",
        userId: accountantUser.id,
        firstName: "Hana",
        lastName: "Girma",
        email: "accountant@ethioerp.com",
        gender: "Female",
        hireDate: new Date("2023-05-15"),
        status: "ACTIVE",
        employmentType: "FULL_TIME",
        departmentId: financeDept.id,
        positionId: positions[2].id,
        branchId: branch.id,
        salaryStructureId: salaryStructures[2].id,
      },
    }),
    prisma.employee.create({
      data: {
        organizationId: org.id,
        employeeId: "EMP-004",
        userId: employeeUser.id,
        firstName: "Dawit",
        lastName: "Kebede",
        email: "staff@ethioerp.com",
        gender: "Male",
        hireDate: new Date("2023-09-01"),
        status: "ACTIVE",
        employmentType: "FULL_TIME",
        departmentId: opsDept.id,
        positionId: positions[3].id,
        branchId: branch.id,
        salaryStructureId: salaryStructures[2].id,
      },
    }),
    prisma.employee.create({
      data: {
        organizationId: org.id,
        employeeId: "EMP-005",
        firstName: "Meron",
        lastName: "Desta",
        email: "meron@ethioerp.com",
        gender: "Female",
        hireDate: new Date("2024-02-01"),
        status: "ACTIVE",
        employmentType: "FULL_TIME",
        departmentId: hrDept.id,
        positionId: positions[4].id,
        branchId: branch.id,
        salaryStructureId: salaryStructures[2].id,
      },
    }),
  ]);

  const [empAdmin, empManager, empAccountant, empStaff, empHr] = employees;

  // Customers.
  const customers = await Promise.all(
    [
      { name: "Addis Tech Solutions PLC", email: "info@addistech.com", city: "Addis Ababa", type: "BUSINESS", creditLimit: 500000 },
      { name: "Sheba Foods Trading", email: "sales@shebafoods.com", city: "Bahir Dar", type: "BUSINESS", creditLimit: 300000 },
      { name: "Tana Import & Export", email: "contact@tanaimport.com", city: "Adama", type: "BUSINESS", creditLimit: 200000 },
    ].map((c) =>
      prisma.customer.create({ data: { organizationId: org.id, branchId: branch.id, ...c } })
    )
  );

  // Suppliers.
  const suppliers = await Promise.all(
    [
      { name: "Global Supply Co.", email: "sales@globalsupply.com", city: "Addis Ababa", category: "General" },
      { name: "Zenith Electronics", email: "orders@zenith.com", city: "Addis Ababa", category: "Electronics" },
    ].map((s) => prisma.supplier.create({ data: { organizationId: org.id, status: "ACTIVE", ...s } }))
  );

  // Products, categories and inventory.
  const category = await prisma.productCategory.create({
    data: { organizationId: org.id, name: "Electronics" },
  });
  const warehouse = await prisma.warehouse.create({
    data: { organizationId: org.id, name: "Main Warehouse", code: "WH-1", branchId: branch.id, isDefault: true },
  });

  const products = await Promise.all(
    [
      { name: "Laptop - Dell Latitude 5420", sku: "ELC-DELL-5420", brand: "Dell", unit: "pc", costPrice: 95000, sellingPrice: 115000, reorderLevel: 5 },
      { name: "Wireless Mouse", sku: "ELC-MOUSE-01", brand: "Logitech", unit: "pc", costPrice: 900, sellingPrice: 1500, reorderLevel: 25 },
      { name: "Office Chair", sku: "FUR-CHAIR-01", brand: "Local", unit: "pc", costPrice: 5500, sellingPrice: 7500, reorderLevel: 8 },
      { name: "HP LaserJet Printer", sku: "ELC-PRN-HP", brand: "HP", unit: "pc", costPrice: 28000, sellingPrice: 34000, reorderLevel: 4 },
    ].map((p) =>
      prisma.product.create({
        data: { organizationId: org.id, categoryId: category.id, type: "PRODUCT", isActive: true, ...p },
      })
    )
  );

  const stockQty = [12, 60, 9, 6];
  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    await prisma.inventoryBalance.create({
      data: {
        organizationId: org.id,
        productId: p.id,
        warehouseId: warehouse.id,
        quantity: stockQty[i],
        avgCost: Number(p.costPrice ?? 0),
      },
    });
  }

  // Purchase request + purchase order.
  const prNumber = "PR-0001";
  const poNumber = "PO-0001";
  const purchaseRequest = await prisma.purchaseRequest.create({
    data: {
      organizationId: org.id,
      number: prNumber,
      requestedById: empStaff.id,
      departmentId: opsDept.id,
      branchId: branch.id,
      status: "APPROVED",
      items: {
        create: [
          { productId: products[3].id, quantity: 4, expectedCost: 27000 },
          { productId: products[1].id, quantity: 20, expectedCost: 850 },
        ],
      },
    },
  });

  const poLine1 = 4 * 27000;
  const poLine2 = 20 * 850;
  const poSubtotal = poLine1 + poLine2;
  await prisma.purchaseOrder.create({
    data: {
      organizationId: org.id,
      number: poNumber,
      supplierId: suppliers[0].id,
      purchaseRequestId: purchaseRequest.id,
      branchId: branch.id,
      status: "APPROVED",
      subtotal: poSubtotal,
      tax: 0,
      total: poSubtotal,
      approvedById: empAdmin.id,
      approvedAt: new Date(),
      createdById: empStaff.id,
      items: {
        create: [
          { productId: products[3].id, quantity: 4, unitCost: 27000 },
          { productId: products[1].id, quantity: 20, unitCost: 850 },
        ],
      },
    },
  });

  // Quotation → sales order → invoice + payment.
  const soNumber = "SO-0001";
  const invNumber = "INV-0001";

  const qItems = [
    { productId: products[0].id, description: products[0].name, quantity: 2, unitPrice: 115000, discount: 0, taxRate: 15 },
    { productId: products[1].id, description: products[1].name, quantity: 10, unitPrice: 1500, discount: 0, taxRate: 15 },
  ];
  const qSubtotal = qItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const qTax = Math.round(qSubtotal * 0.15 * 100) / 100;

  const quotation = await prisma.quotation.create({
    data: {
      organizationId: org.id,
      number: "QT-0001",
      customerId: customers[0].id,
      branchId: branch.id,
      status: "ACCEPTED",
      quotationDate: new Date(),
      validUntil: new Date(Date.now() + 30 * 86400000),
      subtotal: qSubtotal,
      tax: qTax,
      total: qSubtotal + qTax,
      createdById: empManager.id,
      items: { create: qItems },
    },
  });

  const salesOrder = await prisma.salesOrder.create({
    data: {
      organizationId: org.id,
      number: soNumber,
      customerId: customers[0].id,
      quotationId: quotation.id,
      branchId: branch.id,
      status: "CONFIRMED",
      orderDate: new Date(),
      subtotal: qSubtotal,
      tax: qTax,
      total: qSubtotal + qTax,
      createdById: empManager.id,
      items: { create: qItems },
    },
  });

  const invoice = await prisma.invoice.create({
    data: {
      organizationId: org.id,
      number: invNumber,
      customerId: customers[0].id,
      salesOrderId: salesOrder.id,
      branchId: branch.id,
      invoiceDate: new Date(),
      dueDate: new Date(Date.now() + 30 * 86400000),
      status: "SENT",
      subtotal: qSubtotal,
      tax: qTax,
      total: qSubtotal + qTax,
      createdById: empManager.id,
      items: { create: qItems },
    },
  });

  await prisma.payment.create({
    data: {
      organizationId: org.id,
      number: "PAY-0001",
      customerId: customers[0].id,
      invoiceId: invoice.id,
      amount: qSubtotal + qTax,
      method: "BANK_TRANSFER",
      status: "PAID",
      paidById: empAccountant.id,
      paidAt: new Date(),
      note: "Demo payment",
    },
  });

  // Expenses.
  await prisma.expense.createMany({
    data: [
      {
        organizationId: org.id,
        employeeId: empStaff.id,
        departmentId: opsDept.id,
        category: "TRAVEL",
        amount: 4500,
        expenseDate: new Date(),
        description: "Fuel for field operations",
        status: "SUBMITTED",
        submittedById: empStaff.id,
      },
      {
        organizationId: org.id,
        employeeId: empAdmin.id,
        departmentId: salesDept.id,
        category: "MARKETING",
        amount: 12500,
        expenseDate: new Date(),
        description: "Print shop banners",
        status: "APPROVED",
        submittedById: empAdmin.id,
        approvedById: empAdmin.id,
      },
    ],
  });

  // A project with tasks.
  const project = await prisma.project.create({
    data: {
      organizationId: org.id,
      name: "Q3 Website Revamp",
      code: "PRJ-2025-WEB",
      description: "Redesign the corporate website and launch on time.",
      status: "IN_PROGRESS",
      managerId: empManager.id,
      branchId: branch.id,
      budget: 300000,
      startDate: new Date(),
      endDate: new Date(Date.now() + 90 * 86400000),
    },
  });

  await prisma.projectMember.createMany({
    data: [
      { projectId: project.id, employeeId: empManager.id, role: "Manager" },
      { projectId: project.id, employeeId: empStaff.id, role: "Member" },
    ],
  });

  await prisma.task.createMany({
    data: [
      {
        organizationId: org.id,
        projectId: project.id,
        title: "Gather requirements",
        description: "Interview stakeholders.",
        status: "DONE",
        priority: "HIGH",
        assigneeId: empManager.id,
        createdById: empManager.id,
        progress: 100,
        dueDate: new Date(Date.now() + 7 * 86400000),
      },
      {
        organizationId: org.id,
        projectId: project.id,
        title: "Design homepage",
        description: "New marketing design.",
        status: "IN_PROGRESS",
        priority: "MEDIUM",
        assigneeId: empStaff.id,
        createdById: empManager.id,
        progress: 40,
        dueDate: new Date(Date.now() + 21 * 86400000),
      },
    ],
  });

  // Sequence counters.
  const counters: Array<[string, number]> = [
    ["PR", 2],
    ["PO", 2],
    ["GRN", 1],
    ["QT", 2],
    ["SO", 2],
    ["INV", 2],
    ["SR", 1],
    ["JE", 1],
    ["PAY", 2],
    ["PAYSLIP", 1],
    ["EMP", 6],
  ];
  for (const [key, val] of counters) {
    await prisma.sequenceCounter.upsert({
      where: { organizationId_key: { organizationId: org.id, key } },
      update: { val },
      create: { organizationId: org.id, key, val },
    });
  }

  console.log("Seeding complete.");
  console.log("");
  console.log("Demo organization:  EthioERP Demo PLC (slug: ethioerp-demo)");
  console.log("");
  console.log("Users (password in parentheses):");
  console.log("  admin@ethioerp.com       (Admin123!)   SUPER_ADMIN");
  console.log("  manager@ethioerp.com     (Password123!) MANAGER");
  console.log("  accountant@ethioerp.com  (Password123!) ACCOUNTANT");
  console.log("  staff@ethioerp.com       (Password123!) EMPLOYEE");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });