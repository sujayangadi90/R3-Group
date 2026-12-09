import express from 'express';
import Enquiry from '../models/Enquiry.js';
import Property from '../models/Property.js';
import User from '../models/User.js';
import { verifyAdmin, verifySuperAdmin } from '../middleware/auth.js';

const router = express.Router();

// POST /api/enquiries - Submit new enquiry (Public)
router.post('/', async (req, res) => {
  try {
    const {
      type = 'general',
      name,
      email = '',
      phone,
      subject,
      message,
      propertyId,
      propertyTitle,
      preferredDate,
      preferredTime,
      sellDetails,
      status = 'New',
      temperature = 'Warm',
      assignedTo = null,
      assignedToName = '',
      leadSource = '',
      referralName = '',
      brokerName = '',
    } = req.body;

    if (!name || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Name and phone number are required.',
      });
    }

    let finalPropertyTitle = propertyTitle || '';
    if (propertyId && !finalPropertyTitle) {
      const prop = await Property.findById(propertyId);
      if (prop) finalPropertyTitle = prop.title;
    }

    let finalAssignedTo = assignedTo || null;
    let finalAssignedToName = assignedToName || '';

    // Round-robin auto-assignment to active Sales Reps assigned to this property
    if (propertyId && !finalAssignedTo) {
      const salesReps = await User.find({
        role: 'Sales Rep',
        status: 'Active',
        assignedProperties: propertyId,
      })
        .select('_id name')
        .sort({ _id: 1 });

      if (salesReps.length > 0) {
        let nextIndex = 0;
        if (salesReps.length > 1) {
          const repIds = salesReps.map((r) => r._id);
          const lastEnquiry = await Enquiry.findOne({
            propertyId,
            assignedTo: { $in: repIds },
          })
            .select('assignedTo')
            .sort({ createdAt: -1 });

          if (lastEnquiry && lastEnquiry.assignedTo) {
            const lastIdx = salesReps.findIndex(
              (r) => String(r._id) === String(lastEnquiry.assignedTo)
            );
            if (lastIdx !== -1) {
              nextIndex = (lastIdx + 1) % salesReps.length;
            }
          }
        }
        finalAssignedTo = salesReps[nextIndex]._id;
        finalAssignedToName = salesReps[nextIndex].name;
      }
    }

    const enquiry = new Enquiry({
      type,
      name: name.trim(),
      email: (email || '').trim(),
      phone: phone.trim(),
      subject: subject || (type === 'sell_property' ? 'Property Sale Valuation Request' : type === 'site_visit' ? 'Site Visit Booking' : 'General Enquiry'),
      message: message || '',
      propertyId: propertyId || null,
      propertyTitle: finalPropertyTitle,
      preferredDate: preferredDate || '',
      preferredTime: preferredTime || '',
      sellDetails: sellDetails || {},
      status,
      temperature,
      assignedTo: finalAssignedTo,
      assignedToName: finalAssignedToName,
      leadSource: leadSource || '',
      referralName: referralName || '',
      brokerName: brokerName || '',
    });

    const savedEnquiry = await enquiry.save();

    res.status(201).json({
      success: true,
      message: 'Thank you! Your enquiry has been received. Our luxury advisory desk will contact you within 24 hours.',
      data: savedEnquiry,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// GET /api/enquiries - List enquiries (Admin Only)
router.get('/', verifyAdmin, async (req, res) => {
  try {
    const {
      type,
      status,
      siteVisitStatus,
      isSiteVisit,
      isFollowUp,
      followUpStatus,
      search,
      startDate,
      endDate,
      assignedTo,
      temperature,
      page = 1,
      limit = 50,
    } = req.query;

    const query = {};

    if (isFollowUp === 'true') {
      // Must have scheduled a follow-up date
      query.followUpDate = { $exists: true, $ne: '' };
    }

    if (followUpStatus && followUpStatus !== 'all') {
      query.followUpStatus = followUpStatus;
    }

    if (isSiteVisit === 'true') {
      // Filter any enquiry that has a scheduled site visit (type === 'site_visit' OR status === 'Site Visit' OR has preferredDate)
      query.$or = [
        { type: 'site_visit' },
        { status: 'Site Visit' },
        { preferredDate: { $exists: true, $ne: '' } },
      ];
    } else if (type && type !== 'all') {
      query.type = type;
    }

    if (siteVisitStatus && siteVisitStatus !== 'all') {
      query.siteVisitStatus = siteVisitStatus;
    }

    if (status && status !== 'all') {
      query.status = status;
    }

    if (temperature && temperature !== 'all') {
      query.temperature = temperature;
    }

    if (assignedTo && assignedTo !== 'all') {
      query.assignedTo = assignedTo;
    }

    if (startDate || endDate) {
      if (isFollowUp === 'true') {
        query.followUpDate = { $exists: true, $ne: '' };
        if (startDate) {
          query.followUpDate.$gte = startDate;
        }
        if (endDate) {
          query.followUpDate.$lte = endDate;
        }
      } else if (isSiteVisit === 'true') {
        query.preferredDate = { $exists: true, $ne: '' };
        if (startDate) {
          query.preferredDate.$gte = startDate;
        }
        if (endDate) {
          query.preferredDate.$lte = endDate;
        }
      } else {
        query.createdAt = {};
        if (startDate) {
          query.createdAt.$gte = new Date(startDate);
        }
        if (endDate) {
          const end = new Date(endDate);
          end.setHours(23, 59, 59, 999);
          query.createdAt.$lte = end;
        }
      }
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { propertyTitle: { $regex: search, $options: 'i' } },
        { message: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Enquiry.countDocuments(query);
    const enquiries = await Enquiry.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .populate('propertyId', 'title slug priceDisplay location propertyType');

    const unreadCount = await Enquiry.countDocuments({ status: 'New' });

    res.json({
      success: true,
      count: enquiries.length,
      total,
      unreadCount,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      data: enquiries,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Helper to compute current & previous date ranges for analytics
function getAnalyticsDateRange(range = 'thisMonth', startDate, endDate) {
  const now = new Date();
  let currentStart;
  let currentEnd;
  let prevStart;
  let prevEnd;
  let comparisonLabel = 'from last month';

  if (range === 'today') {
    currentStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    currentEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    prevStart = new Date(currentStart);
    prevStart.setDate(prevStart.getDate() - 1);
    prevEnd = new Date(currentStart.getTime() - 1);
    comparisonLabel = 'from yesterday';
  } else if (range === 'thisWeek') {
    const day = now.getDay();
    const diffToMonday = day === 0 ? 6 : day - 1;
    currentStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday, 0, 0, 0, 0);
    currentEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    prevStart = new Date(currentStart);
    prevStart.setDate(prevStart.getDate() - 7);
    prevEnd = new Date(currentStart.getTime() - 1);
    comparisonLabel = 'from last week';
  } else if (range === 'lastMonth') {
    currentStart = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
    currentEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    prevStart = new Date(now.getFullYear(), now.getMonth() - 2, 1, 0, 0, 0, 0);
    prevEnd = new Date(currentStart.getTime() - 1);
    comparisonLabel = 'from previous month';
  } else if (range === 'last30Days') {
    currentStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29, 0, 0, 0, 0);
    currentEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    prevStart = new Date(currentStart);
    prevStart.setDate(prevStart.getDate() - 30);
    prevEnd = new Date(currentStart.getTime() - 1);
    comparisonLabel = 'from previous 30 days';
  } else if (range === 'custom' && (startDate || endDate)) {
    const parsedStart = startDate ? new Date(startDate) : new Date(now.getFullYear(), now.getMonth(), 1);
    const parsedEnd = endDate ? new Date(endDate) : now;
    currentStart = new Date(parsedStart.getFullYear(), parsedStart.getMonth(), parsedStart.getDate(), 0, 0, 0, 0);
    currentEnd = new Date(parsedEnd.getFullYear(), parsedEnd.getMonth(), parsedEnd.getDate(), 23, 59, 59, 999);
    if (currentEnd < currentStart) {
      currentEnd = new Date(currentStart.getTime() + 86399999);
    }
    const spanMs = Math.max(86400000, currentEnd.getTime() - currentStart.getTime() + 1);
    prevEnd = new Date(currentStart.getTime() - 1);
    prevStart = new Date(prevEnd.getTime() - spanMs + 1);
    comparisonLabel = 'from previous period';
  } else {
    // Default: thisMonth
    currentStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    currentEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
    prevEnd = new Date(currentStart.getTime() - 1);
    comparisonLabel = 'from last month';
  }

  return { currentStart, currentEnd, prevStart, prevEnd, comparisonLabel };
}

// GET /api/enquiries/analytics - Aggregated Enquiries & Mandates Analytics (Admin Only)
router.get('/analytics', verifyAdmin, async (req, res) => {
  try {
    const { range = 'thisMonth', source = 'all', startDate, endDate } = req.query;
    const { currentStart, currentEnd, prevStart, prevEnd, comparisonLabel } = getAnalyticsDateRange(
      range,
      startDate,
      endDate
    );

    const hasSourceFilter = Boolean(source && source !== 'all' && source !== 'All Sources');
    const currentMatch = { createdAt: { $gte: currentStart, $lte: currentEnd } };
    const prevMatch = { createdAt: { $gte: prevStart, $lte: prevEnd } };

    if (hasSourceFilter) {
      currentMatch.effectiveSource = source;
      prevMatch.effectiveSource = source;
    }

    const [aggResult, distinctSources, salesReps] = await Promise.all([
      Enquiry.aggregate([
        { $match: { createdAt: { $gte: prevStart, $lte: currentEnd } } },
        {
          $addFields: {
            effectiveSource: {
              $cond: [
                {
                  $and: [
                    { $ne: ['$leadSource', null] },
                    { $ne: [{ $trim: { input: { $ifNull: ['$leadSource', ''] } } }, ''] },
                  ],
                },
                { $trim: { input: '$leadSource' } },
                'Direct Website',
              ],
            },
            normalizedStatus: {
              $cond: [
                { $eq: ['$status', 'In Discussion'] },
                'Discussion',
                { $ifNull: ['$status', 'New'] },
              ],
            },
            effectiveProperty: {
              $cond: [
                {
                  $and: [
                    { $ne: ['$propertyTitle', null] },
                    { $ne: [{ $trim: { input: { $ifNull: ['$propertyTitle', ''] } } }, ''] },
                  ],
                },
                { $trim: { input: '$propertyTitle' } },
                'General / Unspecified',
              ],
            },
            isUnassigned: {
              $and: [
                { $eq: ['$assignedTo', null] },
                { $in: [{ $trim: { input: { $ifNull: ['$assignedToName', ''] } } }, ['', 'Unassigned']] },
              ],
            },
            effectiveRepName: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$assignedTo', null] },
                    { $in: [{ $trim: { input: { $ifNull: ['$assignedToName', ''] } } }, ['', 'Unassigned']] },
                  ],
                },
                'Unassigned',
                {
                  $cond: [
                    { $ne: [{ $trim: { input: { $ifNull: ['$assignedToName', ''] } } }, ''] },
                    { $trim: { input: '$assignedToName' } },
                    'Assigned Rep',
                  ],
                },
              ],
            },
          },
        },
        {
          $facet: {
            prevPeriod: [{ $match: prevMatch }, { $count: 'count' }],
            kpis: [
              { $match: currentMatch },
              {
                $group: {
                  _id: null,
                  totalLeads: { $sum: 1 },
                  needFollowUp: {
                    $sum: {
                      $cond: [{ $or: [{ $eq: ['$normalizedStatus', 'New'] }, '$isUnassigned'] }, 1, 0],
                    },
                  },
                  activeDeals: {
                    $sum: {
                      $cond: [
                        { $in: ['$normalizedStatus', ['Contacted', 'Discussion', 'Site Visit', 'Negotiation']] },
                        1,
                        0,
                      ],
                    },
                  },
                  closedDeals: {
                    $sum: { $cond: [{ $eq: ['$normalizedStatus', 'Closed'] }, 1, 0] },
                  },
                  lostDeals: {
                    $sum: { $cond: [{ $eq: ['$normalizedStatus', 'Lost'] }, 1, 0] },
                  },
                },
              },
            ],
            stageBreakdown: [
              { $match: currentMatch },
              { $group: { _id: '$normalizedStatus', count: { $sum: 1 } } },
            ],
            topProperties: [
              { $match: currentMatch },
              { $group: { _id: '$effectiveProperty', count: { $sum: 1 } } },
              { $sort: { count: -1, _id: 1 } },
            ],
            leadsBySource: [
              { $match: currentMatch },
              { $group: { _id: '$effectiveSource', count: { $sum: 1 } } },
              { $sort: { count: -1, _id: 1 } },
            ],
            teamWorkload: [
              { $match: currentMatch },
              {
                $group: {
                  _id: {
                    repId: '$assignedTo',
                    repName: '$effectiveRepName',
                    isUnassigned: '$isUnassigned',
                  },
                  assignedLeads: { $sum: 1 },
                  untouchedNew: {
                    $sum: { $cond: [{ $eq: ['$normalizedStatus', 'New'] }, 1, 0] },
                  },
                  unassignedCount: {
                    $sum: { $cond: ['$isUnassigned', 1, 0] },
                  },
                  newCount: {
                    $sum: { $cond: [{ $eq: ['$normalizedStatus', 'New'] }, 1, 0] },
                  },
                  contactedCount: {
                    $sum: { $cond: [{ $eq: ['$normalizedStatus', 'Contacted'] }, 1, 0] },
                  },
                  discussionCount: {
                    $sum: { $cond: [{ $eq: ['$normalizedStatus', 'Discussion'] }, 1, 0] },
                  },
                  siteVisitCount: {
                    $sum: { $cond: [{ $eq: ['$normalizedStatus', 'Site Visit'] }, 1, 0] },
                  },
                  negotiationCount: {
                    $sum: { $cond: [{ $eq: ['$normalizedStatus', 'Negotiation'] }, 1, 0] },
                  },
                  closedCount: {
                    $sum: { $cond: [{ $eq: ['$normalizedStatus', 'Closed'] }, 1, 0] },
                  },
                  lostCount: {
                    $sum: { $cond: [{ $eq: ['$normalizedStatus', 'Lost'] }, 1, 0] },
                  },
                },
              },
              { $sort: { '_id.isUnassigned': 1, assignedLeads: -1, '_id.repName': 1 } },
            ],
          },
        },
      ]),
      Enquiry.distinct('leadSource'),
      User.find({ role: 'Sales Rep', status: 'Active' }).select('_id name'),
    ]);

    const facets = aggResult[0] || {};
    const rawKpis = facets.kpis?.[0] || {
      totalLeads: 0,
      needFollowUp: 0,
      activeDeals: 0,
      closedDeals: 0,
      lostDeals: 0,
    };

    const totalLeads = rawKpis.totalLeads || 0;
    const prevTotalLeads = facets.prevPeriod?.[0]?.count || 0;

    let changePercent = null;
    if (prevTotalLeads > 0) {
      changePercent = Math.round(((totalLeads - prevTotalLeads) / prevTotalLeads) * 100);
    } else if (totalLeads > 0) {
      changePercent = 100;
    } else {
      changePercent = 0;
    }

    // Fixed order for the 7 stages
    const ORDERED_STAGES = [
      'New',
      'Contacted',
      'Discussion',
      'Site Visit',
      'Negotiation',
      'Closed',
      'Lost',
    ];
    const stageMap = new Map((facets.stageBreakdown || []).map((s) => [s._id, s.count]));
    const stageBreakdown = ORDERED_STAGES.map((stage) => {
      const count = stageMap.get(stage) || 0;
      const percentage = totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0;
      return { stage, count, percentage };
    });

    // Bottleneck callout across active stages
    const ACTIVE_STAGES = ['New', 'Contacted', 'Discussion', 'Site Visit', 'Negotiation'];
    const NEXT_STAGE_MAP = {
      New: 'initial outreach',
      Contacted: 'booking site visits',
      Discussion: 'scheduling site visits',
      'Site Visit': 'negotiation',
      Negotiation: 'closing',
    };
    let bottleneck = null;
    const activeStageItems = stageBreakdown.filter((s) => ACTIVE_STAGES.includes(s.stage) && s.count > 0);
    if (activeStageItems.length > 0 && totalLeads > 0) {
      const top = activeStageItems.reduce((a, b) => (b.count > a.count ? b : a), activeStageItems[0]);
      bottleneck = {
        stage: top.stage,
        count: top.count,
        percentage: top.percentage,
        nextAction: NEXT_STAGE_MAP[top.stage] || 'the next stage',
      };
    }

    // Top 4 properties + "Other Properties"
    const allProperties = facets.topProperties || [];
    const topFour = allProperties.slice(0, 4).map((p, idx) => ({
      rank: idx + 1,
      name: p._id,
      count: p.count,
      percentage: totalLeads > 0 ? Math.round((p.count / totalLeads) * 100) : 0,
    }));
    if (allProperties.length > 4) {
      const otherCount = allProperties.slice(4).reduce((sum, p) => sum + p.count, 0);
      topFour.push({
        rank: 5,
        name: 'Other Properties',
        count: otherCount,
        percentage: totalLeads > 0 ? Math.round((otherCount / totalLeads) * 100) : 0,
        isOther: true,
      });
    }

    // Leads by source
    const leadsBySource = (facets.leadsBySource || []).map((s) => ({
      source: s._id,
      count: s.count,
      percentage: totalLeads > 0 ? Math.round((s.count / totalLeads) * 100) : 0,
    }));

    // Team workload
    const salesRepIds = new Set(salesReps.map((r) => String(r._id)));
    const salesRepNames = new Set(salesReps.map((r) => r.name.trim().toLowerCase()));

    const teamWorkload = (facets.teamWorkload || []).map((row) => {
      const repId = row._id.repId ? String(row._id.repId) : null;
      const repName = row._id.repName || 'Unassigned';
      const isUnassigned = Boolean(row._id.isUnassigned);
      const isTopRep =
        !isUnassigned &&
        ((repId && salesRepIds.has(repId)) || salesRepNames.has(repName.trim().toLowerCase()));

      const stages = [
        { label: 'New', count: row.newCount || 0 },
        { label: 'Contacted', count: row.contactedCount || 0 },
        { label: 'Discussion', count: row.discussionCount || 0 },
        { label: 'Site Visit', count: row.siteVisitCount || 0 },
        { label: 'Negotiation', count: row.negotiationCount || 0 },
        { label: 'Closed', count: row.closedCount || 0 },
        { label: 'Lost', count: row.lostCount || 0 },
      ].filter((st) => st.count > 0);

      return {
        repId,
        repName,
        isUnassigned,
        isTopRep,
        assignedLeads: row.assignedLeads || 0,
        untouchedNew: row.untouchedNew || 0,
        stages,
      };
    });

    // Available sources for dropdown
    const normalizedSources = Array.from(
      new Set(
        (distinctSources || []).map((s) => (s && s.trim() ? s.trim() : 'Direct Website'))
      )
    ).sort((a, b) => a.localeCompare(b));

    res.json({
      success: true,
      data: {
        filters: {
          range,
          source,
          startDate: currentStart.toISOString(),
          endDate: currentEnd.toISOString(),
        },
        availableSources: normalizedSources,
        kpis: {
          totalLeads,
          prevTotalLeads,
          changePercent,
          comparisonLabel,
          needFollowUp: rawKpis.needFollowUp || 0,
          activeDeals: rawKpis.activeDeals || 0,
          closedDeals: rawKpis.closedDeals || 0,
          lostDeals: rawKpis.lostDeals || 0,
        },
        stageBreakdown,
        bottleneck,
        topProperties: topFour,
        leadsBySource,
        teamWorkload,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/enquiries/:id - Single enquiry (Admin Only)
router.get('/:id', verifyAdmin, async (req, res) => {
  try {
    const enquiry = await Enquiry.findById(req.params.id).populate('propertyId');
    if (!enquiry) {
      return res.status(404).json({ success: false, message: 'Enquiry not found' });
    }
    res.json({ success: true, data: enquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PATCH /api/enquiries/:id - Update status / notes / assigned rep / temperature / lead source / site visit (Admin Only)
router.patch('/:id', verifyAdmin, async (req, res) => {
  try {
    const {
      status,
      adminNotes,
      assignedTo,
      assignedToName,
      temperature,
      leadSource,
      referralName,
      brokerName,
      preferredDate,
      preferredTime,
      siteVisitStatus,
      followUpDate,
      followUpTime,
      followUpStatus,
      followUpNotes,
      propertyId,
      propertyTitle,
    } = req.body;
    const enquiry = await Enquiry.findById(req.params.id);

    if (!enquiry) {
      return res.status(404).json({ success: false, message: 'Enquiry not found' });
    }

    if (status) enquiry.status = status;
    if (temperature !== undefined) enquiry.temperature = temperature;
    if (adminNotes !== undefined) enquiry.adminNotes = adminNotes;
    if (leadSource !== undefined) enquiry.leadSource = leadSource;
    if (referralName !== undefined) enquiry.referralName = referralName;
    if (brokerName !== undefined) enquiry.brokerName = brokerName;
    if (preferredDate !== undefined) enquiry.preferredDate = preferredDate;
    if (preferredTime !== undefined) enquiry.preferredTime = preferredTime;
    if (siteVisitStatus !== undefined) enquiry.siteVisitStatus = siteVisitStatus;
    if (followUpDate !== undefined) enquiry.followUpDate = followUpDate;
    if (followUpTime !== undefined) enquiry.followUpTime = followUpTime;
    if (followUpStatus !== undefined) enquiry.followUpStatus = followUpStatus;
    if (followUpNotes !== undefined) enquiry.followUpNotes = followUpNotes;
    if (propertyId !== undefined) enquiry.propertyId = propertyId;
    if (propertyTitle !== undefined) enquiry.propertyTitle = propertyTitle;
    if (assignedTo !== undefined) {
      enquiry.assignedTo = assignedTo || null;
      enquiry.assignedToName = assignedToName || '';
    }

    const updated = await enquiry.save();

    res.json({
      success: true,
      message: 'Enquiry updated successfully',
      data: updated,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// POST /api/enquiries/:id/call-logs - Add a call log entry (Admin Only)
router.post('/:id/call-logs', verifyAdmin, async (req, res) => {
  try {
    const { callMade = 'Yes', callStatus, notes = '' } = req.body;

    if (!callStatus) {
      return res.status(400).json({ success: false, message: 'Call Status is required' });
    }

    const enquiry = await Enquiry.findById(req.params.id);
    if (!enquiry) {
      return res.status(404).json({ success: false, message: 'Enquiry not found' });
    }

    const callerName = req.user?.name || req.user?.username || 'Admin';
    const callerId = req.user?.id || null;

    const newLog = {
      callMade: callMade === 'No' ? 'No' : 'Yes',
      callStatus: callStatus.trim(),
      notes: notes.trim(),
      calledBy: callerName,
      calledById: callerId,
      calledAt: new Date(),
    };

    if (!Array.isArray(enquiry.callLogs)) {
      enquiry.callLogs = [];
    }

    // Add to beginning of array so newest is first
    enquiry.callLogs.unshift(newLog);

    await enquiry.save();

    res.status(201).json({
      success: true,
      message: 'Call log added successfully',
      data: enquiry.callLogs,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/enquiries/:id - Delete enquiry (Super Admin Only)
router.delete('/:id', verifySuperAdmin, async (req, res) => {
  try {
    const deleted = await Enquiry.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Enquiry not found' });
    }
    res.json({
      success: true,
      message: 'Enquiry removed successfully',
      data: deleted,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
