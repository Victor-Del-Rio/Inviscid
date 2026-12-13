import validator from 'validator';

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

export const isValidOrgName = (
    orgName
) => {
    if (!orgName || typeof orgName !== "string" || !orgName.trim() || orgName.trim().length > 50 || !validator.isAlphanumeric(orgName.trim(), 'en-US', { ignore: " -_'&." })) {
        return false;
    }
    return true;
}