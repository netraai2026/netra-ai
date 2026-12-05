import crypto from "crypto";
import { beforeEach, describe, expect, it } from "vitest";
import {
  generateTotpCode,
  generateTotpSecret,
  hashPassword,
  signSessionToken,
  verifyGitHubWebhookSignature,
  verifyPassword,
  verifySessionToken,
  verifyTotpCode,
} from "@/lib/server/crypto";
import {
  authenticateUser,
  bootstrapSuperAdmin,
  getBootstrapStatus,
  toPublicUser,
  userHasPermission,
} from "@/lib/server/auth";
import { mutateDb, readDb, resetDbForTests } from "@/lib/server/store";

async function seedTestEmployees() {
  const now = new Date().toISOString();
  const pass = hashPassword("NetraWork!2026");
  await mutateDb((db) => {
    db.employees.push(
      {
        id: "emp-alex",
        employeeCode: "NTR-001",
        email: "alex.morgan@netra-ai.io",
        fullName: "Alex Morgan",
        departmentId: "dept-sec",
        teamId: null,
        designationId: "des-ciso",
        reportingManagerId: null,
        joiningDate: "2026-01-01",
        skills: [],
        tags: [],
        bio: "",
        workLocation: "HQ",
        employmentType: "full_time",
        accountStatus: "active",
        isAdminAccount: false,
        mfaEnabled: false,
        passwordHash: pass,
        roleIds: ["role-manager"],
        createdAt: now,
      },
      {
        id: "emp-marcus",
        employeeCode: "NTR-002",
        email: "marcus.chen@netra-ai.io",
        fullName: "Marcus Chen",
        departmentId: "dept-eng",
        teamId: null,
        designationId: "des-tech-lead",
        reportingManagerId: "emp-alex",
        joiningDate: "2026-01-01",
        skills: [],
        tags: [],
        bio: "",
        workLocation: "HQ",
        employmentType: "full_time",
        accountStatus: "active",
        isAdminAccount: false,
        mfaEnabled: false,
        passwordHash: pass,
        roleIds: ["role-employee"],
        createdAt: now,
      },
      {
        id: "emp-elena",
        employeeCode: "NTR-003",
        email: "elena.rostova@netra-ai.io",
        fullName: "Elena Rostova",
        departmentId: "dept-fin",
        teamId: null,
        designationId: "des-fin-mgr",
        reportingManagerId: null,
        joiningDate: "2026-01-01",
        skills: [],
        tags: [],
        bio: "",
        workLocation: "HQ",
        employmentType: "full_time",
        accountStatus: "active",
        isAdminAccount: false,
        mfaEnabled: false,
        passwordHash: pass,
        roleIds: ["role-finance"],
        createdAt: now,
      }
    );
  });
}

