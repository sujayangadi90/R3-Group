import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import { Readable } from 'node:stream';
import express from 'express';
import metaWebhookRoutes from '../src/routes/metaWebhooks.js';
import {
  normalizeFieldData,
  extractCommonFields,
  mapPlatformToLeadSource,
  buildEnquiryFromMetaLead,
  processLeadgenChange,
} from '../src/controllers/metaWebhookController.js';

const createTestApp = () => {
  const app = express();
  app.use(
    '/webhooks',
    express.json({
      limit: '10mb',
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      },
    }),
    metaWebhookRoutes
  );
  return app;
};

const signPayload = (bodyString, secret) =>
  `sha256=${crypto.createHmac('sha256', secret).update(bodyString).digest('hex')}`;

/**
 * Invokes an Express app in-memory without binding a TCP port.
 */
const invokeApp = (app, { method = 'GET', url, headers = {}, body = '' }) =>
  new Promise((resolve, reject) => {
    const req = new Readable({
      read() {
        if (body) {
          this.push(Buffer.from(body, 'utf8'));
        }
        this.push(null);
      },
    });
    req.method = method;
    req.url = url;
    req.headers = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
    );
    if (body && !req.headers['content-length']) {
      req.headers['content-length'] = String(Buffer.byteLength(body, 'utf8'));
    }

    const resHeaders = {};
    const chunks = [];
    const res = {
      statusCode: 200,
      setHeader(name, value) {
        resHeaders[name.toLowerCase()] = value;
      },
      getHeader(name) {
        return resHeaders[name.toLowerCase()];
      },
      removeHeader(name) {
        delete resHeaders[name.toLowerCase()];
      },
      writeHead(code, hdrs = {}) {
        this.statusCode = code;
        for (const [k, v] of Object.entries(hdrs)) {
          this.setHeader(k, v);
        }
      },
      write(chunk) {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
        return true;
      },
      end(chunk) {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
        resolve({
          status: this.statusCode,
          headers: resHeaders,
          body: Buffer.concat(chunks).toString('utf8'),
        });
      },
    };

    app.handle(req, res, (err) => {
      if (err) reject(err);
      else resolve({ status: 404, headers: resHeaders, body: '' });
    });
  });

