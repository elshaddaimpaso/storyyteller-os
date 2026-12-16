import { describe, expect, it } from "vitest";
import {
  mergeAppearanceState,
  useAppearance,
} from "../src/stores/appearance";

describe("appearance persistence", () => {
  it("defaults widget colors when old or malformed saved data omits them", () => {
    const currentState = useAppearance.getState();

    expect(mergeAppearanceState({}, currentState).widgetColors).toEqual({});
    expect(
      mergeAppearanceState({ widgetColors: null }, currentState).widgetColors
    ).toEqual({});
  });

  it("preserves valid saved widget colors and drops invalid values", () => {
    const currentState = useAppearance.getState();

    expect(
      mergeAppearanceState(
        {
          widgetColors: {
            "tasks-completed": "#112233",
            "focus-timer": "invalid",
          },
        },
        currentState
      ).widgetColors
    ).toEqual({ "tasks-completed": "#112233" });
  });

  it("defaults missing widget visibility and order arrays", () => {
    const currentState = useAppearance.getState();
    const merged = mergeAppearanceState(
      { hiddenWidgetIds: null, widgetOrder: null },
      currentState
    );

    expect(merged.hiddenWidgetIds).toEqual([]);
    expect(merged.widgetOrder).toEqual(
      currentState.widgetOrder
    );
  });

  it("normalizes malformed and partial widget order data", () => {
    const currentState = useAppearance.getState();
    const merged = mergeAppearanceState(
      { hiddenWidgetIds: "tasks-completed", widgetOrder: ["schedule", "invalid"] },
      currentState
    );

    expect(merged.hiddenWidgetIds).toEqual([]);
    expect(merged.widgetOrder[0]).toBe("schedule");
    expect(merged.widgetOrder).toHaveLength(currentState.widgetOrder.length);
  });
});
