import { auth } from '../config/firebase.js';

export async function requireAuth(req, res, next) {
    const sessionCookie = req.cookies.session || '';

    let decodedClaims;
    try {
        decodedClaims = await auth.verifySessionCookie(sessionCookie, true);
    } catch (e) {
        return res.status(401).json({ error: 'Not signed in' });
    }
    req.user = { uid: decodedClaims.uid, email: decodedClaims.email };
    return next();
};