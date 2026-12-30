const dashboardService = require('../services/dashboardService');
const { asyncHandler } = require('../utils/errors');
const { sendSuccess } = require('../utils/dto');

const getSummary = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getDashboardSummary(req.user);
  return sendSuccess(res, summary);
});

module.exports = { getSummary };
