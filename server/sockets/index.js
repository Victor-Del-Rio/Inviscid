import { Server } from 'socket.io';
import { auth } from '../config/firebase.js';
import { ObjectId } from 'mongodb';
import { runIncidentWatcher } from './incidentWatcher.js';
import cookieParser from 'cookie-parser';
import * as orgData from '../data/organizations.js';

export const setupSockets = (server) => {
    const io = new Server(server);

    io.engine.use(cookieParser()); // parses cookies into socket.request.cookies

    io.use(async (socket, next) => {
        try {
            const claims = await auth.verifySessionCookie(socket.request.cookies?.session ?? '', true);
            socket.data.user = { uid: claims.uid, email: claims.email };
            return next();
        } catch (e) {
            return next(new Error('Not signed in.'));
        }
    });

    io.on('connection', (socket) => {
        socket.on('org:join', async (orgId, ack) => {
            if (typeof ack !== "function") {
                return;
            }
            try {
                if (!orgId || typeof orgId !== "string" || !orgId.trim() || !ObjectId.isValid(orgId.trim())) {
                    return ack({ error: 'Bad org ID supplied, must be a valid Object ID.' });
                }
                orgId = orgId.trim();
                
                const getOrg = await orgData.getOrgById(orgId);
                if (!getOrg.data || !getOrg.data.members.some((member) => member.uid === socket.data.user.uid)) {
                    return ack({ error: 'Org not found.' });
                }

                socket.join('org: ' + getOrg.data._id);
                return ack({ ok: true });
            } catch (e) {
                console.error(e);
                return ack({ error: "Could not join org." });
            }
        })

        socket.on('org:leave', (orgId) => {
            if (!orgId || typeof orgId !== "string" || !orgId.trim() || !ObjectId.isValid(orgId.trim())) {
                return;
            }
            socket.leave('org: ' + orgId.trim());
        });
    });

    runIncidentWatcher(io);
};