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
  it("accepts complete details", () => {
    expect(validateDetails(valid)).toEqual({});
  });

  it("reads Indian mobile numbers with or without a prefix", () => {
    expect(normalisePhone("+91 98765-43210")).toBe("9876543210");
    expect(normalisePhone("09876543210")).toBe("9876543210");
    expect(normalisePhone("12345 67890")).toBeNull();
    expect(normalisePhone("98765")).toBeNull();
  });

  it("rejects weak or mismatched passwords", () => {
    const errors = validateDetails({ ...valid, password: "short", confirmPassword: "other" });
    expect(errors.password).toBeDefined();
    expect(errors.confirmPassword).toBe("The passwords don't match.");
  });

  it("masks the email it shows", () => {
    expect(maskEmail("asha@example.com")).toBe("as••@example.com");
  });
});
