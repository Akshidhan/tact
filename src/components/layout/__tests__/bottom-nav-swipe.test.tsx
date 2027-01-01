import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  NavTransitionProvider,
  SwipePageViewport,
} from "@/components/layout/app-nav-transition";
import { BottomNav } from "@/components/layout/bottom-nav";

const mockPush = vi.fn();
let mockPathname = "/dashboard";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({
    push: mockPush,
  }),
}));

describe("BottomNav & SwipePageViewport", () => {
  it("moves the colored bubble and shows destination skeleton on tab click", () => {
    mockPathname = "/dashboard";
    mockPush.mockReset();

    const { container } = render(
      <NavTransitionProvider>
        <SwipePageViewport>
          <div>Today content</div>
        </SwipePageViewport>
        <BottomNav />
      </NavTransitionProvider>,
    );

    const bubbleTrack = container.querySelector(
      '[data-slot="nav-bubble-track"]',
    ) as HTMLElement;
    const bubble = container.querySelector(
      '[data-slot="nav-bubble"]',
    ) as HTMLElement;

    expect(bubbleTrack.style.transform).toContain("0%");
    expect(bubble.getAttribute("data-accent-href")).toBe("/dashboard");

    fireEvent.click(screen.getByRole("link", { name: "Machines" }));

    expect(bubbleTrack.style.transform).toContain("200%");
    expect(bubble.getAttribute("data-accent-href")).toBe("/machines");
    expect(screen.getByLabelText("Loading Machines")).toBeInTheDocument();
  });

  it("navigates between tabs on horizontal touch swipe while respecting data-no-page-swipe", () => {
    mockPathname = "/routines";
    mockPush.mockReset();

    render(
      <NavTransitionProvider>
        <SwipePageViewport>
          <div data-testid="swipe-surface">
            <div data-no-page-swipe="true" data-testid="inner-carousel">
              Carousel
            </div>
            Routines content
          </div>
        </SwipePageViewport>
        <BottomNav />
      </NavTransitionProvider>,
    );

    const innerCarousel = screen.getByTestId("inner-carousel");
    fireEvent.touchStart(innerCarousel, {
      touches: [{ clientX: 250, clientY: 100 }],
    });
    fireEvent.touchMove(innerCarousel, {
      touches: [{ clientX: 120, clientY: 102 }],
    });
    fireEvent.touchEnd(innerCarousel);
    expect(mockPush).not.toHaveBeenCalled();

    const surface = screen.getByTestId("swipe-surface");
    fireEvent.touchStart(surface, {
      touches: [{ clientX: 260, clientY: 120 }],
    });
    fireEvent.touchMove(surface, {
      touches: [{ clientX: 140, clientY: 124 }],
    });
    fireEvent.touchEnd(surface);

    expect(mockPush).toHaveBeenCalledWith("/machines");
  });
});
