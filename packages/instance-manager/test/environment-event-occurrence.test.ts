import { expect } from "chai";

import {
  isEnvironmentalEventOccurrence,
  type EnvironmentalEventOccurrence,
} from "@sanctuary/environment-models";

describe("isEnvironmentalEventOccurrence", () => {
  const validOccurrence: EnvironmentalEventOccurrence = {
    id: "occurrence-1",
    type: "storm-started",
    occurredAtSimulatedTimeSeconds: 120,
    phenomenonId: "storm-1",
    data: {
      intensity: "moderate",
    },
  };

  describe("valid occurrences", () => {
    it("accepts a valid occurrence", () => {
      expect(isEnvironmentalEventOccurrence(validOccurrence)).to.equal(true);
    });

    it("accepts an occurrence without a phenomenon ID", () => {
      const occurrence = {
        ...validOccurrence,
        phenomenonId: undefined,
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(true);
    });

    it("accepts an occurrence with no phenomenon ID property", () => {
      const occurrence: EnvironmentalEventOccurrence = {
        id: validOccurrence.id,
        type: validOccurrence.type,
        occurredAtSimulatedTimeSeconds:
          validOccurrence.occurredAtSimulatedTimeSeconds,
        data: validOccurrence.data,
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(true);
    });

    it("accepts an empty data object", () => {
      const occurrence = {
        ...validOccurrence,
        data: {},
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(true);
    });

    it("accepts fractional simulated occurrence times", () => {
      const occurrence = {
        ...validOccurrence,
        occurredAtSimulatedTimeSeconds: 120.75,
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(true);
    });

    it("accepts an occurrence at simulated time zero", () => {
      const occurrence = {
        ...validOccurrence,
        occurredAtSimulatedTimeSeconds: 0,
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(true);
    });

    it("accepts additional occurrence properties", () => {
      const occurrence = {
        ...validOccurrence,
        source: "simulation",
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(true);
    });
  });

  describe("invalid occurrences", () => {
    it("rejects null", () => {
      expect(isEnvironmentalEventOccurrence(null)).to.equal(false);
    });

    it("rejects arrays", () => {
      expect(isEnvironmentalEventOccurrence([])).to.equal(false);
    });

    it("rejects primitive values", () => {
      expect(isEnvironmentalEventOccurrence("occurrence")).to.equal(false);
      expect(isEnvironmentalEventOccurrence(42)).to.equal(false);
    });

    it("rejects an empty ID", () => {
      const occurrence = {
        ...validOccurrence,
        id: "",
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(false);
    });

    it("rejects a whitespace-only ID", () => {
      const occurrence = {
        ...validOccurrence,
        id: "   ",
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(false);
    });

    it("rejects an empty type", () => {
      const occurrence = {
        ...validOccurrence,
        type: "",
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(false);
    });

    it("rejects a whitespace-only type", () => {
      const occurrence = {
        ...validOccurrence,
        type: "   ",
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(false);
    });

    for (const time of [-1, NaN, Infinity, -Infinity]) {
      it(`rejects invalid simulated occurrence time: ${String(time)}`, () => {
        const occurrence = {
          ...validOccurrence,
          occurredAtSimulatedTimeSeconds: time,
        };

        expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(false);
      });
    }

    it("rejects an empty phenomenon ID", () => {
      const occurrence = {
        ...validOccurrence,
        phenomenonId: "",
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(false);
    });

    it("rejects a whitespace-only phenomenon ID", () => {
      const occurrence = {
        ...validOccurrence,
        phenomenonId: "   ",
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(false);
    });

    it("rejects a null phenomenon ID", () => {
      const occurrence = {
        ...validOccurrence,
        phenomenonId: null,
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(false);
    });

    it("rejects missing data", () => {
      const occurrence = {
        id: validOccurrence.id,
        type: validOccurrence.type,
        occurredAtSimulatedTimeSeconds:
          validOccurrence.occurredAtSimulatedTimeSeconds,
        phenomenonId: validOccurrence.phenomenonId,
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(false);
    });

    it("rejects null data", () => {
      const occurrence = {
        ...validOccurrence,
        data: null,
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(false);
    });

    it("rejects array data", () => {
      const occurrence = {
        ...validOccurrence,
        data: [],
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(false);
    });

    it("rejects primitive data", () => {
      const occurrence = {
        ...validOccurrence,
        data: "storm",
      };

      expect(isEnvironmentalEventOccurrence(occurrence)).to.equal(false);
    });
  });
});