describe('Meta Webhooks Integration', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.META_VERIFY_TOKEN = 'test_verify_token';
    process.env.META_APP_SECRET = 'test_app_secret';
    process.env.META_PAGE_ACCESS_TOKEN = 'test_page_token';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe('GET /webhooks/meta', () => {
    it('returns 200 and plain-text challenge when hub.mode and hub.verify_token match', async () => {
      const app = createTestApp();
      const res = await invokeApp(app, {
        method: 'GET',
        url: '/webhooks/meta?hub.mode=subscribe&hub.verify_token=test_verify_token&hub.challenge=challenge_123',
      });

      assert.equal(res.status, 200);
      assert.match(res.headers['content-type'] || '', /text\/plain/);
      assert.equal(res.body, 'challenge_123');
    });

    it('returns 403 when hub.verify_token does not match', async () => {
      const app = createTestApp();
      const res = await invokeApp(app, {
        method: 'GET',
        url: '/webhooks/meta?hub.mode=subscribe&hub.verify_token=wrong_token&hub.challenge=challenge_123',
      });

      assert.equal(res.status, 403);
    });
  });

  describe('POST /webhooks/meta signature verification', () => {
    it('returns 401 when X-Hub-Signature-256 header is missing', async () => {
      const app = createTestApp();
      const res = await invokeApp(app, {
        method: 'POST',
        url: '/webhooks/meta',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ object: 'page', entry: [] }),
      });

      assert.equal(res.status, 401);
    });

    it('returns 401 when X-Hub-Signature-256 header is invalid', async () => {
      const app = createTestApp();
      const res = await invokeApp(app, {
        method: 'POST',
        url: '/webhooks/meta',
        headers: {
          'Content-Type': 'application/json',
          'X-Hub-Signature-256':
            'sha256=0000000000000000000000000000000000000000000000000000000000000000',
        },
        body: JSON.stringify({ object: 'page', entry: [] }),
      });

      assert.equal(res.status, 401);
    });

    it('returns 200 immediately when X-Hub-Signature-256 is valid', async () => {
      const app = createTestApp();
      const rawBody = JSON.stringify({ object: 'page', entry: [] });
      const signature = signPayload(rawBody, 'test_app_secret');

      const res = await invokeApp(app, {
        method: 'POST',
        url: '/webhooks/meta',
        headers: {
          'Content-Type': 'application/json',
          'X-Hub-Signature-256': signature,
        },
        body: rawBody,
      });

      assert.equal(res.status, 200);
      assert.equal(res.body, 'EVENT_RECEIVED');
    });
  });

  describe('Field normalization & leadgen processing', () => {
    it('normalizes field_data array and extracts common fields', () => {
      const normalized = normalizeFieldData([
        { name: 'full_name', values: ['Aarav Mehta'] },
        { name: 'phone_number', values: ['+919876543210'] },
        { name: 'email', values: ['aarav@example.com'] },
        { name: 'budget', values: ['25 Cr+'] },
      ]);

      assert.deepEqual(normalized, {
        full_name: 'Aarav Mehta',
        phone_number: '+919876543210',
        email: 'aarav@example.com',
        budget: '25 Cr+',
      });

      assert.deepEqual(extractCommonFields(normalized), {
        full_name: 'Aarav Mehta',
        phone_number: '+919876543210',
        email: 'aarav@example.com',
      });
    });

    it('skips duplicate leadgen_id without calling Graph API', async () => {
      let fetchCalled = false;
      const mockModel = {
        findOne: () => ({
          select: () => ({
            lean: async () => ({ _id: 'existing_id' }),
          }),
        }),
      };

      const result = await processLeadgenChange(
        { leadgen_id: 'lead_dup_1', page_id: 'p1', form_id: 'f1', ad_id: 'a1' },
        {
          MetaLeadModel: mockModel,
          fetchImpl: async () => {
            fetchCalled = true;
            throw new Error('Should not be called');
          },
        }
      );

      assert.equal(result.status, 'skipped');
      assert.equal(result.reason, 'duplicate');
      assert.equal(fetchCalled, false);
    });

    it('fetches Graph API v26.0, upserts MetaLead, and creates Enquiry', async () => {
      let capturedUrl = '';
      let capturedAuth = '';
      let capturedUpdateArgs = null;
      let capturedEnquiryDoc = null;

      const mockModel = {
        findOne: () => ({
          select: () => ({
            lean: async () => null,
          }),
        }),
        updateOne: async (filter, update, options) => {
          capturedUpdateArgs = { filter, update, options };
          return { upsertedCount: 1 };
        },
      };

      const mockEnquiryModel = {
        findOne: () => ({
          select: () => ({
            lean: async () => null,
          }),
        }),
        create: async (doc) => {
          capturedEnquiryDoc = doc;
          return { _id: 'enq_1', ...doc };
        },
      };

      const mockFetch = async (url, init) => {
        capturedUrl = url;
        capturedAuth = init.headers.Authorization;
        return {
          ok: true,
          status: 200,
          json: async () => ({
            id: 'lead_100',
            created_time: '2026-12-05T10:00:00+0000',
            ad_id: 'ad_99',
            ad_name: 'Worli Sea Face Penthouse',
            form_id: 'form_88',
            campaign_name: 'Luxury Q4',
            platform: 'ig',
            field_data: [
              { name: 'full_name', values: ['Riya Kapoor'] },
              { name: 'phone_number', values: ['+919988776655'] },
              { name: 'email', values: ['riya@example.com'] },
              { name: 'budget', values: ['30 Cr'] },
            ],
          }),
        };
      };

      const result = await processLeadgenChange(
        { leadgen_id: 'lead_100', page_id: 'page_1', form_id: 'form_88', ad_id: 'ad_99' },
        {
          MetaLeadModel: mockModel,
          EnquiryModel: mockEnquiryModel,
          fetchImpl: mockFetch,
        }
      );

      assert.equal(result.status, 'inserted');
      assert.equal(
        capturedUrl,
        'https://graph.facebook.com/v26.0/lead_100?fields=id,created_time,field_data,ad_id,ad_name,form_id,campaign_name,platform'
      );
      assert.equal(capturedAuth, 'Bearer test_page_token');
      assert.deepEqual(capturedUpdateArgs.filter, { leadgen_id: 'lead_100' });
      assert.deepEqual(capturedUpdateArgs.options, { upsert: true });
      assert.equal(capturedUpdateArgs.update.$setOnInsert.platform, 'ig');
      assert.equal(capturedUpdateArgs.update.$setOnInsert.full_name, 'Riya Kapoor');
      assert.equal(capturedUpdateArgs.update.$setOnInsert.campaign_name, 'Luxury Q4');

      assert.equal(capturedEnquiryDoc.name, 'Riya Kapoor');
      assert.equal(capturedEnquiryDoc.phone, '+919988776655');
      assert.equal(capturedEnquiryDoc.email, 'riya@example.com');
      assert.equal(capturedEnquiryDoc.leadSource, 'Instagram');
      assert.equal(capturedEnquiryDoc.externalLeadId, 'lead_100');
      assert.equal(capturedEnquiryDoc.subject, 'Instagram Lead - Luxury Q4');
      assert.match(capturedEnquiryDoc.message, /budget: 30 Cr/);
    });

    it('maps fb platform to Facebook leadSource for Enquiry', () => {
      assert.equal(mapPlatformToLeadSource('fb'), 'Facebook');
      assert.equal(mapPlatformToLeadSource('ig'), 'Instagram');

      const enquiry = buildEnquiryFromMetaLead({
        leadgen_id: 'lead_fb_1',
        platform: 'fb',
        full_name: 'Vikram Singh',
        phone_number: null,
        email: '',
        raw_field_data: {},
      });

      assert.equal(enquiry.leadSource, 'Facebook');
      assert.equal(enquiry.phone, 'N/A');
      assert.equal(enquiry.subject, 'Facebook Lead Ad');
    });

    it('handles Graph API error code 190 gracefully without throwing', async () => {
      const mockModel = {
        findOne: () => ({
          select: () => ({
            lean: async () => null,
          }),
        }),
      };

      const mockFetch = async () => ({
        ok: false,
        status: 401,
        json: async () => ({
          error: {
            message: 'Error validating access token: Session has expired.',
            type: 'OAuthException',
            code: 190,
            error_subcode: 463,
          },
        }),
      });

      const result = await processLeadgenChange(
        { leadgen_id: 'lead_expired_token' },
        { MetaLeadModel: mockModel, fetchImpl: mockFetch }
      );

      assert.equal(result.status, 'error');
      assert.match(result.reason, /Session has expired/);
    });
  });
});
