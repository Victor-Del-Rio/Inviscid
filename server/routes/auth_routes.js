import {Router} from 'express';
const router = Router();
// import * as help from '../helpers.js';
import { auth } from '../config/firebase.js';
import { requireAuth } from '../middleware/auth.js';
import * as orgData from '../data/organizations.js';

const expiresIn = 60*60*24*7*1000;

const options = {
    maxAge: expiresIn,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/'
};


router.route('/session').post(async (req, res) => {
    const idToken = req.body?.idToken?.toString();
    if (!idToken) {
        return res.status(400).json({ error: "ID token is required."});
    }

    let decodedIdToken;
    try {
        decodedIdToken = await auth.verifyIdToken(idToken);
    } catch (e) {
        console.error("Firebase token verification failed:", e.code, e.message);
        return res.status(401).json({ error: 'Token is either invalid or expired' });
    }

    if (!(new Date().getTime() / 1000 - decodedIdToken.auth_time < 5 * 60)) {
        return res.status(401).json({ error: 'Recent sign-in required' });
    }

    // // Runs on every sign in, but data function has to check if the user
    // // has a personal org. If they do, don't do anything, but if they don't create one.
    const gpo = await orgData.guaranteePersonalOrg(decodedIdToken.uid, decodedIdToken.email);
    if (gpo.error) {
        return res.status(gpo.status ?? 500).json({error: gpo.error});
    }

    const sessionCookie = await auth.createSessionCookie(idToken, {expiresIn});

    res.cookie('session', sessionCookie, options);
    return res.status(200).json({ status: 'success' });
});

router.get('/me', requireAuth, async (req, res) => {
    return res.status(200).json({ user: req.user });
});

router.route('/logout').post(async (req, res) => {
    res.clearCookie('session', options);
    return res.status(200).json({ message: 'Logged out' });
}); 

export default router;