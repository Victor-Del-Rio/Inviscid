import { Router } from 'express';
import * as helper from '../helpers.js';

const router = Router();

router.get('/health', (req, res) => {
    return res.json({ ok: true, time: new Date().toISOString() });
});

router.get('/check', async (req, res) => {
    let url = req.query.url;
    if (!url || typeof url !== "string" || !url.trim() || !helper.isValidHttpUrl(url.trim())) {
        return res.status(400).json({ error: 'A valid http(s) url must be supplied.' });
    }
    url = url.trim();

    return res.json(await quickCheck(url));
});


export default router;