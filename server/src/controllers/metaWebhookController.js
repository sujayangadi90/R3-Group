import MetaLead from '../models/MetaLead.js';
import Enquiry from '../models/Enquiry.js';

const GRAPH_API_VERSION = 'v26.0';
const GRAPH_API_FIELDS = [
  'id',
  'created_time',
  'field_data',
  'ad_id',
  'ad_name',
  'form_id',
  'campaign_name',
  'platform',
].join(',');

/**
 * Normalizes Meta's field_data array ([{ name, values }]) into a flat key-value object.
 */
export const normalizeFieldData = (fieldData = []) => {
  if (!Array.isArray(fieldData)) {
    return {};
  }

  return fieldData.reduce((acc, field) => {
    if (field && typeof field.name === 'string' && field.name.trim() !== '') {
      const firstValue = Array.isArray(field.values) ? field.values[0] : undefined;
      acc[field.name] = firstValue ?? null;
    }
    return acc;
  }, {});
};

/**
 * Extracts standard lead contact fields from normalized form data.
 */
export const extractCommonFields = (rawFieldData = {}) => {
  const combinedName = [rawFieldData.first_name, rawFieldData.last_name]
    .filter((v) => typeof v === 'string' && v.trim() !== '')
    .join(' ');

  return {
    full_name: rawFieldData.full_name || rawFieldData.name || combinedName || null,
    phone_number:
      rawFieldData.phone_number || rawFieldData.phone || rawFieldData.mobile || null,
    email: rawFieldData.email || rawFieldData.email_address || null,
  };
};

/**
 * Fetches full lead details from Meta Graph API v26.0.
 */