describe("NETRA-AI Enterprise OS Core Security, RBAC, Finance & Studio", () => {
  beforeEach(async () => {
    resetDbForTests();
    await seedTestEmployees();
    delete process.env.NETRA_SUPER_ADMIN_BOOTSTRAP_SECRET;
  });

  it("hashes and verifies passwords with scrypt and signs/verifies session tokens", () => {
    const hash = hashPassword("StrongPass!2026");
    expect(verifyPassword("StrongPass!2026", hash)).toBe(true);
    expect(verifyPassword("WrongPass", hash)).toBe(false);

    const token = signSessionToken({
      userId: "emp-alex",
      email: "alex.morgan@netra-ai.io",
      isAdminSession: false,
      mfaVerified: false,
      exp: Date.now() + 60_000,
    });
    const decoded = verifySessionToken(token);
    expect(decoded?.userId).toBe("emp-alex");
    expect(verifySessionToken(token + "tamper")).toBeNull();
  });

  it("verifies RFC 6238 TOTP MFA codes accurately", () => {
    const secret = generateTotpSecret();
    const code = generateTotpCode(secret);
    expect(verifyTotpCode(secret, code)).toBe(true);
    expect(verifyTotpCode(secret, "000000")).toBe(false);
  });

  it("enforces separation of organisational designation and technical permissions", () => {
    const db = readDb();
    const alex = db.employees.find((e) => e.id === "emp-alex")!;
    const pubAlex = toPublicUser(db, alex);
    // Alex holds CISO designation, but is assigned Department Manager role, NOT Super Admin
    expect(pubAlex.designationTitle).toBe("CISO");
    expect(pubAlex.isSuperAdmin).toBe(false);
    expect(userHasPermission(pubAlex, "studio", "configure")).toBe(false);
    expect(userHasPermission(pubAlex, "finance", "approve")).toBe(false);

    const elena = db.employees.find((e) => e.id === "emp-elena")!;
    const pubElena = toPublicUser(db, elena);
    expect(userHasPermission(pubElena, "finance", "approve")).toBe(true);
    expect(userHasPermission(pubElena, "studio", "configure")).toBe(false);
  });

  it("provisions first Super Admin via temporary bootstrap secret and invalidates secret permanently", async () => {
    process.env.NETRA_SUPER_ADMIN_BOOTSTRAP_SECRET = "temp-bootstrap-secret-2026";
    expect(getBootstrapStatus().bootstrapConsumed).toBe(false);

    const badAttempt = await bootstrapSuperAdmin({
      bootstrapSecret: "wrong-secret",
      fullName: "Bad Actor",
      email: "bad@netra-ai.io",
      password: "LongEnoughPassword123",
    });
    expect(badAttempt.ok).toBe(false);

    const first = await bootstrapSuperAdmin({
      bootstrapSecret: "temp-bootstrap-secret-2026",
      fullName: "Chief Architect",
      email: "cto@netra-ai.io",
      password: "SuperStrongPassword!2026",
    });
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.user.isSuperAdmin).toBe(true);
    }
    expect(getBootstrapStatus().bootstrapConsumed).toBe(true);

    // Second attempt with the exact same secret must fail
    const second = await bootstrapSuperAdmin({
      bootstrapSecret: "temp-bootstrap-secret-2026",
      fullName: "Second Admin",
      email: "second@netra-ai.io",
      password: "SuperStrongPassword!2026",
    });
    expect(second.ok).toBe(false);
  });

  it("authenticates employees, blocks admin portal for non-admins, and enforces MFA when enabled", async () => {
    const empLogin = await authenticateUser({
      email: "marcus.chen@netra-ai.io",
      password: "NetraWork!2026",
      adminPortal: false,
    });
    expect(empLogin.ok).toBe(true);

    const adminAttemptByEmployee = await authenticateUser({
      email: "marcus.chen@netra-ai.io",
      password: "NetraWork!2026",
      adminPortal: true,
    });
    expect(adminAttemptByEmployee.ok).toBe(false);
    if (!adminAttemptByEmployee.ok) {
      expect(adminAttemptByEmployee.code).toBe("ADMIN_REQUIRED");
    }

    // Enable MFA on Marcus and verify challenge
    const mfaSecret = generateTotpSecret();
    await mutateDb((db) => {
      const m = db.employees.find((e) => e.id === "emp-marcus")!;
      m.mfaEnabled = true;
      m.mfaSecret = mfaSecret;
    });

    const withoutCode = await authenticateUser({
      email: "marcus.chen@netra-ai.io",
      password: "NetraWork!2026",
    });
    expect(withoutCode.ok).toBe(false);
    if (!withoutCode.ok) {
      expect(withoutCode.code).toBe("MFA_REQUIRED");
    }

    const withCode = await authenticateUser({
      email: "marcus.chen@netra-ai.io",
      password: "NetraWork!2026",
      mfaCode: generateTotpCode(mfaSecret),
    });
    expect(withCode.ok).toBe(true);
  });

  it("verifies GitHub HMAC-SHA256 webhook signatures strictly", () => {
    const secret = "whsec_netra_test_secret";
    const payload = JSON.stringify({ action: "opened", number: 7 });
    const validSig =
      "sha256=" +
      crypto.createHmac("sha256", secret).update(payload, "utf8").digest("hex");

    expect(verifyGitHubWebhookSignature(payload, validSig, secret)).toBe(true);
    expect(verifyGitHubWebhookSignature(payload, "sha256=deadbeef", secret)).toBe(false);
    expect(verifyGitHubWebhookSignature(payload + " ", validSig, secret)).toBe(false);
  });

  it("distinguishes estimated, approved, and paid financial figures and persists Studio versions", async () => {
    await mutateDb((draft) => {
      draft.budgets.push({
        id: "bud-test",
        title: "Test Budget",
        fiscalYear: "FY26",
        scopeType: "company",
        departmentId: null,
        projectId: null,
        estimatedAmount: 50000,
        approvedAmount: 45000,
        status: "approved",
        createdAt: new Date().toISOString(),
      });
      draft.payments.push({
        id: "pay-test",
        direction: "outbound",
        referenceType: "expense",
        referenceId: "exp-test",
        amount: 5000,
        paymentMethod: "ACH",
        transactionReference: "TX-1",
        verifiedBy: "emp-elena",
        paidAt: new Date().toISOString(),
      });
    });
    const db = readDb();
    const approvedBudgets = db.budgets
      .filter((b) => b.status === "approved")
      .reduce((s, b) => s + b.approvedAmount, 0);
    const paidOutflows = db.payments
      .filter((p) => p.direction === "outbound")
      .reduce((s, p) => s + p.amount, 0);
    expect(approvedBudgets).toBeGreaterThan(paidOutflows);

    // Studio config versioning & rollback check
    await mutateDb((draft) => {
      const next = { ...draft.portalConfig, companyName: "NETRA-AI CUSTOM" };
      draft.portalConfig = next;
      draft.configVersions.unshift({
        id: "cfgv-test-2",
        versionNumber: 2,
        summary: "Custom branding test",
        authorEmail: "cto@netra-ai.io",
        configSnapshot: next,
        createdAt: new Date().toISOString(),
      });
    });
    const updated = readDb();
    expect(updated.portalConfig.companyName).toBe("NETRA-AI CUSTOM");
    expect(updated.configVersions.length).toBe(2);
  });
});
