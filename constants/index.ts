export const PLATFORM_NAME = "EthioERP Pro";
export const PLATFORM_TAGLINE = "Manage. Automate. Grow.";
export const PLATFORM_EMAIL = "support@ethioerppro.com";

export const CURRENCY = {
  code: "ETB",
  symbol: "ETB",
  locale: "en-ET",
} as const;

export const PAYMENT_CURRENCY = "etb";

export const ORGANIZATION_STATUS_LABELS = {
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
} as const;

export const ORGANIZATION_MEMBER_ROLES = [
  "SUPER_ADMIN",
  "ADMIN",
  "MANAGER",
  "ACCOUNTANT",
  "HR_MANAGER",
  "SALES_MANAGER",
  "SALES_AGENT",
  "PROCUREMENT_MANAGER",
  "INVENTORY_MANAGER",
  "EMPLOYEE",
  "CUSTOMER",
] as const;

export type OrgRole = (typeof ORGANIZATION_MEMBER_ROLES)[number];

export const ORG_ROLE_LABELS: Record<OrgRole, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  MANAGER: "Manager",
  ACCOUNTANT: "Accountant",
  HR_MANAGER: "HR Manager",
  SALES_MANAGER: "Sales Manager",
  SALES_AGENT: "Sales Agent",
  PROCUREMENT_MANAGER: "Procurement Manager",
  INVENTORY_MANAGER: "Inventory Manager",
  EMPLOYEE: "Employee",
  CUSTOMER: "Customer",
};

export const EMPLOYEE_STATUS_LABELS = {
  ACTIVE: "Active",
  ON_LEAVE: "On Leave",
  ON_BOARDING: "Onboarding",
  TERMINATED: "Terminated",
  RESIGNED: "Resigned",
} as const;

export const EMPLOYMENT_TYPE_LABELS = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  FREELANCE: "Freelance",
} as const;

export const ATTENDANCE_STATUS_LABELS = {
  PRESENT: "Present",
  ABSENT: "Absent",
  LATE: "Late",
  HALF_DAY: "Half-day",
  LEAVE: "Leave",
} as const;

export const LEAVE_REQUEST_STATUS_LABELS = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
} as const;

export const PAYROLL_RUN_STATUS_LABELS = {
  DRAFT: "Draft",
  PENDING_APPROVAL: "Pending Approval",
  APPROVED: "Approved",
  PAID: "Paid",
  CANCELLED: "Cancelled",
} as const;

export const PURCHASE_ORDER_STATUS_LABELS = {
  DRAFT: "Draft",
  PENDING_APPROVAL: "Pending Approval",
  APPROVED: "Approved",
  PARTIALLY_RECEIVED: "Partially Received",
  RECEIVED: "Received",
  CANCELLED: "Cancelled",
} as const;

export const QUOTATION_STATUS_LABELS = {
  DRAFT: "Draft",
  SENT: "Sent",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  EXPIRED: "Expired",
  CONVERTED: "Converted",
} as const;

export const SALES_ORDER_STATUS_LABELS = {
  DRAFT: "Draft",
  CONFIRMED: "Confirmed",
  FULFILLED: "Fulfilled",
  PARTIALLY_RETURNED: "Partially Returned",
  RETURNED: "Returned",
  CANCELLED: "Cancelled",
} as const;

export const INVOICE_STATUS_LABELS = {
  DRAFT: "Draft",
  SENT: "Sent",
  PARTIALLY_PAID: "Partially Paid",
  PAID: "Paid",
  OVERDUE: "Overdue",
  VOID: "Void",
} as const;

export const PAYMENT_STATUS_LABELS = {
  PENDING: "Pending",
  PAID: "Paid",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
} as const;

export const PAYMENT_METHOD_LABELS = {
  STRIPE: "Card (Stripe)",
  CASH: "Cash",
  BANK_TRANSFER: "Bank Transfer",
  MOBILE_MONEY: "Mobile Money",
  TELEBIRR: "Telebirr",
  CBEBIRR: "CBE Birr",
  CHAPA: "Chapa",
  OTHER: "Other",
} as const;

export const EXPENSE_STATUS_LABELS = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  REIMBURSED: "Reimbursed",
} as const;

export const INVENTORY_TRANSACTION_TYPE_LABELS = {
  OPENING: "Opening Stock",
  GOODS_RECEIVED: "Goods Received",
  GOODS_ISSUED: "Goods Issued",
  ADJUSTMENT: "Adjustment",
  TRANSFER_IN: "Stock Transfer In",
  TRANSFER_OUT: "Stock Transfer Out",
  DAMAGED: "Damaged Stock",
  SALE: "Sale",
  RETURN_IN: "Sales Return",
} as const;