export const fetchLeadFromGraphApi = async (
  leadgenId,
  accessToken,
  fetchImpl = fetch
) => {
  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${encodeURIComponent(
    leadgenId
  )}?fields=${GRAPH_API_FIELDS}`;

  const response = await fetchImpl(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload?.error) {
    const graphError = payload?.error || {};
    const errorCode = graphError.code;
    const isTokenInvalid = errorCode === 190;

    console.error(
      JSON.stringify({
        level: 'error',
        event: isTokenInvalid ? 'meta_token_expired_or_invalid' : 'meta_graph_api_error',
        leadgen_id: leadgenId,
        http_status: response.status,
        graph_error_code: errorCode ?? null,
        graph_error_subcode: graphError.error_subcode ?? null,
        graph_error_type: graphError.type ?? null,
        message: isTokenInvalid
          ? 'CRITICAL: META_PAGE_ACCESS_TOKEN expired or invalidated (Graph API error code 190).'
          : graphError.message || `Graph API request failed with status ${response.status}`,
      })
    );

    const err = new Error(
      graphError.message || `Meta Graph API error (HTTP ${response.status})`
    );
    err.code = errorCode;
    throw err;
  }

  return payload;
};

/**
 * Maps Meta platform code ('ig' / 'fb') to CRM LeadSourceMaster name.
 */
export const mapPlatformToLeadSource = (platform = 'fb') => {
  const normalized = String(platform || 'fb').trim().toLowerCase();
  return normalized === 'ig' || normalized === 'instagram' ? 'Instagram' : 'Facebook';
};

/**
 * Builds an Enquiry document from a normalized MetaLead document.
 */
export const buildEnquiryFromMetaLead = (leadDoc) => {
  const leadSource = mapPlatformToLeadSource(leadDoc.platform);
  const rawFields = leadDoc.raw_field_data || {};

  const standardKeys = new Set([
    'full_name',
    'name',
    'first_name',
    'last_name',
    'phone_number',
    'phone',
    'mobile',
    'email',
    'email_address',
  ]);

  const detailParts = [];
  if (leadDoc.campaign_name) detailParts.push(`Campaign: ${leadDoc.campaign_name}`);
  if (leadDoc.ad_name) detailParts.push(`Ad: ${leadDoc.ad_name}`);
  for (const [key, value] of Object.entries(rawFields)) {
    if (!standardKeys.has(key) && value !== null && value !== undefined && value !== '') {
      detailParts.push(`${key}: ${value}`);
    }
  }
  if (leadDoc.leadgen_id) detailParts.push(`Meta Lead ID: ${leadDoc.leadgen_id}`);

  return {
    type: 'general',
    name: leadDoc.full_name || `${leadSource} Lead`,
    email: leadDoc.email || '',
    phone: leadDoc.phone_number || 'N/A',
    subject: leadDoc.campaign_name
      ? `${leadSource} Lead - ${leadDoc.campaign_name}`
      : `${leadSource} Lead Ad`,
    message: detailParts.join(' | '),
    status: 'New',
    temperature: 'Warm',
    leadSource,
    externalLeadId: leadDoc.leadgen_id,
  };
};

/**
 * Processes a single leadgen change event: deduplicates, enriches via Graph API, and upserts.
 */
export const processLeadgenChange = async (
  changeValue = {},
  { MetaLeadModel = MetaLead, EnquiryModel = Enquiry, fetchImpl = fetch } = {}
) => {
  const { leadgen_id, page_id, form_id, ad_id } = changeValue;

  if (!leadgen_id) {
    console.warn(
      JSON.stringify({
        level: 'warn',
        event: 'meta_leadgen_missing_id',
        change_value: changeValue,
      })
    );
    return { status: 'skipped', reason: 'missing_leadgen_id' };
  }

  try {
    const existingLead = await MetaLeadModel.findOne({
      leadgen_id: String(leadgen_id),
    })
      .select('_id')
      .lean();

    if (existingLead) {
      return { status: 'skipped', reason: 'duplicate', leadgen_id: String(leadgen_id) };
    }

    const accessToken = process.env.META_PAGE_ACCESS_TOKEN;
    if (!accessToken) {
      console.error(
        JSON.stringify({
          level: 'error',
          event: 'meta_webhook_misconfigured',
          leadgen_id: String(leadgen_id),
          message: 'META_PAGE_ACCESS_TOKEN is not configured.',
        })
      );
      return { status: 'error', reason: 'missing_access_token' };
    }

    const graphData = await fetchLeadFromGraphApi(
      String(leadgen_id),
      accessToken,
      fetchImpl
    );

    const raw_field_data = normalizeFieldData(graphData.field_data);
    const { full_name, phone_number, email } = extractCommonFields(raw_field_data);

    const leadDocument = {
      leadgen_id: String(leadgen_id),
      page_id: page_id ? String(page_id) : null,
      form_id: graphData.form_id
        ? String(graphData.form_id)
        : form_id
          ? String(form_id)
          : null,
      ad_id: graphData.ad_id ? String(graphData.ad_id) : ad_id ? String(ad_id) : null,
      campaign_name: graphData.campaign_name ?? null,
      ad_name: graphData.ad_name ?? null,
      platform: graphData.platform || 'fb',
      full_name,
      phone_number,
      email,
      raw_field_data,
      lead_created_at: graphData.created_time ? new Date(graphData.created_time) : null,
      created_at: new Date(),
    };

    // Equivalent to PostgreSQL ON CONFLICT (leadgen_id) DO NOTHING
    await MetaLeadModel.updateOne(
      { leadgen_id: leadDocument.leadgen_id },
      { $setOnInsert: leadDocument },
      { upsert: true }
    );

    // Flow lead into CRM Enquiries if not already created
    const existingEnquiry = await EnquiryModel.findOne({
      externalLeadId: leadDocument.leadgen_id,
      leadSource: { $in: ['Facebook', 'Instagram'] },
    })
      .select('_id')
      .lean();

    if (!existingEnquiry) {
      await EnquiryModel.create(buildEnquiryFromMetaLead(leadDocument));
    }

    return { status: 'inserted', leadgen_id: leadDocument.leadgen_id };
  } catch (error) {
    // Handle rare race-condition duplicate key errors idempotently
    if (error?.code === 11000) {
      return { status: 'skipped', reason: 'duplicate_race', leadgen_id: String(leadgen_id) };
    }

    console.error(
      JSON.stringify({
        level: 'error',
        event: 'meta_leadgen_processing_failed',
        leadgen_id: String(leadgen_id),
        error_code: error?.code ?? null,
        message: error?.message || 'Unknown error processing Meta leadgen event',
      })
    );
    return { status: 'error', reason: error?.message || 'unknown_error' };
  }
};

/**
 * GET /webhooks/meta — Meta Webhook Verification endpoint.
 */
export const verifyMetaWebhook = (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  const verifyToken = process.env.META_VERIFY_TOKEN;

  if (mode === 'subscribe' && Boolean(verifyToken) && token === verifyToken) {
    return res.status(200).type('text/plain').send(String(challenge ?? ''));
  }

  return res.sendStatus(403);
};

/**
 * POST /webhooks/meta — Real-time Lead Ads webhook receiver.
 * Immediately acknowledges with HTTP 200 and processes leadgen events asynchronously.
 */
export const handleMetaWebhook = (req, res) => {
  res.status(200).send('EVENT_RECEIVED');

  const entries = Array.isArray(req.body?.entry) ? req.body.entry : [];

  setImmediate(async () => {
    for (const entry of entries) {
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const change of changes) {
        if (change?.field === 'leadgen' && change.value) {
          await processLeadgenChange(change.value);
        }
      }
    }
  });
};
