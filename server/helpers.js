export const sendResult = (
    res,
    returnObject,
    goodStatus
) => {
    if (returnObject.error) {
        return res.status(returnObject.status ?? 500).json({ error: returnObject.error });
    }
    return res.status(goodStatus).json(returnObject.data);
};