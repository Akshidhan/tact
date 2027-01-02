import { describe, expect, it } from "vitest";
import {
  buildInitialMachineFormState,
  extractMachineSettingChips,
  formatMachineCategory,
  parseTemplateAttributes,
  serializeMachineSettings,
} from "@/features/machines/lib/machine-settings";
import type { MachineTemplate, UserMachine } from "@/types/database";

const LAT_TEMPLATE: MachineTemplate = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "lat-pulldown",
  name: "Lat Pulldown",
  category: "back",
  default_settings: {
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
  },
  is_active: true,
  created_at: "2026-12-29T00:00:00Z",
  updated_at: "2026-12-29T00:00:00Z",
};

describe("machine-settings JSONB helpers", () => {
  it("parses SRS 7.1 template default attributes", () => {
    const attrs = parseTemplateAttributes(LAT_TEMPLATE.default_settings);
    expect(attrs).toHaveLength(3);
    expect(attrs[2]).toMatchObject({
      key: "attachment",
      label: "Attachment",
      default: "Wide Bar",
    });
    expect(formatMachineCategory("free_weights")).toBe("Free Weights");
  });

  it("hydrates form state from template defaults and existing SRS 7.2 user settings", () => {
    const existing: UserMachine = {
      id: "22222222-2222-4222-8222-222222222222",
      user_id: "33333333-3333-4333-8333-333333333333",
      template_id: LAT_TEMPLATE.id,
      custom_name: "Hammer Lat Pulldown",
      settings: {
        seat_height: 4,
        thigh_pad: 2,
        attachment: "MAG Wide Grip",
        custom_attributes: [
          { key: "grip_marker", label: "Grip Marker", value: "2nd knurl ring" },
        ],
      },
      notes: "Back corner stack",
      photo_url: null,
      created_at: "2026-12-29T00:00:00Z",
      updated_at: "2026-12-29T00:00:00Z",
    };

    const form = buildInitialMachineFormState({
      template: LAT_TEMPLATE,
      existing,
    });

    expect(form.customName).toBe("Hammer Lat Pulldown");
    expect(form.templateFields.map((f) => [f.key, f.value])).toEqual([
      ["seat_height", "4"],
      ["thigh_pad", "2"],
      ["attachment", "MAG Wide Grip"],
    ]);
    expect(form.customRows).toHaveLength(1);
    expect(form.customRows[0]).toMatchObject({
      label: "Grip Marker",
      value: "2nd knurl ring",
    });
  });

  it("serializes typed values and deduplicates custom attribute keys", () => {
    const serialized = serializeMachineSettings(
      [
        { key: "seat_height", label: "Seat Height", type: "number", value: "4" },
        { key: "thigh_pad", label: "Thigh Pad", type: "number", value: "" },
        {
          key: "attachment",
          label: "Attachment",
          type: "text",
          value: "MAG Wide Grip",
        },
      ],
      [
        { id: "1", label: "Grip Marker", value: "2nd knurl ring" },
        { id: "2", label: "Grip Marker", value: "3" },
        { id: "3", label: "   ", value: "ignored" },
      ],
    );

    expect(serialized).toEqual({
      seat_height: 4,
      attachment: "MAG Wide Grip",
      custom_attributes: [
        { key: "grip_marker", label: "Grip Marker", value: "2nd knurl ring" },
        { key: "grip_marker_2", label: "Grip Marker", value: 3 },
      ],
    });
  });

  it("extracts ordered chips combining template labels and custom attributes", () => {
    const chips = extractMachineSettingChips(
      {
        seat_height: 4,
        attachment: "MAG Wide Grip",
        custom_attributes: [
          { key: "foot_plate", label: "Foot Plate", value: "Low" },
        ],
      },
      LAT_TEMPLATE,
    );

    expect(chips).toEqual([
      { key: "seat_height", label: "Seat Height", value: "4" },
      { key: "attachment", label: "Attachment", value: "MAG Wide Grip" },
      { key: "custom:foot_plate", label: "Foot Plate", value: "Low" },
    ]);
  });
});
