// Import all the routes files here
import authRoutes from './auth_routes.js';
import publicRoutes from './public_routes.js';
import orgRoutes from './org_routes.js';
import inviteRoutes from './invite_routes.js';
import monitorRoutes from './monitor_routes.js';
import incidentRoutes from './incident_routes.js';
import { handleQuickCheck } from '../services/monitoring/quickCheckHandler.js';

const constructorMethod = (app) => {
    app.use('/api/auth', authRoutes); // Single app.use just to model the constructorMethod for this file
    // We can integrate other routes later once I look into all the other things that need to be done
    app.use('/api/public', publicRoutes);
    app.use('/api/orgs', orgRoutes);
    app.use('/api/orgs/:orgId/monitors', monitorRoutes);
    app.use('/api/orgs/:orgId/monitors/:monitorId/incidents', incidentRoutes);
    app.use('/api/invites', inviteRoutes);
    app.post('/api/checks/quick', handleQuickCheck);

    app.use((req, res) => {
        return res.status(404).json({ error: 'Route not found' });
    });
}

export default constructorMethod;