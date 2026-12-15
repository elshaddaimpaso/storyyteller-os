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
});
