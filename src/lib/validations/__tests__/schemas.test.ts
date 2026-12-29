import { describe, expect, it } from "vitest";
import {
  createBodyMetricSchema,
  getForgeTier,
  isSubscriptionActive,
  machineTemplateDefaultSettingsSchema,
  upsertRoutineSchema,
  upsertUserMachineSchema,
  userMachineSettingsSchema,
} from "@/lib/validations";

describe("SRS 7.1 & 7.2 Machine JSONB schemas", () => {
  it("validates predefined template attributes blueprint", () => {
    const blueprint = {
      attributes: [
        { key: "seat_height", label: "Seat Height", type: "number", default: "" },
        { key: "thigh_pad", label: "Thigh Pad", type: "number", default: "" },
        {
          key: "attachment",
          label: "Attachment",
          type: "text",
          default: "Wide Bar",
        },
      ],
    };

    const parsed = machineTemplateDefaultSettingsSchema.parse(blueprint);
    expect(parsed.attributes).toHaveLength(3);
  });

  it("validates saved machine values and custom attributes", () => {
    const settings = {
      seat_height: 4,
      thigh_pad: 2,
      attachment: "MAG Wide Grip",
      custom_attributes: [
        { key: "grip_marker", label: "Grip Marker", value: "2nd knurl ring" },
        { key: "foot_plate", label: "Foot Plate", value: "Low" },
      ],
    };

    const parsed = userMachineSettingsSchema.parse(settings);
    expect(parsed.seat_height).toBe(4);
    expect(parsed.custom_attributes).toHaveLength(2);
  });

  it("rejects empty machine custom_name", () => {
    const result = upsertUserMachineSchema.safeParse({
      custom_name: "   ",
      settings: {},
    });
    expect(result.success).toBe(false);
  });
});

describe("Routine & body metrics schemas", () => {
  it("deduplicates and sorts ISO weekdays", () => {
    const parsed = upsertRoutineSchema.parse({
      name: "Upper Push",
      scheduled_days: [4, 1, 4, 2],
    });
    expect(parsed.scheduled_days).toEqual([1, 2, 4]);
  });

  it("rejects weekdays outside 1..7", () => {
    const result = upsertRoutineSchema.safeParse({
      name: "Invalid",
      scheduled_days: [0, 8],
    });
    expect(result.success).toBe(false);
  });

  it("requires at least height or weight on body_metrics", () => {
    expect(createBodyMetricSchema.safeParse({}).success).toBe(false);
    expect(createBodyMetricSchema.safeParse({ weight_kg: 76.5 }).success).toBe(
      true,
    );
    expect(createBodyMetricSchema.safeParse({ height_cm: 178 }).success).toBe(
      true,
    );
  });
});

describe("Forge progression & subscription helpers", () => {
  it("maps XP to deterministic Forge levels", () => {
    expect(getForgeTier(0)).toMatchObject({ level: 1, name: "Raw Iron" });
    expect(getForgeTier(500)).toMatchObject({
      level: 2,
      name: "Tempered Steel",
    });
    expect(getForgeTier(2000)).toMatchObject({
      level: 3,
      name: "Forged Titanium",
    });
    expect(getForgeTier(5000)).toMatchObject({ level: 4, name: "Obsidian" });
  });

  it("evaluates active subscriptions and non-expired trials", () => {
    const now = new Date("2026-12-29T12:00:00Z");

    expect(
      isSubscriptionActive(
        { status: "active", trial_ends_at: "2026-12-01T00:00:00Z" },
        now,
      ),
    ).toBe(true);
    expect(
      isSubscriptionActive(
        { status: "trialing", trial_ends_at: "2027-01-05T00:00:00Z" },
        now,
      ),
    ).toBe(true);
    expect(
      isSubscriptionActive(
        { status: "trialing", trial_ends_at: "2026-12-20T00:00:00Z" },
        now,
      ),
    ).toBe(false);
    expect(
      isSubscriptionActive(
        { status: "expired", trial_ends_at: "2027-01-05T00:00:00Z" },
        now,
      ),
    ).toBe(false);
  });
});
