import { randomUUID } from "node:crypto";
import { createIncidentState } from "./incidentPolicy.js";
import { evaluateIncidentObservation } from "./incidentEvaluator.js";
import { withIncidentDatabase } from "./incidentStore.js";
import { queueIncidentNotification } from "./notificationQueue.js";

let pendingProcessing = Promise.resolve();

const finishPendingTransition = async (db, document) => {
  const transition = document.pendingTransition;

  if (!transition) return;

  const incidents = db.collection("incidents");

  if (transition.type === "open") {
    await incidents.updateOne(
      { _id: transition.incidentId },
      {
        $setOnInsert: {
          monitorId: document.monitorId,
          region: document.region,
          target: document.lastTarget ?? null,
          status: "open",
          startedAt: new Date(transition.startedAt),
          confirmedAt: new Date(transition.confirmedAt),
          recoveredAt: null,
          resolvedAt: null,
          durationMs: null,
        },
      },
      { upsert: true },
    );
  } else if (transition.type === "resolve") {
    const incident = await incidents.findOne({
      _id: transition.incidentId,
    });

    if (!incident) {
      throw new Error("Cannot resolve a missing incident");
    }

    const recoveredAt = new Date(transition.recoveredAt);
    const durationMs = recoveredAt.getTime() - incident.startedAt.getTime();

    if (durationMs < 0) {
      throw new Error("Recovery cannot precede incident start");
    }

    await incidents.updateOne(
      { _id: transition.incidentId, status: "open" },
      {
        $set: {
          status: "resolved",
          recoveredAt,
          resolvedAt: new Date(transition.confirmedAt),
          durationMs,
        },
      },
    );
  } else {
    throw new Error("Unknown pending incident transition");
  }

  await queueIncidentNotification(db, {
    incidentId: transition.incidentId,
    monitorId: document.monitorId,
    type: transition.type,
  });

  await db
    .collection("incidentStates")
    .updateOne({ _id: document._id }, { $set: { pendingTransition: null } });
};

export const processIncidentObservation = (monitorId, observation) => {
  const initialState = createIncidentState(monitorId);

  const operation = pendingProcessing.then(() =>
    withIncidentDatabase(async (db) => {
      const states = db.collection("incidentStates");

      let document = await states.findOne({ _id: monitorId });

      if (document?.pendingTransition) {
        await finishPendingTransition(db, document);
        document = await states.findOne({ _id: monitorId });
      }

      const state = document
        ? {
            monitorId: document.monitorId,
            region: document.region,
            lastTarget: document.lastTarget ?? null,
            lastProcessedAt: document.lastProcessedAt,
            consecutiveFailures: document.consecutiveFailures,
            consecutiveSuccesses: document.consecutiveSuccesses,
            failureStartedAt: document.failureStartedAt,
            recoveryStartedAt: document.recoveryStartedAt,
            activeIncidentId: document.activeIncidentId,
          }
        : initialState;

      const result = evaluateIncidentObservation(state, observation);

      let transition = result.transition;

      if (transition?.type === "open") {
        transition = {
          ...transition,
          incidentId: randomUUID(),
        };

        result.state.activeIncidentId = transition.incidentId;
      }

      const nextDocument = {
        _id: monitorId,
        ...result.state,
        pendingTransition: transition,
      };

      await states.replaceOne({ _id: monitorId }, nextDocument, {
        upsert: true,
      });

      await finishPendingTransition(db, nextDocument);

      return {
        state: result.state,
        transition,
      };
    }),
  );

  pendingProcessing = operation.catch(() => {});

  return operation;
};

export const recoverPendingIncidents = () => {
  const operation = pendingProcessing.then(() =>
    withIncidentDatabase(async (db) => {
      const documents = await db
        .collection("incidentStates")
        .find({ pendingTransition: { $exists: true, $ne: null } })
        .toArray();

      let recoveredTransitions = 0;
      const errors = [];

      for (const document of documents) {
        try {
          await finishPendingTransition(db, document);
          recoveredTransitions += 1;
        } catch (error) {
          errors.push({
            monitorId: document.monitorId,
            message: error.message,
          });
        }
      }

      return { recoveredTransitions, errors };
    }),
  );

  pendingProcessing = operation.catch(() => {});
  return operation;
};
