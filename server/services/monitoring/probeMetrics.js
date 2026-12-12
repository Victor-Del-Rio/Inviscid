export const formatProbeMetrics = ({ success, httpStatus, responseTimeMs }) =>
  [
    `probe_success ${success ? 1 : 0}`,
    `probe_http_status_code ${httpStatus ?? 0}`,
    ...(responseTimeMs === null
      ? []
      : [`probe_duration_seconds ${responseTimeMs / 1000}`]),
    "",
  ].join("\n");
