/*

JUST FOR REFERENCE, NOT TO BE INCLUDED IN THE SUBMISSION

Users
{
    _id: ObjectId,
    firebaseUid: String,
    email: String,
    name: String,
    monitors: [ObjectId],
    organizations: [{orgId: ObjectId, role: String}],
    createdAt: ISODate,
}

Organizations
{
    _id: ObjectId,
    name: String,
    ownerId: ObjectId,
    members: [{userId: ObjectId, role: String, joinedAt: ISODate}],
    notificationConfig: {email: Boolean, emailAddresses: [String], slackWebhookUrl: String, discordWebhookUrl: String},
    isPublic: Boolean,
    createdAt: ISODate,
}

Monitors
{
    _id: ObjectId,
    url: String,
    name: String,
    ownerType: String (user or organization),
    ownerId: ObjectId,
    checkInterval: Number (seconds),
    regions: [String],
    notifyDown: Boolean,
    isPaused: Boolean,
    latestStatus: {
        isDown: Boolean,
        statusCode: Number (HTTP response from url),
        responseTime: Number (ms),
        lastChecked: ISODate,
    },
    createdAt: ISODate,
}

Logs
{
    _id: ObjectId,
    monitorId: ObjectId,
    region: String,
    isDown: Boolean,
    statusCode: Number (HTTP response from url),
    responseTime: Number (ms),
    errorMsg: String,
    lastChecked: ISODate,
}

Incidents
{
    _id: ObjectId,
    monitorId: ObjectId,
    orgId: ObjectId,
    status: String,
    openedAt: ISODate,
    resolvedAt: ISODate,
    durationOpen: Number (seconds),
    regions: [String],
    causeCode: Number,
    notes: {userID: ObjectId, note: String, createdAt: ISODate},
}

Alerts
{
    _id: ObjectId,
    incidentId: ObjectId,
    monitorId: ObjectId,
    orgId: ObjectId,
    channel: String,
    recipient: String,
    deliveryStatus: String,
    sentAt: ISODate,
}

Reports
{
    _id: ObjectId,
    orgId: ObjectId,
    reportPeriod: {frequency: String, startDate: ISODate, endDate: ISODate},
    s3Url: String,
    generatedAt: ISODate,
}

*/
