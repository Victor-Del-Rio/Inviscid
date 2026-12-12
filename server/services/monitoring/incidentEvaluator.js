import { INCIDENT_POLICY } from "./incidentPolicy.js";

export const evaluateIncidentObservation = (state, observation) => {
  const { success, checkedAt, target } = observation;

  if (success !== true && success !== false && success !== null) {
    throw new Error("Observation success must be true, false, or null");
  }

  const next = { ...state };

  const resetStreaks = () => {
    next.consecutiveFailures = 0;
    next.consecutiveSuccesses = 0;
    next.recoveryStartedAt = null;

    if (next.activeIncidentId === null) {
      next.failureStartedAt = null;
    }
  };

  if (success === null && checkedAt === null) {
    resetStreaks();
    return { state: next, transition: null };
  }

  const timestamp = typeof checkedAt === "string" ? Date.parse(checkedAt) : NaN;

  if (!Number.isFinite(timestamp)) {
    throw new Error("Observation needs a valid checkedAt timestamp");
  }

  const previousTimestamp =
    state.lastProcessedAt === null ? null : Date.parse(state.lastProcessedAt);

  if (previousTimestamp !== null && timestamp <= previousTimestamp) {
    return { state: next, transition: null };
  }

  if (
    previousTimestamp !== null &&
    timestamp - previousTimestamp > INCIDENT_POLICY.maxGapSeconds * 1000
  ) {
    resetStreaks();
  }

  const sampleTime = new Date(timestamp).toISOString();
  next.lastProcessedAt = sampleTime;

  if (target !== undefined) {
    if (typeof target !== "string" || target.length === 0) {
      throw new Error("Observation target must be a nonempty string");
    }

    if (next.lastTarget !== target) {
      resetStreaks();
    }

    next.lastTarget = target;
  }

  if (success === null) {
    resetStreaks();
    return { state: next, transition: null };
  }

  if (success === false) {
    next.consecutiveSuccesses = 0;
    next.recoveryStartedAt = null;

    if (next.activeIncidentId !== null) {
      return { state: next, transition: null };
    }

    next.consecutiveFailures += 1;
    next.failureStartedAt ??= sampleTime;

    if (next.consecutiveFailures >= INCIDENT_POLICY.failuresToOpen) {
      return {
        state: next,
        transition: {
          type: "open",
          startedAt: next.failureStartedAt,
          confirmedAt: sampleTime,
        },
      };
    }

    return { state: next, transition: null };
  }

  next.consecutiveFailures = 0;

  if (next.activeIncidentId === null) {
    next.failureStartedAt = null;
    next.consecutiveSuccesses = 0;
    next.recoveryStartedAt = null;

    return { state: next, transition: null };
  }

  next.consecutiveSuccesses += 1;
  next.recoveryStartedAt ??= sampleTime;

  if (next.consecutiveSuccesses >= INCIDENT_POLICY.successesToResolve) {
    const transition = {
      type: "resolve",
      incidentId: next.activeIncidentId,
      recoveredAt: next.recoveryStartedAt,
      confirmedAt: sampleTime,
    };

    next.activeIncidentId = null;
    next.failureStartedAt = null;
    next.recoveryStartedAt = null;
    next.consecutiveFailures = 0;
    next.consecutiveSuccesses = 0;

    return { state: next, transition };
  }

  return { state: next, transition: null };
};