export const ACCOUNT_TYPE_LABELS = {
  ASSET: "Asset",
  LIABILITY: "Liability",
  EQUITY: "Equity",
  REVENUE: "Revenue",
  EXPENSE: "Expense",
} as const;

export const PROJECT_STATUS_LABELS = {
  PLANNING: "Planning",
  IN_PROGRESS: "In Progress",
  ON_HOLD: "On Hold",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
} as const;

export const TASK_STATUS_LABELS = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  REVIEW: "In Review",
  DONE: "Done",
  CANCELLED: "Cancelled",
} as const;

export const OPPORTUNITY_STAGE_LABELS = {
  NEW: "New",
  QUALIFIED: "Qualified",
  PROPOSAL: "Proposal",
  NEGOTIATION: "Negotiation",
  WON: "Won",
  LOST: "Lost",
} as const;

export const OPPORTUNITY_STAGES = [
  { value: "NEW", label: "New" },
  { value: "QUALIFIED", label: "Qualified" },
  { value: "PROPOSAL", label: "Proposal" },
  { value: "NEGOTIATION", label: "Negotiation" },
  { value: "WON", label: "Won" },
  { value: "LOST", label: "Lost" },
] as const;

export const NAV_MODULES = [
  {
    label: "Core",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: "LayoutDashboard" },
      { href: "/organizations", label: "Organization", icon: "Building2" },
    ],
  },
  {
    label: "Sales & CRM",
    items: [
      { href: "/customers", label: "Customers", icon: "Users" },
      { href: "/leads", label: "Leads", icon: "Target" },
      { href: "/opportunities", label: "Opportunities", icon: "TrendingUp" },
      { href: "/quotations", label: "Quotations", icon: "FileText" },
      { href: "/sales-orders", label: "Sales Orders", icon: "ShoppingCart" },
      { href: "/invoices", label: "Invoices", icon: "Receipt" },
    ],
  },
  {
    label: "Catalog & Supply",
    items: [
      { href: "/products", label: "Products", icon: "Package" },
      { href: "/warehouses", label: "Warehouses", icon: "Warehouse" },
      { href: "/suppliers", label: "Suppliers", icon: "Truck" },
      { href: "/purchase-requests", label: "Purchase Requests", icon: "ClipboardList" },
      { href: "/purchase-orders", label: "Purchase Orders", icon: "PackageSearch" },
    ],
  },
  {
    label: "Finance",
    items: [
      { href: "/accounting", label: "Accounting", icon: "BookOpen" },
      { href: "/payments", label: "Payments", icon: "CreditCard" },
      { href: "/expenses", label: "Expenses", icon: "Wallet" },
    ],
  },
  {
    label: "People & Projects",
    items: [
      { href: "/employees", label: "Employees", icon: "UserRound" },
      { href: "/attendance", label: "Attendance", icon: "CalendarCheck" },
      { href: "/leave", label: "Leave", icon: "CalendarDays" },
      { href: "/payroll", label: "Payroll", icon: "Banknote" },
      { href: "/projects", label: "Projects", icon: "FolderKanban" },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/reports", label: "Reports", icon: "BarChart3" },
      { href: "/notifications", label: "Notifications", icon: "Bell" },
      { href: "/audit-logs", label: "Audit Logs", icon: "ScrollText" },
      { href: "/settings", label: "Settings", icon: "Settings" },
    ],
  },
] as const;

export const ACCOUNT_CODES = {
  CASH: "1000",
  BANK: "1010",
  ACCOUNTS_RECEIVABLE: "1100",
  INVENTORY: "1200",
  FIXED_ASSETS: "1600",
  ACCUMULATED_DEPRECIATION: "1610",
  ACCOUNTS_PAYABLE: "2000",
  TAX_PAYABLE: "2100",
  SALARIES_PAYABLE: "2200",
  EQUITY: "3000",
  RETAINED_EARNINGS: "3200",
  SALES_REVENUE: "4000",
  SERVICE_REVENUE: "4100",
  COST_OF_GOODS: "5000",
  SALARY_EXPENSE: "6100",
  RENT_EXPENSE: "6200",
  UTILITIES: "6300",
  TRANSPORT: "6400",
  MARKETING: "6500",
  OTHER_EXPENSE: "6900",
} as const;

export const DEFAULT_TAX_RATE = 15;
export const DEFAULT_VAT_RATE = 15;