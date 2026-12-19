import { describe, expect, it } from "vitest";
import { emptyDetails, maskEmail, normalisePhone, validateDetails, type SignUpDetails } from "./signup-rules";

const valid: SignUpDetails = {
  ...emptyDetails,
  fullName: "Asha Rao",
  email: "asha@example.com",
  phone: "98765 43210",
  password: "Dustfree2026",
  confirmPassword: "Dustfree2026",
};

describe("sign-up rules", () => {
  it("accepts complete resident details", () => {
    expect(validateDetails("civilian", valid)).toEqual({});
  });

  it("reads Indian mobile numbers with or without a prefix", () => {
    expect(normalisePhone("+91 98765-43210")).toBe("9876543210");
    expect(normalisePhone("09876543210")).toBe("9876543210");
    expect(normalisePhone("12345 67890")).toBeNull();
    expect(normalisePhone("98765")).toBeNull();
  });

  it("rejects weak or mismatched passwords", () => {
    const errors = validateDetails("civilian", { ...valid, password: "short", confirmPassword: "other" });
    expect(errors.password).toBeDefined();
    expect(errors.confirmPassword).toBe("The passwords don't match.");
  });

  it("asks GHMC staff for an employee ID and partners for an organisation", () => {
    expect(validateDetails("ghmc", valid).employeeId).toBeDefined();
    expect(validateDetails("ghmc", { ...valid, employeeId: "GHMC-1042" })).toEqual({});
    expect(validateDetails("partner", valid).organisation).toBeDefined();
    expect(validateDetails("civilian", valid).organisation).toBeUndefined();
  });

  it("masks the email it shows", () => {
    expect(maskEmail("asha@example.com")).toBe("as••@example.com");
  });
});
