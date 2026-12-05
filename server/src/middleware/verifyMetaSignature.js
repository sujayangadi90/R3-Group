import crypto from 'crypto';

/**
 * Validates Meta's X-Hub-Signature-256 HMAC SHA-256 header against req.rawBody.
 * Must be used after a body parser that preserves the raw Buffer on req.rawBody.
 */
export const verifyMetaSignature = (req, res, next) => {
  const appSecret = process.env.META_APP_SECRET;
  if (!appSecret) {
    console.error(
      JSON.stringify({
        level: 'error',
        event: 'meta_webhook_misconfigured',
        message: 'META_APP_SECRET is not configured.',
      })
    );
    return res.status(500).json({
      success: false,
      message: 'Webhook signature verification is not configured.',
    });
  }

  const signatureHeader = req.get('X-Hub-Signature-256');
  const rawBody = req.rawBody ?? (Buffer.isBuffer(req.body) ? req.body : null);

  if (!signatureHeader || typeof signatureHeader !== 'string' || !rawBody) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: Missing signature header or raw body.',
    });
  }

  const expectedSignature = `sha256=${crypto
    .createHmac('sha256', appSecret)
    .update(rawBody)
    .digest('hex')}`;

  const providedBuffer = Buffer.from(signatureHeader, 'utf8');
  const expectedBuffer = Buffer.from(expectedSignature, 'utf8');

  if (
    providedBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(providedBuffer, expectedBuffer)
  ) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: Invalid X-Hub-Signature-256.',
    });
  }

  return next();
};
