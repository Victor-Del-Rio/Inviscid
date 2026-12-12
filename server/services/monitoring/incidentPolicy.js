export const INCIDENT_POLICY = Object.freeze({
  failuresToOpen: 3,
  successesToResolve: 2,
  maxGapSeconds: 90,
});

export const createIncidentState = (monitorId) => {
  if (typeof monitorId !== "string" || !/^[a-zA-Z0-9_-]+$/.test(monitorId)) {
    throw new Error("Invalid monitor ID");
  }

  return {
    monitorId,
    region: "local",
    lastTarget: null,
    lastProcessedAt: null,
    consecutiveFailures: 0,
    consecutiveSuccesses: 0,
    failureStartedAt: null,
    recoveryStartedAt: null,
    activeIncidentId: null,
  };
};
