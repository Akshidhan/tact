import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RoutineBuilderView } from "@/features/routines/components/routine-builder-view";
import type { Exercise } from "@/types/database";

const mockPush = vi.fn();
const mockUpsertRoutineAsync = vi.fn();

const MOCK_EXERCISES: Exercise[] = [
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    user_id: "u-1",
    user_machine_id: null,
    name: "Incline Dumbbell Press",
    muscle_group: "Chest",
    notes: null,
    photo_url: null,
    timer_mode: "none",
    default_rest_sec: 120,
    created_at: "2026-12-29T00:00:00Z",
    updated_at: "2026-12-29T00:00:00Z",
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    user_id: "u-1",
    user_machine_id: null,
    name: "Weighted Plank",
    muscle_group: "Core",
    notes: null,
    photo_url: null,
    timer_mode: "countdown",
    default_rest_sec: 60,
    created_at: "2026-12-29T00:00:00Z",
    updated_at: "2026-12-29T00:00:00Z",
  },
];

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock("@/lib/queries/routines", () => ({
  useRoutineWithExercises: () => ({
    data: null,
    isPending: false,
    isError: false,
  }),
  useExercises: () => ({ data: MOCK_EXERCISES, isPending: false }),
  useUpsertRoutine: () => ({
    mutateAsync: mockUpsertRoutineAsync,
    isPending: false,
  }),
  useUpsertExercise: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
}));

vi.mock("@/lib/queries/machines", () => ({
  useUserMachines: () => ({ data: [] }),
  useMachineTemplates: () => ({ data: [] }),
}));

vi.mock("@/lib/queries/profile", () => ({
  useProfile: () => ({ data: { default_rest: 90 } }),
  useSubscription: () => ({
    data: {
      status: "active",
      trial_ends_at: "2099-01-01T00:00:00Z",
    },
  }),
}));

describe("RoutineBuilderView", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockUpsertRoutineAsync.mockReset().mockResolvedValue({
      id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      name: "Upper Push",
    });
  });

  it("adds exercises, reorders them, selects scheduled weekdays, and saves routine", async () => {
    const user = userEvent.setup();
    render(<RoutineBuilderView />);

    await user.type(screen.getByLabelText("Routine name"), "Upper Push");
    await user.click(screen.getByLabelText("Monday"));
    await user.click(screen.getByLabelText("Thursday"));

    await user.click(screen.getByRole("button", { name: /^add exercise$/i }));
    await user.click(
      screen.getByRole("button", { name: /incline dumbbell press/i }),
    );

    await user.click(screen.getByRole("button", { name: /^add exercise$/i }));
    await user.click(screen.getByRole("button", { name: /weighted plank/i }));

    // Move Weighted Plank above Incline Dumbbell Press
    await user.click(
      screen.getByRole("button", { name: /move weighted plank up/i }),
    );

    await user.click(screen.getByRole("button", { name: /create routine/i }));

    await waitFor(() => {
      expect(mockUpsertRoutineAsync).toHaveBeenCalledWith({
        routine: {
          id: undefined,
          name: "Upper Push",
          description: null,
          scheduled_days: [1, 4],
          is_archived: false,
        },
        exercises: [
          {
            exercise_id: MOCK_EXERCISES[1].id,
            sort_order: 0,
            target_sets: 3,
            target_reps: "1",
            duration_sec: 60,
          },
          {
            exercise_id: MOCK_EXERCISES[0].id,
            sort_order: 1,
            target_sets: 3,
            target_reps: "8-12",
            duration_sec: null,
          },
        ],
      });
    });

    expect(mockPush).toHaveBeenCalledWith("/routines");
  });
});
