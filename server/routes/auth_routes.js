import {Router} from 'express';
const router = Router();
import { auth } from '../config/firebase.js';
import { requireAuth } from '../middleware/auth.js';
import * as orgData from '../data/organizations.js';
import * as userData from '../data/users.js';
import * as helper from '../utils/helpers.js';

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

    try {
        const existingUser = await userData.getUserById(decodedIdToken.uid);
        if (existingUser.status === 404) {
            const firebaseUser = await auth.getUser(decodedIdToken.uid);
            const name = helper.isValidName(firebaseUser.displayName) ? firebaseUser.displayName : 'User';
            const createUser = await userData.createUser(decodedIdToken.uid, decodedIdToken.email, name);
            if (createUser.error) {
                console.error('Could not create user:', createUser.error);
            }
        }
    } catch (e) {
        console.error('Could not create user:', e);
    }

    const sessionCookie = await auth.createSessionCookie(idToken, {expiresIn});

    res.cookie('session', sessionCookie, options);
    return res.status(200).json({ status: 'success' });
});

router
    .route('/me')
    .get(requireAuth, async (req, res) => {
        const getUser = await userData.getUserById(req.user.uid);
        const returnObj = {
            user: req.user
        };

        if (getUser.error) {
            console.error("Could not fetch the user:", getUser.error);
        } else if (getUser.data) {
            returnObj['name'] = getUser.data.name;
            returnObj['createdAt'] = getUser.data.createdAt;
        }
        return res.status(200).json(returnObj);
    })
    .patch(requireAuth, async (req, res) => {
        let name = req.body?.name;
        if (!helper.isValidName(name)) {
            return res.status(400).json({ error: "Name supplied must be 1-50 characters in length and can only contain letters, numbers, spaces, and the following special character symbols: -_'&." });
        }
        name = name.trim();

        const updateUser = await userData.updateUser(req.user.uid, { name });
        if (!updateUser.error) {
            await auth.updateUser(req.user.uid, { displayName: updateUser.data.name });
        }
        return helper.sendResult(res, updateUser, 200);
    })
    .delete(requireAuth, async (req, res) => {
        const userId = req.user.uid;

        const userOrgs = await orgData.getUserOrgs(userId);
        if (userOrgs.error) {
            return helper.sendResult(res, userOrgs, 200);
        }
        if (userOrgs.data.some((org) => !org.personal && org.role === 'owner')) {
            return res.status(400).json({ error: "You must delete all orgs you own (excluding personal org) before you delete your account." });
        }
        for (let org of userOrgs.data) {
            let deletedOrg;
            if (org.personal) {
                deletedOrg = await orgData.deleteOrg(org._id);
            } else {
                deletedOrg = await orgData.deleteMember(org._id, userId);
            }

            if (deletedOrg.error) {
                return helper.sendResult(res, deletedOrg, 200);
            }
        }

        const deleteUser = await userData.deleteUser(userId);
        if (deleteUser.error && deleteUser.status !== 404) {
            return helper.sendResult(res, deleteUser, 200);
        }

        await auth.deleteUser(userId);
        await helper.syncTargetsHelper();

        res.clearCookie('session', options);
        return res.status(200).json({ message: 'Account deleted successfully' });
    })

router.route('/logout').post(async (req, res) => {
    res.clearCookie('session', options);
    return res.status(200).json({ message: 'Logged out' });
}); 

export default router;