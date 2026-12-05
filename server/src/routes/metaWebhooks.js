import express from 'express';
import { verifyMetaSignature } from '../middleware/verifyMetaSignature.js';
import {
  verifyMetaWebhook,
  handleMetaWebhook,
} from '../controllers/metaWebhookController.js';

const router = express.Router();

router.get('/meta', verifyMetaWebhook);
router.post('/meta', verifyMetaSignature, handleMetaWebhook);

export default router;
