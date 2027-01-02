import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MachinesView } from "@/features/machines/components/machines-view";
import type { MachineTemplate, Subscription, UserMachine } from "@/types/database";

const mockUpsertMutateAsync = vi.fn();
const mockDeleteMutateAsync = vi.fn();

const MOCK_TEMPLATE: MachineTemplate = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "lat-pulldown",
  name: "Lat Pulldown",
  category: "back",
  default_settings: {
    attributes: [
      { key: "seat_height", label: "Seat Height", type: "number", default: "" },
      { key: "attachment", label: "Attachment", type: "text", default: "Wide Bar" },
    ],
  },
  is_active: true,
  created_at: "2026-12-29T00:00:00Z",
  updated_at: "2026-12-29T00:00:00Z",
};

let mockMachines: UserMachine[] = [];
let mockSubscription: Subscription = {
  id: "sub-1",
  user_id: "u-1",
  plan_type: null,
  status: "trialing",
  trial_ends_at: "2099-01-01T00:00:00Z",
  current_period_end: null,
  provider: "creem",
  provider_customer_id: null,
  provider_sub_id: null,
  created_at: "2026-12-29T00:00:00Z",
  updated_at: "2026-12-29T00:00:00Z",
};

vi.mock("@/lib/queries/machines", () => ({
  useUserMachines: () => ({ data: mockMachines, isPending: false }),
  useMachineTemplates: () => ({ data: [MOCK_TEMPLATE], isPending: false }),
  useUpsertUserMachine: () => ({
    mutateAsync: mockUpsertMutateAsync,
    isPending: false,
  }),
  useDeleteUserMachine: () => ({
    mutateAsync: mockDeleteMutateAsync,
    isPending: false,
  }),
}));

vi.mock("@/lib/queries/profile", () => ({
  useSubscription: () => ({ data: mockSubscription }),
}));

describe("MachinesView", () => {
  beforeEach(() => {
    mockMachines = [];
    mockSubscription = {
      ...mockSubscription,
      status: "trialing",
      trial_ends_at: "2099-01-01T00:00:00Z",
    };
    mockUpsertMutateAsync.mockReset().mockResolvedValue({
      id: "22222222-2222-4222-8222-222222222222",
      custom_name: "Lat Pulldown",
    });
    mockDeleteMutateAsync.mockReset().mockResolvedValue(undefined);
  });

  it("instantiates a template with custom JSONB attributes and saves it", async () => {
    const user = userEvent.setup();
    render(<MachinesView />);

    await user.click(screen.getByRole("button", { name: /browse templates/i }));
    await user.click(screen.getByRole("button", { name: /lat pulldown/i }));

    await user.type(screen.getByLabelText("Seat Height"), "4");
    await user.click(screen.getByRole("button", { name: /add attribute/i }));
    await user.type(screen.getByLabelText("Custom attribute 1 label"), "Grip Marker");
    await user.type(screen.getByLabelText("Custom attribute 1 value"), "2nd ring");

    await user.click(screen.getByRole("button", { name: /save machine/i }));

    await waitFor(() => {
      expect(mockUpsertMutateAsync).toHaveBeenCalledWith({
        id: undefined,
        template_id: MOCK_TEMPLATE.id,
        custom_name: "Lat Pulldown",
        settings: {
          seat_height: 4,
          attachment: "Wide Bar",
          custom_attributes: [
            { key: "grip_marker", label: "Grip Marker", value: "2nd ring" },
          ],
        },
        notes: null,
      });
    });
  });

  it("enforces read-only mode when trial has expired while still showing saved pins", () => {
    mockSubscription = {
      ...mockSubscription,
      status: "trialing",
      trial_ends_at: "2020-01-01T00:00:00Z",
    };
    mockMachines = [
      {
        id: "22222222-2222-4222-8222-222222222222",
        user_id: "u-1",
        template_id: MOCK_TEMPLATE.id,
        custom_name: "Gym Lat Pulldown",
        settings: { seat_height: 5 },
        notes: null,
        photo_url: null,
        created_at: "2026-12-29T00:00:00Z",
        updated_at: "2026-12-29T00:00:00Z",
      },
    ];

    render(<MachinesView />);

    expect(screen.getByRole("status")).toHaveTextContent(/read-only mode/i);
    expect(screen.getByText("Gym Lat Pulldown")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /add machine/i })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /edit gym lat pulldown/i }),
    ).toBeDisabled();
  });
});
